// The tapes' music, all from Uppbeat. Uppbeat's free plan requires a credit wherever its music is used: the room's
// panel shows one, in small print, under the title of the tape that's playing. The files are in public/music/.
// Each Uppbeat download also comes with a license code (in Uppbeat's download history); keep it here as the record.
export type Track = { file: string; title: string; artist: string; page: string; license?: string };

export const music = {
  'tokyo-spring': {
    file: '/music/tokyo-spring-wooll-remix.mp3',
    title: 'Tokyo Spring (wooll Remix)',
    artist: 'Yawnathan',
    page: 'https://uppbeat.io/t/yawnathan/tokyo-spring-wooll-remix',
  },
  'chill-fm': {
    file: '/music/chill-fm.mp3',
    title: 'Chill FM',
    artist: 'Dope Cat',
    page: 'https://uppbeat.io/t/dope-cat/chill-fm',
  },
  '24-hrs-in-tokyo': {
    file: '/music/24-hrs-in-tokyo.mp3',
    title: '24 Hrs In Tokyo',
    artist: 'Yawnathan',
    page: 'https://uppbeat.io/t/yawnathan/24-hrs-in-tokyo',
  },
} satisfies Record<string, Track>;

export type TrackName = keyof typeof music;
export const trackNames = Object.keys(music) as [TrackName, ...TrackName[]];
