import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
for (const f of ['cidades', 'ofertas', 'categorias', 'nucleo', 'fonte', 'dados-iniciais', 'vendas', 'equipe']) await import(`../js/${f}.js`);
const F = globalThis.F;
const local = { cidade: 'Curitiba', uf: 'PR', pais: 'BR', data: '2026-12-24' };
const faz = (tags, l = local) => F.montar({ type: 'node', id: 1, lat: -25.4, lon: -49.2, tags: { name: 'Teste', ...tags } }, l);

test('telefones brasileiros', () => {
  const t = (x, d = '41') => F.telefones(x, 'BR', d)[0];
  assert.deepEqual([t('+55 41 99876-5432').tipo, t('+55 41 99876-5432').wa], ['celular', '5541998765432']);
  assert.equal(t('(41) 3322-1100').tipo, 'fixo');
  assert.equal(t('(41) 3322-1100').wa, '');
  assert.equal(t('041 3322-1100').texto, '(41) 3322-1100');
  assert.equal(t('0800 123 4567').tipo, 'central');
  assert.equal(t('3322-1100').dddPresumido, true);
  assert.equal(F.telefones('+55 55 3221-1000', 'BR')[0].texto, '(55) 3221-1000');
  assert.equal(t('123'), undefined);
  assert.equal(F.telefones('+351 912 345 678', 'PT')[0].wa, '351912345678');
  assert.equal(F.telefones('+55 41 3322-1100; +55 41 99876-5432', 'BR').length, 2);
});
test('contatos ausentes ficam ausentes', () => {
  const c = faz({ shop: 'clothes' });
  assert.deepEqual(c.contato, { fones: [], site: '', email: '', instagram: '', facebook: '' });
  assert.equal(c.foto, null); assert.equal(F.canal(c), '');
});
test('endereços perigosos são recusados', () => {
  assert.equal(F.url('javascript:alert(1)'), '');
  assert.equal(faz({ shop: 'clothes', website: 'javascript:alert(1)', email: '"><img>@x' }).contato.site, '');
  assert.equal(faz({ shop: 'clothes', 'contact:instagram': 'https://www.instagram.com/loja.x/?hl=pt' }).contato.instagram, 'loja.x');
});
test('falta de site no cadastro é hipótese; rede social e conferência são fato', () => {
  const c = faz({ tourism: 'hotel' });
  assert.equal(F.demandas(c)[0].id, 'reservas'); assert.equal(F.demandas(c)[0].certeza, 'hipotese');
  assert.equal(F.demandas(faz({ tourism: 'hotel', website: 'https://instagram.com/h' }))[0].certeza, 'fato');
  assert.equal(F.demandas(F.comAnotacoes(c, { site: 'nao' }))[0].certeza, 'fato');
  assert.notEqual(F.demandas(F.comAnotacoes(c, { site: 'sim' }))[0].id, 'reservas');
  assert.match(F.mensagem(c, 'reservas'), /já têm site próprio/); assert.doesNotMatch(F.mensagem(c, 'reservas'), /não encontrei/);
});
test('preço muda com ramo, cidade e experiência', () => {
  const hotel = faz({ tourism: 'hotel' }), bar = faz({ amenity: 'bar' });
  assert.ok(F.preco(hotel, 'site').alvo > F.preco(bar, 'site').alvo);
  const pequeno = faz({ amenity: 'bar' }, { cidade: 'Morretes', uf: 'PR', pais: 'BR' });
  assert.ok(F.preco(bar, 'site').alvo > F.preco(pequeno, 'site').alvo);
  assert.ok(F.preco(bar, 'site', 'forte').alvo > F.preco(bar, 'site', 'inicio').alvo);
  for (const r of Object.keys(F.RAMOS)) for (const o of Object.keys(F.OFERTAS)) for (const x of Object.keys(F.EXPERIENCIA)) {
    const p = F.preco({ ...bar, ramo: r }, o, x); assert.ok(p.minimo <= p.alvo && p.alvo <= p.abrir && p.entrada < p.alvo, `${r} ${o} ${x} ${JSON.stringify(p)}`);
  }
});
test('órgão público e lugar sem nome ficam fora; rede perde prioridade', () => {
  assert.equal(faz({ amenity: 'clinic', name: 'UBS Centro' }), null);
  assert.equal(faz({ shop: 'clothes', name: '' }), null);
  assert.ok(F.prioridade(faz({ shop: 'clothes', phone: '41998765432', brand: 'Rede' })).pontos < F.prioridade(faz({ shop: 'clothes', phone: '41998765432' })).pontos);
});
test('cidades: sem acento, com UF e homônimos', () => {
  assert.equal(F.buscarCidades('sao paulo')[0].uf, 'SP');
  assert.equal(F.buscarCidades('Bom Jesus, PI')[0].uf, 'PI');
  assert.equal(F.CIDADES.length, 5571);
});
test('toda oferta usada nos ramos existe', () => { for (const r of Object.values(F.RAMOS)) for (const o of r.ofertas) assert.ok(F.OFERTAS[o], o); });

