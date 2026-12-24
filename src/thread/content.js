// All copy for the site. Edit here; nothing else needs to change.
export const EMAIL = 'kiranlalk123@gmail.com';
export const GITHUB = 'https://github.com/Lalkiranlal';
export const LINKEDIN = 'https://linkedin.com/in/kiranlalk';

export const projects = [
  {
    id: 'briefready', name: 'BriefReady',
    line: 'Turns a client brief into a verified scope of work. If one AI provider fails, seven more are waiting.',
    detail: 'Full-stack AI scope-auditing SaaS with an 8-provider LLM failover engine: multi-key rotation, SHA-256 caching, verbatim quote verification and one-click SOW generation.',
    flow: ['Client brief or PDF', 'Gemini Vision OCR', '8-provider LLM failover', 'SOW as .docx or .pdf'],
    tags: ['Next.js 16', 'React 19', 'TypeScript', 'Express', 'Firebase', 'Vercel'],
    live: 'https://brief-ready-frontend.vercel.app', code: 'https://github.com/Lalkiranlal/BriefReady-Frontend',
  },
  {
    id: 'perform360', name: 'Perform360',
    line: 'Feedback on one person from everyone around them, with each rater’s identity kept private.',
    detail: 'Led full-stack architecture and delivery (247 commits) of a multi-tenant 360° evaluation SaaS for Quantbox: single-use refresh token rotation, Redis sliding-window rate limiting, weighted scoring, rater anonymity masking and an OpenAI-backed coaching and guardrail layer. Load tested with 200 users in Locust.',
    flow: ['Next.js 14 and Recharts', 'FastAPI and SQLAlchemy 2.0', 'PostgreSQL 16 and Redis', 'OpenTelemetry and Sentry'],
    tags: ['Next.js 14', 'FastAPI', 'PostgreSQL 16', 'Redis', 'OpenAI', 'OpenTelemetry'],
  },
  {
    id: 'winops', name: 'WinOps AI',
    line: 'A troubleshooting assistant that searches by meaning and by keyword, then cites its sources.',
    detail: 'Hybrid RAG platform fusing ChromaDB dense embeddings and BM25 lexical search through Reciprocal Rank Fusion, served locally with Ollama. Inline citations, JWT with RBAC, and PII and secret scanning.',
    flow: ['Document ingestion', 'nomic-embed-text and BM25', 'Reciprocal Rank Fusion', 'Ollama answer, streamed'],
    tags: ['FastAPI', 'React', 'Ollama', 'ChromaDB', 'BM25 + RRF', 'Docker'],
  },
  {
    id: 'macfilebridge', name: 'MacFileBridge',
    line: 'Moves files between a Mac and an Android phone over USB, or wirelessly with a QR code.',
    detail: 'Electron desktop studio with a Node.js and Express local daemon: USB and ADB device polling, live speed and ETA over WebSocket, QR Wireless AirBridge, and a hybrid bridge from Vercel to the local daemon.',
    flow: ['macOS volumes and ADB', 'Node.js daemon', 'WebSocket telemetry', 'Vercel hybrid bridge'],
    tags: ['Electron', 'Node.js', 'Express', 'WebSockets', 'ADB', 'Vercel'],
    live: 'https://mac-file-bridge.vercel.app', code: 'https://github.com/Lalkiranlal/MacFileBridge',
  },
  {
    id: 'ices', name: 'CloudNet ICES',
    line: 'Opens every email before you do, and reads the QR codes attackers hide inside.',
    detail: 'Full-stack email threat platform with Gemini AI for zero-shot impersonation detection, optical QR-code (quishing) decoding, SPF, DKIM and DMARC hop inspection, and non-destructive Gmail API remediation.',
    flow: ['Gmail API or EML', 'FastAPI and AsyncPG', 'Gemini AI, SPF, DKIM, DMARC', 'Neon PostgreSQL'],
    tags: ['FastAPI', 'AsyncPG', 'PostgreSQL', 'React', 'Gemini AI'],
    code: 'https://github.com/Lalkiranlal/ICES-Backend',
  },
  {
    id: 'jobhunter', name: 'Job Hunter',
    line: 'Collects job listings from across the web and keeps only the last 72 hours.',
    detail: 'Global job aggregator built with Flask and React, using BeautifulSoup and python-jobspy with automated 72-hour freshness filtering and application tracking.',
    flow: ['python-jobspy and BeautifulSoup', '72-hour freshness filter', 'Flask API', 'React on Vercel'],
    tags: ['Python', 'Flask', 'React', 'BeautifulSoup', 'python-jobspy', 'Vercel'],
    live: 'https://job-hunter-one-swart.vercel.app', code: 'https://github.com/Lalkiranlal/JOB-HUNTER',
  },
  {
    id: 'rapidor', name: 'Rapidor mobile suite',
    line: 'Sales teams keep taking orders with no signal. Everything syncs when it returns.',
    detail: 'Modular Flutter monorepo powering B2B commerce, ONDC ordering, Kada POS, HospitalEase and Ezy Reports. Batch sync with circuit breakers, HTTP 429, 207 and 409 handling, encrypted diagnostic exports, and WebSocket and FCM updates. 1,150+ commits.',
    flow: ['Offline orders', 'ObjectBox mappers', 'Circuit breaker and backoff', 'ERP and WebSocket sync'],
    tags: ['Flutter', 'Dart', 'ObjectBox', 'Circuit breakers', 'ONDC', 'WebSockets'],
  },
];

