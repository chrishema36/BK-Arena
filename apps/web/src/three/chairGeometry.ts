import * as THREE from 'three';

function mergeNonIndexed(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIndexed = geometries.map((g) => (g.index ? g.toNonIndexed() : g));
  let totalVerts = 0;
  for (const g of nonIndexed) totalVerts += g.attributes.position.count;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);

  let offset = 0;
  for (const g of nonIndexed) {
    const pos = g.attributes.position as THREE.BufferAttribute;
    let norm = g.attributes.normal as THREE.BufferAttribute | undefined;
    if (!norm) { g.computeVertexNormals(); norm = g.attributes.normal as THREE.BufferAttribute; }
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

/* ─────────────────────────────────────────────────────────────────────────
 * BOWL SEAT — Accurate compact molded plastic stadium seat
 * Matches real BK Arena / Kigali Arena chairs:
 *   - Central steel pedestal stanchion with wide foot plate
 *   - Flat fold-up seat pan (no recline when folded)
 *   - Shallow curved backrest with slight recline (~15°)
 *   - NO armrests on regular bowl seats (matches photo exactly)
 *   - Rounded front lip on seat pan
 * Faces local +Z (toward the court).
 * ───────────────────────────────────────────────────────────────────────── */
export function createBowlSeatGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Central pedestal stanchion
  const stanchion = new THREE.CylinderGeometry(0.034, 0.038, 0.26, 8);
  stanchion.translate(0, 0.13, -0.04);
  parts.push(stanchion);

  // Foot plate (wide, flat)
  const foot = new THREE.BoxGeometry(0.22, 0.025, 0.18);
  foot.translate(0, 0.012, -0.04);
  parts.push(foot);

  // Seat pan — compact, slightly wider than deep
  const seatPan = new THREE.BoxGeometry(0.42, 0.048, 0.32);
  seatPan.rotateX(-0.05); // very slight forward tilt
  seatPan.translate(0, 0.26, 0.04);
  parts.push(seatPan);

  // Front rounded lip of seat pan
  const frontLip = new THREE.CylinderGeometry(0.028, 0.028, 0.42, 10);
  frontLip.rotateZ(Math.PI / 2);
  frontLip.translate(0, 0.248, 0.20);
  parts.push(frontLip);

  // Backrest — shallow, slightly reclined (~15°), curved face
  const backrest = new THREE.BoxGeometry(0.42, 0.36, 0.052);
  backrest.rotateX(-0.26); // ~15° recline
  backrest.translate(0, 0.43, -0.13);
  parts.push(backrest);

  // Top backrest rail (rounded cylinder cap — the visible top edge in photos)
  const topRail = new THREE.CylinderGeometry(0.026, 0.026, 0.42, 10);
  topRail.rotateZ(Math.PI / 2);
  topRail.translate(0, 0.60, -0.155);
  parts.push(topRail);

  // Side stiffeners connecting backrest to stanchion
  const sideL = new THREE.BoxGeometry(0.022, 0.18, 0.08);
  sideL.translate(-0.21, 0.32, -0.06);
  parts.push(sideL);

  const sideR = new THREE.BoxGeometry(0.022, 0.18, 0.08);
  sideR.translate(0.21, 0.32, -0.06);
  parts.push(sideR);

  return mergeNonIndexed(parts);
}

/* ─────────────────────────────────────────────────────────────────────────
 * VIP ARMCHAIR — Upholstered club/hospitality seat
 * Distinguished by wider pan, tall padded backrest, prominent armrests
 * ───────────────────────────────────────────────────────────────────────── */
export function createVipArmchairGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Wider pedestal base
  const base = new THREE.BoxGeometry(0.52, 0.08, 0.36);
  base.translate(0, 0.04, 0);
  parts.push(base);

  // Plush seat cushion — wider & deeper than bowl seat
  const cushion = new THREE.BoxGeometry(0.52, 0.09, 0.42);
  cushion.rotateX(-0.04);
  cushion.translate(0, 0.25, 0.04);
  parts.push(cushion);

  // Rounded front edge of cushion
  const frontLip = new THREE.CylinderGeometry(0.046, 0.046, 0.52, 10);
  frontLip.rotateZ(Math.PI / 2);
  frontLip.translate(0, 0.238, 0.25);
  parts.push(frontLip);

  // Tall padded backrest
  const backrest = new THREE.BoxGeometry(0.50, 0.52, 0.09);
  backrest.rotateX(-0.14);
  backrest.translate(0, 0.56, -0.17);
  parts.push(backrest);

  // Headrest bump at top of backrest
  const headrest = new THREE.BoxGeometry(0.36, 0.14, 0.11);
  headrest.translate(0, 0.84, -0.20);
  parts.push(headrest);

  // Thick padded armrests — the key VIP distinguisher
  const armL = new THREE.BoxGeometry(0.072, 0.052, 0.38);
  armL.translate(-0.286, 0.38, 0.0);
  parts.push(armL);
  const armCapL = new THREE.CylinderGeometry(0.036, 0.036, 0.072, 8);
  armCapL.rotateZ(Math.PI / 2);
  armCapL.translate(-0.286, 0.38, -0.19);
  parts.push(armCapL);

  const armR = new THREE.BoxGeometry(0.072, 0.052, 0.38);
  armR.translate(0.286, 0.38, 0.0);
  parts.push(armR);
  const armCapR = new THREE.CylinderGeometry(0.036, 0.036, 0.072, 8);
  armCapR.rotateZ(Math.PI / 2);
  armCapR.translate(0.286, 0.38, -0.19);
  parts.push(armCapR);

  return mergeNonIndexed(parts);
}

/* ─────────────────────────────────────────────────────────────────────────
 * COURTSIDE CHAIR — Simple dark folding chair on the court apron
 * Matches real arena: simple dark folding chair with thin legs
 * ───────────────────────────────────────────────────────────────────────── */
export function createCourtsideChairGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Thin seat pad
  const seat = new THREE.BoxGeometry(0.42, 0.040, 0.36);
  seat.translate(0, 0.46, 0.02);
  parts.push(seat);

  // Simple flat backrest
  const back = new THREE.BoxGeometry(0.42, 0.34, 0.038);
  back.rotateX(-0.12);
  back.translate(0, 0.65, -0.10);
  parts.push(back);

  // 4 thin metal legs
  const legPositions: [number, number, number][] = [
    [-0.16, 0.23, 0.14], [0.16, 0.23, 0.14],
    [-0.16, 0.23, -0.14], [0.16, 0.23, -0.14],
  ];
  for (const [x, y, z] of legPositions) {
    const leg = new THREE.CylinderGeometry(0.012, 0.012, 0.46, 6);
    leg.translate(x, y, z);
    parts.push(leg);
  }

  // Thin cross-bar between front legs
  const bar = new THREE.BoxGeometry(0.32, 0.016, 0.016);
  bar.translate(0, 0.12, 0.14);
  parts.push(bar);

  return mergeNonIndexed(parts);
}

/* ─────────────────────────────────────────────────────────────────────────
 * CORNER FILL — Used by ArenaStructure architectural corner seats
 * ───────────────────────────────────────────────────────────────────────── */
export function createSculptedChairGeometry(): THREE.BufferGeometry {
  return createBowlSeatGeometry();
}
