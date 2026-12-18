'use strict';
const { buscarPorCodigo, criarToken, cookie, redirecionar, TTL_SEG } = require('../lib/auth');

async function lerCorpo(req) {
  if (req.body !== undefined) {
    return typeof req.body === 'string' ? Object.fromEntries(new URLSearchParams(req.body)) : req.body || {};
  }
  let texto = '';
  for await (const pedaco of req) {
    texto += pedaco;
    if (texto.length > 2048) return {};
  }
  return Object.fromEntries(new URLSearchParams(texto));
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return redirecionar(res, '/login');
  const { codigo } = await lerCorpo(req);
  const conta = buscarPorCodigo(typeof codigo === 'string' ? codigo.slice(0, 100) : '');
  if (!conta) {
    await new Promise((ok) => setTimeout(ok, 500)); // atrasa tentativas em série
    return redirecionar(res, '/login?erro=1');
  }
  console.log(`acesso: ${conta.nome}`);
  redirecionar(res, '/', { 'Set-Cookie': cookie(criarToken(conta), TTL_SEG) });
};
