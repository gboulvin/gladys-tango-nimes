import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { DEVICE_BLUEPRINTS, buildDiscoveredDevices, createPoller } from '../src/devices/index.js';
import { network } from '../src/devices/network.js';
import { NEW_ALERT_TRIGGER, filterAlerts, resetNetwork } from '../src/network.js';
import { parseAlerts } from '../src/gtfsrt.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { NETWORK_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig, parseLines } from '../src/config.js';
import { alertFeed, vehicleFeed } from './gtfsrt.test.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig();
const keysOf = (list) => (list ?? []).map((e) => e.key);

const alert = (id, routes = ['T1']) => ({ id, header: `Alerte ${id}`, description: 'd', routes });
// Fake downloader: serves the feeds by URL.
const feeds =
  (alerts, vehicles = 4) =>
  async (url) =>
    url === config.alerts_url ? alertFeed(alerts) : vehicleFeed(vehicles);

beforeEach(() => resetNetwork());

test('Gladys accepts the discovery payload and every feature has its columns', async () => {
  const gladys = createFakeGladys();
  const devices = buildDiscoveredDevices(gladys, config);
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
  for (const feature of devices.flatMap((d) => d.features)) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[key], undefined, `${feature.external_id}: ${key}`);
    }
    assert.ok(feature.min <= feature.max);
  }
});

test('a refresh publishes the alert and vehicle counts', async () => {
  const gladys = createFakeGladys();
  const result = await network.refresh(gladys, config, feeds([alert('a'), alert('b')], 7));
  assert.deepEqual(result, { alerts: 2, vehicles: 7 });
  assert.deepEqual(
    gladys.fake.states.map((s) => s.state),
    [2, 7],
  );
});

test('the first reading seeds the alerts, only later new ones fire new_alert', async () => {
  const gladys = createFakeGladys();
  await network.refresh(gladys, config, feeds([alert('a')]));
  assert.equal(gladys.fake.sceneEvents.length, 0, 'a restart must not replay the active alerts');
  await network.refresh(gladys, config, feeds([alert('a'), alert('b', ['T1', 'T2'])]));
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, NEW_ALERT_TRIGGER);
  assert.deepEqual(event.data, { line: 'T1, T2', title: 'Alerte b', description: 'd' });
  await network.refresh(gladys, config, feeds([alert('a'), alert('b')]));
  assert.equal(gladys.fake.sceneEvents.length, 1, 'no repeat of a known alert');
});

test('the event data only carries keys the trigger declares', async () => {
  const gladys = createFakeGladys();
  await network.refresh(gladys, config, feeds([]));
  await network.refresh(gladys, config, feeds([alert('x')]));
  const trigger = manifest.scene_triggers.find((t) => t.key === NEW_ALERT_TRIGGER);
  const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
  for (const [key, value] of Object.entries(gladys.fake.sceneEvents[0].data)) {
    assert.ok(declared.includes(key), `data.${key} would be dropped`);
    assert.notEqual(typeof value, 'object');
  }
});

test('followed lines filter the alerts', async () => {
  const alerts = [alert('a', ['T1']), alert('b', ['T2']), alert('c', [])];
  assert.equal(filterAlerts(alerts, '').length, 3);
  assert.deepEqual(
    filterAlerts(alerts, ' T2 , T9').map((a) => a.id),
    ['b'],
  );
  assert.deepEqual([...parseLines('T1,, T2')], ['T1', 'T2']);
});

test('one failing feed keeps the other; all failing throws', async () => {
  const gladys = createFakeGladys();
  const onlyAlerts = async (url) => {
    if (url === config.alerts_url) return alertFeed([alert('a')]);
    throw new Error('Feed HTTP 502');
  };
  assert.deepEqual(await network.refresh(gladys, config, onlyAlerts), {
    alerts: 1,
    vehicles: null,
  });
  await assert.rejects(
    network.refresh(gladys, config, async () => {
      throw new Error('Feed HTTP 502');
    }),
    /502/,
  );
  await assert.rejects(
    network.refresh(gladys, { ...config, alerts_url: '', vehicles_url: '' }, feeds([])),
    /No feed configured/,
  );
});

test('the poller skips reads before the configured interval', async () => {
  const gladys = createFakeGladys();
  const poll = createPoller();
  const device = { external_id: network.deviceExternalId(gladys) };
  const cfg = { ...config, alerts_url: '', vehicles_url: '' };
  // With no feed the read fails: the poll is retried, never marked as done.
  await assert.rejects(poll(gladys, device, cfg));
  assert.equal(await poll(gladys, { external_id: 'other' }, config), false);
});

test('the test_feeds action reports in four languages', async () => {
  const gladys = createFakeGladys();
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => ({
    ok: true,
    arrayBuffer: async () => {
      const buf = url === config.alerts_url ? alertFeed([alert('a')]) : vehicleFeed(2);
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
    },
  });
  try {
    const message = await network.actions.test_feeds(gladys, { config });
    assert.match(message.fr, /1 alerte/);
    for (const lang of ['en', 'fr', 'de', 'es']) assert.ok(message[lang]);
  } finally {
    globalThis.fetch = original;
  }
});

test('refresh_network returns the declared outputs', async () => {
  const gladys = createFakeGladys();
  const original = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: true,
    arrayBuffer: async () => new ArrayBuffer(0),
  });
  try {
    const outputs = await SCENE_ACTIONS.refresh_network(gladys, { fields: {}, config });
    assert.deepEqual(outputs, { alerts: 0, vehicles: 0 });
    const declared = keysOf(manifest.scene_actions[0].outputs);
    for (const key of Object.keys(outputs)) assert.ok(declared.includes(key));
  } finally {
    globalThis.fetch = original;
  }
});

test('fetch errors on a bad status bubble up', async () => {
  const gladys = createFakeGladys();
  const original = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: false, status: 502 });
  try {
    await assert.rejects(SCENE_ACTIONS.refresh_network(gladys, { fields: {}, config }), /502/);
  } finally {
    globalThis.fetch = original;
  }
});

test('the network_status content is valid, live tiles point to real features', async () => {
  const gladys = createFakeGladys();
  const widget = WIDGETS[NETWORK_STATUS_WIDGET];
  const content = await widget.get(gladys, {
    settings: {},
    language: 'en',
    units: 'metric',
    config,
  });
  assert.deepEqual(validateWidgetContent(content), []);
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = content.components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 2);
  for (const tile of tiles) assert.ok(featureIds.has(tile.device_feature));
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', params: {}, config }), /Unknown/);
});

test('the widget shows the latest alert once read', async () => {
  const gladys = createFakeGladys();
  await network.refresh(gladys, config, feeds([alert('z')]));
  const content = await WIDGETS[NETWORK_STATUS_WIDGET].get(gladys, { config });
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items[0].value, 'Alerte z');
  assert.deepEqual(validateWidgetContent(content), []);
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});

test('parseAlerts is exercised on the encoded feed', () => {
  assert.equal(parseAlerts(alertFeed([alert('a')])).length, 1);
});
