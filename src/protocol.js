// -----------------------------------------------------------------------------
// Domintell LightProtocol: pure helpers (no network, no Gladys).
//
// The gateway (DGQG02/04, DNET01/02) speaks a line-based text protocol over a
// secured WebSocket on port 17481. What is implemented here is the documented
// session handling (salted SHA-512 login, HELLO keep-alive, PING refresh) and
// the output commands/feedback of the relay-like modules:
//   command  <MOD><serial>-<channel>%I   on
//            <MOD><serial>-<channel>%O   off
//            <MOD><serial>%S             status query
//   feedback <MOD><serial>O<hex>         bitmap of the outputs, bit 0 = channel 1
// <MOD> is the 3-character module code (BIR, BR4, DIM...), <serial> 6 hex digits.
// -----------------------------------------------------------------------------

import { createHash } from 'node:crypto';

const sha512 = (text) => createHash('sha512').update(text).digest('hex');

/** Hashed password of LOGINPSW: sha512(sha512(password + salt) + nonce). */
export function hashPassword(password, salt, nonce) {
  return sha512(sha512(`${password}${salt}`) + nonce);
}

export const commands = {
  requestSalt: (username) => `REQUESTSALT@${username}`,
  login: (username, hashed) => `LOGINPSW@${username}:${hashed}`,
  legacyLogin: () => 'LOGINPSW@:',
  hello: () => 'HELLO',
  ping: () => 'PING',
  appInfo: () => 'APPINFO',
  status: (module, serial) => `${module}${serial}%S`,
  setOutput: (module, serial, channel, on) => `${module}${serial}-${channel}%${on ? 'I' : 'O'}`,
};

/**
 * Parse one line received from the gateway.
 * Returns `{ kind, ... }`; `kind: 'unknown'` for anything not handled.
 */
export function parseFrame(rawLine) {
  const line = String(rawLine).trim();
  const salt = line.match(/^INFO:REQUESTSALT:.*NONCE=([^:]+):SALT=([^:]+):INFO$/i);
  if (salt) {
    return { kind: 'salt', nonce: salt[1], salt: salt[2] };
  }
  if (/^INFO:Session opened:INFO$/i.test(line)) {
    return { kind: 'session-opened' };
  }
  if (/^INFO:(Session timeout|Session closed by server|Closing session):INFO$/i.test(line)) {
    return { kind: 'session-closed' };
  }
  const error = line.match(/^ERROR:(.*):ERROR$/i);
  if (error) {
    return { kind: 'error', message: error[1] };
  }
  const outputs = line.match(/^([A-Z0-9]{3})([0-9A-F]{6})O([0-9A-F]+)$/i);
  if (outputs) {
    return {
      kind: 'outputs',
      module: outputs[1].toUpperCase(),
      serial: outputs[2].toUpperCase(),
      bitmap: parseInt(outputs[3], 16),
    };
  }
  return { kind: 'unknown', line };
}

/** State (0/1) of a 1-based channel in an outputs bitmap. */
export function channelState(bitmap, channel) {
  return (bitmap >> (channel - 1)) & 1;
}

/**
 * Parse the `outputs` config: entries separated by `;`, each
 * `MODULE:SERIAL:CHANNEL[:light|switch]:Name`, e.g. `BIR:0A1B2C:1:light:Kitchen`.
 * Returns `{ outputs, errors }`: a bad entry is reported, never fatal.
 */
export function parseOutputs(text) {
  const outputs = [];
  const errors = [];
  const seen = new Set();
  for (const entry of String(text ?? '').split(';')) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    const parts = trimmed.split(':').map((part) => part.trim());
    const [module, serial, channelText, ...rest] = parts;
    const kind = ['light', 'switch'].includes(rest[0]?.toLowerCase()) ? rest.shift() : 'switch';
    const name = rest.join(':').trim();
    const channel = Number(channelText);
    if (
      !/^[A-Z0-9]{3}$/i.test(module ?? '') ||
      !/^[0-9A-F]{6}$/i.test(serial ?? '') ||
      !Number.isInteger(channel) ||
      channel < 1 ||
      channel > 32 ||
      !name
    ) {
      errors.push(trimmed);
      continue;
    }
    const output = {
      module: module.toUpperCase(),
      serial: serial.toUpperCase(),
      channel,
      kind: kind.toLowerCase(),
      name,
    };
    output.platformId = `${output.module}-${output.serial}-${channel}`.toLowerCase();
    if (!seen.has(output.platformId)) {
      seen.add(output.platformId);
      outputs.push(output);
    }
  }
  return { outputs, errors };
}
