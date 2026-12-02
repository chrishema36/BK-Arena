import { useEffect, useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BK_ARENA_SPACES, formatRWF } from '@bk-arena/shared';
import { useArenaStore } from '../stores/useArenaStore';
import {
  createBowlSeatGeometry,
  createCourtsideChairGeometry,
  createVipArmchairGeometry,
} from './chairGeometry';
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
  geoKind: 'BOWL' | 'VIP' | 'COURTSIDE';
}

/* Tier studio (non-ticketing) base colors */
const TIER_STUDIO_COLORS: Record<string, THREE.Color[]> = {
  BOWL: [new THREE.Color('#1457A6'), new THREE.Color('#1D63C9'), new THREE.Color('#E9B94B')],
  VIP: [new THREE.Color('#8B5E3C'), new THREE.Color('#A0703F'), new THREE.Color('#F5F0E8')],
  COURTSIDE: [new THREE.Color('#0D1117'), new THREE.Color('#161B26'), new THREE.Color('#E9B94B')],
};

/* Ticketing mode seat status colors */
const SEAT_STATUS_COLORS = {
  HOVERED: new THREE.Color('#F5E6C8'),
  IN_BASKET: new THREE.Color('#2563EB'),
  RESERVED: new THREE.Color('#E9B94B'),
  SOLD: new THREE.Color('#1E293B'),
  BLOCKED: new THREE.Color('#1E293B'),
  ACCESSIBLE: new THREE.Color('#06B6D4'),
  HEAT_HIGH: new THREE.Color('#22C55E'),
  HEAT_LOW: new THREE.Color('#F59E0B'),
};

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

function geoKindForTier(tier: string): 'BOWL' | 'VIP' | 'COURTSIDE' {
  if (tier === 'VIP') return 'VIP';
  if (tier === 'COURTSIDE') return 'COURTSIDE';
  return 'BOWL';
}

