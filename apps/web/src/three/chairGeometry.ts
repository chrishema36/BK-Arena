import * as THREE from 'three';

function mergeNonIndexed(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIndexed = geometries.map((g) => (g.index ? g.toNonIndexed() : g));
  let totalVerts = 0;
  for (const g of nonIndexed) {
    totalVerts += g.attributes.position.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);

  let offset = 0;
  for (const g of nonIndexed) {
    const pos = g.attributes.position as THREE.BufferAttribute;
    let norm = g.attributes.normal as THREE.BufferAttribute | undefined;
    if (!norm) {
      g.computeVertexNormals();
      norm = g.attributes.normal as THREE.BufferAttribute;
    }
    positions.set(pos.array as Float32Array, offset * 3);
    normals.set(norm.array as Float32Array, offset * 3);
    offset += pos.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.computeBoundingSphere();
  return merged;
}

/* ────────────────────────────────────────────────────────────────────────────
 * BOWL SEAT — Royal blue stadium bucket seat
 * Compact curved backrest, fold-up pan, slim armrests. Faces local +Z.
 * ──────────────────────────────────────────────────────────────────────── */
export function createBowlSeatGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Pedestal stanchion & foot
  const stanchion = new THREE.BoxGeometry(0.07, 0.22, 0.07);
  stanchion.translate(0, 0.11, -0.07);
  parts.push(stanchion);

  const foot = new THREE.BoxGeometry(0.16, 0.028, 0.14);
  foot.translate(0, 0.014, -0.07);
  parts.push(foot);

  // Fold-up seat pan (slightly sloped)
  const seatPan = new THREE.BoxGeometry(0.40, 0.055, 0.33);
  seatPan.rotateX(-0.08);
  seatPan.translate(0, 0.24, 0.05);
  parts.push(seatPan);

  // Curved backrest (angled for lumbar)
  const backrest = new THREE.BoxGeometry(0.40, 0.38, 0.05);
  backrest.rotateX(-0.18);
  backrest.translate(0, 0.44, -0.14);
  parts.push(backrest);

  // Backrest top accent cap
  const topCap = new THREE.CylinderGeometry(0.028, 0.028, 0.38, 8);
  topCap.rotateZ(Math.PI / 2);
  topCap.translate(0, 0.625, -0.17);
  parts.push(topCap);

  // Slim armrests
  const armL = new THREE.BoxGeometry(0.038, 0.032, 0.24);
  armL.translate(-0.21, 0.36, 0.02);
  parts.push(armL);

  const armR = new THREE.BoxGeometry(0.038, 0.032, 0.24);
  armR.translate(0.21, 0.36, 0.02);
  parts.push(armR);

  return mergeNonIndexed(parts);
}

/* ────────────────────────────────────────────────────────────────────────────
 * VIP ARMCHAIR — Plush cognac/amber club chair
 * Wider pan, tall padded backrest with headrest wings, thick rounded arms.
 * ──────────────────────────────────────────────────────────────────────── */
export function createVipArmchairGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Wide pedestal base
  const base = new THREE.BoxGeometry(0.30, 0.10, 0.28);
  base.translate(0, 0.05, -0.02);
  parts.push(base);

  // Plush wide seat cushion (rounded via capsule)
  const cushion = new THREE.BoxGeometry(0.52, 0.10, 0.42);
  cushion.rotateX(-0.05);
  cushion.translate(0, 0.27, 0.04);
  parts.push(cushion);

  // Cushion front rounded lip
  const lip = new THREE.CylinderGeometry(0.05, 0.05, 0.52, 10);
  lip.rotateZ(Math.PI / 2);
  lip.translate(0, 0.255, 0.24);
  parts.push(lip);

  // Tall padded backrest
  const backrestLower = new THREE.BoxGeometry(0.52, 0.50, 0.10);
  backrestLower.rotateX(-0.12);
  backrestLower.translate(0, 0.55, -0.16);
  parts.push(backrestLower);

  // Headrest with side wings
  const headrest = new THREE.BoxGeometry(0.40, 0.16, 0.12);
  headrest.rotateX(-0.05);
  headrest.translate(0, 0.86, -0.19);
  parts.push(headrest);

  const wingL = new THREE.BoxGeometry(0.07, 0.22, 0.11);
  wingL.translate(-0.235, 0.80, -0.17);
  parts.push(wingL);

  const wingR = new THREE.BoxGeometry(0.07, 0.22, 0.11);
  wingR.translate(0.235, 0.80, -0.17);
  parts.push(wingR);

  // Thick rounded armrests
  const armL = new THREE.CapsuleGeometry(0.055, 0.34, 4, 8);
  armL.rotateX(Math.PI / 2);
  armL.translate(-0.29, 0.44, 0.02);
  parts.push(armL);

  const armR = new THREE.CapsuleGeometry(0.055, 0.34, 4, 8);
  armR.rotateX(Math.PI / 2);
  armR.translate(0.29, 0.44, 0.02);
  parts.push(armR);

  return mergeNonIndexed(parts);
}

