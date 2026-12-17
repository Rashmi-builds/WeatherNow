export function describe(code) {
  if (code === 0) return ['Clear sky', 'sun'];
  if ([1, 2].includes(code)) return ['Partly cloudy', 'partly'];
  if (code === 3) return ['Overcast', 'cloud'];
  if ([45, 48].includes(code)) return ['Foggy', 'fog'];
  if ([51, 53, 55, 56, 57].includes(code)) return ['Drizzle', 'rain'];
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return ['Rain', 'rain'];
  if ([71, 73, 75, 77, 85, 86].includes(code)) return ['Snow', 'snow'];
  if ([95, 96, 99].includes(code)) return ['Thunderstorm', 'storm'];
  return ['Weather', 'cloud'];
}
export function iconFor(code, day = true) {
  const [, type] = describe(code);
  if (type === 'sun') return day ? '☀' : '☾';
  if (type === 'partly') return day ? '⛅' : '☁';
  return ({ cloud: '☁', fog: '≋', rain: '🌧', snow: '❄', storm: '⛈' })[type] || '☁';
}
