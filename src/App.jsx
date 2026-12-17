import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { findCity, getAirQuality, getWeather } from './api/weather.js';
import { describe, iconFor } from './weatherCodes.js';
import { CircleMarker, MapContainer, TileLayer, useMapEvents } from 'react-leaflet';

const initialPlace = { name: 'London', admin1: 'England', country: 'United Kingdom', latitude: 51.5072, longitude: -0.1276 };
const temp = (value, unit) => `${Math.round(unit === 'F' ? value * 9 / 5 + 32 : value)}°`;
const windLabel = (degrees) => ['N','NE','E','SE','S','SW','W','NW'][Math.round(degrees / 45) % 8];
const hourLabel = (time) => {
  if (typeof time === 'string') { const hour = Number(time.slice(11, 13)); return `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`; }
  return new Intl.DateTimeFormat('en', { hour: 'numeric' }).format(time);
};
const sunTimeLabel = (time) => { const hour=Number(time.slice(11,13)), minute=time.slice(14,16); return `${hour%12||12}:${minute} ${hour<12?'AM':'PM'}`; };

function Symbol({ name, size = 20 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  const paths = {
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></>, pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.4"/></>,
    refresh: <><path d="M20 7v5h-5"/><path d="M4.8 9a7.5 7.5 0 0 1 12.6-3L20 8M4 17v-5h5"/><path d="M19.2 15a7.5 7.5 0 0 1-12.6 3L4 16"/></>,
    drop: <><path d="M12 22a7 7 0 0 0 7-7c0-4-7-13-7-13S5 11 5 15a7 7 0 0 0 7 7Z"/></>,
    wind: <><path d="M3 8h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M4 16h7a3 3 0 1 1-3 3"/></>,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></>,
    temp: <><path d="M14 14.8V5a3 3 0 0 0-6 0v9.8a5 5 0 1 0 6 0Z"/><path d="M11 17V8"/></>,
    compass: <><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/></>
  };
  return <svg {...common}>{paths[name]}</svg>;
}

function WeatherArt({ code, day }) {
  const [, type] = describe(code);
  return <div className={`weather-art art-${type}`} aria-hidden="true">
    {(type === 'sun' || type === 'partly') && <span className="art-sun" />}
    {(type !== 'sun') && <div className="art-cloud"><i /><i /><b /></div>}
    {(type === 'rain' || type === 'storm') && <div className="art-drops"><i/><i/><i/></div>}
    {type === 'storm' && <span className="art-bolt">ϟ</span>}
    {type === 'snow' && <div className="art-snow">✳　✳　✳</div>}
    {!day && <><span className="art-moon"/><span className="art-stars">✦　·　✧<br/>　·　✦</span></>}
  </div>;
}

function Header({ query, setQuery, onSearch, onLocate, loading, suggestions, onChoose, unit, setUnit, onRefresh, currentPlace, inputRef, error }) {
  const [open, setOpen] = useState(false);
  const timer = useRef();
  return <header className="topbar">
    <a className="brand" href="#top" aria-label="WeatherNow home"><span className="brand-mark">W</span><span>Weather<span className="brand-light">Now</span></span></a>
    <div className="search-wrap">
      <form className="search" onSubmit={(e) => { e.preventDefault(); onSearch(); setOpen(false); }}>
        <Symbol name="search" size={18}/><input ref={inputRef} value={query} onChange={(e) => { const v = e.target.value; setQuery(v); clearTimeout(timer.current); if (v.trim().length > 1) timer.current = setTimeout(() => onSearch(v, true), 350); }} onFocus={() => setOpen(true)} onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }} placeholder="Search any city…" aria-label="Search for a city" aria-expanded={open && suggestions.length > 0}/>
        <button className="search-submit" aria-label="Submit search" type="submit"><Symbol name="search" size={17}/></button>
      </form>
      {open && suggestions.length > 0 && <div className="suggestions" role="listbox">{suggestions.map((city, i) => <button role="option" key={`${city.latitude}-${city.longitude}`} onClick={() => { onChoose(city); setOpen(false); }}><span className="suggestion-pin"><Symbol name="pin" size={17}/></span><span><b>{city.name}</b><small>{[city.admin1, city.country].filter(Boolean).join(', ')}</small></span><span className="suggestion-index">0{i + 1}</span></button>)}</div>}
      {error && <div className="search-error">{error}</div>}
    </div>
    <div className="header-actions"><button className="location-btn" onClick={onLocate} disabled={loading}><Symbol name="pin" size={17}/><span>My location</span></button><div className="unit-switch" aria-label="Temperature unit">{['C','F'].map((u) => <button key={u} aria-pressed={unit === u} className={unit === u ? 'selected' : ''} onClick={() => setUnit(u)}>°{u}</button>)}</div><button className={`icon-btn ${loading ? 'is-loading' : ''}`} onClick={onRefresh} disabled={loading} aria-label="Refresh weather" title={currentPlace ? `Refresh ${currentPlace.name}` : 'Refresh'}><Symbol name="refresh" size={18}/></button></div>
    {open && suggestions.length === 0 && query.length < 2 && <button className="close-suggest" onClick={() => setOpen(false)} aria-label="Close search suggestions"/>}
  </header>;
}

