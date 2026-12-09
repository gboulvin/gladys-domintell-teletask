// A scripted gateway: the tests never touch the network.
export function createFakeGatewaySocket({ salt = 'SALT', nonce = 'NONCE', accept = true } = {}) {
  const sockets = [];
  const createSocket = (url) => {
    const socket = {
      url,
      sent: [],
      closed: false,
      send(command) {
        this.sent.push(command);
        if (command.startsWith('REQUESTSALT@')) {
          this.receive(`INFO:REQUESTSALT:USERNAME=u:NONCE=${nonce}:SALT=${salt}:INFO`);
        } else if (command.startsWith('LOGINPSW@')) {
          this.receive(accept ? 'INFO:Session opened:INFO' : 'ERROR:Invalid credentials:ERROR');
        }
      },
      close() {
        this.closed = true;
        this.onclose?.();
      },
      receive(data) {
        this.onmessage?.({ data });
      },
    };
    sockets.push(socket);
    queueMicrotask(() => socket.onopen?.());
    return socket;
  };
  return { createSocket, sockets };
}

export const flush = () => new Promise((resolve) => setTimeout(resolve, 5));
