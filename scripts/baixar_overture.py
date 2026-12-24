"""Baixa da Overture Maps só os lugares do Brasil (cerca de 6 milhões, 500 MB).

Uso: pip install pyarrow && python scripts/baixar_overture.py 2026-12-16.0 br.parquet
As versões mensais estão em https://docs.overturemaps.org/release/latest/
"""
import concurrent.futures as cf, os, sys, threading, time
import pyarrow as pa, pyarrow.compute as pc, pyarrow.fs as fs, pyarrow.parquet as pq

COLUNAS = ['id', 'confidence', 'websites', 'emails', 'socials', 'phones', 'brand', 'addresses', 'names', 'operating_status', 'basic_category', 'taxonomy', 'bbox', 'sources']
OESTE, LESTE, SUL, NORTE = -74, -34, -34, 5.4


def main(versao, saida):
    extra = {k: v for k, v in {'proxy_options': os.environ.get('HTTPS_PROXY'), 'tls_ca_file_path': os.environ.get('SSL_CERT_FILE')}.items() if v}
    s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', **extra)
    arquivos = [i.path for i in s3.get_file_info(fs.FileSelector(f'overturemaps-us-west-2/release/{versao}/theme=places/type=place'))]
    local = threading.local()

    def abrir(k):
        if not hasattr(local, 'm'):
            local.m = {}
        if k not in local.m:
            local.m[k] = pq.ParquetFile(s3.open_input_file(k), pre_buffer=True)
        return local.m[k]

    def grupos(k):
        md = abrir(k).metadata
        col = {md.schema.column(i).path: i for i in range(md.num_columns)}
        faixa = lambda g, c: md.row_group(g).column(col['bbox.' + c]).statistics
        return [(k, g) for g in range(md.num_row_groups) if faixa(g, 'xmin').min < LESTE and faixa(g, 'xmax').max > OESTE and faixa(g, 'ymin').min < NORTE and faixa(g, 'ymax').max > SUL]

    def ler(item):
        k, g = item
        for tentativa in range(4):
            try:
                x = abrir(k).read_row_groups([g], columns=COLUNAS)
                break
            except OSError:
                local.m.pop(k, None)
                if tentativa == 3:
                    raise
                time.sleep(2)
        x = x.filter(pa.array([bool(a) and a[0].get('country') == 'BR' for a in x['addresses'].to_pylist()]))
        caixa = x['bbox'].combine_chunks()
        return pa.table({**{c: x[c] for c in ['id', 'confidence', 'websites', 'emails', 'socials', 'phones', 'addresses', 'operating_status', 'basic_category']},
                         'nome': pc.struct_field(x['names'], 'primary'), 'brand': pc.struct_field(x['brand'], ['names', 'primary']), 'tax': pc.struct_field(x['taxonomy'], 'primary'),
                         'lon': caixa.field('xmin'), 'lat': caixa.field('ymin'),
                         'ds': pa.array([[s[0]['dataset'], s[0]['update_time']] if s else None for s in x['sources'].to_pylist()], pa.list_(pa.string()))})

    with cf.ThreadPoolExecutor(8) as p:
        itens = [i for gs in p.map(grupos, arquivos) for i in gs]
        partes = list(p.map(ler, itens))
    t = pa.concat_tables(partes)
    pq.write_table(t, saida, compression='zstd')
    print(len(t), 'lugares em', saida)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
