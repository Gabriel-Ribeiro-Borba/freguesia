// Monta a prévia de site de um comércio a partir do link. Nada é enviado nem guardado.
F.PASTA = '../';
(() => {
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
    pintar(c, l);
  };
  const pintar = (c, l) => {
    const m = F.modeloDe(c.ramo), zap = c.fones.find(f => f.wa), fone = c.fones[0], ramo = F.RAMOS[c.ramo].nome;
    document.documentElement.style.setProperty('--cor', F.CORES[l.cor ?? m.cor]);
    document.title = `Prévia: ${c.nome}`;
    $('#faixa').textContent = `Prévia de exemplo${l.vendedor ? `, feita por ${l.vendedor}` : ''}. Não é o site oficial de ${c.nome}.`;
    const temPonto = Number.isFinite(c.lat) && Number.isFinite(c.lon);
    const dados = [c.rua && ['Endereço', esc(c.rua)], ['Cidade', esc(c.onde)], fone && ['Telefone', esc(fone.texto)], c.instagram && ['Instagram', '@' + esc(c.instagram)], ['Horário', 'Entra aqui o de vocês']].filter(Boolean);
    site.innerHTML = `<header class="letreiro"><h1${c.nome.length > 22 ? ' class="longo"' : ''}>${esc(c.nome)}</h1><p class="sub">${esc(ramo)} em ${esc(c.onde)}</p>
      <div class="botoes"><a class="bt" href="#pedir" data-desce="pedir">${esc(m.titulo)}</a>${temPonto ? '<a class="bt vaza" href="#onde" data-desce="onde">Como chegar</a>' : ''}</div>
      <dl class="dados">${dados.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></header>
      <section class="parte" id="pedir"><h2>${esc(m.titulo)}</h2><p>Teste como se fosse um cliente. As opções são exemplos e dão lugar às de vocês.</p>
        <div class="pedir"><form id="form">${campos(m)}</form>
        <div class="fone" aria-live="polite"><h3>É assim que chega no WhatsApp de vocês</h3><p class="balao" id="balao"></p><small>Nesta prévia nada é enviado.</small></div></div></section>
      <section class="parte"><h2>As fotos de vocês</h2><p>Estes espaços recebem as fotos que vocês já têm no celular.</p><ul class="fotos">${m.fotos.map(f => `<li>${esc(f)}</li>`).join('')}</ul></section>
      ${temPonto ? `<section class="parte" id="onde"><h2>Como chegar</h2><p>${esc([c.rua, c.onde].filter(Boolean).join(', '))}. <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([c.nome, c.rua, c.onde].filter(Boolean).join(', '))}" target="_blank" rel="noopener">Abrir no Google Maps</a></p><div class="mapa" id="mapa" role="region" aria-label="Mapa"></div></section>` : ''}
      <footer class="fim"><h2>O que muda no site de verdade</h2><ul><li>Fotos, textos, preços e horários de vocês.</li><li>Endereço próprio na internet, com o nome do comércio.</li><li>${zap ? 'Botão que abre a conversa no WhatsApp de vocês.' : 'Botão para ligar ou chamar no WhatsApp.'}</li></ul>
        ${l.zap ? `<a class="bt" href="https://wa.me/${l.zap}?text=${encodeURIComponent(`Olá! Vi a prévia do site de ${c.nome} e quero conversar.`)}" target="_blank" rel="noopener">Falar com ${esc(l.vendedor || 'quem fez a prévia')}</a>` : ''}
        <small>Esta página é uma demonstração${l.vendedor ? ` de ${esc(l.vendedor)}` : ''}, feita com dados públicos do comércio (<a href="https://docs.overturemaps.org/attribution/" target="_blank" rel="noopener">Overture Maps</a> ou OpenStreetMap). Ela não foi pedida nem aprovada por ${esc(c.nome)}. Se o comércio preferir que ela não seja usada, basta avisar quem mandou o link.</small></footer>`;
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
      const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = '../vendor/maplibre-gl.css';
      const js = document.createElement('script'); js.src = '../vendor/maplibre-gl.js'; const falha = () => { caixa.hidden = true; }; js.onerror = falha;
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
