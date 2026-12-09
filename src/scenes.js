// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and keyed by the same
// `key`. The scene TRIGGERS are fired by src/gateway.js.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Switch an output on, off, or to the opposite of its known state.
  async set_output(_gladys, { fields, gateway }) {
    logger.info(`Scene action set_output <- ${fields.device} ${fields.state}`);
    const on = fields.state === 'on' ? true : fields.state === 'off' ? false : null;
    const target = on ?? !gateway.stateOf(fields.device);
    gateway.setOutput(fields.device, target);
    return { applied: target ? 'on' : 'off' };
  },

  // Ask the gateway to report every output again.
  async refresh_status(_gladys, { gateway }) {
    gateway.refresh();
    return { refreshed: true };
  },
};
