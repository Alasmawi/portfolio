// `color` used to be each institution's own colour (UoB gold, Reboot teal).
// Both are a quiet bone now: two extra hues on one section was noise, and the
// school's name already says whose entry it is.
//
// `from`/`to` are years and drive the parallel-tracks figure in Education.jsx;
// the text matches the CV's Education section.
export const EDUCATION = [
  {
    id: 'uob',
    school: 'University of Bahrain',
    short: 'UoB',
    color: '#C8C2B6',
    degree: 'B.Sc. Computer Science',
    track: 'Cloud Computing',
    period: '2022 - 2026',
    from: 2022,
    to: 2026,
    // The whole degree. The coursework list under it is a selection, so it
    // carries no count of its own.
    stats: [{ value: '132', label: 'credit hours' }],
    points: [
      'Focused on cloud computing, security, networking and large systems, following Amazon’s AWS Academy courses.',
      'My graduation project was the K9 Pavlov System, which I kept building during my AWS internship.',
    ],
    coursework: true,
  },
  {
    id: 'reboot',
    school: 'Reboot Coding Institute',
    short: 'Reboot01',
    color: '#C8C2B6',
    degree: 'Full Stack Development',
    track: 'DevOps specialization',
    period: '2024 - 2026',
    from: 2024,
    to: 2026,
    // The specialisation phase is still running — rebootJourney.js marks it
    // `active`, which is where the live dot comes from.
    current: true,
    stats: [
      { value: '24', label: 'months' },
      { value: '2', label: 'phases' },
    ],
    points: [
      'A hands-on program with no lectures or exams. Every project is reviewed by other students and defended live before it counts.',
      'Covered Go, algorithms, networking and building full websites. My social network, Brain-Book, was built and defended here.',
    ],
    journey: true,
    // Most of the program's projects are public; the card links out to them.
    github: {
      url: 'https://github.com/Alasmawi',
      note: 'Most projects from the program are public on GitHub.',
    },
  },
];
