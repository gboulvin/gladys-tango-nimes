// -----------------------------------------------------------------------------
// Minimal GTFS-Realtime reader.
//
// The Tango feeds are Protocol Buffers messages. The SDK is the only runtime
// dependency of the integration, so instead of pulling a protobuf library for
// two small messages, this module decodes the few fields we need (alerts and
// the number of vehicles). Unknown fields are skipped, as protobuf requires.
// -----------------------------------------------------------------------------

/** Read a varint at `pos`: returns [value, nextPos]. */
function readVarint(buf, pos) {
  let result = 0;
  let shift = 0;
  while (pos < buf.length) {
    const byte = buf[pos];
    pos += 1;
    // Multiplication instead of << keeps values above 2^31 (timestamps) exact.
    result += (byte & 0x7f) * 2 ** shift;
    if ((byte & 0x80) === 0) {
      return [result, pos];
    }
    shift += 7;
    if (shift > 63) {
      break;
    }
  }
  throw new Error('Invalid protobuf: truncated varint');
}

/**
 * Split a message into its fields: `{ field, wire, value }` where `value` is a
 * number (varint) or a Buffer (length-delimited). Fixed-width fields are
 * skipped, we need none.
 */
export function readFields(buf) {
  const fields = [];
  let pos = 0;
  while (pos < buf.length) {
    let tag;
    [tag, pos] = readVarint(buf, pos);
    const field = Math.floor(tag / 8);
    const wire = tag % 8;
    if (wire === 0) {
      let value;
      [value, pos] = readVarint(buf, pos);
      fields.push({ field, wire, value });
    } else if (wire === 2) {
      let length;
      [length, pos] = readVarint(buf, pos);
      if (pos + length > buf.length) {
        throw new Error('Invalid protobuf: truncated field');
      }
      fields.push({ field, wire, value: buf.subarray(pos, pos + length) });
      pos += length;
    } else if (wire === 1) {
      pos += 8;
    } else if (wire === 5) {
      pos += 4;
    } else {
      throw new Error(`Invalid protobuf: unsupported wire type ${wire}`);
    }
  }
  return fields;
}

const first = (fields, field) => fields.find((f) => f.field === field)?.value;
const all = (fields, field) => fields.filter((f) => f.field === field).map((f) => f.value);

/** Pick a text of a TranslatedString, French first (the network speaks it). */
function readTranslated(buf) {
  if (!buf) {
    return '';
  }
  const translations = all(readFields(buf), 1).map((t) => {
    const fields = readFields(t);
    return {
      text: first(fields, 1)?.toString('utf8') ?? '',
      language: first(fields, 2)?.toString('utf8') ?? '',
    };
  });
  const best = translations.find((t) => t.language.startsWith('fr')) ?? translations[0];
  return best?.text ?? '';
}

/** Entities of a FeedMessage: `{ id, fields }` (the fields of the entity). */
function readEntities(buf) {
  return all(readFields(buf), 2).map((entity) => {
    const fields = readFields(entity);
    return { id: first(fields, 1)?.toString('utf8') ?? '', fields };
  });
}

/**
 * Service alerts of an Alert feed.
 * @returns {{ id: string, header: string, description: string, routes: string[], start: number|null, end: number|null }[]}
 */
export function parseAlerts(buf) {
  const alerts = [];
  for (const { id, fields } of readEntities(buf)) {
    const alert = first(fields, 5); // FeedEntity.alert
    if (!alert) {
      continue;
    }
    const alertFields = readFields(alert);
    const routes = all(alertFields, 5) // Alert.informed_entity
      .map((selector) => first(readFields(selector), 2)?.toString('utf8')) // route_id
      .filter(Boolean);
    const periods = all(alertFields, 1).map((p) => readFields(p)); // Alert.active_period
    alerts.push({
      id,
      header: readTranslated(first(alertFields, 10)),
      description: readTranslated(first(alertFields, 11)),
      routes: [...new Set(routes)],
      start: periods.length > 0 ? (first(periods[0], 1) ?? null) : null,
      end: periods.length > 0 ? (first(periods[0], 2) ?? null) : null,
    });
  }
  return alerts;
}

/** Number of vehicles of a VehiclePosition feed. */
export function countVehicles(buf) {
  return readEntities(buf).filter(({ fields }) => first(fields, 4) !== undefined).length;
}