/* One instanced mesh per geometry kind */
function TierInstancedSeats({
  items,
  kind,
}: {
  items: WorldSeatItem[];
  kind: 'BOWL' | 'VIP' | 'COURTSIDE';
}) {
  const instancedRef = useRef<THREE.InstancedMesh>(null);
  const {
    cameraStage,
    hoveredSeat,
    selectedSectionId,
    basket,
    filterMaxPriceRwf,
    showAvailabilityOverlay,
    setHoveredSeat,
    setSelectedSectionId,
    setSeatViewTarget,
    setCameraStage,
    setCursorLabel,
    pushToast,
    quickMultiSelect,
    setBasket,
    activeEvent,
    seatMap,
  } = useArenaStore();

  const geo = useMemo(() => {
    if (kind === 'VIP') return createVipArmchairGeometry();
    if (kind === 'COURTSIDE') return createCourtsideChairGeometry();
    return createBowlSeatGeometry();
  }, [kind]);

  const basketSeatIds = useMemo(() => new Set(basket.map((b) => b.seatId)), [basket]);

  const isTicketingMode =
    cameraStage === 'SEAT_MAP_OVERHEAD' ||
    cameraStage === 'SECTION_ZOOM' ||
    cameraStage === 'SEAT_VIEW';

  useEffect(() => {
    const mesh = instancedRef.current;
    if (!mesh || items.length === 0) return;

    const dummy = new THREE.Object3D();
    const studioPalette = TIER_STUDIO_COLORS[kind];

    items.forEach((item, idx) => {
      const isHovered = hoveredSeat?.seat.id === item.seat.id;
      const isSectionFocused =
        cameraStage === 'SECTION_ZOOM' && selectedSectionId === item.section.id;

      dummy.position.copy(item.worldPos);
      dummy.rotation.set(0, item.rotY, 0);
      const scale = isHovered ? 1.32 : isSectionFocused ? 1.05 : 0.96;
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);

      /* ── Color selection logic ── */
      let color: THREE.Color;

      if (!isTicketingMode) {
        // Studio architectural mosaic
        color = studioPalette[(idx * 7 + item.seat.seatNumber * 3) % studioPalette.length];
      } else if (isHovered) {
        color = SEAT_STATUS_COLORS.HOVERED;
      } else if (item.inBasket) {
        color = SEAT_STATUS_COLORS.IN_BASKET;
      } else if (item.seat.status === 'SOLD') {
        color = SEAT_STATUS_COLORS.SOLD;
      } else if (item.seat.status === 'RESERVED') {
        color = SEAT_STATUS_COLORS.RESERVED;
      } else if (item.seat.status === 'BLOCKED') {
        color = SEAT_STATUS_COLORS.BLOCKED;
      } else if (showAvailabilityOverlay && item.section.availableSeats > 0) {
        // Availability heatmap: green (plenty) → amber (scarce)
        const total = item.section.availableSeats + item.section.occupiedSeats;
        const ratio = total > 0 ? item.section.availableSeats / total : 1;
        color = SEAT_STATUS_COLORS.HEAT_HIGH.clone().lerp(
          SEAT_STATUS_COLORS.HEAT_LOW,
          1 - Math.min(1, ratio)
        );
      } else if (item.seat.isAccessible) {
        color = SEAT_STATUS_COLORS.ACCESSIBLE;
      } else if (!item.matchesFilter && cameraStage === 'SEAT_MAP_OVERHEAD') {
        color = SEAT_STATUS_COLORS.SOLD;
      } else {
        // Available: keep authentic tier color
        color = studioPalette[item.seat.seatNumber % studioPalette.length];
      }

      mesh.setColorAt(idx, color);
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [items, hoveredSeat, isTicketingMode, cameraStage, selectedSectionId, showAvailabilityOverlay, kind]);

  const handleSeatPointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (cameraStage !== 'SECTION_ZOOM' && cameraStage !== 'SEAT_MAP_OVERHEAD') return;
    e.stopPropagation();
    if (typeof e.instanceId !== 'number') return;
    const item = items[e.instanceId];
    if (!item) return;

    if (cameraStage === 'SECTION_ZOOM') {
      setHoveredSeat({ section: item.section, rowLabel: item.rowLabel, seat: item.seat });
      setCursorLabel(
        `ROW ${item.rowLabel} · SEAT ${item.seat.seatNumber} · ${formatRWF(item.seat.priceRwf)}`
      );
    }
  };

  const handleSeatClick = async (e: ThreeEvent<MouseEvent>) => {
    if (
      cameraStage === 'HERO_AERIAL' ||
      cameraStage === 'EXPLORE_BOWL' ||
      cameraStage === 'EXPLORE_AREA'
    ) {
      return;
    }
    e.stopPropagation();
    if (typeof e.instanceId !== 'number') return;
    const item = items[e.instanceId];
    if (!item) return;

    if (cameraStage === 'SEAT_MAP_OVERHEAD') {
      setSelectedSectionId(item.section.id);
      setCameraStage('SECTION_ZOOM');
      return;
    }

    // SECTION_ZOOM: default = instant View From Seat like the reference video
    if (!quickMultiSelect) {
      if (item.seat.status !== 'AVAILABLE' && !item.inBasket) {
        pushToast({
          type: 'warning',
          title: `Seat ${item.rowLabel}-${item.seat.seatNumber} unavailable`,
          detail: `Status is currently ${item.seat.status.toLowerCase()}. Please choose an available seat.`,
        });
        return;
      }
      setSelectedSectionId(item.section.id);
      setSeatViewTarget({ section: item.section, rowLabel: item.rowLabel, seat: item.seat });
      setCameraStage('SEAT_VIEW');
      return;
    }

    // Quick Multi-Pick mode: toggle seat in basket without entering seat view
    if (item.seat.status !== 'AVAILABLE' && !item.inBasket) {
      pushToast({
        type: 'warning',
        title: `Seat ${item.rowLabel}-${item.seat.seatNumber} unavailable`,
        detail: `Status is currently ${item.seat.status.toLowerCase()}.`,
      });
      return;
    }
    // NOTE: server hold is performed from the SeatSelectionPage dock;
    // here we stage the selection locally for the dock's confirm action.
    if (item.inBasket) {
      setBasket(basket.filter((b) => b.seatId !== item.seat.id));
    } else if (item.seat.inventoryId) {
      setBasket([
        ...basket,
        {
          inventoryId: item.seat.inventoryId,
          seatId: item.seat.id,
          sectionId: item.section.id,
          sectionName: item.section.name,
          sectionCode: item.section.code,
          rowLabel: item.rowLabel,
          seatNumber: item.seat.seatNumber,
          gateLabel: item.section.gateLabel,
          basePriceRwf: item.seat.priceRwf,
          ticketCategoryId: 'standard',
          ticketCategoryName: 'Standard',
          unitPriceRwf: item.seat.priceRwf,
          isAccessible: item.seat.isAccessible,
        },
      ]);
    }
  };

  if (items.length === 0) return null;

  return (
    <instancedMesh
      ref={instancedRef}
      args={[geo, undefined, items.length]}
      onPointerMove={handleSeatPointerMove}
      onPointerOut={() => {
        setHoveredSeat(null);
        setCursorLabel(null);
      }}
      onClick={handleSeatClick}
    >
      <meshStandardMaterial
        roughness={kind === 'VIP' ? 0.55 : 0.38}
        metalness={kind === 'COURTSIDE' ? 0.3 : 0.14}
      />
    </instancedMesh>
  );
}

export function ArenaSeating3D() {
  const {
    cameraStage,
    seatMap,
    basket,
    hoveredSection,
    selectedSectionId,
    filterMaxPriceRwf,
    filterTier,
    filterAreaSide,
    filterAccessibleOnly,
    activeSpaceId,
    setHoveredSection,
    setSelectedSectionId,
    setCameraStage,
    setActiveSpaceId,
    setCursorLabel,
  } = useArenaStore();

  const sections = seatMap?.sections ?? [];
  const basketSet = useMemo(() => new Set(basket.map((b) => b.seatId)), [basket]);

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
          const basketNow = basketSet.has(seat.id);
          out.push({
            key: seat.id,
            section: sec,
            rowLabel: row.label,
            seat,
            worldPos: computeSeatWorldPosition(sec, seat),
            rotY: sec.rotationY,
            inBasket: basketNow,
            matchesFilter: secMatches && seat.priceRwf <= filterMaxPriceRwf,
            geoKind: geoKindForTier(sec.tier),
          });
        }
      }
    }
    return out;
  }, [sections, filterTier, filterAreaSide, filterAccessibleOnly, filterMaxPriceRwf, basketSet]);

  // Split seats by geometry kind
  const seatsByKind = useMemo(() => {
    const bowl: WorldSeatItem[] = [];
    const vip: WorldSeatItem[] = [];
    const courtside: WorldSeatItem[] = [];
    for (const s of worldSeats) {
      if (s.geoKind === 'VIP') vip.push(s);
      else if (s.geoKind === 'COURTSIDE') courtside.push(s);
      else bowl.push(s);
    }
    return { bowl, vip, courtside };
  }, [worldSeats]);

  const beaconGroupRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (beaconGroupRef.current) {
      const s = 1 + Math.sin(clock.getElapsedTime() * 2.5) * 0.1;
      beaconGroupRef.current.children.forEach((c) => c.scale.setScalar(s));
    }
  });

  return (
    <group>
      <TierInstancedSeats items={seatsByKind.bowl} kind="BOWL" />
      <TierInstancedSeats items={seatsByKind.vip} kind="VIP" />
      <TierInstancedSeats items={seatsByKind.courtside} kind="COURTSIDE" />

      {/* Minimal architectural tier leader callouts in overhead view */}
      {cameraStage === 'SEAT_MAP_OVERHEAD' &&
        sections
          .filter((sec, i) => i % 4 === 0) // Only every 4th section gets a label to avoid clutter
          .map((sec) => {
            const matches =
              (filterTier === 'ANY' || sec.tier === filterTier) &&
              (filterAreaSide === 'ANY' || sec.areaSide === filterAreaSide) &&
              (!filterAccessibleOnly || sec.isAccessible) &&
              sec.minPriceRwf <= filterMaxPriceRwf;

            return (
              <group
                key={`leader-${sec.id}`}
                position={[sec.posX, sec.posY + 2.0, sec.posZ]}
                rotation={[0, sec.rotationY, 0]}
              >
                <mesh
                  position={[0, 0, 1.4]}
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
                  <planeGeometry args={[1.8, 0.55]} />
                  <meshBasicMaterial
                    map={getSectionPlaqueTexture(
                      sec.code,
                      hoveredSection?.id === sec.id ? '#E9B94B' : matches ? '#38BDF8' : '#334155'
                    )}
                    transparent
                    opacity={matches ? 0.92 : 0.35}
                  />
                </mesh>
              </group>
            );
          })}

      {/* Architectural facility ring pins in Explore Mode */}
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
