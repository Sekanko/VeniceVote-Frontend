import type { Spin } from '../../api/models';
import type { Cue } from '../../core/sound';
import { ARCHES, endOf } from './geometry';

/** Najszybsze terkotanie; bez tego limitu rozpędzone koło by brzęczało. */
const MIN_GAP = 50;
const CHORD = [1, 1.25, 1.5, 2];

/** Cały dźwięk losowania: odliczanie, dzwon na start, terkot kolejnych arkad i dzwony na wynik. */
export function scoreOf(spin: Spin): Cue[] {
  const cues: Cue[] = [];
  // Pierwsza sekunda zaczyna się, zanim wiadomość o starcie dotrze z serwera, stąd tolerancja.
  for (let second = 10; second > 0; second--)
    cues.push({ at: spin.startAt - second * 1000, sound: 'knock', volume: 0.5, grace: 400 });
  cues.push({ at: spin.startAt, sound: 'bell', volume: 0.35 });

  let last = 0;
  const arch = (2 * Math.PI) / ARCHES;
  for (let angle = arch; angle < spin.targetAngle; angle += arch) {
    // Odwrotność angleAt: kiedy koło dojdzie do tego kąta.
    const after = spin.durationMs * (1 - (1 - angle / spin.targetAngle) ** (1 / 4));
    if (after - last < MIN_GAP) continue;
    last = after;
    cues.push({ at: spin.startAt + after, sound: 'click', volume: 0.3 });
  }

  CHORD.forEach((pitch, i) =>
    cues.push({ at: endOf(spin) + i * 120, sound: 'bell', volume: 0.22, pitch }),
  );
  return cues;
}
