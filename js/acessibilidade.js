/* =========================================================
   ESTUDO VIRTUAL — botões de acessibilidade

   Esquerda: VLibras. Vai para a esquerda pela opção position: 'L'
             (no HTML). O botão dele tem 40x40px, fica a 10px da
             borda e na altura calc(50vh - 20px).
   Direita:  SEEB. Por padrão ele também fica na lateral direita,
             com 55px. Aqui ele recebe as mesmas medidas do VLibras,
             espelhadas na outra borda: 40x40px, 10px da borda
             direita, mesma linha.

   O SEEB é desenhado dentro de um "shadow root", onde o CSS do site
   não entra; por isso o estilo é colocado lá dentro. O id repetido
   (#a11y-container#a11y-container) dá mais força que o estilo de
   posição do próprio SEEB, que também usa !important.
   ========================================================= */
(function () {
  var TAM = 40;    // tamanho do botão do VLibras
  var BORDA = 10;  // distância do VLibras até a borda da tela

  var CSS =
    '#a11y-container#a11y-container{' +
      'top:calc(50vh - ' + TAM / 2 + 'px) !important;bottom:auto !important;' +
      'left:auto !important;right:' + BORDA + 'px !important;' +
      'transform:none !important;}' +
    '#a11y-container#a11y-container.is-hidden{transform:scale(.8) !important;}' +
    '#a11y-icon#a11y-icon{width:' + TAM + 'px !important;height:' + TAM + 'px !important;' +
      'min-width:0 !important;min-height:0 !important;box-sizing:border-box !important;}';

  function ajustar() {
    var seeb = document.querySelector('seeb-widget');
    var raiz = seeb && seeb.shadowRoot;
    if (!raiz || !raiz.querySelector('#a11y-container')) return false;
    if (!raiz.getElementById('ev-acessibilidade')) {
      var estilo = document.createElement('style');
      estilo.id = 'ev-acessibilidade';
      estilo.textContent = CSS;
      raiz.appendChild(estilo);
    }
    return true;
  }

  // O SEEB se monta um pouco depois da página: tenta até ele aparecer
  var n = 0;
  var timer = setInterval(function () {
    if (ajustar() || ++n > 80) clearInterval(timer);
  }, 250);
})();
