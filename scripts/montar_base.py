"""Monta a base de comércios do Brasil (dados/<codigo IBGE>.js) e a página inicial.

Entrada: um parquet com os lugares do Brasil da Overture Maps (tema places), gerado por baixar_overture.py.
Uso: python scripts/montar_base.py /caminho/br.parquet 2026-12-16
"""
import collections, json, math, pathlib, re, shutil, sys, unicodedata
import pyarrow.parquet as pq

RAIZ = pathlib.Path(__file__).resolve().parent.parent
POR_RAMO, CONFIANCA = 45, 0.6

# A ordem é a do objeto F.RAMOS em js/categorias.js.
RAMOS = {
    'restaurante': 'restaurant pizza_restaurant brazilian_restaurant burger_restaurant fast_food_restaurant barbecue_restaurant buffet_restaurant diner steakhouse italian_restaurant sushi_restaurant japanese_restaurant seafood_restaurant sandwich_shop hot_dog_restaurant chicken_restaurant food_truck_stand food_delivery_service caterer cafeteria',
    'bar': 'bar bar_and_grill_restaurant pub beer_bar cocktail_bar lounge gastropub brewery',
    'cafe': 'bakery cafe coffee_shop ice_cream_shop dessert_shop candy_store chocolatier smoothie_juice_bar',
    'beleza': 'beauty_salon barber hair_salon nail_salon spa tattoo_and_piercing skin_care_and_makeup makeup_artist massage_therapy tanning_salon laser_hair_removal medical_spa',
    'saude': 'dental_clinic general_dentistry orthodontics cosmetic_dentistry doctors_office physical_therapy psychology psychotherapy counseling nutrition_service podiatry dermatology speech_therapy vision_or_eye_care_clinic pediatric_clinic',
    'pet': 'pet_store pet_groomer veterinarian animal_or_pet_service',
    'academia': 'gym pilates_studio martial_arts_club dance_studio yoga_studio sport_or_fitness_facility fitness_trainer',
    'oficina': 'automotive_repair auto_parts_store tire_dealer_and_repair automotive_service motorcycle_repair auto_body_shop auto_detailing bike_store bike_repair_maintenance car_stereo_store truck_repair used_auto_dealer motorcycle_dealer',
    'hospedagem': 'hotel bed_and_breakfast inn hostel lodge lodging holiday_rental_home',
    'moda': 'clothing_store womens_clothing_store mens_clothing_store childrens_clothing_store shoe_store jewelry_store fashion_accessories_store lingerie_store fashion_boutique fashion_and_apparel_store beauty_supply_store bridal_shop fabric_store sportswear_store uniform_store second_hand_store luggage_store',
    'casa': 'furniture_store building_supply_store hardware_store home_goods_store mattress_store home_improvement_store appliance_store lighting_store carpet_store nursery_and_gardening_store glass_and_mirror_sales_service hardware_home_and_garden_store granite_supplier linen_store lumber_store',
    'mercado': 'grocery_store butcher_shop convenience_store health_food_store liquor_store produce_store delicatessen food_and_beverage_store specialty_foods_store fishmonger',
    'farmacia': 'pharmacy eyewear_store vitamin_and_supplement_store medical_supply_store',
    'escritorio': 'attorney_or_law_firm accountant insurance_agency architectural_designer engineering_service travel_service tour_operator legal_service interior_design financial_advising employment_law criminal_defense_law',
    'imobiliaria': 'real_estate_agent real_estate_service property_management',
    'ensino': 'language_school driving_school music_school preschool day_care_preschool tutoring_service specialty_school vocational_and_technical_school private_school',
    'tecnologia': 'mobile_phone_store electronics_store computer_store it_service_and_computer_repair',
    'presentes': 'flowers_and_gifts_store arts_crafts_and_hobby_store party_supply_store bookstore toy_store office_supply_store musical_instrument_store sporting_goods_store',
    'servicos': 'printing_service laundromat car_wash key_and_locksmith sewing_and_alterations metal_fabricator appliance_repair_service hvac_service carpenter electrician event_photography_service sign_making t_shirt_printing_service party_and_event_planning home_cleaning pest_control_service solar_installation pool_cleaning painting funeral_service',
}
ORDEM = list(RAMOS)
DE = {c: ORDEM.index(r) for r, cs in RAMOS.items() for c in cs.split()}
FORA = re.compile(r'\b(ubs|upa|caps|sus|prefeitura|secretaria|municipal|estadual|federal|igreja|paroquia|sindicato|associacao|assembleia|sesc|senac|senai|sebrae|sicoob|sicredi|vende-se|aluga-se|fechad[oa]|escola estadual|grupo de|mcdonald|burger king|subway|boticario|cacau show|drogasil|droga raia|pague menos|havaianas|hering|carrefour|assai|atacadao|smart ?fit|wizard|ccaa|kumon|localiza|chilli beans|habib|giraffas|bob s|ortobom|magazine luiza|magalu|casas bahia|claro|vivo|tim|natura|avon|mary kay|o boticario|quem disse berenice|jequiti|hinode|re/?max|century 21|uber|ifood|correios|petrobras|ipiranga|shell|remax|oi|spoleto|china in box|dominos?|pizza hut|kopenhagen|havan|riachuelo|renner|marisa|pernambucanas|c&a|localfrio|unimed|hapvida|sorridents|odontocompany|oral sin|oticas diniz|cna|fisk|uniasselvi|unopar|anhanguera|estacio|unip|cruzeiro do sul)\b')
GRATIS = re.compile(r'@(gmail|hotmail|outlook|yahoo|live|icloud|bol|uol|terra|ig|msn|globo|r7|zipmail|me|oi|globomail|ymail)\.', re.I)


