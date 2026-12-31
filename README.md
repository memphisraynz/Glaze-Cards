# Glaze Cards

Colourful cards for Home Assistant dashboards: rooms, cameras, people and weather. Made for phones first, and they work on a desktop too.

> **Beta.** Options and looks may still change between versions.

![Room and weather cards from a sample home](images/home.png)

## Install

1. In Home Assistant (2026.11 or later), go to **Settings > Marketplace** and select **Add from link**.
2. Enter `https://github.com/memphisraynz/Glaze-Cards` and select **Add**.
3. Open **Glaze Cards**, select **Install**, then reload the page.

On older versions, use HACS: three-dot menu, **Custom repositories**, type **Dashboard**.

To be offered beta updates, enable the repository's **Pre-release** entity under **Settings > Devices & services > Marketplace**, then turn it on.

To install by hand, copy `dist/Glaze-Cards.js` to `config/www/` and add `/local/Glaze-Cards.js` as a **JavaScript module** under dashboard resources.

## Cards

Every card can be set up in the visual editor. They are designed for **Sections** views.

| Card | Shows |
| --- | --- |
| `custom:glaze-room-card` | A room's light, fan, air con and extra buttons |
| `custom:glaze-outside-card` | A gate button and a pump |
| `custom:glaze-camera-card` | Live camera with its last visitor. Tap for sound, talk, full screen and past visits |
| `custom:glaze-activity-card` | Recent visits across your cameras |
| `custom:glaze-person-card` | Where someone is, or who is home |
| `custom:glaze-day-card` | Where people have been, as a timeline |
| `custom:glaze-seen-card` | When each person was last recognised on camera |
| `custom:glaze-weather-card` | The weather now |
| `custom:glaze-hours-card` | Hourly forecast |
| `custom:glaze-days-card` | Daily forecast |
| `custom:glaze-warnings-card` | Current weather warnings. Tap one to read it |
| `custom:glaze-warning-badge` | A badge that appears only while a warning is current |
| `custom:glaze-more-badge` | A badge that opens the gate, pump and announcements |

Past visits, recognised people and talk need the [Frigate integration](https://github.com/blakeblackshear/frigate-hass-integration). Talk also needs https and a camera with a speaker.

### Example

```yaml
type: custom:glaze-room-card
name: Living Room
color: teal
light: light.living
fan: fan.living
ac: climate.living
```

Colours: `teal` (coral), `amber` (violet), `plum` (lilac), `green` (peach), `blue` (pale lavender), `sky` (sky blue).

### Weather pop-up

Give any badge or card this tap action:

```yaml
tap_action:
  action: fire-dom-event
  glaze_weather:
    entity: weather.home_hourly
    daily: weather.home
    warnings: sensor.home_warnings # optional
```

### Weather warnings

The warnings card and badge read the warnings sensor of the [Bureau of Meteorology integration](https://github.com/bremor/bureau_of_meteorology) (Australia). Cancelled and expired warnings are left out. The badge ignores marine warnings unless you set `marine: true`.

```yaml
type: custom:glaze-warning-badge
entity: sensor.home_warnings
weather: weather.home_hourly
daily: weather.home
```

### Page colours

While a view with these cards is open, the page, tab bar and sidebar take on matching colours. They go back to your theme when you leave.

## Development

```sh
npm install
npm run build   # writes dist/Glaze-Cards.js
npm run lint
npm test        # needs Chrome
```

## Licence

MIT. The font is [Outfit](https://github.com/Outfitio/Outfit-Fonts), under the SIL Open Font License (`src/shared/OFL.txt`).
