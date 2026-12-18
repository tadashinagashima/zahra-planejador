'use strict';
// Sessões sem banco de dados: o cookie é um token assinado (HMAC) com validade fixa.
const crypto = require('node:crypto');

const COOKIE = 'zahra_sessao';
const TTL_SEG = 60 * 60; // 1 hora, sem renovação

function segredo() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET ausente ou curto (mínimo 32 caracteres)');
  return s;
}

// ACCESS_CODES="nome1:CODIGO1,nome2:CODIGO2"
function codigos() {
  return String(process.env.ACCESS_CODES || '')
    .split(/[,\n]/)
    .map((par) => {
      const i = par.indexOf(':');
      return i < 0 ? null : { nome: par.slice(0, i).trim(), codigo: par.slice(i + 1).trim() };
    })
    .filter((c) => c && c.nome && c.codigo.length >= 12);
}

const normalizar = (s) => String(s || '').replace(/[\s-]/g, '').toUpperCase();
const sha256 = (s) => crypto.createHash('sha256').update(s).digest();
const hmac = (s) => crypto.createHmac('sha256', segredo()).update(s).digest('base64url');

function iguais(a, b) {
  return crypto.timingSafeEqual(sha256(a), sha256(b));
}

function buscarPorCodigo(digitado) {
  const alvo = normalizar(digitado);
  if (!alvo) return null;
  let achado = null;
  for (const c of codigos()) if (iguais(normalizar(c.codigo), alvo)) achado = c;
  return achado;
}

// A impressão do código vai no token: trocar ou remover o código derruba a sessão.
const impressao = (c) => hmac('codigo:' + normalizar(c.codigo)).slice(0, 16);

function criarToken(c, agora = Date.now()) {
  const exp = agora + TTL_SEG * 1000;
  const corpo = Buffer.from(JSON.stringify({ n: c.nome, i: impressao(c), exp })).toString('base64url');
  return corpo + '.' + hmac(corpo);
}

function lerToken(token, agora = Date.now()) {
  const [corpo, assinatura, sobra] = String(token || '').split('.');
  if (!corpo || !assinatura || sobra !== undefined || !iguais(assinatura, hmac(corpo))) return null;
  let dados;
  try {
    dados = JSON.parse(Buffer.from(corpo, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (!(dados.exp > agora)) return null;
  const c = codigos().find((x) => x.nome === dados.n && impressao(x) === dados.i);
  return c ? { nome: c.nome, exp: dados.exp } : null;
}

function sessaoDe(req) {
  const par = String(req.headers.cookie || '')
    .split(';')
    .map((p) => p.trim())
    .find((p) => p.startsWith(COOKIE + '='));
  return par ? lerToken(par.slice(COOKIE.length + 1)) : null;
}

const cookie = (valor, idade) =>
  `${COOKIE}=${valor}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${idade}`;

function redirecionar(res, destino, cabecalhos = {}) {
  res.writeHead(303, { Location: destino, 'Cache-Control': 'no-store', ...cabecalhos });
  res.end();
}

module.exports = { COOKIE, TTL_SEG, buscarPorCodigo, criarToken, lerToken, sessaoDe, cookie, redirecionar };
