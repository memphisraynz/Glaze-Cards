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
  const utc = (h) => new Date(Date.now() + h * 36e5).toISOString().slice(0, 19) + 'Z';
  const warning = (id, type, short_title, severity_code, more) => ({
    id,
    type,
    short_title,
    title: short_title,
    severity_code,
    issue_type: 'Alert',
    phase: 'alert',
    issue_datetime_utc: utc(-2),
    expires_datetime_utc: utc(20),
    ...more,
  });
  const warnings = [
    warning('W1', 'marine_wind_warning', 'Marine Wind Warning', ['STR'], {
      icon: 'mdi:weather-windy',
      summary: 'Strong wind warning for Sample Bay',
      warning_url: 'https://example.com/w1',
    }),
    warning('W2', 'heatwave_warning', 'Heatwave Warning', ['SEV'], {
      icon: 'mdi:thermometer-high',
      summary: 'Hot days and warm nights.\nLocations likely to be impacted include Sampleton.',
      details: 'Severe heatwave warning for: Sample Coast <b>and</b> Hinterland',
      safety_advice: 'Keep cool. Visit https://example.com/heat.',
    }),
    // cancelled in one area, still in force in another
    warning('W3', 'severe_thunderstorm_warning', 'Severe Thunderstorm Warning', ['CAN', 'STD'], {
      phase: 'cancelled',
      phenomena_summary: 'for DAMAGING WINDS and HEAVY RAINFALL',
      area_summary: ['parts of Sample Coast'],
    }),
    warning('W4', 'flood_warning', 'Flood Warning', ['CAN'], { issue_type: 'Cancel', phase: 'cancelled' }),
    warning('W5', 'fire_weather_warning', 'Fire Weather Warning', ['SEV'], { expires_datetime_utc: utc(-1) }),
  ];
  window.D = {
    s: {
      'sensor.home_warnings': { entity_id: 'sensor.home_warnings', state: '5', attributes: { warnings } },
      'weather.home': entity('weather.home', 1),
      'weather.home_hourly': entity('weather.home_hourly', 2),
    },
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
