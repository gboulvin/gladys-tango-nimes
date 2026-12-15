// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and handled here by
// key. The `new_alert` scene TRIGGER is fired by src/network.js.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { network } from './devices/network.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the feeds now and return the counts for the following actions.
  // Never fires a scene event by itself being asked to: only a genuinely new
  // alert does (src/network.js), so a scene cannot loop through this action.
  async refresh_network(gladys, { config }) {
    logger.info('Scene action refresh_network');
    const { alerts, vehicles } = await network.refresh(gladys, config);
    return { alerts: alerts ?? 0, vehicles: vehicles ?? 0 };
  },
};
