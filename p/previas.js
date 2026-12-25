// Uma demonstração que funciona para cada serviço. Cada uma tem: inicio (estado), ver (tela),
// agir (o que muda no toque) e efeito (o que chega para o comércio ou para o cliente dele).
globalThis.F = globalThis.F || {};
(() => {
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const R = v => F.dinheiro(v).replace(' ', '\u00a0'), soma = a => a.reduce((x, y) => x + y, 0);
  const img = (k, cl = '') => `<span class="fig ${cl}"><img src="${F.PASTA}p/img/${k}.webp" alt="" width="256" height="256" loading="lazy" decoding="async"></span>`;
  const bt = (a, t, { v = '', cl = 'bt', x = '' } = {}) => `<button type="button" class="${cl}" data-a="${a}" data-v="${esc(v)}" ${x}>${t}</button>`;
  const fichas = (a, op, atual, x = () => '') => `<div class="chips" role="group">${op.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return bt(a, esc(t), { v, cl: 'chip', x: `aria-pressed="${String(v) === String(atual)}" ${x(v)}` }); }).join('')}</div>`;
  const balao = t => `<div class="conversa"><p class="balao">${esc(t)}</p></div>`;
  const topo = (x, sub, dir = '') => `<header class="cab"><div><b>${esc(x.nome)}</b><span>${sub}</span></div>${dir}</header>`;
  const volta = (a, t) => bt(a, `<span aria-hidden="true">←</span> ${t}`, { cl: 'volta' });
  const feito = (t, p, acao, rot) => `<div class="feito"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/><path d="M14 25l7 7 13-15"/></svg><h3>${t}</h3><p>${p}</p>${bt(acao, rot, { cl: 'bt vazado' })}</div>`;
  const dia = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
  const curto = d => d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'numeric' }), semana = d => d.toLocaleDateString('pt-BR', { weekday: 'long' }).replace('-feira', '');
  const cats = x => ['Tudo', ...new Set(x.ex.itens.map(i => i[4]))];
  const doTipo = (x, c) => x.ex.itens.map((i, n) => [i, n]).filter(([i]) => c === 'Tudo' || i[4] === c);
  const qtd = s => soma(Object.values(s.sacola)), total = (s, x) => soma(Object.entries(s.sacola).map(([n, q]) => x.ex.itens[n][3] * q));
  const mexe = (s, n, d) => { s.sacola[n] = Math.max(0, Math.min(20, (s.sacola[n] || 0) + d)); if (!s.sacola[n]) delete s.sacola[n]; };
  const contador = (s, n) => `<span class="conta">${bt('menos', '−', { v: n, cl: '', x: 'aria-label="Tirar um"' })}<output>${s.sacola[n]}</output>${bt('mais', '+', { v: n, cl: '', x: 'aria-label="Pôr mais um"' })}</span>`;
  const linhasSacola = (s, x) => `<ul class="linhas">${Object.keys(s.sacola).map(n => { const i = x.ex.itens[n]; return `<li>${img(i[0], 'p')}<div><b>${esc(i[1])}</b><span>${R(i[3])}</span></div>${contador(s, n)}</li>`; }).join('')}</ul>`;
  const NOMES = ['Ana Souza', 'Bruno Lima', 'Carla Dias', 'Diego Alves', 'Elisa Rocha', 'Fábio Nunes'];

  const P = F.PREVIAS = {};

  /* ---------- Cardápio ---------- */
  P.cardapio = {
    frase: 'O cliente escolhe no celular e o pedido chega pronto no WhatsApp de vocês.', dica: 'Monte um pedido e envie.',
    inicio: () => ({ tela: 'menu', cat: 'Tudo', sacola: { 0: 1 }, modo: 'Entrega' }),
    ver: (s, x) => s.tela === 'fim' ? topo(x, 'Pedido enviado') + feito('Pedido enviado', 'O cliente acompanha a resposta pelo WhatsApp.', 'novo', 'Fazer outro pedido')
      : s.tela === 'sacola' ? `${topo(x, 'Seu pedido')}<div class="miolo">${volta('menu', 'Voltar ao cardápio')}${linhasSacola(s, x)}<h3>Como você quer receber?</h3>${fichas('modo', ['Entrega', 'Retirar', 'Mesa 4'], s.modo)}<p class="total"><span>Total</span><b>${R(total(s, x))}</b></p></div><div class="barra">${bt('enviar', 'Enviar pedido', { cl: 'bt larga' })}</div>`
      : `${topo(x, 'Cardápio')}<div class="abas">${fichas('cat', cats(x), s.cat)}</div><ul class="cardapio">${doTipo(x, s.cat).map(([i, n]) => `<li><div><b>${esc(i[1])}</b><p>${esc(i[2])}</p><strong>${R(i[3])}</strong></div><div class="por">${img(i[0])}${s.sacola[n] ? contador(s, n) : bt('mais', 'Adicionar', { v: n, cl: 'bt mini', x: `aria-label="Adicionar ${esc(i[1])} ao pedido"` })}</div></li>`).join('')}</ul>${qtd(s) ? `<div class="barra">${bt('sacola', `<span>Ver pedido (${qtd(s)})</span><span>${R(total(s, x))}</span>`, { cl: 'bt larga dois' })}</div>` : ''}`,
    agir: (a, v, s) => { if (a === 'cat') s.cat = v; if (a === 'mais') mexe(s, v, 1); if (a === 'menos') { mexe(s, v, -1); if (!qtd(s)) s.tela = 'menu'; } if (a === 'modo') s.modo = v; if (a === 'sacola' || a === 'menu') s.tela = a; if (a === 'enviar') s.tela = 'fim'; if (a === 'novo') Object.assign(s, P.cardapio.inicio()); },
    efeito: (s, x) => ({ t: s.tela === 'fim' ? 'Acabou de chegar no WhatsApp de vocês' : 'O que chega no WhatsApp de vocês', h: balao(qtd(s) ? `Novo pedido pelo cardápio\n${Object.entries(s.sacola).map(([n, q]) => `${q}x ${x.ex.itens[n][1]}`).join('\n')}\n${s.modo}\nTotal: ${R(total(s, x))}` : 'O pedido aparece aqui.') }),
    extra: x => `<section class="placa"><div class="placa-qr">${x.qr()}<b>${esc(x.nome)}</b><span>Aponte a câmera e peça daqui</span></div><div><h2>A plaquinha da mesa</h2><p>O QR code abre o cardápio sem baixar aplicativo. Este aqui funciona: aponte a câmera de outro celular e ele abre esta prévia.</p></div></section>`
  };

  /* ---------- Catálogo ---------- */
  P.catalogo = {
    frase: 'O cliente vê a vitrine, escolhe e chama no WhatsApp já dizendo qual produto quer.', dica: 'Abra um produto e toque em "Tenho interesse".',
    inicio: x => ({ tela: 'menu', cat: 'Tudo', n: 0, op: x.ex.opcoes?.[1] || '' }),
    ver: (s, x) => {
      const i = x.ex.itens[s.n], op = x.ex.opcoes;
      if (s.tela === 'fim') return topo(x, 'Catálogo') + feito('Conversa aberta', `O cliente já chega falando de ${esc(i[1].toLowerCase())}.`, 'menu', 'Ver outros');
      if (s.tela === 'item') return `${topo(x, 'Catálogo')}${img(i[0], 'g')}<div class="miolo">${volta('menu', 'Todos')}<h3 class="nome">${esc(i[1])}</h3><p>${esc(i[2])}</p><p class="preco">${R(i[3])}</p>${op ? `<h3>${esc(op[0])}</h3>${fichas('op', op.slice(1), s.op)}` : ''}</div><div class="barra">${bt('enviar', 'Tenho interesse', { cl: 'bt larga' })}</div>`;
      return `${topo(x, 'Catálogo')}<div class="abas">${fichas('cat', cats(x), s.cat)}</div>${grade(x, s)}`;
    },
    agir: (a, v, s) => { if (a === 'cat') s.cat = v; if (a === 'abrir') { s.n = +v; s.tela = 'item'; } if (a === 'op') s.op = v; if (a === 'menu') s.tela = 'menu'; if (a === 'enviar') s.tela = 'fim'; },
    efeito: (s, x) => { const i = x.ex.itens[s.n]; return { t: s.tela === 'fim' ? 'Acabou de chegar no WhatsApp de vocês' : 'O que chega no WhatsApp de vocês', h: balao(`Olá! Vi no catálogo:\n${i[1]}${s.op ? `\n${x.ex.opcoes[0]}: ${s.op}` : ''}\n${R(i[3])}\nAinda tem?`) }; }
  };
  const grade = (x, s) => `<ul class="grade">${doTipo(x, s.cat).map(([i, n]) => `<li>${bt('abrir', `${img(i[0])}<b>${esc(i[1])}</b><span>${R(i[3])}</span>`, { v: n, cl: 'item' })}</li>`).join('')}</ul>`;

  /* ---------- Loja ---------- */
  const FRETE = { Entrega: 15, 'Retirar na loja': 0 };
  P.loja = {
    frase: 'A loja vende, cobra e avisa vocês, também depois que as portas fecham.', dica: 'Compre um produto até o fim. Nada é cobrado.',
    inicio: () => ({ tela: 'menu', cat: 'Tudo', n: 0, sacola: {}, frete: 'Entrega', paga: 'Pix' }),
    ver: (s, x) => {
      const i = x.ex.itens[s.n], cab = t => topo(x, t, bt('sacola', `Sacola ${qtd(s)}`, { cl: 'sacola', x: qtd(s) ? '' : 'disabled' }));
      if (s.tela === 'fim') return topo(x, 'Pedido 1024') + feito('Compra concluída', `${s.paga === 'Pix' ? 'Pix recebido' : 'Cartão aprovado'}. O cliente recebe o aviso quando o pedido ${s.frete === 'Entrega' ? 'sair para entrega' : 'puder ser retirado'}.`, 'novo', 'Comprar de novo');
      if (s.tela === 'item') return `${cab('Loja')}${img(i[0], 'g')}<div class="miolo">${volta('menu', 'Continuar olhando')}<h3 class="nome">${esc(i[1])}</h3><p>${esc(i[2])}</p><p class="preco">${R(i[3])}</p><p class="nota">Restam 7 no estoque</p></div><div class="barra">${bt('por', 'Adicionar à sacola', { cl: 'bt larga' })}</div>`;
      if (s.tela === 'sacola') return `${topo(x, 'Fechar a compra')}<div class="miolo">${volta('menu', 'Continuar olhando')}${linhasSacola(s, x)}<h3>Entrega</h3>${fichas('frete', [['Entrega', 'Entregar, R$ 15'], ['Retirar na loja', 'Retirar na loja']], s.frete)}<h3>Pagamento</h3>${fichas('paga', ['Pix', 'Cartão'], s.paga)}<p class="total"><span>Total</span><b>${R(total(s, x) + FRETE[s.frete])}</b></p></div><div class="barra">${bt('pagar', `Pagar com ${s.paga.toLowerCase()}`, { cl: 'bt larga' })}</div>`;
      return `${cab('Loja')}<div class="abas">${fichas('cat', cats(x), s.cat)}</div>${grade(x, s)}`;
    },
    agir: (a, v, s) => { if (a === 'cat') s.cat = v; if (a === 'abrir') { s.n = +v; s.tela = 'item'; } if (a === 'por') { mexe(s, s.n, 1); s.tela = 'sacola'; } if (a === 'mais') mexe(s, v, 1); if (a === 'menos') { mexe(s, v, -1); if (!qtd(s)) s.tela = 'menu'; } if (a === 'frete') s.frete = v; if (a === 'paga') s.paga = v; if (a === 'menu' || a === 'sacola') s.tela = a; if (a === 'pagar') s.tela = 'fim'; if (a === 'novo') Object.assign(s, P.loja.inicio()); },
    efeito: (s, x) => s.tela === 'fim' ? { t: 'O que vocês veem no mesmo minuto', h: `<div class="cartao"><p class="linha"><b>Pedido 1024</b><span class="selo bom">Pago</span></p>${Object.entries(s.sacola).map(([n, q]) => `<p class="linha"><span>${q}x ${esc(x.ex.itens[n][1])}</span><span>estoque: 7 → ${Math.max(0, 7 - q)}</span></p>`).join('')}<p class="linha"><span>${esc(s.frete)}</span><b>${R(total(s, x) + FRETE[s.frete])}</b></p></div>` }
      : { t: 'O que vocês veem quando alguém compra', h: '<div class="cartao"><p>O pedido pago aparece aqui, com o estoque já atualizado. Termine a compra para ver.</p></div>' }
  };

  /* ---------- Reservas ---------- */
  const quartos = () => F.EXEMPLOS.hospedagem.itens.slice(0, 3);
  P.reservas = {
    frase: 'O hóspede vê o que está livre e pede a reserva direto com vocês, sem intermediário.', dica: 'Escolha as datas e peça a reserva.',
    inicio: () => ({ tela: 'menu', ini: 5, noites: 2, gente: 2, n: 0 }),
    ver: (s, x) => {
      const q = quartos(x)[s.n], datas = `${curto(dia(s.ini))} a ${curto(dia(s.ini + s.noites))}`, n = `${s.noites} ${s.noites > 1 ? 'noites' : 'noite'}`;
      if (s.tela === 'fim') return topo(x, 'Pedido de reserva') + feito('Pedido enviado', 'Vocês confirmam pelo WhatsApp, e o hóspede recebe o endereço e o horário de chegada.', 'novo', 'Escolher outras datas');
      if (s.tela === 'item') return `${topo(x, 'Reserva')}${img(q[0], 'g')}<div class="miolo">${volta('menu', 'Outras opções')}<h3 class="nome">${esc(q[1])}</h3><p>${esc(q[2])}</p><dl class="resumo"><div><dt>Datas</dt><dd>${datas}</dd></div><div><dt>Pessoas</dt><dd>${s.gente}</dd></div><div><dt>${n}</dt><dd>${R(q[3] * s.noites)}</dd></div></dl></div><div class="barra">${bt('enviar', 'Pedir reserva', { cl: 'bt larga' })}</div>`;
      return `${topo(x, 'Reserva direta')}<div class="miolo datas"><h3>Chegada</h3>${fichas('ini', [2, 5, 9, 12].map(k => [k, `${semana(dia(k)).slice(0, 3)}, ${curto(dia(k))}`]), s.ini)}<div class="lado-a-lado"><div><h3>Noites</h3>${fichas('noites', [1, 2, 3], s.noites)}</div><div><h3>Pessoas</h3>${fichas('gente', [1, 2, 4], s.gente)}</div></div></div><ul class="quartos">${quartos(x).map((i, k) => `<li>${bt('abrir', `${img(i[0])}<span class="tx"><b>${esc(i[1])}</b><span>${esc(i[2])}</span><strong>${R(i[3] * s.noites)} <small>por ${n}</small></strong></span>`, { v: k, cl: 'quarto' })}</li>`).join('')}</ul>`;
    },
    agir: (a, v, s) => { if (['ini', 'noites', 'gente'].includes(a)) s[a] = +v; if (a === 'abrir') { s.n = +v; s.tela = 'item'; } if (a === 'menu') s.tela = a; if (a === 'enviar') s.tela = 'fim'; if (a === 'novo') s.tela = 'menu'; },
    efeito: (s, x) => {
      const ds = Array.from({ length: 7 }, (_, k) => s.ini - 1 + k), cheio = [[-1, 0], [4, 5], [0, 1]];
      return { t: s.tela === 'fim' ? 'O pedido já aparece no mapa de vocês' : 'O mapa de ocupação que vocês acompanham', h: `<div class="rola"><table class="ocupa"><thead><tr><th></th>${ds.map(d => `<th>${curto(dia(d))}</th>`).join('')}</tr></thead><tbody>${quartos(x).map((q, k) => `<tr><th>${esc(q[1])}</th>${ds.map(d => { const o = cheio[k].includes(d - s.ini), novo = k === s.n && d >= s.ini && d < s.ini + s.noites && s.tela !== 'menu'; return `<td class="${novo ? 'novo' : o ? 'cheio' : ''}"><span class="so-leitor">${novo ? 'este pedido' : o ? 'ocupado' : 'livre'}</span></td>`; }).join('')}</tr>`).join('')}</tbody></table></div><p class="legenda"><span class="novo">Este pedido</span><span class="cheio">Ocupado</span><span>Livre</span></p>` };
    }
  };

  /* ---------- Agenda ---------- */
  const dias = () => { const r = []; for (let n = 1; r.length < 4; n++) if (dia(n).getDay()) r.push(n); return r; };
  const HORAS = ['9:00', '10:00', '11:00', '14:00', '15:00', '16:00'], ocupada = (d, h) => (d * 3 + HORAS.indexOf(h) * 5) % 7 < 2;
  const livre = d => HORAS.find(h => !ocupada(d, h));
  P.agenda = {
    frase: 'O cliente marca sozinho, a qualquer hora, e recebe o lembrete antes do horário.', dica: 'Marque um horário como se fosse cliente.',
    inicio: () => { const d = dias()[0]; return { tela: 'menu', n: 0, d, h: livre(d) }; },
    ver: (s, x) => s.tela === 'fim' ? topo(x, 'Agendamento') + feito('Horário marcado', `${esc(x.ex.servicos[s.n][0])}, ${semana(dia(s.d))}, ${curto(dia(s.d))}, às ${s.h}.`, 'novo', 'Marcar outro')
      : `${topo(x, 'Agendamento')}<div class="miolo"><h3>O que você quer marcar?</h3><ul class="servicos">${x.ex.servicos.map((v, n) => `<li>${bt('serv', `<b>${esc(v[0])}</b><span>${v[1]} min</span>`, { v: n, cl: 'linha-bt', x: `aria-pressed="${n === s.n}"` })}</li>`).join('')}</ul><h3>Dia</h3>${fichas('dia', dias().map(n => [n, `${semana(dia(n)).slice(0, 3)}, ${curto(dia(n))}`]), s.d)}<h3>Horários livres</h3>${fichas('hora', HORAS, s.h, h => ocupada(s.d, h) ? 'disabled' : '')}</div><div class="barra">${bt('enviar', `Marcar às ${s.h}`, { cl: 'bt larga' })}</div>`,
    agir: (a, v, s) => { if (a === 'serv') s.n = +v; if (a === 'dia') { s.d = +v; if (ocupada(s.d, s.h)) s.h = livre(s.d); } if (a === 'hora') s.h = v; if (a === 'enviar') s.tela = 'fim'; if (a === 'novo') s.tela = 'menu'; },
    efeito: (s, x) => ({ t: `A agenda de vocês, ${semana(dia(s.d))}, ${curto(dia(s.d))}`, h: `<ol class="dia">${HORAS.map((h, k) => { const novo = h === s.h, o = ocupada(s.d, h); return `<li class="${novo ? 'novo' : o ? 'cheio' : ''}"><time>${h}</time><span>${novo ? `${esc(x.ex.servicos[s.n][0])}${s.tela === 'fim' ? '<b>marcado agora</b>' : ''}` : o ? `${esc(x.ex.servicos[k % x.ex.servicos.length][0])}, ${NOMES[k].split(' ')[0]}` : 'Livre'}</span></li>`; }).join('')}</ol>${s.tela === 'fim' ? `<h3>Lembrete que sai um dia antes</h3>${balao(`Olá! Seu horário em ${x.nome} é amanhã, às ${s.h}. Responda 1 para confirmar ou 2 para remarcar.`)}` : ''}` })
  };

  /* ---------- WhatsApp automático ---------- */
  P.whatsapp = {
    frase: 'Quem chama fora do horário recebe resposta na hora, e vocês encontram o pedido pronto de manhã.', dica: 'Responda como se fosse um cliente às 22h.',
    inicio: x => ({ passo: 'menu', msgs: [['eu', 'Oi, boa noite!'], ['bot', `Olá! Você falou com ${x.nome}. Agora a equipe está fora do horário, mas eu já adianto o seu atendimento. O que você precisa?`]], resumo: null }),
    opcoes: (s, x) => ({ menu: [x.ex.acao, x.ex.faq[0], 'Endereço e horário', 'Falar com uma pessoa'], qual: x.ex.servicos.map(v => v[0]), quando: ['Amanhã de manhã', 'Amanhã à tarde', 'Outro dia'], fim: ['Começar de novo'] })[s.passo],
    ver: (s, x) => `<header class="zap"><span class="foto-zap">${esc(x.nome.replace(/[^\p{L}\d ]/gu, '').trim().slice(0, 1).toUpperCase() || 'F')}</span><div><b>${esc(x.nome)}</b><span>${s.digita ? 'digitando…' : 'atendimento automático'}</span></div></header><div class="papo"><p class="hora">hoje, 22:14</p>${s.msgs.map(([q, t]) => `<p class="${q}">${esc(t)}</p>`).join('')}${s.digita ? '<p class="bot pontos" aria-label="digitando"><i></i><i></i><i></i></p>' : ''}</div><div class="respostas">${s.digita ? '' : P.whatsapp.opcoes(s, x).map((o, n) => bt('diz', esc(o), { v: n, cl: 'resposta' })).join('')}</div>`,
    agir: (a, v, s, x) => {
      if (a !== 'diz' || s.digita) return;
      const t = P.whatsapp.opcoes(s, x)[+v], eu = () => s.msgs.push(['eu', t]); let r;
      if (s.passo === 'fim') { Object.assign(s, P.whatsapp.inicio(x)); return; }
      eu();
      if (s.passo === 'menu') {
        if (+v === 0) { s.assunto = t; s.passo = 'qual'; r = 'Certo. Qual destas opções combina com o que você quer?'; }
        if (+v === 1) r = x.ex.faq[1] + ' Posso ajudar com mais alguma coisa?';
        if (+v === 2) r = `${x.rua ? `Estamos em ${x.rua}, ${x.onde}.` : `Estamos em ${x.onde}.`} O horário de vocês entra nesta resposta. Posso ajudar com mais alguma coisa?`;
        if (+v === 3) { s.passo = 'fim'; s.resumo = ['Quer falar com uma pessoa', 'Sem assunto definido', 'Responder primeiro']; r = 'Sem problema. Avisei a equipe, e a primeira pessoa que chegar amanhã responde por aqui.'; }
      } else if (s.passo === 'qual') { s.qual = t; s.passo = 'quando'; r = 'Anotado. Quando fica melhor para você?'; }
      else if (s.passo === 'quando') { s.resumo = [s.assunto, s.qual, t]; s.passo = 'fim'; r = `Pronto! Deixei separado: ${s.qual.toLowerCase()}, ${t.toLowerCase()}. A equipe confirma logo cedo por aqui.`; }
      s.digita = r;
    },
    depois: s => { if (!s.digita) return 0; return () => { s.msgs.push(['bot', s.digita]); s.digita = ''; }; },
    efeito: s => ({ t: 'O que a equipe encontra de manhã', h: s.resumo ? `<div class="cartao"><p class="linha"><b>Contato das 22:14</b><span class="selo">Responder</span></p><p class="linha"><span>Pedido</span><b>${esc(s.resumo[0])}</b></p><p class="linha"><span>Opção</span><b>${esc(s.resumo[1])}</b></p><p class="linha"><span>Quando</span><b>${esc(s.resumo[2])}</b></p></div>` : '<div class="cartao"><p>O resumo da conversa aparece aqui quando o cliente termina. Escolha as respostas para ver.</p></div>' })
  };

  /* ---------- Perfil no Google ---------- */
  P.google = {
    frase: 'Quem procura por perto encontra fotos, horário e telefone certos, e chama na hora.', dica: 'Compare o perfil vazio com o perfil montado.',
    inicio: () => ({ cheio: true, aba: 'Resumo' }),
    ver: (s, x) => {
      const it = x.ex.itens, vazio = '<span class="falta">não informado</span>';
      return `<div class="pesquisa"><span>${esc(x.nome)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/></svg></div><div class="abas">${fichas('cheio', [[true, 'Perfil montado'], [false, 'Perfil vazio']], s.cheio)}</div>
        <div class="fotos-g${s.cheio ? '' : ' vazias'}">${s.cheio ? [it[0], it[1], it[2]].map(i => img(i[0])).join('') : '<span>Sem fotos</span>'}</div>
        <div class="miolo"><h3 class="nome">${esc(x.nome)}</h3><p>${esc(x.ramo)} em ${esc(x.onde)}</p>
        ${s.cheio ? `<div class="atalhos">${['Ligar', 'Rota', 'Chat', 'Site'].map(t => `<span>${t}</span>`).join('')}</div>` : '<div class="atalhos"><span>Rota</span></div>'}
        <dl class="ficha"><div><dt>Endereço</dt><dd>${x.rua ? esc(x.rua) : vazio}</dd></div><div><dt>Telefone</dt><dd>${s.cheio ? esc(x.fone || 'o de vocês') : vazio}</dd></div><div><dt>Horário</dt><dd>${s.cheio ? 'Seg. a sáb., 9h às 18h <small>(exemplo)</small>' : vazio}</dd></div></dl>
        ${s.cheio ? `<h3>Serviços e produtos</h3><ul class="lista-g">${it.slice(0, 4).map(i => `<li>${img(i[0], 'p')}<b>${esc(i[1])}</b></li>`).join('')}</ul><h3>Avaliações</h3><p class="nota">As avaliações reais de vocês aparecem aqui. Não colocamos exemplo.</p>` : '<p class="nota">Sem horário nem telefone, o cliente tende a abrir o próximo resultado.</p>'}</div>`;
    },
    agir: (a, v, s) => { if (a === 'cheio') s.cheio = v === 'true'; },
    efeito: (s, x) => ({ t: 'A mensagem pronta para pedir avaliação', h: balao(`Obrigado pela visita! Se puder, conte como foi em ${x.nome}. Leva um minuto e ajuda quem está procurando:\n[link da avaliação]`) })
  };

  /* ---------- Painel ---------- */
  const semente = t => { let h = 7; for (const c of t) h = h * 31 + c.charCodeAt(0) >>> 0; return () => (h = Math.imul(h ^ h >>> 15, 2246822519) + 1 >>> 0) / 4294967296; };
  const PESO = [0.35, 0.75, 0.8, 0.9, 1, 1.3, 1.45];
  const numeros = x => {
    const a = semente(x.chave), itens = x.ex.itens.filter(i => i[3] < 5000), tick = soma(itens.map(i => i[3])) / itens.length, base = Math.max(2, Math.min(26, 900 / tick));
    const vende = Array.from({ length: 60 }, (_, k) => { const d = dia(k - 60), q = Math.max(1, Math.round(base * PESO[d.getDay()] * (0.8 + a() * 0.4) * (k >= 30 ? 1.08 : 1))); return { d, q, v: Math.round(q * tick * (0.92 + a() * 0.16)) }; });
    const partes = itens.map((i, k) => [i, 1 / (k + 1.3) * (0.85 + a() * 0.3)]), t = soma(partes.map(p => p[1]));
    return { vende, itens: partes.map(([i, p]) => [i, p / t]).sort((m, n) => n[1] - m[1]) };
  };
  P.painel = {
    larga: true, frase: 'As vendas, o que mais sai e o que está parado, em uma tela só.', dica: 'Troque o período e toque em um dia.',
    inicio: () => ({ p: 7, sel: -1, tabela: false }),
    ver: (s, x) => {
      const n = x.num ||= numeros(x), agora = n.vende.slice(-s.p), antes = n.vende.slice(-2 * s.p, -s.p), tv = soma(agora.map(d => d.v)), ta = soma(antes.map(d => d.v)), q = soma(agora.map(d => d.q)), qa = soma(antes.map(d => d.q));
      const muda = (m, a) => { const p = Math.round((m / a - 1) * 100); return p ? `<span class="muda ${p > 0 ? 'sobe' : 'cai'}">${p > 0 ? '▲' : '▼'} ${Math.abs(p)}%</span>` : '<span class="muda">igual</span>'; };
      const max = Math.max(...agora.map(d => d.v)), passo = [50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 50000].find(p => p * 4 >= max) || 100000, alto = Math.ceil(max / passo) * passo, melhor = agora.reduce((m, d, k) => d.v > agora[m].v ? k : m, 0), sel = s.sel >= 0 && s.sel < s.p ? s.sel : melhor, D = agora[sel];
      const nome = d => `${semana(d)}, ${curto(d)}`, C = x.ex.conta[0].toUpperCase() + x.ex.conta.slice(1);
      const porDia = PESO.map((_, w) => { const ds = agora.filter(d => d.d.getDay() === w); return [w, soma(ds.map(d => d.v)) / (ds.length || 1), ds[0]?.d]; }).sort((a, b) => b[1] - a[1])[0];
      return `<header class="cab"><div><b>${esc(x.nome)}</b><span>Números de exemplo</span></div>${fichas('p', [[7, '7 dias'], [30, '30 dias']], s.p)}</header><div class="painel">
        <dl class="numeros"><div class="principal"><dt>Faturamento</dt><dd>${R(tv)}</dd><dd class="cmp">${muda(tv, ta)} contra os ${s.p} dias anteriores</dd></div><div><dt>${C}</dt><dd>${q.toLocaleString('pt-BR')}</dd><dd class="cmp">${muda(q, qa)}</dd></div><div><dt>Valor médio</dt><dd>${R(tv / q)}</dd><dd class="cmp">${muda(tv / q, ta / qa)}</dd></div></dl>
        <section class="graf"><div class="linha"><h3>Faturamento por dia</h3>${bt('tabela', s.tabela ? 'Ver gráfico' : 'Ver tabela', { cl: 'liga' })}</div>
        ${s.tabela ? `<div class="rola alt"><table><thead><tr><th>Dia</th><th class="n">${C}</th><th class="n">Faturamento</th></tr></thead><tbody>${agora.map(d => `<tr><td>${nome(d.d)}</td><td class="n">${d.q}</td><td class="n">${R(d.v)}</td></tr>`).join('')}</tbody></table></div>`
        : `<p class="leitura" aria-live="polite"><b>${R(D.v)}</b> ${nome(D.d)}, ${D.q} ${x.ex.conta}${sel === melhor ? '. Melhor dia do período' : ''}</p><div class="plot"><div class="eixo" aria-hidden="true">${[alto, alto / 2, 0].map(v => `<span>${v.toLocaleString('pt-BR')}</span>`).join('')}</div><div class="barras" style="--n:${s.p}">${agora.map((d, k) => `<button type="button" data-a="sel" data-v="${k}" aria-pressed="${k === sel}" aria-label="${nome(d.d)}: ${R(d.v)}"><i style="height:${(d.v / alto * 100).toFixed(1)}%"></i></button>`).join('')}</div><div class="dias" aria-hidden="true" style="--n:${s.p}">${agora.map((d, k) => `<span>${s.p === 7 ? semana(d.d).slice(0, 3) : k % 5 === 2 ? curto(d.d) : ''}</span>`).join('')}</div></div>`}</section>
        <div class="duplo"><section><h3>O que mais rende</h3><ul class="ranking">${n.itens.slice(0, 4).map(([i, p]) => `<li>${img(i[0], 'p')}<div><b>${esc(i[1])}</b><i style="width:${(p / n.itens[0][1] * 100).toFixed(0)}%"></i></div><span>${R(tv * p)}</span></li>`).join('')}</ul></section>
        <section><h3>Parado há mais tempo</h3><ul class="parados">${n.itens.slice(-2).map(([i], k) => `<li>${img(i[0], 'p')}<div><b>${esc(i[1])}</b><span>sem saída há ${[23, 34][k]} dias</span></div></li>`).join('')}</ul><p class="aviso-p"><b>${semana(porDia[2])[0].toUpperCase() + semana(porDia[2]).slice(1)}</b> foi o dia mais forte. Vale reforçar a equipe e testar ali uma oferta de ${esc(n.itens.at(-1)[0][1].toLowerCase())}.</p></section></div></div>`;
    },
    agir: (a, v, s) => { if (a === 'p') { s.p = +v; s.sel = -1; } if (a === 'sel') s.sel = +v; if (a === 'tabela') s.tabela = !s.tabela; },
    efeito: (s, x) => { const n = x.num ||= numeros(x), o = n.vende.at(-1), t = n.itens[0][0][1]; return { t: 'O resumo que chega toda manhã no celular', h: balao(`Bom dia! Ontem em ${x.nome} (exemplo):\n${R(o.v)} em ${o.q} ${x.ex.conta}\nMais saiu: ${t}\nParado: ${n.itens.at(-1)[0][1]}`) }; }
  };

  /* ---------- Ordens ---------- */
  const ETAPAS = ['Recebido', 'Orçamento', 'Em andamento', 'Pronto'];
  P.ordem = {
    larga: true, frase: 'Cada serviço na etapa certa, e o cliente avisado sem ninguém precisar ligar.', dica: 'Avance uma ordem e veja a mensagem que o cliente recebe.',
    inicio: x => ({ sel: 1, lista: (x.ex.ordens || x.ex.itens.slice(0, 4).map(i => [i[1], 'Pedido'])).map(([o, t], n) => ({ id: 208 + n, o, t, quem: NOMES[n], etapa: [0, 1, 2, 3][n], v: [180, 340, 520, 150][n] })) }),
    ver: (s, x) => `<header class="cab"><div><b>${esc(x.nome)}</b><span>Ordens de serviço</span></div><span class="selo">${s.lista.filter(o => o.etapa < 3).length} abertas</span></header><div class="quadro">${ETAPAS.map((e, k) => `<section><h3>${e} <span>${s.lista.filter(o => o.etapa === k).length}</span></h3>${s.lista.map((o, n) => [o, n]).filter(([o]) => o.etapa === k).map(([o, n]) => `<article class="${n === s.sel ? 'sel' : ''}"><p class="linha"><b>${o.id}</b><span>${R(o.v)}</span></p><h4>${esc(o.o)}</h4><p>${esc(o.t)}</p><p class="quem">${o.quem}</p>${k < 3 ? bt('avanca', ['Mandar orçamento', 'Marcar aprovado', 'Marcar pronto'][k], { v: n, cl: 'bt mini' }) : bt('ver', 'Ver aviso', { v: n, cl: 'bt mini vazado' })}</article>`).join('') || '<p class="nada">Nenhuma</p>'}</section>`).join('')}</div>`,
    agir: (a, v, s) => { if (a === 'avanca') { s.sel = +v; s.lista[v].etapa++; } if (a === 'ver') s.sel = +v; if (a === 'aprova') s.lista[s.sel].etapa = 2; },
    efeito: (s, x) => { const o = s.lista[s.sel], q = o.quem.split(' ')[0]; return { t: `O que ${q} recebe no WhatsApp`, h: balao([`Olá, ${q}! Recebemos: ${o.o.toLowerCase()} (${o.t.toLowerCase()}). Sua ordem é a ${o.id}. Avisamos por aqui a cada etapa.`, `Olá, ${q}! O orçamento da ordem ${o.id} ficou em ${R(o.v)}: ${o.o.toLowerCase()}, ${o.t.toLowerCase()}. Podemos começar?`, `Combinado, ${q}! A ordem ${o.id} está em andamento. Avisamos quando ficar pronta.`, `Boa notícia, ${q}! A ordem ${o.id} está pronta. Pode vir quando quiser. ${x.nome}`][o.etapa]) + (o.etapa === 1 ? `<p class="acao-c">${bt('aprova', `Aprovar ${R(o.v)}`)}</p>` : '') }; }
  };

  /* ---------- Mensalidades ---------- */
  P.mensalidade = {
    larga: true, frase: 'Quem pagou, quem venceu e quem parou de aparecer, com a mensagem pronta para cada um.', dica: 'Toque em um nome ou marque um pagamento.',
    inicio: x => { const pl = x.ex.planos || ['Plano mensal', 'Plano quinzenal', 'Plano completo'], v = [120, 150, 190]; return { sel: 1, filtro: 'Todos', lista: NOMES.map((q, n) => ({ q, plano: pl[n % 3], v: v[n % 3], st: ['pago', 'atrasado', 'vence', 'pago', 'sumiu', 'vence'][n], d: [-3, -6, 2, -1, -4, 4][n] })) }; },
    ver: (s, x) => {
      const p = x.ex.pessoa || 'cliente', T = { pago: ['Pago', 'bom'], atrasado: ['Atrasado', 'ruim'], vence: ['A vencer', ''], sumiu: ['Sumiu', 'alerta'] }, val = t => soma(s.lista.filter(a => t.includes(a.st)).map(a => a.v));
      const vis = s.lista.map((a, n) => [a, n]).filter(([a]) => s.filtro === 'Todos' || T[a.st][0] === s.filtro);
      return `<header class="cab"><div><b>${esc(x.nome)}</b><span>Mensalidades do mês, com nomes de exemplo</span></div></header><div class="painel"><dl class="numeros"><div class="principal"><dt>Recebido</dt><dd>${R(val(['pago', 'sumiu']))}</dd><dd class="cmp">de ${R(val(['pago', 'sumiu', 'vence', 'atrasado']))} no mês</dd></div><div><dt>A vencer</dt><dd>${R(val(['vence']))}</dd></div><div><dt>Atrasado</dt><dd>${R(val(['atrasado']))}</dd></div></dl><div class="medidor" role="img" aria-label="${Math.round(val(['pago', 'sumiu']) / val(['pago', 'sumiu', 'vence', 'atrasado']) * 100)}% recebido"><i style="width:${val(['pago', 'sumiu']) / val(['pago', 'sumiu', 'vence', 'atrasado']) * 100}%"></i></div>
        ${fichas('filtro', ['Todos', 'Atrasado', 'A vencer', 'Sumiu', 'Pago'], s.filtro)}<ul class="pessoas">${vis.map(([a, n]) => `<li class="${n === s.sel ? 'sel' : ''}">${bt('ver', `<b>${a.q}</b><span>${esc(a.plano)}, ${R(a.v)}</span>`, { v: n, cl: 'quem-bt', x: `aria-pressed="${n === s.sel}"` })}<span class="est"><span class="selo ${T[a.st][1]}">${T[a.st][0]}</span><small>${a.st === 'sumiu' ? 'sem vir há 12 dias' : `${a.st === 'pago' ? 'em' : a.st === 'vence' ? 'vence' : 'venceu'} ${curto(dia(a.d))}`}</small></span>${a.st === 'atrasado' || a.st === 'vence' ? bt('paga', 'Pagou', { v: n, cl: 'bt mini vazado', x: `aria-label="Marcar que ${a.q} pagou"` }) : '<span></span>'}</li>`).join('') || `<li class="nada">Nenhum ${p} aqui.</li>`}</ul></div>`;
    },
    agir: (a, v, s) => { if (a === 'filtro') { s.filtro = v; } if (a === 'ver') s.sel = +v; if (a === 'paga') { s.sel = +v; s.lista[v].st = 'pago'; s.lista[v].d = 0; } },
    efeito: (s, x) => { const a = s.lista[s.sel], q = a.q.split(' ')[0], d = curto(dia(a.d)); return { t: `A mensagem pronta para ${q}`, h: balao({ pago: `Olá, ${q}! Recebemos seu pagamento de ${R(a.v)}. Obrigado! ${x.nome}`, atrasado: `Olá, ${q}! Sua mensalidade de ${R(a.v)} venceu em ${d}. Quer que eu mande o Pix por aqui? Se já pagou, pode desconsiderar.`, vence: `Olá, ${q}! Passando para lembrar: sua mensalidade de ${R(a.v)} vence em ${d}. Se quiser, já mando o Pix.`, sumiu: `Oi, ${q}! Sentimos sua falta por aqui. Aconteceu alguma coisa? Se o horário não estiver bom, a gente procura outro.` }[a.st]) }; }
  };
  Object.assign(F, { figura: img, escapar: esc });
})();
