// Pulled from github.com/Alasmawi and the two internships, hand-curated — real
// work, not placeholders. The CV's "Selected projects" is the featured set here,
// in the same words, so the two can't tell different stories.
//
// Add a project by appending one object; the ProjectBrowser reads this list
// directly. `featured` projects get the large cards at the top of the section
// with `summary` and `proof`; the rest sit in the compact grid, and every
// project opens the same dialog with `description`.
import k9SensorNode from '../assets/k9/sensor-node.webp';
import k9Collar from '../assets/k9/collar.webp';
import k9FoodScale from '../assets/k9/food-scale.webp';
import k9Pi5Gateway from '../assets/k9/pi5-gateway.webp';
import k9ReolinkCam from '../assets/k9/reolink-cam.webp';
import bayyanDashboard from '../assets/bayyan/dashboard.webp';
import bayyanDashboardThumb from '../assets/bayyan/dashboard-thumb.webp';
import bayyanTelecom from '../assets/bayyan/telecom-list.webp';
import bayyanTelecomThumb from '../assets/bayyan/telecom-list-thumb.webp';
import bayyanRecord from '../assets/bayyan/record-detail.webp';
import bayyanRecordThumb from '../assets/bayyan/record-detail-thumb.webp';
import bayyanBills from '../assets/bayyan/bills-draft.webp';
import bayyanBillsThumb from '../assets/bayyan/bills-draft-thumb.webp';
import bayyanWhereFrom from '../assets/bayyan/where-from.webp';
import bayyanWhereFromThumb from '../assets/bayyan/where-from-thumb.webp';
import bayyanContracts from '../assets/bayyan/contracts.webp';
import bayyanContractsThumb from '../assets/bayyan/contracts-thumb.webp';
import bayyanDashboardAr from '../assets/bayyan/dashboard-ar-dark.webp';
import bayyanDashboardArThumb from '../assets/bayyan/dashboard-ar-dark-thumb.webp';
import bayyanBillsAr from '../assets/bayyan/bills-ar-dark.webp';
import bayyanBillsArThumb from '../assets/bayyan/bills-ar-dark-thumb.webp';

// Each project's cover, rendered by scripts/make-covers.mjs from
// covers/covers.json. A project with a file here gets it as `cover`; nothing
// else needs to name it.
const covers = import.meta.glob('../assets/covers/*.webp', { eager: true, import: 'default' });
const coverOf = (id) => covers[`../assets/covers/${id}.webp`];

// The five ways to ship drawings, one per rung, from the profile README
// generator (~/code/Alasmawi/profile).
const rungs = import.meta.glob('../assets/five-ways/*.svg', { eager: true, import: 'default' });
const rung = (n, caption, alt) => {
  const src = rungs[`../assets/five-ways/rung-0${n}.svg`];
  return { type: 'screen', src, thumb: src, caption, alt };
};

// Files in public/ are referenced by plain runtime strings, which Vite does not
// rewrite the way it rewrites imports and index.html — so `base` is applied by
// hand here. BASE_URL carries its own trailing slash.
const asset = (path) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;

export const LANGUAGE_COLORS = {
  Go: '#2FC2E8',
  Rust: '#DE7B4A',
  JavaScript: '#E8C547',
  TypeScript: '#5B9BE6',
  Python: '#7BA05B',
  Shell: '#89A85B',
};

