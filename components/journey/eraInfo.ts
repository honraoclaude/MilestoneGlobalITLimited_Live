/** Names and small outlines used by the timeline, the quiz result and the footer. */
export const eraInfo = [
  { id: 'flint', name: 'Flint', icon: 'M12 2.2 16.6 8l1.8 6.2-2.2 5.6-4.6 2-4-2.4L5.7 14l2-6.6Z' },
  { id: 'wheel', name: 'Wheel', icon: 'M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19Zm0 6.9a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2Z' },
  { id: 'mill', name: 'Mill', icon: 'M2 10.2C2 7.6 6.5 5.6 12 5.6s10 2 10 4.6v4.2c0 2.600-4.500 4.600-10 4.600S2 17 2 14.400Zm10-1.500c-1.700 0-3 .6-3 1.400s1.300 1.400 3 1.400 3-.6 3-1.400-1.300-1.400-3-1.400Z' },
  { id: 'print', name: 'Print', icon: 'M3 3h18v18H3Zm4 4v10h2.300v-5.500L12 14.500l2.700-3V17H17V7h-2.200L12 10.400 9.200 7Z' },
  { id: 'chip', name: 'Chip', icon: 'M6 6V3h2v3h3V3h2v3h3V3h2v3h3v2h-3v3h3v2h-3v3h3v2h-3v3h-2v-3h-3v3h-2v-3H8v3H6v-3H3v-2h3v-3H3v-2h3V8H3V6Zm3.500 3.500v5h5v-5Z' },
  { id: 'milestone', name: 'AI', icon: 'M4.500 22V9.500a7.500 7.500 0 0 1 15 0V22Zm3.500-5v2h8v-2Zm0-4v2h8v-2Z' },
] as const
export type EraId = (typeof eraInfo)[number]['id']
