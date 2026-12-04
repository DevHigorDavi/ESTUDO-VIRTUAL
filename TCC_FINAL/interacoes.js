
const MODULOS = [
    {
        titulo: "O Nilo e a Fundação do Egito",
        regiao: 1,
        chegada: [1377.5, 35, 3469.5],
        paineis: [
            {
                ponto: [1381.5, 35, 3463.5],
                titulo: "A dádiva do Nilo",
                texto: "As cheias anuais do Nilo fertilizavam as margens e permitiam o desenvolvimento da civilização egípcia.", audio: "explicacao-01",
                acao: "Simular inundação",
                tipo: "nilo"
            },
            {
                ponto: [1374.5, 35, 3476.5],
                titulo: "Agricultura",
                texto: "O calendário egípcio era dividido em Akhet, a inundação; Peret, o plantio; e Shemu, a colheita.", audio: "explicacao-02"
            },
            {
                ponto: [1377.5, 34, 3488.5],
                titulo: "A unificação do Egito",
                texto: "Por volta de 3100 a.C., Narmer unificou o Alto e o Baixo Egito sob uma única coroa.", audio: "explicacao-03",
                acao: "Ouvir sobre Narmer",
                tipo: "narmer"
            },
            {
                ponto: [1380.5, 32, 3451.5],
                titulo: "Curiosidade",
                texto: "O rio Nilo corre de sul para norte, desaguando no mar Mediterrâneo.", audio: "explicacao-04"
            }
        ]
    },
    {
        titulo: "A Era das Pirâmides",
        regiao: 0,
        chegada: [1891.5, 46, 3171.5],
        paineis: [
            {
                ponto: [1900.5, 46, 3171.5],
                titulo: "Engenharia monumental",
                texto: "Das mastabas à pirâmide de Djoser, a arquitetura evoluiu até as grandes pirâmides de Gizé.", audio: "explicacao-05",
                acao: "Explorar câmaras internas",
                tipo: "piramide"
            },
            {
                ponto: [1911.5, 49, 3165.5],
                titulo: "O faraó e a Maat",
                texto: "O faraó tinha a responsabilidade de preservar a ordem, a justiça e o equilíbrio cósmico.", audio: "explicacao-06"
            },
            {
                ponto: [1921.5, 50, 3160.5],
                titulo: "Vida após a morte",
                texto: "A mumificação preservava o corpo para a jornada espiritual após a morte.", audio: "explicacao-07"
            },
            {
                ponto: [1933.5, 54, 3155.5],
                titulo: "Precisão arquitetônica",
                texto: "A Grande Pirâmide apresenta um alinhamento impressionante com os pontos cardeais.", audio: "explicacao-08"
            }
        ]
    },
    {
        titulo: "O Império Médio e os Hicsos",
        regiao: 2,
        chegada: [1096.5, 82, 3559.5],
        paineis: [
            {
                ponto: [1091.5, 84, 3553.5],
                titulo: "A História de Sinuhe",
                texto: "A literatura floresceu durante o Império Médio, registrando experiências e valores da sociedade egípcia.", audio: "explicacao-09",
                acao: "Explorar o papiro",
                tipo: "papiro"
            },
            {
                ponto: [1083.5, 83, 3546.5],
                titulo: "Descentralização",
                texto: "Os nomarcas ganharam autonomia durante períodos de enfraquecimento do poder central.", audio: "explicacao-10"
            },
            {
                ponto: [1074.5, 81, 3547.5],
                titulo: "Os Hicsos",
                texto: "Os Hicsos dominaram parte do Egito e contribuíram para a difusão do carro de combate.", audio: "explicacao-11",
                acao: "Explorar tecnologia",
                tipo: "carruagem"
            },
            {
                ponto: [1064.5, 81, 3551.5],
                titulo: "Renascimento",
                texto: "A expulsão dos Hicsos abriu caminho para o Império Novo.", audio: "explicacao-12"
            }
        ]
    },
    {
        titulo: "O Império Novo",
        regiao: 4,
        chegada: [1384.5, 43, 3186.5],
        paineis: [
            {
                ponto: [1379.5, 43, 3193.5],
                titulo: "Tutankhamon",
                texto: "Seu túmulo, descoberto em 1922, revelou a riqueza dos faraós do Império Novo.", audio: "explicacao-13",
                acao: "Examinar a máscara",
                tipo: "mascara"
            },
            {
                ponto: [1371.5, 40, 3200.5],
                titulo: "Akhenaton",
                texto: "Akhenaton promoveu uma transformação religiosa centrada no culto a Aton, o disco solar.", audio: "explicacao-14",
                acao: "Alternar Amon e Aton",
                tipo: "aton"
            },
            {
                ponto: [1366.5, 38, 3210.5],
                titulo: "Ramsés II",
                texto: "Ramsés II construiu monumentos e estabeleceu um importante tratado de paz com os hititas.", audio: "explicacao-15"
            },
            {
                ponto: [1366.5, 37, 3222.5],
                titulo: "Restauração religiosa",
                texto: "Após Akhenaton, seus sucessores restauraram os cultos tradicionais.", audio: "explicacao-16"
            }
        ]
    },
    {
        titulo: "O Declínio do Egito",
        regiao: 5,
        chegada: [1661.5, 32, 3477.5],
        paineis: [
            {
                ponto: [1661.5, 30, 3490.5],
                titulo: "A Pedra de Roseta",
                texto: "A Pedra de Roseta permitiu que pesquisadores recuperassem o conhecimento da escrita hieroglífica.", audio: "explicacao-17",
                acao: "Explorar as três escritas",
                tipo: "roseta"
            }
        ]
    }
];