const ENTRIES = [
  {
    id: 'k9-pavlov',
    pillars: ['cloud', 'ai', 'fullstack'],
    name: 'K9 Pavlov System',
    tagline: 'senior capstone · AWS CIC',
    context: 'Ministry of Interior Police K9 Unit',
    language: null,
    featured: true,
    private: true,
    summary:
      'A monitoring platform that gives the police K9 unit one view of each dog’s health, kennel conditions and handler, replacing paper records.',
    proof: [
      'Collar, kennel and food sensors in one view',
      'Care guidance from Amazon Bedrock',
      'Demonstrated live to the Ministry of Interior',
    ],
    description:
      'Built for the Ministry of Interior’s police K9 unit. A custom ESP32 collar, kennel sensors and a smart food scale report through a Raspberry Pi 5 gateway to AWS IoT Core. Lambda applies the detection rules and stores readings in DynamoDB, Amazon Bedrock turns flagged readings into care guidance, and Cognito limits each role to its own view. It started as my graduation project, was developed further at the AWS Cloud Innovation Center, and was demonstrated live to AWS mentors and the Ministry.',
    tags: ['AWS IoT Core', 'Lambda', 'DynamoDB', 'Amazon Bedrock', 'Cognito', 'API Gateway', 'ESP32', 'React'],
    // Drawn (ui/K9Architecture.jsx), not a picture. Sits behind its own tab
    // next to the hardware gallery rather than stacked above it.
    architecture: 'k9',
    githubUrl: null,
    liveUrl: 'https://pavlov-k9.com/',
    items: [
      {
        type: 'image',
        src: k9SensorNode,
        tag: 'node-a',
        alt: 'Node-A kennel environmental sensor unit, ESP32-S3-based, rendered device',
      },
      {
        type: 'image',
        src: k9Collar,
        tag: 'smart-collar',
        alt: 'Smart K9 collar with a live heart-rate and temperature display',
      },
      {
        type: 'image',
        src: k9FoodScale,
        tag: 'food-scale',
        alt: '3D-printed smart food scale enclosure with an OLED display',
      },
      {
        type: 'image',
        src: k9Pi5Gateway,
        tag: 'pi5-gateway',
        alt: 'Raspberry Pi 5 kennel gateway running AWS IoT Greengrass',
      },
      {
        type: 'image',
        src: k9ReolinkCam,
        tag: 'reolink-cam',
        alt: 'Reolink IP camera, the primary detection source',
      },
    ],
  },
  {
    id: 'bayyan',
    pillars: ['fullstack'],
    name: 'Bayyan',
    tagline: 'obligations registry · Shura Council',
    context: 'Bahrain Shura Council',
    language: 'TypeScript',
    featured: true,
    private: true,
    summary:
      'A bilingual register of the IT department’s phone lines, licences and contracts, with alerts before each renewal falls due.',
    proof: [
      'Reads monthly bills from PDF and links each amount to its line',
      'Used in a pilot by four teams',
      'English and Arabic',
    ],
    // Shown in the dialog. The screens come from a demo copy, and every amount
    // is blurred so nobody reads them as the Council's real spend.
    notice: 'The screens show mock data from a demo copy, not the Council’s records. Amounts are blurred.',
    description:
      'Built for the Shura Council’s Networks & Information Security department. Each record’s billing cycle sets its renewal date, and the responsible staff are emailed as it approaches. Monthly provider bills are read from PDF, unrecognised charges are flagged before approval, and every amount links to its source line on the bill. English and Arabic with a right-to-left layout, piloted by four teams. Built with NestJS, React and PostgreSQL, deployed on the Council’s own servers.',
    tags: ['NestJS', 'Prisma', 'React', 'PostgreSQL', 'MinIO', 'nginx'],
    architecture: 'bayyan',
    githubUrl: null,
    liveUrl: null,
    poster: bayyanDashboard,
    // Captured from a copy running on demo data. Screens that would publish
    // contact details or the mail relay's setup are left out on purpose.
    items: [
      {
        type: 'screen',
        src: bayyanDashboard,
        thumb: bayyanDashboardThumb,
        caption: 'The dashboard: committed, paid and outstanding spend, and what renews next.',
        alt: 'Bayyan dashboard with spend totals, record counts by type, upcoming renewals and items needing attention',
      },
      {
        type: 'screen',
        src: bayyanTelecom,
        thumb: bayyanTelecomThumb,
        caption: 'Telecom lines, each with its cost, renewal status and billing group.',
        alt: 'Bayyan telecom list filtered by renewal status, with cost, due date and group per line',
      },
      {
        type: 'screen',
        src: bayyanRecord,
        thumb: bayyanRecordThumb,
        caption: 'A record, edited in place: bilingual name, group, provider and the payment that is due.',
        alt: 'A Bayyan telecom record open in a dialog with its renewal, pending payment, group and editable fields',
      },
      {
        type: 'screen',
        src: bayyanBills,
        thumb: bayyanBillsThumb,
        caption: 'A month of provider bills read into an approval sheet. A charge for an unknown number is flagged before anything is applied.',
        alt: 'Bayyan monthly bill draft with totals, a needs-attention warning and the approval sheet',
      },
      {
        type: 'screen',
        src: bayyanWhereFrom,
        thumb: bayyanWhereFromThumb,
        caption: 'Every amount opens the bill it was read from, with the line highlighted.',
        alt: 'Dialog showing how an amount was worked out, over the source bill with the matching line highlighted',
      },
      {
        type: 'screen',
        src: bayyanContracts,
        thumb: bayyanContractsThumb,
        caption: 'Contracts by soonest renewal. An overdue one gets a “Mark handled” action.',
        alt: 'Bayyan contracts list with renewal statuses from overdue to healthy',
      },
      {
        type: 'screen',
        src: bayyanDashboardAr,
        thumb: bayyanDashboardArThumb,
        caption: 'The same dashboard in Arabic, right to left, in dark mode.',
        alt: 'Bayyan dashboard in Arabic with a right-to-left layout and dark theme',
      },
      {
        type: 'screen',
        src: bayyanBillsAr,
        thumb: bayyanBillsArThumb,
        caption: 'The bill import in Arabic.',
        alt: 'Bayyan monthly bill draft in Arabic with a right-to-left layout and dark theme',
      },
    ],
  },
  {
    id: 'five-ways-to-ship',
    pillars: ['cloud'],
    name: 'Five ways to ship',
    tagline: 'one backend, deployed five ways',
    context: 'Infrastructure and DevOps',
    language: 'Shell',
    featured: true,
    summary:
      'The same backend on VMs, Docker, Kubernetes, AWS and GitLab CI. Three stages run; the AWS stage is written and validated but not deployed.',
    proof: ['Verified on VMs, Docker and k3d', 'Terraform for AWS, validated', 'GitLab brought up by Ansible'],
    description:
      'A movie catalogue API and a separate billing service connected through RabbitMQ, deployed in turn on Vagrant VMs, Docker, a K3s Kubernetes cluster, AWS through Terraform, and GitLab CI provisioned by Ansible. The first two stages are fully verified and the Kubernetes stage is verified on k3d. The Terraform configuration validates but has not been applied, and the CI pipelines have not yet run end to end.',
    tags: ['Kubernetes', 'K3s', 'Docker', 'Terraform', 'AWS', 'RabbitMQ', 'Ansible', 'GitLab CI'],
    githubUrl: 'https://github.com/Alasmawi/orchestrator',
    liveUrl: null,
    mediaLabel: 'Rungs',
    items: [
      rung(1, '01 Build: crud-master. Three Vagrant VMs, apps kept alive by PM2. Verified.', 'Rung one: the backend on three Vagrant VMs'),
      rung(2, '02 Containerize: play-with-containers. Six images, one network, only port 3000 published. Verified.', 'Rung two: the backend as six containers'),
      rung(3, '03 Orchestrate: orchestrator. Two-node K3s, StatefulSets, autoscaling. Verified on k3d.', 'Rung three: the backend on a two-node K3s cluster'),
      rung(4, '04 Go to cloud: cloud-design. Terraform for Fargate, RDS and Amazon MQ. Validated, not applied.', 'Rung four: the backend on AWS, drawn dashed because it has not been applied'),
      rung(5, '05 Automate: code-keeper. GitLab CE brought up by Ansible; pipelines not yet run end to end.', 'Rung five: GitLab and pipelines for the backend'),
    ],
  },
  {
    id: 'guidely',
    pillars: ['ai', 'fullstack'],
    name: 'Guidely',
    tagline: 'document Q&A with cited sources',
    context: 'Document question answering',
    language: 'Python',
    featured: true,
    summary:
      'Answers questions from a team’s internal documents and cites the passages each answer is drawn from.',
    proof: [
      'Finds the right passage for 94% of test questions',
      'Says so when the answer isn’t there',
      'Can run entirely on your own servers',
    ],
    description:
      'Documents are split by heading, embedded and searched with FAISS. Each answer cites its sources, and when the documents do not contain an answer the system says so instead of guessing. Citations are checked against the answer before they are shown. It runs fully on-premises through Ollama, or against the OpenAI API. It finds the correct passage for 94% of test questions and is covered by 264 automated tests. Built with Python, FastAPI and FAISS.',
    tags: ['Python', 'FastAPI', 'FAISS', 'sentence-transformers', 'Ollama', 'SQLite', 'React'],
    githubUrl: 'https://github.com/Alasmawi/guidely',
    liveUrl: null,
    video: asset('/video/guidely.mp4'),
    poster: asset('/video/posters/guidely.webp'),
  },
  {
    id: 'detecto',
    pillars: ['ai', 'fullstack'],
    name: 'Detecto',
    tagline: 'person detection and counting',
    context: 'Computer vision',
    language: 'Python',
    featured: true,
    summary:
      'Counts people in images, video or a live camera feed, and keeps a record of every run.',
    proof: ['Detects 91.55% of people on the test set', 'About 108 ms per image on a CPU', 'Exports to CSV and Excel'],
    description:
      'A YOLOv8 model served through FastAPI returns a count, bounding boxes and a confidence score for each person. It supports zone alerts, and every run can be reviewed or exported to CSV or Excel. On the test set it detects 91.55% of people at about 108 ms per image on a CPU. Built with Python, FastAPI, YOLOv8 and React.',
    tags: ['Python', 'FastAPI', 'YOLOv8', 'OpenCV', 'React', 'SQLite'],
    githubUrl: 'https://github.com/Alasmawi/detecto',
    liveUrl: null,
    video: asset('/video/detecto.mp4'),
    poster: asset('/video/posters/detecto.webp'),
  },
];

export const PROJECTS = ENTRIES.map((p) => ({ ...p, cover: coverOf(p.id) ?? null }));

export const FEATURED = PROJECTS.filter((p) => p.featured);
export const MORE = PROJECTS.filter((p) => !p.featured);
