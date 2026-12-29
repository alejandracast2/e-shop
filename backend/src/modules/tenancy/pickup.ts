type Hours = { open: string; close: string; closed: boolean };
export type Pickup = { enabled: boolean; address: string; hours: Hours[] };

// Monday first. A closing time before opening belongs to the following day.
export function defaultPickup(): Pickup {
  return {
    enabled: true,
    address: 'Calle 5 #12-01, Altamira, Floridablanca',
    hours: Array.from({ length: 7 }, (_, day) => ({
      closed: day === 0, open: '10:00', close: '02:00',
    })),
  };
}

export function parsePickup(value: unknown): Pickup | null {
  const data = value as Partial<Pickup> | null;
  if (typeof data?.enabled !== 'boolean' || typeof data.address !== 'string' ||
      !data.address.trim() || data.address.length > 200 ||
      !Array.isArray(data.hours) || data.hours.length !== 7) return null;
  const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  const hours: Hours[] = [];
  for (const day of data.hours) {
    if (typeof day?.closed !== 'boolean' || typeof day.open !== 'string' ||
        typeof day.close !== 'string' || !time.test(day.open) || !time.test(day.close) ||
        (!day.closed && day.open === day.close)) return null;
    hours.push({ closed: day.closed, open: day.open, close: day.close });
  }
  if (data.enabled && hours.every(day => day.closed)) return null;
  for (const [i, day] of hours.entries()) {
    const next = hours[(i + 1) % 7];
    if (!day.closed && !next.closed && day.close < day.open && day.close > next.open) return null;
  }
  return { enabled: data.enabled, address: data.address.trim(), hours };
}

type PickupSlot = { start: string; end: string };

// Use the calendar date of collection in Colombia, including the previous shift after midnight.
export function pickupSlots(config: Pickup, date: string, now = Date.now()): PickupSlot[] {
  if (!config.enabled || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
  const day = new Date(date + 'T00:00:00Z');
  if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== date) return [];
  const midnight = Date.parse(date + 'T00:00:00-05:00');
  const index = (day.getUTCDay() + 6) % 7;
  const slots: PickupSlot[] = [];
  const timestamp = (minute: number) => {
    const hour = String(Math.floor(minute / 60)).padStart(2, '0');
    return date + 'T' + hour + ':' + String(minute % 60).padStart(2, '0') + ':00-05:00';
  };
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  for (const offset of [-1, 0]) {
    const shift = config.hours[(index + offset + 7) % 7];
    if (shift.closed) continue;
    const start = minutes(shift.open) + offset * 1440;
    const end = minutes(shift.close) + offset * 1440 + (shift.close < shift.open ? 1440 : 0);
    // Keep the last minute inclusive in the label, but never include closing time.
    for (let minute = Math.max(0, start); minute < Math.min(1440, end);) {
      const next = Math.min(end, minute - (minute % 60) + 60);
      if (midnight + minute * 60000 > now) {
        slots.push({ start: timestamp(minute), end: timestamp(next - 1) });
      }
      minute = next;
    }
  }
  return slots;
}
