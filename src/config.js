// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// the manifest. This module provides the defaults and normalizes the received
// object, so the rest of the code never has to deal with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  // GTFS-RT feeds of the Tango network, published on transport.data.gouv.fr.
  alerts_url: 'http://185.220.72.38:8085/ProfilGtfsRt2_0RSProducer-TANGO/Alert.pb',
  vehicles_url: 'http://185.220.72.38:8085/ProfilGtfsRt2_0RSProducer-TANGO/VehiclePosition.pb',
  // Comma-separated route ids: only the alerts about these lines raise the
  // trigger and are counted. Empty = the whole network.
  lines: '',
  // Seconds between two reads of the feeds. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls.
  poll_frequency: 300,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const text = (key) => String(raw[key] ?? DEFAULT_CONFIG[key]).trim();
  return {
    alerts_url: text('alerts_url'),
    vehicles_url: text('vehicles_url'),
    lines: text('lines'),
    poll_frequency: Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency),
  };
}

/** Route ids of the `lines` config, as a Set (empty = no filter). */
export function parseLines(lines) {
  return new Set(
    String(lines ?? '')
      .split(',')
      .map((line) => line.trim())
      .filter(Boolean),
  );
}