const cena = document.querySelector("a-scene");
const legenda = document.getElementById("legenda");
const areaAcoes = document.getElementById("legendaAcoes");
const RAIO_DESCOBERTA = 3.2;

const escritasRoseta = [
    { rotulo: "Hieroglífico", descricao: "Escrita monumental e religiosa.", audio: "roseta-01" },
    { rotulo: "Demótico", descricao: "Escrita usada em documentos cotidianos.", audio: "roseta-02" },
    { rotulo: "Grego antigo", descricao: "A chave para comparar e decifrar as escritas.", audio: "roseta-03" }
];

const progressoRoteiro = new Map();
let moduloAtual = null;
let progresso = null;
let marcadores = null;
let pontoAtivo = null;
let legendaNarracao = "";
let demonstracao = null;
let restaurarCeu = null;
let pertoDe = "";
let mensagemRoteiro = "";
let acoesLegenda = [];
let assinaturaAcoes = "";

function entidade(tag, atributos, pai) {
    const el = document.createElement(tag);
    Object.entries(atributos).forEach(([chave, valor]) => {
        el.setAttribute(chave, valor);
    });
    pai.appendChild(el);
    return el;
}

function texto3D(pai, valor, posicao, largura) {
    return entidade("a-text", {
        value: valor,
        position: posicao,
        align: "center",
        color: "#FFFFFF",
        width: largura,
        wrapCount: 26
    }, pai);
}

let contextoNarracao;
let faixaNarracao;
let pedidoNarracao;

function liberarAudioNarracao() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    try {
        contextoNarracao ??= new AudioContext();
        if (contextoNarracao.state !== "running") {
            // O clique em Entrar no VR libera o áudio para as seleções pelo olhar.
            contextoNarracao.resume().catch(erro => console.warn("Áudio da narração:", erro));
        }
    } catch (erro) {
        console.warn("Áudio da narração:", erro);
    }
}

function pararNarracao() {
    pedidoNarracao?.abort();
    pedidoNarracao = null;
    if (faixaNarracao) {
        faixaNarracao.stop();
        faixaNarracao.disconnect();
        faixaNarracao = null;
    }
    window.speechSynthesis?.cancel();
}

function narrarComVozDoNavegador(texto) {
    if (!window.speechSynthesis) return;
    const voz = new SpeechSynthesisUtterance(texto);
    voz.lang = "pt-BR";
    voz.rate = 0.95;
    window.speechSynthesis.speak(voz);
}