function CurrentWeather({ place, weather, unit, isFavorite, onToggleFavorite }) {
  const c = weather.current;
  const [condition, kind] = describe(c.weather_code);
  const date = new Date(`${c.time.slice(0,10)}T12:00:00`);
  return <section className={`hero panel condition-${kind} ${c.is_day ? '' : 'condition-night'}`} aria-labelledby="current-title">
    <div className="hero-orb orb-one"/><div className="hero-orb orb-two"/>
    <div className="hero-copy"><div className="eyebrow"><span className="live-dot"/> CURRENT WEATHER <span className="eyebrow-line"/></div>
      <div className="place-line"><h1 id="current-title">{place.name}</h1><span className="country-tag">{place.country}</span><button className={`favorite-star ${isFavorite?'saved':''}`} onClick={()=>onToggleFavorite(place)} aria-label={isFavorite?'Remove this city from saved places':'Save this city'} aria-pressed={isFavorite}>{isFavorite?'★':'☆'}</button></div>
      <p className="hero-date">{new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(date)}</p>
      <div className="temperature">{temp(c.temperature_2m, unit)}<span className="temperature-unit">{unit}</span></div>
      <div className="condition-line"><span className="condition-icon">{iconFor(c.weather_code, !!c.is_day)}</span><span>{condition}</span><span className="condition-divider"/><span className="feels">Feels like {temp(c.apparent_temperature, unit)}</span></div>
      <div className="hero-bottom"><div><span className="hero-small-label">HIGH</span><b>{temp(weather.daily.temperature_2m_max[0], unit)}</b></div><span className="hero-bottom-divider"/><div><span className="hero-small-label">LOW</span><b>{temp(weather.daily.temperature_2m_min[0], unit)}</b></div><span className="hero-bottom-divider"/><div><span className="hero-small-label">PRECIPITATION</span><b>{weather.daily.precipitation_probability_max[0] ?? 0}<small>%</small></b></div></div>
    </div><div className="hero-visual"><WeatherArt code={c.weather_code} day={!!c.is_day}/><div className="hero-weather-name">{condition}</div><div className="hero-sunrise"><span>☼</span> {sunTimeLabel(weather.daily.sunrise[0])}<i/>◐ {sunTimeLabel(weather.daily.sunset[0])}</div></div>
    <div className="hero-coordinates"><Symbol name="compass" size={13}/>{Math.abs(place.latitude).toFixed(2)}°{place.latitude >= 0 ? 'N' : 'S'} &nbsp; {Math.abs(place.longitude).toFixed(2)}°{place.longitude >= 0 ? 'E' : 'W'}</div>
  </section>;
}

