/* =========================================================
   ESTUDO VIRTUAL — escala para telas grandes

   O layout foi desenhado para uma tela de ~1440px. Em monitores
   maiores ele ficava pequeno, ilhado no meio, com as laterais vazias.
   Aqui se calcula quanto a tela é maior que isso e o CSS aplica essa
   escala (zoom) ao conteúdo: tudo cresce na mesma proporção, como o
   zoom do navegador, e o desenho continua o mesmo.

   A conta usa largura e altura: num monitor muito largo e baixo
   (ultrawide), crescer só pela largura deixaria tudo alto demais.
   Nunca diminui (mínimo 1), para não mexer em notebook e celular.

   Fica no <head> e roda antes do resto, para a página já abrir no
   tamanho certo, sem pular.
   ========================================================= */
(function () {
  var raiz = document.documentElement;
  var atual = 0;

  function medir() {
    var e = Math.min(window.innerWidth / 1440, window.innerHeight / 820);
    e = Math.max(1, Math.min(e, 2.2));
    e = Math.round(e * 100) / 100;
    if (e === atual) return false;
    atual = e;
    raiz.style.setProperty('--escala', e);
    return true;
  }

  medir();

  // Ao redimensionar, o GSAP precisa medir as posições de novo
  var espera = null;
  window.addEventListener('resize', function () {
    clearTimeout(espera);
    espera = setTimeout(function () {
      if (medir() && window.ScrollTrigger) window.ScrollTrigger.refresh();
    }, 150);
  });
})();
