/* =========================================================
   ESTUDO VIRTUAL — os quadros do vídeo da entrada

   Por que existe: pedir para o <video> pular de um segundo para
   outro a cada movimento da roda é lento. O navegador precisa voltar
   até o último quadro-chave e decodificar tudo de novo, e é isso que
   faz a rolagem engasgar.

   Então, logo que a página abre, o vídeo toca uma vez por baixo de
   um <canvas>, e cada quadro que passa é guardado já pronto. Daí em
   diante a rolagem só escolhe qual quadro pintar, o que é imediato.

   Nitidez: o vídeo original é 1280x720. Dele saíram versões
   ampliadas com IA (4K, 1080p, 720p e 480p), e um pequeno script no
   index.html escolhe qual baixar pela tela e pela internet de quem
   visita. A pintura é feita pela placa de vídeo (WebGL), que ajusta
   o quadro ao tamanho da tela com interpolação bicúbica (Catmull-Rom)
   e um realce de contorno leve.
   Sem WebGL, pinta com o canvas comum, sem realce.

   Corte lateral: cada lado do vídeo tem duas colunas (uma canelada,
   colada na borda, e uma lisa). `corteLateral` tira essa faixa das
   bordas antes de ampliar, e sobra uma coluna de cada lado.
   ========================================================= */

