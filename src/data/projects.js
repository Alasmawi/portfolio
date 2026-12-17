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
      'A police dog’s health lived in paper records and its kennel was checked separately. I put both on one screen, fed by a collar, kennel sensors and a food scale, with alerts written in plain language.',
    proof: ['ESP32 collar → IoT Core', 'Bedrock care guidance', 'Live demo to MoI'],
    description:
      'A monitoring platform for the Ministry of Interior Police K9 Unit. A police dog’s health lived in paper records and its kennel was checked separately; now a handler sees the dog, its kennel and who is assigned to it in one place. A custom ESP32 collar, kennel sensors and a smart food scale report through a Raspberry Pi 5 gateway to AWS IoT Core over MQTT. Lambda applies the detection rules and writes to DynamoDB, Amazon Bedrock turns anything flagged into care guidance a handler can act on, and Cognito keeps handlers and kennel staff to their own views. It started as my senior capstone; the AWS Cloud Innovation Center internship turned it into a system I demonstrated live to AWS mentors and the Ministry.',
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
      'A renewal shouldn’t be noticed when it lapses. Bayyan keeps one register of everything a security department owns, owes and renews, and flags each one before it’s due.',
    proof: ['English + Arabic, RTL', 'Bills read from PDF, traced to source', 'Piloted across 4 teams'],
    // Shown in the dialog. The screens come from a demo copy, and every amount
    // is blurred so nobody reads them as the Council's real spend.
    notice: 'The screens show mock data from a demo copy, not the Council’s records. Amounts are blurred.',
    description:
      'An internal web app for the Shura Council’s Networks & Information Security department: one register of its telecom lines, contracts, licences and subscriptions. Each record’s billing cycle sets its renewal date, and records step from healthy to due soon to critical as that date approaches, with email reminders and monthly, quarterly and yearly summaries to the people who need them. The part I care most about is the bills: the provider’s monthly PDFs are read into an approval sheet, a charge for a number the register doesn’t know is stopped before anything is applied, and every amount links back to the line on the bill it came from. Fully bilingual with a right-to-left Arabic layout, attachments in MinIO, PDF and Excel reports, and a native Linux deployment behind nginx and systemd. Piloted across Network Operations, Information Security, Infrastructure and the Service Desk.',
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
    context: 'Containers, Kubernetes, AWS, CI/CD',
    language: 'Shell',
    featured: true,
    summary:
      'I took one small backend and kept shipping it, one step further each time: VMs, containers, Kubernetes, AWS, then CI. Each step says what I actually proved and what I didn’t.',
    proof: ['Verified on k3d', 'Terraform validated, not applied', 'GitLab brought up by Ansible'],
    description:
      'Most deployment write-ups stop at the step that worked. I wanted one system carried through every step, with an honest status on each. The system is the same throughout: an API gateway, a movies inventory service with its database, and a billing service fed through a RabbitMQ queue with its own database. On three Vagrant VMs, Newman passes 18 of 18 assertions and the queue holds orders while billing is stopped. Containerized, it’s six images on one bridge network. On a two-node K3s cluster it gets StatefulSets, 1 GiB volumes and autoscaling from one to three pods at 60% CPU; the full flow works on k3d but hasn’t been run on the Vagrant cluster yet. The AWS version is Terraform for ECS Fargate, RDS and Amazon MQ behind one public load balancer: it validates, but it hasn’t been planned or applied, because there’s no AWS account behind it. The last step is an Ansible playbook that brings up GitLab CE, with pipeline templates that haven’t run end to end yet.',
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
    context: 'Internal knowledge assistant',
    language: 'Python',
    featured: true,
    summary:
      'Ask a team’s own documents a question and get a sentence back, with the passages it came from. If the documents don’t say, it tells you instead of guessing.',
    proof: ['94% retrieval hit rate', '264 automated tests', 'Runs fully local'],
    description:
      'Answers everyday questions about a team’s own documents, so nobody reads twelve pages of policy to find one number. Every answer shows the passages it came from, and when the documents don’t answer the question the model returns a fixed ‘not in the documents’ result rather than a plausible paragraph. The small local model sometimes cited the wrong passage, so Guidely checks each citation against the answer’s own figures before showing it. Documents are split along their headings, embedded and searched with FAISS, and answered fully locally through sentence-transformers and Ollama or against the OpenAI API, so nothing has to leave the organization. Retrieval finds the right passage for 94% of the test questions and 264 automated tests cover the system; the weak link is the 3B model that writes the answer, and the README says so.',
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
      'Counts the people in a photo, a video or a live camera, and keeps every run so the numbers can be checked later.',
    proof: ['YOLOv8 behind FastAPI', 'Zone alerts', 'CSV + Excel export'],
    description:
      'Counts the people in an uploaded image or video, or in a live webcam feed. A YOLOv8 model behind FastAPI returns the count, the boxes and a confidence for each person; the boxes are drawn in the browser from coordinates, which keeps every response small enough for the live loop. On my test set it finds 91.55% of the people at about 108 ms an image on a CPU. The misses are small, distant figures, and I measured both levers: a larger input size and a lower threshold. Every run is kept, with occupancy statistics, zone alerts, and CSV and Excel export.',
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
