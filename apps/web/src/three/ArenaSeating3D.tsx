import { useEffect, useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BK_ARENA_SPACES, formatRWF } from '@bk-arena/shared';
import { useArenaStore } from '../stores/useArenaStore';
import { api, getOrCreateSessionToken } from '../services/api';
import {
  createBowlSeatGeometry,
  createCourtsideChairGeometry,
  createVipArmchairGeometry,
} from './chairGeometry';
import type { BasketSeatEntry, SeatNode, SeatingSectionNode } from '../types';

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

/* ── Real BK Arena / Kigali Arena seat color mosaic ──
 * From reference screenshots: bold teal #009DAA and bright gold #F5C800
 * in clear alternating blocks of ~4 seats — very visible from overhead
 * VIP: warm tan leather
 * Courtside: near-black dark charcoal
 */
const TIER_STUDIO_COLORS: Record<string, THREE.Color[]> = {
  BOWL: [
    new THREE.Color('#009DAA'), // teal — dominant
    new THREE.Color('#009DAA'), // teal
    new THREE.Color('#009DAA'), // teal
    new THREE.Color('#F5C800'), // bright gold — accent
    new THREE.Color('#009DAA'), // teal
    new THREE.Color('#009DAA'), // teal
    new THREE.Color('#F5C800'), // gold
    new THREE.Color('#009DAA'), // teal
  ],
  VIP: [
    new THREE.Color('#C9A87A'), // warm tan leather
    new THREE.Color('#B8936A'), // darker tan
    new THREE.Color('#E8D0A8'), // ivory
  ],
  COURTSIDE: [
    new THREE.Color('#1A1A2E'),
    new THREE.Color('#16213E'),
    new THREE.Color('#0F3460'),
  ],
};

