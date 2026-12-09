import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createGateway } from '../src/gateway.js';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { hashPassword } from '../src/protocol.js';
import { normalizeConfig } from '../src/config.js';
import { createFakeGatewaySocket, flush } from './helpers.js';

const config = normalizeConfig({
  host: '192.168.1.50',
  username: 'bob',
  password: 'pw',
  outputs: 'BIR:0A1B2C:1:light:Kitchen; BIR:0A1B2C:2:Pump',
});

async function setup(socketOptions) {
  const gladys = createFakeGladys();
  const fake = createFakeGatewaySocket(socketOptions);
  const gateway = createGateway(gladys, { createSocket: fake.createSocket });
  gateway.configure(config);
  await flush();
  return { gladys, fake, gateway, socket: fake.sockets[0] };
}

test('Gladys accepts the discovery payload and every feature is complete', async () => {
  const gladys = createFakeGladys();
  const devices = buildDiscoveredDevices(gladys, config);
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 2);
  for (const { features } of devices) {
    for (const f of features) {
      assert.ok(f.name);
      assert.equal(f.min, 0);
      assert.equal(f.max, 1);
      assert.equal(typeof f.read_only, 'boolean');
      assert.equal(typeof f.has_feedback, 'boolean');
    }
  }
});

test('the session logs in with the salted hash, then asks for the statuses', async () => {
  const { gateway, socket } = await setup();
  assert.equal(socket.url, 'wss://192.168.1.50:17481');
  assert.equal(socket.sent[0], 'REQUESTSALT@bob');
  assert.equal(socket.sent[1], `LOGINPSW@bob:${hashPassword('pw', 'SALT', 'NONCE')}`);
  assert.ok(gateway.isConnected());
  assert.ok(socket.sent.includes('BIR0A1B2C%S'));
  assert.ok(socket.sent.includes('PING'));
  gateway.stop();
});

test('a refused login leaves the gateway disconnected', async () => {
  const { gateway } = await setup({ accept: false });
  assert.equal(gateway.isConnected(), false);
  gateway.stop();
});

test('feedback frames publish the states and fire output_changed only on a change', async () => {
  const { gladys, gateway, socket } = await setup();
  const [kitchen, pump] = buildDiscoveredDevices(gladys, config);
  const connectionEvents = gladys.fake.sceneEvents.length;

  socket.receive('BIR0A1B2CO01');
  await flush();
  assert.equal(gladys.fake.lastState(kitchen.features[0].external_id), 1);
  assert.equal(gladys.fake.lastState(pump.features[0].external_id), 0);
  assert.equal(gladys.fake.sceneEvents.length, connectionEvents, 'first sight fires nothing');

  socket.receive('BIR0A1B2CO01');
  await flush();
  assert.equal(gladys.fake.sceneEvents.length, connectionEvents, 'a repeat fires nothing');

  socket.receive('BIR0A1B2CO03');
  await flush();
  const event = gladys.fake.sceneEvents.at(-1);
  assert.equal(event.key, 'output_changed');
  assert.deepEqual(event.data, { device: pump.external_id, state: 'on', name: 'Pump' });
  gateway.stop();
});

test('setOutput sends the command and rejects an unknown output', async () => {
  const { gladys, gateway, socket } = await setup();
  const [kitchen] = buildDiscoveredDevices(gladys, config);
  gateway.setOutput(kitchen.external_id, true);
  assert.ok(socket.sent.includes('BIR0A1B2C-1%I'));
  gateway.setOutput(kitchen.external_id, false);
  assert.ok(socket.sent.includes('BIR0A1B2C-1%O'));
  assert.throws(() => gateway.setOutput('nope', true), /Unknown output/);
  gateway.stop();
});

test('the gateway_connection event fires when the link is lost', async () => {
  const { gladys, gateway, socket } = await setup();
  socket.onclose();
  await flush();
  const events = gladys.fake.sceneEvents.filter((e) => e.key === 'gateway_connection');
  assert.deepEqual(
    events.map((e) => e.data.state),
    ['connected', 'disconnected'],
  );
  assert.throws(() => gateway.refresh(), /Not connected/);
  gateway.stop();
});

test('the test action resolves on a session and rejects a refused login', async () => {
  const gladys = createFakeGladys();
  const ok = createGateway(gladys, { createSocket: createFakeGatewaySocket().createSocket });
  await ok.test(config);
  const ko = createGateway(gladys, {
    createSocket: createFakeGatewaySocket({ accept: false }).createSocket,
  });
  await assert.rejects(ko.test(config), /Invalid credentials/);
});
