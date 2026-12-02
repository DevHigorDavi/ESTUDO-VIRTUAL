/* =========================================================
   ESTUDO VIRTUAL — interações gerais
   Animações com GSAP + ScrollTrigger.
   Se o GSAP não carregar (sem internet), tudo aparece
   normalmente, só sem animação.
   ========================================================= */

/* ---------------------------------------------------
   0. Pausar animações (acessibilidade)
   Um botão em todas as páginas para quem se incomoda com coisas
   se mexendo sozinhas: o diagrama que gira, as imagens que trocam,
   as nuvens, as partículas, o painel do VR. A escolha fica
   guardada neste navegador. Quem já pediu "menos movimento" no
   sistema começa com tudo pausado.
   As animações ligadas à rolagem continuam: quem as move é a
   própria pessoa.
   Fica fora do DOMContentLoaded porque a prévia 3D (egito3d.js)
   e outras partes consultam isto logo ao carregar.
   --------------------------------------------------- */
window.EV = window.EV || {};
window.EV.movimento = (function () {
  const CHAVE = 'ev-sem-animacao';
  const raiz = document.documentElement;
  const sistemaPede = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let pausado = sistemaPede;
  try {
    const salvo = localStorage.getItem(CHAVE);
    if (salvo !== null) pausado = salvo === '1';
  } catch (e) { /* sem armazenamento: segue o sistema */ }

  const ouvintes = [];
  const aplicar = () => raiz.classList.toggle('sem-animacao', pausado);
  aplicar();

  /* Animações eternas do GSAP: só rodam se estiverem na tela E
     se a pessoa não tiver pausado */
  function registrar(alvo, tweens) {
    if (!tweens.length) return;
    const grupo = { visivel: true, tweens };
    const atualizar = () => tweens.forEach((t) => (grupo.visivel && !pausado ? t.resume() : t.pause()));
    ouvintes.push(atualizar);
    if (alvo && 'IntersectionObserver' in window) {
      new IntersectionObserver((entradas) => {
        grupo.visivel = entradas[0].isIntersecting;
        atualizar();
      }, { rootMargin: '200px 0px' }).observe(alvo);
    }
    atualizar();
  }

  return {
    pausado: () => pausado,
    registrar,
    aoMudar: (fn) => ouvintes.push(fn),
    definir(valor) {
      pausado = !!valor;
      try { localStorage.setItem(CHAVE, pausado ? '1' : '0'); } catch (e) { /* ok */ }
      aplicar();
      ouvintes.forEach((fn) => fn(pausado));
    }
  };
})();

