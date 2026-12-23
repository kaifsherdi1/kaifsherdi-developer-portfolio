/**
 * Every piece of personal content on the site lives here.
 * Sources: Kaif's brief and messages, his two previous portfolios, his public GitHub profile
 * and the live sites he built for freelance clients.
 * Nothing here is invented: no metrics, testimonials or screenshots that don't exist.
 */

export const profile = {
  name: 'Kaif Ahmed Sherdi',
  firstName: 'Kaif',
  title: 'Full Stack Developer',
  subtitle: 'React.js & Laravel Developer',
  location: 'Bengaluru, India',
  locationLong: 'Bengaluru, Karnataka, India',
  timeZone: 'Asia/Kolkata',
  experience: '2+ years',
  availability: 'Open to work',
  availabilityLong: 'Open to Full-time Opportunities & Freelance Projects',
  email: 'kaifsherdi19@gmail.com',
  whatsappNumber: '+91 78297 47061',
  whatsappLink: 'https://wa.me/917829747061',
  github: 'https://github.com/kaifsherdi1',
  githubHandle: 'kaifsherdi1',
  linkedin: 'https://linkedin.com/in/kaif-sherdi-3b6961392',
  linkedinHandle: 'kaif-sherdi',
  portfolio: 'https://kaif-new-portfolio.vercel.app/',
  headline: ['Full Stack Developer —', 'building digital', 'experiences through code.'],
  statement:
    'I design and develop modern web applications, business platforms, and digital solutions using React.js and Laravel.',
} as const

export type SectionId = 'home' | 'about' | 'expertise' | 'experience' | 'projects' | 'education' | 'contact'

/** Navigation order. `theme` drives the day / night atmosphere while the section is in view. */
export const sections: { id: SectionId; label: string; theme: 'day' | 'night' }[] = [
  { id: 'home', label: 'Home', theme: 'day' },
  { id: 'about', label: 'About', theme: 'day' },
  { id: 'expertise', label: 'Expertise', theme: 'day' },
  { id: 'experience', label: 'Experience', theme: 'night' },
  { id: 'projects', label: 'Projects', theme: 'night' },
  { id: 'education', label: 'Education', theme: 'night' },
  { id: 'contact', label: 'Contact', theme: 'night' },
]

export const about = {
  lead: "I'm a developer with professional experience building real-world web applications using React.js and Laravel.",
  paragraphs: [
    'My experience includes developing frontend interfaces, backend APIs, authentication systems, role-based access control, database-driven applications, and business management platforms.',
    'Since September 2025 I have been freelancing: designing, building and launching websites for clients, from a florist in Hubballi to a career consultancy in Riyadh.',
    'I enjoy understanding real business problems and converting them into practical software solutions.',
  ],
  intro:
    "I'm Kaif Ahmed Sherdi, a Full Stack Developer specializing in React.js, JavaScript, TypeScript, PHP, Laravel, and MySQL. I enjoy turning complex business requirements into functional, user-friendly digital products.",
  focus: [
    'Frontend Development',
    'React.js Development',
    'Full Stack Development',
    'Laravel Backend Development',
    'REST API Development',
    'Business Web Applications',
    'ERP & Management Systems',
  ],
}

/** The "journey" strip in the About section. */
export const journey = [
  {
    year: '2018',
    title: 'Diploma begins',
    detail: 'Electrical & Electronics Engineering at Tippu Shaheed Institute of Technology.',
  },
  {
    year: '2021',
    title: 'Engineering degree',
    detail: 'Diploma completed. Bachelor of Engineering in EEE begins at AGMR College of Engineering, Varur.',
  },
  {
    year: '2024',
    title: 'First developer role',
    detail: 'Joined 7Crore Technologies as an Associate Software Developer in August 2024.',
  },
  {
    year: '2025',
    title: 'Graduated, then freelance',
    detail:
      'Completed the B.E. and over a year of shipping React.js and Laravel applications, then started freelancing in September 2025.',
  },
  {
    year: 'Now',
    title: 'Building for clients',
    detail: 'Freelancing from Bengaluru while looking for a frontend or full stack developer role.',
  },
]

export type SkillGroupId = 'frontend' | 'backend' | 'tools'

export const skillGroups: { id: SkillGroupId; title: string; description: string }[] = [
  {
    id: 'frontend',
    title: 'Frontend',
    description:
      'Component-driven interfaces in React.js with typed, predictable state and responsive layouts that hold up on every screen.',
  },
  {
    id: 'backend',
    title: 'Backend',
    description:
      'Laravel APIs backed by MySQL, with authentication and role-based access control for business and management systems.',
  },
  {
    id: 'tools',
    title: 'Tools',
    description: 'The everyday toolkit for versioning, testing APIs, debugging in the browser and reading designs.',
  },
]

