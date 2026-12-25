"""Gera uma página por serviço em p/<servico>/index.html, para o cartão do WhatsApp mostrar o serviço certo.

Uso: python scripts/montar_previas.py
As imagens de cada cartão ficam em p/cartoes/<servico>.png.
"""
import pathlib

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SITE = 'https://gabriel-ribeiro-borba.github.io/freguesia/'
SERVICOS = {
    'site': ('Prévia de site para o seu comércio', 'Abra para ver como poderia ficar.'),
    'cardapio': ('Prévia de cardápio digital', 'Monte um pedido e veja como ele chega no WhatsApp.'),
    'agenda': ('Prévia de agendamento online', 'Marque um horário e veja como aparece na agenda.'),
    'whatsapp': ('Prévia de atendimento automático', 'Converse como se fosse um cliente às 22h.'),
    'loja': ('Prévia de loja virtual', 'Faça uma compra de teste. Nada é cobrado.'),
    'catalogo': ('Prévia de catálogo online', 'Escolha um produto e veja como o cliente chama.'),
    'reservas': ('Prévia de reserva direta', 'Escolha as datas e veja o pedido chegar.'),
    'painel': ('Prévia de painel de vendas', 'Veja as vendas do dia e o que está parado, com números de exemplo.'),
    'ordem': ('Prévia de controle de ordens', 'Avance uma ordem e veja o aviso que o cliente recebe.'),
    'mensalidade': ('Prévia de controle de mensalidades', 'Quem pagou, quem venceu e a mensagem pronta.'),
    'google': ('Prévia de perfil no Google', 'Compare um perfil vazio com um perfil montado.'),
}
MODELO = '''<!doctype html>
<html lang="pt-BR" data-servico="{id}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{titulo}</title>
<meta name="description" content="{texto} É um exemplo, não um canal oficial.">
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="no-referrer">
<meta property="og:type" content="website">
<meta property="og:title" content="{titulo}">
<meta property="og:description" content="{texto} É um exemplo, não um canal oficial.">
<meta property="og:image" content="{site}p/cartoes/{id}.png">
<link rel="icon" href="{raiz}p/icone.svg" type="image/svg+xml">
<link rel="stylesheet" href="{raiz}p/previa.css">
</head>
<body>
<p id="faixa" class="faixa"></p>
<main id="site"><div class="espera"><h1>Abrindo a prévia…</h1></div></main>
<script>globalThis.F = {{ PASTA: '{raiz}' }};</script>
{scripts}
</body>
</html>
'''
def pagina(id, raiz):
    titulo, texto = SERVICOS[id]
    nomes = ['js/cidades.js', 'js/ofertas.js', 'js/categorias.js', 'js/nucleo.js', 'js/fonte.js', 'js/vendas.js', 'p/exemplos.js'] + (['vendor/qrcode.js'] if id == 'cardapio' else []) + ['p/previas.js', 'p/previa.js']
    return MODELO.format(id=id, titulo=titulo, texto=texto, site=SITE, raiz=raiz, scripts='\n'.join(f'<script src="{raiz}{n}"></script>' for n in nomes))
for id in SERVICOS:
    (RAIZ / 'p' / id).mkdir(exist_ok=True)
    (RAIZ / 'p' / id / 'index.html').write_text(pagina(id, '../../'))
(RAIZ / 'p/index.html').write_text(pagina('site', '../'))      # links antigos, de quando só havia a prévia de site
print(len(SERVICOS), 'prévias')
