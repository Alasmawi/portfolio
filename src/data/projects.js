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
      'Lets the police K9 unit check each dog’s health and kennel in one place, instead of on paper.',
    proof: ['ESP32 collar → IoT Core', 'Bedrock care guidance', 'Live demo to MoI'],
    description:
      'The police K9 unit used to keep track of its dogs on paper. This system puts each dog’s health, its kennel conditions and its handler on one screen. A smart collar, sensors in the kennel and a food scale send their readings to the cloud. When something looks wrong, the system raises an alert and explains in plain words what to do, and each person only sees what their role needs. It began as my university graduation project; I built it out during my internship at the AWS Cloud Innovation Center and showed it working live to AWS and the Ministry. Built on AWS IoT Core, Lambda, DynamoDB, Bedrock and Cognito, with an ESP32 collar and a Raspberry Pi 5 gateway.',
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
      'Tracks everything a government IT department pays for, like phone lines, licences and contracts, and warns before anything expires.',
    proof: ['English + Arabic, RTL', 'Bills read from PDF, traced to source', 'Piloted across 4 teams'],
    // Shown in the dialog. The screens come from a demo copy, and every amount
    // is blurred so nobody reads them as the Council's real spend.
    notice: 'The screens show mock data from a demo copy, not the Council’s records. Amounts are blurred.',
    description:
      'The Shura Council’s IT security department pays for many phone lines, contracts, licences and subscriptions, each with its own renewal date. Bayyan keeps them all in one list and emails the right people before anything runs out. It also reads the monthly phone bills from their PDF files, flags any charge it doesn’t recognise, and links every amount back to the line on the bill it came from. It works in English and Arabic, and four teams in the department tried it out. Built with NestJS, React and PostgreSQL, running on the Council’s own servers.',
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
    context: 'Deployment, step by step',
    language: 'Shell',
    featured: true,
    summary:
      'One small app, deployed five different ways, from a few virtual machines up to the cloud, with an honest note on how far each step got.',
    proof: ['Verified on k3d', 'Terraform validated, not applied', 'GitLab brought up by Ansible'],
    description:
      'The app is small on purpose: a movie catalogue with a separate billing system. I deployed it five times, each with a more advanced setup: on virtual machines, in containers, on a Kubernetes cluster, on AWS, and with automated pipelines. Each step says honestly how far it got. The first two work fully. The Kubernetes version works on a test cluster. The AWS version is written and checked, but hasn’t been launched, because there’s no AWS account behind it. The last step sets up GitLab, but its pipelines haven’t run from start to finish yet. Built with Docker, Kubernetes (K3s), Terraform, RabbitMQ, Ansible and GitLab.',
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
    context: 'Ask your documents',
    language: 'Python',
    featured: true,
    summary:
      'Ask a question about your team’s documents and get a short answer, with the exact passages it came from.',
    proof: ['94% retrieval hit rate', '264 automated tests', 'Runs fully local'],
    description:
      'Instead of reading pages of policy to find one rule, you ask Guidely a question and get a short answer. Every answer shows the passages it was based on, so you can check it, and if the documents don’t contain the answer it says so rather than making one up. It can run entirely on your own computer, so private documents never leave the organisation. In testing it found the right passage for 94% of questions, and 264 automated tests check that it keeps working. Built with Python, FastAPI and FAISS, using local AI models through Ollama.',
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
    context: 'People counting',
    language: 'Python',
    featured: true,
    summary:
      'Counts the people in a photo, a video or a live camera feed, and keeps a record of every count.',
    proof: ['YOLOv8 behind FastAPI', 'Zone alerts', 'CSV + Excel export'],
    description:
      'Upload a photo or a video, or point a webcam at a room, and Detecto counts the people in it and draws a box around each one. It can warn you when too many people are in a marked area, and it keeps every count so you can review it or export it to Excel later. In my tests it found about 92% of people, taking about a tenth of a second per image on an ordinary computer; the ones it misses are mostly small and far away. Built with Python, FastAPI, YOLOv8 and React.',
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