export const skills = [
  { name: 'Languages', value: 'TypeScript, JavaScript, Python, Dart, Swift, Java, SQL' },
  { name: 'AI and LLMs', value: 'OpenAI SDK, multi-provider failover (Gemini, Groq, OpenRouter, DeepSeek), hybrid RAG (ChromaDB, BM25, RRF), Ollama, OCR, PII guardrails, MCP' },
  { name: 'Web and mobile', value: 'Next.js, React, Tailwind CSS, Flutter, React Native, Electron, Vite, Riverpod, Zod' },
  { name: 'Backend', value: 'FastAPI, Node.js, Express, Flask, SQLAlchemy 2.0, Alembic, WebSockets, SSE, JWT, RBAC, multi-tenancy' },
  { name: 'Data and cloud', value: 'PostgreSQL 16, Redis 7, ChromaDB, SQLite, Firestore, Supabase, ObjectBox, AWS, Vercel' },
  { name: 'Reliability', value: 'Docker Compose, GitHub Actions, OpenTelemetry, Sentry, Pytest, Vitest, Locust, circuit breakers, offline-first sync' },
];

export const education = [
  { title: 'Master’s in Mobile Application Development', place: 'Cochin University of Science and Technology', when: '2022 – 2024' },
  { title: 'Bachelor’s in Computer Science', place: 'University of Calicut', when: '2019 – 2022' },
];

// Oldest first: the thread runs forward in time.
export const experience = [
  {
    title: 'React Native Intern', place: 'Woxro Technology Solutions', when: '90 days',
    bullets: ['Built cross-platform components in React Native from UI/UX wireframes.', 'Worked on frontend debugging, API integration, and Android and iOS build configuration.'],
  },
  {
    title: 'Software Developer Intern', place: 'AcelrTech (Rapidor)', when: 'Mar – May 2024',
    bullets: ['Contributed to production Flutter apps used by enterprise sales teams.', 'Resolved 200+ issues across UI rendering, REST integration, state management and release builds.'],
  },
  {
    title: 'Junior Software Engineer', place: 'AcelrTech (Rapidor)', when: 'May 2024 – present',
    bullets: ['1,150+ commits across a multi-package Flutter monorepo.', 'Built batch order and invoice sync with circuit breakers, exponential backoff and self-healing states.', 'Made API handling resilient to rate limits, partial failures and conflicts.', 'Improved rendering performance and Android and iOS build stability.'],
  },
];
