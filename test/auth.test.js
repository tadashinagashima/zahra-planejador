'use strict';
const test = require('node:test');
const assert = require('node:assert');

process.env.SESSION_SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';
const CODIGOS = 'ana:AAAA-BBBB-CCCC-DDDD,bruno:EEEE-FFFF-GGGG-HHHH';
process.env.ACCESS_CODES = CODIGOS;

const auth = require('../lib/auth');
const servidor = require('../scripts/dev');

let base;
test.before(() => new Promise((ok) => servidor.listen(0, '127.0.0.1', () => {
  base = `http://127.0.0.1:${servidor.address().port}`;
  ok();
})));
test.after(() => servidor.close());

const get = (rota, cookie) => fetch(base + rota, { redirect: 'manual', headers: cookie ? { cookie } : {} });
const entrar = (codigo) =>
  fetch(base + '/api/login', { method: 'POST', redirect: 'manual', body: new URLSearchParams({ codigo }) });
const ana = () => auth.buscarPorCodigo('AAAA-BBBB-CCCC-DDDD');
const comToken = (t) => `${auth.COOKIE}=${t}`;

test('sem sessão, o planejador não é entregue', async () => {
  for (const rota of ['/', '/api/app']) {
    const r = await get(rota);
    assert.strictEqual(r.status, 303);
    assert.strictEqual(r.headers.get('location'), '/login');
    assert.strictEqual(await r.text(), '');
  }
});

test('código errado não cria sessão', async () => {
  const r = await entrar('ZZZZ-ZZZZ-ZZZZ-ZZZZ');
  assert.strictEqual(r.headers.get('location'), '/login?erro=1');
  assert.strictEqual(r.headers.get('set-cookie'), null);
});

test('código certo cria sessão de 1 hora e abre o planejador', async () => {
  const r = await entrar('aaaa bbbb cccc dddd');
  const c = r.headers.get('set-cookie');
  assert.match(c, /Max-Age=3600/);
  assert.match(c, /HttpOnly; Secure; SameSite=Lax/);
  const app = await get('/', c.split(';')[0]);
  assert.strictEqual(app.status, 200);
  assert.strictEqual(app.headers.get('cache-control'), 'no-store');
  const html = await app.text();
  assert.ok(html.includes('id="tabs"') && html.includes('action="/api/logout"'));
});

test('sessão vence em exatamente 1 hora', () => {
  const t = auth.criarToken(ana(), 1000);
  assert.ok(auth.lerToken(t, 1000 + 3600e3 - 1));
  assert.strictEqual(auth.lerToken(t, 1000 + 3600e3), null);
});

test('token vencido ou adulterado é recusado', async () => {
  const vencido = auth.criarToken(ana(), Date.now() - 3601e3);
  assert.strictEqual((await get('/', comToken(vencido))).status, 303);
  const [corpo, assinatura] = auth.criarToken(ana()).split('.');
  const forjado = Buffer.from(
    JSON.stringify({ ...JSON.parse(Buffer.from(corpo, 'base64url')), exp: Date.now() + 1e9 })
  ).toString('base64url');
  for (const t of [`${forjado}.${assinatura}`, `${corpo}.x`, corpo, 'lixo', `${corpo}.${assinatura}.x`]) {
    assert.strictEqual((await get('/', comToken(t))).status, 303, t);
  }
});

test('remover ou trocar o código derruba a sessão aberta', () => {
  const t = auth.criarToken(ana());
  process.env.ACCESS_CODES = 'bruno:EEEE-FFFF-GGGG-HHHH';
  assert.strictEqual(auth.lerToken(t), null);
  process.env.ACCESS_CODES = 'ana:NNNN-NNNN-NNNN-NNNN';
  assert.strictEqual(auth.lerToken(t), null);
  process.env.ACCESS_CODES = CODIGOS;
  assert.ok(auth.lerToken(t));
});

test('sair apaga o cookie', async () => {
  const r = await fetch(base + '/api/logout', { method: 'POST', redirect: 'manual' });
  assert.match(r.headers.get('set-cookie'), /Max-Age=0/);
});

test('o HTML do planejador não tem rota própria', async () => {
  for (const rota of ['/private/zahra.html', '/zahra.html']) assert.strictEqual((await get(rota)).status, 404);
});
