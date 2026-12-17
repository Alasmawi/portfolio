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
      'Built Bayyan, the department’s bilingual register of phone lines, licences and contracts.',
      'Migrated a production database from Amazon RDS to on-premises servers with no data loss.',
      'Diagnosed a kernel incompatibility that blocked AWS disaster-recovery replication between regions, and resolved it with AWS Support.',
      'Manage accounts, encryption and patching across Active Directory, Entra ID and Intune, and support staff with network and device issues.',
      'Built a website presenting the organisation’s HR achievements for a GCC awards competition.',
      'Write the department’s technical documentation and procedures.',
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
      'Built the K9 unit’s monitoring platform: dashboard, serverless backend and sensor ingestion pipeline.',
      'Designed the AWS backend with IoT Core, API Gateway, Lambda, DynamoDB and Cognito.',
      'Integrated Amazon Bedrock to turn sensor anomalies into care recommendations.',
      'Demonstrated the system live to AWS mentors and Ministry of Interior stakeholders.',
    ],
    tags: ['AWS IoT Core', 'API Gateway', 'Lambda', 'DynamoDB', 'Cognito', 'Amazon Bedrock'],
    projectId: 'k9-pavlov',
  },
];
