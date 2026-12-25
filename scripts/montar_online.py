"""Monta a versão online (artefato privado do Claude): junta as cidades em poucos arquivos e tira o que precisa de rede externa.

Uso: python scripts/montar_online.py pasta-de-saida
"""
import json, pathlib, shutil, sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
saida = pathlib.Path(sys.argv[1])
shutil.copytree(RAIZ / 'css', saida / 'css'); shutil.copytree(RAIZ / 'fontes', saida / 'fontes', ignore=shutil.ignore_patterns('*.txt')); shutil.copytree(RAIZ / 'js', saida / 'js')
shutil.copy(RAIZ / 'favicon.svg', saida)
(saida / 'vendor').mkdir(); shutil.copy(RAIZ / 'vendor/jspdf.umd.min.js', saida / 'vendor')
(saida / 'dados').mkdir()
grupos, atual, tamanho = [], [], 0
for a in sorted((RAIZ / 'dados').glob('*.js')):
    t = a.read_text()
    if atual and tamanho + len(t) > 2_800_000:
        grupos.append(atual); atual, tamanho = [], 0
    atual.append((int(a.stem), t)); tamanho += len(t)
grupos.append(atual)
for n, g in enumerate(grupos):
    (saida / f'dados/g{n}.js').write_text(''.join(t for _, t in g))
(saida / 'js/modo.js').write_text(f"globalThis.F = globalThis.F || {{}};\nF.MODO = 'claude';\ndocument.documentElement.dataset.modo = 'claude';\nF.GRUPOS = {json.dumps([g[0][0] for g in grupos])};\nF.arquivoDe = ibge => 'g' + F.GRUPOS.findLastIndex(i => i <= ibge);\n")
h = (RAIZ / 'index.html').read_text()
h = h.replace('<link rel="stylesheet" href="vendor/maplibre-gl.css">\n', '').replace('<script src="vendor/maplibre-gl.js"></script>', '<script src="js/modo.js"></script>').replace(', viewport-fit=cover', '')
h = h.replace('<title>Freguesia</title>', '<title>Freguesia</title>\n<meta name="claude:search" content="Ferramenta em português para encontrar comércios do Brasil por cidade e ramo. Cada ficha traz telefone, oferta sugerida, preço estimado, roteiro de negociação e mensagem pronta, e uma lista acompanha os clientes em contato. Também: prospecção, captação de clientes, CRM simples.">')
h = h.replace('Mapa: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">colaboradores do OpenStreetMap</a> · <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a>. ', '')
(saida / 'index.html').write_text(h)
print(len(grupos), 'arquivos de dados')