const SEAT_COLORS = {
  HOVERED: new THREE.Color('#F5E6C8'),
  IN_BASKET: new THREE.Color('#2E7BFF'),
  RESERVED: new THREE.Color('#E9B94B'),
  SOLD: new THREE.Color('#232D40'),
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

/**
 * Remap section position from grid to elliptical bowl —  makes the arena circular.
 * Sections are seeded on a rectangular grid (N/S/E/W sides); this wraps them onto
 * a smooth ellipse so the bowl looks like Halden's circular layout.
 */
function remapSectionToCircularBowl(section: SeatingSectionNode): {
  posX: number;
  posZ: number;
  rotationY: number;
} {
  // Define the ellipse radii (wider East-West, narrower North-South for realistic oval)
  const radiusX = 32;  // East-West semi-axis
  const radiusZ = 25;  // North-South semi-axis

  const origX = section.posX;
  const origZ = section.posZ;

  // Calculate angle from center — which side of the bowl is this section on?
  let angle = Math.atan2(origZ, origX);

  // Map to ellipse: x = radiusX * cos(θ), z = radiusZ * sin(θ)
  const circularX = radiusX * Math.cos(angle);
  const circularZ = radiusZ * Math.sin(angle);

  // Rotation: face inward toward center court (angle + π)
  const facingRotation = angle + Math.PI;

  return {
    posX: circularX,
    posZ: circularZ,
    rotationY: facingRotation,
  };
}

function geoKindForTier(tier: string): 'BOWL' | 'VIP' | 'COURTSIDE' {
  if (tier === 'VIP') return 'VIP';
  if (tier === 'COURTSIDE') return 'COURTSIDE';
  return 'BOWL';
}

/** Estimate a section's world footprint (width × depth) from its row/seat data */
function sectionFootprint(sec: SeatingSectionNode): { w: number; d: number } {
  const seatsPerRow = sec.rows[0]?.seats.length ?? 8;
  const rows = sec.rows.length;
  const w = Math.max(seatsPerRow * 0.62 + 1.2, 3.2);
  const d = Math.max(rows * 1.08 + 1.4, 2.6);
  return { w, d };
}

/* ═══════════════════════════════════════════════════════════════════════════
 * TIER INSTANCED SEATS — one InstancedMesh per chair geometry kind
 * ══════════════════════════════════════════════════════════════════════════ */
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
    hoveredSection,
    selectedSectionId,
    showAvailabilityOverlay,
    setHoveredSeat,
    setCursorLabel,
    pushToast,
    quickMultiSelect,
  } = useArenaStore();

  const geo = useMemo(() => {
    if (kind === 'VIP') return createVipArmchairGeometry();
    if (kind === 'COURTSIDE') return createCourtsideChairGeometry();
    return createBowlSeatGeometry();
  }, [kind]);

  const isTicketingMode =
    cameraStage === 'SEAT_MAP_OVERHEAD' ||
    cameraStage === 'SECTION_ZOOM' ||
    cameraStage === 'SEAT_VIEW';

  useEffect(() => {
    const mesh = instancedRef.current;
    if (!mesh || items.length === 0) return;

    const dummy = new THREE.Object3D();
    const palette = TIER_STUDIO_COLORS[kind];
    const tmp = new THREE.Color();

    items.forEach((item, idx) => {
      const isHovered = hoveredSeat?.seat.id === item.seat.id;
      const isSectionHovered = hoveredSection?.id === item.section.id;
      const isSectionFocused =
        cameraStage === 'SECTION_ZOOM' && selectedSectionId === item.section.id;

      dummy.position.copy(item.worldPos);
      dummy.rotation.set(0, item.rotY, 0);
      // Hovered seat pops up clearly; focused section slightly enlarged
      const scale = isHovered ? 1.34 : isSectionFocused ? 1.08 : 1.0;
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);

      /* ── Color logic ── */
      if (isHovered) {
        tmp.copy(SEAT_COLORS.HOVERED);
      } else if (item.inBasket) {
        tmp.copy(SEAT_COLORS.IN_BASKET);
      } else if (item.seat.status === 'SOLD') {
        tmp.copy(SEAT_COLORS.SOLD);
      } else if (item.seat.status === 'RESERVED') {
        tmp.copy(SEAT_COLORS.RESERVED);
      } else if (item.seat.status === 'BLOCKED') {
        tmp.copy(SEAT_COLORS.SOLD);
      } else if (item.seat.isAccessible) {
        tmp.copy(SEAT_COLORS.ACCESSIBLE);
      } else if (
        showAvailabilityOverlay &&
        isTicketingMode &&
        item.section.availableSeats > 0
      ) {
        const total = item.section.availableSeats + item.section.occupiedSeats;
        const ratio = total > 0 ? item.section.availableSeats / total : 1;
        tmp.copy(SEAT_COLORS.HEAT_HIGH).lerp(SEAT_COLORS.HEAT_LOW, 1 - Math.min(1, ratio));
      } else if (isTicketingMode && !item.matchesFilter) {
        tmp.copy(SEAT_COLORS.SOLD);
      } else {
        // Clean alternating block mosaic — matches the reference screenshot exactly
        // Every 4 seats switches between teal and gold, row offset creates the checkerboard
        const palette = TIER_STUDIO_COLORS[kind];
        const seatsPerRow = item.section.rows[0]?.seats.length ?? 8;
        const seatIdx = idx % Math.max(1, seatsPerRow);
        const rowIdx = Math.floor(idx / Math.max(1, seatsPerRow));
        const blockSize = 4;
        // Alternate block color by seat position + row offset (creates diagonal waves)
        const blockCol = Math.floor(seatIdx / blockSize);
        const blockRow = Math.floor(rowIdx / blockSize);
        // Ensure colorIdx stays within palette bounds
        const rawColorIdx = (blockCol + blockRow) % 2 === 0 ? 0 : 3;
        const colorIdx = Math.min(rawColorIdx, palette.length - 1);

        if (isSectionHovered && cameraStage === 'SEAT_MAP_OVERHEAD') {
          tmp.copy(palette[colorIdx]).lerp(new THREE.Color('#FFFFFF'), 0.22);
        } else {
          tmp.copy(palette[colorIdx]);
        }
      }

      mesh.setColorAt(idx, tmp);
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [
    items,
    hoveredSeat,
    hoveredSection,
    isTicketingMode,
    cameraStage,
    selectedSectionId,
    showAvailabilityOverlay,
    kind,
  ]);

  /* ── Interaction: hover + click ── */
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

    const store = useArenaStore.getState();

    /* Overhead: any seat click selects its SECTION and dives in */
    if (cameraStage === 'SEAT_MAP_OVERHEAD') {
      store.setSelectedSectionId(item.section.id);
      store.setCameraStage('SECTION_ZOOM');
      store.setCursorLabel(null);
      return;
    }

    if (cameraStage !== 'SECTION_ZOOM') return;

    /* ── Quick Multi-Pick mode: click toggles a real 10-minute server hold ── */
    if (quickMultiSelect) {
      if (item.seat.status !== 'AVAILABLE' && !item.inBasket) {
        store.pushToast({
          type: 'warning',
          title: `Seat ${item.rowLabel}-${item.seat.seatNumber} unavailable`,
          detail: `Status is ${item.seat.status.toLowerCase()}.`,
        });
        return;
      }
      if (!item.seat.inventoryId || !store.seatMap) return;

      const std =
        store.seatMap.ticketCategories.find((c: any) => c.slug === 'standard') ||
        store.seatMap.ticketCategories[0];

      const removing = item.inBasket;
      const nextBasket = removing
        ? store.basket.filter((b) => b.seatId !== item.seat.id)
        : [...store.basket, {
            inventoryId: item.seat.inventoryId,
            seatId: item.seat.id,
            sectionId: item.section.id,
            sectionName: item.section.name,
            sectionCode: item.section.code,
            rowLabel: item.rowLabel,
            seatNumber: item.seat.seatNumber,
            gateLabel: item.section.gateLabel,
            basePriceRwf: item.seat.priceRwf,
            ticketCategoryId: std.id,
            ticketCategoryName: std.name,
            unitPriceRwf: Math.round(item.seat.priceRwf * std.priceMultiplier + std.fixedSurchargeRwf),
            isAccessible: item.seat.isAccessible,
          } as BasketSeatEntry];

      try {
        if (nextBasket.length === 0) {
          if (store.reservationId) {
            await api.releaseReservation(store.reservationId);
          }
          store.setBasket([], null, null);
          store.pushToast({ type: 'info', title: 'Seat released', detail: 'Hold removed.' });
        } else {
          const holdRes = await api.holdReservation({
            eventId: store.seatMap.event.id,
            sessionToken: getOrCreateSessionToken(),
            items: nextBasket.map((b) => ({
              inventoryId: b.inventoryId,
              ticketCategoryId: b.ticketCategoryId,
            })),
          });
          const entries: BasketSeatEntry[] = holdRes.items.map((it: any) => ({
            inventoryId: it.inventoryId,
            seatId: it.inventory.seatId,
            sectionId: it.inventory.seat.row.section.id,
            sectionName: it.inventory.seat.row.section.name,
            sectionCode: it.inventory.seat.row.section.code,
            rowLabel: it.inventory.seat.row.label,
            seatNumber: it.inventory.seat.seatNumber,
            gateLabel: it.inventory.seat.row.section.gateLabel,
            basePriceRwf: it.inventory.priceRwf,
            ticketCategoryId: it.ticketCategoryId,
            ticketCategoryName: it.ticketCategory.name,
            unitPriceRwf: it.unitPriceRwf,
            isAccessible: it.inventory.seat.isAccessible,
          }));
          store.setBasket(entries, holdRes.id, holdRes.expiresAt);
          store.pushToast({
            type: 'success',
            title: removing
              ? `Released ${item.section.code} ${item.rowLabel}-${item.seat.seatNumber}`
              : `Held ${item.section.code} ${item.rowLabel}-${item.seat.seatNumber}`,
            detail: removing
              ? 'Seat hold released.'
              : `${entries.length} seat(s) held for 10 minutes.`,
          });
        }

        const refreshed = await api.getSeatMap(store.seatMap.event.slug);
        useArenaStore.getState().setSeatMap(refreshed);
      } catch (err: any) {
        store.pushToast({ type: 'error', title: 'Seat hold failed', detail: err.message });
      }
      return;
    }

    /* ── Default mode: immediate View From Seat (like the reference video) ── */
    if (item.seat.status !== 'AVAILABLE' && !item.inBasket) {
      pushToast({
        type: 'warning',
        title: `Seat ${item.rowLabel}-${item.seat.seatNumber} unavailable`,
        detail: `Status is ${item.seat.status.toLowerCase()}. Choose a seat in its authentic tier color.`,
      });
      return;
    }
    store.setSelectedSectionId(item.section.id);
    store.setSeatViewTarget({ section: item.section, rowLabel: item.rowLabel, seat: item.seat });
    store.setCameraStage('SEAT_VIEW');
    store.setCursorLabel(null);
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
        roughness={kind === 'VIP' ? 0.62 : 0.42}
        metalness={kind === 'COURTSIDE' ? 0.34 : 0.16}
      />
    </instancedMesh>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * OVERHEAD SECTION PAD — large invisible clickable zone + hover glow ring
 * ══════════════════════════════════════════════════════════════════════════ */
function OverheadSectionPad({
  sec,
  matches,
}: {
  sec: SeatingSectionNode;
  matches: boolean;
}) {
  const {
    hoveredSection,
    setHoveredSection,
    setSelectedSectionId,
    setCameraStage,
    setCursorLabel,
  } = useArenaStore();

  const { w, d } = useMemo(() => sectionFootprint(sec), [sec]);
  const isHovered = hoveredSection?.id === sec.id;

  // Ambient section glow ring on the tier deck (visible, elegant)
  const ringColor = isHovered ? '#E9B94B' : matches ? '#2E7BFF' : '#334155';

  return (
    <group position={[sec.posX, sec.posY, sec.posZ]} rotation={[0, sec.rotationY, 0]}>
      {/* Large invisible click pad covering the whole section footprint */}
      <mesh
        position={[0, 1.5, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredSection(sec);
          setCursorLabel(
            `${sec.name} · ${sec.availableSeats} open · ${formatRWF(sec.minPriceRwf)}+`
          );
        }}
        onPointerOut={() => {
          setHoveredSection(null);
          setCursorLabel(null);
        }}
        onClick={(e) => {
          e.stopPropagation();
          setCursorLabel(null);
          setSelectedSectionId(sec.id);
          setCameraStage('SECTION_ZOOM');
        }}
      >
        <boxGeometry args={[w, 2.6, d]} />
        <meshBasicMaterial transparent opacity={isHovered ? 0.22 : 0.02} color={ringColor} depthWrite={false} />
      </mesh>

      {/* Elegant glow outline under the section seats */}
      <mesh position={[0, 0.12, d / 2 - 0.3]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, 0.14]} />
        <meshBasicMaterial color={ringColor} transparent opacity={isHovered ? 0.95 : 0.4} />
      </mesh>
      <mesh position={[0, 0.12, -d / 2 + 0.3]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, 0.14]} />
        <meshBasicMaterial color={ringColor} transparent opacity={isHovered ? 0.95 : 0.4} />
      </mesh>
    </group>
  );
}

