import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ArenaLayoutType } from '@bk-arena/shared';
import {
  createBasketballCourtTexture,
  createLedRibbonTexture,
  createVolleyballCourtTexture,
} from './proceduralTextures';
import type { SponsorLedDto } from '../types';

interface ArenaFloorConfigProps {
  arenaConfig: ArenaLayoutType;
  playCourtAnimation: boolean;
  sponsors: SponsorLedDto[];
  lowPerf: boolean;
}

function BasketballHoop({ x, rotY }: { x: number; rotY: number }) {
  return (
    <group position={[x, 0.1, 0]} rotation={[0, rotY, 0]}>
      {/* Padded hydraulic stanchion base */}
      <mesh position={[-1.4, 0.55, 0]}>
        <boxGeometry args={[1.6, 1.1, 1.05]} />
        <meshStandardMaterial color="#0D3B7A" roughness={0.4} metalness={0.15} />
      </mesh>
      {/* Angled support boom */}
      <mesh position={[-0.7, 2.0, 0]} rotation={[0, 0, -0.45]}>
        <boxGeometry args={[0.24, 3.0, 0.24]} />
        <meshStandardMaterial color="#0F172A" metalness={0.75} roughness={0.3} />
      </mesh>
      {/* Tempered Glass Backboard */}
      <mesh position={[0, 3.25, 0]}>
        <boxGeometry args={[0.07, 1.05, 1.8]} />
        <meshPhysicalMaterial
          color="#E2E8F0"
          transparent
          opacity={0.42}
          roughness={0.08}
          metalness={0.25}
        />
      </mesh>
      {/* White shooter square frame */}
      <mesh position={[0.045, 3.25, 0]}>
        <boxGeometry args={[0.025, 1.05, 1.8]} />
        <meshBasicMaterial color="#FFFFFF" wireframe />
      </mesh>
      {/* Shot clock mounted above backboard */}
      <mesh position={[-0.1, 4.02, 0]}>
        <boxGeometry args={[0.26, 0.38, 0.54]} />
        <meshStandardMaterial color="#0B111E" />
      </mesh>
      <mesh position={[0.04, 4.02, 0]}>
        <boxGeometry args={[0.02, 0.3, 0.44]} />
        <meshBasicMaterial color="#EF4444" />
      </mesh>
      {/* Orange Rim */}
      <mesh position={[0.38, 3.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.23, 0.025, 8, 20]} />
        <meshStandardMaterial color="#F97316" metalness={0.45} roughness={0.3} />
      </mesh>
      {/* White Net */}
      <mesh position={[0.38, 2.84, 0]}>
        <cylinderGeometry args={[0.21, 0.12, 0.42, 12, 1, true]} />
        <meshBasicMaterial color="#FFFFFF" wireframe transparent opacity={0.72} />
      </mesh>
    </group>
  );
}

function StylizedPlayer({
  color,
  accent,
  position,
  jumpOffset = 0,
  armsUp = false,
  runPhase = 0,
}: {
  color: string;
  accent: string;
  position: [number, number, number];
  jumpOffset?: number;
  armsUp?: boolean;
  runPhase?: number;
}) {
  const legSwing = Math.sin(runPhase) * 0.4;
  return (
    <group position={[position[0], position[1] + jumpOffset, position[2]]}>
      <mesh position={[0, 0.48, -0.14]} rotation={[0, 0, legSwing]}>
        <capsuleGeometry args={[0.085, 0.65, 6, 8]} />
        <meshStandardMaterial color="#1E293B" />
      </mesh>
      <mesh position={[0, 0.48, 0.14]} rotation={[0, 0, -legSwing]}>
        <capsuleGeometry args={[0.085, 0.65, 6, 8]} />
        <meshStandardMaterial color="#1E293B" />
      </mesh>
      <mesh position={[0, 1.18, 0]}>
        <capsuleGeometry args={[0.2, 0.56, 6, 10]} />
        <meshStandardMaterial color={color} roughness={0.45} />
      </mesh>
      <mesh position={[0, 1.18, 0]}>
        <cylinderGeometry args={[0.21, 0.21, 0.12, 12]} />
        <meshStandardMaterial color={accent} />
      </mesh>
      <mesh position={[0, 1.72, 0]}>
        <sphereGeometry args={[0.14, 12, 12]} />
        <meshStandardMaterial color="#4A2F20" roughness={0.65} />
      </mesh>
      <mesh
        position={[0.14, armsUp ? 1.65 : 1.24, -0.26]}
        rotation={[0, 0, armsUp ? -1.05 : 0.35 - legSwing * 0.5]}
      >
        <capsuleGeometry args={[0.06, 0.45, 4, 8]} />
        <meshStandardMaterial color="#4A2F20" />
      </mesh>
      <mesh
        position={[0.14, armsUp ? 1.65 : 1.24, 0.26]}
        rotation={[0, 0, armsUp ? -1.05 : 0.35 + legSwing * 0.5]}
      >
        <capsuleGeometry args={[0.06, 0.45, 4, 8]} />
        <meshStandardMaterial color="#4A2F20" />
      </mesh>
    </group>
  );
}

