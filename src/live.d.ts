import type {RowTransaction} from './core.js';

export type LiveStatus = 'connecting' | 'open' | 'reconnecting' | 'closed';
/** The parts of a WebSocket that are used, so another client can take its place. */
export interface LiveSocket {
  addEventListener(type: 'open' | 'message' | 'close', listener: (event: any) => void): void;
  send(data: string): void;
  close(): void;
}
export interface LiveTarget<T> {
  applyTransaction(transaction: RowTransaction<T>): unknown;
  /** Called after a lost connection is back, because messages were missed. */
  refresh?(): void;
}
export interface LiveUpdateOptions<T> {
  /** Address of the socket. Leave it out when `createSocket` is given. */
  url?: string | URL;
  protocols?: string | string[];
  createSocket?: () => LiveSocket;
  /** A datasource, or your own object for rows you keep yourself. */
  target: LiveTarget<T>;
  getRowId: (row: T) => string | number;
  /** Turns a message into changes. Return null to ignore it. Parses JSON by default. */
  parse?: (data: any) => RowTransaction<T> | RowTransaction<T>[] | null | undefined;
  /** Runs for every new connection. Send your subscription message here. */
  onOpen?: (socket: LiveSocket) => void;
  onStatus?: (status: LiveStatus) => void;
  onError?: (error: unknown) => void;
  /** Time in which messages are joined into one change. 100 ms by default; 0 applies each at once. */
  batchMs?: number;
  /** Changes that may wait before they are applied early. */
  maxBuffered?: number;
  /** First and longest pause before connecting again, in milliseconds. */
  minDelay?: number;
  maxDelay?: number;
}
export interface LiveConnection<T> {
  getStatus(): LiveStatus;
  /** Sends text, or any other value as JSON. Returns false while there is no open connection. */
  send(message: unknown): boolean;
  /** Adds changes from another place, such as polling, to the same batches. */
  push(transaction: RowTransaction<T> | RowTransaction<T>[]): void;
  flush(): void;
  close(): void;
}
/** Keeps rows up to date from a WebSocket, with batching and automatic reconnection. */
export function connectLiveUpdates<T>(options: LiveUpdateOptions<T>): LiveConnection<T>;
