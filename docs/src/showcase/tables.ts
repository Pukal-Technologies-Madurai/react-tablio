import { lazy, type ComponentType } from 'react';

export type ThemedTable = { id: string; title: string; text: string; features: string; category: string };
export const categories = ['Formal', 'Sports', 'Gaming', 'Entertainment', 'Business', 'Travel & food'];
/** `id` is the file name. The first table of each category gets the full width. */
export const themedTables: ThemedTable[] = [
  { id: 'IncomeStatement', category: 'Formal', title: 'Income statement', text: 'Navy and white, with brackets for negative amounts.', features: 'Column groups, pinned total' },
  { id: 'ContractRegister', category: 'Formal', title: 'Contract register', text: 'Black ink, thin rules and no header fill.', features: 'Minimal theme, dates' },
  { id: 'ExamResults', category: 'Formal', title: 'Exam results', text: 'University maroon with a grade stamp.', features: 'Computed column, sorted' },
  { id: 'LeagueTable', category: 'Sports', title: 'League table', text: 'Pitch green, recent form and promotion places.', features: 'Custom cells, sorting' },
  { id: 'RaceTiming', category: 'Sports', title: 'Race timing', text: 'A timing tower with team stripes and lap colors.', features: 'Custom cells, dark' },
  { id: 'MedalTable', category: 'Sports', title: 'Medal table', text: 'Bright and light, with a bar for each total.', features: 'Computed column, bars' },
  { id: 'LootInventory', category: 'Gaming', title: 'Loot inventory', text: 'Leather brown, rarity colors and power bars.', features: 'Row selection, bars' },
  { id: 'ArcadeScores', category: 'Gaming', title: 'Arcade high scores', text: 'Glowing letters on an old cabinet screen.', features: 'Custom cells, dark' },
  { id: 'MatchScoreboard', category: 'Gaming', title: 'Match scoreboard', text: 'Two squads with totals and ping warnings.', features: 'Row groups, sums' },
  { id: 'BoxOffice', category: 'Entertainment', title: 'Box office', text: 'Velvet red and gold for the weekend chart.', features: 'Tall rows, bars' },
  { id: 'MusicChart', category: 'Entertainment', title: 'Music chart', text: 'Poster yellow, big numerals and play trends.', features: 'Sparklines' },
  { id: 'TvGuide', category: 'Entertainment', title: 'TV guide', text: 'Tonight by channel, tagged by kind.', features: 'Row groups' },
  { id: 'GlassPipeline', category: 'Business', title: 'Glass pipeline', text: 'Frosted glass over a warm backdrop.', features: 'Translucent colors, blur' },
  { id: 'TradingDesk', category: 'Business', title: 'Trading desk', text: 'Dense, dark, and colored by the size of the move.', features: 'Color scale, sparklines' },
  { id: 'DepartureBoard', category: 'Travel & food', title: 'Departure board', text: 'Split-flap letters in airport yellow.', features: 'Custom cells, dark' },
  { id: 'CafeMenu', category: 'Travel & food', title: 'Café menu', text: 'Peach, plum and plenty of room.', features: 'Minimal theme, tall rows' },
];

const modules = import.meta.glob<{ default: ComponentType }>('./*.tsx');
const sources = import.meta.glob<string>('./*.tsx', { query: '?raw', import: 'default' });
export const tableComponents = Object.fromEntries(themedTables.map(({ id }) => [id, lazy(modules[`./${id}.tsx`])]));
export const loadSource = (id: string) => sources[`./${id}.tsx`]();
