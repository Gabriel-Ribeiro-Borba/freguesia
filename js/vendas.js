// Regras de venda do dia a dia: quem entra na lista de hoje, mensagens de retorno, link da prévia e proposta.
// Sem rede e sem tela, para poder ser testado.
globalThis.F = globalThis.F || {};
(() => {
  F.SITE = 'https://gabriel-ribeiro-borba.github.io/freguesia/';
  const dia = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  F.hoje = () => dia(new Date());
  // Soma dias úteis (segunda a sexta). Feriado não entra na conta.
  F.diasUteis = (inicio, n) => {
    const d = new Date(inicio + 'T12:00:00');
    while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n--; }
    return dia(d);
  };

  /* ---------- Lista do dia ---------- */
  const sorteio = t => { let h = 2166136261; for (const x of t) h = Math.imul(h ^ x.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };
  F.podeEntrarNoDia = (c, ficha) => {
    if (ficha?.etapa || ficha?.pulado || c.rede) return false;
    if (!['sem-cadastro', 'conferido-sem', 'rede-social'].includes(F.situacaoSite(c))) return false;
    return F.canal(c) === 'whatsapp';
  };
  // Maior prioridade primeiro. No empate, a ordem muda por aparelho, para duas pessoas não receberem a mesma lista.
  // Sem ramo escolhido, alterna os ramos dentro da mesma prioridade.
  F.escolherDoDia = (cs, { fichas = {}, reservados = new Set(), quantos = 20, semente = '', variar = true } = {}) => {
    const vez = {};
    return cs.filter(c => !reservados.has(c.id) && F.podeEntrarNoDia(c, fichas[c.id]))
      .map(c => ({ c, p: F.prioridade(c).pontos, s: sorteio(semente + c.id) }))
      .sort((a, b) => b.p - a.p || a.s - b.s)
      .map(x => { const k = x.p + x.c.ramo; vez[k] = (vez[k] || 0) + 1; return { ...x, v: variar ? vez[k] : 0 }; })
      .sort((a, b) => b.p - a.p || a.v - b.v || a.s - b.s)
      .slice(0, quantos).map(x => x.c);
  };
  F.retornosDoDia = (fichas, hoje) => Object.values(fichas)
    .filter(f => f.etapa && f.retorno && f.retorno <= hoje && !['fechado', 'perdido'].includes(f.etapa))
    .sort((a, b) => { const o = { proposta: 0, conversa: 1, contatado: 2, achado: 3 }; return o[a.etapa] - o[b.etapa] || (a.retorno < b.retorno ? -1 : 1); });

  /* ---------- Mensagens depois do primeiro contato ---------- */
  F.mensagemPrevia = (c, link, oferta = 'site') => `Montei uma prévia de como ficaria ${F.OFERTAS[oferta].curto} para ${c.nome}. Dá para mexer nela pelo celular:\n\n${link}\n\nOs produtos e valores são de exemplo. No de verdade entram os de vocês. O que acharam?`;
  F.mensagemRetorno = (c, ficha, nome, link, oferta = 'site') => {
    const oi = `Olá!${nome ? ` Aqui é ${nome}.` : ''}`;
    if (ficha.etapa === 'proposta') return `${oi} Conseguiu ver a proposta para ${c.nome}? Se quiser mudar o prazo, o pagamento ou tirar algum item, me diga e eu ajusto.`;
    if (ficha.etapa === 'conversa') return `${oi} Passando para continuar nossa conversa sobre ${c.nome}. Deixei aqui a prévia, para você ver com calma:\n\n${link}\n\nFaz sentido para vocês?`;
    if (ficha.etapa === 'contatado' && (ficha.tentativas || 1) >= 2) return `${oi} Esta é minha última mensagem, para não incomodar. A prévia que montei para ${c.nome} está aqui, se quiser ver:\n\n${link}\n\nSe fizer sentido mais para a frente, é só me chamar.`;
    if (ficha.etapa === 'contatado') return `${oi} Mandei uma mensagem há alguns dias. Para facilitar, montei uma prévia de como ficaria ${F.OFERTAS[oferta].curto} para ${c.nome}:\n\n${link}\n\nQuer que eu ajuste alguma coisa?`;
    return '';
  };

  /* ---------- Link da prévia ---------- */
  // Comércio da base brasileira vai só pelo código. O que a pessoa anotou, ou veio de outro lugar, vai junto no link.
  F.CORES = ['#8c2f1b', '#1f5a44', '#1c4687', '#6b2a5b', '#a35a00', '#23262d'];
  F.linkPrevia = (c, { oferta = 'site', nome = '', zap = '', cor = '', original = null, base = F.SITE + 'p/' } = {}) => {
    const q = new URLSearchParams(), m = /^b-(\d{7}-[0-9a-f]{12})$/.exec(c.id), k = c.contato;
    const fone = k.fones[0]?.discar || '', antes = original?.contato;
    if (!m) { q.set('d', c.nome); q.set('r', c.ramo); q.set('o', [c.bairro, c.cidade, c.uf || c.paisNome].filter(Boolean).join(', ')); q.set('p', [c.lat, c.lon].map(x => (+x).toFixed(5)).join(',')); if (c.rua) q.set('u', c.rua); if (c.pais !== 'BR') q.set('s', c.pais); }
    if (fone && (!m || fone !== antes?.fones[0]?.discar)) q.set('f', fone);
    if (k.instagram && (!m || k.instagram !== antes?.instagram)) q.set('i', k.instagram);
    if (nome) q.set('n', nome);
    if (zap) q.set('z', zap);
    if (cor !== '' && F.CORES[cor]) q.set('c', cor);
    const t = q.toString();
    return base + oferta + '/#' + (m ? m[1] : 'x') + (t ? '&' + t : '');
  };
  F.lerPrevia = hash => {
    const [cod, ...resto] = String(hash).replace(/^#/, '').split('&'), q = new URLSearchParams(resto.join('&')), m = /^(\d{7})-([0-9a-f]{12})$/.exec(cod);
    if (!m && cod !== 'x') return null;
    const curto = (k, n = 80) => (q.get(k) || '').replace(/\s+/g, ' ').trim().slice(0, n);
    const [lat, lon] = curto('p').split(',').map(Number), cor = curto('c', 1);
    const r = { ibge: m ? +m[1] : 0, codigo: m?.[2] || '', vendedor: curto('n', 40), zap: curto('z').replace(/\D/g, '').slice(0, 15), cor: /^\d$/.test(cor) && F.CORES[+cor] ? +cor : null,
      fone: curto('f', 20), instagram: /^[\w.-]{2,60}$/.test(curto('i')) ? curto('i') : '' };
    if (!m) Object.assign(r, { nome: curto('d'), ramo: curto('r'), onde: curto('o', 120), rua: curto('u', 120), pais: /^[A-Z]{2}$/.test(curto('s')) ? curto('s') : 'BR', lat: Math.abs(lat) <= 90 ? lat : NaN, lon: Math.abs(lon) <= 180 ? lon : NaN });
    return m || (r.nome && Object.hasOwn(F.RAMOS, r.ramo)) ? r : null;
  };

  // O que a prévia mostra funcionando em cada ramo. Os itens são exemplos genéricos, avisados como exemplo na página.
  const P = 'pedido', H = 'horario', O = 'orcamento', R = 'reserva';
  F.MODELOS = {
    restaurante: [P, 0, 'Peça pelo site', ['Prato do dia', 'Porção para dividir', 'Bebida', 'Sobremesa'], ['Fachada', 'Prato da casa', 'Salão']],
    bar: [P, 5, 'Peça pelo site', ['Petisco da casa', 'Porção para dividir', 'Cerveja', 'Drinque'], ['Fachada', 'Balcão', 'Noite de movimento']],
    cafe: [P, 4, 'Faça sua encomenda', ['Bolo inteiro', 'Cento de salgados', 'Kit café da manhã', 'Doces'], ['Vitrine', 'Bolo da casa', 'Balcão']],
    beleza: [H, 3, 'Marque seu horário', ['Corte', 'Coloração', 'Tratamento'], ['Espaço', 'Antes e depois', 'Equipe']],
    saude: [H, 2, 'Marque sua consulta', ['Primeira consulta', 'Retorno', 'Exame'], ['Recepção', 'Consultório', 'Equipe']],
    pet: [H, 1, 'Marque para o seu pet', ['Banho', 'Banho e tosa', 'Vacina'], ['Loja', 'Um cliente de quatro patas', 'Equipe']],
    academia: [H, 5, 'Marque uma aula experimental', ['Aula experimental', 'Avaliação', 'Conversa sobre planos'], ['Salão de treino', 'Aula em grupo', 'Equipe']],
    oficina: [O, 5, 'Peça seu orçamento', ['Revisão', 'Reparo', 'Troca de peça'], ['Fachada', 'Oficina por dentro', 'Serviço pronto']],
    hospedagem: [R, 1, 'Peça sua reserva', [], ['Quarto', 'Café da manhã', 'Área comum']],
    moda: [P, 3, 'Escolha e reserve', ['Peça da coleção nova', 'Calçado', 'Acessório', 'Vale-presente'], ['Vitrine', 'Coleção nova', 'Loja por dentro']],
    casa: [P, 4, 'Monte seu orçamento', ['Material básico', 'Acabamento', 'Ferramenta', 'Móvel ou decoração'], ['Fachada', 'Mostruário', 'Entrega']],
    mercado: [P, 1, 'Faça sua lista', ['Cesta de frutas', 'Itens de padaria', 'Carnes', 'Bebidas'], ['Fachada', 'Hortifrúti', 'Corredor']],
    farmacia: [P, 2, 'Consulte um produto', ['Produto de higiene', 'Vitamina', 'Armação ou lente', 'Item de cuidado'], ['Fachada', 'Balcão', 'Equipe']],
    escritorio: [O, 2, 'Conte o que você precisa', ['Primeira conversa', 'Proposta', 'Dúvida'], ['Escritório', 'Equipe', 'Sala de reunião']],
    imobiliaria: [O, 1, 'Diga o que você procura', ['Comprar', 'Alugar', 'Anunciar meu imóvel'], ['Imóvel em destaque', 'Bairro', 'Equipe']],
    ensino: [O, 2, 'Peça informações', ['Matrícula', 'Conhecer o espaço', 'Turmas e valores'], ['Sala de aula', 'Atividade', 'Equipe']],
    tecnologia: [O, 5, 'Peça seu orçamento', ['Conserto', 'Compra', 'Dúvida sobre aparelho'], ['Loja', 'Bancada', 'Produtos']],
    presentes: [P, 0, 'Escolha e reserve', ['Presente pronto', 'Kit montado', 'Cartão com mensagem', 'Item da vitrine'], ['Vitrine', 'Arranjo da loja', 'Embalagem']],
    servicos: [O, 4, 'Peça seu orçamento', ['Serviço simples', 'Serviço sob medida', 'Urgência'], ['Fachada', 'Trabalho em andamento', 'Trabalho pronto']]
  };
  F.modeloDe = ramo => { const [tipo, cor, titulo, itens, fotos] = F.MODELOS[ramo]; return { tipo, cor, titulo, itens, fotos }; };

  /* ---------- Proposta ---------- */
  F.numero = v => { const t = String(v ?? '').replace(/[^\d.,]/g, ''); const n = Number(/,/.test(t) ? t.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t); return Number.isFinite(n) ? n : 0; };
  F.PAGAMENTOS = ['Metade no início e metade na entrega, por Pix', 'À vista na entrega, por Pix', 'Em 3 parcelas iguais: no início, na entrega e 30 dias depois'];
  F.propostaPadrao = (c, idOferta, experiencia, hoje) => {
    const o = F.OFERTAS[idOferta], p = F.preco(c, idOferta, experiencia);
    return { oferta: idOferta, titulo: o.nome, entrega: o.entrega, valor: p.abrir, mensal: p.mensal, prazo: o.prazo, pagamento: F.PAGAMENTOS[0], validade: F.diasUteis(hoje, 7), obs: '' };
  };
})();
