/* =========================================================
   ESTUDO VIRTUAL — Palácio da Memória (portas das matérias)
   Abertura animada com GSAP: as folhas giram, a luz vaza pela
   fresta, as portas trancadas recuam e o cenário aparece.
   Sem GSAP, cai para transições CSS simples.
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {

  const doorHistoria    = document.getElementById('doorHistoria');
  const doorsWrapper    = document.getElementById('doorsWrapper');
  const conteudosHeader = document.getElementById('conteudosHeader');
  const doorViewport    = document.getElementById('doorViewport');
  const btnResetDoors   = document.getElementById('btnResetDoors');
  const lightbeam       = document.getElementById('doorLightbeam');

  if (!doorHistoria || !doorsWrapper || !doorViewport) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animate = typeof gsap !== 'undefined' && !reduceMotion;

  const leftLeaf  = doorHistoria.querySelector('.left-leaf');
  const rightLeaf = doorHistoria.querySelector('.right-leaf');
  const sheens    = doorHistoria.querySelectorAll('.door-sheen');
  const lockedCards = doorsWrapper.querySelectorAll('.door-card.locked');

  const bgElements = [
    document.getElementById('bgEgito'),
    document.getElementById('bgGrecia'),
    document.getElementById('bgRoma')
  ].filter(Boolean);

  let isCentered = false;
  let loopInterval = null;
  let currentBgIndex = 0;
  let tl = null;

  /* ---------------------------------------------------
     Abrir: recua as trancadas, centraliza e escancara
     --------------------------------------------------- */
  function abrir() {
    if (isCentered) return;
    isCentered = true;

    doorsWrapper.classList.add('centered');
    if (conteudosHeader) conteudosHeader.classList.add('hidden');

    if (!animate) {
      // Sem GSAP: abre direto
      leftLeaf.style.transform = 'rotateY(-118deg)';
      rightLeaf.style.transform = 'rotateY(118deg)';
      lockedCards.forEach(c => { c.style.opacity = '0'; c.style.position = 'absolute'; });
      doorHistoria.style.transform = 'scale(1.12)';
      mostrarCenario();
      return;
    }

    if (tl) tl.kill();
    tl = gsap.timeline();

    // 1. As portas trancadas recuam e somem
    tl.to(lockedCards, {
      opacity: 0,
      scale: 0.82,
      y: 18,
      duration: 0.45,
      ease: 'power2.in',
      stagger: 0.05,
      onComplete: () => lockedCards.forEach(c => { c.style.position = 'absolute'; })
    });

    // 2. A porta de História cresce e vem para o centro
    tl.to(doorHistoria, {
      scale: 1.12,
      duration: 0.6,
      ease: 'power3.out'
    }, '-=0.2');

    // 3. A fresta acende antes de abrir
    if (lightbeam) {
      tl.fromTo(lightbeam,
        { opacity: 0, scaleX: 0.3 },
        { opacity: 1, scaleX: 1, duration: 0.35, ease: 'power2.out' },
        '-=0.35');
    }

    // 4. As folhas giram, com um leve atraso entre elas
    tl.to(leftLeaf, {
      rotateY: -118,
      duration: 1.15,
      ease: 'power3.inOut'
    }, '-=0.1');

    tl.to(rightLeaf, {
      rotateY: 118,
      duration: 1.15,
      ease: 'power3.inOut'
    }, '<0.08');

    // 5. O feixe se dissolve conforme a passagem se abre
    if (lightbeam) {
      tl.to(lightbeam, { opacity: 0, duration: 0.5, ease: 'power2.in' }, '-=0.85');
    }

    // 6. O cenário aparece
    tl.add(() => mostrarCenario(), '-=0.55');
  }

  function mostrarCenario() {
    doorViewport.classList.add('visible');
    bgElements[0].classList.add('active');
    iniciarLoopImagens();

    if (btnResetDoors) btnResetDoors.classList.add('visible');
  }

  /* ---------------------------------------------------
     Alternância automática dos cenários
     --------------------------------------------------- */
  function iniciarLoopImagens() {
    clearInterval(loopInterval);

    loopInterval = setInterval(() => {
      // Animações pausadas: o cenário fica parado no que está
      const mov = window.EV && window.EV.movimento;
      if (mov && mov.pausado()) return;
      bgElements[currentBgIndex].classList.remove('active');
      currentBgIndex = (currentBgIndex + 1) % bgElements.length;
      bgElements[currentBgIndex].classList.add('active');
    }, 3800);
  }

  /* ---------------------------------------------------
     Fechar
     --------------------------------------------------- */
  function fechar() {
    if (!isCentered) return;
    isCentered = false;

    clearInterval(loopInterval);

    doorViewport.classList.remove('visible');
    bgElements.forEach(el => el.classList.remove('active'));
    currentBgIndex = 0;

    doorsWrapper.classList.remove('centered');
    if (conteudosHeader) conteudosHeader.classList.remove('hidden');
    if (btnResetDoors) btnResetDoors.classList.remove('visible');

    lockedCards.forEach(c => { c.style.position = ''; });

    if (!animate) {
      leftLeaf.style.transform = '';
      rightLeaf.style.transform = '';
      doorHistoria.style.transform = '';
      lockedCards.forEach(c => { c.style.opacity = ''; });
      return;
    }

    if (tl) tl.kill();
    tl = gsap.timeline();

    tl.to([leftLeaf, rightLeaf], {
      rotateY: 0,
      duration: 0.75,
      ease: 'power3.inOut'
    });

    tl.to(doorHistoria, { scale: 1, duration: 0.5, ease: 'power2.out' }, '-=0.4');

    tl.to(lockedCards, {
      opacity: 1,
      scale: 1,
      y: 0,
      duration: 0.5,
      ease: 'power2.out',
      stagger: 0.05
    }, '-=0.35');
  }

  /* ---------------------------------------------------
     Hover: brilho atravessando as folhas
     --------------------------------------------------- */
  if (animate && sheens.length) {
    doorHistoria.addEventListener('mouseenter', () => {
      if (isCentered) return;
      gsap.fromTo(sheens,
        { xPercent: 0, opacity: 0 },
        { xPercent: 420, opacity: 1, duration: 0.85, ease: 'power2.inOut',
          onComplete: () => gsap.set(sheens, { opacity: 0 }) });
    });
  }

  /* ---------------------------------------------------
     Entrar no cenário selecionado
     --------------------------------------------------- */
  function entrar() {
    if (!isCentered) { abrir(); return; }

    const atual = bgElements[currentBgIndex];
    const disponivel = atual.dataset.available === 'true';
    const link = atual.dataset.link;

    if (disponivel && link) {
      /* Guarda no histórico da conta, se houver alguém logado.
         Não esperamos a gravação terminar: abrir o cenário é o que
         importa, e o registro é secundário. */
      const auth = (window.EV || {}).auth;

      if (auth && auth.usuarioAtual()) {
        const nome = atual.querySelector('.scene-tag');
        Promise.resolve(
          auth.registrarVisita(nome ? nome.textContent.trim() : 'Cenário', 'História')
        ).catch(() => {});
      }

      window.open(link, '_blank', 'noopener');
      return;
    }

    // Cenário em produção: pula para o que está liberado
    atual.classList.remove('active');
    currentBgIndex = bgElements.findIndex(el => el.dataset.available === 'true');
    if (currentBgIndex < 0) currentBgIndex = 0;
    bgElements[currentBgIndex].classList.add('active');
    iniciarLoopImagens();
  }

  /* ---------------------------------------------------
     Eventos
     --------------------------------------------------- */
  doorHistoria.addEventListener('mouseenter', abrir);
  doorHistoria.addEventListener('click', entrar);

  doorHistoria.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      entrar();
    }
  });

  doorHistoria.addEventListener('touchstart', () => {
    if (!isCentered) abrir();
  }, { passive: true });

  if (btnResetDoors) btnResetDoors.addEventListener('click', fechar);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isCentered) fechar();
  });
});
