import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createArenaSignTexture, createImigongoTextures } from './proceduralTextures';
import type { CameraStage } from '../stores/useArenaStore';

interface ArenaExteriorProps {
  cameraStage: CameraStage;
  activeSpaceId: string;
  lowPerf: boolean;
}

export function ArenaExterior({ cameraStage, activeSpaceId, lowPerf }: ArenaExteriorProps) {
  const roofGroupRef = useRef<THREE.Group>(null);
  const car1Ref = useRef<THREE.Mesh>(null);
  const car2Ref = useRef<THREE.Mesh>(null);
  const imigongoBacklightRef = useRef<THREE.MeshStandardMaterial>(null);

  const imigongo = useMemo(() => createImigongoTextures(), []);
  const signTex = useMemo(() => createArenaSignTexture('BK ARENA'), []);

  const showInteriorOpen =
    cameraStage === 'EXPLORE_BOWL' ||
    cameraStage === 'SEAT_MAP_OVERHEAD' ||
    cameraStage === 'SECTION_ZOOM' ||
    cameraStage === 'SEAT_VIEW';

  // Elliptical scale matching BK Arena real proportions (wider East-West, sleek oval drum)
  const scaleX = 1.24;
  const scaleZ = 0.96;

  // Colonade pillars around the ground podium
  const colonnadePillars = useMemo(() => {
    const count = 30;
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2;
      return {
        x: Math.cos(angle) * 40.5 * scaleX,
        z: Math.sin(angle) * 40.5 * scaleZ,
        angle,
      };
    });
  }, []);

  // Exterior glazed mullions
  const mullions = useMemo(() => {
    const count = 44;
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2;
      return {
        x: Math.cos(angle) * 38.6 * scaleX,
        z: Math.sin(angle) * 38.6 * scaleZ,
        rotY: -angle + Math.PI / 2,
      };
    });
  }, []);

  // Kigali city skyline & distant hills lights
  const cityLights = useMemo(() => {
    const pts: Array<{ x: number; y: number; z: number; h: number; w: number; warm: boolean }> = [];
    const total = lowPerf ? 70 : 140;
    for (let i = 0; i < total; i++) {
      const angle = (i / total) * Math.PI * 2 + (i % 7) * 0.04;
      const dist = 76 + ((i * 37) % 115);
      const isHill = dist > 130;
      pts.push({
        x: Math.cos(angle) * dist,
        y: isHill ? 4 + ((i * 11) % 14) : 0,
        z: Math.sin(angle) * dist,
        h: isHill ? 2.5 + (i % 4) : 4 + ((i * 13) % 18),
        w: isHill ? 3.5 : 3 + (i % 5),
        warm: i % 3 !== 0,
      });
    }
    return pts;
  }, [lowPerf]);

  // Plaza trees around KG 17 Ave
  const trees = useMemo(() => {
    return Array.from({ length: 24 }, (_, i) => {
      const angle = (i / 24) * Math.PI * 2 + 0.12;
      const r = 56 + (i % 2) * 5;
      return {
        x: Math.cos(angle) * r * 1.15,
        z: Math.sin(angle) * r * 0.95,
        scale: 0.85 + (i % 3) * 0.25,
      };
    });
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();

    // Smoothly lift & dissolve roof dome when flying into interior bowl / seat map
    if (roofGroupRef.current) {
      const targetY = showInteriorOpen ? 24 : 0;
      const targetScale = showInteriorOpen ? 0.001 : 1;
      roofGroupRef.current.position.y = THREE.MathUtils.lerp(
        roofGroupRef.current.position.y,
        targetY,
        Math.min(1, delta * 3.5)
      );
      const s = THREE.MathUtils.lerp(
        roofGroupRef.current.scale.y,
        targetScale,
        Math.min(1, delta * 4)
      );
      roofGroupRef.current.scale.set(1, s, 1);
      roofGroupRef.current.visible = s > 0.02;
    }

    // Subtle Imigongo night uplighting breath
    if (imigongoBacklightRef.current) {
      imigongoBacklightRef.current.emissiveIntensity =
        activeSpaceId === 'public-concourses' ? 2.3 : 1.45 + Math.sin(t * 0.9) * 0.15;
    }

    // Traffic light trails curving along KG 17 Ave perimeter loop
    if (car1Ref.current) {
      const a1 = t * 0.16;
      car1Ref.current.position.set(Math.cos(a1) * 73, 0.4, Math.sin(a1) * 58);
      car1Ref.current.rotation.y = -a1;
    }
    if (car2Ref.current) {
      const a2 = -t * 0.12 + 2.4;
      car2Ref.current.position.set(Math.cos(a2) * 77, 0.4, Math.sin(a2) * 62);
      car2Ref.current.rotation.y = -a2;
    }
  });

  const plazaHighlighted = cameraStage === 'EXPLORE_AREA' && activeSpaceId === 'plaza';

  return (
    <group>
      {/* Night Ground Plane & Kigali Terrain */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]} receiveShadow>
        <circleGeometry args={[280, 64]} />
        <meshStandardMaterial color="#050D1A" roughness={0.95} metalness={0.05} />
      </mesh>

      {/* Concentric Stone Plaza Platform (matches BK Arena stone rings in exterior-aerial.jpg) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} scale={[1.25, 0.98, 1]} receiveShadow>
        <ringGeometry args={[36, 56, 64]} />
        <meshStandardMaterial
          color={plazaHighlighted ? '#1C4B8C' : '#263042'}
          emissive={plazaHighlighted ? '#1457A6' : '#000000'}
          emissiveIntensity={plazaHighlighted ? 0.35 : 0}
          roughness={0.85}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} scale={[1.25, 0.98, 1]}>
        <ringGeometry args={[46, 48, 64]} />
        <meshStandardMaterial color="#3A475C" roughness={0.8} />
      </mesh>

      {/* Perimeter Road Loop (KG 17 Ave) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} scale={[1.24, 0.98, 1]}>
        <ringGeometry args={[57, 65, 64]} />
        <meshStandardMaterial color="#0C1524" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} scale={[1.24, 0.98, 1]}>
        <ringGeometry args={[60.8, 61.1, 64]} />
        <meshBasicMaterial color="#475569" transparent opacity={0.45} />
      </mesh>

      {/* Moving Night Traffic Headlights */}
      <mesh ref={car1Ref}>
        <boxGeometry args={[0.9, 0.5, 2.2]} />
        <meshBasicMaterial color="#F8FAFC" />
      </mesh>
      <mesh ref={car2Ref}>
        <boxGeometry args={[0.9, 0.5, 2.2]} />
        <meshBasicMaterial color="#E9B94B" />
      </mesh>

      {/* Plaza Street Lamps */}
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const x = Math.cos(a) * 53 * 1.2;
        const z = Math.sin(a) * 53 * 0.95;
        return (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, 2.8, 0]}>
              <cylinderGeometry args={[0.08, 0.12, 5.6, 6]} />
              <meshStandardMaterial color="#334155" metalness={0.6} />
            </mesh>
            <mesh position={[0, 5.65, 0]}>
              <sphereGeometry args={[0.28, 8, 8]} />
              <meshBasicMaterial color="#FDE68A" />
            </mesh>
          </group>
        );
      })}

      {/* Kigali Plaza & Park Trees */}
      {trees.map((tr, i) => (
        <group key={i} position={[tr.x, 0, tr.z]} scale={tr.scale}>
          <mesh position={[0, 1.4, 0]}>
            <cylinderGeometry args={[0.14, 0.22, 2.8, 6]} />
            <meshStandardMaterial color="#1E293B" />
          </mesh>
          <mesh position={[0, 3.2, 0]}>
            <dodecahedronGeometry args={[1.6, 0]} />
            <meshStandardMaterial color="#0F2D24" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Neighboring Amahoro Stadium Silhouette & Kigali Night Skyline */}
      <group position={[-125, 0, -45]}>
        <mesh position={[0, 4, 0]}>
          <cylinderGeometry args={[32, 34, 8, 32, 1, true]} />
          <meshStandardMaterial color="#0E1D33" side={THREE.DoubleSide} roughness={0.8} />
        </mesh>
        <mesh position={[0, 8.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[30, 1.6, 8, 32]} />
          <meshStandardMaterial color="#1457A6" emissive="#0B2E5E" emissiveIntensity={0.7} />
        </mesh>
      </group>

      {cityLights.map((b, i) => (
        <group key={i} position={[b.x, b.y, b.z]}>
          <mesh position={[0, b.h / 2, 0]}>
            <boxGeometry args={[b.w, b.h, b.w]} />
            <meshStandardMaterial color="#0A1628" roughness={0.9} />
          </mesh>
          <mesh position={[0, b.h * 0.72, b.w / 2 + 0.05]}>
            <planeGeometry args={[b.w * 0.65, b.h * 0.25]} />
            <meshBasicMaterial color={b.warm ? '#F5C451' : '#93C5FD'} transparent opacity={0.65} />
          </mesh>
        </group>
      ))}

      {/* ================================================================= */}
      {/* BK ARENA ARCHITECTURAL EXTERIOR SHELL (Yazgan Design Reference)  */}
      {/* ================================================================= */}
      <group scale={[scaleX, 1, scaleZ]}>
        {/* 1. Ground Concrete/Beige Podium Base & Colonnade Ring */}
        <mesh position={[0, 2.2, 0]} receiveShadow>
          <cylinderGeometry args={[38.5, 39.2, 4.4, 64, 1, true]} />
          <meshStandardMaterial color="#1E293B" roughness={0.7} side={THREE.DoubleSide} />
        </mesh>

        {/* Podium Colonnade Canopy Slab (+4.6m) */}
        <mesh position={[0, 4.6, 0]}>
          <cylinderGeometry args={[41.6, 41.6, 0.55, 64, 1, true]} />
          <meshStandardMaterial color="#B5A48B" roughness={0.5} metalness={0.15} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 4.88, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[38.2, 41.6, 64]} />
          <meshStandardMaterial color="#9C8C74" roughness={0.6} />
        </mesh>

        {/* Ground Colonnade Columns */}
        {colonnadePillars.map((p, idx) => (
          <mesh
            key={idx}
            position={[p.x / scaleX, 2.3, p.z / scaleZ]}
            castShadow={!lowPerf}
          >
            <cylinderGeometry args={[0.32, 0.34, 4.6, 10]} />
            <meshStandardMaterial color="#B8A992" roughness={0.55} />
          </mesh>
        ))}

        {/* Illuminated "BK ARENA" Front Entrance Sign (+Z face fronting KG 17 Ave Plaza) */}
        <group position={[0, 5.8, 41.2]}>
          <mesh position={[0, 0, -0.08]}>
            <boxGeometry args={[18, 2.8, 0.16]} />
            <meshStandardMaterial color="#0A192E" transparent opacity={0.4} />
          </mesh>
          <mesh>
            <planeGeometry args={[16.5, 3.1]} />
            <meshBasicMaterial map={signTex} transparent />
          </mesh>
          <pointLight color="#FFFFFF" intensity={18} distance={24} position={[0, 0, 2]} />
        </group>

        {/* 2. Middle Full-Height Glazed Curtain Wall (+4.8m to +10.8m) */}
        <mesh position={[0, 7.8, 0]}>
          <cylinderGeometry args={[38.6, 38.6, 6.0, 64, 1, true]} />
          <meshPhysicalMaterial
            color="#0B3B6B"
            emissive="#E9B94B"
            emissiveIntensity={0.16}
            transparent
            opacity={0.48}
            roughness={0.12}
            metalness={0.6}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Vertical Curtain Wall Mullions */}
        {mullions.map((m, idx) => (
          <mesh
            key={idx}
            position={[m.x / scaleX, 7.8, m.z / scaleZ]}
            rotation={[0, m.rotY, 0]}
          >
            <boxGeometry args={[0.14, 6.0, 0.22]} />
            <meshStandardMaterial color="#1E293B" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}

        {/* 3. Upper Perforated Imigongo Facade Crown (+10.8m to +17.0m) */}
        {/* Inner Terracotta/Copper-Brown Night Uplighting Diffuser — matches real arena (#C47A5A) */}
        <mesh position={[0, 13.9, 0]}>
          <cylinderGeometry args={[38.35, 38.35, 5.9, 64, 1, true]} />
          <meshStandardMaterial
            ref={imigongoBacklightRef}
            color="#C47A5A"
            emissive="#D4825A"
            emissiveIntensity={1.45}
            transparent
            opacity={0.78}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Outer Laser-Cut Perforated Terracotta Imigongo Screen */}
        <mesh position={[0, 13.9, 0]}>
          <cylinderGeometry args={[39.1, 39.1, 6.2, 72, 1, true]} />
          <meshStandardMaterial
            map={imigongo.map}
            alphaMap={imigongo.alphaMap}
            alphaTest={0.38}
            transparent
            metalness={0.35}
            roughness={0.52}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Top Parapet Coping Ring (+17.1m, dark grey RAL-7006) */}
        <mesh position={[0, 17.15, 0]}>
          <cylinderGeometry args={[39.3, 39.3, 0.6, 64, 1, true]} />
          <meshStandardMaterial color="#252C37" metalness={0.6} roughness={0.35} side={THREE.DoubleSide} />
        </mesh>

        {/* 4. Smooth Convex Dome Roof (Smoothly dissolves/lifts when entering interior bowl) */}
        <group ref={roofGroupRef}>
          {/* Convex metallic dome cap */}
          <mesh position={[0, 17.0, 0]} scale={[1, 0.16, 1]}>
            <sphereGeometry args={[39.1, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial
              color="#9B8B71"
              metalness={0.35}
              roughness={0.55}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Subtle radial standing-seam roof ribs */}
          {Array.from({ length: 24 }, (_, i) => (
            <mesh
              key={i}
              position={[0, 17.1, 0]}
              rotation={[0, (i / 24) * Math.PI * 2, 0]}
            >
              <boxGeometry args={[77.8, 0.12, 0.16]} />
              <meshStandardMaterial color="#6D614F" roughness={0.6} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}
