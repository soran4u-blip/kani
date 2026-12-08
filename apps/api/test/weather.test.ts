import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeWeatherCode, parseUserLocation, weatherLine } from '../src/modules/ai/weather.js';

test('parseUserLocation accepts lat,lon and rounds to 0.1°', () => {
  assert.deepEqual(parseUserLocation('36.1911,44.0092'), { lat: 36.2, lon: 44 });
  assert.deepEqual(parseUserLocation(' -33.86 , 151.21 '), { lat: -33.9, lon: 151.2 });
});

test('parseUserLocation rejects junk and impossible places', () => {
  for (const bad of [undefined, null, '', 'erbil', '91,10', '10,181', '1,2,3', 'NaN,1', '36.2;44.0']) {
    assert.equal(parseUserLocation(bad), undefined, String(bad));
  }
});

test('describeWeatherCode covers the common codes', () => {
  assert.equal(describeWeatherCode(0), 'clear sky');
  assert.equal(describeWeatherCode(61), 'light rain');
  assert.equal(describeWeatherCode(95), 'thunderstorm');
  assert.equal(describeWeatherCode(1234), 'unsettled weather');
});

test('weatherLine is empty without weather and mentions feels-like only when it differs', () => {
  assert.deepEqual(weatherLine(undefined), []);
  const mild = weatherLine({ condition: 'clear sky', temperature: 20, feelsLike: 21, isDay: true, windKmh: 5 });
  assert.match(mild[0], /clear sky, 20°C\.$/);
  const cold = weatherLine({ condition: 'snow', temperature: -2, feelsLike: -8, isDay: false, windKmh: 40 });
  assert.match(cold[0], /snow, -2°C, feels like -8°C, windy \(40 km\/h\)\./);
});