function WeatherHighlights({ weather, unit }) {
  const c = weather.current;
  const visibilityIndex = Math.max(0, weather.hourly.time.findIndex((x) => x >= c.time));
  const visibilityKm = weather.hourly.visibility?.[visibilityIndex];
  const items = [
    { icon: 'temp', label: 'FEELS LIKE', value: temp(c.apparent_temperature, unit), note: c.apparent_temperature < c.temperature_2m ? 'A little cooler than actual' : 'A little warmer than actual', color: 'orange' },
    { icon: 'drop', label: 'HUMIDITY', value: `${c.relative_humidity_2m}%`, note: 'Relative humidity', color: 'blue' },
    { icon: 'wind', label: 'WIND', value: `${Math.round(c.wind_speed_10m)}<small> km/h</small>`, note: `From the ${windLabel(c.wind_direction_10m)}`, color: 'mint' },
    { icon: 'eye', label: 'VISIBILITY', value: `${visibilityKm == null ? '—' : (visibilityKm / 1000).toFixed(1)}<small> km</small>`, note: 'Estimated horizontal range', color: 'violet' },
  ];
  return <section className="highlights panel"><div className="section-heading"><div><div className="eyebrow">THE DETAILS</div><h2>Weather highlights</h2></div><span className="heading-decoration">TODAY <i/> LOCAL TIME</span></div><div className="highlight-grid">{items.map((x) => <article className="highlight-card" key={x.label}><div className={`highlight-icon ${x.color}`}><Symbol name={x.icon} size={18}/></div><div className="highlight-label">{x.label}</div><div className="highlight-value" dangerouslySetInnerHTML={{ __html: x.value }}/><div className="highlight-note">{x.note}</div></article>)}</div></section>;
}

function HourlyForecast({ weather, unit }) {
  const h = weather.hourly;
  const start = dataIndex(h.time, weather.current.time);
  const hoursToShow = Math.min(24, h.time.length - start);
  return <section className="hourly panel"><div className="section-heading compact"><div><div className="eyebrow">THE NEXT 24 HOURS</div><h2>Hourly forecast</h2></div><span className="hourly-badge"><span/>LIVE FORECAST</span></div><div className="hourly-scroll">{Array.from({ length: hoursToShow }, (_, n) => { const i = start + n; const time = h.time[i]; const hour = Number(time.slice(11,13)); return <div className={`hour-item ${n === 0 ? 'now' : ''}`} key={`${time}-${n}`}><span className="hour-time">{n === 0 ? 'Now' : hourLabel(time)}</span><span className="hour-icon">{iconFor(h.weather_code[i], hour >= 6 && hour < 19)}</span><b className="hour-temp">{temp(h.temperature_2m[i], unit)}</b><span className="hour-rain"><Symbol name="drop" size={11}/>{h.precipitation_probability[i] ?? 0}%</span></div>; })}</div></section>;
}

function WeeklyForecast({ weather, unit }) {
  const d = weather.daily;
  const max = Math.max(...d.temperature_2m_max), min = Math.min(...d.temperature_2m_min);
  return <section className="weekly panel"><div className="section-heading compact"><div><div className="eyebrow">PLAN AHEAD</div><h2>7-day forecast</h2></div><span className="weekly-average">7 DAYS <span>·</span> DAILY</span></div><div className="week-list">{d.time.map((date, i) => { const day = new Date(`${date}T12:00:00`); const low = d.temperature_2m_min[i], high = d.temperature_2m_max[i]; const left = (low - min) / (max - min || 1) * 100, width = Math.max(9, (high - low) / (max - min || 1) * 100); return <div className={`week-row ${i === 0 ? 'today' : ''}`} key={date}><span className="week-day">{i === 0 ? 'Today' : new Intl.DateTimeFormat('en', { weekday: 'short' }).format(day)}</span><span className="week-date">{new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(day)}</span><span className="week-icon">{iconFor(d.weather_code[i])}</span><span className="week-condition">{describe(d.weather_code[i])[0]}</span><span className="week-low">{temp(low, unit)}</span><div className="temp-track"><i style={{ left: `${left}%`, width: `${width}%` }}/></div><span className="week-high">{temp(high, unit)}</span><span className="week-rain"><Symbol name="drop" size={11}/>{d.precipitation_probability_max[i] ?? 0}%</span></div>; })}</div></section>;
}

function dataIndex(time, target) {
  if (!time?.length) return 0;
  const match = time.findIndex((value) => value >= target);
  return match < 0 ? time.length - 1 : match;
}

