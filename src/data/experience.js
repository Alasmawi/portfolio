// Real entries only, kept in step with the CV: the same roles, dates and
// bullets appear there, so an edit here is an edit there too.
//
// `end: null` means ongoing. Experience.jsx draws an ongoing bar up to today
// and prints the range as "Jul 2026 — Present".
//
// `logo` is the organisation's mark, as a path under public/ (for example
// '/logos/shura.svg'). While it is null the card shows the role's colour dot.
//
// The first entry in `points` is the one the folded card shows; the rest sit
// behind "Show more", so lead with the thing that was built.
//
// `projectId` links a role to the project it produced, which Experience renders
// as a row that opens that project in the Projects section.
export const EXPERIENCE = [
  {
    id: 'shura',
    role: 'Network & Information Security Intern',
    org: 'Bahrain Shura Council',
    context: 'Networks & Information Security department',
    logo: null,
    // The site's one accent marks the current role; finished roles are grey.
    // #f0506a is carmine lightened to clear 4.5:1 as text on ink.
    color: '#F0506A',
    colorText: '#F0506A',
    start: '2026-07-01',
    end: null,
    points: [
      'Built Bayyan, a tool for the department to track every phone line, licence and contract it pays for, in English and Arabic.',
      'Moved a live database from Amazon’s cloud to the Council’s own servers without losing any data.',
      'Found why a backup service couldn’t copy a live server between two AWS regions, an incompatible system version, and worked with AWS Support until it was fixed.',
      'Help staff with network, device and account problems, and manage user accounts, disk encryption and security updates across the organisation’s computers.',
      'Built a website presenting the organisation’s HR achievements for a Gulf-wide awards competition.',
      'Write the guides and step-by-step procedures the department follows.',
    ],
    tags: ['NestJS', 'PostgreSQL', 'Amazon RDS', 'AWS DRS', 'Active Directory', 'Intune', 'BitLocker'],
    projectId: 'bayyan',
  },
  {
    id: 'cic',
    role: 'Cloud & IoT Intern',
    org: 'AWS Cloud Innovation Center (CIC)',
    context: 'AWS CIC Bahrain · University of Bahrain',
    logo: null,
    color: '#A3A4AB',
    colorText: '#A3A4AB',
    start: '2026-02-01',
    end: '2026-06-30',
    points: [
      'Built the police K9 unit’s monitoring system from start to finish: the screens people use, the cloud system behind them, and the link from the sensors to the cloud.',
      'Designed the cloud side on AWS: services that receive the sensor data, process it, store it, and control who can see what.',
      'Added AI that spots unusual sensor readings and explains them as simple care advice.',
      'Showed the finished system working live to AWS mentors and the Ministry of Interior.',
    ],
    tags: ['AWS IoT Core', 'API Gateway', 'Lambda', 'DynamoDB', 'Cognito', 'Amazon Bedrock'],
    projectId: 'k9-pavlov',
  },
];
