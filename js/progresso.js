/* =========================================================
   ESTUDO VIRTUAL — progresso nos módulos

   Vive só no perfil. A página inicial apenas explica como os
   módulos funcionam, sem interação.

   Por que marcar é manual: o cenário roda no Mozilla Hubs,
   fora do site. Não temos como saber o que a pessoa fez lá
   dentro, então é ela quem marca cada módulo ao terminar.
   ========================================================= */

document.addEventListener('DOMContentLoaded', async () => {

  const caixa = document.getElementById('perfilProgresso');
  if (!caixa) return;

  const auth = (window.EV || {}).auth;
  const mods = (window.EV || {}).modulos;
  if (!auth || !mods) return;

  await auth.pronto;
  if (!auth.usuarioAtual()) return;

  let feitos = await auth.listarProgresso();

  const escapar = (t) => String(t).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const elBarra    = document.getElementById('ppBarra');
  const elContagem = document.getElementById('ppContagem');
  const elParou    = document.getElementById('ppParou');
  const elLista    = document.getElementById('ppLista');

  function desenhar() {
    const pct = mods.porcentagem(feitos);
    const prox = mods.proximoModulo(feitos);

    elBarra.style.width = pct + '%';
    elContagem.textContent = feitos.length + ' de ' + mods.total;

    elParou.innerHTML = prox
      ? 'Você parou no módulo <strong>' + String(prox.n).padStart(2, '0') +
        ' · ' + escapar(prox.titulo) + '</strong>.'
      : 'Você concluiu <strong>todos os módulos</strong> do Egito Antigo.';

    elLista.innerHTML = mods.lista.map(m => {
      const feito = feitos.indexOf(m.n) >= 0;
      const atual = !feito && prox && prox.n === m.n;

      return '' +
        '<li class="pp-item' + (feito ? ' feito' : '') + (atual ? ' atual' : '') + '">' +
          '<i class="fa-solid ' +
            (feito ? 'fa-circle-check' : (atual ? 'fa-location-dot' : 'fa-circle')) +
          '"></i>' +
          '<span>' + String(m.n).padStart(2, '0') + ' · ' + escapar(m.titulo) + '</span>' +
          (atual ? '<em>você está aqui</em>' : '') +
          '<button type="button" class="pp-marcar' + (feito ? ' marcado' : '') + '" ' +
            'data-modulo="' + m.n + '" aria-pressed="' + feito + '" ' +
            'title="' + (feito ? 'Desmarcar este módulo' : 'Marcar como concluído') + '">' +
            (feito ? 'Desmarcar' : 'Concluir') +
          '</button>' +
        '</li>';
    }).join('');
  }

  /* Um listener no container: os botões são recriados a cada
     desenho e listeners individuais se perderiam. */
  elLista.addEventListener('click', async (e) => {
    const botao = e.target.closest('.pp-marcar');
    if (!botao) return;

    const n = Number(botao.dataset.modulo);
    const novoEstado = !botao.classList.contains('marcado');

    botao.disabled = true;
    const r = await auth.marcarModulo(n, novoEstado);
    botao.disabled = false;

    if (!r.ok) { alert(r.erro); return; }

    feitos = r.progresso;
    desenhar();
  });

  desenhar();
});