async function narrar(texto, audio) {
    pararNarracao();
    legendaNarracao = texto;
    atualizarLegenda();
    liberarAudioNarracao();

    if (!audio || !contextoNarracao) {
        narrarComVozDoNavegador(texto);
        return;
    }

    const pedido = new AbortController();
    pedidoNarracao = pedido;
    try {
        const resposta = await fetch(`audio/${audio}.mp3`, { signal: pedido.signal });
        if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
        const dados = await contextoNarracao.decodeAudioData(await resposta.arrayBuffer());
        if (pedido.signal.aborted) return;
        if (contextoNarracao.state !== "running") {
            throw new Error("Áudio suspenso pelo navegador");
        }

        const fonte = contextoNarracao.createBufferSource();
        fonte.buffer = dados;
        fonte.connect(contextoNarracao.destination);
        fonte.onended = () => {
            fonte.disconnect();
            if (faixaNarracao === fonte) faixaNarracao = null;
        };
        fonte.start();
        faixaNarracao = fonte;
    } catch (erro) {
        if (pedido.signal.aborted) return;
        console.warn("Não foi possível tocar a narração gravada:", erro);
        narrarComVozDoNavegador(texto);
    } finally {
        if (pedidoNarracao === pedido) pedidoNarracao = null;
    }
}

function fecharDemonstracao() {
    if (demonstracao) {
        demonstracao.remove();
        demonstracao = null;
    }
    if (restaurarCeu !== null) {
        clearTimeout(restaurarCeu);
        restaurarCeu = null;
        cena.setAttribute("background", "color: #A9D5EF");
    }
}

function painelConcluido(painel, registro) {
    return registro.visitados.has(painel) &&
        (!painel.tipo || registro.concluidos.has(painel.tipo));
}

function moduloConcluido(modulo) {
    const registro = progressoRoteiro.get(modulo.regiao);
    return registro && modulo.paineis.every(painel => painelConcluido(painel, registro));
}

function abrirModulo(indice) {
    if (carregando) return;
    if (indice === MODULOS.length) {
        limparDescobertas();
        mensagemRoteiro = "Você concluiu o roteiro pelo Egito Antigo!";
        atualizarLegenda();
        return;
    }
    document.getElementById("regioes").value = MODULOS[indice].regiao;
    carregarRegiao();
}

function proximoModulo() {
    const atual = MODULOS.indexOf(moduloAtual);
    const seguinte = MODULOS.findIndex((modulo, indice) => indice > atual && !moduloConcluido(modulo));
    return seguinte >= 0 ? seguinte : MODULOS.findIndex(modulo => !moduloConcluido(modulo));
}

function avancarRoteiro() {
    if (!moduloAtual || !moduloConcluido(moduloAtual)) return;
    const proximo = proximoModulo();
    abrirModulo(proximo < 0 ? MODULOS.length : proximo);
}

