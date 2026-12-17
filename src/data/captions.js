/**
 * Caption under each gallery frame, keyed by the frame's index (starting at 0). Frames without a line stay blank.
 * A caption may be a string, or `{ text, quote, attribution }` when a quoted line should sit under it.
 * @typedef {{ text: string, quote?: string, attribution?: string }} CaptionBlock
 * @type {Record<number, string | CaptionBlock>}
 */
export const CAPTIONS = {
  0: 'My journey begins in Mexico, where I was born and raised...',
  1: 'Yoga found me in 2014, when I was living in Vancouver and had a great mentor at my local fitness club',
  2: 'I moved to Playa del Carmen in 2020, where I learned the styles of Ashtanga, Vinyasa, Yin Yoga.',
  3: 'practiced at YogaLoft under the guidance of a great team, including Michael Gannon',
  4: 'I took the time to learn about movement and being precise with my postures...',
  5: '...flowing with breathwork technique and meditation',
  6: 'In 2021 I started conducting yoga sessions for youth at Scatico Camp in NYC.',
  7: 'Then taught yoga on cruise ships. People coming from all over the world, different ages, diverse minds...',
  8: 'travelling made me learn from different points of view - literally and figuratively...',
  9: 'embraced treasurable pieces of each place, culture, people and nature...',
  10: 'different ways of living, thinking and being',
  11: "let's dive in spirit, body and mind together...",
  12: 'let me guide you into the postures of Yoga, movement, flow...',
  13: '...breathwork and meditations',
}
