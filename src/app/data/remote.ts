import {ChannelId} from './channels';

/** Everything the phone may ask of the television. The server passes on nothing else. */
export const COMMANDS = [
  'home', 'work', 'about', 'lab', 'contact',
  'power', 'sound', 'light', 'knock',
  'prev', 'next', 'rewind', 'forward', 'play', 'tape',
] as const;
export type Command = (typeof COMMANDS)[number];

export const CODE_PATTERN = /^[A-HJKMNP-Z2-9]{8}$/;

/** What the phone shows about the television. */
export interface RemoteState {
  channel: ChannelId;
  tape: string | null;
  on: boolean;
  muted: boolean;
  lit: boolean;
}
