/* =========================================================
   ESTUDO VIRTUAL — transição entre login e cadastro

   No login a imagem fica à direita; no cadastro, à esquerda. Ao
   trocar de uma página para a outra, a imagem atravessa para o
   outro lado e o formulário vem no sentido contrário.

   Dois caminhos:
   1. O do navegador (Chrome/Edge): as duas páginas ligam a
      transição entre documentos (@view-transition) e a imagem, o
      fio e o formulário têm nomes (view-transition-name no CSS).
   2. O nosso: se o navegador não tem o recurso, ou se ele desistiu
      no meio (acontece quando a página nova demora a ficar pronta,
      por exemplo com as fontes chegando devagar), a página nova faz
      a imagem e o formulário chegarem deslizando do lado de onde
      vieram. O efeito aparece sempre.

   Carregado no <head>, antes da primeira pintura.
   ========================================================= */

(function () {
  const raiz = document.documentElement;
  const CHAVE = 'authTroca';
  const temTransicao = 'CSSViewTransitionRule' in window;
  const reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Veio agora mesmo da outra tela de conta, por um link de troca?
  function veioDaTroca() {
    const marca = sessionStorage.getItem(CHAVE);
    sessionStorage.removeItem(CHAVE);
    return !!marca && Date.now() - Number(marca) < 5000;
  }

  function chegar(comTransicaoDoNavegador) {
    if (comTransicaoDoNavegador) return;                    // o navegador já anima
    const troca = veioDaTroca();
    raiz.classList.add(troca && !reduz ? 'auth-chegando' : 'auth-entrada');
  }

  if (temTransicao) {
    window.addEventListener('pagereveal', (e) => {
      if (e.viewTransition) sessionStorage.removeItem(CHAVE);
      chegar(!!e.viewTransition);
    });
  } else {
    chegar(false);
  }

  // Marca a saída por um link de troca (Entrar / Criar conta)
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-troca]');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    sessionStorage.setItem(CHAVE, String(Date.now()));
  });
})();
