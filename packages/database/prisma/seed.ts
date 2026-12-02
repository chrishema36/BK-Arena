import { PrismaClient, ArenaLayoutType, EventStatus, SeatInventoryStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

const QR_SECRET =
  process.env.QR_SIGNING_SECRET || 'bk-arena-qr-hmac-secret-change-in-production-2026';

function signQrPayload(ticketCode: string, eventId: string): { payload: string; signature: string } {
  const sig = crypto
    .createHmac('sha256', QR_SECRET)
    .update(`${ticketCode}:${eventId}`)
    .digest('hex')
    .slice(0, 24);
  return {
    payload: `BK1:${ticketCode}:${sig}`,
    signature: sig,
  };
}

interface SectionBlueprint {
  code: string;
  name: string;
  tier: string;
  areaSide: string;
  gateLabel: string;
  basePriceRwf: number;
  rows: number;
  seatsPerRow: number;
  provisionalReportedCapacity: number;
  isAccessible?: boolean;
  accessibilityNote?: string;
  posX: number;
  posY: number;
  posZ: number;
  rotationY: number;
}

function buildFourSidedBowlSections(opts: {
  includeUpper?: boolean;
  openEastStage?: boolean;
  includeCourtside?: boolean;
  includeConcertFloor?: boolean;
  includeConferenceFloor?: boolean;
  includeExpoFloor?: boolean;
}): SectionBlueprint[] {
  const list: SectionBlueprint[] = [];

  // North Lower Sideline (104-110) — faces -Z -> +Z toward court
  const northLower = ['104', '105', '106', '107', '108', '109', '110'];
  northLower.forEach((code, idx) => {
    const x = (idx - 3) * 7.2;
    list.push({
      code,
      name: `Section ${code}`,
      tier: 'LOWER',
      areaSide: 'NORTH',
      gateLabel: `Gate A · Portal ${11 + Math.floor(idx / 2)}`,
      basePriceRwf: code === '107' ? 25000 : 18000,
      rows: 5,
      seatsPerRow: 10,
      provisionalReportedCapacity: 240,
      posX: x,
      posY: 1.6,
      posZ: -17.5,
      rotationY: 0,
    });
  });

  // South Lower Sideline (120 down to 114) — faces +Z -> -Z toward court
  const southLower = ['120', '119', '118', '117', '116', '115', '114'];
  southLower.forEach((code, idx) => {
    const x = (idx - 3) * 7.2;
    list.push({
      code,
      name: `Section ${code}`,
      tier: 'LOWER',
      areaSide: 'SOUTH',
      gateLabel: `Gate B · Portal ${5 + Math.floor(idx / 2)}`,
      basePriceRwf: code === '117' ? 25000 : 18000,
      rows: 5,
      seatsPerRow: 10,
      provisionalReportedCapacity: 240,
      posX: x,
      posY: 1.6,
      posZ: 17.5,
      rotationY: Math.PI,
    });
  });

  // West Lower Baseline (101, 102, 103, 122, 121) — faces -X -> +X
  const westLower = ['101', '102', '103', '122', '121'];
  westLower.forEach((code, idx) => {
    const z = (idx - 2) * 6.4;
    list.push({
      code,
      name: `Section ${code}`,
      tier: 'LOWER',
      areaSide: 'WEST',
      gateLabel: `Gate C · Portal ${1 + Math.floor(idx / 2)}`,
      basePriceRwf: 15000,
      rows: 4,
      seatsPerRow: 8,
      provisionalReportedCapacity: 190,
      posX: -27.5,
      posY: 1.6,
      posZ: z,
      rotationY: Math.PI / 2,
    });
  });

  // East Lower Baseline (111, 112, 113) — hidden if concert/conference end-stage on East
  if (!opts.openEastStage) {
    const eastLower = ['111', '112', '113'];
    eastLower.forEach((code, idx) => {
      const z = (idx - 1) * 7.4;
      list.push({
        code,
        name: `Section ${code}`,
        tier: 'LOWER',
        areaSide: 'EAST',
        gateLabel: `Gate D · Portal ${9 + idx}`,
        basePriceRwf: 15000,
        rows: 4,
        seatsPerRow: 8,
        provisionalReportedCapacity: 190,
        posX: 27.5,
        posY: 1.6,
        posZ: z,
        rotationY: -Math.PI / 2,
      });
    });
  }

  // VIP Mezzanine Boxes (A1-D1 North, E1-H1 South — matching concourse signage)
  const vipNorth = ['A1', 'B1', 'C1', 'D1'];
  vipNorth.forEach((code, idx) => {
    list.push({
      code: `VIP-${code}`,
      name: `VIP Suite ${code}`,
      tier: 'VIP',
      areaSide: 'NORTH',
      gateLabel: 'VIP Entrance · Suite Gallery',
      basePriceRwf: 65000,
      rows: 2,
      seatsPerRow: 6,
      provisionalReportedCapacity: 24,
      posX: (idx - 1.5) * 11,
      posY: 7.4,
      posZ: -24.2,
      rotationY: 0,
    });
  });

  const vipSouth = ['E1', 'F1', 'G1', 'H1'];
  vipSouth.forEach((code, idx) => {
    list.push({
      code: `VIP-${code}`,
      name: `VIP Suite ${code}`,
      tier: 'VIP',
      areaSide: 'SOUTH',
      gateLabel: 'VIP Entrance · Suite Gallery',
      basePriceRwf: 65000,
      rows: 2,
      seatsPerRow: 6,
      provisionalReportedCapacity: 24,
      posX: (idx - 1.5) * 11,
      posY: 7.4,
      posZ: 24.2,
      rotationY: Math.PI,
    });
  });

  // Accessible Viewing Bays
  list.push(
    {
      code: 'ACC-NW',
      name: 'Accessible Bay North-West',
      tier: 'ACCESSIBLE',
      areaSide: 'WEST',
      gateLabel: 'Lift Gate A · Step-Free Access',
      basePriceRwf: 12000,
      rows: 1,
      seatsPerRow: 8,
      provisionalReportedCapacity: 16,
      isAccessible: true,
      accessibilityNote: 'Step-free elevator access, companion seat included, wide concourse aisle.',
      posX: -24.0,
      posY: 5.5,
      posZ: -15.5,
      rotationY: Math.PI / 4,
    },
    {
      code: 'ACC-SW',
      name: 'Accessible Bay South-West',
      tier: 'ACCESSIBLE',
      areaSide: 'WEST',
      gateLabel: 'Lift Gate B · Step-Free Access',
      basePriceRwf: 12000,
      rows: 1,
      seatsPerRow: 8,
      provisionalReportedCapacity: 16,
      isAccessible: true,
      accessibilityNote: 'Step-free elevator access, companion seat included, accessible restroom nearby.',
      posX: -24.0,
      posY: 5.5,
      posZ: 15.5,
      rotationY: (3 * Math.PI) / 4,
    }
  );

  // Courtside Front Rows
  if (opts.includeCourtside) {
    list.push(
      {
        code: 'CS-NORTH',
        name: 'Courtside North Row',
        tier: 'COURTSIDE',
        areaSide: 'NORTH',
        gateLabel: 'Courtside VIP Tunnel',
        basePriceRwf: 95000,
        rows: 1,
        seatsPerRow: 14,
        provisionalReportedCapacity: 32,
        posX: 0,
        posY: 0.35,
        posZ: -10.5,
        rotationY: 0,
      },
      {
        code: 'CS-SOUTH',
        name: 'Courtside South Row',
        tier: 'COURTSIDE',
        areaSide: 'SOUTH',
        gateLabel: 'Courtside VIP Tunnel',
        basePriceRwf: 95000,
        rows: 1,
        seatsPerRow: 14,
        provisionalReportedCapacity: 32,
        posX: 0,
        posY: 0.35,
        posZ: 10.5,
        rotationY: Math.PI,
      }
    );
  }

  // Concert Floor Seating & Golden Circle
  if (opts.includeConcertFloor) {
    list.push(
      {
        code: 'FLR-GOLD',
        name: 'Floor Golden Circle',
        tier: 'FLOOR',
        areaSide: 'CENTER',
        gateLabel: 'Floor Gate 01 · Stage Front',
        basePriceRwf: 50000,
        rows: 4,
        seatsPerRow: 12,
        provisionalReportedCapacity: 400,
        posX: 8.5,
        posY: 0.3,
        posZ: 0,
        rotationY: -Math.PI / 2,
      },
      {
        code: 'FLR-MAIN',
        name: 'Floor Arena Seated / Standing',
        tier: 'FLOOR',
        areaSide: 'CENTER',
        gateLabel: 'Floor Gate 02 · Arena Bowl',
        basePriceRwf: 25000,
        rows: 5,
        seatsPerRow: 12,
        provisionalReportedCapacity: 900,
        posX: -6.5,
        posY: 0.3,
        posZ: 0,
        rotationY: -Math.PI / 2,
      }
    );
  }

  // Conference Floor Seating
  if (opts.includeConferenceFloor) {
    list.push(
      {
        code: 'CONF-EXEC',
        name: 'Executive Floor Delegates',
        tier: 'FLOOR',
        areaSide: 'CENTER',
        gateLabel: 'VIP Delegates Desk',
        basePriceRwf: 55000,
        rows: 4,
        seatsPerRow: 10,
        provisionalReportedCapacity: 320,
        posX: 6.5,
        posY: 0.3,
        posZ: 0,
        rotationY: -Math.PI / 2,
      },
      {
        code: 'CONF-GEN',
        name: 'Summit Floor Delegates',
        tier: 'FLOOR',
        areaSide: 'CENTER',
        gateLabel: 'Main Concourse Entry',
        basePriceRwf: 25000,
        rows: 5,
        seatsPerRow: 10,
        provisionalReportedCapacity: 600,
        posX: -7.5,
        posY: 0.3,
        posZ: 0,
        rotationY: -Math.PI / 2,
      }
    );
  }

  // Exhibition Floor Passes
  if (opts.includeExpoFloor) {
    list.push({
      code: 'EXPO-PASS',
      name: 'Exhibition Floor & Innovation Showcase',
      tier: 'FLOOR',
      areaSide: 'CENTER',
      gateLabel: 'Main Plaza Pavilion Entry',
      basePriceRwf: 5000,
      rows: 4,
      seatsPerRow: 10,
      provisionalReportedCapacity: 1200,
      posX: 0,
      posY: 0.3,
      posZ: 0,
      rotationY: 0,
    });
  }

  // Upper Bowl (201-222)
  if (opts.includeUpper) {
    const northUpper = ['204', '205', '206', '207', '208', '209', '210'];
    northUpper.forEach((code, idx) => {
      list.push({
        code,
        name: `Section ${code}`,
        tier: 'UPPER',
        areaSide: 'NORTH',
        gateLabel: `Upper Concourse · Portal ${11 + Math.floor(idx / 2)}`,
        basePriceRwf: 10000,
        rows: 4,
        seatsPerRow: 10,
        provisionalReportedCapacity: 210,
        posX: (idx - 3) * 7.5,
        posY: 10.6,
        posZ: -26.5,
        rotationY: 0,
      });
    });

    const southUpper = ['220', '219', '218', '217', '216', '215', '214'];
    southUpper.forEach((code, idx) => {
      list.push({
        code,
        name: `Section ${code}`,
        tier: 'UPPER',
        areaSide: 'SOUTH',
        gateLabel: `Upper Concourse · Portal ${5 + Math.floor(idx / 2)}`,
        basePriceRwf: 10000,
        rows: 4,
        seatsPerRow: 10,
        provisionalReportedCapacity: 210,
        posX: (idx - 3) * 7.5,
        posY: 10.6,
        posZ: 26.5,
        rotationY: Math.PI,
      });
    });

    const westUpper = ['201', '202', '203', '222', '221'];
    westUpper.forEach((code, idx) => {
      list.push({
        code,
        name: `Section ${code}`,
        tier: 'UPPER',
        areaSide: 'WEST',
        gateLabel: `Upper Concourse · Portal ${1 + Math.floor(idx / 2)}`,
        basePriceRwf: 8000,
        rows: 3,
        seatsPerRow: 8,
        provisionalReportedCapacity: 170,
        posX: -35.0,
        posY: 10.6,
        posZ: (idx - 2) * 7.2,
        rotationY: Math.PI / 2,
      });
    });

    if (!opts.openEastStage) {
      const eastUpper = ['211', '212', '213'];
      eastUpper.forEach((code, idx) => {
        list.push({
          code,
          name: `Section ${code}`,
          tier: 'UPPER',
          areaSide: 'EAST',
          gateLabel: `Upper Concourse · Portal ${9 + idx}`,
          basePriceRwf: 8000,
          rows: 3,
          seatsPerRow: 8,
          provisionalReportedCapacity: 170,
          posX: 35.0,
          posY: 10.6,
          posZ: (idx - 1) * 7.8,
          rotationY: -Math.PI / 2,
        });
      });
    }
  }

  return list;
}

async function seedConfiguration(
  venueId: string,
  slug: string,
  name: string,
  layoutType: ArenaLayoutType,
  capacity: number,
  geometryNote: string,
  blueprints: SectionBlueprint[]
) {
  const config = await prisma.venueConfiguration.upsert({
    where: { slug },
    update: { name, layoutType, capacity, geometryNote },
    create: {
      venueId,
      slug,
      name,
      layoutType,
      capacity,
      isProvisional: true,
      geometryNote,
    },
  });

  // Clear existing sections for idempotent re-seed if no active events point elsewhere
  const existingCount = await prisma.seatingSection.count({
    where: { venueConfigurationId: config.id },
  });
  if (existingCount > 0) {
    return config;
  }

  const rowLetters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

  for (const bp of blueprints) {
    const section = await prisma.seatingSection.create({
      data: {
        venueConfigurationId: config.id,
        code: bp.code,
        name: bp.name,
        tier: bp.tier,
        areaSide: bp.areaSide,
        gateLabel: bp.gateLabel,
        basePriceRwf: bp.basePriceRwf,
        capacity: bp.provisionalReportedCapacity,
        isAccessible: Boolean(bp.isAccessible),
        isProvisional: true,
        accessibilityNote: bp.accessibilityNote ?? null,
        posX: bp.posX,
        posY: bp.posY,
        posZ: bp.posZ,
        rotationY: bp.rotationY,
      },
    });

    for (let r = 0; r < bp.rows; r++) {
      const elevationY = r * (bp.tier === 'UPPER' ? 0.85 : bp.tier === 'FLOOR' ? 0.08 : 0.68);
      const radiusZ = r * (bp.tier === 'FLOOR' ? 1.15 : 1.05);
      const row = await prisma.seatingRow.create({
        data: {
          sectionId: section.id,
          label: rowLetters[r] || `R${r + 1}`,
          rowIndex: r,
          elevationY,
          radiusZ,
        },
      });

      const seatRecords = [];
      for (let s = 1; s <= bp.seatsPerRow; s++) {
        const spacing = bp.tier === 'VIP' ? 0.92 : 0.62;
        const localX = (s - (bp.seatsPerRow + 1) / 2) * spacing;
        const localY = elevationY;
        const localZ = -radiusZ;
        seatRecords.push({
          rowId: row.id,
          seatNumber: s,
          label: `${row.label}-${s}`,
          isAccessible: Boolean(bp.isAccessible),
          isBlocked: false,
          localX,
          localY,
          localZ,
        });
      }
      await prisma.seat.createMany({ data: seatRecords });
    }
  }

  return config;
}

async function main() {
  console.log('Seeding BK Arena Kigali database...');

  // 1. Permissions & Roles
  const permissionDefs = [
    { key: '*', description: 'Full platform control' },
    { key: 'events:read', description: 'View events' },
    { key: 'events:write', description: 'Create, edit, publish events' },
    { key: 'bookings:read', description: 'View bookings & reservations' },
    { key: 'bookings:write', description: 'Cancel, modify, reissue bookings' },
    { key: 'tickets:read', description: 'Inspect issued tickets' },
    { key: 'tickets:verify', description: 'Scan and check in QR tickets' },
    { key: 'payments:read', description: 'View payment ledger' },
    { key: 'payments:refund', description: 'Issue demo refunds' },
    { key: 'seating:write', description: 'Configure sections, rows, and seat blocks' },
    { key: 'sponsors:write', description: 'Manage sponsor LED & brand assets' },
    { key: 'content:write', description: 'Manage homepage & venue CMS content' },
    { key: 'analytics:read', description: 'View analytics and export reports' },
    { key: 'audit:read', description: 'Inspect security & audit logs' },
  ];

  const permMap: Record<string, string> = {};
  for (const p of permissionDefs) {
    const rec = await prisma.permission.upsert({
      where: { key: p.key },
      update: { description: p.description },
      create: p,
    });
    permMap[p.key] = rec.id;
  }

  const roleDefs = [
    {
      slug: 'SUPER_ADMIN',
      name: 'Super Administrator',
      description: 'Full access across venue, events, ticketing, finance, content, and security.',
      perms: ['*'],
    },
    {
      slug: 'EVENT_MANAGER',
      name: 'Event Manager',
      description: 'Create, configure, publish, and schedule arena events.',
      perms: ['events:read', 'events:write', 'analytics:read'],
    },
    {
      slug: 'TICKETING_MANAGER',
      name: 'Ticketing Manager',
      description: 'Manage bookings, reservations, ticket reissues, and customer support.',
      perms: ['events:read', 'bookings:read', 'bookings:write', 'tickets:read', 'tickets:verify', 'analytics:read'],
    },
    {
      slug: 'FINANCE_MANAGER',
      name: 'Finance Manager',
      description: 'Monitor revenue, payment adapters, demo refunds, and financial exports.',
      perms: ['events:read', 'bookings:read', 'payments:read', 'payments:refund', 'analytics:read'],
    },
    {
      slug: 'VENUE_MANAGER',
      name: 'Venue Manager',
      description: 'Manage arena configurations, provisional seating blocks, sponsors, and CMS.',
      perms: ['events:read', 'seating:write', 'sponsors:write', 'content:write'],
    },
    {
      slug: 'GATE_STAFF',
      name: 'Gate / Entry Staff',
      description: 'Verify digital QR tickets at BK Arena gates and log entry check-ins.',
      perms: ['events:read', 'tickets:read', 'tickets:verify'],
    },
    {
      slug: 'GUEST',
      name: 'Guest / Visitor',
      description: 'Public visitor ticket account.',
      perms: ['events:read'],
    },
  ];

  const roleMap: Record<string, string> = {};
  for (const r of roleDefs) {
    const role = await prisma.role.upsert({
      where: { slug: r.slug },
      update: { name: r.name, description: r.description },
      create: { slug: r.slug, name: r.name, description: r.description },
    });
    roleMap[r.slug] = role.id;

    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({
      data: r.perms.map((k) => ({ roleId: role.id, permissionId: permMap[k] })),
    });
  }

  // 2. Users
  const demoUsers = [
    { email: 'superadmin@bkarena.rw', pass: 'BKArena!2026', name: 'Aline Uwimana (Super Admin)', role: 'SUPER_ADMIN' },
    { email: 'events@bkarena.rw', pass: 'Events!2026', name: 'Jean-Paul Mugisha (Event Manager)', role: 'EVENT_MANAGER' },
    { email: 'ticketing@bkarena.rw', pass: 'Tickets!2026', name: 'Claudine Ingabire (Ticketing Manager)', role: 'TICKETING_MANAGER' },
    { email: 'finance@bkarena.rw', pass: 'Finance!2026', name: 'Eric Habimana (Finance Manager)', role: 'FINANCE_MANAGER' },
    { email: 'venue@bkarena.rw', pass: 'Venue!2026', name: 'Patrick Ndayishimiye (Venue Manager)', role: 'VENUE_MANAGER' },
    { email: 'gate@bkarena.rw', pass: 'Gate!2026', name: 'Diane Mukamana (Gate Staff)', role: 'GATE_STAFF' },
    { email: 'visitor@kigali.rw', pass: 'Guest!2026', name: 'Kevin Nshimiyimana', role: 'GUEST' },
  ];

  for (const u of demoUsers) {
    const hash = await bcrypt.hash(u.pass, 10);
    await prisma.user.upsert({
      where: { email: u.email },
      update: { fullName: u.name, roleId: roleMap[u.role] },
      create: {
        email: u.email,
        passwordHash: hash,
        fullName: u.name,
        phone: '+250788000100',
        country: 'Rwanda',
        roleId: roleMap[u.role],
      },
    });
  }

  // 3. Venue
  const venue = await prisma.venue.upsert({
    where: { slug: 'bk-arena-kigali' },
    update: {},
    create: {
      slug: 'bk-arena-kigali',
      name: 'BK Arena',
      city: 'Kigali',
      country: 'Rwanda',
      address: 'KG 17 Ave, Kigali, Rwanda (24X8+MM Kigali)',
      phone: '+(250) 79-0134-847',
      email: 'info@bkarena.rw',
      totalCapacity: 10000,
      mediumCapacity: 5516,
      floorAreaSqm: 1800,
      description:
        "East Africa's largest fully covered indoor sports and entertainment hub (10,000 seated capacity), inspired by traditional Rwandan Imigongo art.",
    },
  });

  // 4. Venue Configurations (matching verified signage 101-122, 201-222, VIP A1-H1 + provisional seat grids)
  const basketballConfig = await seedConfiguration(
    venue.id,
    'basketball-large-bowl',
    'Basketball — Large Bowl (Up to 10,000 Seated)',
    ArenaLayoutType.BASKETBALL,
    10000,
    'Section codes (101–122, 201–222, VIP A1–H1) aligned with BK Arena concourse wayfinding; interactive row/seat grid is provisional & configurable.',
    buildFourSidedBowlSections({ includeUpper: true, includeCourtside: true })
  );

  const volleyballConfig = await seedConfiguration(
    venue.id,
    'volleyball-championship-bowl',
    'Volleyball — Championship Bowl (Medium/Full Bowl)',
    ArenaLayoutType.VOLLEYBALL,
    5516,
    'Medium-to-full bowl adapted for indoor volleyball court; provisional configurable seat layout.',
    buildFourSidedBowlSections({ includeUpper: true, includeCourtside: false })
  );

  const concertConfig = await seedConfiguration(
    venue.id,
    'concert-end-stage',
    'Concert — End-Stage + Floor Arena',
    ArenaLayoutType.CONCERT,
    9200,
    'East-end concert stage replaces East baseline seating (111–113 / 211–213 closed) and opens Floor Golden Circle & General Floor.',
    buildFourSidedBowlSections({ includeUpper: true, openEastStage: true, includeConcertFloor: true })
  );

  const conferenceConfig = await seedConfiguration(
    venue.id,
    'conference-keynote-summit',
    'Conference — Keynote Bowl & Floor Delegates',
    ArenaLayoutType.CONFERENCE,
    5516,
    'Medium Bowl lower tier + Keynote Stage + Executive & General Floor delegate seating.',
    buildFourSidedBowlSections({ includeUpper: false, openEastStage: true, includeConferenceFloor: true })
  );

  const exhibitionConfig = await seedConfiguration(
    venue.id,
    'exhibition-pavilion-floor',
    'Exhibition — 1,800 m² Floor Hall & Viewing Gallery',
    ArenaLayoutType.EXHIBITION,
    3400,
    'Small Bowl 1,800 m² exhibition pavilion floor with lower gallery observation seating.',
    buildFourSidedBowlSections({ includeUpper: false, includeExpoFloor: true })
  );

  // 5. Event Categories (all 8 requested)
  const categoryList = [
    { slug: 'basketball', name: 'Basketball', description: 'Championship basketball tournaments and showcases' },
    { slug: 'volleyball', name: 'Volleyball', description: 'Continental and national indoor volleyball competitions' },
    { slug: 'concerts', name: 'Concerts', description: 'Live headline concerts and international tours' },
    { slug: 'music-festivals', name: 'Music Festivals', description: 'Multi-artist indoor festivals and acoustic showcases' },
    { slug: 'cultural-events', name: 'Cultural Events', description: 'Rwandan heritage celebrations, galas, and civic ceremonies' },
    { slug: 'conferences', name: 'Conferences', description: 'Continental summits, forums, and keynote conferences' },
    { slug: 'exhibitions', name: 'Exhibitions', description: 'Trade expos, innovation showcases, and indoor fairs' },
    { slug: 'special-events', name: 'Special Events', description: 'Awards nights, product launches, and private galas' },
  ];

  const catMap: Record<string, string> = {};
  for (const c of categoryList) {
    const rec = await prisma.eventCategory.upsert({
      where: { slug: c.slug },
      update: { name: c.name, description: c.description },
      create: c,
    });
    catMap[c.slug] = rec.id;
  }

  // 6. Demonstration Events (clearly marked isDemonstration: true)
  const demoEvents = [
    {
      slug: 'demo-kigali-hoops-championship-2027',
      title: 'Kigali Hoops Classic: East Africa Showcase (Demonstration Event)',
      subtitle: 'Demonstration Basketball Fixture · Large Bowl 3D Experience',
      description:
        'NOTE: This is a clearly labelled demonstration event showcasing BK Arena’s basketball bowl configuration, 3D seat selection, first-person court sightlines, and RWF mobile ticketing workflow.',
      featured: true,
      startsAt: new Date('2027-02-14T19:30:00+02:00'),
      endsAt: new Date('2027-02-14T22:00:00+02:00'),
      doorsOpenAt: new Date('2027-02-14T17:30:00+02:00'),
      posterUrl: '/assets/venue/arena-bowl.jpg',
      bannerUrl: '/assets/venue/commons-bal-court.jpg',
      organizer: 'BK Arena Platform Demonstration',
      categoryId: catMap['basketball'],
      venueConfigurationId: basketballConfig.id,
    },
    {
      slug: 'demo-kigali-live-music-experience-2027',
      title: 'Sounds of Thousand Hills Live (Demonstration Event)',
      subtitle: 'Demonstration Concert · End-Stage & Floor Arena Configuration',
      description:
        'NOTE: This is a clearly labelled demonstration concert showcasing BK Arena’s dynamic concert stage transformation, Golden Circle floor zone, and acoustic bowl sightlines.',
      featured: true,
      startsAt: new Date('2027-03-06T20:00:00+02:00'),
      endsAt: new Date('2027-03-06T23:30:00+02:00'),
      doorsOpenAt: new Date('2027-03-06T18:00:00+02:00'),
      posterUrl: '/assets/venue/interior-crowd.jpg',
      bannerUrl: '/assets/venue/interior-crowd.jpg',
      organizer: 'BK Arena Platform Demonstration',
      categoryId: catMap['concerts'],
      venueConfigurationId: concertConfig.id,
    },
    {
      slug: 'demo-kigali-volleyball-open-2027',
      title: 'Rwanda Indoor Volleyball Invitational (Demonstration Event)',
      subtitle: 'Demonstration Volleyball Event · Championship Court Layout',
      description:
        'NOTE: Clearly labelled demonstration volleyball event illustrating court-specific markings, net geometry, and lower/upper tier RWF ticketing.',
      featured: false,
      startsAt: new Date('2027-03-20T17:00:00+02:00'),
      endsAt: new Date('2027-03-20T20:30:00+02:00'),
      doorsOpenAt: new Date('2027-03-20T15:30:00+02:00'),
      posterUrl: '/assets/venue/arena-bowl.jpg',
      bannerUrl: '/assets/venue/commons-interior-trusses.jpg',
      organizer: 'BK Arena Platform Demonstration',
      categoryId: catMap['volleyball'],
      venueConfigurationId: volleyballConfig.id,
    },
    {
      slug: 'demo-africa-creative-summit-2027',
      title: 'Kigali Future & Creative Economy Summit (Demonstration Event)',
      subtitle: 'Demonstration Conference · Medium Bowl & Floor Delegates',
      description:
        'NOTE: Clearly labelled demonstration summit demonstrating BK Arena’s Medium Bowl (5,516 capacity) keynote and delegate floor layout.',
      featured: true,
      startsAt: new Date('2027-04-09T09:00:00+02:00'),
      endsAt: new Date('2027-04-09T17:30:00+02:00'),
      doorsOpenAt: new Date('2027-04-09T07:30:00+02:00'),
      posterUrl: '/assets/venue/cip-space.jpg',
      bannerUrl: '/assets/venue/press-room.jpg',
      organizer: 'BK Arena Platform Demonstration',
      categoryId: catMap['conferences'],
      venueConfigurationId: conferenceConfig.id,
    },
    {
      slug: 'demo-imigongo-cultural-gala-2027',
      title: 'Imigongo Rhythm & Heritage Night (Demonstration Event)',
      subtitle: 'Demonstration Cultural Festival · End-Stage Bowl',
      description:
        'NOTE: Clearly labelled demonstration cultural festival celebrating Rwandan music, dance, and visual heritage inside BK Arena.',
      featured: false,
      startsAt: new Date('2027-04-24T19:00:00+02:00'),
      endsAt: new Date('2027-04-24T23:00:00+02:00'),
      doorsOpenAt: new Date('2027-04-24T17:30:00+02:00'),
      posterUrl: '/assets/venue/commons-exterior-day.jpg',
      bannerUrl: '/assets/venue/exterior-aerial.jpg',
      organizer: 'BK Arena Platform Demonstration',
      categoryId: catMap['cultural-events'],
      venueConfigurationId: concertConfig.id,
    },
    {
      slug: 'demo-kigali-sports-tech-expo-2027',
      title: 'East Africa Sports & Venue Tech Expo (Demonstration Event)',
      subtitle: 'Demonstration Exhibition · 1,800 m² Pavilion Floor',
      description:
        'NOTE: Clearly labelled demonstration exhibition illustrating BK Arena’s 1,800 m² Small Bowl exhibition floor configuration.',
      featured: false,
      startsAt: new Date('2027-05-12T10:00:00+02:00'),
      endsAt: new Date('2027-05-12T18:00:00+02:00'),
      doorsOpenAt: new Date('2027-05-12T09:00:00+02:00'),
      posterUrl: '/assets/venue/concourses.jpg',
      bannerUrl: '/assets/venue/plaza.jpg',
      organizer: 'BK Arena Platform Demonstration',
      categoryId: catMap['exhibitions'],
      venueConfigurationId: exhibitionConfig.id,
    },
  ];

  const createdEvents = [];
  for (const ev of demoEvents) {
    const existing = await prisma.event.findUnique({ where: { slug: ev.slug } });
    if (existing) {
      createdEvents.push(existing);
      continue;
    }

    const created = await prisma.event.create({
      data: {
        ...ev,
        venueId: venue.id,
        isDemonstration: true,
        status: EventStatus.PUBLISHED,
      },
    });
    createdEvents.push(created);

    // Configurable per-event ticket categories
    await prisma.ticketCategory.createMany({
      data: [
        { eventId: created.id, slug: 'standard', name: 'Standard', priceMultiplier: 1.0, fixedSurchargeRwf: 0, description: 'Full standard seat admission', sortOrder: 1 },
        { eventId: created.id, slug: 'vip', name: 'VIP Hospitality', priceMultiplier: 1.45, fixedSurchargeRwf: 5000, description: 'Priority lane & hospitality access', sortOrder: 2 },
        { eventId: created.id, slug: 'student', name: 'Student', priceMultiplier: 0.75, fixedSurchargeRwf: 0, description: 'Valid student ID required at gate', sortOrder: 3 },
        { eventId: created.id, slug: 'child', name: 'Child (Under 16)', priceMultiplier: 0.6, fixedSurchargeRwf: 0, description: 'Accompanied minor admission', sortOrder: 4 },
        { eventId: created.id, slug: 'senior', name: 'Senior (60+)', priceMultiplier: 0.8, fixedSurchargeRwf: 0, description: 'Senior concession rate', sortOrder: 5 },
        { eventId: created.id, slug: 'accessible', name: 'Accessible Seating', priceMultiplier: 0.8, fixedSurchargeRwf: 0, description: 'Step-free bay + companion allowance', sortOrder: 6 },
      ],
    });

    // Generate TicketInventory rows for every seat in the linked VenueConfiguration
    const sections = await prisma.seatingSection.findMany({
      where: { venueConfigurationId: ev.venueConfigurationId },
      include: { rows: { include: { seats: true } } },
    });

    const invRows: Array<{
      eventId: string;
      seatId: string;
      status: SeatInventoryStatus;
      priceRwf: number;
    }> = [];

    let counter = 0;
    for (const sec of sections) {
      for (const row of sec.rows) {
        for (const seat of row.seats) {
          counter++;
          // Realistic demo mix (~14% sold, ~5% reserved, ~81% available)
          let status: SeatInventoryStatus = SeatInventoryStatus.AVAILABLE;
          if (counter % 19 === 0 || counter % 23 === 0) status = SeatInventoryStatus.SOLD;
          else if (counter % 29 === 0) status = SeatInventoryStatus.RESERVED;

          invRows.push({
            eventId: created.id,
            seatId: seat.id,
            status,
            priceRwf: sec.basePriceRwf + (row.rowIndex === 0 && sec.tier === 'LOWER' ? 3000 : 0),
          });
        }
      }
    }

    await prisma.ticketInventory.createMany({ data: invRows });
  }

  // 7. Promotions
  await prisma.promotion.upsert({
    where: { code: 'KIGALI10' },
    update: {},
    create: {
      code: 'KIGALI10',
      description: '10% Demonstration Welcome Promotion',
      discountPercent: 10,
      maxUses: 1000,
    },
  });
  await prisma.promotion.upsert({
    where: { code: 'IMIGONGO15' },
    update: {},
    create: {
      code: 'IMIGONGO15',
      description: '15% Cultural & Heritage Demo Discount',
      discountPercent: 15,
      maxUses: 500,
    },
  });

  // 8. Placeholder / Demo Sponsors & LED Ribbons (never fabricated real sponsor deals)
  const existingSponsors = await prisma.sponsor.count();
  if (existingSponsors === 0) {
    await prisma.sponsor.createMany({
      data: [
        {
          name: 'BK ARENA · AFRICA’S EVENTS HUB',
          category: 'Official Venue Identity',
          isPlaceholder: false,
          ledMessage: 'WELCOME TO BK ARENA KIGALI · AFRICA’S EVENTS HUB',
          accentColor: '#1457A6',
          placement: 'UPPER_RIBBON_LED',
          sortOrder: 1,
        },
        {
          name: 'IMIGONGO ARTS SHOWCASE (DEMO SLOT)',
          category: 'Cultural Partner Slot (Placeholder)',
          isPlaceholder: true,
          ledMessage: 'HERITAGE · PRECISION · KIGALI NIGHTS (DEMO SLOT)',
          accentColor: '#E9B94B',
          placement: 'COURTSIDE_LED',
          sortOrder: 2,
        },
        {
          name: 'RWANDA MOBILE PAY READY (DEMO)',
          category: 'Payment Adapter Slot (Placeholder)',
          isPlaceholder: true,
          ledMessage: 'SMART TICKETING · MTN MOMO & AIRTEL MONEY DEMO',
          accentColor: '#1457A6',
          placement: 'LOWER_RIBBON_LED',
          sortOrder: 3,
        },
        {
          name: 'VIP HOSPITALITY SUITES · LEVEL 02',
          category: 'Venue Hospitality',
          isPlaceholder: false,
          ledMessage: 'BOOK PRIVATE VIP SUITES · INFO@BKARENA.RW',
          accentColor: '#E9B94B',
          placement: 'SCOREBOARD_TICKER',
          sortOrder: 4,
        },
      ],
    });
  }

  // 9. CMS SiteContent
  const siteContentDefaults = [
    {
      key: 'hero',
      title: 'Homepage Hero Configuration',
      value: {
        headline: 'MORE THAN A VENUE.\nAN EXPERIENCE.',
        subheadline:
          'Discover unforgettable sports, entertainment and cultural experiences at BK Arena, Kigali.',
        primaryCta: 'EXPLORE THE ARENA',
        secondaryCta: 'DISCOVER EVENTS',
        announcementBanner:
          'Demonstration Platform · Provisional configurable seat mapping & simulated RWF payment environment',
      },
    },
    {
      key: 'contact',
      title: 'Venue Contact & Address',
      value: {
        address: 'KG 17 Ave, Kigali – Rwanda (24X8+MM Kigali)',
        phone: '+(250) 79-0134-847',
        email: 'info@bkarena.rw',
        hours: 'Mon – Sun · Event & Box Office Hours',
      },
    },
    {
      key: 'about',
      title: 'About BK Arena',
      value: {
        summary:
          "Inaugurated in August 2019 and designed by Yazgan Design Architecture, BK Arena is East Africa's largest fully covered indoor arena with up to 10,000 seated capacity and an iconic perforated Imigongo architectural shell.",
        architect: 'Yazgan Design Architecture',
        contractor: 'SUMMA',
        operator: 'QA Venue Solutions Rwanda',
        partner: 'Ministry of Sports Rwanda',
      },
    },
  ];
  for (const item of siteContentDefaults) {
    await prisma.siteContent.upsert({
      where: { key: item.key },
      update: {},
      create: item,
    });
  }

  // 10. Seed one Sample Confirmed Demo Booking + Valid QR Tickets (so Analytics & Gate Scanner work immediately)
  const sampleBookingRef = 'BKA-DEMO-2027-0001';
  const existingBooking = await prisma.booking.findUnique({
    where: { bookingReference: sampleBookingRef },
  });
  if (!existingBooking && createdEvents[0]) {
    const firstEvent = createdEvents[0];
    const standardCat = await prisma.ticketCategory.findFirst({
      where: { eventId: firstEvent.id, slug: 'standard' },
    });
    const availSeats = await prisma.ticketInventory.findMany({
      where: { eventId: firstEvent.id, status: SeatInventoryStatus.AVAILABLE },
      include: { seat: { include: { row: { include: { section: true } } } } },
      take: 2,
    });

    if (standardCat && availSeats.length === 2) {
      const total = availSeats.reduce((acc, s) => acc + s.priceRwf, 0);
      const booking = await prisma.booking.create({
        data: {
          bookingReference: sampleBookingRef,
          eventId: firstEvent.id,
          customerName: 'Kevin Nshimiyimana (Sample)',
          customerEmail: 'visitor@kigali.rw',
          customerPhone: '+250788123456',
          customerCountry: 'Rwanda',
          currency: 'RWF',
          subtotalRwf: total,
          discountRwf: 0,
          totalRwf: total,
          isDemo: true,
        },
      });

      for (let i = 0; i < availSeats.length; i++) {
        const inv = availSeats[i];
        const ticketCode = `BKA-TKT-DEMO-${1001 + i}`;
        const qr = signQrPayload(ticketCode, firstEvent.id);
        await prisma.ticketInventory.update({
          where: { id: inv.id },
          data: { status: SeatInventoryStatus.SOLD },
        });
        await prisma.ticket.create({
          data: {
            ticketCode,
            bookingId: booking.id,
            inventoryId: inv.id,
            ticketCategoryId: standardCat.id,
            holderName: booking.customerName,
            sectionName: inv.seat.row.section.name,
            rowLabel: inv.seat.row.label,
            seatNumber: inv.seat.seatNumber,
            gateLabel: inv.seat.row.section.gateLabel,
            priceRwf: inv.priceRwf,
            qrPayload: qr.payload,
            qrSignature: qr.signature,
          },
        });
      }

      await prisma.payment.create({
        data: {
          bookingId: booking.id,
          provider: 'MTN_MOMO_DEMO',
          amountRwf: total,
          currency: 'RWF',
          isDemo: true,
          providerReference: 'MOMO-DEMO-SEED-0001',
          payerPhoneOrMask: '+250788***456',
        },
      });

      await prisma.auditLog.create({
        data: {
          actorEmail: 'system@bkarena.rw',
          actorRole: 'SYSTEM_SEED',
          action: 'SEED_DATABASE',
          resource: 'Booking',
          resourceId: booking.id,
          details: { message: 'Initial BK Arena demonstration dataset seeded' },
        },
      });
    }
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
