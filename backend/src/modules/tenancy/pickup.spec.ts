import { defaultPickup, parsePickup, pickupSlots } from './pickup';

describe('La Cantina pickup settings', () => {
  it('opens Tuesday through Sunday with overnight closing', () => {
    const config = defaultPickup();
    expect(parsePickup(config)).toEqual(config);
    expect(config.address).toBe('Calle 5 #12-01, Altamira, Floridablanca');
    expect(config.hours[0].closed).toBe(true);
    expect(config.hours.slice(1)).toEqual(Array(6).fill({ closed: false, open: '10:00', close: '02:00' }));
  });

  it('checks overnight overlaps across the week boundary', () => {
    const config = defaultPickup();
    config.hours[0] = { closed: false, open: '01:30', close: '15:00' };
    expect(parsePickup(config)).toBeNull();
    config.hours[0].open = '02:00';
    expect(parsePickup(config)).toEqual(config);
  });

  it('rejects missing days, empty addresses and invalid hours', () => {
    const config = defaultPickup();
    expect(parsePickup({ ...config, address: '  ' })).toBeNull();
    expect(parsePickup({ ...config, hours: [] })).toBeNull();
    for (const close of ['25:00', '02:60', '10:00']) {
      config.hours[2].close = close;
      expect(parsePickup(config)).toBeNull();
    }
  });

  it('allows a full week closed only when pickup is disabled', () => {
    const config = defaultPickup();
    config.hours.forEach(day => { day.closed = true; });
    expect(parsePickup(config)).toBeNull();
    config.enabled = false;
    expect(parsePickup(config)).toEqual(config);
  });
});

describe('pickup times in Colombia', () => {
  const config = defaultPickup();

  it('includes the Sunday carryover on Monday and excludes closing time', () => {
    const monday = pickupSlots(config, '2026-12-28', 0);
    expect(monday.length).toBe(2);
    expect(monday[0].start).toBe('2026-12-28T00:00:00-05:00');
    expect(monday.at(-1)?.end).toBe('2026-12-28T01:59:00-05:00');
    expect(pickupSlots(config, '2026-12-29', 0)[0].start).toBe('2026-12-29T10:00:00-05:00');
  });

  it('excludes elapsed times, impossible dates and disabled pickup', () => {
    const now = Date.parse('2026-12-28T06:30:00Z');
    expect(pickupSlots(config, '2026-12-28', now)).toEqual([]);
    expect(pickupSlots(config, '2026-12-27', now)).toEqual([]);
    expect(pickupSlots(config, '2027-02-30', now)).toEqual([]);
    expect(pickupSlots({ ...config, enabled: false }, '2026-12-29', now)).toEqual([]);
  });

  it('respects custom start times across midnight', () => {
    const custom = defaultPickup();
    custom.hours[6] = { open: '23:50', close: '00:20', closed: false };
    expect(pickupSlots(custom, '2026-12-28', 0)).toEqual([
      { start: '2026-12-28T00:00:00-05:00', end: '2026-12-28T00:19:00-05:00' },
    ]);
    expect(pickupSlots(custom, '2026-12-27', 0).at(-1)).toEqual({
      start: '2026-12-27T23:50:00-05:00', end: '2026-12-27T23:59:00-05:00',
    });
  });
});
