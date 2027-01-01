import {
    InstancedBufferAttribute,
    InstancedBufferGeometry,
    Mesh,
    MeshDepthMaterial,
    MeshStandardMaterial,
    RGBADepthPacking,
    type Material,
    type Texture,
} from 'three';
import { createThreadGeometry, getDetail } from './createThreadGeometry';
import { groupThreads } from './groupThreads';
import type { Pattern } from '$lib/pattern/pattern';

/**
 * Makes a material move each copy of a thread to its cell.
 * @details Two numbers for each thread are much lighter than the whole matrix of an `InstancedMesh`.
 * @param material The material, which is modified.
 */
function moveCopies(material: Material): void {
    material.onBeforeCompile = shader => {
        shader.vertexShader = `attribute vec2 offset;\n${shader.vertexShader}`.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\ntransformed.xy += offset;',
        );
    };
}

/**
 * The materials of the threads.
 * @property depth The material used to compute the shadows.
 * @property surface The material that is seen.
 */
export type ThreadMaterials = {
    depth: MeshDepthMaterial;
    surface: MeshStandardMaterial;
};

/**
 * Creates the materials shared by all the threads.
 * @param texture The strands of the threads.
 * @returns The materials.
 */
export function createThreadMaterials(texture: Texture): ThreadMaterials {
    const surface = new MeshStandardMaterial({
        bumpMap: texture,
        bumpScale: 1.5,
        map: texture,
        roughness: 0.7,
        vertexColors: true,
    });
    const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
    moveCopies(surface);
    moveCopies(depth);
    return { depth, surface };
}

/**
 * Creates the threads of a pattern.
 * @param pattern The pattern.
 * @param materials The materials of the threads.
 * @returns An object for each shape of thread.
 */
export function createThreads(pattern: Pattern, { depth, surface }: ThreadMaterials): Mesh[] {
    const groups = groupThreads(pattern);
    const detail = getDetail(groups.reduce((total, { offsets }) => total + offsets.length / 2, 0));

    return groups.map(({ colors, kind, offsets }) => {
        const thread = createThreadGeometry(kind, detail);
        const geometry = new InstancedBufferGeometry();
        geometry.setIndex(thread.getIndex());
        for (const name of ['position', 'normal', 'uv']) {
            geometry.setAttribute(name, thread.getAttribute(name));
        }
        geometry.setAttribute('color', new InstancedBufferAttribute(colors, 3));
        geometry.setAttribute('offset', new InstancedBufferAttribute(offsets, 2));
        geometry.instanceCount = offsets.length / 2;

        const mesh = new Mesh(geometry, surface);
        mesh.customDepthMaterial = depth;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        // The size of the geometry is the one of a single thread, so it cannot tell if the copies are visible.
        mesh.frustumCulled = false;
        return mesh;
    });
}
