// Telas do Freguesia.
(() => {
  const $ = (s, r = document) => r.querySelector(s), tela = $('#conteudo');
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fora = (u, t, cl = '') => `<a class="${cl}" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>`;

  /* ---------- Guardado neste navegador ---------- */
  const ler = (k, padrao) => { try { return JSON.parse(localStorage.getItem('freguesia:' + k)) ?? padrao; } catch { return padrao; } };
  const gravar = (k, v) => { try { localStorage.setItem('freguesia:' + k, JSON.stringify(v)); return true; } catch { recado('Não foi possível salvar: o navegador está sem espaço ou bloqueou o armazenamento.'); return false; } };
  let fichas = ler('fichas', {}), ajustes = { nome: '', experiencia: 'inicio', ...ler('ajustes', {}) };
  F.prepararInicio();
  let busca = ler('busca', null), extras = ler('extras', []);
  const filtroCasa = { regiao: '', ramo: '', zap: false, mostrar: 20 }, filtroBusca = { texto: '', contato: true, semSite: true, redes: false, mostrar: 20 };
  const ETAPAS = { achado: 'Para contatar', contatado: 'Contatado', conversa: 'Em conversa', proposta: 'Proposta enviada', fechado: 'Fechado', perdido: 'Sem interesse' };

  // Na versão online, clientes e ajustes também ficam na conta da pessoa e aparecem em outros aparelhos.
  const online = F.MODO === 'claude'; let nuvem = null, avisouNuvem = false; const filaNuvem = {};
  const subir = (chave, valor) => {
    if (!nuvem) return;
    const copia = JSON.parse(JSON.stringify(valor));
    filaNuvem[chave] = (filaNuvem[chave] || Promise.resolve()).then(() => nuvem.db.doc(`${nuvem.base}/${chave}`).set(copia))
      .catch(() => { if (!avisouNuvem) { avisouNuvem = true; recado('Não consegui salvar na sua conta. Ficou salvo só neste aparelho.'); } });
  };
  const ligarNuvem = async () => {
    try {
      const [db, user] = await Promise.all([window.claude?.use('db'), window.claude?.use('user')]);
      const eu = await user?.id(); if (!db || !eu) return;
      const base = 'data/users/' + eu, snap = await db.collection(base).get(); let mudou = false;
      for (const d of snap.docs) {
        const v = d.data(), i = d.id;
        if (i === 'ajustes') { if ((v.mexido || '') > (ajustes.mexido || '')) { ajustes = { ...ajustes, ...v }; mudou = true; } }
        else if (v?.comercio?.id === i && F.RAMOS[v.comercio.ramo] && (v.mexido || '') > (fichas[i]?.mexido || '')) { fichas[i] = JSON.parse(JSON.stringify(v)); mudou = true; }
      }
      nuvem = { db, base };
      if (mudou) { gravar('fichas', fichas); gravar('ajustes', ajustes); if (!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) refazer(); }
    } catch { /* segue com o que está neste aparelho */ }
  };
  const avulsos = [], abertas = new Set();
  const bruto = id => fichas[id]?.comercio || busca?.lista?.find(c => c.id === id) || extras.find(c => c.id === id) || avulsos.find(c => c.id === id) || F.INICIAIS.find(c => c.id === id);
  F.achar = id => { const c = bruto(id); return c && F.comAnotacoes(c, fichas[id]); };
  const ficha = (id, muda) => {
    const c = bruto(id); if (!c) return;
    fichas[id] = { etapa: '', nota: '', valor: '', retorno: '', contato: {}, ...fichas[id], comercio: c, ...muda, mexido: new Date().toISOString() };
    gravar('fichas', fichas); subir(id, fichas[id]);
  };
  let relogio; const recado = t => { const r = $('#recado'); r.textContent = t; r.hidden = false; clearTimeout(relogio); relogio = setTimeout(() => { r.hidden = true; }, 4500); };
  const lugar = c => [c.bairro, c.cidade, c.uf || c.paisNome].filter(Boolean).join(', ');
  const dataBr = d => d ? d.slice(0, 10).split('-').reverse().join('/') : '';

  /* ---------- Peças ---------- */
  const imagem = (c, grande) => c.foto
    ? `<div class="foto${grande ? ' grande' : ''}"><img src="${esc(grande ? c.foto.url : c.foto.url.replace('width=960', 'width=500'))}" alt="Foto de ${esc(c.nome)}" loading="lazy" data-reserva="${esc(c.id)}">${grande ? `<small>Foto: ${fora(c.foto.pagina, esc(c.foto.credito))}</small>` : ''}</div>`
    : grande ? '' : `<div class="foto mini" data-mini="${esc(c.id)}"><span>Sem foto no cadastro</span></div>`;
  const etiquetaSite = c => ({ 'conferido-sem': 'Sem site, conferido por você', 'rede-social': 'Usa rede social como site', 'sem-cadastro': 'Sem site no cadastro, a conferir', 'com-site': 'Já tem site', 'conferido-com': 'Já tem site' }[F.situacaoSite(c)]);
  const etiquetaContato = c => {
    const k = c.contato, p = [];
    if (k.fones.length) p.push(k.fones.some(f => f.confirmado) ? 'WhatsApp' : k.fones.some(f => f.tipo === 'celular') ? 'Celular' : 'Telefone');
    if (k.instagram) p.push('Instagram'); if (k.email) p.push('E-mail'); if (k.facebook) p.push('Facebook');
    return p.join(', ') || 'Contato não cadastrado';
  };
  const linha = c => {
    const d = F.demandas(c)[0], p = F.preco(c, d.id, ajustes.experiencia), pr = F.prioridade(c), e = fichas[c.id]?.etapa;
    return `<li class="comercio"><a href="#comercio-${esc(c.id)}">${imagem(c)}
      <div class="meio"><h3>${esc(c.nome)}</h3><p class="apoio">${esc(F.RAMOS[c.ramo].nome)} · ${esc(lugar(c))}</p>
        <p class="oferta">Ofereça: <b>${esc(F.OFERTAS[d.id].nome)}</b></p>
        <p class="apoio">${esc(etiquetaContato(c))} · ${esc(etiquetaSite(c))}</p></div>
      <div class="lado"><b class="valor">${F.dinheiro(p.alvo)}</b><span class="apoio">sugestão</span><span class="nivel" title="${esc(pr.motivos.join('; '))}">Prioridade ${pr.nivel.toLowerCase()}</span>${e ? `<span class="etapa">${ETAPAS[e]}</span>` : ''}</div></a></li>`;
  };
  const lista = (cs, n, vazio) => cs.length ? `<ul class="comercios">${cs.slice(0, n).map(linha).join('')}</ul>${cs.length > n ? `<p class="acoes"><button class="bt" data-acao="mais">Mostrar mais ${Math.min(20, cs.length - n)}</button></p>` : ''}` : `<div class="vazio">${vazio}</div>`;
  const opcoesRamo = v => `<option value="">Todos os ramos</option>` + Object.entries(F.RAMOS).map(([id, r]) => `<option value="${id}"${id === v ? ' selected' : ''}>${esc(r.nome)}</option>`).join('');
  const marcar = (nome, rot, v) => `<label class="marcar"><input type="checkbox" data-filtro="${nome}"${v ? ' checked' : ''}>${rot}</label>`;
  const preparar = () => {
    F.miniaturas(tela);
    tela.querySelectorAll('img[data-reserva]').forEach(i => i.addEventListener('error', () => {
      const cx = i.parentElement;
      if (cx.classList.contains('grande')) return cx.remove();
      cx.className = 'foto mini'; cx.dataset.mini = i.dataset.reserva; cx.innerHTML = '<span>A foto não abriu</span>'; F.miniaturas(cx.parentElement);
    }));
  };

  /* ---------- Oportunidades ---------- */
  let trazendo = false;
  const casa = () => {
    const f = filtroCasa, todos = F.limpar([...extras, ...F.INICIAIS].map(c => F.achar(c.id)).filter(c => c && !['fechado', 'perdido'].includes(fichas[c.id]?.etapa)));
    const cs = misturar(todos.filter(c => (!f.regiao || F.regiaoDe(c.uf) === f.regiao) && (!f.ramo || c.ramo === f.ramo) && (!f.zap || c.contato.fones.some(x => x.wa))));
    const cidades = new Set(todos.map(c => c.cidade + c.uf)).size, estados = new Set(todos.map(c => c.uf)).size;
    tela.innerHTML = `<h1>Quem você vai procurar hoje?</h1>
      <p class="lide">${todos.length ? `${todos.length} comércios em ${cidades} cidades de ${estados} estados, com contato e uma ideia do que oferecer. Na busca há mais ${Math.floor(F.TOTAL_BASE / 1000).toLocaleString('pt-BR')} mil, em todo o país.` : 'Escolha uma cidade para ver comércios, contatos e ideias do que oferecer.'}</p>
      ${formBusca('')}
      <section><div class="filtro" role="group" aria-label="Região">${['', ...Object.keys(F.REGIOES)].map(r => `<button data-regiao="${r}" aria-pressed="${f.regiao === r}">${r || 'Todo o Brasil'}</button>`).join('')}</div>
      <div class="filtros"><label class="so-leitor" for="ramo-casa">Ramo</label><select id="ramo-casa" data-filtro="ramo">${opcoesRamo(f.ramo)}</select>${marcar('zap', 'Com celular ou WhatsApp', f.zap)}
      <button class="bt" data-acao="trazer"${trazendo ? ' disabled' : ''}>${trazendo ? 'Procurando…' : 'Trazer de outra cidade'}</button></div>
      ${lista(cs, f.mostrar, `<p>${todos.length ? 'Nenhum comércio com esses filtros. Tire um filtro ou traga comércios de outra cidade.' : 'Ainda não há comércios aqui. Traga de outra cidade ou pesquise a sua.'}</p>`)}</section>`;
    ligarBusca(); preparar();
  };
  // Alterna cidades para a lista não abrir com um lugar só.
  const misturar = cs => {
    const g = new Map(); cs.forEach(c => { const k = c.cidade + c.uf; g.set(k, [...(g.get(k) || []), c]); });
    const filas = [...g.values()], r = [];
    for (let i = 0; r.length < cs.length; i++) filas.forEach(q => q[i] && r.push(q[i]));
    return r;
  };
  const local = c => ({ ibge: c.ibge, cidade: c.nome, uf: c.uf, pais: 'BR', lat: c.lat, lon: c.lon, rotulo: `${c.nome}, ${c.uf}` });
  // Um de cada ramo por vez, na ordem de prioridade.
  const variar = (cs, max) => {
    const g = {}; cs.forEach(c => (g[c.ramo] ||= []).push(c)); const r = [];
    for (let i = 0; r.length < Math.min(max, cs.length); i++) for (const l of Object.values(g)) if (l[i] && r.length < max) r.push(l[i]);
    return r;
  };
  const trazer = async () => {
    const jaTem = new Set([...extras, ...F.INICIAIS].map(c => c.cidade + c.uf));
    const op = F.CIDADES.filter(c => c[5] > 60000 && !jaTem.has(c[1] + c[2]) && (!filtroCasa.regiao || F.regiaoDe(c[2]) === filtroCasa.regiao));
    if (!op.length) return recado('Todas as cidades maiores desta região já estão na lista.');
    const c = F.cidade(op[Math.floor(Math.random() * op.length)]);
    trazendo = true; casa(); recado(`Procurando comércios em ${c.nome}, ${c.uf}…`);
    try {
      const novos = variar((await F.buscarNaBase(local(c), 0, filtroCasa.ramo ? [filtroCasa.ramo] : Object.keys(F.RAMOS))).filter(x => F.situacaoSite(x) !== 'com-site'), 15);
      extras = [...novos, ...extras].slice(0, 150); gravar('extras', extras);
      recado(novos.length ? `${novos.length} comércios de ${c.nome}, ${c.uf} entraram na lista.` : `${c.nome}, ${c.uf} não tem comércios desse ramo na base. Tente de novo para outra cidade.`);
    } catch { recado('Não consegui abrir os dados dessa cidade. Confira a internet e tente de novo.'); }
    trazendo = false; if (rota()[0] === '') casa();
  };

  /* ---------- Pesquisar ---------- */
  let controle = null, estado = { tipo: '' }, escolhas = [], selecionada = null;
  const formBusca = v => `<form class="busca" id="busca" autocomplete="off"><div class="onde-busca"><label for="onde">${online ? 'Cidade do Brasil' : 'Cidade, bairro ou região'}</label>
      <input id="onde" type="search" value="${esc(v)}" placeholder="${online ? 'Ex.: Londrina' : 'Ex.: Londrina ou Savassi, Belo Horizonte'}" role="combobox" aria-expanded="false" aria-controls="sugestoes" aria-autocomplete="list"><ul id="sugestoes" role="listbox" hidden></ul></div>
      <div><label for="ramo">Ramo</label><select id="ramo">${opcoesRamo(busca?.ramo)}</select></div>
      <div><label for="raio">Alcance</label><select id="raio">${[[0, 'Só esse lugar'], [10, 'Até 10 km'], [30, 'Até 30 km'], [60, 'Até 60 km']].map(([k, t]) => `<option value="${k}"${k === (busca?.raio || 0) ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
      <button class="bt cheio">Buscar comércios</button></form>`;
  const pesquisar = () => {
    const f = filtroBusca, l = busca?.local; let corpo = '';
    if (estado.tipo === 'carregando') corpo = `<div class="vazio" aria-busy="true"><p>Procurando comércios em ${esc(estado.onde)}. Fora do Brasil pode levar até um minuto.</p><p><button class="liga" data-acao="cancelar">Cancelar</button></p></div>`;
    else if (estado.tipo === 'escolher') corpo = `<h2>Qual destes lugares?</h2><ul class="linhas simples">${escolhas.map((e, i) => `<li><button class="liga" data-lugar="${i}">${esc(e.rotulo)}</button></li>`).join('')}</ul>`;
    else if (estado.tipo === 'erro') corpo = `<div class="aviso"><p>${esc(estado.texto)}</p></div>`;
    else if (busca && !busca.lista) { corpo = '<div class="vazio" aria-busy="true"><p>Abrindo sua última busca…</p></div>'; queueMicrotask(() => enviar(l.rotulo, busca.ramo, busca.raio, l)); }
    else if (busca) {
      const todos = busca.lista.map(c => F.achar(c.id));
      const q = F.semAcento(f.texto);
      const cs = todos.filter(c => (!q || F.semAcento(c.nome + ' ' + c.bairro + ' ' + c.rua).includes(q)) && (!f.contato || F.canal(c)) && (!f.semSite || !/com/.test(F.situacaoSite(c).replace('sem-cadastro', '').replace('conferido-sem', ''))) && (f.redes || !c.rede))
        .sort((a, b) => F.prioridade(b).pontos - F.prioridade(a).pontos);
      corpo = `<h2>${cs.length} de ${todos.length} comércios em ${esc(l.rotulo || l.cidade)}</h2><p class="apoio">${l.pais === 'BR' ? `${busca.raio ? `Até ${busca.raio} km em volta` : l.ponto ? 'Até 3 km em volta' : 'Dentro da cidade'} · base de ${dataBr(F.VERSAO_BASE)}, com até 45 comércios por ramo em cada cidade` : `Até ${Math.min(busca.raio || 3, 20)} km em volta · OpenStreetMap, consulta de ${dataBr(busca.data)}`}</p>
        <div class="filtros"><label class="so-leitor" for="filtra">Filtrar por nome</label><input id="filtra" type="search" placeholder="Filtrar por nome ou rua" value="${esc(f.texto)}">${marcar('contato', 'Com contato', f.contato)}${marcar('semSite', 'Esconder quem já tem site', f.semSite)}${marcar('redes', 'Mostrar redes e franquias', f.redes)}</div>
        ${cs.length ? '<div class="mapa" id="mapa" role="region" aria-label="Mapa dos resultados"></div>' : ''}
        ${lista(cs, f.mostrar, todos.length ? '<p>Nada com esses filtros. Desmarque "Com contato" para ver comércios em que você mesmo procura o telefone.</p>' : '<p>Não há comércios na base para esta busca. Aumente a distância ou escolha todos os ramos.</p>')}`;
      queueMicrotask(() => { if (cs.length) F.abrirMapa($('#mapa'), cs, { aoClicar: id => { location.hash = '#comercio-' + id; } }); });
    } else corpo = online ? '<div class="vazio"><p>Digite uma cidade do Brasil e escolha na lista.</p></div>' : '<div class="vazio"><p>Digite uma cidade do Brasil. Para bairros e outros países, escreva também a cidade: "Boa Viagem, Recife" ou "Porto, Portugal".</p></div>';
    tela.innerHTML = `<h1>Pesquisar comércios</h1>${formBusca(estado.onde || l?.rotulo || '')}${online ? '' : '<p class="acoes curta"><button class="liga" data-acao="perto">Usar minha localização</button></p>'}<section id="resultado">${corpo}</section>`;
    ligarBusca(); preparar();
  };
  const ligarBusca = () => {
    const i = $('#onde'), ul = $('#sugestoes'); let achadas = [], atual = -1;
    selecionada = estado.tipo || rota()[0] === '' ? null : busca?.local?.rotulo === i.value ? busca.local : null;
    const fechar = () => { ul.hidden = true; i.setAttribute('aria-expanded', 'false'); i.removeAttribute('aria-activedescendant'); atual = -1; };
    const pegar = c => { selecionada = local(c); i.value = selecionada.rotulo; fechar(); };
    const pinta = () => [...ul.children].forEach((li, n) => { li.setAttribute('aria-selected', n === atual); if (n === atual) { i.setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' }); } });
    i.addEventListener('input', () => {
      selecionada = null; achadas = F.buscarCidades(i.value); atual = -1;
      ul.innerHTML = achadas.map((c, n) => `<li role="option" id="s${n}" data-n="${n}" aria-selected="false">${esc(c.nome)}, ${c.uf}</li>`).join('');
      ul.hidden = !achadas.length; i.setAttribute('aria-expanded', String(!!achadas.length));
    });
    i.addEventListener('keydown', e => {
      if (ul.hidden) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); atual = (atual + (e.key === 'ArrowDown' ? 1 : -1) + achadas.length) % achadas.length; pinta(); }
      else if (e.key === 'Enter' && atual >= 0) { e.preventDefault(); pegar(achadas[atual]); } else if (e.key === 'Escape') fechar();
    });
    i.addEventListener('blur', () => setTimeout(fechar, 150));
    ul.addEventListener('mousedown', e => { const li = e.target.closest('li'); if (li) { e.preventDefault(); pegar(achadas[li.dataset.n]); } });
    $('#busca').addEventListener('submit', e => { e.preventDefault(); enviar(i.value.trim(), $('#ramo').value, +$('#raio').value, selecionada); });
  };
  const irPesquisar = () => { if (rota()[0] !== 'pesquisar') location.hash = '#pesquisar'; else pesquisar(); };
  let pedido = {};
  const enviar = async (texto, ramo, raio, onde) => {
    if (!texto && !onde) { $('#onde')?.focus(); return recado('Escreva uma cidade para buscar.'); }
    controle?.abort(); const meu = controle = new AbortController();
    pedido = { ramo, raio };
    // Nome igual ao de um município, com ou sem UF, já resolve sem rede.
    if (!onde) {
      const cs = F.buscarCidades(texto, 40).filter(c => [c.nome, `${c.nome}, ${c.uf}`, `${c.nome} - ${c.uf}`, `${c.nome} ${c.uf}`].some(n => F.semAcento(n) === F.semAcento(texto)));
      if (cs.length === 1) onde = local(cs[0]);
      else if (cs.length > 1) { escolhas = cs.map(local); estado = { tipo: 'escolher', onde: texto }; return irPesquisar(); }
    }
    estado = { tipo: 'carregando', onde: onde?.rotulo || texto }; irPesquisar();
    try {
      if (!onde) {
        if (online) { estado = { tipo: 'erro', onde: texto, texto: `Não encontrei a cidade "${texto}". Confira a grafia e escolha um nome da lista. Aqui a busca é por cidade do Brasil.` }; return irPesquisar(); }
        const ls = await F.acharLugares(texto, meu.signal);
        if (meu !== controle) return;
        if (!ls.length) { estado = { tipo: 'erro', onde: texto, texto: `Não encontrei "${texto}". Confira a grafia ou escreva também a cidade e o estado.` }; return irPesquisar(); }
        if (ls.length > 1) { escolhas = ls; estado = { tipo: 'escolher', onde: texto }; return irPesquisar(); }
        onde = ls[0];
      }
      const achados = onde.pais === 'BR' ? await F.buscarNaBase(onde, raio, ramo ? [ramo] : Object.keys(F.RAMOS)) : await F.buscarComercios(onde, Math.min(raio || 3, 20), ramo ? [ramo] : Object.keys(F.RAMOS), meu.signal);
      if (meu !== controle) return;
      busca = { local: onde, ramo, raio, data: new Date().toISOString(), lista: achados }; gravar('busca', { ...busca, lista: onde.pais === 'BR' ? null : achados });
      Object.assign(filtroBusca, { texto: '', mostrar: 20 }); estado = { tipo: '' };
    } catch {
      if (meu !== controle || meu.signal.aborted) return;
      estado = { tipo: 'erro', onde: onde?.rotulo || texto, texto: navigator.onLine === false ? 'Você está sem internet. Conecte e busque de novo.' : !onde ? 'O serviço que localiza bairros e outros países não respondeu. Tente de novo em um minuto ou busque só pelo nome da cidade.' : onde.pais === 'BR' ? 'Não consegui abrir os dados dessa cidade. Confira a internet e busque de novo.' : 'O OpenStreetMap, usado fora do Brasil, não respondeu a tempo. Espere um minuto e busque de novo, ou escolha um ramo.' };
    }
    if (rota()[0] === 'pesquisar') pesquisar(); else recado('A busca terminou. Abra "Pesquisar" para ver.');
  };
  const perto = () => {
    if (!navigator.geolocation) return recado('Este navegador não informa a localização. Digite a cidade.');
    recado('Aguardando sua permissão para usar a localização…');
    navigator.geolocation.getCurrentPosition(p => {
      const aqui = { lat: p.coords.latitude, lon: p.coords.longitude };
      let melhor = null, d = Infinity; for (const l of F.CIDADES) { const x = F.distanciaKm(aqui, { lat: l[3], lon: l[4] }); if (x < d) { d = x; melhor = F.cidade(l); } }
      if (d > 150) return recado('Sua localização parece estar fora do Brasil. Digite a cidade e o país.');
      enviar('perto de você', $('#ramo').value, +$('#raio').value, { ...aqui, cidade: melhor.nome, uf: melhor.uf, pais: 'BR', ponto: true, rotulo: `perto de você (${melhor.nome}, ${melhor.uf})` });
    }, () => recado('Não consegui sua localização. Digite a cidade no campo de busca.'), { timeout: 12000 });
  };

  /* ---------- Um comércio ---------- */
  let ofertaAtual = '';
  const comercio = id => {
    const c = F.achar(id), daBase = /^b-(\d{7})-/.exec(id || '');
    if (!c && daBase && !abertas.has(id)) {            // link direto: abre o arquivo da cidade
      abertas.add(id); tela.innerHTML = '<h1>Abrindo comércio…</h1>';
      const cid = F.cidade(F.CIDADES.find(x => x[0] === +daBase[1]));
      (cid ? F.carregarCidade(cid) : Promise.resolve([])).then(cs => { avulsos.push(...cs.filter(x => x.id === id)); }).catch(() => {}).finally(() => { if (rota()[1] === id) desenhar(); });
      return;
    }
    if (!c) { tela.innerHTML = '<h1>Comércio não encontrado</h1><p class="lide">Ele veio de uma busca que não está mais guardada neste navegador. Pesquise a cidade de novo.</p><p class="acoes"><a class="bt cheio" href="#pesquisar">Pesquisar</a></p>'; return; }
    const ds = F.demandas(c); if (!ds.some(d => d.id === ofertaAtual)) ofertaAtual = ds[0].id;
    const d = ds.find(x => x.id === ofertaAtual), o = F.OFERTAS[d.id], p = F.preco(c, d.id, ajustes.experiencia), n = F.negociacao(c, d.id, ajustes.experiencia), pr = F.prioridade(c), k = c.contato, fi = fichas[id] || {}, q = F.procurar(c);
    const msg = F.mensagem(c, d.id, ajustes.nome), w = k.fones.find(f => f.wa && f.tipo !== 'internacional') || k.fones.find(f => f.wa);
    const quando = { celular: 'celular; pode ter WhatsApp', fixo: 'telefone fixo', central: 'central', internacional: 'telefone' };
    const cont = [
      ...k.fones.map(f => `<li><a href="tel:${esc(f.discar)}">${esc(f.texto)}</a><span class="apoio">${f.seu ? 'anotado por você' : f.confirmado ? 'WhatsApp cadastrado' : quando[f.tipo]}${f.dddPresumido ? '; DDD da cidade' : ''}</span></li>`),
      k.instagram && `<li>${fora('https://www.instagram.com/' + k.instagram + '/', '@' + esc(k.instagram))}<span class="apoio">Instagram</span></li>`,
      k.facebook && `<li>${fora('https://www.facebook.com/' + k.facebook, /^\d+$/.test(k.facebook) ? 'Abrir página' : esc(k.facebook))}<span class="apoio">Facebook</span></li>`,
      k.email && `<li><a href="mailto:${esc(k.email)}">${esc(k.email)}</a><span class="apoio">E-mail</span></li>`,
      k.site && `<li>${fora(k.site, esc(k.site.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').slice(0, 40)))}<span class="apoio">${F.ehRedeSocial(k.site) ? 'cadastrado como site' : 'Site'}</span></li>`].filter(Boolean);
    const falta = [!k.fones.length && 'telefone', !k.instagram && 'Instagram', !k.email && 'e-mail'].filter(Boolean);
    tela.innerHTML = `<p class="onde"><button class="liga" data-acao="voltar">Voltar para a lista</button></p>
    <h1>${esc(c.nome)}</h1><p class="lide">${esc(F.RAMOS[c.ramo].nome)} em ${esc(lugar(c))}. Prioridade ${pr.nivel.toLowerCase()}: ${esc(pr.motivos.join(', '))}.</p>
    <div class="detalhe"><aside>
      ${imagem(c, true)}
      <div class="mapa pequeno" id="mapa" role="region" aria-label="Localização de ${esc(c.nome)}"></div>
      <p class="apoio endereco">${esc([c.rua, lugar(c)].filter(Boolean).join(' · ')) || 'Rua não cadastrada'}${c.rua ? '' : ' · rua não cadastrada'}</p>
      <p class="acoes curta">${fora(q.maps, c.foto ? 'Abrir no Google Maps' : 'Ver fotos no Google Maps', 'bt')}${k.facebook ? ' ' + fora('https://www.facebook.com/' + k.facebook, 'Ver no Facebook', 'liga') : ''}</p>
      <section><h2>Contato</h2>${cont.length ? `<ul class="contatos">${cont.join('')}</ul>` : ''}${falta.length ? `<p class="apoio">Não cadastrado: ${falta.join(', ')}.</p>` : ''}
        <p class="acoes curta">${fora(q.google, 'Procurar no Google', 'liga')}${k.instagram ? '' : fora(q.instagram, 'Procurar no Instagram', 'liga')}</p>
        <details><summary>Anotar um contato que achei</summary><form id="anotar" class="empilha">
          ${[['fone', 'Telefone ou WhatsApp', 'tel'], ['instagram', 'Instagram', 'text'], ['email', 'E-mail', 'email'], ['site', 'Site', 'text']].map(([a, b, t]) => `<div class="campo"><label for="a-${a}">${b}</label><input id="a-${a}" name="${a}" type="${t}" value="${esc(fi.contato?.[a])}"></div>`).join('')}
          <button class="bt">Salvar contato</button></form></details></section>
      <section><h2>Acompanhar</h2><form id="acompanhar" class="empilha">
        <div class="campo"><label for="etapa">Etapa</label><select id="etapa" name="etapa"><option value="">Fora da sua lista</option>${Object.entries(ETAPAS).map(([a, b]) => `<option value="${a}"${fi.etapa === a ? ' selected' : ''}>${b}</option>`).join('')}</select></div>
        <div class="campo"><label for="retorno">Voltar a falar em</label><input id="retorno" name="retorno" type="date" value="${esc(fi.retorno)}"></div>
        <div class="campo"><label for="nota">Anotações</label><textarea id="nota" name="nota" rows="3">${esc(fi.nota)}</textarea></div></form></section>
      <p class="apoio">Fonte: ${c.fonte === 'overture' ? `${fora('https://docs.overturemaps.org/attribution/', 'Overture Maps')}, versão de ${dataBr(c.data)}` : `${fora(`https://www.openstreetmap.org/${esc(c.id.replace('-', '/'))}`, 'cadastro no OpenStreetMap')}, consultado em ${dataBr(c.data)}`}.</p>
    </aside><div class="principal">
      <section><h2>O que oferecer</h2><div class="opcoes" role="group" aria-label="Escolha a oferta">${ds.map((x, i) => `<button data-oferta="${x.id}" aria-pressed="${x.id === d.id}"><b>${esc(F.OFERTAS[x.id].nome)}</b><span>${i ? 'alternativa' : 'mais indicada'}</span></button>`).join('')}</div>
        <p>${esc(o.entrega)}</p><p><b>Por quê:</b> ${esc(d.motivo)}</p>
        <h3>O que se sabe</h3><ul class="sinais">${F.sinais(c).map(s => `<li><b>${s.tipo === 'fato' ? 'Fato' : 'Hipótese'}</b><span>${esc(s.texto)}</span></li>`).join('')}</ul>
        <div class="conferir"><p>Procurou no Google? Este comércio tem site próprio?</p><div>${[['nao', 'Não tem'], ['sim', 'Tem'], ['', 'Ainda não conferi']].map(([v, t]) => `<button data-confere="${v}" aria-pressed="${(fi.site || '') === v}">${t}</button>`).join('')}</div></div></section>
      <section><h2>Quanto cobrar</h2><dl class="precos"><div class="alvo"><dt>Valor sugerido</dt><dd>${F.dinheiro(p.alvo)}</dd></div><div><dt>Comece pedindo</dt><dd>${F.dinheiro(p.abrir)}</dd></div><div><dt>Não desça de</dt><dd>${F.dinheiro(p.minimo)}</dd></div><div><dt>Manutenção</dt><dd>${F.dinheiro(p.mensal)} por mês</dd></div></dl>
        <p class="apoio">Estimativa, não tabela. ${p.base === 'pesquisa' ? 'Guias de preço de 2026 mostram' : 'Faixa calculada por horas de trabalho, sem guia de preço publicado:'} ${F.dinheiro(p.faixa[0])} a ${F.dinheiro(p.faixa[1])} para este serviço.${p.fatores.length ? ` Neste caso, ${esc(p.fatores.join('; '))}.` : ''}${p.exterior ? ' O valor usa o mercado brasileiro; pesquise o preço do país antes de propor.' : ''} <a href="#ajustes">Mudar minha experiência</a></p></section>
      <section><h2>Como negociar</h2><p><b>Melhor horário:</b> ${esc(n.horario)}. <b>Quem decide:</b> ${esc(n.decide)}.</p><ol class="passos">${n.passos.map(([a, b]) => `<li><h3>${esc(a)}</h3><p>${esc(b)}</p></li>`).join('')}</ol></section>
      <section><h2>Mensagem pronta</h2>${c.pais !== 'BR' ? '<p class="apoio">A mensagem está em português. Traduza se o comércio não falar a língua.</p>' : ''}<label class="so-leitor" for="msg">Mensagem</label><textarea id="msg" rows="9">${esc(msg)}</textarea>
        <p class="acoes">${w ? '<a class="bt cheio" id="enviar" data-canal="zap" target="_blank" rel="noopener">Abrir no WhatsApp</a>' : k.email ? '<a class="bt cheio" id="enviar" data-canal="mail">Abrir no e-mail</a>' : ''}<button class="bt${w || k.email ? '' : ' cheio'}" data-acao="copiar">Copiar mensagem</button>${k.instagram ? fora('https://www.instagram.com/' + k.instagram + '/', 'Abrir Instagram', 'liga') : ''}</p>
        <p class="apoio">Fale com um comércio por vez e pare se pedirem. ${ajustes.nome ? '' : '<a href="#ajustes">Coloque seu nome</a> para ele entrar na mensagem.'}</p></section>
    </div></div>`;
    F.abrirMapa($('#mapa'), [c]); preparar();
    const env = $('#enviar'), montaLink = () => { const t = encodeURIComponent($('#msg').value); env.href = env.dataset.canal === 'zap' ? `https://wa.me/${w.wa}?text=${t}` : `mailto:${k.email}?subject=${encodeURIComponent(c.nome)}&body=${t}`; };
    if (env) {
      montaLink(); $('#msg').addEventListener('input', montaLink);
      env.addEventListener('click', () => {
        if (!fichas[id]?.etapa) { ficha(id, { etapa: 'achado' }); $('#etapa').value = 'achado'; }
        recado('Salvo em Clientes. Se você enviou a mensagem, mude a etapa para "Contatado".');
      });
    }
    $('#anotar').addEventListener('submit', e => {
      e.preventDefault(); const v = Object.fromEntries([...new FormData(e.target)].map(([a, b]) => [a, b.trim()]));
      if (v.fone && !F.telefones(v.fone, c.pais, F.acharCidade(c.cidade, c.uf)?.ddd).length) return recado('Este telefone parece incompleto. Confira o DDD e os números.');
      ficha(id, { contato: v, etapa: fichas[id]?.etapa || 'achado' }); refazer(); recado('Contato salvo em Clientes.');
    });
    $('#acompanhar').addEventListener('change', e => { ficha(id, { [e.target.name]: e.target.value }); if (e.target.name !== 'etapa' && !fichas[id].etapa) { ficha(id, { etapa: 'achado' }); $('#etapa').value = 'achado'; } recado('Salvo.'); });
  };
  const refazer = () => { const y = scrollY; desenhar(); scrollTo(0, y); };

  /* ---------- Clientes ---------- */
  let etapaVista = '';
  const clientes = () => {
    const todos = Object.keys(fichas).filter(i => fichas[i].etapa).map(i => ({ c: F.achar(i), f: fichas[i] })).filter(x => x.c);
    const conta = e => todos.filter(x => x.f.etapa === e).length, hoje = new Date().toLocaleDateString('sv');
    const vis = todos.filter(x => !etapaVista || x.f.etapa === etapaVista).sort((a, b) => (a.f.retorno || '9') < (b.f.retorno || '9') ? -1 : 1);
    tela.innerHTML = `<h1>Seus clientes</h1><p class="lide">Os comércios que você salvou, na ordem de quem precisa de retorno. ${online ? 'Ficam na sua conta.' : 'Ficam só neste navegador.'}</p>
      ${todos.length ? `<section><div class="filtro" role="group" aria-label="Etapa"><button data-etapa="" aria-pressed="${!etapaVista}">Todos ${todos.length}</button>${Object.entries(ETAPAS).map(([e, t]) => `<button data-etapa="${e}" aria-pressed="${etapaVista === e}">${t} ${conta(e)}</button>`).join('')}</div>
      <div class="rola"><table><thead><tr><th>Comércio</th><th>Etapa</th><th>Voltar a falar</th><th>Contato</th></tr></thead><tbody>${vis.map(({ c, f }) => `<tr><td><a href="#comercio-${esc(c.id)}">${esc(c.nome)}</a><br><span class="apoio">${esc(lugar(c))}</span></td><td>${ETAPAS[f.etapa]}</td><td>${f.retorno ? `${dataBr(f.retorno)}${f.retorno <= hoje && !['fechado', 'perdido'].includes(f.etapa) ? '<br><b class="agora">falar agora</b>' : ''}` : '<span class="apoio">sem data</span>'}</td><td>${esc(c.contato.fones[0]?.texto || (c.contato.instagram ? '@' + c.contato.instagram : c.contato.email) || 'não cadastrado')}</td></tr>`).join('')}</tbody></table></div>
      <p class="acoes"><button class="bt" data-acao="csv">Baixar planilha</button><button class="liga" data-acao="copia">Baixar cópia de segurança</button><label class="liga">Restaurar cópia<input type="file" id="restaurar" accept=".json" class="so-leitor"></label></p></section>`
      : '<div class="vazio"><p>Ninguém por aqui ainda. Abra um comércio e escolha uma etapa em "Acompanhar".</p><p class="acoes"><a class="bt cheio" href="#inicio">Ver oportunidades</a><label class="liga">Restaurar cópia<input type="file" id="restaurar" accept=".json" class="so-leitor"></label></p></div>'}`;
    $('#restaurar').addEventListener('change', async e => {
      try {
        const j = JSON.parse(await e.target.files[0].text()), ent = Object.entries(j.fichas || {}).filter(([i, f]) => /^((node|way|relation)-\d+|b-\d{7}-[0-9a-f]{12})$/.test(i) && f?.comercio?.id === i && F.RAMOS[f.comercio.ramo] && f.comercio.contato?.fones && (!f.etapa || ETAPAS[f.etapa]));
        if (!ent.length) throw 0; fichas = { ...fichas, ...Object.fromEntries(ent) }; gravar('fichas', fichas); ent.forEach(([i, f]) => subir(i, f)); clientes(); recado(`${ent.length} comércios restaurados.`);
      } catch { recado('Este arquivo não é uma cópia do Freguesia.'); }
    });
  };
  const baixar = async (nome, texto, tipo) => {
    if (online) {
      try { const d = await window.claude?.use('downloads'); if (!d) throw 0; await d.save({ filename: nome, data: new Blob([texto], { type: tipo }) }); } catch { recado('O arquivo não foi baixado. Tente de novo.'); }
      return;
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: tipo })); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  const csv = () => {
    // Aspas simples na frente evitam que a planilha execute um texto como fórmula.
    const cel = v => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
    const ls = Object.values(fichas).filter(f => f.etapa).map(f => { const c = F.achar(f.comercio.id), d = F.demandas(c)[0], k = c.contato; return [c.nome, F.RAMOS[c.ramo].nome, c.rua, c.cidade, c.uf, k.fones.map(x => x.texto).join(' / '), k.instagram, k.email, k.site, F.OFERTAS[d.id].nome, F.preco(c, d.id, ajustes.experiencia).alvo, ETAPAS[f.etapa], dataBr(f.retorno), f.nota]; });
    baixar('freguesia-clientes.csv', '\ufeff' + [['Comércio', 'Ramo', 'Rua', 'Cidade', 'UF', 'Telefone', 'Instagram', 'E-mail', 'Site', 'Oferta', 'Valor sugerido', 'Etapa', 'Voltar a falar', 'Anotações'], ...ls].map(l => l.map(cel).join(';')).join('\r\n'), 'text/csv');
  };

  /* ---------- Ajustes ---------- */
  const telaAjustes = () => {
    tela.innerHTML = `<div class="estreita"><h1>Ajustes</h1>
    <section><form id="ajustes" class="empilha"><div class="campo"><label for="nome">Seu nome</label><input id="nome" name="nome" value="${esc(ajustes.nome)}" autocomplete="given-name"><small>Aparece na mensagem pronta.</small></div>
      <fieldset><legend>Sua experiência</legend>${Object.entries(F.EXPERIENCIA).map(([i, x]) => `<label class="marcar"><input type="radio" name="experiencia" value="${i}"${ajustes.experiencia === i ? ' checked' : ''}>${x.nome}</label>`).join('')}<small>Muda os preços sugeridos em todos os comércios.</small></fieldset></form></section>
    <section class="texto"><h2>De onde vêm os comércios</h2><p>No Brasil, da Overture Maps, uma base aberta que reúne cadastros de empresas como Meta, Foursquare e Microsoft. Esta cópia é de ${dataBr(F.VERSAO_BASE)} e tem ${F.TOTAL_BASE.toLocaleString('pt-BR')} comércios em ${F.CIDADES_COM_BASE.toLocaleString('pt-BR')} cidades, com até 45 por ramo em cada uma, começando por quem tem celular e não tem site cadastrado. ${online ? 'Bairros, mapa e outros países funcionam só na versão do computador.' : 'Fora do Brasil, a busca usa o OpenStreetMap na hora.'} O que falta aparece como não cadastrado.</p>
      <p>A base brasileira não traz fotos. Nesse caso ${online ? '' : 'a lista mostra o mapa da rua, e '}a ficha tem botões para ver as fotos no Google Maps e no Facebook.</p>
      <p>Não ter site no cadastro não prova que o comércio não tem site. Por isso cada ficha separa fato de hipótese e tem um botão para você registrar o que conferiu.</p>
      <h2>De onde vêm os preços</h2><p>As faixas partem destes guias de 2026 e mudam com o ramo, o tamanho e a renda da cidade e a sua experiência. Os outros serviços usam uma estimativa por horas de trabalho.</p>
      <ul class="fontes">${F.FONTES_PRECO.map(([t, u, q]) => `<li>${fora(u, esc(t))}: ${esc(q)}.</li>`).join('')}</ul>
      <h2>Seus dados</h2><p>${online ? 'Clientes e anotações ficam guardados na sua conta e aparecem em qualquer aparelho em que você abrir este endereço. Mesmo assim, baixe' : 'Clientes e anotações ficam só neste navegador. Limpar os dados do navegador apaga tudo, então baixe'} uma cópia de segurança em <a href="#clientes">Clientes</a> de vez em quando.</p>
      <h2>Ao falar com os comércios</h2><p>Use os contatos para conversar com um negócio por vez. Mensagem em massa pode bloquear seu WhatsApp, e quem pedir para não receber mais deve sair da sua lista.</p></section></div>`;
    $('#ajustes').addEventListener('change', e => { ajustes[e.target.name] = e.target.value.trim(); ajustes.mexido = new Date().toISOString(); subir('ajustes', ajustes); if (gravar('ajustes', ajustes)) recado('Salvo.'); });
    $('#ajustes').addEventListener('submit', e => e.preventDefault());
  };

  /* ---------- Navegação ---------- */
  const rota = () => { const h = location.hash.replace(/^#\/?/, '').replace('/', '-'); return h.startsWith('comercio-') ? ['comercio', h.slice(9)] : [h === 'inicio' ? '' : h]; };
  const alturas = {}; let anterior = null, voltando = false;
  const desenhar = () => {
    F.fecharMapa(); const [r, id] = rota();
    ({ '': casa, pesquisar, clientes, ajustes: telaAjustes, comercio: () => comercio(id) }[r] || casa)();
    document.querySelectorAll('.menu a').forEach(a => a.dataset.rota === r ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    document.title = (r ? $('h1')?.textContent + ' · ' : '') + 'Freguesia';
  };
  addEventListener('scroll', () => { if (anterior !== null) alturas[anterior] = scrollY; }, { passive: true });
  addEventListener('popstate', () => { voltando = true; });
  addEventListener('hashchange', () => {
    if (location.hash === '#conteudo') return;
    const y = alturas[location.hash]; anterior = null; ofertaAtual = ''; desenhar();
    scrollTo(0, voltando && y && !location.hash.includes('comercio') ? y : 0); voltando = false; anterior = location.hash; tela.focus({ preventScroll: true });
  });
  const mudaFiltro = (alvo, k, v) => { alvo[k] = v; alvo.mostrar = 20; refazer(); };
  document.addEventListener('input', e => {
    if (e.target.id !== 'filtra') return;
    clearTimeout(relogioFiltro); const pos = e.target.selectionStart;
    relogioFiltro = setTimeout(() => { mudaFiltro(filtroBusca, 'texto', e.target.value); const n = $('#filtra'); n.focus(); n.setSelectionRange(pos, pos); }, 350);
  });
  let relogioFiltro;
  document.addEventListener('change', e => {
    const f = e.target.dataset?.filtro; if (!f) return;
    mudaFiltro(rota()[0] === 'pesquisar' ? filtroBusca : filtroCasa, f, e.target.type === 'checkbox' ? e.target.checked : e.target.value);
    $(`[data-filtro="${f}"]`)?.focus({ preventScroll: true });
  });
  document.addEventListener('click', async e => {
    if (e.target.closest('.pular')) { e.preventDefault(); return tela.focus(); }
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset, id = rota()[1];
    if ('regiao' in d) { mudaFiltro(filtroCasa, 'regiao', d.regiao); $(`[data-regiao="${d.regiao}"]`).focus({ preventScroll: true }); }
    else if ('etapa' in d) { etapaVista = d.etapa; refazer(); }
    else if ('oferta' in d) { ofertaAtual = d.oferta; refazer(); $(`[data-oferta="${d.oferta}"]`).focus({ preventScroll: true }); }
    else if ('confere' in d) { ficha(id, { site: d.confere }); refazer(); $(`[data-confere="${d.confere}"]`)?.focus({ preventScroll: true }); recado(d.confere ? 'Anotado. As sugestões foram refeitas.' : 'Voltou para "a conferir".'); }
    else if ('lugar' in d) { const l = escolhas[+d.lugar]; enviar(l.rotulo, pedido.ramo, pedido.raio, l); }
    else switch (d.acao) {
      case 'mais': (rota()[0] === 'pesquisar' ? filtroBusca : filtroCasa).mostrar += 20; refazer(); break;
      case 'trazer': trazer(); break;
      case 'perto': perto(); break;
      case 'cancelar': controle?.abort(); estado = { tipo: '' }; pesquisar(); break;
      case 'voltar': if (history.length > 1) history.back(); else location.hash = '#inicio'; break;
      case 'csv': csv(); break;
      case 'copia': baixar('freguesia-copia.json', JSON.stringify({ fichas }, null, 1), 'application/json'); break;
      case 'copiar': try { await navigator.clipboard.writeText($('#msg').value); recado('Mensagem copiada.'); } catch { $('#msg').select(); recado('Texto selecionado. Use Ctrl+C para copiar.'); } break;
    }
  });
  desenhar(); anterior = location.hash; if (online) ligarNuvem();
})();
