import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { formatRWF } from '@bk-arena/shared';
import {
  createConcoursePortalTexture,
  createLedRibbonTexture,
  drawScoreboardCanvas,
  getSectionPlaqueTexture,
  getTierFasciaTexture,
} from './proceduralTextures';
import { createSculptedChairGeometry } from './chairGeometry';
import type { ArenaLayoutType } from '@bk-arena/shared';
import type { CameraStage } from '../stores/useArenaStore';
import type { SeatMapResponse, SponsorLedDto } from '../types';

interface ArenaStructureProps {
  arenaConfig: ArenaLayoutType;
  eventTitle: string;
  cameraStage: CameraStage;
  activeSpaceId: string;
  sponsors: SponsorLedDto[];
  seatMap: SeatMapResponse | null;
  lowPerf: boolean;
}

const CORNER_MOSAIC = [
  new THREE.Color('#1C57B8'),
  new THREE.Color('#1C57B8'),
  new THREE.Color('#16469A'),
  new THREE.Color('#1D63C9'),
];

export function ArenaStructure({
  arenaConfig,
  eventTitle,
  cameraStage,
  activeSpaceId,
  sponsors,
  seatMap,
  lowPerf,
}: ArenaStructureProps) {
  const ribbonUpperRef = useRef<THREE.MeshStandardMaterial>(null);
  const ribbonLowerRef = useRef<THREE.MeshStandardMaterial>(null);
  const cornerChairsRef = useRef<THREE.InstancedMesh>(null);

  const chairGeo = useMemo(() => createSculptedChairGeometry(), []);
  const concourseTex = useMemo(() => createConcoursePortalTexture(), []);

  // Compute live min prices per tier for architectural fascia signage
  const tierPrices = useMemo(() => {
    const mins = { COURTSIDE: 95000, VIP: 65000, LOWER: 15000, UPPER: 8000 };
    if (seatMap?.sections?.length) {
      const calc = (tier: string, fallback: number) => {
        const list = seatMap.sections.filter((s) => s.tier === tier).map((s) => s.minPriceRwf);
        return list.length ? Math.min(...list) : fallback;
      };
      mins.COURTSIDE = calc('COURTSIDE', 95000);
      mins.VIP = calc('VIP', 65000);
      mins.LOWER = calc('LOWER', 15000);
      mins.UPPER = calc('UPPER', 8000);
    }
    return mins;
  }, [seatMap]);

  const lowerFasciaTex = useMemo(
    () => getTierFasciaTexture('LOWER BOWL', `FROM ${formatRWF(tierPrices.LOWER)}`, '#111827', '#38BDF8'),
    [tierPrices.LOWER]
  );
  const vipFasciaTex = useMemo(
    () => getTierFasciaTexture('VIP SUITES', `FROM ${formatRWF(tierPrices.VIP)}`, '#1F1610', '#E9B94B'),
    [tierPrices.VIP]
  );
  const upperFasciaTex = useMemo(
    () => getTierFasciaTexture('UPPER BOWL', `FROM ${formatRWF(tierPrices.UPPER)}`, '#0E1729', '#93C5FD'),
    [tierPrices.UPPER]
  );
  const brandFasciaTex = useMemo(
    () => getTierFasciaTexture('BK ARENA KIGALI', "AFRICA'S EVENTS HUB", '#0A1426', '#E9B94B'),
    []
  );

  const messages = useMemo(() => {
    const active = sponsors.filter((s) => s.isActive).map((s) => s.ledMessage);
    return active.length > 0
      ? active
      : ["VISIT RWANDA · BK ARENA KIGALI", 'WELCOME TO BK ARENA · KIGALI · VISIT RWANDA'];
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
      {/* Interior Obsidian Bowl Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} receiveShadow>
        <planeGeometry args={[76, 62]} />
        <meshStandardMaterial color="#070D17" roughness={0.88} />
      </mesh>

      {/* ================================================================= */}
      {/* STEPPED CONCRETE TIER DECKS & CRISP AISLE STAIRCASES              */}
      {/* ================================================================= */}
      {[0, 1, 2, 3, 4].map((r) => (
        <group key={`ns-lower-${r}`}>
          <mesh position={[0, 1.3 + r * 0.68, -17.5 - r * 1.05]} receiveShadow>
            <boxGeometry args={[52, 0.72, 1.1]} />
            <meshStandardMaterial color="#121A29" roughness={0.82} />
          </mesh>
          <mesh position={[0, 1.3 + r * 0.68, 17.5 + r * 1.05]} receiveShadow>
            <boxGeometry args={[52, 0.72, 1.1]} />
            <meshStandardMaterial color="#121A29" roughness={0.82} />
          </mesh>
          {r < 4 && (
            <>
              <mesh position={[-27.5 - r * 1.05, 1.3 + r * 0.68, 0]} receiveShadow>
                <boxGeometry args={[1.1, 0.72, 35]} />
                <meshStandardMaterial color="#121A29" roughness={0.82} />
              </mesh>
              {arenaConfig !== 'CONCERT' && arenaConfig !== 'CONFERENCE' && (
                <mesh position={[27.5 + r * 1.05, 1.3 + r * 0.68, 0]} receiveShadow>
                  <boxGeometry args={[1.1, 0.72, 27]} />
                  <meshStandardMaterial color="#121A29" roughness={0.82} />
                </mesh>
              )}
            </>
          )}
        </group>
      ))}

      {/* Upper Tier Stepped Risers */}
      {[0, 1, 2, 3].map((r) => (
        <group key={`upper-${r}`}>
          <mesh position={[0, 10.2 + r * 0.85, -26.5 - r * 1.05]} receiveShadow>
            <boxGeometry args={[54, 0.9, 1.15]} />
            <meshStandardMaterial color="#0E1523" roughness={0.85} />
          </mesh>
          <mesh position={[0, 10.2 + r * 0.85, 26.5 + r * 1.05]} receiveShadow>
            <boxGeometry args={[54, 0.9, 1.15]} />
            <meshStandardMaterial color="#0E1523" roughness={0.85} />
          </mesh>
          {r < 3 && (
            <>
              <mesh position={[-35.0 - r * 1.05, 10.2 + r * 0.85, 0]} receiveShadow>
                <boxGeometry args={[1.15, 0.9, 40]} />
                <meshStandardMaterial color="#0E1523" roughness={0.85} />
              </mesh>
              {arenaConfig !== 'CONCERT' && arenaConfig !== 'CONFERENCE' && (
                <mesh position={[35.0 + r * 1.05, 10.2 + r * 0.85, 0]} receiveShadow>
                  <boxGeometry args={[1.15, 0.9, 28]} />
                  <meshStandardMaterial color="#0E1523" roughness={0.85} />
                </mesh>
              )}
            </>
          )}
        </group>
      ))}

      {/* Architectural Concrete Stepped Aisle Walkways (North, South, West, East) */}
      {[-25.2, -18.0, -10.8, -3.6, 3.6, 10.8, 18.0, 25.2].map((ax) => (
        <group key={`aisle-${ax}`}>
          <mesh position={[ax, 2.95, -19.6]} rotation={[0.56, 0, 0]}>
            <boxGeometry args={[0.72, 0.14, 6.2]} />
            <meshStandardMaterial color="#475569" roughness={0.65} />
          </mesh>
          <mesh position={[ax, 2.95, 19.6]} rotation={[-0.56, 0, 0]}>
            <boxGeometry args={[0.72, 0.14, 6.2]} />
            <meshStandardMaterial color="#475569" roughness={0.65} />
          </mesh>
          {/* Upper tier pale aisles */}
          <mesh position={[ax, 11.4, -28.0]} rotation={[0.66, 0, 0]}>
            <boxGeometry args={[0.72, 0.14, 5.4]} />
            <meshStandardMaterial color="#3B475C" roughness={0.7} />
          </mesh>
          <mesh position={[ax, 11.4, 28.0]} rotation={[-0.66, 0, 0]}>
            <boxGeometry args={[0.72, 0.14, 5.4]} />
            <meshStandardMaterial color="#3B475C" roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* Lower Tier Safety Glass Front Parapets */}
      {[
        { pos: [0, 1.35, -16.6] as [number, number, number], size: [48, 0.72, 0.07] as [number, number, number] },
        { pos: [0, 1.35, 16.6] as [number, number, number], size: [48, 0.72, 0.07] as [number, number, number] },
        { pos: [-26.6, 1.35, 0] as [number, number, number], size: [0.07, 0.72, 32] as [number, number, number] },
      ].map((rail, i) => (
        <mesh key={i} position={rail.pos}>
          <boxGeometry args={rail.size} />
          <meshPhysicalMaterial color="#93C5FD" transparent opacity={0.22} roughness={0.1} />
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
        raycast={() => null}
      >
        <meshStandardMaterial roughness={0.34} metalness={0.14} />
      </instancedMesh>

      {/* Recessed Concrete Vomitory Portals with Illuminated Threshold & Section Plaques */}
      {vomitories.map((v) => {
        if (arenaConfig === 'CONCERT' && v.code === '112') return null;
        return (
          <group key={v.code} position={v.pos} rotation={[0, v.rotY, 0]}>
            <mesh>
              <boxGeometry args={[2.5, 2.3, 1.8]} />
              <meshStandardMaterial color="#050911" roughness={0.9} />
            </mesh>
            <mesh position={[0, -0.95, 0.85]}>
              <planeGeometry args={[2.1, 0.22]} />
              <meshBasicMaterial color="#E9B94B" />
            </mesh>
            <mesh position={[0, 1.25, 0.92]}>
              <planeGeometry args={[1.65, 0.8]} />
              <meshBasicMaterial map={getSectionPlaqueTexture(v.code, '#E9B94B')} />
            </mesh>
          </group>
        );
      })}

      {/* Structural Bowl Outer Backing Walls */}
      <mesh position={[0, 5.2, -28.6]}>
        <boxGeometry args={[66, 10.6, 1.0]} />
        <meshStandardMaterial color="#0A111F" roughness={0.88} />
      </mesh>
      <mesh position={[0, 5.2, 28.6]}>
        <boxGeometry args={[66, 10.6, 1.0]} />
        <meshStandardMaterial color="#0A111F" roughness={0.88} />
      </mesh>
      <mesh position={[-36.5, 5.2, 0]}>
        <boxGeometry args={[1.0, 10.6, 54]} />
        <meshStandardMaterial color="#0A111F" roughness={0.88} />
      </mesh>
      <mesh position={[36.5, 5.2, 0]}>
        <boxGeometry args={[1.0, 10.6, 54]} />
        <meshStandardMaterial color="#0A111F" roughness={0.88} />
      </mesh>

      {/* ================================================================= */}
      {/* VIP SUITES GALLERY (Clean Terrace — Unobstructed Sightlines!)     */}
      {/* ================================================================= */}
      <group>
        {/* Warm Copper/Timber VIP Terrace Floor Slabs (under VIP seats at y=7.4, z=±24.2) */}
        <mesh position={[0, 7.26, -25.4]} receiveShadow>
          <boxGeometry args={[56, 0.26, 5.8]} />
          <meshStandardMaterial
            color="#3D291C"
            emissive="#8F5528"
            emissiveIntensity={vipHighlighted ? 0.55 : 0.24}
            roughness={0.55}
          />
        </mesh>
        <mesh position={[0, 7.26, 25.4]} receiveShadow>
          <boxGeometry args={[56, 0.26, 5.8]} />
          <meshStandardMaterial
            color="#3D291C"
            emissive="#8F5528"
            emissiveIntensity={vipHighlighted ? 0.55 : 0.24}
            roughness={0.55}
          />
        </mesh>
        <mesh position={[-33.0, 7.26, 0]}>
          <boxGeometry args={[4.5, 0.26, 46]} />
          <meshStandardMaterial
            color="#3D291C"
            emissive="#8F5528"
            emissiveIntensity={vipHighlighted ? 0.55 : 0.2}
            roughness={0.55}
          />
        </mesh>
        <mesh position={[33.0, 7.26, 0]}>
          <boxGeometry args={[4.5, 0.26, 46]} />
          <meshStandardMaterial
            color="#3D291C"
            emissive="#8F5528"
            emissiveIntensity={vipHighlighted ? 0.55 : 0.2}
            roughness={0.55}
          />
        </mesh>

        {/* Low Front Tempered Glass Balustrade (sits below seated eye height so court view stays clear!) */}
        {[
          { pos: [0, 7.64, -22.75] as [number, number, number], size: [54, 0.56, 0.08] as [number, number, number] },
          { pos: [0, 7.64, 22.75] as [number, number, number], size: [54, 0.56, 0.08] as [number, number, number] },
          { pos: [-31.0, 7.64, 0] as [number, number, number], size: [0.08, 0.56, 44] as [number, number, number] },
          { pos: [31.0, 7.64, 0] as [number, number, number], size: [0.08, 0.56, 44] as [number, number, number] },
        ].map((rail, i) => (
          <mesh key={`vip-rail-${i}`} position={rail.pos} raycast={() => null}>
            <boxGeometry args={rail.size} />
            <meshPhysicalMaterial
              color={vipHighlighted ? '#38BDF8' : '#E9B94B'}
              transparent
              opacity={0.28}
              roughness={0.12}
              metalness={0.4}
            />
          </mesh>
        ))}

        {/* Warm Backlit VIP Hospitality Lounge Sofas & Tables BEHIND VIP Suites (z=±27.2) */}
        {[-16.5, -5.5, 5.5, 16.5].map((sx) => (
          <group key={`vip-sofa-${sx}`} position={[sx, 7.45, -27.2]}>
            <mesh position={[0, 0.3, 0]}>
              <boxGeometry args={[2.8, 0.52, 0.9]} />
              <meshStandardMaterial color="#5B3B28" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.25, 1.05]}>
              <boxGeometry args={[1.4, 0.32, 0.55]} />
              <meshStandardMaterial color="#E9B94B" emissive="#E9B94B" emissiveIntensity={0.28} />
            </mesh>
          </group>
        ))}

        {/* Sponsor's Lounge Bar Counter on East Mezzanine */}
        <group position={[33.2, 7.6, 0]}>
          <mesh>
            <boxGeometry args={[1.2, 1.0, 9.0]} />
            <meshStandardMaterial color="#1457A6" emissive="#1457A6" emissiveIntensity={0.4} />
          </mesh>
          <mesh position={[0, 0.55, 0]}>
            <boxGeometry args={[1.5, 0.12, 9.2]} />
            <meshStandardMaterial color="#E9B94B" metalness={0.5} roughness={0.3} />
          </mesh>
        </group>

        {/* Architectural Lower Bowl Fascia + LED Ribbon (y=6.55) */}
        {[
          { pos: [0, 6.72, -22.55] as [number, number, number], rot: [0, 0, 0] as [number, number, number], w: 54 },
          { pos: [0, 6.72, 22.55] as [number, number, number], rot: [0, Math.PI, 0] as [number, number, number], w: 54 },
          { pos: [-30.8, 6.72, 0] as [number, number, number], rot: [0, Math.PI / 2, 0] as [number, number, number], w: 44 },
          { pos: [30.8, 6.72, 0] as [number, number, number], rot: [0, -Math.PI / 2, 0] as [number, number, number], w: 44 },
        ].map((led, i) => (
          <mesh key={`led-lower-${i}`} position={led.pos} rotation={led.rot} raycast={() => null}>
            <planeGeometry args={[led.w, 0.78]} />
            <meshStandardMaterial
              ref={i === 0 ? ribbonLowerRef : undefined}
              map={ledRibbonTex}
              emissiveMap={ledRibbonTex}
              emissive="#FFFFFF"
              emissiveIntensity={1.05}
            />
          </mesh>
        ))}

        {/* Architectural Tier Signage Fascias (matching video 00:06–00:10 & 00:21–00:29) */}
        {/* North & South Lower Bowl Price Fascias */}
        {[
          { pos: [-14, 5.75, -22.5] as [number, number, number], rot: [0, 0, 0] as [number, number, number], tex: lowerFasciaTex, w: 18 },
          { pos: [14, 5.75, -22.5] as [number, number, number], rot: [0, 0, 0] as [number, number, number], tex: brandFasciaTex, w: 18 },
          { pos: [14, 5.75, 22.5] as [number, number, number], rot: [0, Math.PI, 0] as [number, number, number], tex: lowerFasciaTex, w: 18 },
          { pos: [-14, 5.75, 22.5] as [number, number, number], rot: [0, Math.PI, 0] as [number, number, number], tex: brandFasciaTex, w: 18 },
          // VIP Suites Header Fascia above VIP Suite Terrace
          { pos: [0, 9.75, -24.8] as [number, number, number], rot: [0, 0, 0] as [number, number, number], tex: vipFasciaTex, w: 24 },
          { pos: [0, 9.75, 24.8] as [number, number, number], rot: [0, Math.PI, 0] as [number, number, number], tex: vipFasciaTex, w: 24 },
          // Upper Bowl Fascia
          { pos: [-16, 9.75, -24.8] as [number, number, number], rot: [0, 0, 0] as [number, number, number], tex: upperFasciaTex, w: 15 },
          { pos: [16, 9.75, 24.8] as [number, number, number], rot: [0, Math.PI, 0] as [number, number, number], tex: upperFasciaTex, w: 15 },
        ].map((sign, i) => (
          <mesh key={`fascia-${i}`} position={sign.pos} rotation={sign.rot} raycast={() => null}>
            <planeGeometry args={[sign.w, 1.05]} />
            <meshBasicMaterial map={sign.tex} />
          </mesh>
        ))}

        {/* Upper Mezzanine LED Ribbon (y=10.0) */}
        {[
          { pos: [0, 10.48, -25.1] as [number, number, number], rot: [0, 0, 0] as [number, number, number], w: 54 },
          { pos: [0, 10.48, 25.1] as [number, number, number], rot: [0, Math.PI, 0] as [number, number, number], w: 54 },
          { pos: [-33.2, 10.48, 0] as [number, number, number], rot: [0, Math.PI / 2, 0] as [number, number, number], w: 44 },
          { pos: [33.2, 10.48, 0] as [number, number, number], rot: [0, -Math.PI / 2, 0] as [number, number, number], w: 44 },
        ].map((led, i) => (
          <mesh key={`led-upper-${i}`} position={led.pos} rotation={led.rot} raycast={() => null}>
            <planeGeometry args={[led.w, 0.72]} />
            <meshStandardMaterial
              ref={i === 0 ? ribbonUpperRef : undefined}
              map={upperRibbonTex}
              emissiveMap={upperRibbonTex}
              emissive="#FFFFFF"
              emissiveIntensity={1.05}
            />
          </mesh>
        ))}
      </group>

      {/* Public Concourses Portal Wall & CIP / Press Cutaway Rooms (visible in Explore Mode) */}
      {(cameraStage === 'EXPLORE_BOWL' || cameraStage === 'EXPLORE_AREA') && (
        <group>
          <mesh position={[0, 4.6, 30.8]}>
            <planeGeometry args={[14, 6.2]} />
            <meshStandardMaterial
              map={concourseTex}
              emissive="#E9B94B"
              emissiveIntensity={concourseHighlighted ? 0.35 : 0.08}
            />
          </mesh>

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
      )}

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
            <group key={x} position={[x, 16.5, 0]}>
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

          {/* Center-Hung 4-Sided Square LED Jumbotron */}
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
