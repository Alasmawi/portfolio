// `color` is each institution's own colour, taken from its logo (UoB gold,
// Reboot teal). It marks the card's edge, track and figures; the rest stays
// bone. `logo` is the school's mark in its version for dark grounds, and
// `logoClass` sets its height so the marks carry equal weight.
//
// `from`/`to` are years and drive the parallel-tracks figure in Education.jsx;
// the text matches the CV's Education section.
//
// `image` is a photo of the campus, 16:10, and `imageAlt` describes it.
import uobImg from '../assets/places/uob.webp';
import rebootImg from '../assets/places/reboot.webp';
import uobLogo from '../assets/logos/uob.png';
import rebootLogo from '../assets/logos/reboot.png';

export const EDUCATION = [
  {
    id: 'uob',
    school: 'University of Bahrain',
    short: 'UoB',
    logo: uobLogo,
    logoClass: 'h-[64px]',
    image: uobImg,
    imageAlt: 'A round hall and gardens on the University of Bahrain campus',
    color: '#CFA564',
    degree: 'B.Sc. Computer Science',
    track: 'Cloud Computing',
    period: '2022 - 2026',
    from: 2022,
    to: 2026,
    // The whole degree. The coursework list under it is a selection, so it
    // carries no count of its own.
    stats: [{ value: '132', label: 'credit hours' }],
    points: [
      'Cloud computing track covering architecture, security, networking and distributed systems, aligned with AWS Academy.',
      'Graduation project: the K9 Pavlov System, continued at the AWS Cloud Innovation Center.',
    ],
    coursework: true,
  },
  {
    id: 'reboot',
    school: 'Reboot Coding Institute',
    short: 'Reboot01',
    logo: rebootLogo,
    logoClass: 'h-[34px]',
    image: rebootImg,
    imageAlt: 'The computer room at the Reboot01 campus, with a nebula projected on its arched ceiling',
    color: '#1FD0CB',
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
      'Project-based, with no lectures or exams. Each project is peer-reviewed and defended in a live audit.',
      'Covers Go, algorithms, networking and full-stack web development, including Brain-Book.',
    ],
    journey: true,
    // Most of the program's projects are public; the card links out to them.
    github: {
      url: 'https://github.com/Alasmawi',
      note: 'Most projects from the program are public on GitHub.',
    },
  },
];
