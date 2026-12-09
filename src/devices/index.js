// -----------------------------------------------------------------------------
// Devices: one Gladys device per output declared in the `outputs` config.
//
// External ids are built from module code + serial + channel (the hardware
// identity), never from the label: renaming an output keeps its history.
// -----------------------------------------------------------------------------

import { DEVICE_FEATURE_CATEGORIES, DEVICE_FEATURE_TYPES } from '@gladysassistant/integration-sdk';
import { parseOutputs } from '../protocol.js';

export const DEVICE_TYPE = 'output';
export const FEATURE_ON_OFF = 'on-off';

export function buildDevice(gladys, output) {
  const ids = gladys.externalIds(DEVICE_TYPE, output.platformId);
  return {
    name: output.name,
    external_id: ids.device,
    features: [
      {
        name: output.name,
        external_id: ids.feature(FEATURE_ON_OFF),
        category:
          output.kind === 'light'
            ? DEVICE_FEATURE_CATEGORIES.LIGHT
            : DEVICE_FEATURE_CATEGORIES.SWITCH,
        type:
          output.kind === 'light'
            ? DEVICE_FEATURE_TYPES.LIGHT.BINARY
            : DEVICE_FEATURE_TYPES.SWITCH.BINARY,
        // Mandatory on every feature: Gladys stores them NOT NULL.
        min: 0,
        max: 1,
        read_only: false,
        has_feedback: true, // the module reports its outputs back
        keep_history: true,
      },
    ],
  };
}

/** The discovery payload for the outputs of the config. */
export function buildDiscoveredDevices(gladys, config) {
  return parseOutputs(config.outputs).outputs.map((output) => buildDevice(gladys, output));
}

/** Find the declared output of a device external_id. */
export function findOutput(gladys, config, externalId) {
  return parseOutputs(config.outputs).outputs.find(
    (output) => gladys.externalIds(DEVICE_TYPE, output.platformId).device === externalId,
  );
}
