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
  const touchDragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });
  const targetCamPos = useRef(new THREE.Vector3(48, 25, 64));
  const targetLookAt = useRef(new THREE.Vector3(0, 7, 0));
  const isTransitioning = useRef(false);

  const {
    cameraStage,
    arenaConfig,
    activeSpaceId,
    seatMap,
    selectedSectionId,
    seatViewTarget,
  } = useArenaStore();

  const aspect = size.width / Math.max(size.height, 1);
  const isPortrait = aspect < 0.88;

  const selectedSection = useMemo(
    () => seatMap?.sections.find((s) => s.id === selectedSectionId) ?? null,
    [seatMap, selectedSectionId]
  );

  // Stop auto-transition immediately when user drags/zooms OrbitControls
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const onStart = () => {
      isTransitioning.current = false;
    };
    controls.addEventListener('start', onStart);
    return () => controls.removeEventListener('start', onStart);
  }, []);

  // Pointer & touch drag look-around listener during First-Person SEAT_VIEW
  useEffect(() => {
    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (cameraStage !== 'SEAT_VIEW') return;
      if (e.pointerType !== 'mouse') {
        touchDragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (cameraStage !== 'SEAT_VIEW') return;

      if (e.pointerType === 'mouse') {
        const rect = dom.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        pointerLook.current.x = THREE.MathUtils.clamp(nx, -1, 1);
        pointerLook.current.y = THREE.MathUtils.clamp(ny, -1, 1);
      } else if (touchDragRef.current.active) {
        const dx = (e.clientX - touchDragRef.current.lastX) / Math.max(size.width * 0.45, 120);
        const dy = (e.clientY - touchDragRef.current.lastY) / Math.max(size.height * 0.45, 120);
        touchDragRef.current.lastX = e.clientX;
        touchDragRef.current.lastY = e.clientY;
        pointerLook.current.x = THREE.MathUtils.clamp(pointerLook.current.x - dx * 1.4, -1, 1);
        pointerLook.current.y = THREE.MathUtils.clamp(pointerLook.current.y - dy * 1.4, -1, 1);
      }
    };

    const onPointerUp = () => {
      touchDragRef.current.active = false;
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [gl, cameraStage, size.width, size.height]);

  // Adjust responsive FOV cleanly so portrait phones see the full oval bowl overhead
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const targetFov =
      cameraStage === 'SEAT_MAP_OVERHEAD' && isPortrait
        ? 58
        : cameraStage === 'SEAT_VIEW'
        ? 52
        : 46;
    if (Math.abs(cam.fov - targetFov) > 0.1) {
      cam.fov = targetFov;
      cam.updateProjectionMatrix();
    }
  }, [camera, cameraStage, isPortrait]);

  // Compute destination camera pose whenever stage / target changes
  useEffect(() => {
    if (cameraStage === 'HERO_AERIAL') {
      targetCamPos.current.set(isPortrait ? 58 : 48, isPortrait ? 30 : 25, isPortrait ? 78 : 64);
      targetLookAt.current.set(0, 7, 0);
      isTransitioning.current = true;
    } else if (cameraStage === 'EXPLORE_BOWL') {
      targetCamPos.current.set(isPortrait ? 44 : 34, isPortrait ? 30 : 24, isPortrait ? 50 : 38);
      targetLookAt.current.set(0, 3.0, 0);
      isTransitioning.current = true;
    } else if (cameraStage === 'EXPLORE_AREA') {
      const space = BK_ARENA_SPACES.find((s) => s.id === activeSpaceId) ?? BK_ARENA_SPACES[0];
      const [px, py, pz] = space.cameraPosition;
      const pullBack = isPortrait ? 1.24 : 1.0;
      targetCamPos.current.set(px * pullBack, py * (isPortrait ? 1.1 : 1), pz * pullBack);
      targetLookAt.current.set(...space.cameraTarget);
      isTransitioning.current = true;
    } else if (cameraStage === 'SEAT_MAP_OVERHEAD') {
      if (isPortrait) {
        // Mobile: slightly angled perspective overhead — shows depth and bowl shape
        targetCamPos.current.set(0, 72, 28);
        targetLookAt.current.set(0, 0, -4);
      } else {
        // Desktop: cinematic angled top-down — like Halden/real arena ticketing sites
        // Not dead-flat: ~65° pitch so bowl depth, rows, and tiers all read clearly
        targetCamPos.current.set(0, 68, 32);
        targetLookAt.current.set(0, 0, -6);
      }
      isTransitioning.current = true;
    } else if (cameraStage === 'SECTION_ZOOM' && selectedSection) {
      const cos = Math.cos(selectedSection.rotationY);
      const sin = Math.sin(selectedSection.rotationY);
      const isFloor = selectedSection.tier === 'FLOOR';
      const isCourtside = selectedSection.tier === 'COURTSIDE';
      const isVip = selectedSection.tier === 'VIP';
      // Close enough to see individual chairs clearly, far enough to show full section + court
      const distBase = isFloor ? 11.5 : isCourtside ? 9.2 : isVip ? 10.5 : 14.5;
      const dist = isPortrait ? distBase * 1.28 : distBase;
      const elev = isFloor ? 8.5 : isCourtside ? 4.0 : isVip ? 3.5 : 6.5;

      const cx = selectedSection.posX + sin * dist;
      const cy = selectedSection.posY + elev;
      const cz = selectedSection.posZ + cos * dist;
      targetCamPos.current.set(cx, cy, cz);
      targetLookAt.current.set(
        selectedSection.posX - sin * (isCourtside ? 0.2 : 1.2),
        selectedSection.posY + (isVip ? 0.9 : 1.5),
        selectedSection.posZ - cos * (isCourtside ? 0.2 : 1.2)
      );
      isTransitioning.current = true;
    } else if (cameraStage === 'SEAT_VIEW' && seatViewTarget) {
      const seatPos = computeSeatWorldPosition(seatViewTarget.section, seatViewTarget.seat);
      const fwdX = Math.sin(seatViewTarget.section.rotationY);
      const fwdZ = Math.cos(seatViewTarget.section.rotationY);
      // True seated eye level: ~0.68 above the seat pan, 0.30 behind the headrest edge
      // so the foreground chair headrest & shoulders frame the bottom of the view
      targetCamPos.current.set(
        seatPos.x - fwdX * 0.30,
        seatPos.y + 0.68,
        seatPos.z - fwdZ * 0.30
      );
      if (arenaConfig === 'CONCERT' || arenaConfig === 'CONFERENCE') {
        targetLookAt.current.set(14, 2.6, 0);
      } else {
        // Aim at hoop/rim height so the court, hoops & jumbotron all read
        targetLookAt.current.set(0, 1.9, 0);
      }
      pointerLook.current = { x: 0, y: 0 };
      isTransitioning.current = true;
    }
  }, [
    cameraStage,
    arenaConfig,
    activeSpaceId,
    selectedSection,
    seatViewTarget,
    isPortrait,
    aspect,
  ]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);

    if (cameraStage === 'HERO_AERIAL') {
      const t = clock.getElapsedTime() * 0.075;
      const radius = isPortrait ? 82 : 68;
      const x = Math.sin(t) * radius;
      const z = Math.cos(t) * radius;
      const y = (isPortrait ? 28 : 23) + Math.sin(t * 1.4) * 3.0;
      camera.position.lerp(new THREE.Vector3(x, y, z), dt * 1.8);
      camera.lookAt(0, 7.0, 0);
      return;
    }

    if (cameraStage === 'SEAT_VIEW' && seatViewTarget) {
      camera.position.lerp(targetCamPos.current, dt * 4.8);

      const focusCenter =
        arenaConfig === 'CONCERT' || arenaConfig === 'CONFERENCE'
          ? new THREE.Vector3(14, 2.6, 0)
          : new THREE.Vector3(0, 1.9, 0);

      const baseDir = focusCenter.sub(targetCamPos.current).normalize();
      const right = new THREE.Vector3()
        .crossVectors(baseDir, new THREE.Vector3(0, 1, 0))
        .normalize();
      const up = new THREE.Vector3(0, 1, 0);

      const lookTarget = targetCamPos.current
        .clone()
        .add(baseDir.multiplyScalar(22))
        .add(right.multiplyScalar(pointerLook.current.x * 15))
        .add(up.multiplyScalar(-pointerLook.current.y * 8.0 + 0.5));

      camera.lookAt(lookTarget);
      return;
    }

    if (controlsRef.current) {
      if (isTransitioning.current) {
        camera.position.lerp(targetCamPos.current, dt * 4.2);
        controlsRef.current.target.lerp(targetLookAt.current, dt * 4.6);

        if (
          camera.position.distanceTo(targetCamPos.current) < 0.08 &&
          controlsRef.current.target.distanceTo(targetLookAt.current) < 0.08
        ) {
          isTransitioning.current = false;
        }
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
      minDistance={3}
      maxDistance={165}
      maxPolarAngle={cameraStage === 'SEAT_MAP_OVERHEAD' ? Math.PI * 0.38 : Math.PI * 0.48}
      enableRotate={cameraStage !== 'SEAT_MAP_OVERHEAD'}
    />
  );
}
