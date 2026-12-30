/* A made-up forecast that always starts now. Times have no zone, as some weather services send them. */
(() => {
  const local = (ms) => new Date(Date.now() + 9 * 36e5 + ms).toISOString(); // Asia/Tokyo
  const sky = ['sunny', 'partlycloudy', 'cloudy', 'rainy', 'pouring', 'lightning-rainy', 'clear-night'];
  const now = {
    temperature: 26.8,
    apparent_temperature: 30.9,
    humidity: 88,
    wind_bearing: 'NNW',
    wind_speed: 13,
    wind_gust_speed: 24,
    wind_speed_unit: 'km/h',
    temperature_unit: '°C',
    is_daytime: true,
  };
  const entity = (id, supported_features) => ({
    entity_id: id,
    state: 'partlycloudy',
    attributes: { ...now, supported_features, friendly_name: 'Home' },
  });
  window.D = {
    s: { 'weather.home': entity('weather.home', 1), 'weather.home_hourly': entity('weather.home_hourly', 2) },
    hourly: Array.from({ length: 72 }, (_, i) => ({
      datetime: local(i * 36e5).slice(0, 13) + ':00:00',
      condition: sky[Math.floor(i / 5) % 7],
      temperature: Math.round(24 + 6 * Math.sin(i / 3.8)),
      precipitation_probability: (i * 7) % 100,
      is_daytime: i % 24 < 12,
    })),
    daily: Array.from({ length: 7 }, (_, i) => ({
      datetime: local(i * 864e5).slice(0, 10) + 'T00:00:00',
      condition: sky[i],
      temperature: 29 + (i % 4),
      templow: 20 + (i % 3),
      precipitation_probability: (i * 15) % 100,
    })),
  };
})();
