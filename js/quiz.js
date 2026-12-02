/* =========================================================
   ESTUDO VIRTUAL — o quiz do palácio

   Dez perguntas, duas por módulo do Egito Antigo (js/modulos.js).
   Cada resposta mostra uma explicação e diz em que módulo do VR
   aquilo aparece. As alternativas são embaralhadas a cada rodada.

   A melhor nota fica guardada só neste navegador (localStorage),
   como conveniência: se o armazenamento estiver bloqueado, o quiz
   funciona igual, só não lembra.
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {

  const palco = document.getElementById('quizPalco');
  if (!palco) return;

  const seloNum = document.getElementById('quizSeloNum');
  const placa   = document.getElementById('quizPlaca');
  const recado  = document.getElementById('quizRecado');

  /* ---------------------------------------------------------
     As perguntas. `certa` é sempre a primeira alternativa da
     lista; a ordem mostrada é sorteada.
     --------------------------------------------------------- */
  const PERGUNTAS = [
    {
      modulo: 1,
      texto: 'Os egípcios chamavam a própria terra de Kemet. O que esse nome quer dizer?',
      alternativas: ['Terra negra', 'Terra vermelha', 'Terra do sol', 'Terra dos faraós'],
      explicacao: 'Kemet é a “terra negra”: o lodo escuro que a cheia do Nilo deixava nas margens todo ano. Deshret, a “terra vermelha”, era o deserto em volta.'
    },
    {
      modulo: 1,
      texto: 'Quem é lembrado como o rei que unificou o Alto e o Baixo Egito, por volta de 3100 a.C.?',
      alternativas: ['Narmer', 'Ramsés II', 'Djoser', 'Ptolomeu I'],
      explicacao: 'Narmer juntou os dois reinos e passou a usar as duas coroas. É com essa unificação que começa a história dos faraós.'
    },
    {
      modulo: 2,
      texto: 'Antes das pirâmides lisas de Gizé, como era a pirâmide do faraó Djoser?',
      alternativas: ['Em degraus, como mastabas empilhadas', 'Lisa e coberta de ouro', 'Redonda, como uma cúpula', 'Feita de madeira e barro'],
      explicacao: 'A Pirâmide de Degraus, em Saqqara, empilha mastabas umas sobre as outras. Foi o passo entre os túmulos retangulares e as Grandes Pirâmides.'
    },
    {
      modulo: 2,
      texto: 'O que era a Maat para os egípcios?',
      alternativas: ['A ordem, a verdade e o equilíbrio do mundo', 'O nome antigo do rio Nilo', 'Um tipo de papiro usado pelos escribas', 'A capital do Império Antigo'],
      explicacao: 'Maat era a ordem do universo. Cabia ao faraó, visto como deus vivo, mantê-la contra o caos.'
    },
    {
      modulo: 3,
      texto: 'Quem eram os nomarcas?',
      alternativas: ['Governadores das províncias, os nomos', 'Sacerdotes do deus Aton', 'Escribas que copiavam papiros', 'Soldados estrangeiros contratados'],
      explicacao: 'Os nomarcas governavam os nomos. Quando o poder do faraó enfraqueceu, eles ganharam força e o reino se fragmentou.'
    },
    {
      modulo: 3,
      texto: 'O que os hicsos trouxeram ao Egito que mudou a forma de guerrear?',
      alternativas: ['O cavalo e o carro de combate', 'A pólvora', 'O elefante de guerra', 'A catapulta'],
      explicacao: 'Os hicsos chegaram com cavalos e carros de combate. Os egípcios aprenderam a usá-los e depois os expulsaram com essas mesmas armas.'
    },
    {
      modulo: 4,
      texto: 'Onde foi encontrado, quase intacto, o túmulo de Tutankhamon?',
      alternativas: ['No Vale dos Reis', 'Dentro da Grande Pirâmide', 'Em Alexandria', 'Embaixo da Esfinge'],
      explicacao: 'O túmulo foi aberto em 1922, no Vale dos Reis, com o tesouro praticamente inteiro, incluindo a famosa máscara de ouro.'
    },
    {
      modulo: 4,
      texto: 'Que mudança religiosa o faraó Akhenaton tentou impor?',
      alternativas: ['O culto a um deus central, Aton, o disco solar', 'A proibição da mumificação', 'A adoração dos deuses gregos', 'O fim de todos os templos'],
      explicacao: 'Akhenaton colocou Aton acima de todos os deuses e mudou a capital. Depois dele, o culto antigo voltou.'
    },
    {
      modulo: 5,
      texto: 'Por que a Pedra de Roseta foi tão importante?',
      alternativas: ['Tinha o mesmo texto em três escritas, o que permitiu ler os hieróglifos', 'Era o trono dos faraós', 'Marcava a entrada do Vale dos Reis', 'Servia de calendário das cheias'],
      explicacao: 'O mesmo decreto aparece em hieróglifos, em demótico e em grego. Comparando com o grego, Champollion decifrou os hieróglifos em 1822.'
    },
    {
      modulo: 5,
      texto: 'Que dinastia de origem grega governou o Egito até a chegada de Roma?',
      alternativas: ['Os Ptolomeus', 'Os hicsos', 'Os persas aquemênidas', 'Os otomanos'],
      explicacao: 'Depois de Alexandre, o Egito ficou com os Ptolomeus. Cleópatra VII foi a última, e com ela o Egito passou para Roma.'
    }
  ];

  const TOTAL = PERGUNTAS.length;
  const LETRAS = ['A', 'B', 'C', 'D'];
  const CHAVE_MELHOR = 'ev-quiz-egito-melhor';

  const modulos = (window.EV && window.EV.modulos && window.EV.modulos.lista) || [];
  const tituloModulo = (n) => {
    const m = modulos.find((x) => x.n === n);
    return m ? m.titulo : '';
  };

  /* --- Utilidades --- */
  function romano(n) {
    const tabela = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    let s = '';
    tabela.forEach(([v, r]) => { while (n >= v) { s += r; n -= v; } });
    return s || '0';
  }

  function embaralhar(lista) {
    const a = lista.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function lerMelhor() {
    try { return Number(localStorage.getItem(CHAVE_MELHOR)) || null; } catch (e) { return null; }
  }

  function guardarMelhor(n) {
    try {
      const antes = lerMelhor();
      if (antes === null || n > antes) localStorage.setItem(CHAVE_MELHOR, String(n));
    } catch (e) { /* sem armazenamento: só não lembra */ }
  }

  function el(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto != null) e.textContent = texto;
    return e;
  }

  // O brasão do alto das molduras, como nas referências
  const BRASAO =
    '<svg class="quiz-brasao" viewBox="0 0 120 34" aria-hidden="true">' +
      '<path class="qb-fundo" d="M14 30 C30 30 36 18 48 16 C54 15 57 9 60 3 C63 9 66 15 72 16 C84 18 90 30 106 30 Z"/>' +
      '<path d="M60 3 C56 9 55 15 60 21 C65 15 64 9 60 3 Z"/>' +
      '<path d="M60 21 C52 13 42 13 37 18 C33 22 36 27 41 26 C44 25 44 21 41 21"/>' +
      '<path d="M60 21 C68 13 78 13 83 18 C87 22 84 27 79 26 C76 25 76 21 79 21"/>' +
      '<path d="M14 30 H106"/>' +
      '<circle cx="60" cy="26" r="2.2"/>' +
    '</svg>';

  /* --- Estado da rodada --- */
  let rodada = [];      // [{ p, ordem: [índices], escolhida }]
  let atual = 0;

  function trocarPalco(montar) {
    palco.classList.remove('entrando');
    palco.innerHTML = '';
    montar();
    // Força o reinício da animação de entrada
    void palco.offsetWidth;
    palco.classList.add('entrando');
  }

  /* =======================================================
     ABERTURA
     ======================================================= */
  function abertura() {
    seloNum.textContent = 'I';
    placa.textContent = romano(TOTAL) + ' perguntas';

    trocarPalco(() => {
      const quadro = el('div', 'quiz-quadro quiz-abertura');
      quadro.insertAdjacentHTML('afterbegin', BRASAO);

      quadro.appendChild(el('p', 'qa-titulo', 'Dez perguntas, cinco módulos'));
      quadro.appendChild(el('p', 'qa-texto',
        'Do Nilo à Pedra de Roseta: duas perguntas para cada módulo do cenário. ' +
        'Depois de cada resposta, você vê a explicação e onde aquilo aparece dentro do VR.'));

      const lista = el('ol', 'qa-modulos');
      modulos.forEach((m) => {
        const li = el('li');
        li.appendChild(el('span', 'qa-num', romano(m.n)));
        li.appendChild(el('span', 'qa-mod', m.titulo));
        lista.appendChild(li);
      });
      quadro.appendChild(lista);

      const melhor = lerMelhor();
      if (melhor !== null) {
        quadro.appendChild(el('p', 'qa-melhor', 'Sua melhor nota neste navegador: ' + melhor + ' de ' + TOTAL));
      }

      const botao = el('button', 'quiz-botao', 'Começar o quiz');
      botao.type = 'button';
      botao.addEventListener('click', comecar);
      quadro.appendChild(botao);

      palco.appendChild(quadro);
    });
  }

  function comecar() {
    rodada = PERGUNTAS.map((p) => ({ p, ordem: embaralhar([0, 1, 2, 3]), escolhida: null }));
    atual = 0;
    pergunta();
  }

  /* =======================================================
     SAIR NO MEIO
     Volta para a abertura, como estava antes de começar. O que
     foi respondido nesta rodada se perde: a nota só é guardada
     quando o quiz chega ao fim. Se já houver alguma resposta,
     pede confirmação antes, para ninguém perder sem querer.
     ======================================================= */
  function sair() {
    rodada = [];
    atual = 0;
    abertura();
    const mesa = palco.closest('.quiz-mesa');
    if (mesa) mesa.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  function barraDeSaida() {
    const barra = el('div', 'qp-saida');

    const botao = el('button', 'qp-sair');
    botao.type = 'button';
    botao.innerHTML = '<i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Sair do quiz';
    barra.appendChild(botao);

    // A confirmação fica escondida até ser necessária
    const confirma = el('div', 'qp-confirma');
    confirma.hidden = true;
    confirma.setAttribute('role', 'alertdialog');
    confirma.setAttribute('aria-label', 'Sair do quiz');
    confirma.appendChild(el('p', null, 'Sair agora? As respostas desta rodada não ficam salvas.'));
    const sim = el('button', 'qp-confirma-sim', 'Sair');
    sim.type = 'button';
    const nao = el('button', 'qp-confirma-nao', 'Continuar o quiz');
    nao.type = 'button';
    confirma.appendChild(sim);
    confirma.appendChild(nao);
    barra.appendChild(confirma);

    botao.addEventListener('click', () => {
      const respondeu = rodada.some((r) => r.escolhida !== null);
      if (!respondeu) { sair(); return; }
      botao.hidden = true;
      confirma.hidden = false;
      nao.focus();
    });

    sim.addEventListener('click', sair);
    nao.addEventListener('click', () => {
      confirma.hidden = true;
      botao.hidden = false;
      botao.focus();
    });

    return barra;
  }

  /* =======================================================
     PERGUNTA
     ======================================================= */
  function pergunta() {
    const item = rodada[atual];
    const p = item.p;

    seloNum.textContent = romano(atual + 1);
    placa.textContent = romano(atual + 1) + ' de ' + romano(TOTAL);

    trocarPalco(() => {
      // Saída do quiz: volta para a abertura sem guardar nada
      palco.appendChild(barraDeSaida());

      // Progresso em losangos
      const topo = el('div', 'qp-topo');
      const contagem = el('p', 'qp-contagem');
      contagem.innerHTML = 'Pergunta <b>' + (atual + 1) + '</b> de ' + TOTAL;
      topo.appendChild(contagem);
      topo.appendChild(el('span', 'qp-modulo', 'Módulo ' + romano(p.modulo) + ' · ' + tituloModulo(p.modulo)));
      palco.appendChild(topo);

      const barra = el('div', 'qp-barra');
      barra.setAttribute('role', 'progressbar');
      barra.setAttribute('aria-valuemin', '0');
      barra.setAttribute('aria-valuemax', String(TOTAL));
      barra.setAttribute('aria-valuenow', String(atual));
      barra.setAttribute('aria-label', 'Perguntas respondidas');
      const fill = el('span');
      fill.style.width = (atual / TOTAL * 100) + '%';
      barra.appendChild(fill);
      palco.appendChild(barra);

      // O enunciado, na moldura com brasão
      const quadro = el('div', 'quiz-quadro qp-enunciado');
      quadro.insertAdjacentHTML('afterbegin', BRASAO);
      const h = el('h3', 'qp-texto', p.texto);
      h.id = 'quizEnunciado';
      quadro.appendChild(h);
      palco.appendChild(quadro);

      // As alternativas, em faixas emolduradas
      const lista = el('div', 'qp-opcoes');
      lista.setAttribute('role', 'group');
      lista.setAttribute('aria-labelledby', 'quizEnunciado');

      item.ordem.forEach((indice, pos) => {
        const b = el('button', 'qp-opcao');
        b.type = 'button';
        b.dataset.indice = indice;
        b.appendChild(el('span', 'qp-letra', LETRAS[pos]));
        b.appendChild(el('span', 'qp-rotulo', p.alternativas[indice]));
        b.addEventListener('click', () => responder(indice));
        lista.appendChild(b);
      });
      palco.appendChild(lista);

      // A caixa de diálogo de baixo, vazia até responder
      const caixa = el('div', 'quiz-quadro qp-caixa');
      caixa.id = 'quizCaixa';
      caixa.hidden = true;
      palco.appendChild(caixa);
    });
  }

  function responder(indice) {
    const item = rodada[atual];
    if (item.escolhida !== null) return;
    item.escolhida = indice;

    const acertou = indice === 0;

    palco.querySelectorAll('.qp-opcao').forEach((b) => {
      const i = Number(b.dataset.indice);
      b.disabled = true;
      if (i === 0) b.classList.add('certa');
      if (i === indice) b.classList.add('escolhida');
      if (i === indice && !acertou) b.classList.add('errada');
    });

    const caixa = document.getElementById('quizCaixa');
    caixa.hidden = false;
    caixa.classList.add(acertou ? 'acerto' : 'erro');

    const cab = el('div', 'qc-cabeca');
    cab.appendChild(el('span', 'quiz-pilula ' + (acertou ? 'certo' : 'errado'), acertou ? 'Acertou' : 'Errou'));
    cab.appendChild(el('p', 'qc-titulo', acertou ? 'Isso mesmo.' : 'A resposta é: ' + item.p.alternativas[0] + '.'));
    caixa.appendChild(cab);

    caixa.appendChild(el('p', 'qc-texto', item.p.explicacao));
    caixa.appendChild(el('p', 'qc-onde',
      'No VR: Módulo ' + romano(item.p.modulo) + ', ' + tituloModulo(item.p.modulo) + '.'));

    const ultima = atual === TOTAL - 1;
    const proximo = el('button', 'quiz-botao', ultima ? 'Ver o resultado' : 'Próxima pergunta');
    proximo.type = 'button';
    proximo.addEventListener('click', () => {
      if (ultima) resultado();
      else { atual++; pergunta(); }
    });
    caixa.appendChild(proximo);

    // A barra avança com a resposta
    const fill = palco.querySelector('.qp-barra span');
    if (fill) fill.style.width = ((atual + 1) / TOTAL * 100) + '%';
    const barra = palco.querySelector('.qp-barra');
    if (barra) barra.setAttribute('aria-valuenow', String(atual + 1));

    proximo.focus({ preventScroll: true });
    caixa.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /* =======================================================
     RESULTADO
     ======================================================= */
  function resultado() {
    const acertos = rodada.filter((r) => r.escolhida === 0).length;
    guardarMelhor(acertos);

    seloNum.textContent = romano(acertos);
    placa.textContent = 'Nota ' + romano(acertos);

    let frase;
    if (acertos === TOTAL) frase = 'Todas certas. Você já conhece o caminho inteiro do palácio.';
    else if (acertos >= 7) frase = 'Muito bem. Falta pouco: os módulos do VR completam o que ficou.';
    else if (acertos >= 4) frase = 'Um bom começo. Dentro do cenário, cada uma dessas respostas está em volta de você.';
    else frase = 'Tudo bem: é para isso que o palácio existe. Entre pela porta de História e tente de novo depois.';

    trocarPalco(() => {
      const quadro = el('div', 'quiz-quadro quiz-resultado');
      quadro.insertAdjacentHTML('afterbegin', BRASAO);

      const nota = el('div', 'qr-nota');
      const selo = el('span', 'quiz-selo grande');
      selo.setAttribute('aria-hidden', 'true');
      selo.appendChild(el('span', null, romano(acertos)));
      nota.appendChild(selo);
      const legenda = el('p', 'qr-legenda');
      legenda.innerHTML = '<b>' + acertos + '</b> de ' + TOTAL + ' certas';
      nota.appendChild(legenda);
      quadro.appendChild(nota);

      quadro.appendChild(el('p', 'qr-frase', frase));

      const revisao = el('ol', 'qr-revisao');
      rodada.forEach((r, i) => {
        const li = el('li');
        li.appendChild(el('span', 'qr-num', romano(i + 1)));
        const meio = el('span', 'qr-meio');
        meio.appendChild(el('span', 'qr-pergunta', r.p.texto));
        meio.appendChild(el('small', null, 'Resposta: ' + r.p.alternativas[0]));
        li.appendChild(meio);
        const certo = r.escolhida === 0;
        li.appendChild(el('span', 'quiz-pilula ' + (certo ? 'certo' : 'errado'), certo ? 'Acertou' : 'Errou'));
        revisao.appendChild(li);
      });
      quadro.appendChild(revisao);

      const acoes = el('div', 'qr-acoes');
      const refazer = el('button', 'quiz-botao', 'Refazer o quiz');
      refazer.type = 'button';
      refazer.addEventListener('click', comecar);
      acoes.appendChild(refazer);
      const porta = el('a', 'qr-porta', 'Abrir a porta de História');
      porta.href = '#conteudos';
      acoes.appendChild(porta);
      // Aqui a nota já foi guardada: volta direto, sem confirmação
      const voltar = el('button', 'qr-porta qr-voltar', 'Voltar ao início do quiz');
      voltar.type = 'button';
      voltar.addEventListener('click', sair);
      acoes.appendChild(voltar);
      quadro.appendChild(acoes);

      palco.appendChild(quadro);
    });

    palco.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  /* =======================================================
     Matérias bloqueadas
     ======================================================= */
  let recadoTempo = null;
  document.querySelectorAll('.qm-aba.bloqueada').forEach((b) => {
    b.addEventListener('click', () => {
      recado.textContent = 'O quiz de ' + b.dataset.materia +
        ' abre junto com a porta dela. Por enquanto, só História está liberada.';
      recado.classList.add('visivel');
      clearTimeout(recadoTempo);
      recadoTempo = setTimeout(() => recado.classList.remove('visivel'), 3600);
    });
  });

  abertura();
});
