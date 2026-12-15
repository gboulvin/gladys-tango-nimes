import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countVehicles, parseAlerts } from '../src/gtfsrt.js';

// Tiny protobuf encoder, to build feeds without the network.
const varint = (n) => {
  const bytes = [];
  let v = n;
  while (v >= 0x80) {
    bytes.push((v % 0x80) | 0x80);
    v = Math.floor(v / 0x80);
  }
  bytes.push(v);
  return Buffer.from(bytes);
};
const len = (field, buf) => Buffer.concat([varint(field * 8 + 2), varint(buf.length), buf]);
const str = (field, text) => len(field, Buffer.from(text, 'utf8'));
const num = (field, n) => Buffer.concat([varint(field * 8), varint(n)]);
const translation = (text, lang) => len(1, Buffer.concat([str(1, text), str(2, lang)]));
// A TranslatedString holds all its languages in one message.
const translated = (field, texts) =>
  len(field, Buffer.concat(texts.map(([text, lang]) => translation(text, lang))));

export function alertFeed(alerts) {
  const header = len(1, Buffer.concat([str(1, '2.0'), num(3, 1700000000)]));
  const entities = alerts.map(({ id, header: h, description, routes }) =>
    len(
      2,
      Buffer.concat([
        str(1, id),
        len(
          5,
          Buffer.concat([
            len(1, Buffer.concat([num(1, 1700000000), num(2, 1800000000)])),
            ...routes.map((r) => len(5, str(2, r))),
            translated(10, [
              ['EN ' + h, 'en'],
              [h, 'fr'],
            ]),
            translated(11, [[description, 'fr']]),
          ]),
        ),
      ]),
    ),
  );
  return Buffer.concat([header, ...entities]);
}

export function vehicleFeed(count) {
  const entities = Array.from({ length: count }, (_, i) =>
    len(2, Buffer.concat([str(1, `v${i}`), len(4, num(5, 1))])),
  );
  return Buffer.concat([len(1, str(1, '2.0')), ...entities]);
}

test('parseAlerts reads id, French text, routes and period', () => {
  const feed = alertFeed([
    { id: 'a1', header: 'Travaux ligne T1', description: 'Arrêt déplacé', routes: ['T1', 'T1'] },
  ]);
  assert.deepEqual(parseAlerts(feed), [
    {
      id: 'a1',
      header: 'Travaux ligne T1',
      description: 'Arrêt déplacé',
      routes: ['T1'],
      start: 1700000000,
      end: 1800000000,
    },
  ]);
});

test('parseAlerts ignores entities that are not alerts and empty feeds', () => {
  assert.deepEqual(parseAlerts(Buffer.alloc(0)), []);
  assert.deepEqual(parseAlerts(vehicleFeed(2)), []);
});

test('countVehicles counts the vehicle entities', () => {
  assert.equal(countVehicles(vehicleFeed(3)), 3);
  assert.equal(
    countVehicles(alertFeed([{ id: 'a', header: 'h', description: 'd', routes: [] }])),
    0,
  );
});

test('a truncated or garbage feed throws instead of looping', () => {
  assert.throws(() => parseAlerts(Buffer.from([0x12, 0x50, 0x01])), /Invalid protobuf/);
  assert.throws(() => parseAlerts(Buffer.from('<html>502</html>')), /Invalid protobuf/);
});
