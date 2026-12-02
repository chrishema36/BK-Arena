import { useEffect, useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BK_ARENA_SPACES, formatRWF } from '@bk-arena/shared';
import { useArenaStore } from '../stores/useArenaStore';
import { createSculptedChairGeometry } from './chairGeometry';
import { getSectionPlaqueTexture } from './proceduralTextures';
import type { SeatNode, SeatingSectionNode } from '../types';

export interface WorldSeatItem {
  key: string;
  section: SeatingSectionNode;
  rowLabel: string;
  seat: SeatNode;
  worldPos: THREE.Vector3;
  rotY: number;
  inBasket: boolean;
  matchesFilter: boolean;
}

const SEAT_STATUS_COLORS = {
  AVAILABLE: new THREE.Color('#22C55E'),
  ACCESSIBLE: new THREE.Color('#06B6D4'),
  SELECTED: new THREE.Color('#2563EB'),
  RESERVED: new THREE.Color('#E9B94B'),
  SOLD: new THREE.Color('#475569'),
  BLOCKED: new THREE.Color('#334155'),
  DIMMED: new THREE.Color('#1E293B'),
};

const ARCHITECTURAL_MOSAIC = [
  new THREE.Color('#1457A6'),
  new THREE.Color('#1457A6'),
  new THREE.Color('#1D63C9'),
  new THREE.Color('#E9B94B'),
  new THREE.Color('#E9B94B'),
  new THREE.Color('#15803D'),
];

export function computeSeatWorldPosition(
  section: SeatingSectionNode,
  seat: SeatNode
): THREE.Vector3 {
  const cos = Math.cos(section.rotationY);
  const sin = Math.sin(section.rotationY);
  const wx = section.posX + seat.localX * cos + seat.localZ * sin;
  const wy = section.posY + seat.localY;
  const wz = section.posZ - seat.localX * sin + seat.localZ * cos;
  return new THREE.Vector3(wx, wy, wz);
}

