import { Socket } from 'phoenix';
import { config } from '@/lib/config';

let socket: Socket | null = null;
let currentToken = '';

export function getSocket(token: string): Socket {
  currentToken = token;
  if (!socket) {
    socket = new Socket(config.wsUrl, {
      params: () => ({ token: currentToken }),
    });
    socket.connect();
  }
  return socket;
}

export function setSocketToken(token: string) {
  currentToken = token;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  currentToken = '';
}
