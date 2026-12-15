// -----------------------------------------------------------------------------
// Device type: TANGO NETWORK
// One cloud device for the whole network: the number of active service alerts
// and of vehicles currently reporting a position, read from the GTFS-RT feeds.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { NEW_ALERT_TRIGGER, refreshNetwork } from '../network.js';

const DEVICE_TYPE = 'network';
// The network has no serial number: a fixed id, forever (it keys the history).
const PLATFORM_DEVICE_ID = 'tango-nimes';

const FEATURE = { ALERTS: 'alerts', VEHICLES: 'vehicles' };

const counter = (name, externalId) => ({
  name,
  external_id: externalId,
  category: DEVICE_FEATURE_CATEGORIES.COUNTER_SENSOR,
  type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
  min: 0,
  max: 100000,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

export const network = {
  key: DEVICE_TYPE,

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'Tango Nîmes network',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        counter('Active alerts', ids.feature(FEATURE.ALERTS)),
        counter('Vehicles in service', ids.feature(FEATURE.VEHICLES)),
      ],
    };
  },

  // Manifest action: the "Test the feeds" button of the Configuration screen.
  actions: {
    async test_feeds(gladys, { config }) {
      const { alerts, vehicles } = await network.refresh(gladys, config);
      return {
        en: `Feeds OK: ${alerts ?? '?'} alert(s), ${vehicles ?? '?'} vehicle(s).`,
        fr: `Flux OK : ${alerts ?? '?'} alerte(s), ${vehicles ?? '?'} véhicule(s).`,
        de: `Feeds OK: ${alerts ?? '?'} Meldung(en), ${vehicles ?? '?'} Fahrzeug(e).`,
        es: `Feeds OK: ${alerts ?? '?'} aviso(s), ${vehicles ?? '?'} vehículo(s).`,
      };
    },
  },

  /** Read the feeds and publish the states; returns the counts. */
  refresh(gladys, config, fetcher) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return refreshNetwork(
      gladys,
      config,
      async (alerts, vehicles) => {
        const states = [];
        if (alerts !== null) {
          states.push({ device_feature_external_id: ids.feature(FEATURE.ALERTS), state: alerts });
        }
        if (vehicles !== null) {
          states.push({
            device_feature_external_id: ids.feature(FEATURE.VEHICLES),
            state: vehicles,
          });
        }
        await gladys.publishStates(states);
      },
      fetcher,
    );
  },

  async onPoll(gladys, config) {
    await network.refresh(gladys, config);
  },

  // Feature external ids, for the widget live tiles.
  featureId(gladys, key) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).feature(FEATURE[key]);
  },
};

export const SCENE_TRIGGERS = [NEW_ALERT_TRIGGER];
