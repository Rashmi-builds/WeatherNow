const GEOCODE = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST = 'https://api.open-meteo.com/v1/forecast';

async function request(url) {
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok || data.error) throw new Error(data.reason || 'Weather service is unavailable. Please try again.');
  return data;
}

export async function findCity(query) {
  const params = new URLSearchParams({ name: query.trim(), count: '8', language: 'en', format: 'json' });
  const data = await request(`${GEOCODE}?${params}`);
  return data.results || [];
}

export async function getWeather(place) {
  const params = new URLSearchParams({
    latitude: place.latitude, longitude: place.longitude,
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,surface_pressure,pressure_msl',
    hourly: 'temperature_2m,dew_point_2m,precipitation_probability,weather_code,visibility,uv_index,wind_speed_10m,wind_direction_10m,pressure_msl',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max',
    timezone: 'auto', forecast_days: '7', forecast_hours: '48'
  });
  const data = await request(`${FORECAST}?${params}`);
  if (!data.current || !data.hourly || !data.daily) throw new Error('The forecast response was incomplete. Please refresh.');
  return data;
}

export async function getAirQuality(place) {
  const params = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    hourly: 'european_aqi,us_aqi,pm2_5,pm10',
    timezone: 'auto',
    forecast_days: '2'
  });
  const data = await request(`https://air-quality-api.open-meteo.com/v1/air-quality?${params}`);
  if (!data.hourly?.time?.length) throw new Error('Air quality data is unavailable for this location.');
  return data;
}
