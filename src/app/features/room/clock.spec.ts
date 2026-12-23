import { ServerClock } from './clock';

describe('ServerClock', () => {
  it('wybiera próbkę o najkrótszej drodze', () => {
    let local = 0;
    const clock = new ServerClock(() => local);
    const server = (at: number) => 1_000_000 + at;

    local = 300; // wolna i niesymetryczna droga: serwer odpowiedział w 250. ms
    clock.record(0, server(250));
    expect(clock.now()).toBe(server(400));

    local = 1010; // szybka droga
    clock.record(1000, server(1005));
    local = 5000;
    expect(clock.now()).toBe(server(5000));
  });
});
