'use strict';
// Uso: node scripts/gerar-codigos.js nome1 nome2 ...
const crypto = require('node:crypto');

const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sem caracteres ambíguos
const gerarCodigo = () =>
  Array.from({ length: 4 }, () =>
    Array.from({ length: 4 }, () => ALFABETO[crypto.randomInt(ALFABETO.length)]).join('')
  ).join('-');

const nomes = process.argv.slice(2);
if (!nomes.length || nomes.some((n) => /[,:\s]/.test(n))) {
  console.error('Informe nomes sem espaços, vírgulas ou dois-pontos. Ex.: node scripts/gerar-codigos.js ana bruno');
  process.exit(1);
}
console.log('ACCESS_CODES=' + nomes.map((n) => `${n}:${gerarCodigo()}`).join(','));
