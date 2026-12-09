import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createGateway } from '../src/gateway.js';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';
import { createFakeGatewaySocket, flush } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({
  host: 'gw',
  outputs: 'BIR:0A1B2C:1:light:Kitchen',
});
const outputsOf = (key) =>
  manifest.scene_actions.find((a) => a.key === key).outputs.map((o) => o.key);

async function setup() {
  const gladys = createFakeGladys();
  const fake = createFakeGatewaySocket();
  const gateway = createGateway(gladys, { createSocket: fake.createSocket });
  gateway.configure(config);
  await flush();
  const [device] = buildDiscoveredDevices(gladys, config);
  return { gladys, gateway, socket: fake.sockets[0], device };
}

test('set_output switches on, off and toggles, with declared outputs', async () => {
  const { gladys, gateway, socket, device } = await setup();
  let result = await SCENE_ACTIONS.set_output(gladys, {
    fields: { device: device.external_id, state: 'on' },
    gateway,
  });
  assert.deepEqual(result, { applied: 'on' });
  assert.ok(socket.sent.includes('BIR0A1B2C-1%I'));

  socket.receive('BIR0A1B2CO01');
  await flush();
  result = await SCENE_ACTIONS.set_output(gladys, {
    fields: { device: device.external_id, state: 'toggle' },
    gateway,
  });
  assert.deepEqual(result, { applied: 'off' });
  assert.ok(socket.sent.includes('BIR0A1B2C-1%O'));
  for (const key of Object.keys(result)) assert.ok(outputsOf('set_output').includes(key));
  gateway.stop();
});

test('refresh_status asks the gateway again and fails when disconnected', async () => {
  const { gladys, gateway, socket } = await setup();
  socket.sent.length = 0;
  const result = await SCENE_ACTIONS.refresh_status(gladys, { gateway });
  assert.deepEqual(result, { refreshed: true });
  assert.ok(socket.sent.includes('PING'));
  gateway.stop();
  await assert.rejects(SCENE_ACTIONS.refresh_status(gladys, { gateway }), /Not connected/);
});
