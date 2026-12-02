export type ArenaLayoutType =
  | 'BASKETBALL'
  | 'VOLLEYBALL'
  | 'CONCERT'
  | 'CONFERENCE'
  | 'EXHIBITION';

export type SeatInventoryStatus = 'AVAILABLE' | 'RESERVED' | 'SOLD' | 'BLOCKED';

export type PaymentMethodProvider =
  | 'MTN_MOMO_DEMO'
  | 'AIRTEL_MONEY_DEMO'
  | 'BANK_CARD_DEMO'
  | 'BANK_TRANSFER_DEMO';

export type AdminRoleSlug =
  | 'SUPER_ADMIN'
  | 'EVENT_MANAGER'
  | 'TICKETING_MANAGER'
  | 'FINANCE_MANAGER'
  | 'VENUE_MANAGER'
  | 'GATE_STAFF';

export type SupportedLocale = 'en' | 'rw' | 'fr';

export interface VenueFacilitySpace {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  capacityLabel: string;
  levelLabel: string;
  highlights: string[];
  imageUrl: string;
  cameraTarget: [number, number, number];
  cameraPosition: [number, number, number];
  highlightZoneId: string;
}

export const BK_ARENA_INFO = {
  name: 'BK Arena',
  formerName: 'Kigali Arena',
  positioning: "Africa's Events Hub",
  location: 'KG 17 Ave, Kigali, Rwanda',
  plusCode: '24X8+MM Kigali',
  phone: '+(250) 79-0134-847',
  email: 'info@bkarena.rw',
  architect: 'Yazgan Design Architecture',
  contractor: 'SUMMA',
  inaugurated: 'August 2019',
  rebranded: 'May 2022',
  landAreaSqm: 51693,
  constructionAreaSqm: 28620,
  capacities: {
    largeBowlSeated: 10000,
    mediumBowlSeated: 5516,
    floorAreaSqm: 1800,
  },
  defaultCurrency: 'RWF',
  countryDialCode: '+250',
} as const;

