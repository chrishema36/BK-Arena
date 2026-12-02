import { describe, expect, it } from 'vitest';
import { signTicketQr } from '../bookings/bookings.module';
import { isValidRwandaOrIntlPhone, formatRWF } from '@bk-arena/shared';

describe('BK Arena Core Domain & Security Logic', () => {
  it('formats RWF currency consistently without decimals', () => {
    expect(formatRWF(15000)).toBe('RWF 15,000');
    expect(formatRWF(95000)).toBe('RWF 95,000');
  });

  it('validates Rwandan +250 mobile numbers and international numbers', () => {
    expect(isValidRwandaOrIntlPhone('+250788123456')).toBe(true);
    expect(isValidRwandaOrIntlPhone('+250 790 134 847')).toBe(true);
    expect(isValidRwandaOrIntlPhone('+447911123456')).toBe(true);
    expect(isValidRwandaOrIntlPhone('0788123456')).toBe(false);
    expect(isValidRwandaOrIntlPhone('+250123')).toBe(false);
  });

  it('generates deterministic HMAC-signed QR payloads bound to ticket code & event ID', () => {
    const a = signTicketQr('BKA-TKT-DEMO-1001', 'evt-1');
    const b = signTicketQr('BKA-TKT-DEMO-1001', 'evt-1');
    const c = signTicketQr('BKA-TKT-DEMO-1001', 'evt-2');

    expect(a.qrPayload).toBe(b.qrPayload);
    expect(a.qrPayload.startsWith('BK1:BKA-TKT-DEMO-1001:')).toBe(true);
    expect(a.qrSignature).not.toBe(c.qrSignature);
  });
});
