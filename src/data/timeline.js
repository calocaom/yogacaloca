import { MY_COUNTRIES } from './countries'

/**
 * One entry per circle on the timeline, left to right. `title` also names the circle for screen readers.
 * `places` light up on the world map, each at [longitude, latitude], while the moment is selected.
 * @type {{ title?: string, text: string, places?: { name: string, coordinates: [number, number] }[] }[]}
 */
export const TIMELINE = [
  {
    text: 'I have lived in 5 countries and visited 64 countries',
    places: [
      { name: 'Mexico', coordinates: [-102.5, 23.6] },
      { name: 'Scotland', coordinates: [-3.19, 55.95] },
      { name: 'Denmark', coordinates: [12.57, 55.68] },
      { name: 'United States of America', coordinates: [-77.04, 38.9] },
      { name: 'Canada', coordinates: [-75.7, 45.42] },
    ],
  },
  {
    title: '1995',
    text: 'My journey began in Mexico, where I was born and raised.',
    places: [{ name: 'Mexico', coordinates: [-102.5, 23.6] }],
  },
  {
    title: '2001-2013',
    text: 'In my youth I practiced taekwondo, swimming and gymnastics',
    places: [{ name: 'Mexico City', coordinates: [-99.13, 19.43] }],
  },
  {
    title: '2015',
    text: 'I discovered yoga in Vancouver, Canada through sessions at my local fitness centre. I learnt Vinyasa postures and got introduced to meditation',
    places: [{ name: 'Vancouver, Canada', coordinates: [-123.1, 49.3] }],
  },
  {
    title: '2020-2021',
    text: 'I learnt Vinyasa, Ashtanga and Yin Yoga at YogaLoft in Playa del Carmen, Mexico under the guidance of great instructors including Michael Gannon.',
    places: [{ name: 'Playa del Carmen, Mexico', coordinates: [-87.07, 20.63] }],
  },
  {
    title: '2021',
    text: 'Worked as a Yoga and Art mentor for youth ages 6-16 at Camp Scatico, NYC.',
    places: [{ name: 'Camp Scatico, NYC', coordinates: [-73.98, 40.75] }],
  },
  {
    title: '2021 - 2023',
    text: 'Worked on the cruise ship industry and guided muticultural and diverse crowds into Yoga and Art.',
    places: MY_COUNTRIES,
  },
  {
    title: '2022 -2023',
    text: 'Learnt more of yoga routines at Rønshoved Højskole. Made use of free time for practice and self-development, continuously joined by my dear classmates to guide them in yoga practice.',
    places: [{ name: 'Rønshoved Højskole', coordinates: [9.75, 54.9] }],
  },
  {
    title: '2024',
    text: 'Consistent at working out and attending yoga classes at South Shore Raquet Club in MI, USA, I concentrated in Vinyasa and Yin Yoga. During this year I made my postures precise and aligned with my breathwork, dived into books on the conceptions of yoga and applied diverse methods on meditations.',
    places: [{ name: 'South Shore Raquet Club, MI, USA', coordinates: [-86.49, 42.09] }],
  },
  {
    title: '2025 - 2026',
    text: 'Moved to Denmark and practiced yoga at various Valby and Vesterbro centres in Copenhagen. Currently living in Aarhus and attending yoga sessions at Hot Yoga Aarhus and at Fitness United in Risskov. Continuosly working on developing myself in body, mind and spirit.',
    places: [
      { name: 'Copenhagen', coordinates: [12.57, 55.68] },
      { name: 'Aarhus', coordinates: [10.21, 56.16] },
    ],
  },
]
