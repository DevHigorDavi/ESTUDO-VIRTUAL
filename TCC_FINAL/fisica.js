
AFRAME.registerComponent("fisica-jogador", {
    init: function () {
        this.keys = {};
        this.voando = true;
        this.velY = 0;
        this.noChao = false;
        this.raio = 0.3;

        this.mundo = document.getElementById("mundo");

        this.ray = new THREE.Raycaster();
        this.ray.firstHitOnly = true;
        this.direcao = new THREE.Vector3();
        this.origem = new THREE.Vector3();
        this.frente = new THREE.Vector3();
        this.lado = new THREE.Vector3();
        this.movimento = new THREE.Vector3();

        window.addEventListener("keydown", e => {
            if (["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName) ||
                (e.code === "Space" && ["BUTTON", "SUMMARY"].includes(e.target.tagName))) {
                return;
            }

            this.keys[e.code] = true;

            if (e.code === "Space") {
                e.preventDefault();
            }

            if (e.code === "KeyF" && !e.repeat) {
                this.alternarModo();
            }
        });

        window.addEventListener("keyup", e => {
            this.keys[e.code] = false;
        });

        window.addEventListener("blur", () => {
            this.keys = {};
        });

        this.criarInterface();
    },

    criarInterface: function () {
        const menu = document.querySelector("#interface details");

        const botao = document.createElement("button");
        botao.id = "alternarFisica";
        botao.onclick = () => this.alternarModo();

        menu.appendChild(botao);

        this.atualizarModo();
    },

    atualizarModo: function () {
        const botao = document.getElementById("alternarFisica");

        if (botao) {
            botao.textContent = this.voando
                ? "Modo: voo — ativar caminhada"
                : "Modo: caminhada — ativar voo";
        }

        document.getElementById("subir").disabled = !this.voando;
        document.getElementById("descer").disabled = !this.voando;
    },

    prepararRegiao: function (voando) {
        this.voando = voando;
        this.velY = 0;
        this.noChao = false;
        this.atualizarModo();
    },

    alternarModo: function () {
        this.prepararRegiao(!this.voando);
    },

    obterModelo: function () {
        const entidade = this.mundo.firstElementChild;

        return entidade
            ? entidade.getObject3D("mesh")
            : null;
    },

    detectar: function (origem, direcao, distancia) {
        const modelo = this.obterModelo();

        if (!modelo) return null;

        this.ray.set(origem, direcao);
        this.ray.near = 0.01;
        this.ray.far = distancia;

        const resultados = this.ray.intersectObject(
            modelo,
            true
        );

        return resultados.length
            ? resultados[0]
            : null;
    },

    moverEixo: function (eixo, quantidade) {
        if (Math.abs(quantidade) < 0.00001) return;

        const p = this.el.object3D.position;

        if (this.voando) {
            p[eixo] += quantidade;
            return;
        }

        this.direcao.set(0, 0, 0);
        this.direcao[eixo] = Math.sign(quantidade);

        const distancia =
            Math.abs(quantidade) + this.raio;

        this.origem.set(p.x, p.y + 1.35, p.z);
        if (this.detectar(this.origem, this.direcao, distancia)) return;

        this.origem.y = p.y + 0.25;
        const degrau = this.detectar(this.origem, this.direcao, distancia);
        if (degrau) {
            if (!this.noChao) return;

            this.origem.y = p.y + 2.6;
            if (this.detectar(this.origem, this.direcao, distancia)) return;
            // A margem da colisão mantém distância das paredes. Para subir um
            // bloco, aguarda o contato com o degrau antes de elevar o jogador.
            if (degrau.distance > Math.abs(quantidade) + 0.08) {
                p[eixo] += quantidade;
                return;
            }
            p.y += 1;
        }

        p[eixo] += quantidade;
    },

    aplicarGravidade: function (dt) {
        const p = this.el.object3D.position;

        if (
            this.keys.Space &&
            this.noChao
        ) {
            this.velY = 7.5;
            this.noChao = false;
        }

        this.velY -= 22 * dt;

        const deslocamento = this.velY * dt;

        if (deslocamento <= 0) {
            this.origem.set(
                p.x,
                p.y + 0.3,
                p.z
            );

            this.direcao.set(0, -1, 0);

            const chao = this.detectar(
                this.origem,
                this.direcao,
                0.38 + Math.abs(deslocamento)
            );

            if (chao) {
                p.y = chao.point.y + 0.025;
                this.velY = 0;
                this.noChao = true;
            } else {
                p.y += deslocamento;
                this.noChao = false;
            }
        } else {
            this.origem.set(
                p.x,
                p.y + 1.7,
                p.z
            );

            this.direcao.set(0, 1, 0);

            const teto = this.detectar(
                this.origem,
                this.direcao,
                deslocamento + 0.1
            );

            if (teto) {
                this.velY = 0;
            } else {
                p.y += deslocamento;
            }
        }

        if (p.y < -70) {
            p.y = 140;
            this.voando = true;
            this.velY = 0;
            this.atualizarModo();
        }
    },

    tick: function (time, delta) {
        if (!delta || !this.obterModelo()) return;

        const dt = Math.min(delta / 1000, 0.05);
        const p = this.el.object3D.position;

        const shift =
            this.keys.ShiftLeft ||
            this.keys.ShiftRight;

        const velocidade = this.voando
            ? 15
            : shift ? 7 : 4.3;

        this.frente.setFromMatrixColumn(cameraAtiva().matrixWorld, 2).negate();
        this.frente.y = 0;
        this.frente.normalize();

        this.lado.set(
            -this.frente.z,
            0,
            this.frente.x
        );

        this.movimento.set(0, 0, 0);

        if (this.keys.KeyW) {
            this.movimento.add(this.frente);
        }

        if (this.keys.KeyS) {
            this.movimento.sub(this.frente);
        }

        if (this.keys.KeyD) {
            this.movimento.add(this.lado);
        }

        if (this.keys.KeyA) {
            this.movimento.sub(this.lado);
        }

        if (this.movimento.lengthSq() > 0) {
            this.movimento.normalize();
            this.movimento.multiplyScalar(
                velocidade * dt
            );

            this.moverEixo("x", this.movimento.x);
            this.moverEixo("z", this.movimento.z);
        }

        if (this.voando) {
            if (this.keys.Space) {
                p.y += 15 * dt;
            }

            if (shift) {
                p.y -= 15 * dt;
            }
        } else {
            this.aplicarGravidade(dt);
        }

        document.getElementById("coordenadas").textContent =
            `X: ${p.x.toFixed(1)} | ` +
            `Y: ${p.y.toFixed(1)} | ` +
            `Z: ${p.z.toFixed(1)} | ` +
            `${this.voando ? "VOO" : "CAMINHADA"}`;
    }
});

function iniciarFisica() {
    const jogador = document.getElementById("jogador");

    if (!jogador.hasAttribute("fisica-jogador")) {
        jogador.setAttribute("fisica-jogador", "");
    }
}

iniciarFisica();
