# WeatherNow

A polished, responsive weather dashboard built with React, Vite and JavaScript. It uses live forecasts, city geocoding and air-quality estimates from [Open-Meteo](https://open-meteo.com/) and does not require an API key.

## Features

- Worldwide city search with autocomplete suggestions and current-location forecasts.
- Current conditions, feels-like temperature, humidity, wind, visibility, surface pressure, dew point and UV index.
- Sunrise and sunset, daily weather summary, precipitation probability and wind compass.
- Interactive 24-hour temperature, precipitation and wind charts; 24-hour strip and seven-day forecast.
- Current European AQI and PM2.5 from Open-Meteo's CAMS ENSEMBLE air-quality forecast.
- Save favorite cities locally and compare up to three forecasts side by side.
- Interactive OpenStreetMap with click-to-load weather for a selected map point.
- Celsius/Fahrenheit display switch, manual refresh, condition-aware art, night sky and reduced-motion support.
- Responsive layout, skeleton loading, and specific location/API error states.

Weather and air-quality data are attributed to [Open-Meteo](https://open-meteo.com/) and CAMS ENSEMBLE. Map tiles are from [OpenStreetMap](https://www.openstreetmap.org/copyright); its standard tile service is best-effort and must be used under the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/).

## Run locally

Requires Node.js 18 or newer.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Production build and preview:

```sh
npm run build
npm run preview
```

The app is a static Vite site and can be deployed to Vercel by importing the repository. Use `npm run build` as the build command and `dist` as the output directory.

## Project structure

```text
src/
  api/weather.js       Open-Meteo geocoding, forecast, and air-quality requests
  weatherCodes.js      WMO condition labels and symbols
  App.jsx              Dashboard state, data flow, and reusable UI components
  main.jsx             React entry point
  styles.css           Theme, responsive layout, and weather animations
  weather-effects.css  Condition-specific hero lighting and storm effects
  features.css         Charts, map, saved cities, air quality, and responsive feature styles
  branding.css         WeatherNow wordmark styling
index.html             Vite HTML shell and page metadata
```

### Components

- **Header** contains city search and suggestions, geolocation, unit selection, and refresh.
- **CurrentWeather** presents the selected place, current conditions, date, temperature, daily range, and weather artwork.
- **WeatherHighlights** shows feels-like temperature, humidity, wind, and estimated visibility.
- **HourlyForecast** renders the next 24 hourly values from the local forecast time.
- **WeeklyForecast** displays daily conditions, precipitation probability, and relative high/low temperature bars.
- **HourlyChart** switches between temperature, precipitation probability, and wind speed using the same real hourly response.
- **ExtraHighlights** shows UV, pressure, dew point, sunrise/sunset, a weather summary, and a wind-direction compass.
- **AirQualityCard** shows the nearest Open-Meteo/CAMS ENSEMBLE European AQI and PM2.5 reading, with a graceful unavailable state.
- **WeatherMapPanel** uses Leaflet and OpenStreetMap tiles; selecting a map point requests a real forecast for those coordinates.
- **FavoritesBar** persists saved coordinates in local storage; selected saved locations can be compared with fresh forecast requests.
- **WeatherArt** draws a small animated scene that changes with the Open-Meteo weather code.

Search results use Open-Meteo's Geocoding API. Forecast requests use its Forecast API with the place's automatic timezone. Air quality uses the Open-Meteo Air Quality API. Browser geolocation is optional and is only requested after selecting “My location.” Weather variables are shown only when they are present in API responses. Favorites are stored only in the current browser. The map uses the OpenStreetMap standard tile endpoint and displays its required attribution; for a high-traffic production service, select an appropriate tile provider or host tiles that meet your expected usage.
