import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createConcoursePortalTexture,
  createLedRibbonTexture,
  drawScoreboardCanvas,
  getSectionPlaqueTexture,
} from './proceduralTextures';
import { createSculptedChairGeometry } from './chairGeometry';
import type { ArenaLayoutType } from '@bk-arena/shared';
import type { CameraStage } from '../stores/useArenaStore';
import type { SponsorLedDto } from '../types';

interface ArenaStructureProps {
  arenaConfig: ArenaLayoutType;
  eventTitle: string;
  cameraStage: CameraStage;
  activeSpaceId: string;
  sponsors: SponsorLedDto[];
  lowPerf: boolean;
}

const CORNER_MOSAIC = [
  new THREE.Color('#1457A6'),
  new THREE.Color('#1457A6'),
  new THREE.Color('#1D63C9'),
  new THREE.Color('#E9B94B'),
  new THREE.Color('#E9B94B'),
  new THREE.Color('#15803D'),
];

export function ArenaStructure({
  arenaConfig,
  eventTitle,
  cameraStage,
  activeSpaceId,
  sponsors,
  lowPerf,
}: ArenaStructureProps) {
  const ribbonUpperRef = useRef<THREE.MeshStandardMaterial>(null);
  const ribbonLowerRef = useRef<THREE.MeshStandardMaterial>(null);
  const cornerChairsRef = useRef<THREE.InstancedMesh>(null);

  const chairGeo = useMemo(() => createSculptedChairGeometry(), []);
  const concourseTex = useMemo(() => createConcoursePortalTexture(), []);

  const messages = useMemo(() => {
    const active = sponsors.filter((s) => s.isActive).map((s) => s.ledMessage);
    return active.length > 0
      ? active
      : ["BK ARENA KIGALI · AFRICA'S EVENTS HUB", 'VISIT RWANDA · KIGALI EXPERIENCE'];
  }, [sponsors]);

  const ledRibbonTex = useMemo(() => createLedRibbonTexture(messages, '#E9B94B'), [messages]);
  const upperRibbonTex = useMemo(() => createLedRibbonTexture(messages, '#38BDF8'), [messages]);

  const scoreboardCanvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 360;
    return c;
  }, []);

  const scoreboardTex = useMemo(() => {
    const t = new THREE.CanvasTexture(scoreboardCanvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [scoreboardCanvas]);

  useEffect(() => {
    const ctx = scoreboardCanvas.getContext('2d');
    if (ctx) {
      drawScoreboardCanvas(ctx, arenaConfig, eventTitle, 0.25);
      scoreboardTex.needsUpdate = true;
    }
  }, [arenaConfig, eventTitle, scoreboardCanvas, scoreboardTex]);

  // Architectural corner wedge fill seats (chamfered 45° corners linking all 4 bowl stands seamlessly)
  const cornerTransforms = useMemo(() => {
    const items: Array<{ pos: [number, number, number]; rotY: number }> = [];
    const corners = [
      { cx: -24.8, cz: -17.8, rotY: Math.PI / 4 },
      { cx: 24.8, cz: -17.8, rotY: -Math.PI / 4 },
      { cx: -24.8, cz: 17.8, rotY: (3 * Math.PI) / 4 },
      { cx: 24.8, cz: 17.8, rotY: -(3 * Math.PI) / 4 },
    ];
    for (const c of corners) {
      // Lower & Upper corner rows
      const tiers = [
        { baseY: 1.6, rows: 5, stepY: 0.68, baseBack: 0 },
        { baseY: 10.6, rows: 4, stepY: 0.85, baseBack: 8.5 },
      ];
      for (const t of tiers) {
        for (let r = 0; r < t.rows; r++) {
          const back = t.baseBack + r * 1.05;
          for (let s = -3; s <= 3; s++) {
            const localX = s * 0.68;
            const localZ = -back;
            const cos = Math.cos(c.rotY);
            const sin = Math.sin(c.rotY);
            items.push({
              pos: [
                c.cx + localX * cos + localZ * sin,
                t.baseY + r * t.stepY,
                c.cz - localX * sin + localZ * cos,
              ],
              rotY: c.rotY,
            });
          }
        }
      }
    }
    return items;
  }, []);

  useEffect(() => {
    const mesh = cornerChairsRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    cornerTransforms.forEach((it, idx) => {
      dummy.position.set(...it.pos);
      dummy.rotation.set(0, it.rotY, 0);
      dummy.scale.setScalar(0.95);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
      mesh.setColorAt(idx, CORNER_MOSAIC[(idx * 5) % CORNER_MOSAIC.length]);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [cornerTransforms]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    ledRibbonTex.offset.x = (t * 0.03) % 1;
    upperRibbonTex.offset.x = (-t * 0.024) % 1;

    if (Math.floor(t * 15) !== Math.floor((t - 0.016) * 15)) {
      const ctx = scoreboardCanvas.getContext('2d');
      if (ctx) {
        drawScoreboardCanvas(ctx, arenaConfig, eventTitle, (t * 0.22) % 1);
        scoreboardTex.needsUpdate = true;
      }
    }
  });

  const hideOverheadRig = cameraStage === 'SEAT_MAP_OVERHEAD';
  const vipHighlighted =
    cameraStage === 'EXPLORE_AREA' &&
    (activeSpaceId === 'vip-suites' || activeSpaceId === 'sponsors-lounge');
  const concourseHighlighted =
    cameraStage === 'EXPLORE_AREA' && activeSpaceId === 'public-concourses';

  // North & South Vomitory Portals matching real BK Arena sections (104-110, 114-120)
  const vomitories = useMemo(
    () => [
      { code: '104', pos: [-21.6, 3.2, -19.2] as [number, number, number], rotY: 0 },
      { code: '106', pos: [-7.2, 3.2, -19.2] as [number, number, number], rotY: 0 },
      { code: '107', pos: [0, 3.2, -19.2] as [number, number, number], rotY: 0 },
      { code: '108', pos: [7.2, 3.2, -19.2] as [number, number, number], rotY: 0 },
      { code: '110', pos: [21.6, 3.2, -19.2] as [number, number, number], rotY: 0 },
      { code: '118', pos: [-7.2, 3.2, 19.2] as [number, number, number], rotY: Math.PI },
      { code: '117', pos: [0, 3.2, 19.2] as [number, number, number], rotY: Math.PI },
      { code: '116', pos: [7.2, 3.2, 19.2] as [number, number, number], rotY: Math.PI },
      { code: '121', pos: [-29.0, 3.2, 6.4] as [number, number, number], rotY: Math.PI / 2 },
      { code: '112', pos: [29.0, 3.2, 0] as [number, number, number], rotY: -Math.PI / 2 },
    ],
    []
  );

  return (
    <group>
      {/* Interior Arena Floor Base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} receiveShadow>
        <planeGeometry args={[76, 62]} />
        <meshStandardMaterial color="#0A1220" roughness={0.85} />
      </mesh>

      {/* ================================================================= */}
      {/* STEPPED CONCRETE TIER DECKS & AISLE STAIRCASES (LOWER + UPPER)    */}
      {/* ================================================================= */}
      {/* Lower Tier Stepped Risers — North & South */}
      {[0, 1, 2, 3, 4].map((r) => (
        <group key={`ns-lower-${r}`}>
          <mesh position={[0, 1.3 + r * 0.68, -17.5 - r * 1.05]}>
            <boxGeometry args={[52, 0.72, 1.1]} />
            <meshStandardMaterial color="#141C2B" roughness={0.85} />
          </mesh>
          <mesh position={[0, 1.3 + r * 0.68, 17.5 + r * 1.05]}>
            <boxGeometry args={[52, 0.72, 1.1]} />
            <meshStandardMaterial color="#141C2B" roughness={0.85} />
          </mesh>
          {/* West & East Lower Stepped Risers */}
          {r < 4 && (
            <>
              <mesh position={[-27.5 - r * 1.05, 1.3 + r * 0.68, 0]}>
                <boxGeometry args={[1.1, 0.72, 35]} />
                <meshStandardMaterial color="#141C2B" roughness={0.85} />
              </mesh>
              {arenaConfig !== 'CONCERT' && arenaConfig !== 'CONFERENCE' && (
                <mesh position={[27.5 + r * 1.05, 1.3 + r * 0.68, 0]}>
                  <boxGeometry args={[1.1, 0.72, 27]} />
                  <meshStandardMaterial color="#141C2B" roughness={0.85} />
                </mesh>
              )}
            </>
          )}
        </group>
      ))}

      {/* Upper Tier Stepped Risers — North, South, West & East */}
      {[0, 1, 2, 3].map((r) => (
        <group key={`upper-${r}`}>
          <mesh position={[0, 10.2 + r * 0.85, -26.5 - r * 1.05]}>
            <boxGeometry args={[54, 0.9, 1.15]} />
            <meshStandardMaterial color="#111827" roughness={0.85} />
          </mesh>
          <mesh position={[0, 10.2 + r * 0.85, 26.5 + r * 1.05]}>
            <boxGeometry args={[54, 0.9, 1.15]} />
            <meshStandardMaterial color="#111827" roughness={0.85} />
          </mesh>
          {r < 3 && (
            <>
              <mesh position={[-35.0 - r * 1.05, 10.2 + r * 0.85, 0]}>
                <boxGeometry args={[1.15, 0.9, 40]} />
                <meshStandardMaterial color="#111827" roughness={0.85} />
              </mesh>
              {arenaConfig !== 'CONCERT' && arenaConfig !== 'CONFERENCE' && (
                <mesh position={[35.0 + r * 1.05, 10.2 + r * 0.85, 0]}>
                  <boxGeometry args={[1.15, 0.9, 28]} />
                  <meshStandardMaterial color="#111827" roughness={0.85} />
                </mesh>
              )}
            </>
          )}
        </group>
      ))}

      {/* Pale Concrete Stepped Aisle Walkways between North & South Lower Sections */}
      {[-25.2, -18.0, -10.8, -3.6, 3.6, 10.8, 18.0, 25.2].map((ax) => (
        <group key={`aisle-${ax}`}>
          <mesh position={[ax, 2.95, -19.6]} rotation={[0.56, 0, 0]}>
            <boxGeometry args={[0.78, 0.14, 6.2]} />
            <meshStandardMaterial color="#475569" roughness={0.7} />
          </mesh>
          <mesh position={[ax, 2.95, 19.6]} rotation={[-0.56, 0, 0]}>
            <boxGeometry args={[0.78, 0.14, 6.2]} />
            <meshStandardMaterial color="#475569" roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* Lower Tier Safety Glass Front Parapets */}
      {[
        { pos: [0, 1.35, -16.6] as [number, number, number], size: [48, 0.9, 0.08] as [number, number, number] },
        { pos: [0, 1.35, 16.6] as [number, number, number], size: [48, 0.9, 0.08] as [number, number, number] },
        { pos: [-26.6, 1.35, 0] as [number, number, number], size: [0.08, 0.9, 32] as [number, number, number] },
      ].map((rail, i) => (
        <mesh key={i} position={rail.pos}>
          <boxGeometry args={rail.size} />
          <meshPhysicalMaterial color="#93C5FD" transparent opacity={0.28} roughness={0.1} />
        </mesh>
      ))}

      {/* 45° Chamfered Corner Concrete Decks & Sculpted Architectural Fill Chairs */}
      {[
        [-26.2, -19.2, Math.PI / 4],
        [26.2, -19.2, -Math.PI / 4],
        [-26.2, 19.2, (3 * Math.PI) / 4],
        [26.2, 19.2, -(3 * Math.PI) / 4],
      ].map(([cx, cz, ry], idx) => (
        <mesh key={idx} position={[cx, 3.0, cz]} rotation={[0, ry, 0]}>
          <boxGeometry args={[8.4, 3.4, 7.6]} />
          <meshStandardMaterial color="#121A2A" roughness={0.85} />
        </mesh>
      ))}

      <instancedMesh
        ref={cornerChairsRef}
        args={[chairGeo, undefined, cornerTransforms.length]}
      >
        <meshStandardMaterial roughness={0.42} metalness={0.12} />
      </instancedMesh>

      {/* Recessed Concrete Vomitory Portals with Section Number Plaques (matching video 00:05) */}
      {vomitories.map((v) => {
        if (arenaConfig === 'CONCERT' && v.code === '112') return null;
        return (
          <group key={v.code} position={v.pos} rotation={[0, v.rotY, 0]}>
            <mesh>
              <boxGeometry args={[2.5, 2.3, 1.8]} />
              <meshStandardMaterial color="#050911" roughness={0.9} />
            </mesh>
            {/* Warm portal floor light */}
            <mesh position={[0, -0.95, 0.85]}>
              <planeGeometry args={[2.1, 0.25]} />
              <meshBasicMaterial color="#E9B94B" />
            </mesh>
            {/* Numbered Header Plaque */}
            <mesh position={[0, 1.25, 0.92]}>
              <planeGeometry args={[1.7, 0.85]} />
              <meshBasicMaterial map={getSectionPlaqueTexture(v.code, '#1457A6')} />
            </mesh>
          </group>
        );
      })}

      {/* Structural Bowl Outer Backing Walls */}
      <mesh position={[0, 5.2, -24.5]}>
        <boxGeometry args={[62, 10.4, 1.0]} />
        <meshStandardMaterial color="#0B1322" roughness={0.85} />
      </mesh>
      <mesh position={[0, 5.2, 24.5]}>
        <boxGeometry args={[62, 10.4, 1.0]} />
        <meshStandardMaterial color="#0B1322" roughness={0.85} />
      </mesh>
      <mesh position={[-34.5, 5.2, 0]}>
        <boxGeometry args={[1.0, 10.4, 48]} />
        <meshStandardMaterial color="#0B1322" roughness={0.85} />
      </mesh>
      <mesh position={[34.5, 5.2, 0]}>
        <boxGeometry args={[1.0, 10.4, 48]} />
        <meshStandardMaterial color="#0B1322" roughness={0.85} />
      </mesh>

      {/* ================================================================= */}
      {/* VIP SUITES GALLERY + SPONSOR'S LOUNGE + CONCOURSE INTERIORS       */}
      {/* ================================================================= */}
      <group position={[0, 8.2, 0]}>
        {[
          { pos: [0, 0, -23.6] as [number, number, number], size: [54, 1.9, 0.25] as [number, number, number] },
          { pos: [0, 0, 23.6] as [number, number, number], size: [54, 1.9, 0.25] as [number, number, number] },
          { pos: [-32.8, 0, 0] as [number, number, number], size: [0.25, 1.9, 44] as [number, number, number] },
          { pos: [32.8, 0, 0] as [number, number, number], size: [0.25, 1.9, 44] as [number, number, number] },
        ].map((wall, i) => (
          <mesh key={i} position={wall.pos}>
            <boxGeometry args={wall.size} />
            <meshPhysicalMaterial
              color={vipHighlighted ? '#1D4ED8' : '#091528'}
              emissive={vipHighlighted ? '#38BDF8' : '#E9B94B'}
              emissiveIntensity={vipHighlighted ? 0.55 : 0.14}
              transparent
              opacity={0.62}
              roughness={0.18}
              metalness={0.6}
            />
          </mesh>
        ))}

        {/* Interior 3D VIP Lounge Sofas & Tables inside North & East Suites (visible in Explore Mode!) */}
        {[-16, -5.5, 5.5, 16].map((sx) => (
          <group key={`vip-sofa-${sx}`} position={[sx, -0.55, -24.8]}>
            {/* Leather-style Lounge Sofa */}
            <mesh position={[0, 0.25, 0]}>
              <boxGeometry args={[2.6, 0.5, 0.9]} />
              <meshStandardMaterial color="#4A4435" roughness={0.6} />
            </mesh>
            {/* Glowing Hospitality Table */}
            <mesh position={[0, 0.22, 1.0]}>
              <boxGeometry args={[1.4, 0.35, 0.55]} />
              <meshStandardMaterial color="#E9B94B" emissive="#E9B94B" emissiveIntensity={0.25} />
            </mesh>
          </group>
        ))}

        {/* Sponsor's Lounge Bar Counter on East Mezzanine */}
        <group position={[31.2, -0.4, 0]}>
          <mesh>
            <boxGeometry args={[1.2, 1.0, 9.0]} />
            <meshStandardMaterial color="#1457A6" emissive="#1457A6" emissiveIntensity={0.4} />
          </mesh>
          <mesh position={[0, 0.55, 0]}>
            <boxGeometry args={[1.5, 0.12, 9.2]} />
            <meshStandardMaterial color="#E9B94B" metalness={0.5} roughness={0.3} />
          </mesh>
        </group>

        {/* Lower & Upper Horizontal LED Ribbon Fascia Boards */}
        {[
          { pos: [0, -1.25, -23.2] as [number, number, number], rot: [0, 0, 0] as [number, number, number], w: 54 },
          { pos: [0, -1.25, 23.2] as [number, number, number], rot: [0, Math.PI, 0] as [number, number, number], w: 54 },
          { pos: [-32.3, -1.25, 0] as [number, number, number], rot: [0, Math.PI / 2, 0] as [number, number, number], w: 44 },
          { pos: [32.3, -1.25, 0] as [number, number, number], rot: [0, -Math.PI / 2, 0] as [number, number, number], w: 44 },
        ].map((led, i) => (
          <mesh key={i} position={led.pos} rotation={led.rot}>
            <planeGeometry args={[led.w, 0.85]} />
            <meshStandardMaterial
              ref={i === 0 ? ribbonLowerRef : undefined}
              map={ledRibbonTex}
              emissiveMap={ledRibbonTex}
              emissive="#FFFFFF"
              emissiveIntensity={1.15}
            />
          </mesh>
        ))}

        {[
          { pos: [0, 1.25, -23.2] as [number, number, number], rot: [0, 0, 0] as [number, number, number], w: 54 },
          { pos: [0, 1.25, 23.2] as [number, number, number], rot: [0, Math.PI, 0] as [number, number, number], w: 54 },
          { pos: [-32.3, 1.25, 0] as [number, number, number], rot: [0, Math.PI / 2, 0] as [number, number, number], w: 44 },
          { pos: [32.3, 1.25, 0] as [number, number, number], rot: [0, -Math.PI / 2, 0] as [number, number, number], w: 44 },
        ].map((led, i) => (
          <mesh key={i} position={led.pos} rotation={led.rot}>
            <planeGeometry args={[led.w, 0.85]} />
            <meshStandardMaterial
              ref={i === 0 ? ribbonUpperRef : undefined}
              map={upperRibbonTex}
              emissiveMap={upperRibbonTex}
              emissive="#FFFFFF"
              emissiveIntensity={1.15}
            />
          </mesh>
        ))}
      </group>

      {/* Public Concourses Portal Wall & CIP / Press Cutaway Rooms (visible in Explore Mode) */}
      <group>
        {/* South Concourse Red Portal Wall inspired by concourses.jpg */}
        <mesh position={[0, 4.6, 29.8]}>
          <planeGeometry args={[14, 6.2]} />
          <meshStandardMaterial
            map={concourseTex}
            emissive="#E9B94B"
            emissiveIntensity={concourseHighlighted ? 0.35 : 0.08}
          />
        </mesh>

        {/* CIP Event Space Banquet Pods (South-East Wing) */}
        <group position={[26, 1.2, 18]}>
          {[-2.2, 2.2].map((dx) => (
            <mesh key={dx} position={[dx, 0.45, 0]}>
              <cylinderGeometry args={[1.1, 1.1, 0.8, 16]} />
              <meshStandardMaterial
                color="#E2E8F0"
                emissive={activeSpaceId === 'cip-event-space' ? '#38BDF8' : '#E9B94B'}
                emissiveIntensity={activeSpaceId === 'cip-event-space' ? 0.5 : 0.15}
              />
            </mesh>
          ))}
        </group>

        {/* Press Conference Room Backdrop & Briefing Desk (South-West Wing) */}
        <group position={[-26, 1.2, 16]}>
          <mesh position={[0, 1.3, -1.6]}>
            <planeGeometry args={[5.2, 2.5]} />
            <meshStandardMaterial
              color="#102C54"
              emissive={activeSpaceId === 'press-conference-room' ? '#38BDF8' : '#1457A6'}
              emissiveIntensity={0.4}
            />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[3.6, 0.9, 0.8]} />
            <meshStandardMaterial color="#E9B94B" />
          </mesh>
        </group>
      </group>

      {/* Two End-Corner Vertical LED Video Screens */}
      {[
        { pos: [-32, 13.5, -19.5] as [number, number, number], rotY: Math.PI / 4 },
        { pos: [32, 13.5, -19.5] as [number, number, number], rotY: -Math.PI / 4 },
      ].map((scr, i) => (
        <group key={i} position={scr.pos} rotation={[0, scr.rotY, 0]}>
          <mesh position={[0, 0, -0.15]}>
            <boxGeometry args={[5.8, 3.6, 0.25]} />
            <meshStandardMaterial color="#0A1320" />
          </mesh>
          <mesh>
            <planeGeometry args={[5.3, 3.1]} />
            <meshBasicMaterial map={scoreboardTex} />
          </mesh>
        </group>
      ))}

      {/* Exposed Steel Space-Frame Roof Trusses & Center-Hung 4-Sided Scoreboard */}
      {!hideOverheadRig && (
        <group>
          {[-20, -10, 0, 10, 20].map((x) => (
            <group key={x} position={[x, 16.3, 0]}>
              <mesh>
                <boxGeometry args={[0.45, 0.85, 58]} />
                <meshStandardMaterial color="#18212E" metalness={0.75} roughness={0.4} />
              </mesh>
              {!lowPerf &&
                [-14, 14].map((z) => (
                  <mesh key={z} position={[0, -0.55, z]}>
                    <boxGeometry args={[1.4, 0.22, 0.8]} />
                    <meshBasicMaterial color="#F8FAFC" />
                  </mesh>
                ))}
            </group>
          ))}

          {/* Center-Hung 4-Sided Square LED Scoreboard */}
          <group position={[0, 12.2, 0]}>
            {[
              [-2.1, 2.1],
              [2.1, 2.1],
              [-2.1, -2.1],
              [2.1, -2.1],
            ].map(([cx, cz], i) => (
              <mesh key={i} position={[cx, 2.8, cz]}>
                <cylinderGeometry args={[0.04, 0.04, 3.8, 6]} />
                <meshStandardMaterial color="#475569" metalness={0.8} />
              </mesh>
            ))}

            <mesh>
              <boxGeometry args={[5.6, 3.3, 5.6]} />
              <meshStandardMaterial color="#07101C" metalness={0.6} roughness={0.35} />
            </mesh>

            {[
              { pos: [0, 0.15, 2.82] as [number, number, number], rot: [0, 0, 0] as [number, number, number] },
              { pos: [0, 0.15, -2.82] as [number, number, number], rot: [0, Math.PI, 0] as [number, number, number] },
              { pos: [2.82, 0.15, 0] as [number, number, number], rot: [0, Math.PI / 2, 0] as [number, number, number] },
              { pos: [-2.82, 0.15, 0] as [number, number, number], rot: [0, -Math.PI / 2, 0] as [number, number, number] },
            ].map((face, i) => (
              <mesh key={i} position={face.pos} rotation={face.rot}>
                <planeGeometry args={[5.2, 2.85]} />
                <meshBasicMaterial map={scoreboardTex} />
              </mesh>
            ))}

            <mesh position={[0, -2.05, 0]}>
              <boxGeometry args={[5.8, 0.65, 5.8]} />
              <meshStandardMaterial
                map={ledRibbonTex}
                emissiveMap={ledRibbonTex}
                emissive="#FFFFFF"
                emissiveIntensity={0.95}
              />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
}