export const BK_ARENA_SPACES: VenueFacilitySpace[] = [
  {
    id: 'arena-bowl',
    slug: 'arena-bowl',
    name: 'Arena Bowl',
    tagline: 'Multi-Configuration Indoor Championship Bowl',
    description:
      'Configurable main indoor bowl transitioning seamlessly between Large Bowl (10,000 seated), Medium Bowl (5,516 seated lower tier), and Small Bowl (1,800 m² floor) for FIBA basketball, volleyball, concerts, conferences, and exhibitions.',
    capacityLabel: 'Up to 10,000 seated / 1,800 m² floor',
    levelLabel: 'Levels 01 & 02',
    highlights: [
      'Two-tier seating in signature BK Arena blue, gold & emerald mosaic',
      'Center-hung 4-sided LED scoreboard & dual corner screens',
      'Exposed long-span steel space-frame trusses with broadcast lighting',
    ],
    imageUrl: '/assets/venue/arena-bowl.jpg',
    cameraTarget: [0, 3, 0],
    cameraPosition: [26, 17, 30],
    highlightZoneId: 'bowl',
  },
  {
    id: 'vip-suites',
    slug: 'vip-suites',
    name: 'VIP Suites',
    tagline: 'Private Elevated Hospitality Gallery',
    description:
      'Enclosed mid-tier hospitality suites encircling the arena bowl between the lower and upper tiers, offering panoramic court/stage sightlines and curated 5-star food and beverage service.',
    capacityLabel: 'Private Groups & Corporate Boxes',
    levelLabel: 'Mezzanine Suite Level (A1–D1 / E1–M1)',
    highlights: [
      'Direct sightline between lower and upper LED ribbon boards',
      'Private lounge seating & bespoke catering service',
      'Dedicated VIP entrance & express concourse access',
    ],
    imageUrl: '/assets/venue/vip-suite.jpg',
    cameraTarget: [0, 8.8, -22],
    cameraPosition: [0, 10.5, 8],
    highlightZoneId: 'vip-suites',
  },
  {
    id: 'plaza',
    slug: 'plaza',
    name: 'The Plaza',
    tagline: 'Grand Imigongo-Framed Public Forecourt',
    description:
      'Expansive concentric stone forecourt fronting KG 17 Ave in full view of over 170,000 daily passers-by—ideal for fan zones, brand activations, festivals, and outdoor gatherings beneath the glowing Imigongo crown.',
    capacityLabel: 'Open-Air Fan Zone & Brand Activation Plaza',
    levelLabel: 'Ground Level Exterior',
    highlights: [
      'Concentric stone paving & colonnaded entrance canopy',
      'Direct visibility to KG 17 Ave and Amahoro Precinct',
      'Illuminated BK ARENA marquee & Imigongo night facade',
    ],
    imageUrl: '/assets/venue/plaza.jpg',
    cameraTarget: [0, 3, 44],
    cameraPosition: [28, 12, 72],
    highlightZoneId: 'plaza',
  },
  {
    id: 'sponsors-lounge',
    slug: 'sponsors-lounge',
    name: "Sponsor's Lounge",
    tagline: 'Dedicated Partner Hospitality & Entertaining',
    description:
      'Purpose-built lounge space tailored for tournament and concert sponsors to host executives, media partners, and VIP guests with an integrated kitchen for seamless hospitality.',
    capacityLabel: 'Executive Partner Hospitality',
    levelLabel: 'Hospitality Level',
    highlights: [
      'Integrated kitchen & dedicated bar hospitality counter',
      'Private access corridor overlooking arena bowl activity',
      'Configurable partner branding & reception lighting',
    ],
    imageUrl: '/assets/venue/vip-suite.jpg',
    cameraTarget: [24, 8.8, 0],
    cameraPosition: [-8, 11, 14],
    highlightZoneId: 'sponsors-lounge',
  },
  {
    id: 'press-conference-room',
    slug: 'press-conference-room',
    name: 'Press Conference Room',
    tagline: 'Broadcast-Ready Media & Briefing Hub',
    description:
      'Fully equipped media briefing auditorium backed by high-density arena Wi-Fi, acoustic panelling, and broadcast power—built for post-game pressers, trainings, and executive briefings.',
    capacityLabel: 'Accredited Media & Press Briefings',
    levelLabel: 'Media & Back-of-House Level',
    highlights: [
      'Broadcast audio feed & modular backdrop riser',
      'Dedicated mixed-zone access from team locker rooms',
      'Convertible for workshops & training sessions',
    ],
    imageUrl: '/assets/venue/press-room.jpg',
    cameraTarget: [-26, 3.5, 16],
    cameraPosition: [-12, 12, 34],
    highlightZoneId: 'press-room',
  },
  {
    id: 'cip-event-space',
    slug: 'cip-event-space',
    name: 'CIP Event Space',
    tagline: 'Multifunctional Gala & Banquet Hall',
    description:
      'Located adjacent to the VIP entrance, this architectural multi-purpose space hosts formal galas, cocktail receptions, corporate dinners, and celebrations for 250+ guests.',
    capacityLabel: '250+ Guests (Banquet / Cocktail)',
    levelLabel: 'VIP Entrance Wing',
    highlights: [
      'Sculpted structural columns & acoustic timber-slat ceiling',
      'Flexible banquet, theater, or cocktail floor layouts',
      'Direct private entry next to main VIP drop-off',
    ],
    imageUrl: '/assets/venue/cip-space.jpg',
    cameraTarget: [26, 4, 18],
    cameraPosition: [12, 13, 36],
    highlightZoneId: 'cip-space',
  },
  {
    id: 'fitness-centre',
    slug: 'fitness-centre',
    name: 'Fitness Centre',
    tagline: 'Pro-Grade Athletic Conditioning Facility',
    description:
      'On-site strength, conditioning, and recovery gym serving competing BAL/FIBA squads, national federations, and daily arena members.',
    capacityLabel: 'Tournament & Athlete Conditioning',
    levelLabel: 'Athlete Performance Wing',
    highlights: [
      'Direct proximity to 6 team locker rooms & court tunnel',
      'Cardio, free weights & athletic warm-up zones',
      'Climate-controlled performance environment',
    ],
    imageUrl: '/assets/venue/fitness-centre.jpg',
    cameraTarget: [-28, 3.5, -14],
    cameraPosition: [-12, 11, 10],
    highlightZoneId: 'fitness-centre',
  },
  {
    id: 'meeting-rooms',
    slug: 'meeting-rooms',
    name: 'Meeting Rooms',
    tagline: 'Executive Boardrooms & Conferencing Suites',
    description:
      'Versatile boardrooms and breakout conference suites supported by on-site AV technicians and customizable seating setups for summits and corporate offsites.',
    capacityLabel: 'Modular Board & Breakout Suites',
    levelLabel: 'Concourse & Admin Wing',
    highlights: [
      'Dedicated AV technical support & conferencing displays',
      'Boardroom, classroom, or U-shape configurations',
      'Integrated hospitality catering packages',
    ],
    imageUrl: '/assets/venue/meeting-rooms.jpg',
    cameraTarget: [26, 5.5, -16],
    cameraPosition: [8, 12, 10],
    highlightZoneId: 'meeting-rooms',
  },
  {
    id: 'public-concourses',
    slug: 'public-concourses',
    name: 'Public Concourses',
    tagline: '360° Curved Circulation & Activation Galleries',
    description:
      'Expansive lower and upper circulation concourses wrapped in full-height glazing and the perforated Imigongo screen—housing 13 food & beverage kiosks and numbered gate portals (101–122 & 201–222).',
    capacityLabel: 'Upper & Lower Perimeter Galleries',
    levelLabel: 'Levels 01 & 02 Perimeter',
    highlights: [
      'Clear gate & section wayfinding (101–122, 201–222, A1–M1)',
      '13 integrated concessions, bars & F&B kiosks',
      'Dramatic Imigongo daylight shadows & warm night glow',
    ],
    imageUrl: '/assets/venue/concourses.jpg',
    cameraTarget: [0, 6.5, 31],
    cameraPosition: [0, 14, 52],
    highlightZoneId: 'concourses',
  },
];

export function formatRWF(amount: number): string {
  return `RWF ${Math.round(amount).toLocaleString('en-US')}`;
}

export function isValidRwandaOrIntlPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('+250')) {
    return /^\+2507\d{8}$/.test(cleaned);
  }
  return /^\+\d{8,15}$/.test(cleaned);
}
