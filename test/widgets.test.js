import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createGateway } from '../src/gateway.js';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { GATEWAY_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { createFakeGatewaySocket, flush } from './helpers.js';

const widget = WIDGETS[GATEWAY_STATUS_WIDGET];
const config = normalizeConfig({ host: 'gw', outputs: 'BIR:0A1B2C:1:light:Kitchen' });

async function setup(connect) {
  const gladys = createFakeGladys();
  const gateway = createGateway(gladys, { createSocket: createFakeGatewaySocket().createSocket });
  if (connect) {
    gateway.configure(config);
    await flush();
  }
  return { gladys, gateway };
}

test('the widget content is valid, connected or not', async () => {
  for (const connect of [true, false]) {
    const { gladys, gateway } = await setup(connect);
    const content = await widget.get(gladys, { config, gateway });
    assert.deepEqual(validateWidgetContent(content), []);
    const status = content.components.find((c) => c.type === 'status');
    assert.equal(status.items[0].color, connect ? 'success' : 'danger');
    gateway.stop();
  }
});

test('the live tiles reference published features', async () => {
  const { gladys, gateway } = await setup(false);
  const ids = buildDiscoveredDevices(gladys, config).flatMap((d) =>
    d.features.map((f) => f.external_id),
  );
  const tiles = (await widget.get(gladys, { config, gateway })).components.filter(
    (c) => c.device_feature,
  );
  assert.equal(tiles.length, 1);
  assert.ok(ids.includes(tiles[0].device_feature));
});

test('the refresh button asks the gateway and unknown actions fail', async () => {
  const { gladys, gateway } = await setup(true);
  assert.ok(await widget.action(gladys, { actionKey: 'refresh', params: {}, gateway }));
  await assert.rejects(widget.action(gladys, { actionKey: 'x', params: {}, gateway }), /Unknown/);
  gateway.stop();
});

test('refreshWidgets nudges every widget', () => {
  refreshWidgets(createFakeGladys());
});
