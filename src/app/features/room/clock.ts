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

  constructor(private readonly local: () => number = () => performance.now()) {}

  /** Znacznik do wysłania w wiadomości ping. */
  readonly stamp = (): number => this.local();

  record(sentAt: number, serverTime: number): void {
    const receivedAt = this.local();
    this.samples.push({
      roundTrip: receivedAt - sentAt,
      offset: serverTime - (sentAt + receivedAt) / 2,
    });
    this.samples = this.samples.slice(-5);
  }

  readonly now = (): number => {
    if (!this.samples.length) return Date.now();
    const best = this.samples.reduce((a, b) => (b.roundTrip < a.roundTrip ? b : a));
    return this.local() + best.offset;
  };
}
