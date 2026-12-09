// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration: SDK wiring only. The gateway
// logic lives in src/gateway.js, the devices in src/devices/.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { buildDiscoveredDevices, findOutput } from './src/devices/index.js';
import { createGateway } from './src/gateway.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
let config = normalizeConfig();
const gateway = createGateway(gladys, { onStatusChange: () => refreshWidgets(gladys) });

async function applyConfig(rawConfig) {
  config = normalizeConfig(rawConfig);
  // Idempotent upsert by external_id.
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  gateway.configure(config);
  refreshWidgets(gladys);
}

gladys.onScanRequest(async () => {
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
});

gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  if (!findOutput(gladys, config, device.external_id)) {
    throw new Error(`Unknown output ${device.external_id}`);
  }
  // The new state is published when the module reports it back (has_feedback).
  gateway.setOutput(device.external_id, value === 1);
});

// Manifest action: the "Test the connection" button.
gladys.onAction('test_connection', async () => {
  if (!config.host) {
    throw new Error('Set the gateway address first.');
  }
  await gateway.test(config);
  return {
    en: 'Connection to the gateway succeeded.',
    fr: 'Connexion à la passerelle réussie.',
    de: 'Verbindung zum Gateway erfolgreich.',
    es: 'Conexión con la pasarela correcta.',
  };
});

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, gateway }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config, gateway }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, config, gateway }),
  );
}

gladys.onConfigUpdated((newConfig) => applyConfig(newConfig));

gladys.on('connected', async () => {
  try {
    await applyConfig(await gladys.getConfig());
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Initialisierung fehlgeschlagen, siehe Logs der Integration.',
        es: 'La inicialización falló, consulte los registros de la integración.',
      })
      .catch(() => {});
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  gateway.stop();
});

logger.info('Starting the Domintell / Teletask integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