document.addEventListener('DOMContentLoaded', () => {

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = typeof gsap !== 'undefined';
  const hasST = hasGSAP && typeof ScrollTrigger !== 'undefined';

  if (hasST) gsap.registerPlugin(ScrollTrigger);

  // Marca no <html> que o GSAP assumiu, para o CSS desligar suas
  // próprias transições de entrada e não brigar com ele.
  if (hasGSAP && !reduceMotion) document.documentElement.classList.add('gsap');

  const animate = hasGSAP && !reduceMotion;

  const listOf = (sel) => Array.from(document.querySelectorAll(sel));

  /* ---------------------------------------------------
     1. Cabeçalho
     --------------------------------------------------- */
  const header = document.getElementById('header');

  function updateHeader() {
    if (header) header.classList.toggle('scrolled', window.scrollY > 40);
  }

  updateHeader();

  /* ---------------------------------------------------
     2. Menu mobile
     --------------------------------------------------- */
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.innerHTML = open
        ? '<i class="fa-solid fa-xmark"></i>'
        : '<i class="fa-solid fa-bars"></i>';
    });

    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.innerHTML = '<i class="fa-solid fa-bars"></i>';
      });
    });
  }

  /* ---------------------------------------------------
     3. Indicador da navegação
     --------------------------------------------------- */
  const sections = document.querySelectorAll('section[id]');
  const navItems = document.querySelectorAll('.nav-item');
  const navIndicator = document.getElementById('navIndicator');

  function updateIndicator(activeLink) {
    if (!activeLink || !navIndicator) return;
    if (getComputedStyle(navIndicator).display === 'none') return;
    navIndicator.style.width = `${activeLink.offsetWidth}px`;
    navIndicator.style.left = `${activeLink.offsetLeft}px`;
  }

  let lastActiveId = null;

  function updateActiveSection() {
    let currentId = '';
    // Posição real na tela: offsetTop/offsetHeight ignoram o zoom de telas grandes
    const marker = window.innerHeight * 0.35;

    sections.forEach(section => {
      const r = section.getBoundingClientRect();
      if (marker >= r.top && marker < r.bottom) {
        currentId = section.id;
      }
    });

    if (!currentId && window.scrollY < window.innerHeight * 0.5) currentId = 'inicio';

    // Só mexe no menu quando a seção muda: medir o link a cada quadro
    // de rolagem forçava o navegador a recalcular o layout à toa
    if (currentId === lastActiveId) return;
    lastActiveId = currentId;

    navItems.forEach(item => {
      const isActive = item.getAttribute('href') === `#${currentId}`;
      item.classList.toggle('active', isActive);
      if (isActive) updateIndicator(item);
    });
  }

  /* ---------------------------------------------------
     4. Rolagem suave com compensação do cabeçalho
     --------------------------------------------------- */
  // [data-entrar] é o botão da entrada no palácio: ele faz a própria
  // rolagem, mais lenta, em js/cenas.js
  document.querySelectorAll('a[href^="#"]:not([data-entrar])').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;

      const target = document.querySelector(targetId);
      if (!target) return;

      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - (header ? header.offsetHeight : 0);
      window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });

  /* ---------------------------------------------------
     5. Barra de progresso da leitura
     --------------------------------------------------- */
  const progressBar = document.getElementById('scrollProgressBar');

  function updateProgress() {
    if (!progressBar) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? (window.scrollY / max) * 100 : 0;
    progressBar.style.width = `${pct}%`;
  }

  /* ---------------------------------------------------
     6. Parallax do cenário (rolagem + mouse)
     --------------------------------------------------- */
  const parallaxItems = document.querySelectorAll('[data-parallax]');
  let pointerX = 0, pointerY = 0;

  function applyParallax() {
    if (reduceMotion) return;
    const scrolled = window.scrollY;

    parallaxItems.forEach(el => {
      const depth = parseFloat(el.dataset.parallax) || 0;
      const y = scrolled * depth;
      const mx = pointerX * depth * 42;
      const my = pointerY * depth * 26;
      el.style.transform = `translate3d(${mx}px, ${y + my}px, 0)`;
    });
  }

  // Só roda se houver o que mover, e só quando a rolagem ou o mouse
  // mudam: antes era um laço eterno, 60 vezes por segundo, mesmo
  // sem nenhum elemento com data-parallax na página
  if (!reduceMotion && parallaxItems.length) {
    let pendente = false;
    const agendar = () => {
      if (pendente) return;
      pendente = true;
      requestAnimationFrame(() => { pendente = false; applyParallax(); });
    };

    window.addEventListener('mousemove', e => {
      pointerX = (e.clientX / window.innerWidth) - 0.5;
      pointerY = (e.clientY / window.innerHeight) - 0.5;
      agendar();
    }, { passive: true });

    window.addEventListener('scroll', agendar, { passive: true });
    applyParallax();
  }

  /* ---------------------------------------------------
     7. Um único listener de scroll
     --------------------------------------------------- */
  let ticking = false;

  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      updateHeader();
      updateActiveSection();
      updateProgress();
      ticking = false;
    });
  }, { passive: true });

  window.addEventListener('resize', () => {
    const active = document.querySelector('.nav-item.active');
    if (active) updateIndicator(active);
  });

  /* ---------------------------------------------------
     7b. Animações em CSS param quando a parte sai da tela
     Ninguém vê uma animação fora da tela, mas o navegador
     continua trabalhando nela. Cada seção ganha a classe
     `fora-da-tela` enquanto está longe da vista, e o CSS
     pausa as animações dentro dela. Volta um pouco antes
     de aparecer (margem de 300px), então não se nota.
     --------------------------------------------------- */
  if ('IntersectionObserver' in window) {
    const pausaveis = listOf('main > section, main > .cta-band');
    const obsTela = new IntersectionObserver((entradas) => {
      entradas.forEach((en) => en.target.classList.toggle('fora-da-tela', !en.isIntersecting));
    }, { rootMargin: '300px 0px' });
    pausaveis.forEach((el) => obsTela.observe(el));
  }

  /* Pausa e retoma animações do GSAP que repetem para sempre,
     conforme o elemento entra e sai da tela (e o botão de pausa) */
  function pausarForaDaTela(alvo, tweens) {
    window.EV.movimento.registrar(alvo, tweens);
  }

  /* O botão "Pausar animações" */
  const btnMovimento = document.getElementById('btnMovimento');

  function pintarBotaoMovimento() {
    if (!btnMovimento) return;
    const p = window.EV.movimento.pausado();
    btnMovimento.setAttribute('aria-pressed', String(p));
    btnMovimento.querySelector('span').textContent = p ? 'Retomar animações' : 'Pausar animações';
    btnMovimento.querySelector('i').className = 'fa-solid ' + (p ? 'fa-play' : 'fa-pause');
  }

  if (btnMovimento) {
    pintarBotaoMovimento();
    btnMovimento.addEventListener('click', () => {
      window.EV.movimento.definir(!window.EV.movimento.pausado());
      pintarBotaoMovimento();
    });
  }

  /* ---------------------------------------------------
     8. Revelação ao rolar
     --------------------------------------------------- */
  const revealEls = listOf('.reveal');

  if (animate && hasST) {
    // Agrupa por seção para os elementos entrarem em cascata
    ScrollTrigger.batch(revealEls, {
      start: 'top 88%',
      once: true,
      onEnter: (batch) => {
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          duration: 0.9,
          ease: 'power3.out',
          stagger: 0.08,
          overwrite: true
        });
      }
    });

    // Estado inicial explícito (o CSS já deixa opacity 0)
    gsap.set(revealEls, { opacity: 0, y: 38 });

    // O que já está visível na primeira tela entra de imediato
    const heroReveals = listOf('#inicio .reveal');
    if (heroReveals.length) {
      gsap.to(heroReveals, {
        opacity: 1, y: 0, duration: 1, ease: 'power3.out',
        stagger: 0.1, delay: 0.15, overwrite: true
      });
    }

  } else {
    // Sem GSAP: mostra tudo
    revealEls.forEach(el => el.classList.add('in'));
  }

  /* ---------------------------------------------------
     9. Contadores numéricos
     Roda com GSAP quando disponível; senão, com rAF.
     --------------------------------------------------- */
  const counters = listOf('[data-count]');

  function formatCount(el, value) {
    const suffix = el.dataset.suffix || '';
    el.textContent = Math.round(value) + suffix;
  }

  function runCounterFallback(el) {
    const target = parseFloat(el.dataset.count) || 0;
    const duration = 1600;
    const start = performance.now();

    function tick(now) {
      const p = Math.min((now - start) / duration, 1);
      formatCount(el, target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  if (animate && hasST) {
    counters.forEach(el => {
      const target = parseFloat(el.dataset.count) || 0;
      const proxy = { v: 0 };

      formatCount(el, 0);

      gsap.to(proxy, {
        v: target,
        duration: 1.8,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 92%',
          once: true
        },
        onUpdate: () => formatCount(el, proxy.v)
      });
    });

  } else if ('IntersectionObserver' in window && !reduceMotion) {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          runCounterFallback(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });

    counters.forEach(el => obs.observe(el));

  } else {
    counters.forEach(el => formatCount(el, parseFloat(el.dataset.count) || 0));
  }

  /* ---------------------------------------------------
     11. Spotlight: brilho seguindo o cursor
     --------------------------------------------------- */
  const spotCards = listOf('.about-text-block, .stat-cell, .viewer-shell');

  spotCards.forEach(card => {
    card.classList.add('spotlight');

    // No máximo uma atualização por quadro, por mais que o mouse dispare
    let ultimo = null;
    card.addEventListener('mousemove', (e) => {
      const primeiro = !ultimo;
      ultimo = e;
      if (!primeiro) return;
      requestAnimationFrame(() => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${ultimo.clientX - r.left}px`);
        card.style.setProperty('--my', `${ultimo.clientY - r.top}px`);
        ultimo = null;
      });
    });
  });

  /* ---------------------------------------------------
     12. Botões magnéticos
     --------------------------------------------------- */
  if (animate && window.matchMedia('(pointer: fine)').matches) {
    listOf('.btn-primary, .btn-ghost, .btn-login').forEach(btn => {

      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);

        // overwrite: a animação nova substitui a anterior. Sem isso,
        // cada movimento do mouse empilhava mais uma rodando junto.
        gsap.to(btn, {
          x: dx * 0.22,
          y: dy * 0.32,
          duration: 0.5,
          ease: 'power3.out',
          overwrite: true
        });
      });

      btn.addEventListener('mouseleave', () => {
        gsap.to(btn, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.4)', overwrite: true });
      });
    });
  }

  /* ---------------------------------------------------
     13. Poeira de luz no fundo
     --------------------------------------------------- */
  const dustLayer = document.getElementById('sceneDust');

  if (dustLayer && !reduceMotion) {
    const total = window.innerWidth < 768 ? 18 : 42;

    for (let i = 0; i < total; i++) {
      const p = document.createElement('span');
      const size = Math.random() * 2.6 + 0.8;

      p.className = 'dust';
      p.style.width = `${size}px`;
      p.style.height = `${size}px`;
      p.style.left = `${Math.random() * 100}%`;
      p.style.top = `${Math.random() * 100 + 20}%`;
      p.style.animationDuration = `${Math.random() * 14 + 12}s`;
      p.style.animationDelay = `${-Math.random() * 20}s`;

      dustLayer.appendChild(p);
    }
  }

  /* ---------------------------------------------------
     14. Painel de instrumentos da seção VR
     --------------------------------------------------- */
  const vrStage = document.getElementById('vrStage');

  if (vrStage) {
    // Desenha o anel graduado: traços longos a cada 45°
    const ticks = document.getElementById('vrTicks');

    if (ticks) {
      const NS = 'http://www.w3.org/2000/svg';
      const total = 72;

      for (let i = 0; i < total; i++) {
        const grande = i % 9 === 0;
        const ang = (i / total) * Math.PI * 2 - Math.PI / 2;
        const r1 = grande ? 160 : 168;
        const r2 = 176;

        const line = document.createElementNS(NS, 'line');
        line.setAttribute('x1', (200 + Math.cos(ang) * r1).toFixed(1));
        line.setAttribute('y1', (200 + Math.sin(ang) * r1).toFixed(1));
        line.setAttribute('x2', (200 + Math.cos(ang) * r2).toFixed(1));
        line.setAttribute('y2', (200 + Math.sin(ang) * r2).toFixed(1));
        line.setAttribute('stroke', grande ? 'rgba(229,212,178,0.75)' : 'rgba(210,218,230,0.22)');
        line.setAttribute('stroke-width', grande ? '2' : '1');
        line.setAttribute('stroke-linecap', 'round');
        ticks.appendChild(line);
      }
    }

    if (animate) {
      // Cada camada gira num ritmo diferente: dá sensação de profundidade.
      // Guardadas numa lista para pararem quando o painel sai da tela.
      const eternas = [
        gsap.to('#vrTicks',      { rotation: 360, duration: 90, ease: 'none', repeat: -1 }),
        gsap.to('#vrDashed',     { rotation: -360, duration: 60, ease: 'none', repeat: -1 }),
        gsap.to('#vrArcs',       { rotation: 360, duration: 26, ease: 'none', repeat: -1 }),
        gsap.to('#vrSweepGroup', { rotation: 360, duration: 7,  ease: 'none', repeat: -1 }),
        gsap.to('#vrOrbit1',     { rotation: 360, duration: 14, ease: 'none', repeat: -1 }),
        gsap.to('#vrOrbit2',     { rotation: -360, duration: 19, ease: 'none', repeat: -1 })
      ];

      // Varredura subindo e descendo sobre o visor
      const scan = document.getElementById('vrScanline');

      if (scan) {
        eternas.push(gsap.timeline({ repeat: -1, repeatDelay: 2.4 })
          .fromTo(scan,
            { top: '26%', opacity: 0 },
            { opacity: 1, duration: 0.3 })
          .to(scan, { top: '68%', duration: 1.5, ease: 'power1.inOut' }, '<')
          .to(scan, { opacity: 0, duration: 0.35 }, '-=0.35'));
      }

      // Etiquetas entram uma a uma quando a seção aparece
      if (hasST) {
        gsap.from('.vr-tag', {
          opacity: 0,
          scale: 0.85,
          duration: 0.6,
          ease: 'back.out(1.7)',
          stagger: 0.14,
          scrollTrigger: { trigger: vrStage, start: 'top 75%', once: true }
        });
      }

      const headset = document.getElementById('vrHeadset');

      // A flutuação passa do CSS para o GSAP: as duas usariam `transform`
      // e a animação CSS seria sobrescrita pela inclinação.
      if (headset) {
        headset.style.animation = 'none';
        eternas.push(gsap.to(headset, {
          y: -18,
          duration: 3.4,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1
        }));
      }

      pausarForaDaTela(vrStage, eternas);

      // O óculos inclina seguindo o cursor
      if (headset && window.matchMedia('(pointer: fine)').matches) {

        vrStage.addEventListener('mousemove', (e) => {
          const r = vrStage.getBoundingClientRect();
          const nx = (e.clientX - r.left) / r.width - 0.5;
          const ny = (e.clientY - r.top) / r.height - 0.5;

          // overwrite 'auto': substitui só a inclinação anterior, sem
          // mexer na flutuação (y), que segue rodando
          gsap.to(headset, {
            rotationY: nx * 22,
            rotationX: -ny * 16,
            duration: 0.7,
            ease: 'power3.out',
            transformPerspective: 900,
            overwrite: 'auto'
          });
        });

        vrStage.addEventListener('mouseleave', () => {
          gsap.to(headset, {
            rotationY: 0, rotationX: 0,
            duration: 1.1, ease: 'elastic.out(1, 0.5)'
          });
        });
      }
    }
  }

  /* ---------------------------------------------------
     15. Recalcular posições após fontes e imagens
     A fonte Kurale muda bastante a altura do texto;
     sem isso o ScrollTrigger fica com medidas antigas.
     --------------------------------------------------- */
  if (hasST) {
    window.addEventListener('load', () => ScrollTrigger.refresh());

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
    }
  }

  // A fonte muda a largura dos links do menu: reposiciona o sublinhado
  // (antes isso acontecia de carona a cada quadro de rolagem)
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => updateIndicator(document.querySelector('.nav-item.active')));
  }

  // Estado inicial
  updateActiveSection();
  updateProgress();
});
