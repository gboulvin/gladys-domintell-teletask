// -----------------------------------------------------------------------------
// Session with the Domintell gateway: connect, log in, keep alive, reconnect.
// The socket factory is injectable so the tests never touch the network.
// -----------------------------------------------------------------------------

import { EventEmitter } from 'node:events';
import { commands, hashPassword, parseFrame } from './protocol.js';

const HELLO_INTERVAL_MS = 50_000; // the gateway closes idle sessions
const RECONNECT_DELAY_MS = 5_000;

// Node 22+ ships a WebSocket client.
const defaultCreateSocket = (url) => new WebSocket(url);

/**
 * Events: 'ready' (session opened), 'frame' (parsed frame), 'closed' (link
 * lost), 'error' (Error: refused login, socket failure).
 */
export class DomintellClient extends EventEmitter {
  constructor({
    host,
    port,
    username = '',
    password = '',
    createSocket = defaultCreateSocket,
    reconnectDelayMs = RECONNECT_DELAY_MS,
  }) {
    super();
    this.url = `wss://${host}:${port}`;
    this.username = username;
    this.password = password;
    this.createSocket = createSocket;
    this.reconnectDelayMs = reconnectDelayMs;
    this.ready = false;
    this.stopped = true;
    this.socket = null;
    this.helloTimer = null;
    this.reconnectTimer = null;
  }

  start() {
    this.stopped = false;
    this.open();
  }

  stop() {
    this.stopped = true;
    clearInterval(this.helloTimer);
    clearTimeout(this.reconnectTimer);
    this.ready = false;
    const socket = this.socket;
    this.socket = null;
    if (socket) {
      socket.onclose = null;
      socket.close();
    }
  }

  open() {
    let socket;
    try {
      socket = this.createSocket(this.url);
    } catch (err) {
      this.emit('error', err);
      this.scheduleReconnect();
      return;
    }
    this.socket = socket;
    socket.onopen = () => {
      this.write(this.username ? commands.requestSalt(this.username) : commands.legacyLogin());
    };
    socket.onmessage = (event) => {
      for (const line of String(event.data).split(/\r?\n/)) {
        if (line.trim()) this.handle(parseFrame(line));
      }
    };
    socket.onerror = () => {
      this.emit('error', new Error(`Gateway connection error (${this.url})`));
    };
    socket.onclose = () => {
      if (this.socket !== socket) return;
      this.socket = null;
      this.onLinkLost();
    };
  }

  handle(frame) {
    if (frame.kind === 'salt') {
      this.write(
        commands.login(this.username, hashPassword(this.password, frame.salt, frame.nonce)),
      );
    } else if (frame.kind === 'session-opened') {
      this.ready = true;
      clearInterval(this.helloTimer);
      this.helloTimer = setInterval(() => this.write(commands.hello()), HELLO_INTERVAL_MS);
      this.emit('ready');
    } else if (frame.kind === 'session-closed') {
      this.socket?.close();
    } else if (frame.kind === 'error') {
      this.emit('error', new Error(frame.message));
    }
    this.emit('frame', frame);
  }

  onLinkLost() {
    clearInterval(this.helloTimer);
    const wasReady = this.ready;
    this.ready = false;
    if (wasReady) this.emit('closed');
    this.scheduleReconnect();
  }

  scheduleReconnect() {
    if (this.stopped) return;
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => this.open(), this.reconnectDelayMs);
  }

  /** Send one command line. Throws when the session is not open. */
  send(command) {
    if (!this.ready) throw new Error('Not connected to the gateway');
    this.write(command);
  }

  write(command) {
    this.socket?.send(command);
  }
}