function atualizarLegenda() {
    const pronto = moduloAtual && moduloConcluido(moduloAtual);
    const titulo = pontoAtivo?.titulo ?? moduloAtual?.titulo ?? "";
    const texto = mensagemRoteiro || legendaNarracao || pontoAtivo?.texto ||
        (pronto ? "Todos os pontos e interações deste capítulo foram concluídos." : pertoDe);
    const resumo = progresso
        ? `${moduloAtual.paineis.filter(painel => painelConcluido(painel, progresso)).length}/${moduloAtual.paineis.length} descobertas · ${regioes[moduloAtual.regiao][2]}`
        : "";
    const acoes = [];

    if (pontoAtivo) {
        if (demonstracao && pontoAtivo.tipo === "roseta") {
            escritasRoseta.forEach(({ rotulo, descricao, audio }, i) => {
                const lida = progresso.escritas.has(i);
                acoes.push([rotulo + (lida ? " ✓" : ""), () => {
                    progresso.escritas.add(i);
                    if (progresso.escritas.size === escritasRoseta.length) {
                        progresso.concluidos.add("roseta");
                        atualizarMarcadores();
                    }
                    narrar(descricao, audio);
                }]);
            });
        } else {
            const painel = pontoAtivo;
            acoes.push(["Ouvir explicação", () => narrar(painel.texto, painel.audio)]);
            if (painel.tipo) {
                acoes.push([painel.acao, () => executarInteracao(painel)]);
            }
        }
    }
    if (pronto) {
        const ultimo = proximoModulo() < 0;
        acoes.push([ultimo ? "Concluir roteiro" : "Próximo capítulo", avancarRoteiro]);
    }
    if (mensagemRoteiro) acoes.push(["Reiniciar roteiro", iniciarRoteiro]);

    legenda.hidden = !(moduloAtual || mensagemRoteiro);
    document.getElementById("legendaProgresso").textContent = resumo;
    const elementoTitulo = document.getElementById("legendaTitulo");
    const elementoTexto = document.getElementById("legendaTexto");
    if (elementoTitulo.textContent !== titulo) elementoTitulo.textContent = titulo;
    if (elementoTexto.textContent !== texto) elementoTexto.textContent = texto;
    acoesLegenda = acoes;
    const assinatura = JSON.stringify(acoes.map(([rotulo]) => rotulo));
    if (assinatura !== assinaturaAcoes) {
        assinaturaAcoes = assinatura;
        const botoes = acoes.map(([rotulo], i) => {
            const botao = document.createElement("button");
            botao.type = "button";
            botao.textContent = rotulo;
            botao.onclick = () => acoesLegenda[i]?.[1]();
            return botao;
        });
        areaAcoes.replaceChildren(...botoes);
    }
}

function iniciarRoteiro() {
    if (carregando) return;
    progressoRoteiro.clear();
    abrirModulo(0);
}

function atualizarMarcadores() {
    Array.from(marcadores?.children ?? []).forEach((marcador, i) => {
        const concluido = painelConcluido(moduloAtual.paineis[i], progresso);
        const cor = concluido ? "#9CF7AC" : "#65E7FF";
        marcador.querySelectorAll("a-ring, a-octahedron").forEach(forma => {
            forma.setAttribute("material", "color", cor);
        });
    });
}

function limparDescobertas() {
    fecharDemonstracao();
    pararNarracao();
    marcadores?.remove();
    marcadores = null;
    pontoAtivo = null;
    moduloAtual = null;
    progresso = null;
    legendaNarracao = "";
    pertoDe = "";
    mensagemRoteiro = "";
}

function montarDescobertas(indice) {
    moduloAtual = MODULOS.find(modulo => modulo.regiao === indice);
    if (moduloAtual) {
        if (!progressoRoteiro.has(indice)) {
            progressoRoteiro.set(indice, {
                visitados: new Set(),
                concluidos: new Set(),
                escritas: new Set()
            });
        }
        progresso = progressoRoteiro.get(indice);
        marcadores = entidade("a-entity", { id: "descobertas" }, cena);
        moduloAtual.paineis.forEach(({ ponto: [x, y, z] }) => {
            const marcador = entidade("a-entity", { position: `${x} ${y} ${z}` }, marcadores);
            entidade("a-ring", {
                position: "0 0.12 0",
                rotation: "-90 0 0",
                radiusInner: 0.8,
                radiusOuter: 1,
                material: "shader: flat; side: double"
            }, marcador);
            entidade("a-octahedron", {
                position: "0 2.6 0",
                radius: 0.26,
                material: "shader: flat; color: #69E8FF",
                animation: "property: position.y; from: 2.4; to: 2.9; dur: 900; dir: alternate; loop: true"
            }, marcador);
        });
        atualizarMarcadores();
        pertoDe = "Siga os marcadores azuis para descobrir o capítulo.";
    }
    atualizarLegenda();
}

