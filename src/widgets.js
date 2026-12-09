// -----------------------------------------------------------------------------
// Dashboard widget: gateway connection, live outputs and a refresh shortcut.
// Declared in the manifest `widgets`, registered by index.js.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { buildDiscoveredDevices } from './devices/index.js';

const logger = createLogger({ name: 'widgets' });

export const GATEWAY_STATUS_WIDGET = 'gateway_status';
const ACTIONS = { REFRESH: 'refresh' };
const MAX_LIVE_TILES = 6;

const text = {
  connection: {
    en: 'Gateway',
    fr: 'Passerelle',
    de: 'Gateway',
    es: 'Pasarela',
  },
  connected: { en: 'Connected', fr: 'Connectée', de: 'Verbunden', es: 'Conectada' },
  disconnected: {
    en: 'Disconnected',
    fr: 'Déconnectée',
    de: 'Getrennt',
    es: 'Desconectada',
  },
  outputs: { en: 'Outputs', fr: 'Sorties', de: 'Ausgänge', es: 'Salidas' },
  refresh: {
    en: 'Refresh statuses',
    fr: 'Rafraîchir les états',
    de: 'Zustände aktualisieren',
    es: 'Actualizar estados',
  },
  refreshed: {
    en: 'Statuses requested.',
    fr: 'États demandés.',
    de: 'Zustände angefordert.',
    es: 'Estados solicitados.',
  },
};

export const WIDGETS = {
  [GATEWAY_STATUS_WIDGET]: {
    async get(gladys, { config, gateway }) {
      logger.debug(`onWidgetGet <- ${GATEWAY_STATUS_WIDGET}`);
      const devices = buildDiscoveredDevices(gladys, config);
      const connected = gateway.isConnected();
      return {
        ttl_seconds: 300, // index.js nudges the widget on every status change
        components: [
          {
            type: 'status',
            items: [
              {
                label: text.connection,
                icon: 'wifi',
                value: connected ? text.connected : text.disconnected,
                color: connected ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.DANGER,
              },
              {
                label: text.outputs,
                icon: 'zap',
                value: String(devices.length),
                color: WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          // Live tiles follow the published states by themselves.
          ...devices.slice(0, MAX_LIVE_TILES).map((device) => ({
            type: 'value',
            label: device.name,
            icon: 'power',
            device_feature: device.features[0].external_id,
          })),
          {
            type: 'button',
            label: text.refresh,
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(_gladys, { actionKey, gateway }) {
      logger.info(`onWidgetAction <- ${GATEWAY_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        gateway.refresh();
        return text.refreshed;
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
