'use strict';
const { cookie, redirecionar } = require('../lib/auth');

module.exports = (req, res) => {
  if (req.method !== 'POST') return redirecionar(res, '/');
  redirecionar(res, '/login?saiu=1', { 'Set-Cookie': cookie('', 0) });
};
