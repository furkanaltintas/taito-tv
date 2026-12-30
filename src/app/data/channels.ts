import {StationId} from './copy';

export type ChannelId = StationId;
export type DisplayMode = 'crisp' | 'classic' | 'broadcast';

export interface ChannelMeta {
  id: ChannelId;
  number: string;
  route: string;
  dialAngle: number;
  /** Which of the three screen colours the channel broadcasts in. */
  ground: 'ember' | 'bone' | 'ink';
}

export const CHANNELS: ChannelMeta[] = [
  {
    id: 'home',
    number: '01',
    route: '/',
    dialAngle: -56,
    ground: 'ember',
  },
  {
    id: 'work',
    number: '02',
    route: '/work',
    dialAngle: -28,
    ground: 'ink',
  },
  {
    id: 'about',
    number: '03',
    route: '/about',
    dialAngle: 0,
    ground: 'bone',
  },
  {
    id: 'lab',
    number: '04',
    route: '/lab',
    dialAngle: 28,
    ground: 'ink',
  },
  {
    id: 'contact',
    number: '05',
    route: '/contact',
    dialAngle: 56,
    ground: 'ember',
  },
];

export const DISPLAY_MODES: {id: DisplayMode; dialAngle: number}[] = [
  {id: 'crisp', dialAngle: -45},
  {id: 'classic', dialAngle: 0},
  {id: 'broadcast', dialAngle: 45},
];
