const days = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']

function clock(time) {
  const [hour, minutes] = time.split(':')
  return (hour % 12 || 12) + ':' + minutes + (hour < 12 ? ' a. m.' : ' p. m.')
}

export function pickupSchedule(hours) {
  const groups = []
  hours.forEach(({ closed, open, close }, i) => {
    const time = closed ? 'Cerrado' : clock(open) + ' – ' + clock(close) +
      (close < open ? ' del día siguiente' : '')
    if (groups.at(-1)?.time === time) groups.at(-1).end = i
    else groups.push({ start: i, end: i, time })
  })
  return groups.map(({ start, end, time }) => ({
    days: days[start][0].toUpperCase() + days[start].slice(1) + (start === end ? '' : ' a ' + days[end]),
    time,
  }))
}

export const pickupDay = (now = new Date()) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' }).format(now)

export const pickupTime = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota', timeStyle: 'short', hour12: true,
})

export const pickupAppointment = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota', dateStyle: 'full', timeStyle: 'short', hour12: true,
})

export function pickupCard(date, offset = 0) {
  const day = new Date(date + 'T12:00:00Z')
  day.setUTCDate(day.getUTCDate() + offset)
  const weekday = days[(day.getUTCDay() + 6) % 7]
  const month = day.toLocaleString('es-CO', { month: 'short', timeZone: 'UTC' }).replace('.', '')
  return {
    date: day.toISOString().slice(0, 10),
    short: weekday.slice(0, 3),
    number: day.getUTCDate(),
    label: weekday + ', ' + day.getUTCDate() + ' de ' + month,
  }
}

export function windowTime(value) {
  const date = new Date(value)
  const hour = pickupTime.formatToParts(date).find(part => part.type === 'hour').value
  return pickupTime.format(date).replace(hour, hour.padStart(2, '0')).replace(/\s/g, ' ')
}