export function ArenaSeating3D() {
  const {
    cameraStage,
    seatMap,
    hoveredSection,
    selectedSectionId,
    hoveredSeat,
    basket,
    filterMaxPriceRwf,
    filterTier,
    filterAreaSide,
    filterAccessibleOnly,
    activeSpaceId,
    setHoveredSection,
    setSelectedSectionId,
    setHoveredSeat,
    setSeatViewTarget,
    setCameraStage,
    setActiveSpaceId,
    setCursorLabel,
    pushToast,
  } = useArenaStore();

  const instancedRef = useRef<THREE.InstancedMesh>(null);
  const chairGeo = useMemo(() => createSculptedChairGeometry(), []);
  const basketSeatIds = useMemo(() => new Set(basket.map((b) => b.seatId)), [basket]);

  const sections = seatMap?.sections ?? [];
  const isTicketingMode =
    cameraStage === 'SEAT_MAP_OVERHEAD' ||
    cameraStage === 'SECTION_ZOOM' ||
    cameraStage === 'SEAT_VIEW';

  const worldSeats: WorldSeatItem[] = useMemo(() => {
    const out: WorldSeatItem[] = [];
    for (const sec of sections) {
      const secMatches =
        (filterTier === 'ANY' || sec.tier === filterTier) &&
        (filterAreaSide === 'ANY' || sec.areaSide === filterAreaSide) &&
        (!filterAccessibleOnly || sec.isAccessible) &&
        sec.minPriceRwf <= filterMaxPriceRwf;

      for (const row of sec.rows) {
        for (const seat of row.seats) {
          out.push({
            key: seat.id,
            section: sec,
            rowLabel: row.label,
            seat,
            worldPos: computeSeatWorldPosition(sec, seat),
            rotY: sec.rotationY,
            inBasket: basketSeatIds.has(seat.id),
            matchesFilter: secMatches && seat.priceRwf <= filterMaxPriceRwf,
          });
        }
      }
    }
    return out;
  }, [sections, basketSeatIds, filterTier, filterAreaSide, filterAccessibleOnly, filterMaxPriceRwf]);

  useEffect(() => {
    const mesh = instancedRef.current;
    if (!mesh || worldSeats.length === 0) return;

    const dummy = new THREE.Object3D();
    worldSeats.forEach((item, idx) => {
      const isHovered = hoveredSeat?.seat.id === item.seat.id;
      const isSectionFocused =
        cameraStage === 'SECTION_ZOOM' && selectedSectionId === item.section.id;

      dummy.position.copy(item.worldPos);
      dummy.rotation.set(0, item.rotY, 0);
      const scale = isHovered ? 1.28 : isSectionFocused ? 1.05 : 0.96;
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);

      if (!isTicketingMode) {
        const mosaicColor =
          ARCHITECTURAL_MOSAIC[(idx * 7 + item.seat.seatNumber * 3) % ARCHITECTURAL_MOSAIC.length];
        mesh.setColorAt(idx, mosaicColor);
      } else if (item.inBasket) {
        mesh.setColorAt(idx, SEAT_STATUS_COLORS.SELECTED);
      } else if (item.seat.status === 'SOLD') {
        mesh.setColorAt(idx, SEAT_STATUS_COLORS.SOLD);
      } else if (item.seat.status === 'RESERVED') {
        mesh.setColorAt(idx, SEAT_STATUS_COLORS.RESERVED);
      } else if (item.seat.status === 'BLOCKED') {
        mesh.setColorAt(idx, SEAT_STATUS_COLORS.BLOCKED);
      } else if (!item.matchesFilter && cameraStage === 'SEAT_MAP_OVERHEAD') {
        mesh.setColorAt(idx, SEAT_STATUS_COLORS.DIMMED);
      } else if (item.seat.isAccessible) {
        mesh.setColorAt(idx, SEAT_STATUS_COLORS.ACCESSIBLE);
      } else {
        mesh.setColorAt(idx, SEAT_STATUS_COLORS.AVAILABLE);
      }
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [worldSeats, hoveredSeat, isTicketingMode, cameraStage, selectedSectionId]);

  const handleSeatPointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (cameraStage !== 'SECTION_ZOOM' && cameraStage !== 'SEAT_MAP_OVERHEAD') return;
    e.stopPropagation();
    if (typeof e.instanceId !== 'number') return;
    const item = worldSeats[e.instanceId];
    if (!item) return;

    if (cameraStage === 'SECTION_ZOOM') {
      setHoveredSeat({ section: item.section, rowLabel: item.rowLabel, seat: item.seat });
      setCursorLabel(
        item.seat.status === 'AVAILABLE'
          ? `ROW ${item.rowLabel} · SEAT ${item.seat.seatNumber}`
          : item.seat.status
      );
    }
  };

  const handleSeatClick = (e: ThreeEvent<MouseEvent>) => {
    if (
      cameraStage === 'HERO_AERIAL' ||
      cameraStage === 'EXPLORE_BOWL' ||
      cameraStage === 'EXPLORE_AREA'
    ) {
      return;
    }
    e.stopPropagation();
    if (typeof e.instanceId !== 'number') return;
    const item = worldSeats[e.instanceId];
    if (!item) return;

    if (cameraStage === 'SEAT_MAP_OVERHEAD') {
      setSelectedSectionId(item.section.id);
      setCameraStage('SECTION_ZOOM');
      return;
    }

    if (item.seat.status !== 'AVAILABLE' && !item.inBasket) {
      pushToast({
        type: 'warning',
        title: `Seat ${item.rowLabel}-${item.seat.seatNumber} unavailable`,
        detail: `Status is currently ${item.seat.status.toLowerCase()}. Please choose a green available seat.`,
      });
      return;
    }

    setSelectedSectionId(item.section.id);
    setSeatViewTarget({ section: item.section, rowLabel: item.rowLabel, seat: item.seat });
    setCameraStage('SEAT_VIEW');
  };

  const beaconGroupRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (beaconGroupRef.current) {
      const s = 1 + Math.sin(clock.getElapsedTime() * 2.5) * 0.1;
      beaconGroupRef.current.children.forEach((c) => c.scale.setScalar(s));
    }
  });

  return (
    <group>
      {/* Instanced Sculpted 3D Molded Stadium Chairs */}
      {worldSeats.length > 0 && (
        <instancedMesh
          ref={instancedRef}
          args={[chairGeo, undefined, worldSeats.length]}
          onPointerMove={handleSeatPointerMove}
          onPointerOut={() => {
            setHoveredSeat(null);
            setCursorLabel(null);
          }}
          onClick={handleSeatClick}
        >
          <meshStandardMaterial roughness={0.38} metalness={0.14} />
        </instancedMesh>
      )}

      {/* Clean 3D Section Pads & Surface Decals in Overhead Seat Map (zero overlapping HTML clutter!) */}
      {cameraStage === 'SEAT_MAP_OVERHEAD' &&
        sections.map((sec) => {
          const isHovered = hoveredSection?.id === sec.id;
          const matches =
            (filterTier === 'ANY' || sec.tier === filterTier) &&
            (filterAreaSide === 'ANY' || sec.areaSide === filterAreaSide) &&
            (!filterAccessibleOnly || sec.isAccessible) &&
            sec.minPriceRwf <= filterMaxPriceRwf;

          const padW = sec.tier === 'FLOOR' ? 9.2 : sec.tier === 'COURTSIDE' ? 10.6 : 6.0;
          const padD = sec.tier === 'UPPER' ? 4.4 : sec.tier === 'VIP' ? 2.5 : 5.0;

          return (
            <group
              key={sec.id}
              position={[
                sec.posX,
                sec.posY + 1.4,
                sec.posZ - (sec.tier === 'UPPER' ? 1.2 : 1.5) * Math.cos(sec.rotationY),
              ]}
              rotation={[0, sec.rotationY, 0]}
            >
              {/* Translucent clickable section zone overlay */}
              <mesh
                position={[0, 0.5, -1.2]}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  setHoveredSection(sec);
                  setCursorLabel(`${sec.name} · ${formatRWF(sec.minPriceRwf)}`);
                }}
                onPointerOut={() => {
                  setHoveredSection(null);
                  setCursorLabel(null);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedSectionId(sec.id);
                  setCameraStage('SECTION_ZOOM');
                }}
              >
                <boxGeometry args={[padW, 1.3, padD]} />
                <meshBasicMaterial
                  color={isHovered ? '#38BDF8' : sec.isAccessible ? '#06B6D4' : '#1457A6'}
                  transparent
                  opacity={isHovered ? 0.36 : matches ? 0.14 : 0.03}
                />
              </mesh>

              {/* Crisp 3D Grounded Section Label Plaque directly inside the 3D scene */}
              <mesh
                position={[0, 1.28, -1.1]}
                rotation={[-Math.PI / 2, 0, 0]}
                raycast={() => null}
              >
                <planeGeometry args={[2.1, 1.05]} />
                <meshBasicMaterial
                  map={getSectionPlaqueTexture(
                    sec.code,
                    isHovered ? '#E9B94B' : matches ? '#38BDF8' : '#334155'
                  )}
                  transparent
                  opacity={matches ? 0.92 : 0.4}
                />
              </mesh>
            </group>
          );
        })}

      {/* Sleek Architectural Facility Ring Pins in Explore Mode */}
      {(cameraStage === 'EXPLORE_BOWL' || cameraStage === 'EXPLORE_AREA') && (
        <group ref={beaconGroupRef}>
          {BK_ARENA_SPACES.map((space) => {
            const isSelected = activeSpaceId === space.id;
            return (
              <group key={space.id} position={space.cameraTarget}>
                <mesh
                  rotation={[-Math.PI / 2, 0, 0]}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveSpaceId(space.id);
                    setCameraStage('EXPLORE_AREA');
                  }}
                >
                  <ringGeometry args={[isSelected ? 1.1 : 0.7, isSelected ? 1.6 : 1.05, 24]} />
                  <meshBasicMaterial
                    color={isSelected ? '#E9B94B' : '#38BDF8'}
                    side={THREE.DoubleSide}
                  />
                </mesh>
                {isSelected && (
                  <Html center distanceFactor={62} position={[0, 1.8, 0]}>
                    <div className="px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap bg-[#E9B94B] text-[#071426] border border-white shadow-gold">
                      {space.name}
                    </div>
                  </Html>
                )}
              </group>
            );
          })}
        </group>
      )}
    </group>
  );
}
