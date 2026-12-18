'use strict';
// Entrega o planejador somente a quem tem sessão válida. O HTML fica fora de public/.
const fs = require('node:fs');
const path = require('node:path');
const { sessaoDe, redirecionar } = require('../lib/auth');

const pagina = fs.readFileSync(path.join(__dirname, '..', 'private', 'zahra.html'), 'utf8');

// Barra com o tempo restante; ao zerar, a página aberta volta para o login.
function barra(restanteMs) {
  return `
<form id="sessao" method="post" action="/api/logout" style="position:fixed;right:12px;bottom:12px;z-index:9;display:flex;gap:10px;align-items:center;padding:8px 12px;background:var(--panel);border:1px solid var(--line);font-size:13px">
<span id="tempo"></span><button class="bt" type="submit">Sair</button>
</form>
<script>
(function(){
var fim=Date.now()+${Math.max(0, Math.round(restanteMs))},el=document.getElementById("tempo");
function tic(){
 var s=Math.round((fim-Date.now())/1000);
 if(s<=0){if(document.activeElement)document.activeElement.blur();location.replace("/login?expirou=1");return}
 el.textContent="Sessão: "+Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
 el.style.color=s<=300?"#ffb347":"";
}
tic();setInterval(tic,1000);
addEventListener("pageshow",tic);document.addEventListener("visibilitychange",tic);
})();
</script>
`;
}

module.exports = (req, res) => {
  const sessao = sessaoDe(req);
  if (!sessao) return redirecionar(res, '/login');
  const extra = barra(sessao.exp - Date.now());
  const i = pagina.lastIndexOf('</body>');
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(pagina.slice(0, i) + extra + pagina.slice(i));
};
