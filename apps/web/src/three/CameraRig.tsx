import { useEffect, useMemo, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { BK_ARENA_SPACES } from '@bk-arena/shared';
import { useArenaStore } from '../stores/useArenaStore';
import { computeSeatWorldPosition } from './ArenaSeating3D';

export function CameraRig() {
  const { camera, gl, size } = useThree();
  const controlsRef = useRef<any>(null);
  const pointerLook = useRef({ x: 0, y: 0 });
  const targetCamPos = useRef(new THREE.Vector3(46, 26, 62));
  const targetLookAt = useRef(new THREE.Vector3(0, 6, 0));
  const isTransitioning = useRef(false);

  const {
    cameraStage,
    activeSpaceId,
    seatMap,
    selectedSectionId,
    seatViewTarget,
  } = useArenaStore();

  const isPortraitMobile = size.width < 680 && size.height > size.width;

  const selectedSection = useMemo(
    () => seatMap?.sections.find((s) => s.id === selectedSectionId) ?? null,
    [seatMap, selectedSectionId]
  );

  // Pointer look-around listener during First-Person SEAT_VIEW
  useEffect(() => {
    const dom = gl.domElement;
    const onPointerMove = (e: PointerEvent) => {
      if (cameraStage !== 'SEAT_VIEW') return;
      const rect = dom.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pointerLook.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerLook.current.y = THREE.MathUtils.clamp(ny, -1, 1);
    };
    dom.addEventListener('pointermove', onPointerMove);
    return () => dom.removeEventListener('pointermove', onPointerMove);
  }, [gl, cameraStage]);

  // Compute destination camera pose whenever stage / target changes
  useEffect(() => {
    if (cameraStage === 'HERO_AERIAL') {
      targetCamPos.current.set(48, 25, 64);
      targetLookAt.current.set(0, 7, 0);
      isTransitioning.current = true;
    } else if (cameraStage === 'EXPLORE_BOWL') {
      targetCamPos.current.set(34, 24, 38);
      targetLookAt.current.set(0, 3.0, 0);
      isTransitioning.current = true;
    } else if (cameraStage === 'EXPLORE_AREA') {
      const space = BK_ARENA_SPACES.find((s) => s.id === activeSpaceId) ?? BK_ARENA_SPACES[0];
      targetCamPos.current.set(...space.cameraPosition);
      targetLookAt.current.set(...space.cameraTarget);
      isTransitioning.current = true;
    } else if (cameraStage === 'SEAT_MAP_OVERHEAD') {
      // Portrait mobile rotates overhead view 90° so the arena fits vertically just like the spec
      if (isPortraitMobile) {
        targetCamPos.current.set(-6, 86, 0.01);
        targetLookAt.current.set(0, 1, 0);
      } else {
        targetCamPos.current.set(0, 62, 16);
        targetLookAt.current.set(0, 1.5, 0);
      }
      isTransitioning.current = true;
    } else if (cameraStage === 'SECTION_ZOOM' && selectedSection) {
      const cos = Math.cos(selectedSection.rotationY);
      const sin = Math.sin(selectedSection.rotationY);
      const dist = selectedSection.tier === 'FLOOR' ? 11 : 13.5;
      const cx = selectedSection.posX + sin * dist;
      const cy = selectedSection.posY + (selectedSection.tier === 'FLOOR' ? 8.5 : 5.2);
      const cz = selectedSection.posZ + cos * dist;
      targetCamPos.current.set(cx, cy, cz);
      targetLookAt.current.set(selectedSection.posX, selectedSection.posY + 1.4, selectedSection.posZ);
      isTransitioning.current = true;
    } else if (cameraStage === 'SEAT_VIEW' && seatViewTarget) {
      const eyePos = computeSeatWorldPosition(seatViewTarget.section, seatViewTarget.seat);
      eyePos.y += 1.2;
      targetCamPos.current.copy(eyePos);
      targetLookAt.current.set(0, 2.2, 0);
      pointerLook.current = { x: 0, y: 0 };
      isTransitioning.current = true;
    }

    const timer = setTimeout(() => {
      isTransitioning.current = false;
    }, 1500);
    return () => clearTimeout(timer);
  }, [cameraStage, activeSpaceId, selectedSection, seatViewTarget, isPortraitMobile]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);

    if (cameraStage === 'HERO_AERIAL') {
      // Smooth continuous slow aerial orbit around BK Arena at night
      const t = clock.getElapsedTime() * 0.08;
      const radius = 68;
      const x = Math.sin(t) * radius;
      const z = Math.cos(t) * radius;
      const y = 23 + Math.sin(t * 1.4) * 3.2;
      camera.position.lerp(new THREE.Vector3(x, y, z), dt * 1.8);
      camera.lookAt(0, 7.2, 0);
      return;
    }

    if (cameraStage === 'SEAT_VIEW' && seatViewTarget) {
      camera.position.lerp(targetCamPos.current, dt * 4.5);

      // Interactive look-around around the court/stage center
      const baseDir = new THREE.Vector3(0, 2.2, 0).sub(targetCamPos.current).normalize();
      const right = new THREE.Vector3().crossVectors(baseDir, new THREE.Vector3(0, 1, 0)).normalize();
      const up = new THREE.Vector3(0, 1, 0);

      const lookTarget = targetCamPos.current
        .clone()
        .add(baseDir.multiplyScalar(22))
        .add(right.multiplyScalar(pointerLook.current.x * 12))
        .add(up.multiplyScalar(-pointerLook.current.y * 6.5));

      camera.lookAt(lookTarget);
      return;
    }

    // For OrbitControls modes: glide during transitions, then hand smooth control to user
    if (controlsRef.current) {
      if (isTransitioning.current) {
        camera.position.lerp(targetCamPos.current, dt * 3.8);
        controlsRef.current.target.lerp(targetLookAt.current, dt * 4.2);
      }
      controlsRef.current.update();
    }
  });

  const orbitEnabled =
    cameraStage === 'EXPLORE_BOWL' ||
    cameraStage === 'EXPLORE_AREA' ||
    cameraStage === 'SEAT_MAP_OVERHEAD' ||
    cameraStage === 'SECTION_ZOOM';

  return (
    <OrbitControls
      ref={controlsRef}
      enabled={orbitEnabled}
      enableDamping
      dampingFactor={0.08}
      minDistance={8}
      maxDistance={95}
      maxPolarAngle={Math.PI * 0.48}
      enableRotate={cameraStage !== 'SEAT_MAP_OVERHEAD'}
    />
  );
}
