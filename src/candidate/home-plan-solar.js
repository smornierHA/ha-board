import {wallSeconds} from './home-plan-compact-schedule.js';

const DAY = 86400;
const RAD = Math.PI / 180;
const {sin, cos, tan, asin, acos} = Math;

// Standard solar position equations (NOAA). Convert Unix seconds to Julian
// centuries since J2000 noon. "correction" is the equation of time in seconds.
// The result is only used for shading the timeline, never to operate a light.
function solarPosition(utc) {
  const t = (utc / DAY - 10957.5) / 36525;
  const mean = (280.46646 + t * (36000.76983 + t * .0003032)) % 360 * RAD;
  const anomaly = (357.52911 + t * (35999.05029 - t * .0001537)) * RAD;
  const e = .016708634 - t * (.000042037 + t * .0000001267);
  const omega = (125.04 - 1934.136 * t) * RAD;
  const center = sin(anomaly) * (1.914602 - t * (.004817 + t * .000014))
    + sin(2 * anomaly) * (.019993 - .000101 * t) + sin(3 * anomaly) * .000289;
  const apparent = mean + RAD * (center - .00569 - .00478 * sin(omega));
  const tilt = (23.439291 - t * .0130042 + .00256 * cos(omega)) * RAD;
  const y = tan(tilt / 2) ** 2;
  const equation = y * sin(2 * mean) - 2 * e * sin(anomaly)
    + 4 * e * y * sin(anomaly) * cos(2 * mean) - .5 * y * y * sin(4 * mean)
    - 1.25 * e * e * sin(2 * anomaly);
  return {declination:asin(sin(tilt) * sin(apparent)), correction:equation * 240 / RAD};
}

// Upper limb at the horizon, including dip for an elevated observer and
// the near-horizon atmospheric refraction used by the solar integration.
function horizon(elevation) {
  const angle = -16 / 60 - acos(6356900 / (6356900 + Math.max(0, elevation))) / RAD;
  const refraction = angle < -.575 ? -20.772 / tan(angle * RAD)
    : 1735 + angle * (-518.2 + angle * (103.4 + angle * (-12.79 + angle * .711)));
  return sin((angle - refraction / 3600) * RAD);
}

function estimate(today, zone, latitude, longitude, elevation) {
  if (!Number.isFinite(latitude) || Math.abs(latitude) >= 90 ||
      !Number.isFinite(longitude) || Math.abs(longitude) > 180) return null;
  const lat = latitude * RAD;
  const altitude = horizon(Number.isFinite(elevation) ? elevation : 0);
  // Match solar noon to the requested local date, including the date line.
  const noon = today + DAY / 2 - longitude * 240;
  const localNoon = wallSeconds(new Date(noon * 1000), zone);
  const anchor = noon + today - Math.floor(localNoon / DAY) * DAY;
  function crossing(direction) {
    let utc = anchor;
    for (let i = 0; i < 3; i++) {
      const {declination:d, correction} = solarPosition(utc);
      const hour = acos((altitude - sin(lat) * sin(d)) / (cos(lat) * cos(d)));
      if (!Number.isFinite(hour)) return NaN; // Polar night or midnight sun.
      utc = anchor - correction + direction * hour * 240 / RAD;
    }
    // Apply each event's actual offset, not the offset at midnight.
    return wallSeconds(new Date(Math.round(utc) * 1000), zone) - today;
  }
  return {rise:crossing(-1), set:crossing(1)};
}

let last;
export function daylight(config, sunAttributes, today) {
  const {latitude, longitude, elevation, time_zone:zone} = config || {};
  if (!Number.isFinite(today) || today % DAY || !zone || typeof zone !== 'string') return null;
  const {next_rising:rising, next_setting:setting} = sunAttributes || {};
  const key = [today, zone, latitude, longitude, elevation, rising, setting];
  if (last && key.every((part, i) => part === last.key[i])) return last.value;
  // HA advances next_* independently. Only the matching local day belongs here.
  function event(value) {
    if (typeof value !== 'string' || !/(Z|[+-]\d\d:?\d\d)$/i.test(value)) return null;
    const seconds = wallSeconds(new Date(value), zone) - today;
    return seconds >= 0 && seconds < DAY ? seconds : null;
  }
  let rise = event(rising), set = event(setting);
  const estimated = rise === null || set === null;
  if (estimated) {
    const fallback = estimate(today, zone, latitude, longitude, elevation);
    rise ??= fallback?.rise;
    set ??= fallback?.set;
  }
  const value = rise >= 0 && rise < set && set < DAY
    ? Object.freeze({rise, set, estimated}) : null;
  last = {key, value};
  return value;
}