test('e-mail com domínio próprio vira pista de site, não certeza', () => {
  const c = faz({ shop: 'clothes', phone: '41998765432', email: 'oi@lojax.com.br' }), g = faz({ shop: 'clothes', phone: '41998765432', email: 'lojax@gmail.com' });
  assert.equal(F.dominioProprio(c), 'lojax.com.br'); assert.equal(F.dominioProprio(g), '');
  assert.ok(F.prioridade(c).pontos < F.prioridade(g).pontos);
});
test('base: todo registro vira comércio com telefone, ramo e lugar válidos', () => {
  const pasta = new URL('../dados/', import.meta.url), ids = new Set(); let n = 0, ruins = [];
  F.receber = (ibge, ls) => {
    const c = F.cidade(F.CIDADES.find(x => x[0] === ibge));
    for (const l of ls) {
      const x = F.daBase(l, c); n++;
      if (!x.contato.fones.length || !F.RAMOS[x.ramo] || F.distanciaKm(c, x) > 61 || !x.nome || ids.has(x.id)) ruins.push(l);
      ids.add(x.id);
    }
  };
  for (const a of readdirSync(pasta)) (0, eval)(readFileSync(new URL(a, pasta), 'utf8'));
  assert.deepEqual(ruins.slice(0, 5), []); assert.equal(n, F.TOTAL_BASE);
});
test('consulta do Overpass separa o sinal de menos do nome do conjunto', () => {
  assert.match(F.consulta(1, 2, 3000, ['bar']), /\(\.t; - \.c;\)->\.r/);
});

