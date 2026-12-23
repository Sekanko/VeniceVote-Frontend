import { signal } from '@angular/core';
import { ApiError } from '../../api/api';
import type { ChatMessage, ClientMessage, Poll, Seat, ServerMessage } from '../../api/models';
import { ServerClock } from './clock';

export type Status = 'connecting' | 'open' | 'lost' | 'ended';

const SYNC_EVERY = 20_000;
const OPENING = 10_000; // tyle czekamy, aż serwer wpuści do pokoju
const SILENCE = 45_000; // serwer odpowiada na każdy ping, więc tyle ciszy oznacza martwe łącze

/** Połączenie z pokojem: trzyma jego stan i samo wraca po zerwaniu. */
export class RoomConnection {
  readonly poll;
  readonly seats = signal<Seat[]>([]);
  readonly messages = signal<ChatMessage[]>([]);
  readonly status = signal<Status>('connecting');
  readonly error = signal('');
  readonly clock = new ServerClock();

  private socket?: WebSocket;
  private stopped = false;
  private attempt = 0;
  private heardAt = 0;
  private sync?: ReturnType<typeof setInterval>;
  private retry?: ReturnType<typeof setTimeout>;

  constructor(
    initial: Poll,
    private readonly load: (id: string) => Promise<Poll>,
  ) {
    this.poll = signal(initial);
    document.addEventListener('visibilitychange', this.wake);
    this.connect();
  }

  send(message: ClientMessage): boolean {
    if (this.socket?.readyState !== WebSocket.OPEN) return false;
    this.socket.send(JSON.stringify(message));
    return true;
  }

  stop(): void {
    this.stopped = true;
    document.removeEventListener('visibilitychange', this.wake);
    clearInterval(this.sync);
    clearTimeout(this.retry);
    this.socket?.close();
  }

  private readonly ping = () => this.send({ type: 'ping', clientTime: this.clock.stamp() });

  private measure(): void {
    this.ping();
    for (let i = 1; i < 5; i++) setTimeout(this.ping, i * 120);
  }

  private readonly wake = () => {
    if (document.visibilityState !== 'visible') return;
    this.clock.distrust();
    this.measure();
  };

  private connect(): void {
    const url = new URL(`/api/polls/${this.poll().id}/room`, location.href);
    url.protocol = url.protocol.replace('http', 'ws');
    const socket = new WebSocket(url);
    this.socket = socket;
    const opening = setTimeout(() => socket.close(), OPENING);
    socket.onopen = () => {
      clearTimeout(opening);
      this.heardAt = performance.now();
      this.clock.distrust();
      this.measure();
      this.sync = setInterval(() => {
        if (performance.now() - this.heardAt > SILENCE) socket.close();
        else this.ping();
      }, SYNC_EVERY);
    };
    socket.onmessage = (event) => {
      this.heardAt = performance.now();
      this.receive(JSON.parse(event.data));
    };
    socket.onclose = (event) => {
      clearTimeout(opening);
      clearInterval(this.sync);
      if (this.stopped) return;
      this.seats.set([]);
      if (event.code === 4403) this.end(event.reason);
      else this.reconnect();
    };
  }

  private receive(message: ServerMessage): void {
    switch (message.type) {
      case 'snapshot':
        this.attempt = 0;
        this.status.set('open');
        this.poll.set(message.poll);
        this.seats.set(message.seats);
        this.messages.set(message.messages);
        break;
      case 'poll':
        this.poll.set(message.poll);
        break;
      case 'presence':
        this.seats.set(message.seats);
        break;
      case 'chat':
        this.messages.update((messages) => [...messages, message.message]);
        break;
      case 'pong':
        this.clock.record(message.clientTime, message.serverTime);
        break;
      case 'error':
        this.error.set(message.message);
        break;
    }
  }

  private reconnect(): void {
    this.status.set('lost');
    const delay = Math.min(10_000, 500 * 2 ** this.attempt++) * (0.75 + Math.random() / 2);
    this.retry = setTimeout(async () => {
      // Przeglądarka nie zdradza, czemu WebSocket się nie otworzył, więc o dostęp pytamy przez REST.
      // Wygasłą sesją (401) zajmuje się interceptor.
      try {
        this.poll.set(await this.load(this.poll().id));
      } catch (error) {
        if (this.stopped) return;
        if (error instanceof ApiError && [401, 403, 404].includes(error.status))
          this.end('Nie masz już dostępu do tej ankiety.');
        else this.reconnect();
        return;
      }
      if (!this.stopped) this.connect();
    }, delay);
  }

  private end(reason: string): void {
    this.status.set('ended');
    this.error.set(reason);
  }
}
