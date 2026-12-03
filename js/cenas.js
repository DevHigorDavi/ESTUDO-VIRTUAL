/* =========================================================
   ESTUDO VIRTUAL — cenas da página inicial

   1. A entrada no palácio (o vídeo, a porta, a luz)
   2. A descida pelas nuvens (camadas de fundo)
   3. O Sobre (o caminho e as paradas)
   4. Os módulos (o giro)

   Tudo com GSAP + ScrollTrigger. Sem GSAP (sem internet) ou
   com "reduzir movimento" ligado, o conteúdo aparece parado,
   inteiro e legível.
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {

  const reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const temGSAP = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  const anima = temGSAP && !reduz;

  if (temGSAP) gsap.registerPlugin(ScrollTrigger);

  const $ = (s, raiz) => (raiz || document).querySelector(s);
  const $$ = (s, raiz) => Array.from((raiz || document).querySelectorAll(s));

  /* =======================================================
     1. A ENTRADA NO PALÁCIO
     O vídeo não toca sozinho. A rolagem decide em que segundo
     ele está: descer anda para a frente, subir volta. A porta
     que abre é a do próprio vídeo; quando ela escancara, a luz
     toma a tela e o site começa.
     ======================================================= */
  const intro   = $('#inicio');
  const palco   = $('#introPalco');
  const video   = $('#introVideo');
  const btn     = $('#btnEntrarPalacio');

  /* Momentos do vídeo (em segundos), medidos quadro a quadro:
     ~6,5 s a câmera para diante da porta fechada
     ~7,0 s abre a fresta de luz
     ~9,0 s a porta está escancarada e o interior é só luz */
  const FIM_VIDEO = 9.4;

  if (intro && palco && video) {

    let entrada = null;

    if (!anima) {
      // Sem animação: o vídeo toca uma vez e para na porta aberta
      document.documentElement.classList.add('intro-estatica');
      video.loop = false;
      video.preload = 'auto';
      if (!reduz) video.play().catch(() => {});
    } else {
      entrada = montarEntrada();
    }

    /* O botão toca o vídeo inteiro, sem pular quadro, e a página
       desce junto com ele. Nada de rolar depressa e pular quadros. */
    if (btn) {
      btn.addEventListener('click', (e) => {
        e.preventDefault();

        if (!entrada) {
          const sobre = $('#sobre');
          if (sobre) sobre.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth' });
          return;
        }

        entrada.assistir();
      });
    }
  }

  function montarEntrada() {
    const clarao   = $('#introClarao');
    const texto    = $('#introTexto');
    const chegada  = $('#introChegada');
    const dica     = $('#introDica');
    const vinheta  = $('#introVinheta');

    const quadro   = $('#introQuadro');

    video.pause();

    /* O caminho principal: guardar os quadros do vídeo e pintar o
       quadro certo num canvas, ampliado com realce (js/quadros.js) */
    const rolo = (window.RoloDeQuadros && quadro)
      // 8% de cada lado: tira a coluna canelada da borda e deixa uma
      // coluna só de cada lado (o mesmo corte está no CSS do <video>)
      // Nas versões 1080p e 4K a imagem já vem nítida da ampliação por
      // IA: o realce de contorno fica bem mais leve para não endurecer
      ? RoloDeQuadros.criar(video, quadro, {
          fim: FIM_VIDEO,
          corteLateral: 0.08,
          realce: /^(4k|1080)$/.test(video.dataset.qualidade || '') ? 0.1 : 0.3
        })
      : null;

    const comecar = () => { if (rolo) rolo.iniciar(); };
    // O <video> vem com preload="none": quem baixa o arquivo é o
    // fetch logo abaixo. Antes os dois baixavam o mesmo vídeo, em
    // dobro. Se o fetch não der certo, o próprio <video> carrega.
    const quandoCarregar = () => {
      if (video.readyState >= 2) { comecar(); return; }
      video.addEventListener('loadeddata', comecar, { once: true });
      video.preload = 'auto';
      video.load();
    };

    /* Baixa o vídeo inteiro e toca da memória. Muitos servidores
       simples não entregam o arquivo em pedaços, e sem isso o
       navegador não consegue pular para um segundo qualquer: o vídeo
       fica preso no primeiro quadro. Da memória, pula sempre.
       Aberto direto do arquivo (file://) o download não funciona,
       e aí segue com o endereço normal. */
    let assistindo = false;   // o botão está tocando o vídeo
    let srcPendente = null;   // download que terminou enquanto o vídeo tocava

    const usarDownload = (url) => {
      video.src = url;
      video.load();
      video.addEventListener('loadeddata', comecar, { once: true });
    };

    if (window.fetch && location.protocol !== 'file:') {
      fetch(video.currentSrc || video.src)
        .then((r) => (r.ok ? r.blob() : Promise.reject()))
        .then((b) => {
          const url = URL.createObjectURL(b);
          // Trocar o endereço no meio da reprodução cortaria o vídeo
          if (assistindo) srcPendente = url;
          else usarDownload(url);
        })
        .catch(quandoCarregar);
    } else {
      quandoCarregar();
    }

    /* Se o navegador barrou o play (economia de bateria, celular), tenta
       de novo a cada gesto que vale como "ação da pessoa". Só toque que
       termina (touchend), clique e tecla liberam o play: o começo de uma
       rolagem (touchstart / pointerdown) NÃO libera, e por isso o antigo
       "só no primeiro toque" nunca funcionava no celular. */
    let destravado = false;
    const destravar = (e) => {
      if (e && btn && btn.contains(e.target)) return;   // o botão cuida de si
      if (rolo) {
        // Ainda sem quadros na tela: recomeça a captura, agora com gesto
        if (!rolo.ativo && !rolo.desistiu) rolo.iniciar();
        return;
      }
      if (destravado) return;
      destravado = true;
      video.play().then(() => video.pause()).catch(() => { destravado = false; });
    };
    ['touchend', 'pointerup', 'click', 'keydown'].forEach((ev) =>
      window.addEventListener(ev, destravar, { passive: true }));

    /* O tempo pedido pela rolagem. Com os quadros guardados, só pinta
       o quadro certo. Sem eles, cai no jeito antigo: pular o vídeo
       para aquele segundo, um salto de cada vez. */
    const tempo = { t: 0 };

    gsap.ticker.add(() => {
      if (assistindo) return;
      if (rolo && rolo.ativo) { rolo.pintar(tempo.t); return; }
      if (video.readyState < 2 || video.seeking) return;
      if (Math.abs(video.currentTime - tempo.t) > 0.02) video.currentTime = tempo.t;
    });

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: intro,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.6
      }
    });

    // A escala da linha do tempo vai de 0 a 10

    // O título sai de cena logo no começo
    tl.to(texto, { autoAlpha: 0, y: -60, duration: 1, ease: 'power2.in' }, 0)
      .to(dica,  { autoAlpha: 0, duration: 0.5 }, 0)
      .to(vinheta, { opacity: 0.25, duration: 1.6 }, 0.4);

    // O vídeo anda junto com a rolagem, da nuvem até a porta aberta
    tl.to(tempo, { t: FIM_VIDEO, duration: 8.2 }, 0);

    // A luz que vaza da porta cresce até cobrir a tela
    tl.to(clarao, { opacity: 1, duration: 1.1, ease: 'power2.in' }, 7.3)
      // Só troca o cenário quando o clarão já cobre tudo (7.3 + 1.1)
      .set([video, quadro, vinheta], { autoAlpha: 0 }, 8.45)
      .to(clarao, { opacity: 0, duration: 1.2, ease: 'power2.out' }, 8.5);

    // Do outro lado da porta
    tl.fromTo(chegada,
      { autoAlpha: 0, y: 40 },
      { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out' }, 8.9)
      .to({}, { duration: 0.6 });

    /* -------------------------------------------------------
       O botão "Entrar no palácio"
       O vídeo toca de verdade, a 1,25x, do ponto em que está até a
       porta aberta. A cada quadro a página desce até a posição que
       corresponde àquele segundo, então título, luz e textos
       acompanham como se a pessoa estivesse rolando. Quando o vídeo
       chega ao fim, a página segue sozinha pela luz até "Você entrou".
       Qualquer gesto (roda, toque, tecla) devolve o controle.
       ------------------------------------------------------- */
    // Em que ponto da linha do tempo (0 a 1) o vídeo termina
    const FRACAO_VIDEO = 8.2 / 10;
    // Um pouco mais rápido que o original: a entrada fica mais viva
    const VELOCIDADE = 1.25;

    function posicaoDoSegundo(s) {
      const alcance = intro.offsetHeight - window.innerHeight;
      return intro.offsetTop + (Math.min(s, FIM_VIDEO) / FIM_VIDEO) * FRACAO_VIDEO * alcance;
    }

    function assistir() {
      if (assistindo) return;

      const html = document.documentElement;
      const fimIntro = intro.offsetTop + intro.offsetHeight - window.innerHeight;

      // Já passou da porta: só termina o caminho
      if (tempo.t >= FIM_VIDEO - 0.2) { rolarAte(fimIntro, 1600); return; }

      assistindo = true;
      palco.classList.add('assistindo');
      if (rolo) rolo.suspender();

      const de = tempo.t < 0.15 ? 0 : tempo.t;
      video.muted = true;
      video.playbackRate = VELOCIDADE;
      if (Math.abs(video.currentTime - de) > 0.05) video.currentTime = de;

      let acabou = false;

      function soltar() {
        window.removeEventListener('wheel', interromper);
        window.removeEventListener('touchstart', interromper);
        window.removeEventListener('keydown', interromper);
        gsap.ticker.remove(acompanhar);
      }

      function devolver() {
        assistindo = false;
        palco.classList.remove('assistindo');
        html.style.scrollBehavior = '';
        if (srcPendente) { const u = srcPendente; srcPendente = null; usarDownload(u); }
        else if (rolo) rolo.retomar();
      }

      function interromper() {
        if (acabou) return;
        acabou = true;
        soltar();
        video.pause();
        devolver();
      }

      function acompanhar() {
        if (acabou) return;
        const s = video.currentTime;
        window.scrollTo(0, posicaoDoSegundo(s));
        ScrollTrigger.update();

        if (s >= FIM_VIDEO || video.ended) {
          acabou = true;
          soltar();
          video.pause();
          // A luz, o clarão e a chegada: o resto da seção. Começa na
          // velocidade em que o vídeo vinha e freia no fim (sem tranco)
          const restante = fimIntro - window.scrollY;
          const porSegundo = (FRACAO_VIDEO * (intro.offsetHeight - window.innerHeight)) / FIM_VIDEO * VELOCIDADE;
          const duracao = Math.max(1200, (2 * restante / porSegundo) * 1000);
          rolarAte(fimIntro, duracao, devolver, (t) => 1 - (1 - t) * (1 - t));
        }
      }

      html.style.scrollBehavior = 'auto';
      window.addEventListener('wheel', interromper, { passive: true });
      window.addEventListener('touchstart', interromper, { passive: true });
      window.addEventListener('keydown', interromper);

      video.play().then(() => {
        gsap.ticker.add(acompanhar);
      }).catch(() => {
        // Não deu para tocar (bateria, bloqueio): rola devagar, como antes
        acabou = true;
        soltar();
        devolver();
        rolarAte(fimIntro, 9000);
      });
    }

    return { assistir };
  }

  /* Rolagem suave com duração controlada. Qualquer gesto da
     pessoa (roda, toque, tecla) interrompe na hora. */
  function rolarAte(destino, duracao, aoTerminar, curva) {
    const html = document.documentElement;
    const inicio = window.scrollY;
    const distancia = destino - inicio;
    const t0 = performance.now();
    let cancelado = false;

    const suave = curva || ((t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2));
    const cancelar = () => { cancelado = true; };

    // Anda no mesmo relógio do GSAP que move o resto da página
    const relogio = typeof gsap !== 'undefined' ? gsap.ticker : null;

    function soltar() {
      if (relogio) relogio.remove(passo);
      html.style.scrollBehavior = '';
      window.removeEventListener('wheel', cancelar);
      window.removeEventListener('touchstart', cancelar);
      window.removeEventListener('keydown', cancelar);
      if (aoTerminar) aoTerminar();
    }

    // O `scroll-behavior: smooth` do CSS animaria cada passo de novo
    html.style.scrollBehavior = 'auto';
    window.addEventListener('wheel', cancelar, { passive: true });
    window.addEventListener('touchstart', cancelar, { passive: true });
    window.addEventListener('keydown', cancelar);

    function passo() {
      if (cancelado) { soltar(); return; }
      const t = Math.min((performance.now() - t0) / duracao, 1);
      window.scrollTo(0, inicio + distancia * suave(t));
      if (window.ScrollTrigger) ScrollTrigger.update();
      if (t >= 1) soltar();
      else if (!relogio) requestAnimationFrame(passo);
    }

    if (relogio) relogio.add(passo);
    else requestAnimationFrame(passo);
  }

  /* =======================================================
     2. A DESCIDA PELAS NUVENS
     Cada camada sobe numa velocidade: a de trás devagar, a da
     frente depressa. É a diferença que dá a profundidade.
     ======================================================= */
  if (anima) {
    const descida = (seletor, quanto) => gsap.to(seletor, {
      yPercent: quanto,
      ease: 'none',
      scrollTrigger: {
        trigger: document.documentElement,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.8
      }
    });

    descida('.scene-clouds-photo', -9);
    descida('.camada-longe', -11);
    descida('.camada-meio', -20);
    descida('.camada-perto', -32);
  }

  /* =======================================================
     3. SOBRE: o caminho e as paradas
     O traço é montado aqui, a partir do ponto de cada parada:
     sai do título, passa por cada ponto e, entre um e outro,
     dá uma volta larga por trás das fotos. Assim ele acompanha
     qualquer largura de tela. A rolagem desenha o traço e leva
     o losango na ponta.
     ======================================================= */
  const rota = $('.rota');

  if (rota) {
    const svg      = $('.rota-traco', rota);
    const trilha   = $('.rota-trilha', rota);
    const caminho  = $('.rota-caminho', rota);
    const guia     = $('.rota-guia', rota);
    const paradas  = $$('.parada', rota);
    let comprimento = 0;
    let andado = anima ? 0 : 1;

    // Curva suave que passa por todos os pontos (Catmull-Rom em Bézier)
    function curva(p) {
      let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
        const c1 = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6];
        const c2 = [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6];
        d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`;
      }
      return d;
    }

    function posicionar() {
      if (!comprimento) return;
      caminho.style.strokeDasharray = comprimento;
      caminho.style.strokeDashoffset = comprimento * (1 - andado);
      if (!anima) { guia.style.opacity = 0; return; }
      const pt = caminho.getPointAtLength(comprimento * andado);
      guia.style.transform = `translate(${pt.x}px, ${pt.y}px)`;
      guia.style.opacity = andado > 0.002 && andado < 0.998 ? 1 : 0;
    }

    function tracar() {
      const W = rota.offsetWidth, H = rota.offsetHeight;
      if (!W || !H) return;
      const caixa = rota.getBoundingClientRect();
      const k = caixa.width / W || 1;   // a página pode estar com zoom (js/escala.js)
      const estreito = window.matchMedia('(max-width: 900px)').matches;

      const marcos = paradas.map((p) => {
        const r = $('.parada-marco', p).getBoundingClientRect();
        return [(r.left + r.width / 2 - caixa.left) / k, (r.top + r.height / 2 - caixa.top) / k];
      });

      let pts;
      if (estreito) {
        // Celular: desce rente à margem, com uma onda leve entre os pontos
        pts = [[marcos[0][0], -30]];
        marcos.forEach((m, i) => {
          if (i > 0) pts.push([m[0] + 16, (marcos[i - 1][1] + m[1]) / 2]);
          pts.push(m);
        });
        pts.push([marcos[0][0], H + 20]);
      } else {
        // Entre um ponto e outro, o caminho mergulha por trás do alto
        // da foto seguinte e sai dela já no vão entre foto e texto:
        // não cruza parágrafo nem legenda
        const fotos = paradas.map((p) => {
          const r = $('.pf-quadro', p).getBoundingClientRect();
          return { x: (r.left + r.width / 2 - caixa.left) / k, topo: (r.top - caixa.top) / k };
        });
        const fimTexto = paradas.map((p) => ($('.parada-texto', p).getBoundingClientRect().bottom - caixa.top) / k);
        pts = [[W / 2, -36]];
        marcos.forEach((m, i) => {
          if (i > 0) {
            // desce pelo vão até passar do texto anterior...
            pts.push([marcos[i - 1][0], fimTexto[i - 1] + 6]);
            // ...e entra por trás do alto da foto seguinte
            pts.push([fotos[i].x, fotos[i].topo + 50]);
          }
          pts.push(m);
        });
        pts.push([marcos[marcos.length - 1][0], H + 30]);
      }

      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const d = curva(pts);
      trilha.setAttribute('d', d);
      caminho.setAttribute('d', d);
      comprimento = caminho.getTotalLength();
      posicionar();
    }

    tracar();
    window.addEventListener('load', tracar);
    // As fotos chegam aos poucos (carregamento preguiçoso) e mudam a altura
    paradas.forEach((p) => $$('img', p).forEach((img) => img.addEventListener('load', tracar, { once: true })));

    if (anima) {
      ScrollTrigger.addEventListener('refresh', tracar);

      // O caminho avança com a rolagem
      ScrollTrigger.create({
        trigger: rota,
        start: 'top 70%',
        end: 'bottom 60%',
        scrub: 0.5,
        onUpdate: (st) => { andado = st.progress; posicionar(); }
      });

      paradas.forEach((p) => {
        const quadro = $('.pf-quadro', p);
        const legenda = $('figcaption', p);
        const texto = $('.parada-texto', p);
        const daEsquerda = p.classList.contains('foto-esq');

        // A foto chega como papel que alguém acabou de colar; só
        // transform e opacidade, que o navegador anima sem repintar
        gsap.timeline({ scrollTrigger: { trigger: p, start: 'top 85%', once: true } })
          .from(quadro, { autoAlpha: 0, y: 30, rotate: daEsquerda ? -4 : 4, duration: 1, ease: 'power3.out' })
          .from([legenda, ...texto.children], { autoAlpha: 0, y: 16, duration: 0.8, stagger: 0.06, ease: 'power3.out' }, 0.2);

        ScrollTrigger.create({
          trigger: p,
          start: 'top 62%',
          onEnter: () => p.classList.add('aceso'),
          onLeaveBack: () => p.classList.remove('aceso')
        });
      });
    } else {
      // Parado: o caminho inteiro e todos os pontos acesos
      paradas.forEach((p) => p.classList.add('aceso'));
      window.addEventListener('resize', tracar);
    }
  }

  /* =======================================================
     4. MÓDULOS: o giro
     ======================================================= */
  const giro = $('#giro');

  if (giro) {
    // O anel graduado em volta do diagrama
    const ticks = $('#giroTicks');
    if (ticks) {
      const NS = 'http://www.w3.org/2000/svg';
      for (let i = 0; i < 72; i++) {
        const forte = i % 18 === 0;
        const a = (i / 72) * Math.PI * 2 - Math.PI / 2;
        const r1 = forte ? 186 : 189;
        const linha = document.createElementNS(NS, 'line');
        linha.setAttribute('x1', (200 + Math.cos(a) * r1).toFixed(1));
        linha.setAttribute('y1', (200 + Math.sin(a) * r1).toFixed(1));
        linha.setAttribute('x2', (200 + Math.cos(a) * 196).toFixed(1));
        linha.setAttribute('y2', (200 + Math.sin(a) * 196).toFixed(1));
        linha.setAttribute('class', 'ga-tick' + (forte ? ' forte' : ''));
        ticks.appendChild(linha);
      }
    }

    const cone = $('#giroCone');
    const itens = $$('.giro-direcoes li', giro);
    const marcas = $$('.ga-marca', giro);
    const botoes = $$('.giro-botoes button', giro);
    const listaDirecoes = $('#giroDirecoes');

    // Celular e tablet: uma direção por vez, escolhida pela pessoa
    const telaEstreita = window.matchMedia('(max-width: 900px)');
    const ajustarLeitura = () => {
      // Só anuncia a troca de texto quando ela é feita pela pessoa
      if (telaEstreita.matches) listaDirecoes.setAttribute('aria-live', 'polite');
      else listaDirecoes.removeAttribute('aria-live');
    };
    ajustarLeitura();
    if (telaEstreita.addEventListener) telaEstreita.addEventListener('change', ajustarLeitura);

    let atual = 0;
    let angulo = 0;
    let pausado = false;
    let visivel = false;

    function apontar(i, instantaneo) {
      const alvo = Number(itens[i].dataset.dir);
      const agora = ((angulo % 360) + 360) % 360;

      // Menor caminho: nunca dá uma volta inteira à toa
      const delta = ((alvo - agora + 540) % 360) - 180;
      angulo += delta;

      if (temGSAP) {
        gsap.to(cone, {
          rotation: angulo,
          svgOrigin: '200 200',
          duration: instantaneo || reduz ? 0 : 1.1,
          ease: 'power3.inOut'
        });
      } else {
        cone.setAttribute('transform', 'rotate(' + angulo + ' 200 200)');
      }

      itens.forEach((li, k) => li.classList.toggle('ativa', k === i));
      marcas.forEach((m) => m.classList.toggle('ativa', Number(m.dataset.dir) === alvo));
      botoes.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.dir) === alvo)));
      atual = i;
    }

    apontar(0, true);

    // Vira sozinho, no sentido horário, enquanto o diagrama está na tela
    if (!reduz) {
      setInterval(() => {
        // Não gira sozinho se a pessoa pausou as animações
        // No celular e no tablet ele não gira sozinho: quem escolhe é a pessoa
        if (!pausado && visivel && !telaEstreita.matches && !window.EV.movimento.pausado()) apontar((atual + 1) % itens.length);
      }, 2800);
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entradas) => {
        visivel = entradas[0].isIntersecting;
      }, { threshold: 0.35 }).observe(giro);
    } else {
      visivel = true;
    }

    // Passar o mouse (ou tocar) numa direção aponta o olhar para ela
    let retomar = null;
    itens.forEach((li, k) => {
      li.addEventListener('mouseenter', () => { pausado = true; apontar(k); });
      li.addEventListener('mouseleave', () => { pausado = false; });
      li.addEventListener('click', () => {
        pausado = true;
        apontar(k);
        clearTimeout(retomar);
        retomar = setTimeout(() => { pausado = false; }, 6000);
      });
    });

    // Os botões e os losangos do desenho: tocar escolhe a direção
    const escolher = (dir) => {
      const k = itens.findIndex((li) => Number(li.dataset.dir) === dir);
      if (k < 0) return;
      pausado = true;
      apontar(k);
      clearTimeout(retomar);
      if (!telaEstreita.matches) retomar = setTimeout(() => { pausado = false; }, 6000);
    };
    botoes.forEach((b) => b.addEventListener('click', () => escolher(Number(b.dataset.dir))));
    marcas.forEach((m) => {
      m.style.cursor = 'pointer';
      m.addEventListener('click', () => escolher(Number(m.dataset.dir)));
    });

    if (anima) {
      gsap.from('.giro-anel', {
        opacity: 0, scale: 0.84, rotation: -24, duration: 1.4, ease: 'expo.out',
        scrollTrigger: { trigger: giro, start: 'top 80%', once: true }
      });
      // No celular o texto sobe em vez de vir da direita: vindo de lado,
      // ele ficava 50px para fora da tela antes de aparecer, a página
      // ficava mais larga que o celular e a tela inicial encolhia
      gsap.from('.giro-direcoes', {
        opacity: 0,
        x: telaEstreita.matches ? 0 : 50,
        y: telaEstreita.matches ? 24 : 0,
        duration: 1.2, ease: 'power3.out',
        scrollTrigger: { trigger: giro, start: 'top 80%', once: true }
      });
    }
  }

  /* =======================================================
     5. VR: os cartões dos modos e o passo a passo
     Os cartões sobem e os itens acendem pelo CSS; aqui só se
     decide quando.
     ======================================================= */
  const tabela = $('.modos-cards');
  const passosVR = $$('.colunata .nicho');

  $$('.mc-lista', tabela || document.createElement('div')).forEach((ul) => {
    $$('li', ul).forEach((li, i) => li.style.setProperty('--i', i));
  });

  if (anima) {
    if (tabela) {
      ScrollTrigger.create({
        trigger: tabela, start: 'top 78%', once: true,
        onEnter: () => tabela.classList.add('visto')
      });
    }

    // A colunata acende inteira de uma vez; o atraso de cada nicho
    // (e dos traços do desenho) vem do CSS, pelo --i
    if (passosVR.length) {
      ScrollTrigger.create({
        trigger: '.colunata', start: 'top 80%', once: true,
        onEnter: () => passosVR.forEach((li) => li.classList.add('visto'))
      });
    }
  } else {
    if (tabela) tabela.classList.add('visto');
    passosVR.forEach((li) => li.classList.add('visto'));
  }
});
