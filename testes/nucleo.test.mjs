import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
for (const f of ['cidades', 'ofertas', 'categorias', 'nucleo', 'fonte', 'dados-iniciais']) await import(`../js/${f}.js`);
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
