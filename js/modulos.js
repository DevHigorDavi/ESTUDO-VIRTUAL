/* =========================================================
   ESTUDO VIRTUAL — os módulos do cenário Egito Antigo

   Fonte única da verdade: a linha do tempo da página inicial
   e o progresso no perfil leem os dois daqui.

   Os textos dos painéis que ficam DENTRO do cenário não são
   repetidos aqui de propósito: copiá-los para o site
   estragaria a experiência de quem vai colocar os óculos.
   ========================================================= */

(function () {
  'use strict';

  const MODULOS = [
    {
      n: 1,
      titulo: 'O Nilo e a Fundação',
      resumo: 'A cheia anual que criava a terra fértil, o contraste entre Kemet e Deshret, as três estações do calendário e a unificação dos dois reinos por Narmer.',
      interacao: 'Simular a cheia anual do Nilo',
      epoca: 'até 3100 a.C.'
    },
    {
      n: 2,
      titulo: 'A Era das Pirâmides',
      resumo: 'Das mastabas à Pirâmide de Degraus de Djoser, até as Grandes Pirâmides de Gizé. O faraó como deus vivo, a Maat e as primeiras mumificações.',
      interacao: 'Abrir a Grande Pirâmide ao meio',
      epoca: 'Império Antigo'
    },
    {
      n: 3,
      titulo: 'Império Médio e os Hicsos',
      resumo: 'A fragmentação do poder entre os nomarcas, a fome causada por cheias fracas, a literatura de Sinuhe e a chegada do cavalo e do carro de combate.',
      interacao: 'Ler o papiro da História de Sinuhe',
      epoca: 'a partir de 1650 a.C.'
    },
    {
      n: 4,
      titulo: 'O Império Novo',
      resumo: 'O apogeu imperial: o Vale dos Reis e o tesouro de Tutankhamon, a revolução religiosa de Akhenaton em torno de Aton, e o tratado de paz de Kadesh.',
      interacao: 'Girar a máscara de Tutankhamon',
      epoca: 'o apogeu'
    },
    {
      n: 5,
      titulo: 'Declínio e Período Ptolemaico',
      resumo: 'A perda gradual da soberania para persas, gregos e romanos, e a Pedra de Roseta, que devolveria ao mundo moderno a leitura dos hieróglifos.',
      interacao: 'Destacar as três escritas da Pedra de Roseta',
      epoca: 'o fim'
    }
  ];

  const total = MODULOS.length;

  /* Onde a pessoa parou: o primeiro módulo ainda não concluído.
     Devolve null quando terminou todos. */
  function proximoModulo(feitos) {
    const m = MODULOS.find(x => feitos.indexOf(x.n) < 0);
    return m || null;
  }

  function porcentagem(feitos) {
    return Math.round((feitos.length / total) * 100);
  }

  window.EV = window.EV || {};
  window.EV.modulos = { lista: MODULOS, total, proximoModulo, porcentagem };
})();
