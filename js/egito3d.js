/* =========================================================
   ESTUDO VIRTUAL — Prévia 3D do cenário "Egito Antigo"
   Cena construída proceduralmente com Three.js (r128).
   Controles próprios: arrastar para girar, roda para aproximar.
   ========================================================= */

/* Carregamento sob demanda: o Three.js tem ~600 KB. Ele só é baixado
   quando a prévia está chegando perto da tela, para não pesar a
   abertura do site (principalmente em internet lenta). */
(function () {
  const alvo = document.getElementById('egito3d');
  if (!alvo) return;
  const URL_THREE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  let pedido = false;

  function carregar() {
    if (pedido) return;
    pedido = true;
    if (typeof THREE !== 'undefined') { iniciarEgito3D(); return; }
    const s = document.createElement('script');
    s.src = URL_THREE;
    s.async = true;
    s.onload = iniciarEgito3D;
    s.onerror = iniciarEgito3D;   // sem a biblioteca, mostra o aviso
    document.head.appendChild(s);
  }

  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((e) => {
      if (e[0].isIntersecting) { obs.disconnect(); carregar(); }
    }, { rootMargin: '900px 0px' });
    obs.observe(alvo);
  } else {
    window.addEventListener('load', carregar);
  }
})();

function iniciarEgito3D() {
  'use strict';

  const canvas    = document.getElementById('egito3d');
  const fallback  = document.getElementById('viewer3dFallback');
  const hint      = document.getElementById('viewerHint');
  const btnRotate = document.getElementById('btnAutoRotate');
  const btnReset  = document.getElementById('btnResetView');

  if (!canvas) return;

  /* Se o Three.js não carregou (sem internet, CDN bloqueado), mostra o aviso */
  if (typeof THREE === 'undefined') {
    canvas.style.display = 'none';
    if (hint) hint.style.display = 'none';
    if (fallback) fallback.classList.add('show');
    return;
  }

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* =======================================================
     PALETA DO CENÁRIO
     Areia quente + céu de fim de tarde, em harmonia com os
     tons prateados/champanhe da identidade do site.
     ======================================================= */
  const COR = {
    areia:      0xa8875c,
    areiaEscura:0x8a6d47,
    pedra:      0xc2a67b,
    pedraEscura:0x9a7f5b,
    granito:    0x6f5c42,
    calcario:   0xdcc39a,
    tronco:     0x4a3925,
    folha:      0x53613a,
    agua:       0x2f5f70,
    sol:        0xffd89a
  };

  /* =======================================================
     RENDERIZADOR, CENA E CÂMERA
     ======================================================= */
  let renderer;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    canvas.style.display = 'none';
    if (hint) hint.style.display = 'none';
    if (fallback) fallback.classList.add('show');
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x6d5a4a, 85, 260);

  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 1000);

  /* =======================================================
     CÉU — esfera invertida com textura de gradiente
     ======================================================= */
  function criarCeu() {
    const c = document.createElement('canvas');
    c.width = 2;
    c.height = 256;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.00, '#0d1220');  // zênite: índigo profundo do site
    grad.addColorStop(0.28, '#252c45');
    grad.addColorStop(0.50, '#4f4a5c');
    grad.addColorStop(0.68, '#8a6f62');
    grad.addColorStop(0.84, '#c99268');
    grad.addColorStop(1.00, '#e8b878');  // horizonte em brasa
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 2, 256);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;

    const ceu = new THREE.Mesh(
      new THREE.SphereGeometry(420, 32, 20),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })
    );
    scene.add(ceu);
  }

  criarCeu();

  /* =======================================================
     LUZES
     ======================================================= */
  const luzAmbiente = new THREE.HemisphereLight(0x9fb0d4, 0x4a3a2a, 0.42);
  scene.add(luzAmbiente);

  // Sol baixo no horizonte: sombras longas e luz rasante
  const sol = new THREE.DirectionalLight(0xffc478, 2.6);
  sol.position.set(-86, 26, 54);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.camera.near = 1;
  sol.shadow.camera.far = 260;
  sol.shadow.camera.left = -110;
  sol.shadow.camera.right = 110;
  sol.shadow.camera.top = 110;
  sol.shadow.camera.bottom = -110;
  sol.shadow.bias = -0.0009;
  scene.add(sol);

  // Contraluz fria, ecoando o lilás/azul da logo — desenha a silhueta dos monumentos
  const preenche = new THREE.DirectionalLight(0xa8b6dd, 0.7);
  preenche.position.set(62, 30, -58);
  scene.add(preenche);

  /* Disco solar visível no horizonte */
  const discoSol = new THREE.Mesh(
    new THREE.CircleGeometry(13, 48),
    new THREE.MeshBasicMaterial({ color: COR.sol, transparent: true, opacity: 0.95, fog: false })
  );
  discoSol.position.set(-168, 16, 104);
  discoSol.lookAt(0, 14, 0);
  scene.add(discoSol);

  const halo = new THREE.Mesh(
    new THREE.CircleGeometry(42, 48),
    new THREE.MeshBasicMaterial({ color: 0xffb570, transparent: true, opacity: 0.20, fog: false })
  );
  halo.position.copy(discoSol.position);
  halo.lookAt(0, 14, 0);
  scene.add(halo);

  /* =======================================================
     CHÃO — deserto com dunas suaves
     ======================================================= */
  function criarDeserto() {
    const geo = new THREE.PlaneGeometry(520, 520, 90, 90);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const dist = Math.sqrt(x * x + y * y);

      // Dunas em ondas cruzadas; o centro fica plano para os monumentos
      let h = Math.sin(x * 0.045) * Math.cos(y * 0.038) * 2.6
            + Math.sin(x * 0.014 + y * 0.02) * 4.2;

      // O centro fica plano até onde ficam os monumentos
      const achatar = THREE.MathUtils.smoothstep(dist, 72, 130);
      pos.setZ(i, h * achatar);
    }

    geo.computeVertexNormals();

    const chao = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: COR.areia, roughness: 1, metalness: 0, flatShading: true })
    );

    chao.rotation.x = -Math.PI / 2;
    chao.receiveShadow = true;
    scene.add(chao);
  }

  criarDeserto();

  /* =======================================================
     PEÇAS DO CENÁRIO
     ======================================================= */
  const mundo = new THREE.Group();
  scene.add(mundo);

  function material(cor, rugosidade) {
    return new THREE.MeshStandardMaterial({
      color: cor,
      roughness: rugosidade === undefined ? 0.92 : rugosidade,
      metalness: 0.04,
      flatShading: true
    });
  }

  /* --- Pirâmide --- */
  function criarPiramide(base, altura, x, z, giro) {
    const grupo = new THREE.Group();

    const corpo = new THREE.Mesh(
      new THREE.ConeGeometry(base, altura, 4),
      material(COR.pedra, 0.95)
    );
    corpo.position.y = altura / 2;
    corpo.rotation.y = Math.PI / 4;
    corpo.castShadow = true;
    corpo.receiveShadow = true;
    grupo.add(corpo);

    // Revestimento claro no topo (como o calcário original)
    const topo = new THREE.Mesh(
      new THREE.ConeGeometry(base * 0.26, altura * 0.26, 4),
      material(COR.calcario, 0.7)
    );
    topo.position.y = altura * 0.87;
    topo.rotation.y = Math.PI / 4;
    topo.castShadow = true;
    grupo.add(topo);

    grupo.position.set(x, 0, z);
    grupo.rotation.y = giro || 0;
    mundo.add(grupo);
    return grupo;
  }

  // Ao fundo, fechando a perspectiva da avenida
  criarPiramide(23, 30, -34, -52, 0.12);
  criarPiramide(16, 21,   6, -66, -0.25);
  criarPiramide(11, 13,  30, -48, 0.4);

  /* --- Obelisco --- */
  function criarObelisco(x, z, altura) {
    const grupo = new THREE.Group();

    const base = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.6, 4.4), material(COR.granito));
    base.position.y = 0.8;
    base.castShadow = true;
    base.receiveShadow = true;
    grupo.add(base);

    const fuste = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.7, altura, 4),
      material(COR.pedraEscura, 0.8)
    );
    fuste.position.y = altura / 2 + 1.6;
    fuste.rotation.y = Math.PI / 4;
    fuste.castShadow = true;
    grupo.add(fuste);

    // Pyramidion dourado no topo
    const ponta = new THREE.Mesh(
      new THREE.ConeGeometry(1.5, 2.4, 4),
      new THREE.MeshStandardMaterial({ color: 0xd8b978, roughness: 0.35, metalness: 0.65, flatShading: true })
    );
    ponta.position.y = altura + 2.8;
    ponta.rotation.y = Math.PI / 4;
    ponta.castShadow = true;
    grupo.add(ponta);

    grupo.position.set(x, 0, z);
    mundo.add(grupo);
  }

  // Par de obeliscos marcando a entrada do templo
  criarObelisco(-13, 14, 17);
  criarObelisco( 13, 14, 17);

  /* --- Esfinge (forma estilizada) --- */
  function criarEsfinge(x, z, giro, escala) {
    const grupo = new THREE.Group();

    // Granito escuro: separa a esfinge da areia clara ao redor
    const mat = material(0x574533, 0.88);
    const matClaro = material(COR.granito, 0.8);

    const plataforma = new THREE.Mesh(new THREE.BoxGeometry(16, 1.1, 7.4), material(0x463824));
    plataforma.position.y = 0.55;
    plataforma.receiveShadow = true;
    plataforma.castShadow = true;
    grupo.add(plataforma);

    // Corpo deitado
    const corpo = new THREE.Mesh(new THREE.BoxGeometry(11, 3.8, 5), mat);
    corpo.position.set(-1.2, 3.1, 0);
    corpo.castShadow = true;
    corpo.receiveShadow = true;
    grupo.add(corpo);

    // Ancas traseiras, mais altas
    const ancas = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5, 5.6), mat);
    ancas.position.set(-5, 3.6, 0);
    ancas.castShadow = true;
    grupo.add(ancas);

    // Patas dianteiras estendidas
    [-1.7, 1.7].forEach(dz => {
      const pata = new THREE.Mesh(new THREE.BoxGeometry(7.4, 1.9, 1.7), mat);
      pata.position.set(6.4, 2.05, dz);
      pata.castShadow = true;
      grupo.add(pata);
    });

    // Peito erguido
    const peito = new THREE.Mesh(new THREE.BoxGeometry(3.6, 6, 5), mat);
    peito.position.set(4.4, 5.6, 0);
    peito.castShadow = true;
    grupo.add(peito);

    // Nemes: o toucado é mais largo que a cabeça e cai sobre os ombros
    const nemes = new THREE.Mesh(new THREE.BoxGeometry(3.8, 4.4, 6.4), matClaro);
    nemes.position.set(3.9, 10.2, 0);
    nemes.castShadow = true;
    grupo.add(nemes);

    // Rosto, projetado à frente do toucado
    const rosto = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 3.6), material(COR.pedra, 0.75));
    rosto.position.set(5.8, 9.9, 0);
    rosto.castShadow = true;
    grupo.add(rosto);

    // Barba cerimonial
    const barba = new THREE.Mesh(new THREE.BoxGeometry(1, 2.2, 1.1), matClaro);
    barba.position.set(6.4, 7.6, 0);
    barba.castShadow = true;
    grupo.add(barba);

    grupo.position.set(x, 0, z);
    grupo.rotation.y = giro || 0;
    grupo.scale.setScalar(escala || 1);
    mundo.add(grupo);
  }

  /* Par de esfinges guardando a entrada da avenida, em primeiro plano.
     O modelo é construído virado para +x, então a da direita gira 180°. */
  criarEsfinge(-27, 46, 0,       1.75);
  criarEsfinge( 27, 46, Math.PI, 1.75);

  /* --- Templo de colunas --- */
  function criarTemplo(x, z) {
    const grupo = new THREE.Group();

    const base = new THREE.Mesh(new THREE.BoxGeometry(34, 1.6, 20), material(COR.calcario, 0.95));
    base.position.y = 0.8;
    base.receiveShadow = true;
    base.castShadow = true;
    grupo.add(base);

    const alturaCol = 12;

    // Duas fileiras de colunas
    for (let i = 0; i < 7; i++) {
      for (let j = 0; j < 2; j++) {
        const cx = -14 + i * 4.7;
        const cz = j === 0 ? -7 : 7;

        const coluna = new THREE.Mesh(
          new THREE.CylinderGeometry(1.15, 1.35, alturaCol, 12),
          material(COR.pedra, 0.9)
        );
        coluna.position.set(cx, alturaCol / 2 + 1.6, cz);
        coluna.castShadow = true;
        coluna.receiveShadow = true;
        grupo.add(coluna);

        // Capitel em forma de flor de lótus
        const capitel = new THREE.Mesh(
          new THREE.CylinderGeometry(2.1, 1.2, 1.8, 12),
          material(COR.calcario, 0.7)
        );
        capitel.position.set(cx, alturaCol + 2.4, cz);
        capitel.castShadow = true;
        grupo.add(capitel);
      }
    }

    // Arquitrave
    [-7, 7].forEach(cz => {
      const viga = new THREE.Mesh(new THREE.BoxGeometry(33, 1.8, 3.2), material(COR.pedraEscura, 0.9));
      viga.position.set(0, alturaCol + 4.1, cz);
      viga.castShadow = true;
      grupo.add(viga);
    });

    grupo.position.set(x, 0, z);
    mundo.add(grupo);
  }

  criarTemplo(0, -12);

  /* --- Palmeiras --- */
  function criarPalmeira(x, z, escala) {
    const grupo = new THREE.Group();
    const s = escala || 1;

    const tronco = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3 * s, 0.55 * s, 9 * s, 7),
      material(COR.tronco, 0.95)
    );
    tronco.position.y = 4.5 * s;
    tronco.rotation.z = (Math.random() - 0.5) * 0.18;
    tronco.castShadow = true;
    grupo.add(tronco);

    const matFolha = material(COR.folha, 0.85);

    for (let i = 0; i < 7; i++) {
      const folha = new THREE.Mesh(new THREE.ConeGeometry(0.85 * s, 5.2 * s, 4), matFolha);
      const ang = (i / 7) * Math.PI * 2;

      folha.position.set(Math.cos(ang) * 2.2 * s, 9.2 * s, Math.sin(ang) * 2.2 * s);
      folha.rotation.z = Math.cos(ang) * 1.15;
      folha.rotation.x = -Math.sin(ang) * 1.15;
      folha.castShadow = true;
      grupo.add(folha);
    }

    grupo.position.set(x, 0, z);
    mundo.add(grupo);
    return grupo;
  }

  const palmeiras = [
    criarPalmeira(-46, 42, 1.0),
    criarPalmeira(-40, 50, 0.8),
    criarPalmeira(-52, 34, 0.7),
    criarPalmeira( 46, 40, 0.95),
    criarPalmeira( 52, 30, 0.75),
    criarPalmeira(-48, 12, 0.85)
  ];

  /* --- Oásis --- */
  const oasis = new THREE.Mesh(
    new THREE.CircleGeometry(9, 40),
    new THREE.MeshStandardMaterial({
      color: COR.agua, roughness: 0.15, metalness: 0.5,
      transparent: true, opacity: 0.88
    })
  );
  oasis.rotation.x = -Math.PI / 2;
  oasis.position.set(-46, 0.22, 42);
  scene.add(oasis);

  /* --- Blocos de pedra espalhados (ruínas) --- */
  for (let i = 0; i < 11; i++) {
    const ang = Math.random() * Math.PI * 2;
    const raio = 62 + Math.random() * 38;
    const s = 0.7 + Math.random() * 1.1;

    const bloco = new THREE.Mesh(
      new THREE.BoxGeometry(s * 2, s * 1.3, s * 1.6),
      material(Math.random() > 0.5 ? COR.granito : 0x5d4c37)
    );

    bloco.position.set(Math.cos(ang) * raio, s * 0.6, Math.sin(ang) * raio);
    bloco.rotation.y = Math.random() * Math.PI;
    bloco.castShadow = true;
    bloco.receiveShadow = true;
    mundo.add(bloco);
  }

  /* =======================================================
     PARTÍCULAS DE AREIA SUSPENSAS
     ======================================================= */
  const totalAreia = 700;
  const posAreia = new Float32Array(totalAreia * 3);

  for (let i = 0; i < totalAreia; i++) {
    posAreia[i * 3]     = (Math.random() - 0.5) * 240;
    posAreia[i * 3 + 1] = Math.random() * 46 + 1;
    posAreia[i * 3 + 2] = (Math.random() - 0.5) * 240;
  }

  const geoAreia = new THREE.BufferGeometry();
  geoAreia.setAttribute('position', new THREE.BufferAttribute(posAreia, 3));

  const areiaSuspensa = new THREE.Points(
    geoAreia,
    new THREE.PointsMaterial({
      color: 0xffe9c4,
      size: 0.42,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      sizeAttenuation: true
    })
  );
  scene.add(areiaSuspensa);

  /* =======================================================
     CONTROLES DE ÓRBITA (implementação própria)
     ======================================================= */
  /* Vista inicial: olhando a avenida de esfinges em direção ao templo
     no Planalto de Gizé,
     com as pirâmides fechando o fundo. Câmera baixa, quase no horizonte. */
  const VISTA_INICIAL = { azimute: 0.16, polar: 1.24, raio: 134 };

  const ctrl = {
    azimute: VISTA_INICIAL.azimute,
    polar:   VISTA_INICIAL.polar,
    raio:    VISTA_INICIAL.raio,
    alvoAzimute: VISTA_INICIAL.azimute,
    alvoPolar:   VISTA_INICIAL.polar,
    alvoRaio:    VISTA_INICIAL.raio,
    arrastando: false,
    ultimoX: 0,
    ultimoY: 0,
    autoGirar: !reduceMotion
  };

  const ALVO = new THREE.Vector3(0, 10, -2);
  const POLAR_MIN = 0.22;
  const POLAR_MAX = 1.44;   // impede que a câmera desça abaixo do horizonte
  const RAIO_MIN = 55;
  const RAIO_MAX = 210;

  function aoPressionar(e) {
    ctrl.arrastando = true;
    ctrl.autoGirar = false;
    if (btnRotate) btnRotate.classList.remove('on');

    const p = e.touches ? e.touches[0] : e;
    ctrl.ultimoX = p.clientX;
    ctrl.ultimoY = p.clientY;

    if (hint) hint.classList.add('fade');
  }

  function aoMover(e) {
    if (!ctrl.arrastando) return;

    const p = e.touches ? e.touches[0] : e;
    const dx = p.clientX - ctrl.ultimoX;
    const dy = p.clientY - ctrl.ultimoY;

    ctrl.ultimoX = p.clientX;
    ctrl.ultimoY = p.clientY;

    ctrl.alvoAzimute -= dx * 0.0052;
    ctrl.alvoPolar = THREE.MathUtils.clamp(ctrl.alvoPolar - dy * 0.0042, POLAR_MIN, POLAR_MAX);

    if (e.cancelable) e.preventDefault();
  }

  function aoSoltar() { ctrl.arrastando = false; }

  canvas.addEventListener('mousedown', aoPressionar);
  window.addEventListener('mousemove', aoMover);
  window.addEventListener('mouseup', aoSoltar);

  canvas.addEventListener('touchstart', aoPressionar, { passive: true });
  canvas.addEventListener('touchmove', aoMover, { passive: false });
  window.addEventListener('touchend', aoSoltar);

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    ctrl.alvoRaio = THREE.MathUtils.clamp(ctrl.alvoRaio + e.deltaY * 0.075, RAIO_MIN, RAIO_MAX);
    if (hint) hint.classList.add('fade');
  }, { passive: false });

  /* Botões do visor */
  if (btnRotate) {
    btnRotate.addEventListener('click', () => {
      ctrl.autoGirar = !ctrl.autoGirar;
      btnRotate.classList.toggle('on', ctrl.autoGirar);
    });
  }

  if (btnReset) {
    btnReset.addEventListener('click', () => {
      ctrl.alvoAzimute = VISTA_INICIAL.azimute;
      ctrl.alvoPolar   = VISTA_INICIAL.polar;
      ctrl.alvoRaio    = VISTA_INICIAL.raio;
    });
  }

  /* =======================================================
     REDIMENSIONAMENTO
     ======================================================= */
  function redimensionar() {
    const largura = canvas.clientWidth;
    const altura = canvas.clientHeight;

    if (!largura || !altura) return;

    renderer.setSize(largura, altura, false);
    camera.aspect = largura / altura;
    camera.updateProjectionMatrix();
  }

  window.addEventListener('resize', redimensionar);
  redimensionar();

  /* =======================================================
     PAUSA QUANDO O VISOR SAI DA TELA (economia de bateria)
     ======================================================= */
  /* O laço para de vez (nenhum quadro agendado) quando o visor sai
     da tela ou a aba fica escondida, e volta sozinho quando os dois
     estiverem de novo à vista. Antes ele seguia girando à toa, e ao
     voltar de outra aba a cena ficava congelada. */
  let naTela = true;
  let laco = null;

  function atualizarLaco() {
    const deveRodar = naTela && !document.hidden;
    if (deveRodar && laco === null) {
      relogio.getDelta();               // descarta o tempo parado
      laco = requestAnimationFrame(animar);
    } else if (!deveRodar && laco !== null) {
      cancelAnimationFrame(laco);
      laco = null;
    }
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      naTela = entries[0].isIntersecting;
      atualizarLaco();
    }, { threshold: 0.01 }).observe(canvas);
  }

  document.addEventListener('visibilitychange', atualizarLaco);

  /* =======================================================
     LAÇO DE ANIMAÇÃO
     ======================================================= */
  const relogio = new THREE.Clock();

  function animar() {
    laco = requestAnimationFrame(animar);

    const dt = Math.min(relogio.getDelta(), 0.1);
    const t = relogio.elapsedTime;

    // Com as animações pausadas, nada se mexe sozinho: a câmera só
    // anda quando a pessoa arrasta
    const mov = window.EV && window.EV.movimento;
    const parado = !!(mov && mov.pausado());

    if (ctrl.autoGirar && !ctrl.arrastando && !parado) {
      ctrl.alvoAzimute += dt * 0.085;
    }

    // Amortecimento
    ctrl.azimute += (ctrl.alvoAzimute - ctrl.azimute) * 0.09;
    ctrl.polar   += (ctrl.alvoPolar   - ctrl.polar)   * 0.09;
    ctrl.raio    += (ctrl.alvoRaio    - ctrl.raio)    * 0.09;

    const sinP = Math.sin(ctrl.polar);
    camera.position.set(
      ALVO.x + ctrl.raio * sinP * Math.sin(ctrl.azimute),
      ALVO.y + ctrl.raio * Math.cos(ctrl.polar),
      ALVO.z + ctrl.raio * sinP * Math.cos(ctrl.azimute)
    );
    camera.lookAt(ALVO);

    if (!parado) {
      // Areia subindo lentamente e reiniciando no topo
      const arr = geoAreia.attributes.position.array;
      for (let i = 1; i < arr.length; i += 3) {
        arr[i] += dt * 0.55;
        if (arr[i] > 48) arr[i] = 1;
      }
      geoAreia.attributes.position.needsUpdate = true;
      areiaSuspensa.rotation.y += dt * 0.012;

      // Palmeiras balançando ao vento
      palmeiras.forEach((p, i) => {
        p.rotation.z = Math.sin(t * 0.7 + i) * 0.028;
      });

      // Brilho pulsante do halo do sol
      halo.material.opacity = 0.18 + Math.sin(t * 0.9) * 0.05;
    }

    renderer.render(scene, camera);
  }

  atualizarLaco();

  /* Some com a dica depois de alguns segundos */
  setTimeout(() => { if (hint) hint.classList.add('fade'); }, 7000);
}
