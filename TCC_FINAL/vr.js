const TEMPO_OLHAR_VR = 700;

function cameraAtiva() {
    const xr = cena.renderer?.xr;
    const visor = xr?.isPresenting ? xr.getCamera() : cena.camera;
    if (!xr?.isPresenting) visor.updateWorldMatrix(true, false);
    return visor;
}

(function () {
    let renderOriginal;
    let suporteWebXR = false;
    let cardboardAtivo = false;

    const botao = document.createElement("button");
    botao.type = "button";
    botao.textContent = "Entrar no VR";
    document.getElementById("interface").appendChild(botao);

    const sair = document.createElement("button");
    sair.type = "button";
    sair.textContent = "Sair do VR";
    sair.hidden = true;
    sair.style.cssText = "position:fixed;top:8px;right:8px;width:auto;z-index:999";
    document.body.appendChild(sair);

    // A entrada nativa usa o compositor do headset. O celular usa a visão dividida.
    navigator.xr?.isSessionSupported("immersive-vr").then(suportado => {
        suporteWebXR = suportado;
    }).catch(() => {});

    function atualizarModo() {
        const ativo = cardboardAtivo || cena.is("vr-mode");
        document.body.classList.toggle("modo-visor", ativo);
        sair.hidden = !cardboardAtivo;
    }

    async function entrarCardboard() {
        if (typeof DeviceOrientationEvent !== "undefined" &&
            typeof DeviceOrientationEvent.requestPermission === "function") {
            try {
                await DeviceOrientationEvent.requestPermission();
            } catch (erro) {
                console.warn(erro);
            }
        }

        try {
            await document.documentElement.requestFullscreen?.();
            await screen.orientation?.lock?.("landscape");
        } catch {
            // O modo estéreo também funciona com a orientação ajustada manualmente.
        }

        const renderer = cena.renderer;
        const stereo = new THREE.StereoCamera();
        const tamanho = new THREE.Vector2();
        stereo.aspect = 0.5;
        renderOriginal = renderer.render;

        renderer.render = function (mundo3D, cam) {
            if (!cam.isPerspectiveCamera) return renderOriginal.call(this, mundo3D, cam);

            mundo3D.updateMatrixWorld(true);
            cam.updateWorldMatrix(true, false);
            stereo.update(cam);
            renderer.getSize(tamanho);
            const metade = Math.floor(tamanho.x / 2);

            renderer.setScissorTest(false);
            renderer.clear();
            renderer.setScissorTest(true);
            renderer.setScissor(0, 0, metade, tamanho.y);
            renderer.setViewport(0, 0, metade, tamanho.y);
            renderOriginal.call(this, mundo3D, stereo.cameraL);
            renderer.setScissor(metade, 0, tamanho.x - metade, tamanho.y);
            renderer.setViewport(metade, 0, tamanho.x - metade, tamanho.y);
            renderOriginal.call(this, mundo3D, stereo.cameraR);
            renderer.setScissorTest(false);
            renderer.setViewport(0, 0, tamanho.x, tamanho.y);
        };

        camera.setAttribute("look-controls", "pointerLockEnabled", false);
        cardboardAtivo = true;
        atualizarModo();
    }

    function sairVR() {
        if (cena.is("vr-mode")) {
            cena.exitVR();
            return;
        }
        if (!cardboardAtivo) return;

        cardboardAtivo = false;
        pararNarracao();
        cena.renderer.render = renderOriginal;
        camera.setAttribute("look-controls", "pointerLockEnabled", true);
        screen.orientation?.unlock?.();
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        atualizarModo();
    }

    botao.onclick = async () => {
        if (!cena.renderer || cardboardAtivo || cena.is("vr-mode")) return;
        botao.disabled = true;
        liberarAudioNarracao();
        try {
            if (suporteWebXR) await cena.enterVR();
            else await entrarCardboard();
        } catch (erro) {
            status.textContent = "Não foi possível entrar no VR. Tente novamente.";
            console.warn(erro);
        } finally {
            botao.disabled = false;
        }
    };

    cena.addEventListener("enter-vr", atualizarModo);
    cena.addEventListener("exit-vr", () => {
        pararNarracao();
        atualizarModo();
    });
    cena.addEventListener("sair-do-visor", sairVR);
    sair.onclick = sairVR;
    document.addEventListener("fullscreenchange", () => {
        if (cardboardAtivo && !document.fullscreenElement) sairVR();
    });
})();
