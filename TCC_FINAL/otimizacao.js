(async function () {
    try {
        const BVH = await import(
            "https://cdn.jsdelivr.net/npm/three-mesh-bvh@0.9.1/build/index.module.js/+esm"
        );

        THREE.BufferGeometry.prototype.computeBoundsTree =
            BVH.computeBoundsTree;

        THREE.BufferGeometry.prototype.disposeBoundsTree =
            BVH.disposeBoundsTree;

        THREE.Mesh.prototype.raycast =
            BVH.acceleratedRaycast;

        const mundo = document.getElementById("mundo");

        function otimizarModelo() {
            const inicio = performance.now();
            let total = 0;

            mundo.object3D.traverse(obj => {
                if (
                    obj.isMesh &&
                    obj.geometry &&
                    !obj.geometry.boundsTree
                ) {
                    obj.geometry.computeBoundsTree({
                        strategy: BVH.CENTER
                    });

                    total++;
                }
            });

            console.log(
                "Geometrias otimizadas:", total,
                "| Tempo:",
                ((performance.now() - inicio) / 1000).toFixed(2),
                "segundos"
            );
        }

        mundo.addEventListener(
            "model-loaded",
            otimizarModelo
        );

        otimizarModelo();

        console.log("Otimização BVH ativada!");

    } catch (erro) {
        console.error("Erro na otimização:", erro);
    }
})();