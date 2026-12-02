import type { ArenaLayoutType, SeatInventoryStatus } from '@bk-arena/shared';

export interface EventCategoryDto {
  id: string;
  slug: string;
  name: string;
  description?: string;
}

export interface TicketCategoryDto {
  id: string;
  slug: string;
  name: string;
  priceMultiplier: number;
  fixedSurchargeRwf: number;
  description?: string;
}

export interface EventDto {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  isDemonstration: boolean;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  featured: boolean;
  startsAt: string;
  endsAt: string;
  doorsOpenAt: string;
  posterUrl: string;
  bannerUrl?: string;
  organizer: string;
  category: EventCategoryDto;
  venueConfiguration: {
    id: string;
    slug: string;
    name: string;
    layoutType: ArenaLayoutType;
    capacity: number;
    geometryNote: string;
  };
  ticketCategories: TicketCategoryDto[];
  availability?: {
    available: number;
    reserved?: number;
    sold?: number;
    total: number;
    startingPriceRwf: number;
  };
}

export interface SeatNode {
  id: string;
  inventoryId: string | null;
  seatNumber: number;
  label: string;
  isAccessible: boolean;
  isBlocked: boolean;
  localX: number;
  localY: number;
  localZ: number;
  status: SeatInventoryStatus;
  priceRwf: number;
}

export interface SeatRowNode {
  id: string;
  label: string;
  rowIndex: number;
  elevationY: number;
  radiusZ: number;
  seats: SeatNode[];
}

export interface SeatingSectionNode {
  id: string;
  code: string;
  name: string;
  tier: string;
  areaSide: string;
  gateLabel: string;
  basePriceRwf: number;
  provisionalCapacity: number;
  isAccessible: boolean;
  isProvisional: boolean;
  accessibilityNote?: string | null;
  posX: number;
  posY: number;
  posZ: number;
  rotationY: number;
  availableSeats: number;
  reservedSeats: number;
  occupiedSeats: number;
  minPriceRwf: number;
  rows: SeatRowNode[];
}

export interface SeatMapResponse {
  event: {
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    startsAt: string;
    isDemonstration: boolean;
    layoutType: ArenaLayoutType;
    configurationName: string;
    geometryNote: string;
  };
  ticketCategories: TicketCategoryDto[];
  sections: SeatingSectionNode[];
}

export interface SponsorLedDto {
  id: string;
  name: string;
  category: string;
  isPlaceholder: boolean;
  logoUrl?: string | null;
  ledMessage: string;
  accentColor: string;
  placement: string;
  isActive: boolean;
  sortOrder: number;
}

export interface BasketSeatEntry {
  inventoryId: string;
  seatId: string;
  sectionId: string;
  sectionName: string;
  sectionCode: string;
  rowLabel: string;
  seatNumber: number;
  gateLabel: string;
  basePriceRwf: number;
  ticketCategoryId: string;
  ticketCategoryName: string;
  unitPriceRwf: number;
  isAccessible: boolean;
}
