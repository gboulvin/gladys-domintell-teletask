import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { channelState, commands, hashPassword, parseFrame, parseOutputs } from '../src/protocol.js';

const sha = (t) => createHash('sha512').update(t).digest('hex');

test('the password is hashed as sha512(sha512(password + salt) + nonce)', () => {
  assert.equal(hashPassword('pw', 's', 'n'), sha(sha('pws') + 'n'));
});

test('commands follow the LightProtocol syntax', () => {
  assert.equal(commands.setOutput('BIR', '0A1B2C', 2, true), 'BIR0A1B2C-2%I');
  assert.equal(commands.setOutput('BIR', '0A1B2C', 2, false), 'BIR0A1B2C-2%O');
  assert.equal(commands.status('BIR', '0A1B2C'), 'BIR0A1B2C%S');
  assert.equal(commands.requestSalt('bob'), 'REQUESTSALT@bob');
  assert.equal(commands.legacyLogin(), 'LOGINPSW@:');
});

test('parseFrame understands the session and the outputs frames', () => {
  assert.deepEqual(parseFrame('INFO:REQUESTSALT:USERNAME=u:NONCE=n1:SALT=s1:INFO\r'), {
    kind: 'salt',
    nonce: 'n1',
    salt: 's1',
  });
  assert.equal(parseFrame('INFO:Session opened:INFO').kind, 'session-opened');
  assert.equal(parseFrame('INFO:Session timeout:INFO').kind, 'session-closed');
  assert.deepEqual(parseFrame('ERROR:Invalid credentials:ERROR'), {
    kind: 'error',
    message: 'Invalid credentials',
  });
  assert.deepEqual(parseFrame('bir0a1b2cO05'), {
    kind: 'outputs',
    module: 'BIR',
    serial: '0A1B2C',
    bitmap: 5,
  });
  assert.equal(parseFrame('whatever').kind, 'unknown');
});

test('channelState reads the bitmap, bit 0 being channel 1', () => {
  assert.equal(channelState(0b101, 1), 1);
  assert.equal(channelState(0b101, 2), 0);
  assert.equal(channelState(0b101, 3), 1);
});

test('parseOutputs reads valid entries and reports the bad ones', () => {
  const { outputs, errors } = parseOutputs(
    'BIR:0a1b2c:1:light:Kitchen; BIR:0A1B2C:2:Pump; BIR:0A1B2C:1:light:Dup; nope; BIR:0A1B2C:40:x',
  );
  assert.equal(outputs.length, 2, 'the duplicate is dropped');
  assert.deepEqual(outputs[0], {
    module: 'BIR',
    serial: '0A1B2C',
    channel: 1,
    kind: 'light',
    name: 'Kitchen',
    platformId: 'bir-0a1b2c-1',
  });
  assert.equal(outputs[1].kind, 'switch', 'switch by default');
  assert.deepEqual(errors, ['nope', 'BIR:0A1B2C:40:x']);
});
