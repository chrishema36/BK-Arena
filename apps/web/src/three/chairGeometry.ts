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

/**
 * Builds a realistic sculpted molded stadium seat facing local +Z:
 * - Central riser pedestal + stanchion
 * - Contoured ergonomic seat pan
 * - Angled curved backrest with upper shoulder taper
 * - Left & right armrest caps
 * Merged into a single BufferGeometry for 60fps InstancedMesh rendering.
 */
export function createSculptedChairGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // 1. Pedestal stanchion & riser foot
  const stanchion = new THREE.BoxGeometry(0.08, 0.24, 0.08);
  stanchion.translate(0, 0.12, -0.06);
  parts.push(stanchion);

  const foot = new THREE.BoxGeometry(0.18, 0.03, 0.16);
  foot.translate(0, 0.015, -0.06);
  parts.push(foot);

  // 2. Seat cushion pan (slightly sloped down at back)
  const seatPan = new THREE.BoxGeometry(0.41, 0.075, 0.35);
  seatPan.rotateX(-0.06);
  seatPan.translate(0, 0.25, 0.05);
  parts.push(seatPan);

  // Front rounded cushion lip
  const frontLip = new THREE.CylinderGeometry(0.036, 0.036, 0.41, 8);
  frontLip.rotateZ(Math.PI / 2);
  frontLip.translate(0, 0.242, 0.22);
  parts.push(frontLip);

  // 3. Ergonomic angled backrest
  const backrest = new THREE.BoxGeometry(0.41, 0.42, 0.065);
  backrest.rotateX(-0.14);
  backrest.translate(0, 0.47, -0.13);
  parts.push(backrest);

  // Top backrest headrest curve
  const topCap = new THREE.CylinderGeometry(0.032, 0.032, 0.39, 8);
  topCap.rotateZ(Math.PI / 2);
  topCap.translate(0, 0.675, -0.16);
  parts.push(topCap);

  // 4. Armrests (left & right)
  const armL = new THREE.BoxGeometry(0.045, 0.038, 0.26);
  armL.translate(-0.215, 0.38, 0.02);
  parts.push(armL);

  const armR = new THREE.BoxGeometry(0.045, 0.038, 0.26);
  armR.translate(0.215, 0.38, 0.02);
  parts.push(armR);

  return mergeNonIndexed(parts);
}