/* ────────────────────────────────────────────────────────────────────────────
 * COURTSIDE CHAIR — Executive dark obsidian floor chair with gold trim
 * Low-profile wide seat, slim gold armrests, slight recline. Faces +Z.
 * ──────────────────────────────────────────────────────────────────────── */
export function createCourtsideChairGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Low wide platform base
  const base = new THREE.BoxGeometry(0.36, 0.05, 0.30);
  base.translate(0, 0.025, 0);
  parts.push(base);

  // Wide low seat cushion
  const seat = new THREE.BoxGeometry(0.50, 0.07, 0.40);
  seat.rotateX(-0.03);
  seat.translate(0, 0.10, 0.03);
  parts.push(seat);

  // Slightly reclined backrest (low executive)
  const backrest = new THREE.BoxGeometry(0.50, 0.34, 0.07);
  backrest.rotateX(-0.22);
  backrest.translate(0, 0.28, -0.12);
  parts.push(backrest);

  // Gold accent piping on backrest top
  const goldTrim = new THREE.CylinderGeometry(0.018, 0.018, 0.50, 8);
  goldTrim.rotateZ(Math.PI / 2);
  goldTrim.translate(0, 0.445, -0.15);
  parts.push(goldTrim);

  // Slim gold-trimmed armrests
  const armL = new THREE.BoxGeometry(0.035, 0.030, 0.30);
  armL.translate(-0.265, 0.22, 0.0);
  parts.push(armL);

  const armR = new THREE.BoxGeometry(0.035, 0.030, 0.30);
  armR.translate(0.265, 0.22, 0.0);
  parts.push(armR);

  return mergeNonIndexed(parts);
}

/* ────────────────────────────────────────────────────────────────────────────
 * LEGACY: Architectural corner fill chair (used by ArenaStructure corners)
 * ──────────────────────────────────────────────────────────────────────── */
export function createSculptedChairGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const stanchion = new THREE.BoxGeometry(0.08, 0.24, 0.08);
  stanchion.translate(0, 0.12, -0.06);
  parts.push(stanchion);

  const foot = new THREE.BoxGeometry(0.18, 0.03, 0.16);
  foot.translate(0, 0.015, -0.06);
  parts.push(foot);

  const seatPan = new THREE.BoxGeometry(0.41, 0.075, 0.35);
  seatPan.rotateX(-0.06);
  seatPan.translate(0, 0.25, 0.05);
  parts.push(seatPan);

  const frontLip = new THREE.CylinderGeometry(0.036, 0.036, 0.41, 8);
  frontLip.rotateZ(Math.PI / 2);
  frontLip.translate(0, 0.242, 0.22);
  parts.push(frontLip);

  const backrest = new THREE.BoxGeometry(0.41, 0.42, 0.065);
  backrest.rotateX(-0.14);
  backrest.translate(0, 0.47, -0.13);
  parts.push(backrest);

  const topCap = new THREE.CylinderGeometry(0.032, 0.032, 0.39, 8);
  topCap.rotateZ(Math.PI / 2);
  topCap.translate(0, 0.675, -0.16);
  parts.push(topCap);

  const armL = new THREE.BoxGeometry(0.045, 0.038, 0.26);
  armL.translate(-0.215, 0.38, 0.02);
  parts.push(armL);

  const armR = new THREE.BoxGeometry(0.045, 0.038, 0.26);
  armR.translate(0.215, 0.38, 0.02);
  parts.push(armR);

  return mergeNonIndexed(parts);
}
