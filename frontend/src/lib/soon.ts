/**
 * Modules from the project overview that have no backend yet (iteration 3 or later, or stretch).
 * They appear as clearly-labelled previews so the app shows the whole product, but nothing here
 * pretends to work: there are no endpoints behind them (see prototype/API_MAP.md, "without an endpoint yet").
 */
import { Bot, CalendarDays, ChartColumn, Megaphone, MessagesSquare, PiggyBank, Store, type LucideIcon } from 'lucide-react-native';

import type { Tone } from '@/theme/tokens';

export type SoonModule = { key: string; title: string; icon: LucideIcon; tone: Tone; what: string; points: string[]; when: string; ref: string };

export const SOON: SoonModule[] = [
  {
    key: 'ask',
    title: 'Ask the mohalla',
    icon: Megaphone,
    tone: 'saffron',
    what: 'Post what you need when nobody has listed it, and get matched fairly with neighbours who can lend.',
    points: ['Post a request with dates', 'Fair matching so the same lenders are not always asked', 'Saved searches with alerts'],
    when: 'Iteration 3',
    ref: 'Module 4 · B9 to B11 · FR-S-06 to S-09',
  },
  {
    key: 'forum',
    title: 'Forum',
    icon: MessagesSquare,
    tone: 'violet',
    what: 'Ask, recommend and share with your mohalla, with votes and best answers.',
    points: ['Threads by topic', 'Best answer marked by the asker', 'Moderated by your community moderators'],
    when: 'Stretch, FYP-2',
    ref: 'Module 6 · E1 to E6',
  },
  {
    key: 'events',
    title: 'Events',
    icon: CalendarDays,
    tone: 'sky',
    what: 'Clean-ups, workshops and celebrations, with RSVPs and check-in.',
    points: ['Host an event with moderator approval', 'RSVP and reminders', 'Check-in on the day'],
    when: 'Stretch, FYP-2',
    ref: 'Module 2 · C1 to C10',
  },
  {
    key: 'vendors',
    title: 'Local vendors',
    icon: Store,
    tone: 'green',
    what: 'Plumbers, tailors and caterers your neighbours recommend, with verified listings.',
    points: ['Vendor profiles', 'Neighbour recommendations', 'Admin verification'],
    when: 'Stretch, FYP-2',
    ref: 'Module 8 · H1 to H5',
  },
  {
    key: 'kameti',
    title: 'Kameti',
    icon: PiggyBank,
    tone: 'saffron',
    what: 'Track a rotating savings committee with your neighbours. Records only: no money moves through the app.',
    points: ['Members and turns', 'Who has paid this round', 'Reminders'],
    when: 'Stretch, requirements not written yet',
    ref: 'Overview stretch list',
  },
  {
    key: 'assistant',
    title: 'Mohalla assistant',
    icon: Bot,
    tone: 'violet',
    what: 'Answers questions about how lending, deposits and disputes work, from the community rules.',
    points: ['Answers from the community rules only', 'Links to the right screen', 'Never decides anything for a moderator'],
    when: 'Stretch, FYP-2',
    ref: 'Module 6 · F1 to F5',
  },
  {
    key: 'insights',
    title: 'Neighbourhood insights',
    icon: ChartColumn,
    tone: 'sky',
    what: 'What your mohalla lends and borrows most, and your own impact.',
    points: ['Most-shared categories', 'Your loans and the money neighbours saved', 'Admin analytics'],
    when: 'Iteration 3 (J1, J2)',
    ref: 'Module 10 · J1 to J3',
  },
];