AFRAME.registerComponent("detectar-descobertas", {
    init() {
        this.olhos = new THREE.Vector3();
        this.frente = new THREE.Vector3();
    },

    tick(time) {
        if (!moduloAtual || time < (this.proximaLeitura ?? 0)) return;
        this.proximaLeitura = time + 80;

        const visor = cameraAtiva();
        this.olhos.setFromMatrixPosition(visor.matrixWorld);
        const { x, y, z } = this.olhos;
        let novoPainel = null;
        let menorDistancia = Infinity;
        let alvo = null;
        let distanciaAlvo = Infinity;

        for (const painel of moduloAtual.paineis) {
            const [px, py, pz] = painel.ponto;
            const distancia = Math.hypot(x - px, z - pz);
            const raio = painel === pontoAtivo ? RAIO_DESCOBERTA + 0.8 : RAIO_DESCOBERTA;
            if (distancia < menorDistancia && distancia <= raio && Math.abs(y - py - 1.65) <= 2.6) {
                menorDistancia = distancia;
                novoPainel = painel;
            }
            if (!painelConcluido(painel, progresso) && distancia < distanciaAlvo) {
                distanciaAlvo = distancia;
                alvo = painel;
            }
        }

        if (novoPainel !== pontoAtivo) {
            fecharDemonstracao();
            pararNarracao();
            pontoAtivo = novoPainel;
            legendaNarracao = "";
            if (pontoAtivo) {
                progresso.visitados.add(pontoAtivo);
                atualizarMarcadores();
                jogador.components["navegacao-vr"]?.parar();
            }
            atualizarLegenda();
        }

        if (!pontoAtivo && alvo) {
            this.frente.setFromMatrixColumn(visor.matrixWorld, 2).negate();
            const dx = alvo.ponto[0] - x;
            const dz = alvo.ponto[2] - z;
            const angulo = Math.atan2(this.frente.x * dz - this.frente.z * dx,
                this.frente.x * dx + this.frente.z * dz);
            const direcao = Math.abs(angulo) < 0.38 ? "à frente" :
                Math.abs(angulo) > 2.6 ? "atrás de você" : angulo < 0 ? "à esquerda" : "à direita";
            const dica = distanciaAlvo <= RAIO_DESCOBERTA && Math.abs(y - alvo.ponto[1] - 1.65) > 2.6
                ? "Aproxime-se do chão junto ao marcador."
                : `Marcador ${direcao} · ${Math.ceil(distanciaAlvo)} blocos`;
            if (dica !== pertoDe) {
                pertoDe = dica;
                atualizarLegenda();
            }
        }
    }
});

mundo.addEventListener("regiao-carregando", () => {
    limparDescobertas();
    atualizarLegenda();
});
mundo.addEventListener("regiao-pronta", e => montarDescobertas(e.detail));
document.getElementById("iniciarModulo").onclick = iniciarRoteiro;
jogador.setAttribute("detectar-descobertas", "");

