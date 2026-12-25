// Regras do Freguesia: transforma um registro do OpenStreetMap em um comércio com contato,
// demanda, preço e negociação. Sem rede e sem tela, para poder ser testado.
globalThis.F = globalThis.F || {};
(() => {
  const semAcento = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  F.semAcento = semAcento;

  /* ---------- Lugares ---------- */
  F.distanciaKm = (a, b) => {
    const r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lon - a.lon) * r;
    const h = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  };
  const linhaCidade = c => c && { ibge: c[0], nome: c[1], uf: c[2], lat: c[3], lon: c[4], pop: c[5], ddd: c[6], pib: c[7], capital: !!c[8] };
  F.cidade = linhaCidade;
  F.buscarCidades = (texto, max = 7) => {
    const [n, uf] = semAcento(texto).split(/\s*[,/-]\s*(?=[a-z]{2}$)/);
    if (n.length < 2) return [];
    const inicio = [], meio = [];
    for (const c of F.CIDADES) {                       // já vem da maior para a menor
      if (uf && c[2].toLowerCase() !== uf) continue;
      const nome = semAcento(c[1]);
      if (nome.startsWith(n)) inicio.push(c); else if (nome.includes(' ' + n)) meio.push(c);
      if (inicio.length >= max) break;
    }
    return inicio.concat(meio).slice(0, max).map(linhaCidade);
  };
  F.acharCidade = (nome, uf) => {
    const n = semAcento(nome);
    return linhaCidade(F.CIDADES.find(c => semAcento(c[1]) === n && (!uf || c[2] === uf)));
  };
  F.REGIOES = {
    Norte: 'AC AM AP PA RO RR TO', Nordeste: 'AL BA CE MA PB PE PI RN SE',
    'Centro-Oeste': 'DF GO MS MT', Sudeste: 'ES MG RJ SP', Sul: 'PR RS SC'
  };
  F.regiaoDe = uf => Object.keys(F.REGIOES).find(r => F.REGIOES[r].split(' ').includes(uf)) || '';

  /* ---------- Contatos ---------- */
  F.url = v => {
    if (!v) return '';
    let t = String(v).split(';')[0].trim();
    if (!/^https?:\/\//i.test(t)) t = /^[\w-]+(\.[\w-]+)+(\/|$|\?)/.test(t) ? 'https://' + t : '';
    try { const u = new URL(t); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch { return ''; }
  };
  const SOCIAIS = /(^|\.)(instagram\.com|facebook\.com|fb\.com|fb\.me|linktr\.ee|linktree\.com|wa\.me|whatsapp\.com|tiktok\.com|ifood\.com\.br|beacons\.ai|bio\.link|twitter\.com|x\.com|youtube\.com)$/i;
  F.ehRedeSocial = u => { try { return SOCIAIS.test(new URL(u).hostname); } catch { return false; } };

  F.telefones = (bruto, pais, ddd) => String(bruto || '').split(/[;,/]|\s+ou\s+/i).map(parte => {
    const mais = parte.trim().startsWith('+');
    let d = parte.replace(/\D/g, '');
    if (!d) return null;
    if (pais !== 'BR' || (mais && !d.startsWith('55'))) {
      return d.length >= 6 ? { texto: parte.trim(), discar: (mais ? '+' : '') + d, tipo: 'internacional', wa: mais ? d : '' } : null;
    }
    if (/^0?[3589]00\d{6,7}$/.test(d) || /^(400\d|300\d)\d{4}$/.test(d)) return { texto: parte.trim(), discar: d, tipo: 'central', wa: '' };
    if (d.startsWith('55') && d.length >= 12) d = d.slice(2);
    d = d.replace(/^0+/, '');
    if (d.length >= 12) d = d.slice(2);                // prefixo de operadora (0XX)
    let dddPresumido = false;
    if ((d.length === 8 || d.length === 9) && ddd) { d = ddd + d; dddPresumido = true; }
    if (d.length !== 10 && d.length !== 11) return null;
    const celular = d.length === 11 && d[2] === '9';
    if (d.length === 11 && !celular) return null;
    const n = d.slice(2), corte = n.length - 4;
    return { texto: `(${d.slice(0, 2)}) ${n.slice(0, corte)}-${n.slice(corte)}`, discar: '+55' + d, tipo: celular ? 'celular' : 'fixo', wa: celular ? '55' + d : '', dddPresumido };
  }).filter(Boolean);

  const usuario = (v, host) => {
    if (!v) return '';
    let t = String(v).split(';')[0].trim();
    if (/https?:|\.com/i.test(t)) {
      const u = F.url(t); if (!u || !new URL(u).hostname.includes(host)) return '';
      t = new URL(u).pathname.split('/').filter(Boolean)[0] || '';
      if (/^(p|reel|reels|explore|stories|pages|profile\.php|groups|share)$/i.test(t)) return '';
    }
    t = t.replace(/^@/, '');
    return /^[\w.-]{2,60}$/.test(t) ? t : '';
  };

  F.contatosDe = (tags, pais, ddd) => {
    const t = tags, fones = [], vistos = new Set();
    const zap = F.telefones(t['contact:whatsapp'] || t.whatsapp, pais, ddd);
    zap.forEach(f => { f.wa = f.wa || f.discar.replace(/\D/g, ''); f.confirmado = true; });
    for (const f of [...zap, ...['contact:mobile', 'mobile', 'contact:phone', 'phone'].flatMap(k => F.telefones(t[k], pais, ddd))]) {
      if (!vistos.has(f.discar)) { vistos.add(f.discar); fones.push(f); }
    }
    const site = F.url(t.website || t['contact:website'] || t.url);
    const mail = String(t.email || t['contact:email'] || '').split(/[;,\s]/)[0].trim();
    return {
      fones, site,
      email: /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(mail) ? mail : '',
      instagram: usuario(t['contact:instagram'] || t.instagram, 'instagram') || (/instagram\.com/i.test(site) ? usuario(site, 'instagram') : ''),
      facebook: usuario(t['contact:facebook'] || t.facebook, 'facebook') || (/facebook\.com/i.test(site) ? usuario(site, 'facebook') : '')
    };
  };

  /* ---------- Fotos ---------- */
  F.fotoDe = t => {
    const commons = n => ({ url: 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(n.replace(/ /g, '_')) + '?width=960', credito: 'Wikimedia Commons', pagina: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(n.replace(/ /g, '_')) });
    const c = String(t.wikimedia_commons || '').split(';')[0].trim();
    if (/^(File|Ficheiro|Arquivo|Image):.+\.(jpe?g|png|webp)$/i.test(c)) return commons(c.slice(c.indexOf(':') + 1));
    const i = String(t.image || '').split(';')[0].trim();
    const m = i.match(/commons\.wikimedia\.org\/wiki\/(?:File|Image):([^?#]+)/i) || i.match(/^(?:File|Image):(.+)$/i);
    if (m) { try { return commons(decodeURIComponent(m[1])); } catch { return null; } }
    const u = F.url(i);
    if (u.startsWith('https:') && /\.(jpe?g|png|webp)(\?|$)/i.test(u)) return { url: u, credito: new URL(u).hostname, pagina: u };
    if (/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(t.panoramax || '')) return { url: `https://api.panoramax.xyz/api/pictures/${t.panoramax}/sd.jpg`, credito: 'Panoramax', pagina: `https://api.panoramax.xyz/#focus=pic&pic=${t.panoramax}` };
    return null;
  };

  /* ---------- De registro para comércio ---------- */
  F.ramoDe = tags => {
    for (const [id, r] of Object.entries(F.RAMOS))
      for (const [k, vs] of Object.entries(r.osm))
        if (tags[k] && (vs[0] === '*' || vs.includes(tags[k]))) return id;
    return null;
  };
  const PUBLICO = /\b(ubs|upa|caps|sus|posto de saude|unidade basica|unidade de saude|centro de saude|municipal|estadual|prefeitura|secretaria|cras|creas|psf|esf|usf|sesc|senac|senai|sebrae)\b/;
  // Linha compacta de dados/<IBGE>.js (Overture Maps).
  F.daBase = (l, cid) => {
    const [id, nome, ramo, lat, lon, rua, fones, site, instagram, email, facebook, confianca, atualizado] = l;
    return { id: `b-${cid.ibge}-${id}`, fonte: 'overture', nome, ramo: Object.keys(F.RAMOS)[ramo], lat, lon, pais: 'BR', cidade: cid.nome, uf: cid.uf, paisNome: 'Brasil', rua, bairro: '', horario: '', rede: '',
      contato: { fones: fones.split(' ').flatMap(f => F.telefones(f, 'BR')), site: F.url(site), email, instagram: usuario(instagram, 'instagram'), facebook: usuario(facebook, 'facebook') },
      foto: null, confianca, data: F.VERSAO_BASE || '', atualizado };
  };
  F.nomeFonte = c => c.fonte === 'overture' ? 'Overture Maps' : 'OpenStreetMap';
  // E-mail com domínio próprio é pista de que pode existir um site.
  F.dominioProprio = c => {
    const d = (c.contato.email.split('@')[1] || '').toLowerCase();
    return d && !/^(gmail|hotmail|outlook|yahoo|live|icloud|bol|uol|terra|ig|msn|globo|globomail|r7|zipmail|me|oi|ymail)\./.test(d) ? d : '';
  };
  F.montar = (el, local) => {
    const t = el.tags || {};
    if (!t.name || t.disused || t.abandoned || /government|public/.test(`${t['operator:type'] || ''} ${t.ownership || ''}`)) return null;
    const ramo = F.ramoDe(t);
    if (!ramo || PUBLICO.test(semAcento(t.name)) || PUBLICO.test(semAcento(t.operator))) return null;
    const lat = el.lat ?? el.center?.lat, lon = el.lon ?? el.center?.lon;
    if (lat == null || lon == null) return null;
    const pais = local.pais || 'BR';
    const cid = pais === 'BR' ? F.acharCidade(t['addr:city'], local.uf) || F.acharCidade(local.cidade, local.uf) : null;
    return {
      id: `${el.type}-${el.id}`, fonte: 'osm', nome: t.name, ramo, lat, lon, pais,
      cidade: cid?.nome || t['addr:city'] || local.cidade, uf: cid?.uf || local.uf || '', paisNome: local.paisNome || 'Brasil',
      rua: [t['addr:street'], t['addr:housenumber']].filter(Boolean).join(', '),
      bairro: t['addr:suburb'] || t['addr:neighbourhood'] || '',
      horario: t.opening_hours || '',
      rede: t.brand || (t['brand:wikidata'] ? t.name : ''),
      contato: F.contatosDe(t, pais, cid?.ddd), foto: F.fotoDe(t), data: local.data || new Date().toISOString().slice(0, 10)
    };
  };

  // Junta o que a pessoa conferiu ou anotou com o que veio da fonte.
  F.comAnotacoes = (c, ficha) => {
    const n = ficha?.contato || {}, k = { ...c.contato, fones: [...c.contato.fones] };
    if (n.fone) k.fones = [...F.telefones(n.fone, c.pais, F.acharCidade(c.cidade, c.uf)?.ddd).map(f => ({ ...f, seu: true })), ...k.fones];
    if (n.instagram) k.instagram = usuario(n.instagram, 'instagram') || k.instagram;
    if (n.email) k.email = n.email;
    if (n.site) k.site = F.url(n.site) || k.site;
    if (ficha?.semZap) k.fones = k.fones.map(f => f.seu ? f : { ...f, wa: '', confirmado: false });
    return { ...c, contato: k, conferido: ficha?.site || '' };
  };

  /* ---------- Sinais: o que é fato e o que é hipótese ---------- */
  F.situacaoSite = c => {
    if (c.conferido === 'nao') return 'conferido-sem';
    if (c.conferido === 'sim') return 'conferido-com';
    if (!c.contato.site) return 'sem-cadastro';
    return F.ehRedeSocial(c.contato.site) ? 'rede-social' : 'com-site';
  };
  F.sinais = c => {
    const s = [], sit = F.situacaoSite(c), k = c.contato, ramo = F.RAMOS[c.ramo];
    if (sit === 'conferido-sem') s.push({ tipo: 'fato', texto: 'Você procurou e não encontrou site próprio.' });
    if (sit === 'conferido-com') s.push({ tipo: 'fato', texto: 'Você conferiu: já existe site próprio.' });
    if (sit === 'rede-social') s.push({ tipo: 'fato', texto: `O endereço de site cadastrado leva para ${new URL(k.site).hostname.replace(/^www\./, '')}, e não para um site próprio.` });
    if (sit === 'com-site') s.push({ tipo: 'fato', texto: 'Há um site cadastrado. Abra e veja se funciona bem no celular.' });
    if (sit === 'sem-cadastro') {
      s.push({ tipo: 'fato', texto: `Não há site no cadastro (${F.nomeFonte(c)}).` });
      s.push({ tipo: 'hipotese', texto: 'Pode não ter site próprio. O cadastro pode estar incompleto, então confira antes de falar.' });
      if (F.dominioProprio(c)) s.push({ tipo: 'hipotese', texto: `O e-mail usa o domínio ${F.dominioProprio(c)}. Teste esse endereço no navegador, porque pode haver um site ali.` });
    }
    if (c.confianca) s.push({ tipo: 'fato', texto: `A base dá ${c.confianca}% de confiança de que este comércio existe neste lugar${c.atualizado ? `. Informação de ${c.atualizado.split('-').reverse().join('/')}` : ''}.` });
    if (c.fonte === 'osm' && !c.horario) s.push({ tipo: 'fato', texto: 'O horário de funcionamento não está no cadastro.' });
    if (c.rede) s.push({ tipo: 'fato', texto: `Faz parte da marca ${c.rede}. A decisão pode ser da matriz.` });
    s.push({ tipo: 'hipotese', texto: `Comum neste ramo: ${ramo.dor}. Pergunte antes de afirmar.` });
    return s;
  };

  F.prioridade = c => {
    const k = c.contato, sit = F.situacaoSite(c), motivos = []; let p = 0;
    const some = (n, m) => { p += n; motivos.push(m); };
    if (k.fones.some(f => f.wa && f.tipo !== 'internacional')) some(3, k.fones.some(f => f.confirmado) ? 'tem WhatsApp cadastrado' : 'tem celular para tentar WhatsApp');
    else if (k.fones.length) some(2, 'tem telefone');
    else if (k.instagram || k.email) some(1, k.instagram ? 'tem Instagram' : 'tem e-mail');
    else some(-3, 'falta achar um contato');
    if (sit === 'conferido-sem') some(4, 'você confirmou que não tem site');
    else if (sit === 'rede-social') some(3, 'usa rede social no lugar do site');
    else if (sit === 'sem-cadastro') { some(2, 'sem site no cadastro'); if (F.dominioProprio(c)) some(-2, 'e-mail com domínio próprio, pode ter site'); }
    else some(-1, 'já tem site');
    if (c.confianca >= 90) some(1, 'cadastro bem confiável'); else if (c.confianca && c.confianca < 75) some(-1, 'cadastro menos confiável');
    if (c.rede) some(-4, 'faz parte de uma rede');
    return { pontos: p, nivel: p >= 6 ? 'Alta' : p >= 3 ? 'Média' : 'Baixa', motivos };
  };

  /* ---------- Demanda ---------- */
  F.demandas = c => {
    const sit = F.situacaoSite(c), r = F.RAMOS[c.ramo], semSite = sit !== 'com-site' && sit !== 'conferido-com';
    const lista = r.ofertas.map((id, i) => {
      let peso = 10 - i * 2, motivo = `Costuma ajudar neste ramo, onde é comum ter ${r.dor}.`, certeza = 'hipotese';
      if (id === 'site' || id === 'reservas') {
        if (!semSite) { peso -= 7; motivo = 'Já existe site. Só vale oferecer uma reforma se ele estiver lento, antigo ou ruim no celular.'; }
        else if (sit === 'conferido-sem') { peso += 6; motivo = 'Você confirmou que não há site próprio.'; certeza = 'fato'; }
        else if (sit === 'rede-social') { peso += 5; motivo = 'O link cadastrado como site é uma rede social ou outro serviço.'; certeza = 'fato'; }
        else { peso += 3; motivo = 'Não há site no cadastro. Confira no Google antes de oferecer.'; if (F.dominioProprio(c)) { peso -= 5; motivo = `Não há site no cadastro, mas o e-mail usa o domínio ${F.dominioProprio(c)}. Teste esse endereço antes de oferecer.`; } }
      }
      if (id === 'google' && c.fonte === 'osm' && !c.horario) { peso += 2; motivo = 'O horário não aparece no cadastro. Veja se no Google também está incompleto.'; }
      if (id === 'loja' && semSite) { peso -= 2; }
      return { id, peso, motivo, certeza };
    });
    return lista.sort((a, b) => b.peso - a.peso).slice(0, 3);
  };

  /* ---------- Preço ---------- */
  const redondo = v => { const p = v < 1000 ? 50 : v < 5000 ? 100 : 250; return Math.max(p, Math.round(v / p) * p); };
  F.dinheiro = v => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
  F.preco = (c, idOferta, experiencia = 'inicio') => {
    const o = F.OFERTAS[idOferta], r = F.RAMOS[c.ramo], x = F.EXPERIENCIA[experiencia] || F.EXPERIENCIA.inicio;
    const cid = c.pais === 'BR' ? F.acharCidade(c.cidade, c.uf) : null;
    let pos = 0.4; const fatores = [];
    if (r.porte >= 0.3) { pos += r.porte * 0.35; fatores.push(`sobe: ${r.nome.toLowerCase()} costuma ter venda de valor maior`); }
    else if (r.porte <= -0.2) { pos += r.porte * 0.5; fatores.push(`desce: ${r.nome.toLowerCase()} costuma ter venda de valor menor`); }
    if (cid) {
      if (cid.pop >= 1e6) { pos += 0.12; fatores.push('sobe: cidade com mais de 1 milhão de habitantes'); }
      else if (cid.pop < 1e5) { pos -= 0.12; fatores.push('desce: cidade com menos de 100 mil habitantes'); }
      if (cid.pib >= 60000) { pos += 0.08; fatores.push('sobe: município com PIB por pessoa alto'); }
      else if (cid.pib && cid.pib < 25000) { pos -= 0.08; fatores.push('desce: município com PIB por pessoa baixo'); }
    }
    if (x.fator !== 1) fatores.push(`${x.fator < 1 ? 'desce' : 'sobe'}: sua experiência ("${x.nome}")`);
    pos = Math.min(1, Math.max(0.05, pos));
    const no = ([a, b]) => (a + (b - a) * pos) * x.fator;
    const alvo = redondo(no(o.faixa));
    return { alvo, abrir: redondo(alvo * 1.15), minimo: redondo(alvo * 0.8), mensal: Math.max(40, Math.round(no(o.mensal) / 10) * 10), entrada: redondo(no(o.entradaFaixa)), fatores, faixa: o.faixa, base: o.base, exterior: c.pais !== 'BR' };
  };

  /* ---------- Negociação e mensagem ---------- */
  F.canal = c => {
    const k = c.contato, w = k.fones.find(f => f.wa && f.tipo !== 'internacional') || k.fones.find(f => f.wa);
    if (w) return 'whatsapp'; if (k.fones.length) return 'telefone';
    if (k.instagram) return 'instagram'; if (k.email) return 'email'; return '';
  };
  F.negociacao = (c, idOferta, experiencia) => {
    const o = F.OFERTAS[idOferta], r = F.RAMOS[c.ramo], p = F.preco(c, idOferta, experiencia), canal = F.canal(c), sit = F.situacaoSite(c);
    const comeco = {
      whatsapp: 'Mande a mensagem curta abaixo e espere a resposta. Não envie preço nem arquivo no primeiro contato.',
      telefone: 'Ligue, diga seu nome e peça dois minutos. Pergunte quem cuida dessa parte e anote o nome.',
      instagram: 'Mande a mensagem pelo direct. Se não responderem em dois dias, procure o telefone ou passe no local.',
      email: 'Mande um e-mail curto, com o nome do comércio no assunto, e tente achar um telefone para continuar.',
      '': 'Ainda não há contato cadastrado. Procure no Google e no Instagram pelos botões desta página ou visite o local.'
    }[canal];
    const passos = [
      ['Comece a conversa', comeco],
      ['Pergunte antes de oferecer', `"${r.pergunta}" Deixe a pessoa contar. A resposta mostra se ${r.dor} é mesmo um problema ali.`],
      ['Ligue a oferta ao problema', `Se o problema aparecer: "Com ${o.curto}, ${o.beneficio}." Mostre um exemplo montado com o nome ${/^(o|a) /i.test(c.nome) ? '' : 'de '}${c.nome}.`],
      ['Fale o preço', `Diga ${F.dinheiro(p.abrir)} com o que está incluído e o prazo de ${o.prazo}. Depois, espere a resposta sem dar desconto sozinho. Metade no início e metade na entrega facilita o sim.`],
      ['Se vier "' + o.objecao + '"', o.resposta],
      ['Se achar caro', `Tire uma parte da entrega em vez de só baixar o preço. Você pode descer até ${F.dinheiro(p.minimo)} ou começar com ${o.entrada}, por cerca de ${F.dinheiro(p.entrada)}.`],
      ['Feche o próximo passo', 'Termine com uma data: "Posso te mostrar uma prévia na quinta?" Prévia pequena, sem entregar o trabalho pronto de graça.']
    ];
    if (sit === 'com-site' || sit === 'conferido-com') passos.splice(1, 0, ['Olhe o site atual primeiro', 'Abra no celular e anote um ponto concreto, como botão que não funciona ou horário errado. Fale desse ponto, sem criticar quem fez.']);
    if (c.rede) passos.unshift(['Descubra quem decide', `Como parece ser da marca ${c.rede}, pergunte se a unidade pode contratar por conta própria. Se não puder, peça o contato da matriz ou siga para outro comércio.`]);
    return { horario: r.horario, decide: r.decide, passos };
  };
  F.mensagem = (c, idOferta, nome) => {
    const o = F.OFERTAS[idOferta], r = F.RAMOS[c.ramo], sit = F.situacaoSite(c);
    const eu = nome ? `Meu nome é ${nome} e trabalho` : 'Trabalho';
    const temSite = idOferta === 'site' || idOferta === 'reservas';
    let meio = r.pergunta;
    if (temSite && sit === 'conferido-sem') meio = `Procurei o site de vocês e não encontrei. Hoje, quem pesquisa ${c.nome} no Google acha as informações onde?`;
    else if (temSite && sit === 'rede-social') meio = 'Vi que o link de vocês leva para uma rede social. Vocês já pensaram em ter um site próprio?';
    else if (temSite && sit === 'sem-cadastro') meio = 'Vocês já têm site próprio ou atendem mais pelas redes?';
    return `Olá! Falo com o responsável por ${c.nome}?\n\n${eu} com sites e automação para comércios. ${meio}\n\nPergunto porque ${temSite || idOferta === 'google' ? 'monto' : 'faço'} ${o.curto} para negócios como o de vocês: ${o.beneficio}. Posso mandar um exemplo rápido, sem compromisso?`;
  };
  F.INICIAIS = [];
  F.prepararInicio = () => { F.INICIAIS = F.CIDADES.filter(c => F.INICIO_BRUTO?.[c[0]]).flatMap(c => F.INICIO_BRUTO[c[0]].map(l => F.daBase(l, linhaCidade(c)))); };
  // Busca pronta para conferir no Google, Instagram e Maps. São pesquisas, não contatos.
  F.procurar = c => {
    const q = `${c.nome} ${c.cidade || ''} ${c.uf || ''}`.trim(), e = encodeURIComponent;
    return { google: 'https://www.google.com/search?q=' + e(q), instagram: 'https://www.google.com/search?q=' + e('site:instagram.com ' + q), maps: 'https://www.google.com/maps/search/?api=1&query=' + e([c.nome, c.rua, c.cidade, c.uf].filter(Boolean).join(', ')) };
  };
})();
