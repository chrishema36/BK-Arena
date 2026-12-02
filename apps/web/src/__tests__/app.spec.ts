import { describe, expect, it } from 'vitest';
import { BK_ARENA_SPACES, formatRWF, isValidRwandaOrIntlPhone } from '@bk-arena/shared';
import { UI_COPY } from '../utils/i18n';

describe('BK Arena Web Platform Configuration', () => {
  it('provides all 9 real BK Arena facility spaces', () => {
    expect(BK_ARENA_SPACES.length).toBe(9);
    const names = BK_ARENA_SPACES.map((s) => s.name);
    expect(names).toContain('Arena Bowl');
    expect(names).toContain('VIP Suites');
    expect(names).toContain("Sponsor's Lounge");
    expect(names).toContain('CIP Event Space');
  });

  it('supports EN, RW, and FR localization dictionaries', () => {
    expect(UI_COPY.en.nav.buyTickets).toBe('Buy Tickets');
    expect(UI_COPY.rw.nav.buyTickets).toBe('Gura Itike');
    expect(UI_COPY.fr.nav.buyTickets).toBe('Acheter Billets');
  });

  it('validates RWF formatting and +250 phones', () => {
    expect(formatRWF(25000)).toBe('RWF 25,000');
    expect(isValidRwandaOrIntlPhone('+250790134847')).toBe(true);
  });
});
