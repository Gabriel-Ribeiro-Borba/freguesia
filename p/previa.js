// Monta a prévia de um serviço para um comércio a partir do link. Nada é enviado nem guardado.
(() => {
  const servico = document.documentElement.dataset.servico;
  const $ = s => document.querySelector(s), site = $('#site');
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const erro = t => { $('#faixa').hidden = true; site.innerHTML = `<div class="espera"><h1>Não consegui abrir esta prévia</h1><p>${t}</p></div>`; };
  const montar = async () => {
    const l = F.lerPrevia(location.hash);
    if (!l) return erro('O link parece incompleto. Peça para quem mandou enviar de novo.');
    let c;
    if (l.ibge) {
      const linha = F.CIDADES.find(x => x[0] === l.ibge);
      try { c = linha && (await F.carregarCidade(F.cidade(linha))).find(x => x.id === `b-${l.ibge}-${l.codigo}`); }
      catch { return erro('A internet falhou. Atualize a página para tentar de novo.'); }
      if (!c) return erro('Este comércio não está mais no cadastro. Peça um link novo.');
      c = { nome: c.nome, ramo: c.ramo, onde: `${c.cidade}, ${c.uf}`, rua: c.rua, lat: c.lat, lon: c.lon, pais: 'BR', fones: c.contato.fones, instagram: c.contato.instagram };
    } else c = { ...l, fones: [] };
    if (l.fone) c.fones = F.telefones(l.fone, c.pais);
    if (l.instagram) c.instagram = l.instagram;
    base(c, l); (servico === 'site' ? pintar : demonstrar)(c, l);
  };
  const base = (c, l) => {
    document.documentElement.style.setProperty('--cor', F.CORES[l.cor ?? F.modeloDe(c.ramo).cor]);
    document.title = `Prévia: ${c.nome}`;
    $('#faixa').textContent = `Prévia de exemplo${l.vendedor ? `, feita por ${l.vendedor}` : ''}. ${servico === 'site' ? 'Os serviços são exemplos. ' : 'Produtos e números são exemplos. '}Não é página oficial de ${c.nome}.`;
  };
  const botaoFim = (c, l, oque) => l.zap ? `<a class="bt" href="https://wa.me/${l.zap}?text=${encodeURIComponent(`Olá! Vi a prévia d${oque} para ${c.nome} e quero conversar.`)}" target="_blank" rel="noopener">Falar com ${esc(l.vendedor || 'quem fez a prévia')}</a>` : '';
  const rodape = (c, l) => `<small>Esta página é uma demonstração${l.vendedor ? ` de ${esc(l.vendedor)}` : ''}, feita com dados públicos do comércio (<a href="https://docs.overturemaps.org/attribution/" target="_blank" rel="noopener">Overture Maps</a> ou OpenStreetMap). Ela não foi pedida nem aprovada por ${esc(c.nome)}. Se o comércio preferir que ela não seja usada, basta avisar quem mandou o link.</small>`;

  /* ---------- Demonstração de um serviço ---------- */
  const demonstrar = (c, l) => {
    const P = F.PREVIAS[servico], o = F.OFERTAS[servico], fone = c.fones[0];
    const x = { nome: c.nome, ramo: F.RAMOS[c.ramo].nome, ex: F.EXEMPLOS[c.ramo], onde: c.onde, rua: c.rua, fone: fone?.texto, chave: c.nome + c.ramo,
      qr: () => { const q = qrcode(0, 'M'); q.addData(location.href); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } };
    const s = P.inicio(x); let relogio = 0;
    site.innerHTML = `<section class="palco${P.larga ? ' larga' : ''}" id="palco"><header class="fala"><p class="servico">${esc(o.nome)}</p><h1${c.nome.length > 22 ? ' class="longo"' : ''}>${esc(c.nome)}</h1><p class="sub">${esc(P.frase)}</p><p class="dica">${esc(P.dica)}</p></header>
      <div class="aparelho"><div class="tela" id="tela"></div></div><aside class="efeito" id="efeito" aria-live="polite"></aside></section>${P.extra ? P.extra(x) : ''}
      <footer class="fim"><h2>O que vocês recebem</h2><ul><li>${esc(o.entrega)}</li><li>Pronto em ${esc(o.prazo)}, com as informações, os preços e as cores de vocês.</li><li>${esc(o.beneficio[0].toUpperCase() + o.beneficio.slice(1))}.</li></ul>${botaoFim(c, l, (o.curto.startsWith('o ') ? '' : 'e ') + o.curto)}${rodape(c, l)}</footer>`;
    const palco = $('#palco'), tela = $('#tela');
    const desenha = foco => {
      const antes = tela.scrollTop, qual = s.tela || s.passo || '';
      tela.innerHTML = P.ver(s, x);
      const e = P.efeito(s, x); $('#efeito').innerHTML = `<h2>${esc(e.t)}</h2>${e.h}`;
      if (foco) {
        const [a, v] = foco, alvo = [...palco.querySelectorAll('[data-a]')].find(b => b.dataset.a === a && b.dataset.v === v);
        if (alvo) alvo.focus({ preventScroll: true });
      }
      if (servico === 'whatsapp') { const p = tela.querySelector('.papo'); p.scrollTop = p.scrollHeight; }
      else tela.scrollTop = tela.dataset.qual === qual ? antes : 0;
      const mudou = tela.dataset.qual !== undefined && tela.dataset.qual !== qual; tela.dataset.qual = qual;
      if (mudou && servico !== 'whatsapp' && tela.getBoundingClientRect().top < 0) palco.querySelector('.aparelho').scrollIntoView();
      const d = P.depois?.(s); clearTimeout(relogio);
      if (d) relogio = setTimeout(() => { d(); desenha(); tela.querySelector('.resposta')?.focus({ preventScroll: true }); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 50 : 1100);
    };
    palco.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
      P.agir(b.dataset.a, b.dataset.v, s, x); desenha([b.dataset.a, b.dataset.v]);
    });
    desenha();
  };

  /* ---------- Site ---------- */
  const pintar = (c, l) => {
    const m = F.modeloDe(c.ramo), zap = c.fones.find(f => f.wa), fone = c.fones[0], ramo = F.RAMOS[c.ramo].nome;
    const ex = F.EXEMPLOS[c.ramo], itens = ex.itens;
    const temPonto = Number.isFinite(c.lat) && Number.isFinite(c.lon);
    const dados = [c.rua && ['Endereço', esc(c.rua)], ['Cidade', esc(c.onde)], fone && ['Telefone', esc(fone.texto)], c.instagram && ['Instagram', '@' + esc(c.instagram)], ['Horário', 'Entra aqui o de vocês']].filter(Boolean);
    site.innerHTML = `<header class="letreiro"><div class="letreiro-d">${F.figura(itens[0][0], 'heroi')}</div><h1${c.nome.length > 22 ? ' class="longo"' : ''}>${esc(c.nome)}</h1><p class="sub">${esc(ramo)} em ${esc(c.onde)}</p>
      <div class="botoes"><a class="bt" href="#pedir" data-desce="pedir">${esc(m.titulo)}</a>${temPonto ? '<a class="bt vaza" href="#onde" data-desce="onde">Como chegar</a>' : ''}</div>
      <dl class="dados">${dados.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></header>
      <section class="parte" id="pedir"><h2>${esc(m.titulo)}</h2><p>Teste como se fosse um cliente. As opções são exemplos e dão lugar às de vocês.</p>
        <div class="pedir"><form id="form">${campos(m)}</form>
        <div class="fone" aria-live="polite"><h3>É assim que chega no WhatsApp de vocês</h3><p class="balao" id="balao"></p><small>Nesta prévia nada é enviado.</small></div></div></section>
      <section class="parte"><h2>O que fazemos</h2><p>Exemplos do ramo. Aqui entram os serviços e as fotos de vocês.</p><ul class="fotos">${m.fotos.map((f, i) => `<li>${F.figura(itens[i + 1][0])}<div><b>${esc(itens[i + 1][1])}</b><span>${esc(itens[i + 1][2])}</span></div></li>`).join('')}</ul></section>
      ${temPonto ? `<section class="parte" id="onde"><h2>Como chegar</h2><p>${esc([c.rua, c.onde].filter(Boolean).join(', '))}. <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([c.nome, c.rua, c.onde].filter(Boolean).join(', '))}" target="_blank" rel="noopener">Abrir no Google Maps</a></p><div class="mapa" id="mapa" role="region" aria-label="Mapa"></div></section>` : ''}
      <footer class="fim"><h2>O que muda no site de verdade</h2><ul><li>Fotos, textos, preços e horários de vocês.</li><li>Endereço próprio na internet, com o nome do comércio.</li><li>${zap ? 'Botão que abre a conversa no WhatsApp de vocês.' : 'Botão para ligar ou chamar no WhatsApp.'}</li></ul>
        ${botaoFim(c, l, 'o site')}${rodape(c, l)}</footer>`;
    const form = $('#form'), mostra = () => { $('#balao').textContent = texto(m, form); };
    form.addEventListener('input', mostra); form.addEventListener('submit', e => e.preventDefault());
    form.addEventListener('click', e => {
      const b = e.target.closest('[data-soma]'); if (!b) return;
      const o = form.querySelectorAll('output')[b.dataset.item]; o.value = Math.min(20, Math.max(0, +o.value + +b.dataset.soma)); mostra();
    });
    // Os botões do topo não podem mudar o endereço, porque ele guarda os dados da prévia.
    site.querySelectorAll('[data-desce]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); $('#' + a.dataset.desce).scrollIntoView(); }));
    mostra(); if (temPonto) mapa(c);
  };
  const semana = () => { const r = [], d = new Date(); while (r.length < 4) { d.setDate(d.getDate() + 1); if (d.getDay()) r.push(d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric' })); } return r; };
  const escolha = (nome, titulo, op) => `<fieldset class="escolha"><legend>${titulo}</legend><div>${op.map((o, i) => `<label><input type="radio" name="${nome}" value="${esc(o)}"${i ? '' : ' checked'}><span>${esc(o)}</span></label>`).join('')}</div></fieldset>`;
  const campos = m => ({
    pedido: () => `<ul class="itens">${m.itens.map((t, i) => `<li><b>${esc(t)}</b><span class="conta"><button type="button" data-soma="-1" data-item="${i}" aria-label="Tirar ${esc(t)}">−</button><output>${i ? 0 : 1}</output><button type="button" data-soma="1" data-item="${i}" aria-label="Pôr ${esc(t)}">+</button></span></li>`).join('')}</ul>`,
    horario: () => escolha('servico', 'O que você quer marcar?', m.itens) + escolha('dia', 'Dia', semana()) + escolha('hora', 'Horário', ['9h', '11h', '14h', '16h30']),
    orcamento: () => escolha('servico', 'Assunto', m.itens) + '<div class="campo"><label for="conta">Conte um pouco</label><textarea id="conta" name="conta" rows="3" maxlength="200" placeholder="Escreva aqui"></textarea></div>',
    reserva: () => { const [a, b] = [7, 9].map(n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv'); }); return `<div class="dupla"><div class="campo"><label for="chega">Chegada</label><input type="date" id="chega" name="chega" value="${a}"></div><div class="campo"><label for="sai">Saída</label><input type="date" id="sai" name="sai" value="${b}"></div></div>` + escolha('gente', 'Quantas pessoas?', ['2 pessoas', '1 pessoa', '3 pessoas', '4 ou mais']); }
  })[m.tipo]();
  const texto = (m, form) => {
    const v = Object.fromEntries(new FormData(form)), br = d => d ? d.split('-').reverse().slice(0, 2).join('/') : 'a combinar';
    if (m.tipo === 'pedido') { const s = [...form.querySelectorAll('output')].map((o, i) => +o.value && `${o.value}x ${m.itens[i]}`).filter(Boolean); return s.length ? `Olá! Vim pelo site e quero:\n${s.join('\n')}` : 'Escolha um item ao lado para ver a mensagem.'; }
    if (m.tipo === 'horario') return `Olá! Vim pelo site e quero marcar:\n${v.servico}\n${v.dia}, às ${v.hora}`;
    if (m.tipo === 'reserva') return `Olá! Vim pelo site e quero reservar:\nDe ${br(v.chega)} a ${br(v.sai)}\n${v.gente}`;
    return `Olá! Vim pelo site.\nAssunto: ${v.servico}${v.conta?.trim() ? `\n${v.conta.trim()}` : ''}`;
  };
  // O mapa só é carregado quando a pessoa chega perto dele, para a página abrir rápido no celular.
  const mapa = c => {
    const caixa = $('#mapa'), olho = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return; olho.disconnect();
      const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = F.PASTA + 'vendor/maplibre-gl.css';
      const js = document.createElement('script'); js.src = F.PASTA + 'vendor/maplibre-gl.js'; const falha = () => { caixa.hidden = true; }; js.onerror = falha;
      js.onload = () => { try {
        const mp = new maplibregl.Map({ container: caixa, style: 'https://tiles.openfreemap.org/styles/bright', center: [c.lon, c.lat], zoom: 16, attributionControl: { compact: true }, cooperativeGestures: true, locale: { 'CooperativeGesturesHandler.MobileHelpText': 'Use dois dedos para mover o mapa', 'CooperativeGesturesHandler.WindowsHelpText': 'Use Ctrl e a rolagem para aproximar', 'CooperativeGesturesHandler.MacHelpText': 'Use ⌘ e a rolagem para aproximar' } });
        new maplibregl.Marker({ color: F.CORES[F.lerPrevia(location.hash)?.cor ?? F.modeloDe(c.ramo).cor] }).setLngLat([c.lon, c.lat]).addTo(mp);
      } catch { falha(); } };
      document.head.append(css, js);
    }, { rootMargin: '300px' }); olho.observe(caixa);
  };
  addEventListener('hashchange', () => location.reload());
  montar();
})();
