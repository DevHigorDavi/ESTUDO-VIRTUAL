(function () {
    const FUNDO_BOTAO = "#20364B";
    const SELETOR_BOTOES = "objects: .interativo; far: 12";
    const ZONA_MORTA = 0.2;
    const VELOCIDADE_VR = 3.2;
    const VELOCIDADE_VERTICAL = 4;

    AFRAME.registerComponent("navegacao-vr", {
        init() {
            this.ativo = false;
            this.posicao = new THREE.Vector3();
            this.frente = new THREE.Vector3();
            this.direcao = new THREE.Vector3();
            this.vertical = new THREE.Vector3();
            this.origemVertical = new THREE.Vector3();
            this.eixoY = new THREE.Vector3(0, 1, 0);
            this.deslocamentoVisor = new THREE.Vector3();
            this.escala = new THREE.Vector3();
            this.quaternion = new THREE.Quaternion();

            this.visor = entidade("a-entity", { visible: false }, cena);
            this.menu = entidade("a-entity", { visible: false }, cena);
            this.comandos = entidade("a-entity", {}, this.menu);
            this.voo = entidade("a-entity", { position: "0 -0.30 0" }, this.menu);
            this.acoes = entidade("a-entity", { position: "0 0.32 0" }, this.menu);

            this.cursor = entidade("a-entity", {}, this.visor);
            this.mira = entidade("a-entity", {
                position: "0 0 -1",
                geometry: "primitive: ring; radiusInner: 0.008; radiusOuter: 0.013",
                material: "shader: flat; color: #FFFFFF; depthTest: false; depthWrite: false; transparent: true"
            }, this.cursor);
            this.mira.addEventListener("object3dset", () => {
                const mesh = this.mira.getObject3D("mesh");
                if (mesh) mesh.renderOrder = 110;
            });
            this.cursor.addEventListener("fusing", () => {
                this.mira.setAttribute("material", "color", "#65E7FF");
            });
            this.cursor.addEventListener("mouseleave", () => this.zerarMira());
            this.cursor.addEventListener("click", () => {
                this.zerarMira();
                this.mira.setAttribute("material", "color", "#9CF7AC");
            });

            this.placa = document.createElement("canvas");
            this.placa.width = 1280;
            this.placa.height = 340;
            this.contexto = this.placa.getContext("2d");
            this.textura = new THREE.CanvasTexture(this.placa);
            this.textura.colorSpace = THREE.SRGBColorSpace;
            const material = new THREE.MeshBasicMaterial({
                map: this.textura, transparent: true, depthTest: false, depthWrite: false
            });
            this.legendaVR = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 0.60), material);
            this.legendaVR.position.set(0, -0.65, -2.35);
            this.legendaVR.renderOrder = 100;
            this.visor.object3D.add(this.legendaVR);

            mundo.addEventListener("regiao-carregando", () => this.parar());
            mundo.addEventListener("regiao-pronta", () => {
                this.angulo = null;
            });
            document.querySelectorAll("[laser-controls]").forEach(controle => {
                const filtrarLaser = () => {
                    controle.setAttribute("raycaster", "objects", ".interativo");
                    controle.setAttribute("raycaster", "far", 12);
                };
                filtrarLaser();
                // O A-Frame reconfigura o laser ao conectar o controle e ao carregar seu modelo.
                for (const evento of ["controllerconnected", "controllermodelready"]) {
                    controle.addEventListener(evento, () => queueMicrotask(filtrarLaser));
                }
            });
        },

        zerarMira() {
            this.mira.setAttribute("material", "color", "#FFFFFF");
        },

        alternarVisor(ativo) {
            this.ativo = ativo;
            this.angulo = null;
            this.assinatura = null;
            this.giroTravado = false;
            this.recentrarPressionado = false;
            this.parar();
            this.visor.setAttribute("visible", ativo);
            this.menu.setAttribute("visible", ativo);

            if (ativo) {
                this.cursor.setAttribute("raycaster", SELETOR_BOTOES);
                this.cursor.setAttribute("cursor",
                    `fuse: true; fuseTimeout: ${TEMPO_OLHAR_VR}; rayOrigin: entity`);
                this.montarBotoes(this.comandos, [
                    ["Esquerda", () => this.caminhar(-1, 0)],
                    ["Andar", () => this.caminhar(0, 1)],
                    ["Trás", () => this.caminhar(0, -1)],
                    ["Direita", () => this.caminhar(1, 0)]
                ], 0.60);
                this.montarBotoes(this.voo, [
                    ["Voar", () => this.iniciarVoo(1)],
                    ["Descer", () => this.iniciarVoo(-1)],
                    ["Parar", () => this.parar()],
                    ["Sair do VR", () => cena.dispatchEvent(new Event("sair-do-visor"))]
                ], 0.60);
            } else {
                this.cursor.removeAttribute("cursor");
                this.cursor.removeAttribute("raycaster");
                this.comandos.replaceChildren();
                this.voo.replaceChildren();
                this.acoes.replaceChildren();
                this.zerarMira();
            }
        },

        montarBotoes(pai, acoes, largura) {
            pai.replaceChildren();
            acoes.forEach(([rotulo, acao], i) => {
                const x = (i - (acoes.length - 1) / 2) * (largura + 0.06);
                const botao = entidade("a-plane", {
                    position: `${x} 0 0`,
                    width: largura,
                    height: 0.25,
                    class: "interativo",
                    material: `color: ${FUNDO_BOTAO}; shader: flat; depthTest: false; depthWrite: false; transparent: true; fog: false`
                }, pai);
                const rotulo3D = texto3D(botao, rotulo, "0 0 0.013",
                    rotulo.length > 19 ? largura * 1.04 : largura * 1.23);
                botao.addEventListener("object3dset", () => {
                    const mesh = botao.getObject3D("mesh");
                    if (mesh) mesh.renderOrder = 90;
                });
                rotulo3D.addEventListener("object3dset", () => {
                    const mesh = rotulo3D.getObject3D("text");
                    if (!mesh) return;
                    mesh.renderOrder = 91;
                    mesh.material.depthTest = false;
                    mesh.material.depthWrite = false;
                });
                botao.addEventListener("mouseenter", () => {
                    botao.setAttribute("material", "color", "#365F7B");
                });
                botao.addEventListener("mouseleave", () => {
                    botao.setAttribute("material", "color", FUNDO_BOTAO);
                });
                botao.addEventListener("click", () => {
                    if (this.ativo && botao.isConnected) acao();
                });
            });
        },

        atualizarBotoes() {
            const extras = acoesLegenda.length || moduloAtual || carregando
                ? acoesLegenda
                : [["Iniciar roteiro", iniciarRoteiro]];
            const assinatura = JSON.stringify(extras.map(([rotulo]) => rotulo));
            if (assinatura === this.assinatura) return;
            this.assinatura = assinatura;

            this.montarBotoes(this.acoes, extras.map(([rotulo], i) => [
                rotulo, () => {
                    if (acoesLegenda.length) acoesLegenda[i]?.[1]();
                    else iniciarRoteiro();
                }
            ]), extras.length >= 4 ? 0.67 : 0.85);
        },

        desenharLegenda() {
            const topo = document.getElementById("legendaProgresso").textContent;
            const titulo = document.getElementById("legendaTitulo").textContent;
            const texto = carregando ? "Carregando cenário…" :
                document.getElementById("legendaTexto").textContent ||
                "Olhe para baixo para ver os controles.";
            const assinatura = JSON.stringify([topo, titulo, texto]);
            if (this.ultimaLegenda === assinatura) return;
            this.ultimaLegenda = assinatura;

            const ctx = this.contexto;
            const meio = this.placa.width / 2;
            ctx.clearRect(0, 0, this.placa.width, this.placa.height);
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.lineJoin = "round";
            ctx.lineWidth = 8;
            ctx.strokeStyle = "#111820";
            const linha = (valor, y, fonte, cor) => {
                ctx.font = fonte;
                ctx.fillStyle = cor;
                ctx.strokeText(valor, meio, y, this.placa.width - 64);
                ctx.fillText(valor, meio, y, this.placa.width - 64);
            };

            linha(topo, 44, "bold 34px Arial", "#9BF1FF");
            linha(titulo, 104, "bold 62px Arial", "#FFFFFF");

            ctx.font = "bold 46px Arial";
            let atual = "";
            const linhas = [];
            for (const palavra of texto.split(" ")) {
                const candidata = atual ? atual + " " + palavra : palavra;
                if (atual && ctx.measureText(candidata).width > this.placa.width - 64) {
                    linhas.push(atual);
                    atual = palavra;
                } else {
                    atual = candidata;
                }
            }
            if (atual) linhas.push(atual);
            linhas.forEach((valor, i) => linha(valor, 176 + i * 56, "bold 46px Arial", "#FFFFFF"));
            this.textura.needsUpdate = true;
        },

        caminhar(lado, frente) {
            if (carregando || !jogador.components["fisica-jogador"]?.obterModelo()) return;

            const seno = Math.sin(this.angulo);
            const cosseno = Math.cos(this.angulo);
            this.direcao.set(lado * cosseno - frente * seno, 0, -lado * seno - frente * cosseno);
            this.guiarComOlhar = frente > 0;
            this.tempoHorizontal = frente > 0 ? 8 : 1.25;
        },

        iniciarVoo(sentido) {
            if (carregando || !jogador.components["fisica-jogador"]?.obterModelo()) return;
            this.sentidoVertical = sentido;
            this.tempoVertical = 1.5;
        },

        moverVertical(fisica, deslocamento) {
            const p = jogador.object3D.position;
            const subindo = deslocamento > 0;
            if (!subindo && !fisica.voando) return false;

            this.vertical.set(0, subindo ? 1 : -1, 0);
            this.origemVertical.set(p.x, p.y + (subindo ? 1.65 : 0.20), p.z);
            const margem = subindo ? 0.10 : 0.225;
            const limite = fisica.detectar(this.origemVertical, this.vertical, Math.abs(deslocamento) + margem);
            if (limite) {
                if (!subindo) {
                    p.y = limite.point.y + 0.025;
                    fisica.prepararRegiao(false);
                }
                return false;
            }
            if (!fisica.voando) fisica.prepararRegiao(true);
            p.y += deslocamento;
            return true;
        },

        parar() {
            this.tempoHorizontal = 0;
            this.tempoVertical = 0;
        },

        girarJogador(angulo) {
            const rig = jogador.object3D;
            // Usa o visor como pivô para não deslocar quem saiu do centro físico da área de VR.
            this.deslocamentoVisor.copy(this.posicao).sub(rig.position);
            rig.position.add(this.deslocamentoVisor);
            rig.rotation.y += angulo;
            this.deslocamentoVisor.applyAxisAngle(this.eixoY, angulo);
            rig.position.sub(this.deslocamentoVisor);
            rig.updateMatrixWorld(true);
            this.angulo = null;
        },

        atualizarControlesQuest(sessao, fisica, dt, angulo) {
            let esquerdo;
            let direito;
            for (const fonte of sessao.inputSources) {
                if (fonte.gamepad?.mapping !== "xr-standard") continue;
                if (fonte.handedness === "left") esquerdo = fonte.gamepad;
                if (fonte.handedness === "right") direito = fonte.gamepad;
            }

            // No Meta Touch via WebXR, os analógicos usam os eixos 2 e 3.
            const lado = esquerdo?.axes[2] ?? 0;
            const frente = -(esquerdo?.axes[3] ?? 0);
            const intensidade = Math.hypot(lado, frente);
            const eixoGiro = direito?.axes[2] ?? 0;
            const parar = esquerdo?.buttons[4]?.pressed;
            const recentrar = Boolean(esquerdo?.buttons[5]?.pressed);
            const subir = Boolean(direito?.buttons[4]?.pressed);
            const descer = Boolean(direito?.buttons[5]?.pressed);

            if (parar) this.parar();
            if (recentrar && !this.recentrarPressionado) this.angulo = null;
            this.recentrarPressionado = recentrar;

            if (Math.abs(eixoGiro) < 0.3) this.giroTravado = false;
            if (Math.abs(eixoGiro) > 0.65 && !this.giroTravado) {
                this.giroTravado = true;
                this.tempoHorizontal = 0;
                this.girarJogador(-Math.sign(eixoGiro) * Math.PI / 6);
            }

            if (intensidade > ZONA_MORTA) {
                this.tempoHorizontal = 0;
                const passo = VELOCIDADE_VR * dt *
                    (Math.min(intensidade, 1) - ZONA_MORTA) / ((1 - ZONA_MORTA) * intensidade);
                const seno = Math.sin(angulo);
                const cosseno = Math.cos(angulo);
                fisica.moverEixo("x", (lado * cosseno - frente * seno) * passo);
                fisica.moverEixo("z", (-lado * seno - frente * cosseno) * passo);
            }
            if (subir || descer) {
                this.tempoVertical = 0;
                if (subir !== descer) this.moverVertical(fisica, (subir ? 1 : -1) * VELOCIDADE_VERTICAL * dt);
            }
        },

        tick(time, delta) {
            const ativo = document.body.classList.contains("modo-visor");
            if (ativo !== this.ativo) this.alternarVisor(ativo);
            if (!ativo) return;

            const visor = cameraAtiva();
            visor.matrixWorld.decompose(this.posicao, this.quaternion, this.escala);
            this.visor.object3D.position.copy(this.posicao);
            this.visor.object3D.quaternion.copy(this.quaternion);
            this.visor.object3D.updateMatrixWorld(true);

            this.frente.setFromMatrixColumn(visor.matrixWorld, 2).negate();
            const angulo = Math.atan2(-this.frente.x, -this.frente.z);
            if (this.angulo == null) this.angulo = angulo;
            const diferenca = Math.atan2(Math.sin(angulo - this.angulo), Math.cos(angulo - this.angulo));
            if (Math.abs(diferenca) > 0.68) this.angulo = angulo;

            this.menu.object3D.position.set(
                this.posicao.x - Math.sin(this.angulo) * 2.35,
                this.posicao.y - 1.48,
                this.posicao.z - Math.cos(this.angulo) * 2.35
            );
            this.menu.object3D.rotation.set(-0.45, this.angulo, 0, "YXZ");
            this.menu.object3D.updateMatrixWorld(true);
            this.atualizarBotoes();
            this.desenharLegenda();

            const fisica = jogador.components["fisica-jogador"];
            const sessao = cena.renderer?.xr?.getSession();
            if (sessao && sessao.visibilityState !== "visible") {
                this.parar();
                return;
            }
            if (!delta || carregando || !fisica?.obterModelo()) return;
            const dt = Math.min(delta / 1000, 0.05);
            if (sessao) this.atualizarControlesQuest(sessao, fisica, dt, angulo);

            if (this.tempoHorizontal > 0) {
                if (this.guiarComOlhar && this.frente.y > -0.32) {
                    this.direcao.set(this.frente.x, 0, this.frente.z).normalize();
                }
                fisica.moverEixo("x", this.direcao.x * VELOCIDADE_VR * dt);
                fisica.moverEixo("z", this.direcao.z * VELOCIDADE_VR * dt);
                this.tempoHorizontal -= dt;
            }
            if (this.tempoVertical > 0) {
                const movendo = this.moverVertical(fisica, this.sentidoVertical * VELOCIDADE_VERTICAL * dt);
                this.tempoVertical = movendo ? this.tempoVertical - dt : 0;
            }
        }
    });

    jogador.setAttribute("navegacao-vr", "");
})();
