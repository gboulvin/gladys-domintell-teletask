// -----------------------------------------------------------------------------
// The gateway link: owns the session, turns feedback frames into Gladys states
// and scene events, and executes the commands.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { DomintellClient } from './client.js';
import { findOutput, FEATURE_ON_OFF, DEVICE_TYPE } from './devices/index.js';
import { channelState, commands, parseOutputs } from './protocol.js';

const logger = createLogger({ name: 'gateway' });

// Scene trigger keys, as declared in the manifest `scene_triggers` field.
export const OUTPUT_CHANGED_TRIGGER = 'output_changed';
export const GATEWAY_CONNECTION_TRIGGER = 'gateway_connection';

export function createGateway(gladys, { createSocket, onStatusChange = () => {} } = {}) {
  let client = null;
  let config = null;
  let connected = false;
  // Last known state per device external_id: a scene event only fires on a
  // real change, never for the first sight of an output nor a repeated frame.
  const states = new Map();

  const sendSafe = (command) => {
    try {
      client.send(command);
    } catch (err) {
      logger.warn(`Command not sent: ${err.message}`);
    }
  };

  function requestStatuses() {
    const modules = new Set(
      parseOutputs(config.outputs).outputs.map((o) => `${o.module}${o.serial}`),
    );
    for (const key of modules) {
      sendSafe(commands.status(key.slice(0, 3), key.slice(3)));
    }
    sendSafe(commands.ping());
  }

  async function onOutputsFrame(frame) {
    for (const output of parseOutputs(config.outputs).outputs) {
      if (output.module !== frame.module || output.serial !== frame.serial) continue;
      const ids = gladys.externalIds(DEVICE_TYPE, output.platformId);
      const state = channelState(frame.bitmap, output.channel);
      const previous = states.get(ids.device);
      states.set(ids.device, state);
      try {
        await gladys.publishState(ids.feature(FEATURE_ON_OFF), state);
        if (previous !== undefined && previous !== state) {
          await gladys.publishSceneEvent(OUTPUT_CHANGED_TRIGGER, {
            device: ids.device,
            state: state ? 'on' : 'off',
            name: output.name,
          });
        }
      } catch (err) {
        logger.error(`Publishing ${ids.device} failed`, err);
      }
    }
  }

  async function setConnected(value) {
    if (connected === value) return;
    connected = value;
    onStatusChange(value);
    try {
      await gladys.setConnectionStatus(
        value,
        value
          ? undefined
          : {
              en: 'Gateway unreachable, retrying.',
              fr: 'Passerelle injoignable, nouvelle tentative.',
              de: 'Gateway nicht erreichbar, neuer Versuch.',
              es: 'Pasarela inaccesible, reintentando.',
            },
      );
      await gladys.publishSceneEvent(GATEWAY_CONNECTION_TRIGGER, {
        state: value ? 'connected' : 'disconnected',
      });
    } catch (err) {
      logger.error('Publishing the connection status failed', err);
    }
  }

  function stop() {
    client?.stop();
    client?.removeAllListeners();
    client = null;
    connected = false;
  }

  /** (Re)connect with a configuration. A config without host stays idle. */
  function configure(newConfig) {
    stop();
    config = newConfig;
    states.clear();
    if (!config.host) {
      setConnected(false);
      return;
    }
    client = new DomintellClient({ ...config, createSocket });
    client.on('error', (err) => logger.warn(`Gateway: ${err.message}`));
    client.on('closed', () => setConnected(false));
    client.on('ready', () => {
      setConnected(true);
      requestStatuses();
    });
    client.on('frame', (frame) => {
      if (frame.kind === 'outputs') onOutputsFrame(frame);
    });
    client.start();
  }

  return {
    configure,
    stop,
    isConnected: () => connected,
    stateOf: (externalId) => states.get(externalId) ?? 0,
    refresh: () => {
      if (!connected) throw new Error('Not connected to the gateway');
      requestStatuses();
    },
    /** Switch an output (device external_id) on or off. */
    setOutput(externalId, on) {
      const output = findOutput(gladys, config, externalId);
      if (!output) throw new Error(`Unknown output ${externalId}`);
      if (!connected) throw new Error('Not connected to the gateway');
      client.send(commands.setOutput(output.module, output.serial, output.channel, on));
      sendSafe(commands.status(output.module, output.serial));
      return output;
    },
    /** Wait for the first session, for the "test" action. */
    async test(newConfig, timeoutMs = 10_000) {
      const probe = new DomintellClient({ ...newConfig, createSocket });
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => finish(new Error('timeout')), timeoutMs);
        const finish = (err) => {
          clearTimeout(timer);
          probe.stop();
          if (err) reject(err);
          else resolve();
        };
        probe.on('ready', () => finish());
        probe.on('error', (err) => finish(err));
        probe.start();
      });
    },
  };
}
