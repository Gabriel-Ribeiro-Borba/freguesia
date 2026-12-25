// Gera a proposta em PDF no próprio navegador. O gerador (jsPDF) só é carregado na hora do uso.
globalThis.F = globalThis.F || {};
(() => {
  let pronto = null;
  const carregar = () => pronto ||= new Promise((ok, erro) => {
    if (globalThis.jspdf) return ok();
    const s = document.createElement('script'); s.src = 'vendor/jspdf.umd.min.js'; s.onload = () => ok(); s.onerror = () => { pronto = null; s.remove(); erro(new Error('pdf')); }; document.head.append(s);
  });
  F.prepararPdf = () => { carregar().catch(() => {}); };           // adianta a carga ao abrir a tela
  // As letras padrão do PDF não têm emoji nem símbolos raros.
  const limpo = t => String(t || '').normalize('NFC').replace(/[\u2010-\u2012]/g, '-').replace(/[^\n\x20-\x7e\u00a0-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac]/g, '').replace(/[ \t]+/g, ' ').trim();
  const data = d => d ? d.split('-').reverse().join('/') : '';
  F.arquivoProposta = c => `proposta-${F.semAcento(c.nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'comercio'}.pdf`;
  F.pdfProposta = async (c, p, quem, hoje) => {
    await carregar();
    const d = new globalThis.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), E = 22, L = 166, tinta = '#161a21', apoio = '#586070'; let y = 26;
    const cabe = h => { if (y + h > 276) { d.addPage(); y = 24; } };
    const escreve = (t, tam, { cor = tinta, forte = false, x = E, w = L, alt = 1.42 } = {}) => {
      d.setFont('helvetica', forte ? 'bold' : 'normal').setFontSize(tam).setTextColor(cor);
      const h = tam * 0.3528 * alt;
      for (const l of limpo(t).split('\n').flatMap(q => d.splitTextToSize(q || ' ', w))) { cabe(h); d.text(l, x, y); y += h; }
    };
    const linha = () => { d.setDrawColor('#d5dae1').setLineWidth(0.25).line(E, y, E + L, y); };
    const bloco = (titulo, corpo) => { if (!limpo(corpo)) return; cabe(22); y += 5; linha(); y += 8; escreve(titulo, 12.5, { forte: true }); y += 0.8; escreve(corpo, 11); };
    d.setProperties({ title: limpo(`Proposta para ${c.nome}`), author: limpo(quem.nome) });
    escreve(`Proposta para ${c.nome}`, 23, { forte: true, alt: 1.15 }); y += 2;
    escreve([quem.nome && `De ${quem.nome}`, data(hoje)].filter(Boolean).join(', '), 11, { cor: apoio });
    bloco(p.titulo, p.entrega);
    if (p.previa) { cabe(8); y += 1.5; d.setFont('helvetica', 'normal').setFontSize(11).setTextColor('#1d4fb8'); d.textWithLink('Abrir a prévia deste serviço', E, y, { url: p.previa }); d.setDrawColor('#1d4fb8').setLineWidth(0.2).line(E, y + 0.9, E + d.getTextWidth('Abrir a prévia deste serviço'), y + 0.9); y += 5; }
    cabe(34); y += 5; linha(); y += 8;
    const topo = y; escreve('Valor', 11, { cor: apoio }); y += 3.5; escreve(F.dinheiro(p.valor), 25, { forte: true, alt: 1.2 }); const fim = y;
    if (p.mensal) { y = topo; escreve('Manutenção', 11, { cor: apoio, x: E + 88, w: 78 }); y += 1; escreve(`${F.dinheiro(p.mensal)} por mês`, 14, { forte: true, x: E + 88, w: 78 }); }
    y = Math.max(y, fim) - 3;
    bloco('Pagamento', p.pagamento); bloco('Prazo', p.prazo); bloco('Observações', p.obs);
    cabe(26); y += 5; linha(); y += 8;
    if (p.validade) escreve(`Proposta válida até ${data(p.validade)}.`, 11);
    const contato = [quem.nome, quem.zap && F.telefones(quem.zap, 'BR')[0]?.texto].filter(Boolean).join(' · ');
    if (contato) { y += 2; escreve(`Para aceitar ou tirar dúvidas: ${contato}`, 11, { forte: true }); }
    return d.output('blob');
  };
})();