def sem(t):
    return ''.join(c for c in unicodedata.normalize('NFD', t or '') if not unicodedata.combining(c)).lower().strip()


def fone(v):
    d = re.sub(r'\D', '', v or '')
    if not d.startswith('55') or len(d) not in (12, 13):
        return None
    d = d[2:]
    if d[0] == '0' or d[1] == '0' or re.search(r'(\d)\1{6}', d):
        return None
    if len(d) == 11 and d[2] == '9' and d[3] in '6789' or len(d) == 10 and d[2] in '2345':
        return d
    if len(d) == 10 and d[2] in '6789':   # celular escrito sem o nono dígito
        return d[:2] + '9' + d[2:]
    return None


def km(a, b, c, d):
    r = math.pi / 180
    h = math.sin((c - a) * r / 2) ** 2 + math.cos(a * r) * math.cos(c * r) * math.sin((d - b) * r / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


def main(entrada, versao):
    linhas = [json.loads(l.rstrip(',')) for l in (RAIZ / 'js/cidades.js').read_text().splitlines() if l.startswith('[')]
    cid = {(sem(c[1]), c[2]): c for c in linhas}
    cont, usos, cidades_nome, brutos = collections.Counter(), collections.Counter(), collections.defaultdict(set), []
    cols = ['id', 'nome', 'confidence', 'websites', 'emails', 'socials', 'phones', 'addresses', 'operating_status', 'brand', 'tax', 'lon', 'lat', 'ds']
    for lote in pq.ParquetFile(entrada).iter_batches(100_000, columns=cols):
        for r in lote.to_pylist():
            cont['total'] += 1
            ramo = DE.get(r['tax'])
            if ramo is None or (r['operating_status'] or 'open') != 'open' or not r['phones']:
                continue
            fones = list(dict.fromkeys(f for f in map(fone, r['phones']) if f))
            for f in fones:
                usos[f] += 1
            a = r['addresses'][0]
            c = cid.get((sem(a['locality']), (a['region'] or '')[-2:]))
            nome = re.sub(r'\s+', ' ', ''.join(x for x in r['nome'] or '' if unicodedata.category(x)[0] not in 'CS' or x in '&+|').replace('|', '-')).strip(' -')
            if c:
                cidades_nome[sem(nome)].add(c[0])
            if r['confidence'] < CONFIANCA or r['brand'] or not fones or not c:
                cont['sem cidade' if not c else 'fraco'] += 1
                continue
            if not 3 <= len(nome) <= 60 or not re.search('[A-Za-z]{2}', nome) or FORA.search(sem(nome)):
                cont['nome'] += 1
                continue
            if km(c[3], c[4], r['lat'], r['lon']) > 60:
                cont['longe'] += 1
                continue
            site = (r['websites'] or [''])[0] or ''
            site = re.sub(r'[?#].*$', '', site)[:90]
            mail = next((m.strip().lower() for m in r['emails'] or [] if re.fullmatch(r'[^\s@<>"\']+@[^\s@<>"\']+\.\w+', m.strip())), '')
            soc = ' '.join(r['socials'] or [])
            ig = re.search(r'instagram\.com/([\w.]{2,30})', soc + ' ' + site)
            fb = re.search(r'facebook\.com/(\d{6,20}|[\w.]{3,50})', soc)
            brutos.append((c[0], ramo, nome, fones[:2], site, mail, ig[1] if ig else '', fb[1] if fb else '', r['confidence'], r['lat'], r['lon'], re.sub(r'\s+', ' ', a['freeform'] or '')[:70].strip(' ,-'), r['id'], (r['ds'] or ['', ''])[1][:7]))
    print(dict(cont), 'candidatos', len(brutos))

    def nota(b):
        f, site, mail = b[3], b[4], b[5]
        social = bool(re.search(r'instagram|facebook|linktr|wa\.me|whatsapp|ifood', site))
        dominio = bool(mail) and not GRATIS.search(mail)
        return 3 * any(len(x) == 11 for x in f) + (3 if not site or social else -4) - 2 * (dominio and not site) + 3 * b[8] + 0.3 * bool(mail) + 0.3 * bool(b[11])

    grupos = collections.defaultdict(list)
    for b in brutos:
        if len(cidades_nome[sem(b[2])]) >= 6 or min(usos[f] for f in b[3]) > 2:
            continue
        grupos[b[0], b[1]].append(b)
    por_cidade = collections.defaultdict(list)
    for (ibge, _), bs in grupos.items():
        vistos = set()
        n = 0
        for b in sorted(bs, key=nota, reverse=True):
            ch = {sem(b[2]), *b[3]}
            if ch & vistos:
                continue
            vistos |= ch
            por_cidade[ibge].append(b)
            n += 1
            if n == POR_RAMO:
                break

    pasta = RAIZ / 'dados'
    shutil.rmtree(pasta, ignore_errors=True)
    pasta.mkdir()
    # id, nome, ramo, lat, lon, rua, telefones, site, instagram, e-mail, facebook, confiança %, mês da informação
    compacto = lambda b: [b[12].replace('-', '')[:12], b[2], b[1], round(b[9], 5), round(b[10], 5), b[11], ' '.join(b[3]), b[4], b[6], b[5], b[7], round(b[8] * 100), b[13]]
    j = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':')).replace('\u2028', '').replace('\u2029', '')
    total = 0
    for ibge, bs in por_cidade.items():
        bs.sort(key=nota, reverse=True)
        total += len(bs)
        (pasta / f'{ibge}.js').write_text(f'F.receber({ibge},[\n' + ',\n'.join(j(compacto(b)) for b in bs) + '\n]);\n')

    # Página inicial: capital e maior cidade do interior de cada estado, um comércio por ramo.
    inicio = {}
    ufs = collections.defaultdict(list)
    for c in linhas:
        ufs[c[2]].append(c)
    for i, cs in enumerate(ufs.values()):
        for c in [next(x for x in cs if x[8])] + [x for x in cs if not x[8]][:1]:
            vistos, sel = set(), []
            for k in range(len(ORDEM)):      # cada cidade começa por um ramo diferente
                alvo = (k * 7 + len(inicio) * 3) % len(ORDEM)
                b = next((b for b in por_cidade[c[0]] if b[1] == alvo), None)
                if b and not b[4]:
                    sel.append(compacto(b))
                if len(sel) == 9:
                    break
            inicio[c[0]] = sel
    (RAIZ / 'js/dados-iniciais.js').write_text(
        '// Seleção de comércios reais para a página inicial. Fonte: Overture Maps Foundation (ver README).\nglobalThis.F = globalThis.F || {};\n'
        f'F.VERSAO_BASE = {j(versao)};\nF.TOTAL_BASE = {total};\nF.CIDADES_COM_BASE = {len(por_cidade)};\nF.SEM_BASE = {j(sorted(c[0] for c in linhas if c[0] not in por_cidade))};\nF.INICIO_BRUTO = {{\n' + ',\n'.join(f'{k}:{j(v)}' for k, v in inicio.items()) + '\n};\n')
    print('comércios', total, 'cidades', len(por_cidade), 'início', sum(map(len, inicio.values())))
    c = collections.Counter(b[1] for bs in por_cidade.values() for b in bs)
    print({ORDEM[k]: v for k, v in c.items()})
    al = [b for bs in por_cidade.values() for b in bs]
    print('celular', sum(any(len(f) == 11 for f in b[3]) for b in al), 'sem site', sum(not b[4] for b in al), 'instagram', sum(bool(b[6]) for b in al), 'e-mail', sum(bool(b[5]) for b in al), 'facebook', sum(bool(b[7]) for b in al))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
