import {
    DoubleSide,
    ExtrudeGeometry,
    Mesh,
    MeshLambertMaterial,
    MeshStandardMaterial,
    Path,
    Shape,
    ShapeGeometry,
    type Texture,
} from 'three';
import type { Fabric } from '$lib/pattern/cellPosition';

/** Space between the cells and the frame, in cells. */
const FABRIC_MARGIN = 0.5;

/** Number of parts of the edge of a circle. */
const CIRCLE_PARTS = 48;

/**
 * Gives the width of the frame, in cells. It is larger around a large pattern, so that it can always be seen.
 * @param fabric The fabric.
 * @returns The width.
 */
function getFrameWidth({ columns, rows }: Fabric): number {
    return 0.4 + Math.max(columns, rows) * 0.015;
}

/**
 * Gives the space taken around the cells by the edge of the fabric and the frame.
 * @param fabric The fabric.
 * @returns The space on each side, in cells.
 */
export function getFrameMargin(fabric: Fabric): number {
    return FABRIC_MARGIN + getFrameWidth(fabric);
}

/**
 * Traces the shape of the fabric.
 * @param path The path to complete.
 * @param fabric The fabric.
 * @param margin The space to add around the cells.
 * @returns The same path.
 */
function traceFabric<Outline extends Path>(path: Outline, { columns, rows, shape }: Fabric, margin: number): Outline {
    const right = columns / 2 + margin;
    const top = rows / 2 + margin;
    if (shape === 'circle') {
        path.absarc(0, 0, right, 0, Math.PI * 2, false);
    } else {
        path.moveTo(-right, -top).lineTo(right, -top).lineTo(right, top).lineTo(-right, top).closePath();
    }
    return path;
}

/**
 * The materials of the fabric, which stay the same when its size changes.
 * @property cloth The material of the fabric.
 * @property frame The material of the frame.
 */
export type FabricMaterials = {
    cloth: MeshStandardMaterial;
    frame: MeshLambertMaterial;
};

/**
 * Creates the materials of the fabric.
 * @param texture The texture of a cell.
 * @returns The materials. The color of the frame has to be set.
 */
export function createFabricMaterials(texture: Texture): FabricMaterials {
    return {
        cloth: new MeshStandardMaterial({ map: texture, roughness: 1, side: DoubleSide }),
        // It does not reflect the light, which would make a dark color look gray.
        frame: new MeshLambertMaterial(),
    };
}

/**
 * Creates the fabric and its frame.
 * @param fabric The fabric.
 * @param materials The materials of the fabric. The texture is moved to match the cells.
 * @returns The fabric, then the frame.
 */
export function createFabric(fabric: Fabric, materials: FabricMaterials): Mesh[] {
    // The texture starts at the center, which is in the middle of a cell when their number is odd.
    materials.cloth.map?.offset.set((fabric.columns / 2) % 1, (fabric.rows / 2) % 1);
    const cloth = new Mesh(
        new ShapeGeometry(traceFabric(new Shape(), fabric, FABRIC_MARGIN), CIRCLE_PARTS),
        materials.cloth,
    );
    cloth.receiveShadow = true;

    const width = getFrameWidth(fabric);
    const outline = traceFabric(new Shape(), fabric, FABRIC_MARGIN + width);
    outline.holes.push(traceFabric(new Path(), fabric, FABRIC_MARGIN));
    const bevel = width * 0.2;
    const frame = new Mesh(
        new ExtrudeGeometry(outline, {
            bevelSegments: 4,
            bevelSize: bevel,
            bevelThickness: bevel,
            curveSegments: CIRCLE_PARTS,
            depth: width * 0.8,
        }),
        materials.frame,
    );
    frame.position.z = -width * 0.4;
    frame.castShadow = true;
    return [cloth, frame];
}