function HourlyChart({ weather, unit }) {
  const [mode, setMode] = useState('temperature');
  const h = weather.hourly;
  const start = dataIndex(h.time, weather.current.time);
  const count = Math.min(24, h.time.length - start);
  const rows = Array.from({ length: count }, (_, n) => ({
    time: h.time[start + n],
    temperature: unit === 'F' ? h.temperature_2m[start + n] * 9 / 5 + 32 : h.temperature_2m[start + n],
    precipitation: h.precipitation_probability[start + n] ?? 0,
    wind: h.wind_speed_10m[start + n] ?? 0
  }));
  const settings = {
    temperature: { label: `Temperature (°${unit})`, color: '#78b7ff', value: (r) => r.temperature, suffix: `°${unit}` },
    precipitation: { label: 'Precipitation chance', color: '#75d5ec', value: (r) => r.precipitation, suffix: '%' },
    wind: { label: 'Wind speed', color: '#8dd3b0', value: (r) => r.wind, suffix: ' km/h' }
  }[mode];
  const vals = rows.map(settings.value), rawMin = Math.min(...vals), rawMax = Math.max(...vals);
  const min = mode === 'precipitation' ? 0 : Math.floor(rawMin - (rawMax === rawMin ? 4 : 2));
  const max = mode === 'precipitation' ? 100 : Math.ceil(rawMax + (rawMax === rawMin ? 4 : 2));
  const x = (i) => 48 + (rows.length <= 1 ? 0 : i * 660 / (rows.length - 1));
  const y = (v) => 170 - ((v - min) / (max - min || 1)) * 130;
  const line = rows.map((r, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(settings.value(r))}`).join(' ');
  const area = `${line} L ${x(rows.length - 1)} 182 L ${x(0)} 182 Z`;
  return <section className="chart-panel panel">
    <div className="section-heading compact"><div><div className="eyebrow">FORECAST TRENDS</div><h2>24-hour outlook</h2></div><div className="chart-tabs" role="group" aria-label="Chart metric">{[['temperature','Temp'],['precipitation','Rain'],['wind','Wind']].map(([value,label])=><button key={value} aria-pressed={mode===value} className={mode===value?'active':''} onClick={()=>setMode(value)}>{label}</button>)}</div></div>
    <div className="chart-subtitle"><span className="chart-legend" style={{'--chart-color':settings.color}}/>{settings.label}<span>·</span>{rows[0] ? hourLabel(rows[0].time) : ''} to next 24 hours</div>
    <div className="chart-canvas"><svg viewBox="0 0 760 220" role="img" aria-label={`${settings.label} over the next 24 hours`}>
      <defs><linearGradient id="chart-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={settings.color} stopOpacity=".24"/><stop offset="100%" stopColor={settings.color} stopOpacity="0"/></linearGradient></defs>
      {[0,1,2,3].map((n)=><g key={n}><line x1="46" x2="720" y1={35+n*45} y2={35+n*45} className="chart-gridline"/><text x="36" y={39+n*45} textAnchor="end" className="chart-axis-label">{mode==='precipitation' ? 100-n*25 : Math.round(max-(max-min)*n/3)}{mode==='precipitation'?'%':''}</text></g>)}
      {mode==='precipitation' ? rows.map((r,i)=>{const top=170-r.precipitation*1.3;return <rect key={`${r.time}-${i}`} x={x(i)-5} y={top} width="10" height={170-top} rx="4" fill={settings.color} opacity={r.precipitation>.5?.85:.42}><title>{hourLabel(r.time)}: {r.precipitation}% precipitation chance</title></rect>}) : <><path d={area} fill="url(#chart-fill)"/><path d={line} fill="none" stroke={settings.color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>{rows.map((r,i)=><circle key={`${r.time}-${i}`} cx={x(i)} cy={y(settings.value(r))} r="3" fill="#dceeff" stroke={settings.color} strokeWidth="2"><title>{hourLabel(r.time)}: {settings.value(r).toFixed(0)}{settings.suffix}</title></circle>)}</>}
      {rows.filter((_,i)=>i%4===0).map((r)=><text key={r.time} x={x(rows.indexOf(r))} y="204" textAnchor="middle" className="chart-axis-label">{hourLabel(r.time)}</text>)}
    </svg></div>
  </section>;
}

function AirQualityCard({ data, error, targetTime, loading }) {
  const h = data?.hourly;
  const index = h ? dataIndex(h.time, targetTime) : 0;
  const aqi = h?.european_aqi?.[index];
  const pm = h?.pm2_5?.[index];
  const band = aqi == null ? null : aqi <= 20 ? ['Good', 'good'] : aqi <= 40 ? ['Fair', 'fair'] : aqi <= 60 ? ['Moderate', 'moderate'] : aqi <= 80 ? ['Poor', 'poor'] : aqi <= 100 ? ['Very poor', 'very-poor'] : ['Extremely poor', 'very-poor'];
  return <section className="air-card panel"><div className="section-heading compact"><div><div className="eyebrow">AIR AROUND YOU</div><h2>Air quality</h2></div><span className="aqi-source">CAMS · OPEN-METEO</span></div>{aqi == null ? <div className="air-unavailable">{loading?'Getting the latest air-quality estimate…':error || 'Air-quality readings are unavailable for this location right now.'}</div> : <div className="air-content"><div className="aqi-number">{Math.round(aqi)}<small>European AQI</small></div><div className="aqi-details"><span className={`aqi-pill ${band[1]}`}>{band[0]}</span><div className="aqi-track"><i style={{left:`${Math.min(aqi,100)}%`}}/></div><small>PM2.5 {pm == null ? '—' : `${pm.toFixed(1)} μg/m³`}</small></div></div>}<div className="air-footnote">Air-quality forecast from CAMS ENSEMBLE via Open-Meteo</div></section>;
}

function ExtraHighlights({ weather, unit }) {
  const c = weather.current, h = weather.hourly, d = weather.daily;
  const i = dataIndex(h.time, c.time);
  const uv = d.uv_index_max[0], dew = h.dew_point_2m?.[i], pressure = c.surface_pressure ?? c.pressure_msl;
  const uvText = uv == null ? '—' : uv < 3 ? 'Low' : uv < 6 ? 'Moderate' : uv < 8 ? 'High' : uv < 11 ? 'Very high' : 'Extreme';
  const insight = `${describe(c.weather_code)[0]} with a high of ${temp(d.temperature_2m_max[0],unit)} and a ${d.precipitation_probability_max[0] ?? 0}% chance of precipitation today.`;
  const items = [
    { name:'UV MAX', value:uv == null?'—':uv.toFixed(1), note:uvText, color:'uv' },
    { name:'PRESSURE', value:pressure == null?'—':`${Math.round(pressure)}`, unit:'hPa', note:'Surface pressure', color:'pressure' },
    { name:'DEW POINT', value:dew == null?'—':temp(dew,unit), note:'Moisture in the air', color:'dew' },
    { name:'PRECIPITATION', value:`${d.precipitation_probability_max[0] ?? 0}`, unit:'%', note:'Chance today', color:'rain' }
  ];
  const compassAngle = c.wind_direction_10m ?? 0;
  return <section className="insights-grid">
    <article className="insight-summary panel"><div className="eyebrow">YOUR DAY, AT A GLANCE</div><h2>Today’s weather</h2><p>{insight}</p><div className="sun-times"><div><span className="sun-icon rise">↗</span><small>SUNRISE</small><b>{sunTimeLabel(d.sunrise[0])}</b></div><i/><div><span className="sun-icon set">↘</span><small>SUNSET</small><b>{sunTimeLabel(d.sunset[0])}</b></div></div></article>
    <article className="extra-highlights panel"><div className="section-heading compact"><div><div className="eyebrow">THE ATMOSPHERE</div><h2>More conditions</h2></div></div><div className="extra-grid">{items.map((x)=><div className={`extra-item ${x.color}`} key={x.name}><span>{x.name}</span><b>{x.value}<small>{x.unit || ''}</small></b><small>{x.note}</small></div>)}</div><div className="compass-row"><div className="compass-face"><span>N</span><i style={{transform:`translate(-50%,-50%) rotate(${compassAngle}deg)`}}>↑</i></div><div><small>WIND DIRECTION</small><b>{windLabel(compassAngle)} <span>{Math.round(compassAngle)}°</span></b></div><div className="wind-speed"><small>WIND SPEED</small><b>{Math.round(c.wind_speed_10m)} <span>km/h</span></b></div></div></article>
  </section>;
}

function MapClickEvents({ onPoint }) {
  useMapEvents({ click: ({ latlng }) => onPoint({ latitude: latlng.lat, longitude: latlng.lng }) });
  return null;
}

function WeatherMap({ place, selectedPoint, onPoint }) {
  return <MapContainer key={`${place.latitude.toFixed(3)}-${place.longitude.toFixed(3)}`} center={[place.latitude,place.longitude]} zoom={7} scrollWheelZoom={false} className="weather-map" aria-label="Interactive weather map">
    <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
    <CircleMarker center={[place.latitude,place.longitude]} radius={9} pathOptions={{color:'#b8dcff',fillColor:'#62a8ff',fillOpacity:.9,weight:3}}/>
    {selectedPoint && <CircleMarker center={[selectedPoint.latitude,selectedPoint.longitude]} radius={8} pathOptions={{color:'#dbf5ff',fillColor:'#71d9cb',fillOpacity:.95,weight:2}}/>}
    <MapClickEvents onPoint={onPoint}/>
  </MapContainer>;
}

function WeatherMapPanel({ place, selectedPoint, setSelectedPoint, onUsePoint }) {
  return <section className="map-panel panel"><div className="section-heading compact"><div><div className="eyebrow">EXPLORE THE FORECAST</div><h2>Weather map</h2></div><span className="map-help">CLICK THE MAP TO CHECK ANOTHER SPOT</span></div><div className="map-shell"><WeatherMap place={place} selectedPoint={selectedPoint} onPoint={setSelectedPoint}/><div className="map-overlay"><span className="map-live-dot"/>{place.name.toUpperCase()}</div></div><div className="map-caption"><span>{selectedPoint ? `${selectedPoint.latitude.toFixed(2)}°, ${selectedPoint.longitude.toFixed(2)}° selected` : 'Explore nearby places on the map'}</span><button disabled={!selectedPoint} onClick={onUsePoint}>View this location <span>↗</span></button></div></section>;
}

function FavoritesBar({ favorites, currentPlace, onSelect, onToggle, selectedCompare, onCompareToggle, onCompare, compareLoading }) {
  if (!favorites.length) return <div className="favorites-empty"><span>✦</span> Save places you follow with the star on the current forecast.</div>;
  return <section className="favorites-bar"><div className="favorites-label"><span>✦</span> SAVED PLACES</div><div className="favorite-pills">{favorites.map((p)=>{const active=currentPlace.latitude===p.latitude&&currentPlace.longitude===p.longitude;const checked=selectedCompare.some((x)=>x.latitude===p.latitude&&x.longitude===p.longitude);return <div className={`favorite-pill ${active?'active':''}`} key={`${p.latitude}-${p.longitude}`}><button className="favorite-name" onClick={()=>onSelect(p)}>{p.name}<small>{p.country}</small></button><button className={`compare-check ${checked?'checked':''}`} aria-label={`${checked?'Remove from':'Add to'} comparison: ${p.name}`} aria-pressed={checked} onClick={()=>onCompareToggle(p)}>{checked?'✓':'+'}</button><button className="favorite-remove" aria-label={`Remove ${p.name} from saved places`} onClick={()=>onToggle(p)}>×</button></div>})}</div><button className="compare-action" disabled={selectedCompare.length<2||compareLoading} onClick={onCompare}>{compareLoading?'Comparing…':`Compare ${selectedCompare.length||''}`}</button></section>;
}

function ComparisonPanel({ results, unit, onClose }) {
  if (!results?.length) return null;
  return <section className="comparison-panel panel"><div className="section-heading compact"><div><div className="eyebrow">SIDE BY SIDE</div><h2>City comparison</h2></div><button className="quiet-button" onClick={onClose}>Close</button></div><div className="comparison-grid">{results.map(({place,weather})=>{const c=weather.current;return <article key={`${place.latitude}-${place.longitude}`}><div className="comparison-city">{place.name}<small>{place.country}</small></div><div className="comparison-temp">{temp(c.temperature_2m,unit)}</div><div className="comparison-condition">{iconFor(c.weather_code,!!c.is_day)} {describe(c.weather_code)[0]}</div><div className="comparison-stats"><span>Feels like <b>{temp(c.apparent_temperature,unit)}</b></span><span>Humidity <b>{c.relative_humidity_2m}%</b></span><span>Wind <b>{Math.round(c.wind_speed_10m)} km/h</b></span></div></article>})}</div></section>;
}

export default function App() {
  const [place, setPlace] = useState(initialPlace), [weather, setWeather] = useState(null), [unit, setUnit] = useState('C');
  const [query, setQuery] = useState(''), [suggestions, setSuggestions] = useState([]), [loading, setLoading] = useState(true), [error, setError] = useState(''), [searchError, setSearchError] = useState(''), [updated, setUpdated] = useState(null);
  const [airQuality, setAirQuality] = useState(null), [airError, setAirError] = useState(''), [airLoading, setAirLoading] = useState(true);
  const [favorites, setFavorites] = useState(() => { try { return JSON.parse(localStorage.getItem('weathernow:favorites') || '[]'); } catch { return []; } });
  const [selectedCompare, setSelectedCompare] = useState([]), [comparison, setComparison] = useState([]), [compareLoading, setCompareLoading] = useState(false), [compareError, setCompareError] = useState('');
  const [selectedPoint, setSelectedPoint] = useState(null);
  const requestId = useRef(0), inputRef = useRef(null);
  const refresh = useCallback(async (target = place) => {
    const id = ++requestId.current; setLoading(true); setError('');
    try {
      const result = await getWeather(target);
      if (id !== requestId.current) return;
      setWeather(result); setPlace(target); setUpdated(new Date()); setSelectedPoint(null);
      setAirQuality(null); setAirError(''); setAirLoading(true);
      getAirQuality(target).then((data) => {
        if (id === requestId.current) { setAirQuality(data); setAirError(''); setAirLoading(false); }
      }).catch((reason) => {
        if (id === requestId.current) { setAirQuality(null); setAirError(reason.message || 'Air quality data is unavailable.'); setAirLoading(false); }
      });
    }
    catch (e) { if (id === requestId.current) setError(e.message || 'Could not load weather. Please try again.'); }
    finally { if (id === requestId.current) setLoading(false); }
  }, [place]);
  useEffect(() => { localStorage.setItem('weathernow:favorites', JSON.stringify(favorites)); }, [favorites]);
  useEffect(() => { refresh(initialPlace); }, []); // Load a useful first forecast without asking for location.
  const search = useCallback(async (value = query, autocomplete = false) => {
    if (!value.trim()) { setSearchError('Enter a city name to search.'); return; }
    try { const results = await findCity(value); if (!results.length) { setSuggestions([]); if (!autocomplete) setSearchError(`No cities found for “${value}”. Check the spelling and try again.`); return; }
      setSuggestions(results); setSearchError(''); if (!autocomplete) { setQuery(''); refresh(results[0]); inputRef.current?.blur(); }
    } catch (e) { if (!autocomplete) setSearchError(e.message || 'Could not search for that city.'); }
  }, [query, refresh]);
  const choose = useCallback((p) => { setQuery(''); setSuggestions([]); setSearchError(''); refresh(p); }, [refresh]);
  const toggleFavorite = (p) => setFavorites((all) => all.some((item) => item.latitude === p.latitude && item.longitude === p.longitude)
    ? all.filter((item) => item.latitude !== p.latitude || item.longitude !== p.longitude)
    : [...all, { name: p.name, admin1: p.admin1 || '', country: p.country || '', latitude: p.latitude, longitude: p.longitude }]);
  const toggleCompare = (p) => setSelectedCompare((all) => all.some((item) => item.latitude === p.latitude && item.longitude === p.longitude)
    ? all.filter((item) => item.latitude !== p.latitude || item.longitude !== p.longitude)
    : all.length < 3 ? [...all, p] : all);
  const runComparison = async () => {
    if (selectedCompare.length < 2) return;
    setCompareLoading(true); setCompareError('');
    try { const rows = await Promise.all(selectedCompare.map(async (p) => ({ place:p, weather:await getWeather(p) }))); setComparison(rows); }
    catch (e) { setCompareError(e.message || 'Could not compare these locations. Try again.'); }
    finally { setCompareLoading(false); }
  };
  const locate = () => {
    if (!navigator.geolocation) { setError('Location is not supported by this browser. Search for a city instead.'); return; }
    setLoading(true); setError('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => refresh({ name: 'Your location', country: 'Local forecast', latitude: coords.latitude, longitude: coords.longitude }),
      (e) => {
        setLoading(false);
        const message = e.code === 1
          ? 'Location permission was denied. Allow location access for this site, or search for a city.'
          : e.code === 2
            ? 'Your device could not provide a location fix. Check that device location services are on, or search for a city.'
            : e.code === 3
              ? 'The location request timed out. Check that device location services are on and try again, or search for a city.'
              : 'Your location is unavailable right now. Try again, or search for a city.';
        setError(message);
      },
      { enableHighAccuracy: false, timeout: 30000, maximumAge: 300000 }
    );
  };
  const localTime = useMemo(() => weather ? new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit', timeZone: weather.timezone }).format(new Date()) : '', [weather, updated]);
  const currentIsFavorite = favorites.some((item) => item.latitude === place.latitude && item.longitude === place.longitude);
  return <div className="app-shell" id="top">
    <div className="ambient ambient-a"/><div className="ambient ambient-b"/>
    <Header query={query} setQuery={(v) => { setQuery(v); setSearchError(''); }} onSearch={search} onChoose={choose} suggestions={suggestions} onLocate={locate} loading={loading} unit={unit} setUnit={setUnit} onRefresh={() => refresh()} currentPlace={place} inputRef={inputRef} error={searchError}/>
    <main className="dashboard">
      <div className="dashboard-meta"><div><span className="meta-dot"/>WEATHER DASHBOARD <span className="meta-slash">/</span> {place.country?.toUpperCase() || 'LOCAL'}</div><div className="meta-right"><span>{loading&&weather?'UPDATING FORECAST':weather?`LOCAL TIME · ${localTime}`:'CONNECTING'}</span><span className="meta-separator"/><span>{updated ? `UPDATED ${new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(updated)}` : '—'}</span></div></div>
      {weather && <FavoritesBar favorites={favorites} currentPlace={place} onSelect={choose} onToggle={toggleFavorite} selectedCompare={selectedCompare} onCompareToggle={toggleCompare} onCompare={runComparison} compareLoading={compareLoading}/>}
      {error && <div className="error-banner" role="alert"><span>!</span><div><b>Couldn’t load the forecast</b><p>{error}</p></div><button onClick={() => refresh()}>Try again</button></div>}
      {compareError && <div className="inline-error" role="alert">{compareError}</div>}
      {comparison.length>0 && <ComparisonPanel results={comparison} unit={unit} onClose={()=>setComparison([])}/>}
      {loading && !weather ? <div className="skeleton-dashboard" aria-label="Loading weather forecast"><div className="skeleton-block skeleton-hero"/><div className="skeleton-block skeleton-details"/><div className="skeleton-block skeleton-chart"/><div className="skeleton-block skeleton-week"/></div> : weather && <>
        <div className={`top-grid ${loading?'is-refreshing':''}`}><CurrentWeather place={place} weather={weather} unit={unit} isFavorite={currentIsFavorite} onToggleFavorite={toggleFavorite}/><WeatherHighlights weather={weather} unit={unit}/></div>
        <div className="bottom-grid"><HourlyForecast weather={weather} unit={unit}/><WeeklyForecast weather={weather} unit={unit}/></div>
        <HourlyChart weather={weather} unit={unit}/>
        <div className="feature-grid"><ExtraHighlights weather={weather} unit={unit}/><AirQualityCard data={airQuality} error={airError} targetTime={weather.current.time} loading={airLoading}/></div>
        <WeatherMapPanel place={place} selectedPoint={selectedPoint} setSelectedPoint={setSelectedPoint} onUsePoint={()=>selectedPoint&&refresh({name:'Map location',country:'Selected on map',...selectedPoint})}/>
      </>}
      <footer className="footer"><a className="footer-brand" href="#top" aria-label="WeatherNow"><span className="footer-mark">W</span><span className="footer-name">Weather<span className="footer-now">Now</span></span></a><div className="footer-copy">A clearer view of what’s ahead.</div><div className="footer-attribution">Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a><span className="footer-divider"/>Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a><span className="footer-spark">✳</span></div></footer>
    </main>
  </div>;
}