export function ArenaFloorConfig({
  arenaConfig,
  playCourtAnimation,
  sponsors,
  lowPerf,
}: ArenaFloorConfigProps) {
  const ballRef = useRef<THREE.Mesh>(null);
  const dunkerRef = useRef<THREE.Group>(null);
  const trailRefs = useRef<Array<THREE.Mesh | null>>([]);
  const concertBeam1 = useRef<THREE.Mesh>(null);
  const concertBeam2 = useRef<THREE.Mesh>(null);

  const bballTex = useMemo(() => createBasketballCourtTexture(), []);
  const vballTex = useMemo(() => createVolleyballCourtTexture(), []);
  const ledTex = useMemo(() => {
    const msgs = sponsors.map((s) => s.ledMessage);
    return createLedRibbonTexture(msgs, '#E9B94B');
  }, [sponsors]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    ledTex.offset.x = (t * 0.04) % 1;

    if (arenaConfig === 'BASKETBALL' && playCourtAnimation && ballRef.current && dunkerRef.current) {
      const cycle = (t * 0.22) % 1;
      const arc = Math.sin(cycle * Math.PI);
      const bx = THREE.MathUtils.lerp(2.5, 11.4, cycle);
      const by = 1.6 + arc * 2.85;
      const bz = THREE.MathUtils.lerp(-2.4, 0.0, cycle);
      ballRef.current.position.set(bx, by, bz);

      trailRefs.current.forEach((bead, idx) => {
        if (!bead) return;
        const p = Math.max(0, cycle - (idx + 1) * 0.045);
        const a = Math.sin(p * Math.PI);
        bead.position.set(
          THREE.MathUtils.lerp(2.5, 11.4, p),
          1.6 + a * 2.85,
          THREE.MathUtils.lerp(-2.4, 0.0, p)
        );
        bead.visible = p > 0.02;
      });

      const jump = Math.max(0, Math.sin(Math.max(0, (cycle - 0.35) / 0.65) * Math.PI)) * 1.15;
      dunkerRef.current.position.y = jump;
    }

    if (arenaConfig === 'CONCERT' && concertBeam1.current && concertBeam2.current) {
      concertBeam1.current.rotation.z = Math.sin(t * 0.8) * 0.25 + 0.3;
      concertBeam2.current.rotation.z = -Math.sin(t * 0.7) * 0.25 - 0.3;
    }
  });

  if (arenaConfig === 'CONCERT') {
    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}>
          <planeGeometry args={[42, 26]} />
          <meshStandardMaterial color="#0A1220" roughness={0.75} />
        </mesh>

        <group position={[18.5, 0, 0]}>
          <mesh position={[0, 0.9, 0]}>
            <boxGeometry args={[10.5, 1.8, 19]} />
            <meshStandardMaterial color="#111827" roughness={0.4} metalness={0.3} />
          </mesh>
          <mesh position={[-5.3, 1.72, 0]}>
            <boxGeometry args={[0.16, 0.18, 19]} />
            <meshBasicMaterial color="#E9B94B" />
          </mesh>
          <mesh position={[4.8, 5.6, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[17, 7.2]} />
            <meshStandardMaterial
              map={ledTex}
              emissiveMap={ledTex}
              emissive="#1457A6"
              emissiveIntensity={1.4}
            />
          </mesh>
          {[-8.5, 8.5].map((z) => (
            <group key={z} position={[-3.5, 5.2, z]}>
              <mesh>
                <boxGeometry args={[0.55, 8.6, 0.55]} />
                <meshStandardMaterial color="#1E293B" metalness={0.8} />
              </mesh>
              <mesh position={[-0.6, 1.8, 0]}>
                <boxGeometry args={[0.7, 2.4, 0.9]} />
                <meshStandardMaterial color="#0F172A" />
              </mesh>
            </group>
          ))}
          <mesh ref={concertBeam1} position={[-1.5, 6.2, -5]}>
            <coneGeometry args={[3.5, 11, 16, 1, true]} />
            <meshBasicMaterial color="#38BDF8" transparent opacity={0.14} side={THREE.DoubleSide} />
          </mesh>
          <mesh ref={concertBeam2} position={[-1.5, 6.2, 5]}>
            <coneGeometry args={[3.5, 11, 16, 1, true]} />
            <meshBasicMaterial color="#E9B94B" transparent opacity={0.14} side={THREE.DoubleSide} />
          </mesh>
        </group>

        <mesh position={[12.5, 0.5, 0]}>
          <boxGeometry args={[0.18, 1.0, 17]} />
          <meshStandardMaterial color="#334155" metalness={0.6} />
        </mesh>
        <mesh position={[1.5, 0.5, 0]}>
          <boxGeometry args={[0.18, 1.0, 17]} />
          <meshStandardMaterial color="#1E293B" metalness={0.6} />
        </mesh>
      </group>
    );
  }

  if (arenaConfig === 'CONFERENCE') {
    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}>
          <planeGeometry args={[42, 26]} />
          <meshStandardMaterial color="#0F1A2C" roughness={0.6} />
        </mesh>
        <group position={[18.5, 0, 0]}>
          <mesh position={[0, 0.6, 0]}>
            <boxGeometry args={[9, 1.2, 16]} />
            <meshStandardMaterial color="#102C54" roughness={0.45} />
          </mesh>
          <mesh position={[4.1, 4.4, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[14, 5.4]} />
            <meshStandardMaterial
              map={ledTex}
              emissiveMap={ledTex}
              emissive="#FFFFFF"
              emissiveIntensity={1.15}
            />
          </mesh>
          <mesh position={[-2.6, 1.85, 0]}>
            <boxGeometry args={[0.65, 1.3, 0.9]} />
            <meshStandardMaterial color="#E9B94B" metalness={0.4} roughness={0.3} />
          </mesh>
        </group>
      </group>
    );
  }

  if (arenaConfig === 'EXHIBITION') {
    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}>
          <planeGeometry args={[42, 26]} />
          <meshStandardMaterial color="#122138" roughness={0.7} />
        </mesh>
        {[
          [-12, -6],
          [-12, 6],
          [0, -6],
          [0, 6],
          [12, -6],
          [12, 6],
        ].map(([x, z], i) => (
          <group key={i} position={[x, 0.1, z]}>
            <mesh position={[0, 0.15, 0]}>
              <boxGeometry args={[8.5, 0.3, 7.5]} />
              <meshStandardMaterial color="#1E3A5F" roughness={0.4} />
            </mesh>
            <mesh position={[0, 1.8, -3.5]}>
              <boxGeometry args={[8.2, 3.0, 0.25]} />
              <meshStandardMaterial
                color="#0F2544"
                emissive={i % 2 === 0 ? '#1457A6' : '#E9B94B'}
                emissiveIntensity={0.45}
              />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  if (arenaConfig === 'VOLLEYBALL') {
    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]} receiveShadow>
          <planeGeometry args={[32, 18]} />
          <meshStandardMaterial map={vballTex} roughness={0.35} metalness={0.08} />
        </mesh>
        <mesh position={[0, 1.4, -5.2]}>
          <cylinderGeometry args={[0.07, 0.07, 2.7, 10]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.7} />
        </mesh>
        <mesh position={[0, 1.4, 5.2]}>
          <cylinderGeometry args={[0.07, 0.07, 2.7, 10]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.7} />
        </mesh>
        <mesh position={[0, 2.0, 0]}>
          <boxGeometry args={[0.04, 1.0, 10.2]} />
          <meshBasicMaterial color="#FFFFFF" wireframe transparent opacity={0.85} />
        </mesh>
        <mesh position={[0, 2.52, 0]}>
          <boxGeometry args={[0.06, 0.08, 10.2]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
      </group>
    );
  }

  // BASKETBALL CONFIGURATION (Glossy Hardwood + LED Sidelines + Hoops + Clean Courtside Carpets)
  return (
    <group>
      {/* Glossy Maple Hardwood Court */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]} receiveShadow>
        <planeGeometry args={[34, 19]} />
        <meshStandardMaterial map={bballTex} roughness={0.24} metalness={0.14} />
      </mesh>

      {/* Courtside Executive Floor Runners (supports clickable CS-NORTH & CS-SOUTH seats at z=±10.5) */}
      {[-10.5, 10.5].map((cz) => (
        <group key={`cs-carpet-${cz}`} position={[0, 0.13, cz]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[16, 1.65]} />
            <meshStandardMaterial color="#0A1220" roughness={0.85} />
          </mesh>
          {/* Subtle gold baseline accent */}
          <mesh position={[0, 0.01, cz > 0 ? -0.82 : 0.82]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[16, 0.06]} />
            <meshBasicMaterial color="#E9B94B" />
          </mesh>
        </group>
      ))}

      {/* Perimeter Courtside LED Boards (West/East Baselines + North Sideline behind bench) */}
      {[
        { pos: [-17.2, 0.55, 0] as [number, number, number], rot: [0, Math.PI / 2, 0] as [number, number, number], w: 19 },
        { pos: [17.2, 0.55, 0] as [number, number, number], rot: [0, -Math.PI / 2, 0] as [number, number, number], w: 19 },
      ].map((b, i) => (
        <mesh key={i} position={b.pos} rotation={b.rot}>
          <boxGeometry args={[b.w, 0.88, 0.2]} />
          <meshStandardMaterial
            map={ledTex}
            emissiveMap={ledTex}
            emissive="#FFFFFF"
            emissiveIntensity={0.95}
          />
        </mesh>
      ))}

      {/* Scorer's Table at North Sideline (split either side of CS-NORTH so center seats stay unobstructed) */}
      {[-11.5, 11.5].map((sx) => (
        <mesh key={`scorer-${sx}`} position={[sx, 0.45, -10.2]}>
          <boxGeometry args={[5.2, 0.72, 0.7]} />
          <meshStandardMaterial
            map={ledTex}
            emissiveMap={ledTex}
            emissive="#FFFFFF"
            emissiveIntensity={0.7}
          />
        </mesh>
      ))}

      {/* Two Hydraulic Basketball Hoops */}
      <BasketballHoop x={-12.3} rotY={0} />
      <BasketballHoop x={12.3} rotY={Math.PI} />

      {/* Optional Slow-Motion 3D Basketball Play Sequence */}
      {playCourtAnimation && !lowPerf && (
        <group>
          <StylizedPlayer color="#1457A6" accent="#E9B94B" position={[2.2, 0.12, -2.5]} armsUp runPhase={0.6} />
          <group ref={dunkerRef} position={[10.7, 0.12, 0.2]}>
            <StylizedPlayer color="#1457A6" accent="#E9B94B" position={[0, 0, 0]} armsUp runPhase={1.4} />
          </group>
          <StylizedPlayer color="#E2E8F0" accent="#E9B94B" position={[5.6, 0.12, -1.4]} runPhase={-0.7} />
          <StylizedPlayer color="#E2E8F0" accent="#E9B94B" position={[9.8, 0.12, -1.3]} armsUp runPhase={0.9} />

          <mesh ref={ballRef} position={[6, 2.8, -1.2]} castShadow>
            <sphereGeometry args={[0.16, 16, 16]} />
            <meshStandardMaterial color="#F97316" emissive="#EA580C" emissiveIntensity={0.35} roughness={0.4} />
          </mesh>
          {Array.from({ length: 8 }, (_, idx) => (
            <mesh
              key={idx}
              ref={(el) => {
                trailRefs.current[idx] = el;
              }}
            >
              <sphereGeometry args={[Math.max(0.04, 0.12 - idx * 0.01), 8, 8]} />
              <meshBasicMaterial
                color="#FBBF24"
                transparent
                opacity={Math.max(0.1, 0.65 - idx * 0.08)}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
