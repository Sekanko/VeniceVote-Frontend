import type { Discord } from '../api/models';
import { canSendTo, defaultTarget, describeWheel, preview } from './discord';

const values = {
  pytanie: 'Co jemy?',
  wynik: '**{link}**',
  udział: '50%',
  frekwencja: '',
  koło: '',
  link: 'https://vv',
};

describe('wiadomość na Discorda', () => {
  it('wstawia dane, a nieznane pola i cudze gwiazdki zostawia', () => {
    expect(preview('**{pytanie}** {wynik} {inne}\n{link}', values)).toEqual([
      { text: 'Co jemy?', bold: true },
      { text: ' **{link}** {inne}\nhttps://vv', bold: false },
    ]);
  });

  it('wymienia opcje od największego udziału', () => {
    const slice = (label: string, weight: number) =>
      ({ optionId: label, label, kind: 'basic', weight }) as const;
    expect(describeWheel([slice('Sushi', 0.125), slice('Pizza', 0.875)])).toBe(
      'Pizza 87,5%, Sushi 12,5%',
    );
  });

  it('zaczyna od domyślnego kanału i rozpoznaje utracony', () => {
    const discord: Discord = {
      enabled: true,
      defaultMessage: '',
      servers: [
        { id: '1', name: 'A', channels: [] },
        { id: '2', name: 'B', channelId: '21', channels: [{ id: '21', name: 'wyniki' }] },
      ],
    };
    const target = defaultTarget(discord);
    expect(target).toMatchObject({ guildId: '2', channelId: '21', auto: true });
    expect(canSendTo(discord, target)).toBe(true);
    expect(canSendTo(discord, { ...target, guildId: '1' })).toBe(false);
  });
});
