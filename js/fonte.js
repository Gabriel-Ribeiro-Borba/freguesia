// Brasil: arquivos em dados/, um por município, com base na Overture Maps. Abrem até sem servidor.
// Outros países: OpenStreetMap, consultado na hora e sem chave.
// Servidores escolhidos porque aceitam este uso; o overpass-api.de desaconselha uso comercial.
globalThis.F = globalThis.F || {};
(() => {
  const guardadas = new Map(), esperando = new Map();
  F.receber = (ibge, linhas) => guardadas.set(ibge, linhas);          // chamado por dados/<IBGE>.js
  F.carregarCidade = cid => {
    const pronta = () => (guardadas.get(cid.ibge) || []).map(l => F.daBase(l, cid));
    if (guardadas.has(cid.ibge)) return Promise.resolve(pronta());
    if ((F.SEM_BASE || []).includes(cid.ibge)) return Promise.resolve([]);
    if (!esperando.has(cid.ibge)) esperando.set(cid.ibge, new Promise((ok, erro) => {
      const s = document.createElement('script'); s.src = `${F.PASTA || ''}dados/${F.arquivoDe ? F.arquivoDe(cid.ibge) : cid.ibge}.js`;
      s.onload = () => ok(); s.onerror = () => { esperando.delete(cid.ibge); erro(new Error('arquivo')); };
      document.head.append(s);
    }));
    return esperando.get(cid.ibge).then(pronta);
  };
  // alcance 0 = só a cidade. Com ponto exato (bairro ou "perto de mim"), 0 vira 3 km em volta.
  F.buscarNaBase = async (local, alcance, ramos) => {
    const raio = alcance || 3, cidades = local.ponto || alcance ? F.CIDADES.filter(c => F.distanciaKm(local, { lat: c[3], lon: c[4] }) <= (local.ponto ? raio + 45 : raio)).map(F.cidade) : [];
    if (local.ibge && !cidades.some(c => c.ibge === local.ibge)) cidades.push(F.cidade(F.CIDADES.find(c => c[0] === local.ibge)));
    const listas = await Promise.all(cidades.map(F.carregarCidade));
    return F.limpar(listas.flat().filter(c => ramos.includes(c.ramo) && (!local.ponto || F.distanciaKm(local, c) <= raio)));
  };

  F.SERVIDORES = ['https://overpass.private.coffee/api/interpreter', 'https://maps.vk.com/osm/tools/overpass/api/interpreter'];
  const espera = (sinal, ms) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), ms); sinal?.addEventListener('abort', () => c.abort()); return [c.signal, () => clearTimeout(t)]; };

  F.consulta = (lat, lon, raio, ramos, maxCom = 300, maxSem = 200) => {
    const porChave = {};
    for (const id of ramos) for (const [k, vs] of Object.entries(F.RAMOS[id].osm)) (porChave[k] ||= new Set(), vs.forEach(v => porChave[k].add(v)));
    const partes = Object.entries(porChave).map(([k, s]) => `nwr(around:${Math.round(raio)},${lat},${lon})["name"]["${k}"${s.has('*') ? '' : `~"^(${[...s].join('|')})$"`}];`).join('');
    const contato = '[~"^(phone|mobile|whatsapp|email|instagram|contact:(phone|mobile|whatsapp|email|instagram|facebook))$"~"."]';
    return `[out:json][timeout:40];(${partes})->.t;nwr.t${contato}->.c;.c out center tags ${maxCom};(.t; - .c;)->.r;.r out center tags ${maxSem};`;
  };

  F.pedirOverpass = async (q, sinal) => {
    let ultimo;
    for (const s of F.SERVIDORES) {
      const [sig, fim] = espera(sinal, 45000);
      try {
        const r = await fetch(s, { method: 'POST', body: new URLSearchParams({ data: q }), signal: sig, headers: F.CABECALHOS });
        if (!r.ok) throw new Error('resposta ' + r.status);
        const j = await r.json();
        if (j.remark && /error|timed out/i.test(j.remark) && !j.elements?.length) throw new Error('tempo esgotado');
        return j.elements || [];
      } catch (e) { if (sinal?.aborted) throw e; ultimo = e; } finally { fim(); }
    }
    throw ultimo;
  };

  F.buscarComercios = async (local, raioKm, ramos, sinal) => {
    const els = await F.pedirOverpass(F.consulta(local.lat, local.lon, raioKm * 1000, ramos), sinal);
    return F.limpar(els.map(e => F.montar(e, local)).filter(Boolean));
  };
  // Tira o mesmo comércio cadastrado duas vezes (ponto e prédio).
  F.limpar = lista => {
    const vistos = new Map();
    for (const c of lista) {
      const k = F.semAcento(c.nome), igual = (vistos.get(k) || []).find(o => F.distanciaKm(o, c) < 0.08);
      if (igual) continue;
      vistos.set(k, [...(vistos.get(k) || []), c]);
    }
    return [...vistos.values()].flat().sort((a, b) => F.prioridade(b).pontos - F.prioridade(a).pontos);
  };

  // Bairros e lugares fora do Brasil. Só é chamado quando a pessoa envia a busca.
  F.acharLugares = async (texto, sinal) => {
    const [sig, fim] = espera(sinal, 15000);
    try {
      const r = await fetch('https://photon.komoot.io/api/?limit=8&q=' + encodeURIComponent(texto), { signal: sig });
      if (!r.ok) throw new Error('resposta ' + r.status);
      const uf = n => (F.ESTADOS.find(e => F.semAcento(e[1]) === F.semAcento(n)) || [''])[0];
      const vistos = new Set();
      return (await r.json()).features.map(({ geometry: g, properties: p }) => {
        const pais = p.countrycode || '', cidade = p.city || (p.osm_key === 'place' || p.osm_key === 'boundary' ? p.name : '') || p.county || p.name;
        const rot = [...new Set([p.name, p.district, p.city, p.state, pais === 'BR' ? '' : p.country].filter(Boolean))].join(', ');
        return { rotulo: rot, cidade, uf: pais === 'BR' ? uf(p.state) : '', pais, paisNome: p.country || '', lat: g.coordinates[1], lon: g.coordinates[0], ponto: true };
      }).filter(l => l.rotulo && !vistos.has(l.rotulo) && vistos.add(l.rotulo));
    } finally { fim(); }
  };
  F.ESTADOS = [['AC','Acre'],['AL','Alagoas'],['AP','Amapá'],['AM','Amazonas'],['BA','Bahia'],['CE','Ceará'],['DF','Distrito Federal'],['ES','Espírito Santo'],['GO','Goiás'],['MA','Maranhão'],['MT','Mato Grosso'],['MS','Mato Grosso do Sul'],['MG','Minas Gerais'],['PA','Pará'],['PB','Paraíba'],['PR','Paraná'],['PE','Pernambuco'],['PI','Piauí'],['RJ','Rio de Janeiro'],['RN','Rio Grande do Norte'],['RS','Rio Grande do Sul'],['RO','Rondônia'],['RR','Roraima'],['SC','Santa Catarina'],['SP','São Paulo'],['SE','Sergipe'],['TO','Tocantins']];
})();