/* ---------- Venda do dia a dia ---------- */
const comZap = (id, extra = {}) => ({ ...faz({ shop: 'clothes', phone: '41998765432' }), id, ...extra });
test('dias úteis pulam sábado e domingo', () => {
  assert.equal(F.diasUteis('2026-12-25', 1), '2026-12-28'); assert.equal(F.diasUteis('2026-12-28', 3), '2026-12-31'); assert.equal(F.diasUteis('2026-12-31', 2), '2027-01-04');
});
test('lista do dia deixa de fora quem já foi contatado, pulado, reservado, sem WhatsApp, com site ou de rede', () => {
  const site = { ...comZap('g'), contato: { ...comZap('g').contato, site: 'https://loja.com.br/' } }, fixo = { ...faz({ shop: 'clothes', phone: '4133221100' }), id: 'h' };
  const cs = [...'abcdef'].map(i => comZap(i)).concat(site, fixo, comZap('i', { rede: 'Marca' }));
  const r = F.escolherDoDia(cs, { fichas: { a: { etapa: 'contatado' }, b: { pulado: true } }, reservados: new Set(['c']), quantos: 20 }).map(c => c.id).sort();
  assert.deepEqual(r, ['d', 'e', 'f']);
});
test('lista do dia respeita prioridade, repete igual e muda entre aparelhos', () => {
  const cs = Array.from({ length: 60 }, (_, i) => comZap('n' + i, { confianca: i < 5 ? 95 : 80 })), ids = s => F.escolherDoDia(cs, { quantos: 10, semente: s }).map(c => c.id);
  assert.deepEqual(ids('x'), ids('x')); assert.notDeepEqual(ids('x'), ids('y'));
  assert.deepEqual(ids('x').slice(0, 5).sort(), ['n0', 'n1', 'n2', 'n3', 'n4']);
});
test('retornos: só os vencidos e abertos, proposta primeiro', () => {
  const f = { 1: { etapa: 'contatado', retorno: '2026-12-20' }, 2: { etapa: 'proposta', retorno: '2026-12-25' }, 3: { etapa: 'fechado', retorno: '2026-12-01' }, 4: { etapa: 'conversa', retorno: '2026-12-26' }, 5: { etapa: 'conversa', retorno: '' } };
  assert.deepEqual(F.retornosDoDia(f, '2026-12-25').map(x => x.etapa), ['proposta', 'contatado']);
});
test('link da prévia vai e volta, com e sem cadastro na base', () => {
  const b = F.daBase(['f21418e8bd98', 'Bistrô', 0, -23.3, -51.1, 'Rua A, 1', '43991513587', '', '', '', '', 100, ''], F.acharCidade('Londrina', 'PR'));
  assert.equal(F.linkPrevia(b, { original: b }), F.SITE + 'p/site/#4113700-f21418e8bd98');
  const l = F.lerPrevia(new URL(F.linkPrevia(b, { original: b, nome: 'Ana & Léo', zap: '5543999998888', cor: 2 })).hash);
  assert.deepEqual([l.ibge, l.codigo, l.vendedor, l.zap, l.cor], [4113700, 'f21418e8bd98', 'Ana & Léo', '5543999998888', 2]);
  const o = faz({ shop: 'clothes', name: 'Loja "É" <b>', phone: '41998765432' }), v = F.lerPrevia(new URL(F.linkPrevia(o)).hash);
  assert.deepEqual([v.nome, v.ramo, v.fone, v.lat], ['Loja "É" <b>', 'moda', '+5541998765432', -25.4]);
  assert.equal(F.lerPrevia('#x&d=A&r=nada'), null); assert.equal(F.lerPrevia('#constructor'), null); assert.equal(F.lerPrevia('#x&d=A&r=constructor'), null);
});
test('todo ramo tem prévia, e valores digitados viram número', () => {
  for (const r of Object.keys(F.RAMOS)) { const m = F.modeloDe(r); assert.ok(F.CORES[m.cor] && m.fotos.length === 3 && (m.itens.length || m.tipo === 'reserva'), r); }
  assert.deepEqual(['1.900', '1900', '1.900,50', 'R$ 12.500', '1900.5', '', 'abc'].map(F.numero), [1900, 1900, 1900.5, 12500, 1900.5, 0, 0]);
});
test('número marcado como sem WhatsApp sai do WhatsApp, e o anotado pela pessoa fica', () => {
  const c = comZap('a'); assert.equal(F.canal(F.comAnotacoes(c, { semZap: true })), 'telefone');
  assert.equal(F.canal(F.comAnotacoes(c, { semZap: true, contato: { fone: '41 99999-1111' } })), 'whatsapp');
});
test('cofre da equipe: abre com o mesmo código e não abre com outro', async () => {
  const a = F.sortearCodigo(), c = await F.cofre(a), t = await c.fechar({ nota: 'olá' });
  assert.ok(F.codigoValido(a)); assert.doesNotMatch(t, /nota|olá/); assert.deepEqual(await (await F.cofre(a)).abrir(t), { nota: 'olá' });
  await assert.rejects((await F.cofre(F.sortearCodigo())).abrir(t)); assert.notEqual(c.acesso, a);
});
test('toda oferta tem página de prévia, e o link e a mensagem seguem o serviço', async () => {
  await import('../p/exemplos.js'); F.PASTA = '../../'; await import('../p/previas.js');
  const c = faz({ shop: 'clothes', phone: '41998765432' });
  for (const o of Object.keys(F.OFERTAS)) {
    const h = readFileSync(new URL(`../p/${o}/index.html`, import.meta.url), 'utf8'); assert.match(h, new RegExp(`data-servico="${o}"`));
    readFileSync(new URL(`../p/cartoes/${o}.png`, import.meta.url));
    assert.ok(F.linkPrevia(c, { oferta: o }).startsWith(`${F.SITE}p/${o}/#x&`)); assert.ok(F.mensagemPrevia(c, 'L', o).includes(F.OFERTAS[o].curto));
    if (o !== 'site') assert.ok(F.PREVIAS[o], o);
  }
});
test('todas as prévias montam em todos os ramos, sem texto quebrado, com imagens que existem', () => {
  for (const [r, ramo] of Object.entries(F.RAMOS)) for (const [o, P] of Object.entries(F.PREVIAS)) {
    const x = { nome: 'Loja <b>"X"', ramo: ramo.nome, ex: F.EXEMPLOS[r], onde: 'Curitiba, PR', rua: '', fone: '', chave: r }, s = P.inicio(x), e = P.efeito(s, x), h = P.ver(s, x) + e.t + e.h;
    assert.doesNotMatch(h, /undefined|NaN|Infinity|\[object|<b>"X"/, `${r} ${o}`);
    for (const m of h.matchAll(/p\/img\/([a-z]+)\.webp/g)) readFileSync(new URL(`../p/img/${m[1]}.webp`, import.meta.url));
  }
});