export type Skill = { id: string; label: string; group: SkillGroupId }

export const skills: Skill[] = [
  { id: 'react', label: 'React.js', group: 'frontend' },
  { id: 'javascript', label: 'JavaScript', group: 'frontend' },
  { id: 'typescript', label: 'TypeScript', group: 'frontend' },
  { id: 'html', label: 'HTML5', group: 'frontend' },
  { id: 'css', label: 'CSS3', group: 'frontend' },
  { id: 'tailwind', label: 'Tailwind CSS', group: 'frontend' },
  { id: 'redux', label: 'Redux Toolkit', group: 'frontend' },
  { id: 'context', label: 'Context API', group: 'frontend' },
  { id: 'php', label: 'PHP', group: 'backend' },
  { id: 'laravel', label: 'Laravel', group: 'backend' },
  { id: 'rest', label: 'REST APIs', group: 'backend' },
  { id: 'mysql', label: 'MySQL', group: 'backend' },
  { id: 'auth', label: 'Authentication', group: 'backend' },
  { id: 'rbac', label: 'Role-Based Access Control', group: 'backend' },
  { id: 'git', label: 'Git', group: 'tools' },
  { id: 'github', label: 'GitHub', group: 'tools' },
  { id: 'postman', label: 'Postman', group: 'tools' },
  { id: 'devtools', label: 'Chrome DevTools', group: 'tools' },
  { id: 'figma', label: 'Figma', group: 'tools' },
]

export type Month = { label: string; year: number; month: number }

export type Role = {
  company: string
  role: string
  start: Month
  /** Missing while the role is current. */
  end?: Month
  place: string
  summary: string
  stack: string[]
  responsibilities: string[]
}

/** Most recent first. */
export const roles: Role[] = [
  {
    company: 'Freelance',
    role: 'Freelance Web Developer',
    start: { label: 'Sep 2025', year: 2025, month: 9 },
    place: 'Remote · Clients in India and Saudi Arabia',
    summary:
      'Designing, building and launching websites for small businesses, from the first layout to the live domain.',
    stack: ['React.js', 'Vite', 'JavaScript', 'HTML5', 'CSS3', 'SEO'],
    responsibilities: [
      'Built City Florist, a React storefront for a flower shop in Hubballi, with orders sent on WhatsApp.',
      'Built Tawfiq Careers, a multi-service website for a career consultancy in Riyadh.',
      'Turned each client’s services into clear, responsive pages that work on every screen.',
      'Set up search essentials: page titles, descriptions, social previews and structured data.',
      'Routed enquiries straight to WhatsApp, so a customer can order or ask in one tap.',
      'Launched both sites on the clients’ own domains.',
    ],
  },
  {
    company: '7Crore Technologies',
    role: 'Associate Software Developer',
    start: { label: 'Aug 2024', year: 2024, month: 8 },
    end: { label: 'Sep 2025', year: 2025, month: 9 },
    place: 'Hubli, Karnataka · Onsite',
    summary:
      'Business applications, management dashboards and the APIs behind them, built end to end with React.js and Laravel.',
    stack: ['React.js', 'Laravel', 'REST APIs', 'MySQL', 'Authentication', 'RBAC'],
    responsibilities: [
      'Developed React.js and Laravel-based web applications.',
      'Built and integrated REST APIs.',
      'Developed responsive frontend interfaces.',
      'Implemented authentication and role-based access control.',
      'Worked with MySQL databases.',
      'Integrated third-party services and payment workflows.',
      'Developed management dashboards and business applications.',
      'Worked on debugging, testing, and application improvements.',
    ],
  },
]

export type Project = {
  slug: string
  title: string
  category: string
  summary: string
  overview: string
  stack: string[]
  /** Skill ids from `skills` the project exercises (used by the Expertise explorer). */
  skills: string[]
  features: string[]
  scope: string
  live?: string
  source?: string
  image?: { base: string; alt: string; ratio: number }
  detailImage?: { base: string; alt: string; ratio: number }
  blueprint: Blueprint
}

export type Blueprint = {
  nodes: { id: string; label: string; x: number; y: number; w?: number; kind?: 'core' | 'module' }[]
  links: [string, string][]
  groups?: { label: string; x: number; y: number; w: number; h: number }[]
}

