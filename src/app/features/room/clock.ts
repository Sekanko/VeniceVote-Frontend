import { signal } from '@angular/core';

interface Sample {
  roundTrip: number;
  offset: number;
}

/**
 * Czas serwera po stronie klienta. Liczymy od performance.now(), więc zły albo przestawiony zegar
 * urządzenia nie ma znaczenia. Z ostatnich próbek wygrywa ta o najkrótszej drodze: jest najdokładniejsza.
 */
export class ServerClock {
  private samples: Sample[] = [];
  private stale = false;
  /** Do pierwszej odpowiedzi serwera nie wiemy, która jest godzina, a zegarowi urządzenia nie ufamy. */
  readonly synced = signal(false);

  constructor(private readonly local: () => number = () => performance.now()) {}

  /** Znacznik do wysłania w wiadomości ping. */
  readonly stamp = (): number => this.local();

  /** Po uśpieniu urządzenia performance.now() mogło stać, więc stare próbki kłamią. */
  distrust(): void {
    this.stale = true;
  }

  record(sentAt: number, serverTime: number): void {
    const receivedAt = this.local();
    if (this.stale) this.samples = [];
    this.stale = false;
    this.samples.push({
      roundTrip: receivedAt - sentAt,
      offset: serverTime - (sentAt + receivedAt) / 2,
    });
    this.samples = this.samples.slice(-5);
    this.synced.set(true);
  }

  readonly now = (): number => {
    if (!this.samples.length) throw new Error('Zegar nie jest jeszcze zsynchronizowany');
    const best = this.samples.reduce((a, b) => (b.roundTrip < a.roundTrip ? b : a));
    return this.local() + best.offset;
  };
}
