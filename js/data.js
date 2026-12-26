// Every sky the page passes through. `at` is minutes from the real sunset in Cairo.
export const SKY = [
  { at: -90, top: '#ffb21a', hor: '#ffd55e', sun: '#ee3a17', sea: '#f79a0c', ink: '#1e0d05', night: 0 },
  { at: -45, top: '#ff7414', hor: '#ffb24d', sun: '#ffe694', sea: '#ee640b', ink: '#240c03', night: 0 },
  { at: 0, top: '#a50d2c', hor: '#ee3f33', sun: '#ffc47d', sea: '#84091f', ink: '#ffeadb', night: 0 },
  { at: 25, top: '#0d3a47', hor: '#e97e4e', sun: '#ffd194', sea: '#0a2d37', ink: '#ffeedf', night: 0.25 },
  { at: 120, top: '#06111d', hor: '#1b5a5b', sun: '#f5f1e2', sea: '#05131b', ink: '#ecf6ee', night: 1 },
];

// Flavours and recipe figures are invented for this concept.
export const HOURS = [
  { id: 'mandarin', name: 'Mandarin', mate: 'chamomile', when: '45 minutes before sunset', can: 'before sunset', sugar: 4.2, kcal: 18, line: 'Peel first, then apple-soft chamomile. The bright one, for when there is still work to ignore.' },
  { id: 'hibiscus', name: 'Hibiscus', mate: 'cinnamon', when: 'as the sun touches the water', can: 'at sunset', sugar: 3.9, kcal: 17, line: 'Karkadeh, cold and sharp, with one stick of cinnamon behind it.' },
  { id: 'tamarind', name: 'Tamarind', mate: 'date', when: '25 minutes after sunset', can: 'after sunset', sugar: 5.6, kcal: 24, line: 'Sour, then dark and round. Dates do all the sweetening.' },
  { id: 'mint', name: 'Mint', mate: 'lemon', when: 'two hours after sunset', can: 'after dark', sugar: 2.1, kcal: 10, line: 'Garden mint and lemon leaf. Tastes like the window is open.' },
];

export const CITIES = [
  ['Cairo', 30.04, 31.24, 'Africa/Cairo'], ['Alexandria', 31.2, 29.92, 'Africa/Cairo'], ['Aswan', 24.09, 32.9, 'Africa/Cairo'],
  ['Dubai', 25.2, 55.27, 'Asia/Dubai'], ['Riyadh', 24.71, 46.68, 'Asia/Riyadh'], ['Istanbul', 41.01, 28.98, 'Europe/Istanbul'],
  ['London', 51.51, -0.13, 'Europe/London'], ['New York', 40.71, -74.01, 'America/New_York'], ['Tokyo', 35.68, 139.69, 'Asia/Tokyo'],
];

/* Sunset as a Date, from the NOAA solar equations. y, m (0-11), d are the local calendar day. */
export function sunset(y, m, d, lat, lon) {
  const rad = Math.PI / 180, days = Date.UTC(y, m, d, 18) / 864e5 + 2440587.5 - 2451545 - lon / 360;
  const T = days / 36525;
  const L = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360, M = (357.52911 + T * 35999.05029) * rad;
  const C = Math.sin(M) * (1.914602 - T * 0.004817) + Math.sin(2 * M) * 0.019993 + Math.sin(3 * M) * 0.000289;
  const lam = (L + C - 0.00569) * rad, ob = (23.43929 - T * 0.0130042) * rad;
  const dec = Math.asin(Math.sin(ob) * Math.sin(lam)), k = Math.tan(ob / 2) ** 2, l = L * rad, e = 0.016709;
  const eot = 4 / rad * (k * Math.sin(2 * l) - 2 * e * Math.sin(M) + 4 * e * k * Math.sin(M) * Math.cos(2 * l) - 0.5 * k * k * Math.sin(4 * l) - 1.25 * e * e * Math.sin(2 * M));
  const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec)) / rad;
  return new Date(Date.UTC(y, m, d) + (720 - 4 * lon - eot + 4 * ha) * 6e4);
}