/* ── Minimal floating tier callout (COURTSIDE · VIP SUITES · LOWER · UPPER) ── */
function TierCallout({
  label,
  sublabel,
  accent,
  position,
}: {
  label: string;
  sublabel: string;
  accent: string;
  position: [number, number, number];
}) {
  return (
    <Html position={position} center distanceFactor={60} style={{ pointerEvents: 'none' }}>
      <div
        className="flex flex-col items-center px-4 py-2 rounded-2xl bg-[#071426]/88 border backdrop-blur-md whitespace-nowrap"
        style={{ borderColor: accent, boxShadow: `0 0 22px ${accent}44` }}
      >
        <span className="text-[13px] font-extrabold tracking-[0.18em] text-white">{label}</span>
        <span className="text-[10px] font-bold tracking-wider mt-0.5" style={{ color: accent }}>
          {sublabel}
        </span>
      </div>
    </Html>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * MAIN — ArenaSeating3D
 * ══════════════════════════════════════════════════════════════════════════ */
export function ArenaSeating3D() {
  const {
    cameraStage,
    seatMap,
    basket,
    filterMaxPriceRwf,
    filterTier,
    filterAreaSide,
    filterAccessibleOnly,
    activeSpaceId,
    hoveredSeat,
    setActiveSpaceId,
    setCameraStage,
  } = useArenaStore();

  const sections = seatMap?.sections ?? [];
  const basketSet = useMemo(() => new Set(basket.map((b) => b.seatId)), [basket]);

  /* Live per-tier minimum prices for the floating callouts */
  const tierMins = useMemo(() => {
    const minOf = (tier: string) => {
      const list = sections.filter((s) => s.tier === tier).map((s) => s.minPriceRwf);
      return list.length ? Math.min(...list) : 0;
    };
    return {
      courtside: minOf('COURTSIDE'),
      vip: minOf('VIP'),
      lower: minOf('LOWER'),
      upper: minOf('UPPER'),
    };
  }, [sections]);

  const sectionMatches = (sec: SeatingSectionNode) =>
    (filterTier === 'ANY' || sec.tier === filterTier) &&
    (filterAreaSide === 'ANY' || sec.areaSide === filterAreaSide) &&
    (!filterAccessibleOnly || sec.isAccessible) &&
    sec.minPriceRwf <= filterMaxPriceRwf;

  const worldSeats: WorldSeatItem[] = useMemo(() => {
    const out: WorldSeatItem[] = [];
    for (const sec of sections) {
      const secOK = sectionMatches(sec);
      // Circular remapping DISABLED temporarily — need to remap section objects themselves,
      // not just seats, to keep OverheadSectionPad and TierCallout positions in sync
      const effSec = sec;

      for (const row of sec.rows) {
        for (const seat of row.seats) {
          out.push({
            key: seat.id,
            section: effSec,
            rowLabel: row.label,
            seat,
            worldPos: computeSeatWorldPosition(effSec, seat),
            rotY: effSec.rotationY,
            inBasket: basketSet.has(seat.id),
            matchesFilter: secOK && seat.priceRwf <= filterMaxPriceRwf,
            geoKind: geoKindForTier(effSec.tier),
          });
        }
      }
    }
    console.log('[ArenaSeating3D] worldSeats generated:', out.length, 'seats');
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    sections,
    basketSet,
    filterTier,
    filterAreaSide,
    filterAccessibleOnly,
    filterMaxPriceRwf,
  ]);

  const seatsByKind = useMemo(() => {
    const bowl: WorldSeatItem[] = [];
    const vip: WorldSeatItem[] = [];
    const courtside: WorldSeatItem[] = [];
    for (const s of worldSeats) {
      if (s.geoKind === 'VIP') vip.push(s);
      else if (s.geoKind === 'COURTSIDE') courtside.push(s);
      else bowl.push(s);
    }
    console.log('[ArenaSeating3D] seatsByKind:', { bowl: bowl.length, vip: vip.length, courtside: courtside.length });
    return { bowl, vip, courtside };
  }, [worldSeats]);

  const beaconGroupRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (beaconGroupRef.current) {
      const s = 1 + Math.sin(clock.getElapsedTime() * 2.5) * 0.1;
      beaconGroupRef.current.children.forEach((c) => c.scale.setScalar(s));
    }
  });

  /* Floating seat tooltip anchored right above the hovered seat (SECTION_ZOOM) */
  const hoveredSeatWorldPos = useMemo(() => {
    if (cameraStage !== 'SECTION_ZOOM' || !hoveredSeat) return null;
    return computeSeatWorldPosition(hoveredSeat.section, hoveredSeat.seat);
  }, [cameraStage, hoveredSeat]);

  return (
    <group>
      <TierInstancedSeats items={seatsByKind.bowl} kind="BOWL" />
      <TierInstancedSeats items={seatsByKind.vip} kind="VIP" />
      <TierInstancedSeats items={seatsByKind.courtside} kind="COURTSIDE" />

      {/* Hovered-seat floating card — shows status, price, row/seat */}
      {hoveredSeatWorldPos && hoveredSeat && (
        <Html
          position={[hoveredSeatWorldPos.x, hoveredSeatWorldPos.y + 1.4, hoveredSeatWorldPos.z]}
          center
          distanceFactor={16}
          style={{ pointerEvents: 'none' }}
        >
          <div style={{
            background: 'rgba(6,10,20,0.97)',
            border: hoveredSeat.seat.status === 'AVAILABLE' ? '1px solid rgba(212,168,67,0.5)' : '1px solid rgba(255,255,255,0.1)',
            borderRadius: '12px',
            padding: '8px 12px',
            whiteSpace: 'nowrap',
            backdropFilter: 'blur(12px)',
            boxShadow: hoveredSeat.seat.status === 'AVAILABLE' ? '0 4px 20px rgba(212,168,67,0.15)' : '0 4px 16px rgba(0,0,0,0.4)',
            minWidth: 140,
          }}>
            {/* Section + status row */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
              <span style={{ color: '#D4A843', fontSize: '10px', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                {hoveredSeat.section.code}
              </span>
              <span style={{
                fontSize: '9px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase',
                padding: '1px 6px', borderRadius: 999,
                background: hoveredSeat.seat.status === 'AVAILABLE' ? 'rgba(212,168,67,0.15)' : hoveredSeat.seat.status === 'RESERVED' ? 'rgba(234,179,8,0.15)' : 'rgba(255,255,255,0.06)',
                color: hoveredSeat.seat.status === 'AVAILABLE' ? '#D4A843' : hoveredSeat.seat.status === 'RESERVED' ? '#EAB308' : 'rgba(255,255,255,0.35)',
                border: hoveredSeat.seat.status === 'AVAILABLE' ? '1px solid rgba(212,168,67,0.3)' : '1px solid rgba(255,255,255,0.08)',
              }}>
                {hoveredSeat.seat.status}
              </span>
            </div>
            {/* Row + seat */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <span style={{ color: 'rgba(255,255,255,0.9)', fontSize: '12px', fontWeight: 700 }}>
                Row {hoveredSeat.rowLabel} · Seat {hoveredSeat.seat.seatNumber}
              </span>
            </div>
            {/* Price */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '10px' }}>{hoveredSeat.section.tier}</span>
              <span style={{ color: hoveredSeat.seat.status === 'AVAILABLE' ? '#D4A843' : 'rgba(255,255,255,0.3)', fontSize: '11px', fontWeight: 800 }}>
                {hoveredSeat.seat.status === 'AVAILABLE' ? formatRWF(hoveredSeat.seat.priceRwf) : '—'}
              </span>
            </div>
            {/* Tap hint */}
            {hoveredSeat.seat.status === 'AVAILABLE' && (
              <div style={{ marginTop: 5, paddingTop: 5, borderTop: '1px solid rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.3)', fontSize: '9px', textAlign: 'center' }}>
                Click to preview view from this seat
              </div>
            )}
          </div>
        </Html>
      )}

      {/* OVERHEAD: large clickable section pads with glow rails */}
      {cameraStage === 'SEAT_MAP_OVERHEAD' &&
        sections.map((sec) => (
          <OverheadSectionPad key={sec.id} sec={sec} matches={sectionMatches(sec)} />
        ))}

      {/* OVERHEAD: minimal floating tier callouts (video-style) */}
      {cameraStage === 'SEAT_MAP_OVERHEAD' && (
        <>
          {tierMins.courtside && (
            <TierCallout
              label="COURTSIDE"
              sublabel={`FROM ${formatRWF(tierMins.courtside)}`}
              accent="#E9B94B"
              position={[0, 3.2, -12.5]}
            />
          )}
          {tierMins.vip && (
            <TierCallout
              label="VIP SUITES"
              sublabel={`FROM ${formatRWF(tierMins.vip)}`}
              accent="#C98A4B"
              position={[0, 9.0, -26]}
            />
          )}
          {tierMins.lower && (
            <TierCallout
              label="LOWER BOWL"
              sublabel={`FROM ${formatRWF(tierMins.lower)}`}
              accent="#2E7BFF"
              position={[-31, 3.4, 0]}
            />
          )}
          {tierMins.upper && (
            <TierCallout
              label="UPPER BOWL"
              sublabel={`FROM ${formatRWF(tierMins.upper)}`}
              accent="#93C5FD"
              position={[36, 11.5, 8]}
            />
          )}
        </>
      )}

      {/* Explore facility ring pins */}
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