(function () {

  // Quadros mais perto que isso são o mesmo quadro do vídeo
  const MESMO_QUADRO = 1 / 45;
  // Buraco que ainda passa despercebido na rolagem
  const BURACO_ACEITO = 0.1;
  // Quadros por segundo do vídeo (usado só na captura por saltos)
  const FPS = 25;
  // Quantos quadros ficam decodificados na memória, quantos são
  // preparados à frente (no sentido da rolagem) e atrás, e quantas
  // decodificações podem andar ao mesmo tempo
  const CELULAR = window.matchMedia('(max-width: 900px)').matches;
  const LIMITE_CACHE = CELULAR ? 14 : 28;
  const A_FRENTE = 8;
  const ATRAS = 2;
  const SIMULTANEAS = 2;

  /* ---------------------------------------------------------
     Pintor: amplia para cobrir a tela (como object-fit: cover)
     --------------------------------------------------------- */
  const VERTICE = `
    attribute vec2 a_pos;
    uniform vec2 u_escala;
    uniform vec2 u_desloc;
    varying vec2 v_uv;
    void main() {
      vec2 uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
      v_uv = u_desloc + uv * u_escala;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  /* Ampliação bicúbica (Catmull-Rom) em 9 leituras, aproveitando a
     interpolação linear da placa para juntar as do meio; depois, a
     máscara de nitidez: o pixel menos a média dos quatro vizinhos */
  const FRAGMENTO = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
    #else
      precision mediump float;
    #endif
    uniform sampler2D u_img;
    uniform vec2 u_texel;
    uniform float u_realce;
    varying vec2 v_uv;

    vec3 bicubica(vec2 uv) {
      vec2 tam = 1.0 / u_texel;
      vec2 pos = uv * tam;
      vec2 p1 = floor(pos - 0.5) + 0.5;
      vec2 f = pos - p1;

      vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
      vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
      vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
      vec2 w3 = f * f * (-0.5 + 0.5 * f);

      vec2 w12 = w1 + w2;
      vec2 p0  = (p1 - 1.0) * u_texel;
      vec2 p3  = (p1 + 2.0) * u_texel;
      vec2 p12 = (p1 + w2 / w12) * u_texel;

      vec3 c = vec3(0.0);
      c += texture2D(u_img, vec2(p0.x,  p0.y)).rgb  * w0.x  * w0.y;
      c += texture2D(u_img, vec2(p12.x, p0.y)).rgb  * w12.x * w0.y;
      c += texture2D(u_img, vec2(p3.x,  p0.y)).rgb  * w3.x  * w0.y;
      c += texture2D(u_img, vec2(p0.x,  p12.y)).rgb * w0.x  * w12.y;
      c += texture2D(u_img, vec2(p12.x, p12.y)).rgb * w12.x * w12.y;
      c += texture2D(u_img, vec2(p3.x,  p12.y)).rgb * w3.x  * w12.y;
      c += texture2D(u_img, vec2(p0.x,  p3.y)).rgb  * w0.x  * w3.y;
      c += texture2D(u_img, vec2(p12.x, p3.y)).rgb  * w12.x * w3.y;
      c += texture2D(u_img, vec2(p3.x,  p3.y)).rgb  * w3.x  * w3.y;
      return c;
    }

    void main() {
      vec3 c = bicubica(v_uv);
      vec3 n = texture2D(u_img, v_uv + vec2(u_texel.x, 0.0)).rgb
             + texture2D(u_img, v_uv - vec2(u_texel.x, 0.0)).rgb
             + texture2D(u_img, v_uv + vec2(0.0, u_texel.y)).rgb
             + texture2D(u_img, v_uv - vec2(0.0, u_texel.y)).rgb;
      gl_FragColor = vec4(clamp(c + u_realce * (4.0 * c - n), 0.0, 1.0), 1.0);
    }
  `;

  function pintorWebGL(canvas, realce, corte) {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false });
    if (!gl) return null;

    function shader(tipo, codigo) {
      const s = gl.createShader(tipo);
      gl.shaderSource(s, codigo);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    }

    const vs = shader(gl.VERTEX_SHADER, VERTICE);
    const fs = shader(gl.FRAGMENT_SHADER, FRAGMENTO);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const uEscala = gl.getUniformLocation(prog, 'u_escala');
    const uDesloc = gl.getUniformLocation(prog, 'u_desloc');
    const uTexel  = gl.getUniformLocation(prog, 'u_texel');
    gl.uniform1f(gl.getUniformLocation(prog, 'u_realce'), realce);

    return function (img, iw, ih) {
      const cw = canvas.width, ch = canvas.height;
      gl.viewport(0, 0, cw, ch);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);

      // Recorte de "cover" sobre a faixa que sobra do corte lateral:
      // corta as sobras do lado que passar da tela
      const rw = 1 - 2 * corte;
      const tela = cw / ch, quadro = (iw * rw) / ih;
      let ex = 1, ey = 1;
      if (tela > quadro) ey = quadro / tela; else ex = tela / quadro;
      gl.uniform2f(uEscala, rw * ex, ey);
      gl.uniform2f(uDesloc, corte + rw * (1 - ex) / 2, (1 - ey) / 2);
      gl.uniform2f(uTexel, 1 / iw, 1 / ih);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
  }

  function pintor2D(canvas, corte) {
    const ctx = canvas.getContext('2d');
    return function (img, iw, ih) {
      const cw = canvas.width, ch = canvas.height;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const sx = iw * corte, sw = iw - 2 * sx;
      const escala = Math.max(cw / sw, ch / ih);
      const w = sw * escala, h = ih * escala;
      ctx.drawImage(img, sx, 0, sw, ih, (cw - w) / 2, (ch - h) / 2, w, h);
    };
  }

  /* ---------------------------------------------------------
     O rolo de quadros
     --------------------------------------------------------- */
  function criarRolo(video, canvas, opcoes) {
    const fim = opcoes.fim;
    // A bicúbica já devolve nitidez; o realce pode ser mais leve
    const realce = opcoes.realce == null ? 0.3 : opcoes.realce;
    const corte = opcoes.corteLateral || 0;

    const desenhar = pintorWebGL(canvas, realce, corte) || pintor2D(canvas, corte);

    const quadros = [];          // { t, blob }, sempre em ordem de tempo
    const cache = new Map();     // quadro -> ImageBitmap já decodificado
    const emDecodificacao = new Set();

    const rolo = { ativo: false, falhou: false, completo: false };

    let desenhado = null;
    let mostrou = false;     // o canvas só aparece depois do primeiro quadro pintado
    let alvo = 0;
    let alvoAnterior = 0;
    let ultimoIndice = 0;
    let direcao = 1;

    // Onde cada quadro é copiado antes de virar JPEG
    const copia = document.createElement('canvas');
    const copiaCtx = copia.getContext('2d');

    /* Cada quadro é guardado no tamanho em que vai aparecer, nunca
       maior que o vídeo. Com o vídeo 4K numa tela comum, guardar
       em 4K seria memória jogada fora (~300 MB); assim fica do
       tamanho da tela. */
    function tamanhoGuardado(w, h) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const caixa = canvas.parentElement;
      const cw = (caixa.clientWidth || window.innerWidth) * dpr;
      const ch = (caixa.clientHeight || window.innerHeight) * dpr;
      const util = w * (1 - 2 * corte);
      const escala = Math.min(1, Math.max(cw / util, ch / h) * 1.05);
      return [Math.round(w * escala), Math.round(h * escala)];
    }

    // WebP sai com metade do tamanho do JPEG; onde o navegador não
    // gera WebP (Safari devolve PNG, enorme), fica o JPEG
    const formato = (function () {
      const t = document.createElement('canvas');
      t.width = t.height = 2;
      return t.toDataURL('image/webp').indexOf('data:image/webp') === 0
        ? ['image/webp', 0.92] : ['image/jpeg', 0.94];
    })();

    function guardar(q) {
      const vw = video.videoWidth, vh = video.videoHeight;
      if (!vw || !vh) return;
      const [w, h] = tamanhoGuardado(vw, vh);
      if (copia.width !== w || copia.height !== h) { copia.width = w; copia.height = h; }
      try {
        copiaCtx.imageSmoothingQuality = 'high';
        copiaCtx.drawImage(video, 0, 0, w, h);
        // O navegador comprime fora da linha principal
        copia.toBlob((blob) => {
          if (!blob) return;
          q.blob = blob;
          if (!desenhado) pintar(alvo, true);
        }, formato[0], formato[1]);
      } catch (e) {
        desistir();
      }
    }

    // Posição onde um tempo entraria na lista (busca binária)
    function posicao(t) {
      let lo = 0, hi = quadros.length;
      while (lo < hi) {
        const m = (lo + hi) >> 1;
        if (quadros[m].t < t) lo = m + 1; else hi = m;
      }
      return lo;
    }

    /* --- Captura ---
       Dois caminhos ao mesmo tempo: o aviso de "quadro novo" do
       navegador (preciso) e um relógio de reserva, porque esse aviso
       não chega quando a aba está escondida. */
    let relogio = null;
    let passada = null;   // { ate, rodada }

    function registrar(t) {
      // No meio de um salto a imagem ainda é a do lugar antigo
      if (!passada || video.seeking) return;

      if (t <= fim + 0.05) {
        const q = inserir(t);
        if (q) guardar(q);
      }

      if (t >= passada.ate || video.ended) fimDaPassada();
    }

    // Põe um quadro novo na lista, se ainda não houver um naquele tempo
    function inserir(t) {
      const p = posicao(t);
      const antes = quadros[p - 1], depois = quadros[p];
      const novo = (!antes || t - antes.t > MESMO_QUADRO) && (!depois || depois.t - t > MESMO_QUADRO);
      if (!novo) return null;
      const q = { t, blob: null };
      quadros.splice(p, 0, q);
      return q;
    }

    function peloAviso(agora, meta) {
      if (!passada) return;
      registrar(meta.mediaTime);
      if (passada) video.requestVideoFrameCallback(peloAviso);
    }

    function tocar(de, ate, velocidade, rodada) {
      passada = { ate, rodada };
      video.muted = true;
      video.playbackRate = velocidade;
      video.currentTime = de;
      const salto = video.seeking
        ? new Promise((r) => video.addEventListener('seeked', r, { once: true }))
        : Promise.resolve();
      return salto.then(() => video.play()).then(() => {
        if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(peloAviso);
        clearInterval(relogio);
        relogio = setInterval(() => registrar(video.currentTime), 25);
      });
    }

    // O maior trecho sem quadro guardado
    function maiorBuraco() {
      let de = 0, ate = quadros.length ? quadros[0].t : fim;
      for (let i = 1; i < quadros.length; i++) {
        if (quadros[i].t - quadros[i - 1].t > ate - de) { de = quadros[i - 1].t; ate = quadros[i].t; }
      }
      const ultimo = quadros[quadros.length - 1];
      if (ultimo && fim - ultimo.t > ate - de) { de = ultimo.t; ate = fim; }
      return { de, ate, tamanho: ate - de };
    }

    function fimDaPassada() {
      const rodada = passada.rodada;
      passada = null;
      clearInterval(relogio);
      video.pause();

      /* Se ficou buraco (o aparelho não acompanhou o vídeo a 1,5x, a aba
         foi escondida), preenche os quadros que faltam pulando EXATAMENTE
         para o segundo de cada um. Tocar o trecho de novo dependia de o
         aparelho acompanhar o vídeo, e em aparelho fraco deixava buracos
         (rolagem engasgada). */
      const b = maiorBuraco();
      if (b.tamanho > BURACO_ACEITO) {
        capturarPorSaltos();
        return;
      }
      concluir(b);
    }

    function concluir(b) {
      rolo.completo = true;
      // Para conferir no inspetor: quantos quadros e o maior buraco
      canvas.dataset.quadros = quadros.length;
      canvas.dataset.buraco = b.tamanho.toFixed(2);

      // Sobrou um buraco grande mesmo assim: volta para o vídeo comum
      if (b.tamanho > 0.4) desistir();
    }

    /* Se algo der errado, o canvas sai de cena e fica o <video> comum,
       que o cenas.js move pelo jeito antigo (pulando de segundo em segundo) */
    function desistir() {
      rolo.ativo = false;
      rolo.desistiu = true;
      passada = null;
      clearInterval(relogio);
      video.pause();
      canvas.hidden = true;
    }

    /* Com o site aberto direto do arquivo (duplo clique, endereço
       file://), o navegador proíbe copiar os pixels do vídeo. Testa
       com um pixel antes de começar. */
    function podeLerVideo() {
      try {
        const t = document.createElement('canvas');
        t.width = t.height = 1;
        const g = t.getContext('2d');
        g.drawImage(video, 0, 0, 1, 1);
        g.getImageData(0, 0, 1, 1);
        return true;
      } catch (e) {
        return false;
      }
    }

    /* Plano B: o navegador barrou o play() (celular sem toque, economia
       de bateria). Pular de quadro em quadro funciona sem play: salta,
       espera o quadro chegar e guarda. Pega 1 a cada 4 primeiro (já dá
       para rolar), depois preenche o resto. */
    let porSalto = false;
    let cancelaSalto = false;

    function saltar(t) {
      return new Promise((ok, erro) => {
        const fim = () => { clearTimeout(espera); ok(); };
        const espera = setTimeout(() => {
          video.removeEventListener('seeked', fim);
          erro(new Error('salto'));
        }, 2500);
        video.addEventListener('seeked', fim, { once: true });
        video.currentTime = t;
      });
    }

    async function capturarPorSaltos() {
      porSalto = true;
      cancelaSalto = false;
      video.pause();

      const total = Math.floor(fim * FPS);
      const ordem = [];
      for (let i = 0; i <= total; i += 4) ordem.push(i);
      for (let i = 0; i <= total; i++) if (i % 4) ordem.push(i);

      rolo.ativo = true;
      medir();

      let seguidas = 0;
      for (let n = 0; n < ordem.length; n++) {
        if (cancelaSalto || rolo.desistiu) break;
        const t = ordem[n] / FPS + 0.002;
        // Esse quadro já foi guardado: não precisa pular até ele
        const p = posicao(t);
        if ((quadros[p - 1] && t - quadros[p - 1].t <= MESMO_QUADRO) ||
            (quadros[p] && quadros[p].t - t <= MESMO_QUADRO)) continue;
        try {
          await saltar(t);
          seguidas = 0;
        } catch (e) {
          // O navegador não entrega quadros sem play: 3 falhas seguidas e para
          if (++seguidas >= 3) break;
          continue;
        }
        const q = inserir(t);
        if (q) guardar(q);
        // Respira entre um quadro e outro para a rolagem não engasgar
        await new Promise((r) => setTimeout(r, 0));
      }

      porSalto = false;
      if (cancelaSalto || rolo.desistiu) return;

      if (!quadros.length) {
        // Nenhum quadro veio: espera um toque para tocar de verdade
        rolo.ativo = false;
        rolo.falhou = true;
        return;
      }
      concluir(maiorBuraco());
    }

    rolo.iniciar = function () {
      rolo.falhou = false;
      if (rolo.desistiu) return Promise.resolve();
      // Já está capturando (a mesma chamada pode vir do toque e do carregamento)
      if (passada || porSalto || rolo.ativo) return Promise.resolve();
      if (!podeLerVideo()) { desistir(); return Promise.resolve(); }

      // Se em 5 s nenhum quadro guardado chegou à tela, desiste.
      // Não vale quando o navegador só espera um toque para tocar.
      setTimeout(() => { if (!mostrou && !rolo.falhou && !porSalto) desistir(); }, 5000);

      return tocar(0, fim, 1.5, 0).then(() => {
        rolo.ativo = true;
        medir();
      }).catch(() => {
        passada = null;
        clearInterval(relogio);
        return capturarPorSaltos();
      });
    };

    /* O botão "Entrar no palácio" toca o vídeo de verdade. Enquanto
       isso a captura para (o vídeo é o mesmo) e depois continua,
       tapando o que ainda faltar. */
    let suspensa = false;

    rolo.suspender = function () {
      if (porSalto) { cancelaSalto = true; suspensa = true; return; }
      if (!passada) return;
      suspensa = true;
      passada = null;
      clearInterval(relogio);
      video.pause();
    };

    rolo.retomar = function () {
      if (!suspensa || rolo.desistiu) return;
      suspensa = false;
      const b = maiorBuraco();
      if (b.tamanho > BURACO_ACEITO) {
        capturarPorSaltos();
      } else {
        concluir(b);
      }
    };

    video.addEventListener('ended', () => { if (passada) fimDaPassada(); });

    /* Aba escondida no meio da captura: o navegador pode congelar o
       vídeo. Ao voltar, a passada continua de onde parou. */
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && passada && video.paused) {
        video.play().catch(() => {});
      }
    });

    /* --- Pintura --- */
    function medir() {
      // Até 2x a densidade da tela: nítido em retina sem pesar demais
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // Mede pelo palco: o canvas começa escondido e teria tamanho zero
      const caixa = canvas.parentElement;
      const w = Math.round(caixa.clientWidth * dpr);
      const h = Math.round(caixa.clientHeight * dpr);
      if (w && h && (canvas.width !== w || canvas.height !== h)) {
        canvas.width = w;
        canvas.height = h;
        desenhado = null;
      }
    }

    // O quadro pronto mais próximo do tempo pedido
    function indicePara(t) {
      if (!quadros.length) return -1;
      let i = Math.min(posicao(t), quadros.length - 1);
      if (i > 0 && Math.abs(quadros[i - 1].t - t) < Math.abs(quadros[i].t - t)) i--;
      for (let d = 0; d < quadros.length; d++) {
        if (quadros[i - d] && quadros[i - d].blob) return i - d;
        if (quadros[i + d] && quadros[i + d].blob) return i + d;
      }
      return -1;
    }

    function lembrar(q, bmp) {
      cache.set(q, bmp);
      if (cache.size <= LIMITE_CACHE) return;
      // Descarta o mais longe, no tempo, do quadro atual
      const ref = desenhado ? desenhado.t : alvo;
      let pior = null, dist = -1;
      cache.forEach((_, k) => {
        const d = Math.abs(k.t - ref);
        if (d > dist) { dist = d; pior = k; }
      });
      const velho = cache.get(pior);
      cache.delete(pior);
      if (velho && velho.close) velho.close();
    }

    /* Decodifica um quadro (até SIMULTANEAS ao mesmo tempo). Devolve a
       promessa, ou null se não havia o que fazer agora. */
    function decodificar(q) {
      if (!q || !q.blob || cache.has(q) || emDecodificacao.has(q)) return null;
      if (emDecodificacao.size >= SIMULTANEAS) return null;
      emDecodificacao.add(q);
      return createImageBitmap(q.blob)
        .then((bmp) => lembrar(q, bmp))
        .catch(() => {})
        .then(() => { emDecodificacao.delete(q); });
    }

    // O quadro já decodificado mais perto do tempo pedido, até um limite
    function maisPertoNoCache(t, limite) {
      let melhor = null, dist = limite;
      cache.forEach((_, k) => {
        const d = Math.abs(k.t - t);
        if (d <= dist) { dist = d; melhor = k; }
      });
      return melhor;
    }

    function pintar(t, forcar) {
      alvo = t;
      if (t !== alvoAnterior) { direcao = t > alvoAnterior ? 1 : -1; alvoAnterior = t; }

      const i = indicePara(t);
      if (i < 0) return;
      ultimoIndice = i;
      const q = quadros[i];

      /* Se o quadro exato ainda não foi decodificado, mostra o vizinho
         que já está pronto, em vez de deixar a imagem parada, e pede o
         exato. Quando ele chegar, a próxima pintura o usa. */
      const usar = cache.has(q) ? q : maisPertoNoCache(t, 0.3);
      if (!cache.has(q)) {
        const p = decodificar(q);
        if (p) p.then(() => { pintar(alvo); });
      }

      if (usar && (usar !== desenhado || forcar)) {
        const bmp = cache.get(usar);
        try {
          desenhar(bmp, bmp.width, bmp.height);
        } catch (e) {
          desistir();
          return;
        }
        if (!mostrou) { mostrou = true; canvas.hidden = false; }
        desenhado = usar;
      }

      adiantar();
    }

    /* Deixa os quadros seguintes (no sentido em que a pessoa rola) e
       alguns anteriores decodificados, para a imagem nunca esperar */
    function adiantar() {
      for (let k = 1; k <= A_FRENTE + ATRAS; k++) {
        if (emDecodificacao.size >= SIMULTANEAS) return;
        const passo = k <= A_FRENTE ? k * direcao : -(k - A_FRENTE) * direcao;
        const p = decodificar(quadros[ultimoIndice + passo]);
        if (p) p.then(adiantar);
      }
    }

    rolo.pintar = pintar;
    rolo.redimensionar = () => { medir(); pintar(alvo, true); };

    window.addEventListener('resize', rolo.redimensionar);

    return rolo;
  }

  window.RoloDeQuadros = { criar: criarRolo };
})();
