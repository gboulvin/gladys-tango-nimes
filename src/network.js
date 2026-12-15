// -----------------------------------------------------------------------------
// Tango network driver: reads the GTFS-RT feeds, publishes the states and fires
// the `new_alert` scene trigger. One refresh path shared by the poll, the
// `refresh_network` scene action, the manifest action and the widget button.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { countVehicles, parseAlerts } from './gtfsrt.js';
import { parseLines } from './config.js';

const logger = createLogger({ name: 'network' });

export const NEW_ALERT_TRIGGER = 'new_alert';
const MAX_FEED_BYTES = 5 * 1024 * 1024;

// Last successful reading, for the widget and the scene action output.
export const snapshot = { alerts: null, vehicles: null, latestAlert: null, updatedAt: null };

// Alert ids already seen: the first reading only seeds it, so a restart does
// not replay every active alert as a new one.
let knownAlerts = null;

/** Forget everything (tests). */
export function resetNetwork() {
  snapshot.alerts = null;
  snapshot.vehicles = null;
  snapshot.latestAlert = null;
  snapshot.updatedAt = null;
  knownAlerts = null;
}

/** Download a GTFS-RT feed as a Buffer. */
export async function fetchFeed(url) {
  logger.debug('GTFS-RT request ->', url);
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) {
    throw new Error(`Feed HTTP ${response.status}`);
  }
  const body = Buffer.from(await response.arrayBuffer());
  if (body.length > MAX_FEED_BYTES) {
    throw new Error('Feed too large');
  }
  return body;
}

/** Alerts that concern the configured lines (all of them when none is set). */
export function filterAlerts(alerts, lines) {
  const wanted = parseLines(lines);
  if (wanted.size === 0) {
    return alerts;
  }
  return alerts.filter((alert) => alert.routes.some((route) => wanted.has(route)));
}

const isHttpUrl = (url) => /^https?:\/\//i.test(url);

/**
 * Read the feeds, publish the states (`publish(alerts, vehicles)` builds the
 * payload, see src/devices/network.js) and fire `new_alert` per new alert.
 * A feed that fails keeps its previous value; the call only throws when every
 * configured feed failed.
 */
export async function refreshNetwork(gladys, config, publish, fetcher = fetchFeed) {
  const [alertsResult, vehiclesResult] = await Promise.allSettled([
    isHttpUrl(config.alerts_url) ? fetcher(config.alerts_url) : Promise.reject(new Error('off')),
    isHttpUrl(config.vehicles_url)
      ? fetcher(config.vehicles_url)
      : Promise.reject(new Error('off')),
  ]);

  let alerts = null;
  let vehicles = null;
  const errors = [];
  if (alertsResult.status === 'fulfilled') {
    try {
      alerts = filterAlerts(parseAlerts(alertsResult.value), config.lines);
    } catch (err) {
      errors.push(err);
    }
  } else if (alertsResult.reason.message !== 'off') {
    errors.push(alertsResult.reason);
  }
  if (vehiclesResult.status === 'fulfilled') {
    try {
      vehicles = countVehicles(vehiclesResult.value);
    } catch (err) {
      errors.push(err);
    }
  } else if (vehiclesResult.reason.message !== 'off') {
    errors.push(vehiclesResult.reason);
  }
  if (alerts === null && vehicles === null) {
    throw errors[0] ?? new Error('No feed configured');
  }
  for (const err of errors) {
    logger.warn(`A feed could not be read: ${err.message}`);
  }

  snapshot.updatedAt = new Date().toISOString();
  if (vehicles !== null) {
    snapshot.vehicles = vehicles;
  }
  if (alerts !== null) {
    snapshot.alerts = alerts.length;
    snapshot.latestAlert = alerts.at(-1) ?? null;
  }
  await publish(alerts?.length ?? null, vehicles);

  if (alerts !== null) {
    const seen = knownAlerts;
    knownAlerts = new Set(alerts.map((alert) => alert.id));
    if (seen !== null) {
      for (const alert of alerts.filter((a) => !seen.has(a.id))) {
        // Flat primitives only; keys must be declared in the manifest trigger.
        await gladys.publishSceneEvent(NEW_ALERT_TRIGGER, {
          line: alert.routes.join(', '),
          title: alert.header.slice(0, 200),
          description: alert.description.slice(0, 500),
        });
      }
    }
  }
  return { alerts: snapshot.alerts, vehicles: snapshot.vehicles };
}
