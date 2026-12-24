// Real entries only, kept in step with the CV: the same roles, dates and
// bullets appear there, so an edit here is an edit there too.
//
// `end: null` means ongoing. Experience.jsx draws an ongoing bar up to today
// and prints the range as "Jul 2026 — Present".
//
// `logo` is the organisation's own mark in its version for dark grounds, and
// `logoClass` sets its height so the marks carry equal weight. `color` is the
// organisation's colour; `colorText` is the same hue light enough to read as
// small text on ink. `client` is who the linked project was built for.
//
// The first two entries in `points` are on the card; the rest sit behind
// "Details", so lead with the things that were built.
//
// `image` is a photo of the workplace, 16:10, and `imageAlt` describes it.
//
// `projectId` links a role to the project it produced, which Experience renders
// as a row that opens that project in the Projects section.
import shuraImg from '../assets/places/shura.webp';
import cicImg from '../assets/places/cic.webp';
import shuraLogo from '../assets/logos/shura.png';
import awsLogo from '../assets/logos/aws.svg';
import moiLogo from '../assets/logos/moi.png';

export const EXPERIENCE = [
  {
    id: 'shura',
    role: 'Network & Information Security Intern',
    org: 'Bahrain Shura Council',
    context: 'Networks & Information Security department',
    logo: shuraLogo,
    logoClass: 'h-[72px]',
    logoRatio: 216 / 305,
    color: '#E1251B',
    colorText: '#FF6A5E',
    start: '2026-07-01',
    end: null,
    points: [
      'Built Bayyan, the department’s bilingual register of phone lines, licences and contracts.',
      'Moved a production MariaDB database from Amazon RDS to the Council’s own servers with no data loss.',
      'Diagnosed a kernel incompatibility that blocked AWS disaster-recovery replication between regions, and resolved it with AWS Support.',
      'Manage accounts, encryption and patching across Active Directory, Entra ID and Intune, and support staff with network and device issues.',
      'Built a website presenting the organisation’s HR achievements for a GCC awards competition.',
      'Write the department’s technical documentation and procedures.',
    ],
    tags: ['NestJS', 'PostgreSQL', 'Amazon RDS', 'AWS DRS', 'Active Directory', 'Intune', 'BitLocker'],
    image: shuraImg,
    imageAlt: 'The entrance of the Bahrain Shura Council building',
    projectId: 'bayyan',
  },
  {
    id: 'cic',
    role: 'Cloud & IoT Intern',
    org: 'AWS Cloud Innovation Center (CIC)',
    context: 'AWS CIC Bahrain · University of Bahrain',
    logo: awsLogo,
    logoClass: 'h-[38px]',
    logoRatio: 304 / 182,
    color: '#FF9900',
    colorText: '#FF9900',
    start: '2026-02-01',
    end: '2026-06-30',
    points: [
      'Built the K9 unit’s monitoring platform, from the sensor pipeline to the dashboard.',
      'Demonstrated it live to AWS mentors and the Ministry of Interior.',
      'Designed the AWS backend with IoT Core, API Gateway, Lambda, DynamoDB and Cognito.',
      'Integrated Amazon Bedrock to turn sensor anomalies into care recommendations.',
    ],
    tags: ['AWS IoT Core', 'API Gateway', 'Lambda', 'DynamoDB', 'Cognito', 'Amazon Bedrock'],
    image: cicImg,
    imageAlt: 'The lounge at the AWS Cloud Innovation Center in Bahrain',
    projectId: 'k9-pavlov',
    client: { name: 'Ministry of Interior', logo: moiLogo, logoRatio: 176 / 200 },
  },
];