function executarInteracao(painel) {
    fecharDemonstracao();
    const visor = cameraAtiva();
    const local = new THREE.Vector3(0, 0.15, -3.6).applyMatrix4(visor.matrixWorld);
    demonstracao = entidade("a-entity", {
        position: local,
        scale: "0.55 0.55 0.55"
    }, cena);
    demonstracao.object3D.quaternion.setFromRotationMatrix(visor.matrixWorld);
    const g = demonstracao;

    switch (painel.tipo) {

        case "nilo": {

            entidade("a-box", {
                width: 3.4,
                height: 0.15,
                depth: 2,
                color: "#D6B77A",
                position: "0 -1 0"
            }, g);

            entidade("a-box", {
                width: 0.7,
                height: 0.1,
                depth: 2,
                color: "#397BC9",
                position: "0 -0.88 0",
                animation: "property: scale; from: 1 1 1; to: 3 2 1; dur: 3000"
            }, g);

            [-1, 1].forEach(x => {

                entidade("a-box", {
                    width: 0.9,
                    height: 0.04,
                    depth: 2,
                    color: "#927044",
                    position: `${x} -0.89 0`,
                    animation: "property: material.color; to: #438A35; delay: 3000; dur: 2500"
                }, g);
            });

            narrar("A cheia do Nilo depositava sedimentos férteis nas margens, preparando a terra para o plantio.", "interacao-01");

            break;
        }

        case "narmer":

            narrar("Narmer é associado à unificação do Alto e do Baixo Egito. A Paleta de Narmer registra simbolicamente esse poder.", "interacao-02");

            break;

        case "piramide": {

            entidade("a-cone", {
                segmentsRadial: 4,
                radiusBottom: 1.5,
                radiusTop: 0,
                height: 2,
                color: "#C7A66A",
                position: "0 0 0",
                rotation: "0 45 0",
                animation: "property: material.opacity; from: 1; to: 0.12; dur: 2000"
            }, g);

            const camaras = [
                ["Câmara do Rei", "0 0.35 0"],
                ["Câmara da Rainha", "0 -0.2 0"],
                ["Grande Galeria", "0 -0.65 0"]
            ];

            camaras.forEach(([nome, pos], i) => {

                entidade("a-box", {
                    width: 0.85,
                    height: 0.28,
                    depth: 0.65,
                    position: pos,
                    color: "#E8B34F",
                    animation: `property: material.color; to: #FFFFFF; delay: ${2000 + i * 1800}; dur: 700; dir: alternate; loop: 2`
                }, g);

                texto3D(g, nome, `0 ${Number(pos.split(" ")[1]) + 0.2} 0.6`, 2.5);
            });

            narrar("A Grande Pirâmide contém a Câmara do Rei, a chamada Câmara da Rainha e a Grande Galeria, que conduz aos espaços superiores.", "interacao-03");

            break;
        }

        case "papiro":

            entidade("a-plane", {
                width: 2.8,
                height: 1.7,
                color: "#D8BD80",
                position: "0 0 0"
            }, g);

            entidade("a-text", {
                value: "HISTORIA DE SINUHE\n\nExilio, saudade e retorno\nà terra natal.",
                color: "#352413",
                align: "center",
                width: 2.5,
                position: "0 0 0.03"
            }, g);

            narrar("A História de Sinuhe acompanha um egípcio que deixa sua terra, vive no estrangeiro e deseja retornar ao Egito.", "interacao-04");

            break;

        case "carruagem":

            entidade("a-box", {
                width: 1.2,
                height: 0.65,
                depth: 0.8,
                color: "#9B6635"
            }, g);

            [-0.75, 0.75].forEach(x => {

                entidade("a-cylinder", {
                    radius: 0.5,
                    height: 0.12,
                    color: "#634522",
                    rotation: "0 0 90",
                    position: `${x} -0.35 0`
                }, g);
            });

            narrar("O carro de combate puxado por cavalos ampliou a mobilidade militar e tornou-se importante nos exércitos egípcios.", "interacao-05");

            break;

        case "mascara": {

            const modelo = entidade("a-entity", {
                animation: "property: rotation; from: 0 0 0; to: 0 360 0; dur: 6000; easing: linear; loop: true"
            }, g);

            entidade("a-box", {
                width: 1.4,
                height: 1.8,
                depth: 0.4,
                color: "#C69B30"
            }, modelo);

            entidade("a-sphere", {
                radius: 0.52,
                scale: "0.85 1.2 0.65",
                color: "#F1C34F",
                position: "0 0.15 0.28"
            }, modelo);

            texto3D(g, "Representação didática", "0 -1.15 0.5", 3);

            narrar("A máscara funerária de Tutankhamon é um símbolo da riqueza e das crenças funerárias do Império Novo.", "interacao-06");

            break;
        }

        case "aton":

            entidade("a-sphere", {
                radius: 0.65,
                color: "#FFCA45",
                material: "shader: flat"
            }, g);

            cena.setAttribute("background", "color: #E6AC62");

            narrar("Akhenaton promoveu o culto a Aton. Após sua morte, os cultos tradicionais foram restaurados.", "interacao-07");

            restaurarCeu = setTimeout(() => {
                cena.setAttribute("background", "color: #A9D5EF");
            }, 6000);

            break;

        case "roseta": {

            entidade("a-box", {
                width: 2.4,
                height: 2.8,
                depth: 0.2,
                color: "#343434"
            }, g);

            escritasRoseta.forEach(({ rotulo }, i) => {
                texto3D(g, rotulo, `0 ${0.8 - i * 0.8} 0.15`, 2.5);
            });
            atualizarLegenda();
            return;
        }
    }

    progresso.concluidos.add(painel.tipo);
    atualizarMarcadores();
    atualizarLegenda();
}

