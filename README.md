# Freguesia

Encontra comércios no Brasil inteiro e sugere o que oferecer a cada um: contato, demanda, preço, roteiro de negociação e mensagem pronta.

## Como abrir

No navegador: https://gabriel-ribeiro-borba.github.io/freguesia/

No GitHub, clique em **Code** e depois em **Download ZIP**. Descompacte tudo e dê dois cliques em `index.html`. Não precisa instalar nada nem ter chave. A internet é usada para o mapa e para buscar bairros e outros países.

## O que tem

- **Hoje:** 20 comércios novos para falar, com o motivo e a mensagem pronta, e os retornos que vencem no dia.
- **Prévia:** cada um dos 11 serviços tem uma demonstração que funciona, com o nome do comércio e exemplos do ramo, para mandar por link. Produtos, nomes e números são inventados, e a página avisa que é prévia e não o canal oficial.
- **Proposta:** serviço, preço, prazo e pagamento editáveis, em PDF.
- **Pesquisar:** sugestões de todos os estados e busca em qualquer município do Brasil, com opção de incluir até 60 km em volta. Também aceita bairros e cidades de outros países.
- **Ficha do comércio:** contato, mapa, três ofertas possíveis, preço, passos da conversa e mensagem para o WhatsApp.
- **Clientes:** etapa, data de retorno, anotações, planilha e cópia de segurança.

## Limites

- Não ter site no cadastro não prova que o comércio não tem site. A ficha separa fato de hipótese.
- Os preços são estimativas. As fontes estão em Ajustes.
- A base brasileira não traz fotos. A lista mostra o mapa da rua, e a ficha abre as fotos no Google Maps e no Facebook.
- Clientes e anotações ficam só no navegador usado. Baixe a cópia de segurança de vez em quando.

## Atualizar a base

A Overture Maps publica uma versão por mês.

```
pip install pyarrow
python scripts/baixar_overture.py 2026-12-16.0 br.parquet
python scripts/montar_base.py br.parquet 2026-12-16
npm test
```

## Fontes e licenças

- Comércios do Brasil (`dados/` e `js/dados-iniciais.js`): Overture Maps Foundation, [overturemaps.org](https://overturemaps.org), tema Places. Registros de Meta, Microsoft, PinMeTo, Uberall, DAC e OpenTravel sob CDLA Permissive 2.0; da Foursquare sob Apache 2.0 (Copyright 2024 Foursquare Labs, Inc.); da AllThePlaces sob CC0. Os dados foram filtrados e resumidos. Detalhes em [docs.overturemaps.org/attribution](https://docs.overturemaps.org/attribution/).
- Comércios de outros países e mapa: © colaboradores do OpenStreetMap, ODbL. Mapa servido por OpenFreeMap. Busca de lugares por Photon.
- Municípios: IBGE, pelo pacote `municipios-br` (MIT).
- Ilustrações das prévias: Fluent Emoji, da Microsoft (MIT). QR Code: qrcode-generator (MIT).
- MapLibre GL JS (BSD), jsPDF (MIT), Figtree e Bricolage Grotesque (OFL): licenças em `vendor/` e `fontes/`.