export const projects: Project[] = [
  {
    slug: 'lets-shop',
    title: 'Lets Shop',
    category: 'E-commerce platform',
    summary:
      'An e-commerce platform supporting multiple product categories, multiple user roles, authentication, wallet management, commissions, and order management.',
    overview:
      'A full-stack multi-vendor store: a React.js storefront and dashboard talking to a Laravel 11 REST API, with wallets, commissions and orders handled for every role.',
    stack: ['React.js', 'Laravel 11', 'MySQL', 'Redux Toolkit', 'Tailwind CSS'],
    skills: ['react', 'javascript', 'redux', 'tailwind', 'php', 'laravel', 'rest', 'mysql', 'auth', 'rbac'],
    features: [
      'Multiple product categories with product & category management',
      'Multiple user roles with role-based access control',
      'Secure authentication',
      'Wallet management and commission system',
      'Order processing and management',
      'Admin dashboard backed by REST APIs',
    ],
    scope: 'Frontend + Backend',
    live: 'https://lets-shop-gold.vercel.app',
    source: 'https://github.com/kaifsherdi1/lets_shop',
    image: {
      base: '/images/lets-shop',
      alt: 'Lets Shop storefront home page with category navigation and featured banners',
      ratio: 1440 / 900,
    },
    blueprint: {
      nodes: [
        { id: 'ui', label: 'React.js storefront', x: 10, y: 22, w: 150, kind: 'core' },
        { id: 'state', label: 'Redux Toolkit', x: 10, y: 66, w: 150 },
        { id: 'api', label: 'Laravel 11 REST API', x: 215, y: 44, w: 160, kind: 'core' },
        { id: 'db', label: 'MySQL', x: 430, y: 44, w: 110, kind: 'core' },
        { id: 'auth', label: 'Auth & roles', x: 200, y: 112, w: 110, kind: 'module' },
        { id: 'wallet', label: 'Wallet', x: 320, y: 112, w: 80, kind: 'module' },
        { id: 'comm', label: 'Commissions', x: 410, y: 112, w: 110, kind: 'module' },
        { id: 'orders', label: 'Orders', x: 250, y: 150, w: 90, kind: 'module' },
        { id: 'catalog', label: 'Catalog', x: 350, y: 150, w: 90, kind: 'module' },
      ],
      links: [
        ['ui', 'api'],
        ['state', 'api'],
        ['api', 'db'],
        ['api', 'auth'],
        ['api', 'wallet'],
        ['api', 'comm'],
        ['api', 'orders'],
        ['api', 'catalog'],
      ],
      groups: [{ label: 'domain modules', x: 190, y: 100, w: 345, h: 82 }],
    },
  },
  {
    slug: 'hrms',
    title: 'HRMS Application',
    category: 'Human resource management',
    summary:
      'A human resource management platform with role-based access, employee management, CRUD operations, filters, pagination, and authentication.',
    overview:
      'An internal HR platform where each role sees only what it should: employee records managed end-to-end, with filtering and pagination that keep large lists usable.',
    stack: ['React.js', 'Laravel', 'MySQL'],
    skills: ['react', 'javascript', 'php', 'laravel', 'rest', 'mysql', 'auth', 'rbac'],
    features: [
      'Role-based access across the application',
      'Employee management',
      'Full CRUD operations',
      'Filters and pagination for large records',
      'Authentication',
    ],
    scope: 'Frontend + Backend',
    blueprint: {
      nodes: [
        { id: 'ui', label: 'React.js dashboard', x: 10, y: 30, w: 150, kind: 'core' },
        { id: 'login', label: 'Sign-in', x: 10, y: 80, w: 150 },
        { id: 'api', label: 'Laravel API', x: 220, y: 55, w: 130, kind: 'core' },
        { id: 'db', label: 'MySQL', x: 430, y: 55, w: 110, kind: 'core' },
        { id: 'rbac', label: 'Role-based access', x: 190, y: 125, w: 140, kind: 'module' },
        { id: 'emp', label: 'Employees · CRUD', x: 340, y: 125, w: 140, kind: 'module' },
        { id: 'list', label: 'Filters & pagination', x: 265, y: 160, w: 160, kind: 'module' },
      ],
      links: [
        ['ui', 'api'],
        ['login', 'api'],
        ['api', 'db'],
        ['api', 'rbac'],
        ['api', 'emp'],
        ['api', 'list'],
      ],
      groups: [{ label: 'hr modules', x: 180, y: 112, w: 310, h: 74 }],
    },
  },
  {
    slug: 'zidaan',
    title: 'Zidaan Architecture',
    category: 'Architecture & real-estate platform',
    summary:
      'A full-stack architecture platform featuring dynamic content management, API integration, and responsive user interfaces.',
    overview:
      'A studio and property platform: a public portal for browsing and booking properties, and an admin side for listings, agents and transactions, served by a Laravel REST API.',
    stack: ['React.js', 'Laravel'],
    skills: ['react', 'javascript', 'tailwind', 'php', 'laravel', 'rest', 'mysql', 'rbac'],
    features: [
      'Dynamic content management',
      'API integration between React.js and Laravel',
      'Responsive user interfaces',
      'Public portal for browsing and booking properties',
      'Admin dashboard for listings, agents and transactions',
      'REST API with role-based access, booking workflows and invoices',
    ],
    scope: 'Frontend + Backend',
    live: 'https://zidaan-architecture.vercel.app',
    source: 'https://github.com/kaifsherdi1/zidaan-architecture',
    image: {
      base: '/images/zidaan',
      alt: 'Zidaan Architectures landing page with a modern house photographed at dusk',
      ratio: 1440 / 900,
    },
    detailImage: {
      base: '/images/zidaan-detail',
      alt: 'Zidaan Architectures philosophy section with project photography',
      ratio: 1440 / 900,
    },
    blueprint: {
      nodes: [
        { id: 'portal', label: 'Public portal', x: 10, y: 24, w: 140, kind: 'core' },
        { id: 'admin', label: 'Admin dashboard', x: 10, y: 74, w: 140, kind: 'core' },
        { id: 'api', label: 'Laravel REST API', x: 215, y: 49, w: 150, kind: 'core' },
        { id: 'db', label: 'Database', x: 430, y: 49, w: 110, kind: 'core' },
        { id: 'cms', label: 'Content', x: 200, y: 125, w: 90, kind: 'module' },
        { id: 'props', label: 'Listings', x: 300, y: 125, w: 90, kind: 'module' },
        { id: 'book', label: 'Bookings', x: 400, y: 125, w: 100, kind: 'module' },
        { id: 'inv', label: 'Invoices', x: 300, y: 160, w: 90, kind: 'module' },
      ],
      links: [
        ['portal', 'api'],
        ['admin', 'api'],
        ['api', 'db'],
        ['api', 'cms'],
        ['api', 'props'],
        ['api', 'book'],
        ['api', 'inv'],
      ],
      groups: [{ label: 'platform modules', x: 190, y: 112, w: 320, h: 74 }],
    },
  },
  {
    slug: 'redfreshbharath',
    title: 'RedFreshBharath',
    category: 'Business website',
    summary:
      'A responsive business website focused on presenting company services through a clean and modern web experience.',
    overview:
      'A lightweight company website for a fresh-produce business, built with plain HTML, CSS and JavaScript: no framework, nothing extra to download, easy to maintain.',
    stack: ['HTML', 'CSS', 'JavaScript'],
    skills: ['html', 'css', 'javascript'],
    features: [
      'Responsive layout across devices',
      'Clear presentation of company services and products',
      'Clean, modern visual identity',
      'Lightweight, framework-free build',
    ],
    scope: 'Frontend',
    live: 'https://redfreshbharath.com/',
    image: {
      base: '/images/redfresh',
      alt: 'RedFreshBharath home page hero with fresh apples and the tagline “We serve fresh fruits & vegetables”',
      ratio: 1440 / 900,
    },
    blueprint: {
      nodes: [
        { id: 'html', label: 'Semantic HTML', x: 10, y: 50, w: 140, kind: 'core' },
        { id: 'css', label: 'Responsive CSS', x: 205, y: 20, w: 140, kind: 'core' },
        { id: 'js', label: 'Vanilla JavaScript', x: 205, y: 82, w: 140, kind: 'core' },
        { id: 'pages', label: 'Home · About · Products · Contact', x: 300, y: 140, w: 240, kind: 'module' },
        { id: 'host', label: 'Live domain', x: 420, y: 50, w: 120 },
      ],
      links: [
        ['html', 'css'],
        ['html', 'js'],
        ['css', 'host'],
        ['js', 'host'],
        ['host', 'pages'],
      ],
    },
  },
  {
    slug: 'city-florist',
    title: 'City Florist',
    category: 'Florist storefront · Freelance',
    summary:
      'A storefront for a flower shop in Hubballi: handmade bouquets, wedding décor and flowers in bulk, with every order sent on WhatsApp.',
    overview:
      'A fast single-page React site for a local florist. Visitors browse seven categories of bouquets and décor, see what is made up today and what it costs, and send an order or a custom request on WhatsApp in one tap.',
    stack: ['React.js', 'Vite', 'JavaScript', 'CSS3'],
    skills: ['react', 'javascript', 'html', 'css'],
    features: [
      'Animated hero with drifting petals and an arched photo frame',
      '“Ready today” carousel with prices and offers',
      'Seven shop categories, from bouquets to bridal garlands',
      'Wholesale section for loose flowers in bulk',
      'Orders and quotes sent straight to WhatsApp',
      'Local search essentials and structured data for Hubballi',
    ],
    scope: 'Frontend · Freelance client',
    live: 'https://cityfloristhubli.com/',
    image: {
      base: '/images/city-florist',
      alt: 'City Florist home page: the words “Fresh flowers. Made up today.” around an arched photo of a bouquet',
      ratio: 1440 / 900,
    },
    blueprint: {
      nodes: [
        { id: 'spa', label: 'React single-page app', x: 10, y: 50, w: 170, kind: 'core' },
        { id: 'build', label: 'Vite build', x: 230, y: 20, w: 110, kind: 'core' },
        { id: 'host', label: 'Client domain', x: 420, y: 20, w: 120 },
        { id: 'ready', label: 'Ready today', x: 200, y: 112, w: 110, kind: 'module' },
        { id: 'cats', label: 'Categories', x: 320, y: 112, w: 100, kind: 'module' },
        { id: 'bulk', label: 'Wholesale', x: 430, y: 112, w: 100, kind: 'module' },
        { id: 'wa', label: 'WhatsApp order', x: 300, y: 152, w: 130, kind: 'module' },
      ],
      links: [
        ['spa', 'build'],
        ['build', 'host'],
        ['spa', 'ready'],
        ['spa', 'cats'],
        ['spa', 'bulk'],
        ['spa', 'wa'],
      ],
      groups: [{ label: 'storefront', x: 190, y: 100, w: 350, h: 86 }],
    },
  },
  {
    slug: 'tawfiq-careers',
    title: 'Tawfiq Careers',
    category: 'Consultancy website · Freelance',
    summary:
      'A website for a career consultancy in Riyadh: CV writing, LinkedIn and digital services, explained step by step, with free reviews requested on WhatsApp.',
    overview:
      'A multi-section business site in hand-written HTML, CSS and JavaScript, with no framework: a hero slider, two service menus, a five-step process, pricing, a light and dark theme, and a WhatsApp route for every enquiry.',
    stack: ['HTML5', 'CSS3', 'JavaScript'],
    skills: ['html', 'css', 'javascript'],
    features: [
      'Hero slider for the career and the digital service lines',
      'Service menus for job seekers and for businesses',
      'Five-step process and pricing sections',
      'Light and dark theme switch',
      'Self-hosted fonts and an icon subset for quick loading',
      'WhatsApp enquiries and structured data for search',
    ],
    scope: 'Frontend · Freelance client',
    live: 'https://tawfiqcareers.com/',
    image: {
      base: '/images/tawfiq',
      alt: 'Tawfiq Careers home page: “Build an unbeatable digital presence” over a photo of a city boardroom at night',
      ratio: 1440 / 900,
    },
    blueprint: {
      nodes: [
        { id: 'html', label: 'Semantic HTML', x: 10, y: 50, w: 140, kind: 'core' },
        { id: 'css', label: 'CSS · light & dark', x: 200, y: 20, w: 150, kind: 'core' },
        { id: 'js', label: 'Vanilla JavaScript', x: 200, y: 82, w: 150, kind: 'core' },
        { id: 'host', label: 'Client domain', x: 420, y: 50, w: 120 },
        { id: 'pages', label: 'Services · Process · Pricing · Contact', x: 270, y: 140, w: 270, kind: 'module' },
      ],
      links: [
        ['html', 'css'],
        ['html', 'js'],
        ['css', 'host'],
        ['js', 'host'],
        ['host', 'pages'],
      ],
    },
  },
]

export const education: { degree: string; field: string; school: string; period: string; note?: string }[] = [
  {
    degree: 'Bachelor of Engineering',
    field: 'Electrical & Electronics Engineering',
    school: 'AGMR College of Engineering (VTU), Varur',
    period: '2021 — 2025',
    note: 'CGPA 7.21',
  },
  {
    degree: 'Diploma',
    field: 'Electrical & Electronics Engineering',
    school: 'Tippu Shaheed Institute of Technology',
    period: '2018 — 2021',
  },
]

export const certifications: { title: string; issuer: string }[] = [
  { title: 'Java & Data Structures and Algorithms', issuer: 'Apna College' },
  { title: 'Full Stack Development', issuer: 'Apna College' },
  { title: '30-Day MERN Stack Coding Bootcamp', issuer: 'Intensive MERN training' },
]
