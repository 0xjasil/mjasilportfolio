export interface SeedVimeoVideo {
  id: string;
  url: string;
  thumb: string;
  vertical?: boolean | undefined;
  start?: number | undefined;
  title?: string | undefined;
}

export interface SeedProjectSlide {
  type: "horizontal" | "verticals" | "stills";
  videos?: SeedVimeoVideo[];
  images?: { src: string; alt: string }[];
}

export interface SeedProject {
  slug: string;
  client: string;
  project: string;
  extra?: string;
  image: string;
  thumb: string;
  cat: ("production" | "creative")[];
  highlight: boolean;
  vimeo: SeedVimeoVideo | null;
  details: {
    relevance: string;
    services: string[][];
    credits: string[][];
    slides: SeedProjectSlide[];
    stills?: string[];
    links?: { label: string; url: string }[];
  };
}

export interface SeedLoreCard {
  n: number;
  title: string;
  src: string;
  w: number;
  h: number;
}

export const ASA_HOME_CONTENT = {
  name: "Mohamed Jasil",
  logo: "/jasil-portrait.png",
  taglineLine1: "I build digital experiences that matter.",
  taglineLine2:
    "Software developer building modern websites, scalable apps & AI products.",
};

export const ASA_SKILLS = [
  {
    category: "Frontend",
    technologies: "React, Next.js, Vite, JavaScript, TypeScript",
  },
  {
    category: "Backend",
    technologies: "Node.js, Express.js, REST APIs",
  },
  {
    category: "Database",
    technologies: "MongoDB, MySQL, PostgreSQL",
  },
  {
    category: "Styling",
    technologies: "Tailwind CSS, Material UI",
  },
  {
    category: "Tools",
    technologies: "Git, GitHub, Postman",
  },
  {
    category: "Other",
    technologies: "AI Tools, AI Video Creation",
  },
];

export const ASA_WORK: SeedProject[] = [
  {
    slug: "moodest",
    client: "MOODEST",
    project: "E-commerce Platform",
    extra: "Full-Stack",
    image: "/projects/moodest.svg",
    thumb: "/projects/moodest.svg",
    cat: ["production", "creative"],
    highlight: true,
    vimeo: null,
    details: {
      relevance:
        "A modern abaya e-commerce platform with product management, variants, inventory, cart, checkout, and payment integration.",
      services: [
        [
          "E-commerce Development",
          "Full-Stack Development",
          "Product & Variant Catalog",
          "Checkout & Payment Integration",
        ],
      ],
      credits: [
        [
          "Role Full-Stack Developer — Mohamed Jasil",
          "Frontend React · Next.js · TypeScript",
          "Styling Tailwind CSS",
        ],
        [
          "Backend Node.js · Express.js · REST APIs",
          "Database MongoDB · PostgreSQL",
          "Capabilities Inventory · Cart · Secure Payments",
        ],
      ],
      slides: [
        {
          type: "stills",
          images: [
            { src: "/projects/moodest.svg", alt: "MOODEST E-commerce Platform" },
            { src: "/projects/api-stack.svg", alt: "MOODEST Stack Architecture" },
          ],
        },
      ],
      stills: ["/projects/moodest.svg", "/projects/api-stack.svg"],
      links: [
        { label: "Live Store", url: "https://modeststudio.vercel.app/" },
        {
          label: "Admin Panel",
          url: "https://modest-admpanel.vercel.app/dashboard-login",
        },
      ],
    },
  },
  {
    slug: "lms",
    client: "Architecture Next — LMS",
    project: "EdTech Web Platform",
    extra: "Full-Stack",
    image:
      "https://res.cloudinary.com/smyenhjq/image/upload/v1796137033/mjasil-portfolio/projects/rhna4vbwtfxwdlsxcbkl.jpg",
    thumb:
      "https://res.cloudinary.com/smyenhjq/image/upload/v1796137033/mjasil-portfolio/projects/rhna4vbwtfxwdlsxcbkl.jpg",
    cat: ["production"],
    highlight: true,
    vimeo: null,
    details: {
      relevance:
        "Architecture Next — School of Internship EdTech & Learning Management platform designed to manage courses, live batches, AI-integrated design workflows, students, and enrollments.",
      services: [
        [
          "Full-Stack Development",
          "API Development",
          "Course & Student Workflows",
          "Database Design",
        ],
      ],
      credits: [
        [
          "Role Full-Stack Developer — Mohamed Jasil",
          "Frontend React · Vite · TypeScript",
          "Styling Material UI · Tailwind CSS",
        ],
        [
          "Backend Node.js · Express.js · REST APIs",
          "Database MySQL · MongoDB",
          "Tools Git · GitHub · Postman",
        ],
      ],
      slides: [
        {
          type: "stills",
          images: [
            {
              src: "https://res.cloudinary.com/smyenhjq/image/upload/v1796137033/mjasil-portfolio/projects/rhna4vbwtfxwdlsxcbkl.jpg",
              alt: "Architecture Next — LMS Courses Platform",
            },
            { src: "/projects/lms.svg", alt: "Learning Management System Overview" },
            { src: "/projects/api-stack.svg", alt: "LMS Backend API Flow" },
          ],
        },
      ],
      stills: [
        "https://res.cloudinary.com/smyenhjq/image/upload/v1796137033/mjasil-portfolio/projects/rhna4vbwtfxwdlsxcbkl.jpg",
        "/projects/lms.svg",
        "/projects/api-stack.svg",
      ],
      links: [{ label: "Live Site", url: "https://www.architecturenext.in/" }],
    },
  },
  {
    slug: "marathon",
    client: "Marathon Management Portal",
    project: "Event & Registration Portal",
    extra: "Web App",
    image: "/projects/marathon.svg",
    thumb: "/projects/marathon.svg",
    cat: ["production"],
    highlight: true,
    vimeo: null,
    details: {
      relevance:
        "A web-based platform for managing marathon registrations, participants, and event information.",
      services: [
        [
          "Web Development",
          "API Development",
          "Participant Management",
          "Event Information System",
        ],
      ],
      credits: [
        [
          "Role Full-Stack Developer — Mohamed Jasil",
          "Frontend React · JavaScript · TypeScript",
          "Styling Tailwind CSS",
        ],
        [
          "Backend Node.js · Express.js · REST APIs",
          "Database PostgreSQL · MySQL",
          "Tools Git · GitHub · Postman",
        ],
      ],
      slides: [
        {
          type: "stills",
          images: [
            { src: "/projects/marathon.svg", alt: "Marathon Management Portal" },
            { src: "/projects/api-stack.svg", alt: "Event Registration API" },
          ],
        },
      ],
      stills: ["/projects/marathon.svg", "/projects/api-stack.svg"],
    },
  },
  {
    slug: "corporate-websites",
    client: "Business & Corporate Websites",
    project: "Brand & Web Experiences",
    extra: "Web & AI",
    image: "/projects/corporate.svg",
    thumb: "/projects/corporate.svg",
    cat: ["production", "creative"],
    highlight: true,
    vimeo: null,
    details: {
      relevance:
        "Responsive business websites focused on modern design, performance, and user experience.",
      services: [
        [
          "Web Development",
          "Responsive UI Engineering",
          "Performance Optimization",
          "AI-Powered Creative Content",
        ],
      ],
      credits: [
        [
          "Role Developer — Mohamed Jasil",
          "Frontend React · Next.js · Vite · TypeScript",
          "Styling Tailwind CSS · Material UI",
        ],
        [
          "Creative AI Tools · AI Video Creation",
          "Focus Accessibility · Speed · Scalability",
        ],
      ],
      slides: [
        {
          type: "stills",
          images: [
            { src: "/projects/corporate.svg", alt: "Business & Corporate Websites" },
            { src: "/projects/ai-video.svg", alt: "AI-Powered Creative Content" },
          ],
        },
      ],
      stills: ["/projects/corporate.svg", "/projects/ai-video.svg"],
    },
  },
  {
    slug: "shaa-inventory",
    client: "SHAA INVENTORY",
    project: "Inventory Management System",
    extra: "Full-Stack",
    image: "/projects/shaa-inventory.svg",
    thumb: "/projects/shaa-inventory.svg",
    cat: ["production"],
    highlight: true,
    vimeo: null,
    details: {
      relevance:
        "An inventory management system for tracking stock, suppliers and purchase movement — role-based access, product and variant records, low-stock signals and reporting views for day-to-day operations.",
      services: [
        [
          "Inventory & Stock Tracking",
          "Role-Based Authentication",
          "Reports & Analytics",
          "REST API Development",
        ],
      ],
      credits: [
        [
          "Role Full-Stack Developer — Mohamed Jasil",
          "Frontend React · Tailwind CSS",
          "Backend Node.js · REST APIs",
        ],
        ["Database PostgreSQL · Prisma", "Deployment Vercel"],
      ],
      slides: [
        {
          type: "stills",
          images: [
            { src: "/projects/shaa-inventory.svg", alt: "SHAA Inventory dashboard" },
            { src: "/projects/api-stack.svg", alt: "SHAA inventory data model" },
          ],
        },
      ],
      stills: ["/projects/shaa-inventory.svg", "/projects/api-stack.svg"],
      links: [{ label: "Live App", url: "https://shaa-inventory.vercel.app/" }],
    },
  },
  {
    slug: "attiks",
    client: "ATTIKS",
    project: "Architecture Studio Website",
    extra: "Web Design",
    image: "/projects/attiks.svg",
    thumb: "/projects/attiks.svg",
    cat: ["creative", "production"],
    highlight: true,
    vimeo: null,
    details: {
      relevance:
        "A studio website for a Kerala-based architecture practice — project case studies, spatial photography and service pages structured around climate, material and context.",
      services: [
        [
          "Editorial Web Design",
          "Front-End Development",
          "Project Gallery & Case Studies",
          "Responsive Motion",
        ],
      ],
      credits: [
        [
          "Role Developer — Mohamed Jasil",
          "Frontend React · Tailwind CSS",
          "Motion & Transitions",
        ],
        ["Deployment Vercel", "Live attiks-fr.vercel.app"],
      ],
      slides: [
        {
          type: "stills",
          images: [
            { src: "/projects/attiks.svg", alt: "ATTIKS studio website" },
            { src: "/projects/api-stack.svg", alt: "ATTIKS site build" },
          ],
        },
      ],
      stills: ["/projects/attiks.svg", "/projects/api-stack.svg"],
      links: [{ label: "Live Site", url: "https://attiks-fr.vercel.app/" }],
    },
  },
  {
    slug: "karteevo",
    client: "KARTEEVO",
    project: "Superstore & Admin",
    extra: "E-commerce",
    image: "/projects/karteevo.svg",
    thumb: "/projects/karteevo.svg",
    cat: ["production"],
    highlight: true,
    vimeo: null,
    details: {
      relevance:
        "An all-category online superstore with cart, checkout and weekly reward mechanics, paired with an admin dashboard for catalogue, orders and inventory management.",
      services: [
        [
          "E-commerce Storefront",
          "Cart & Checkout Flow",
          "Admin Dashboard",
          "Catalogue & Order Management",
        ],
      ],
      credits: [
        [
          "Role Full-Stack Developer — Mohamed Jasil",
          "Frontend React · Next.js · Tailwind CSS",
          "Backend Node.js · REST APIs",
        ],
        ["Database PostgreSQL", "Live karteevo.com"],
      ],
      slides: [
        {
          type: "stills",
          images: [
            { src: "/projects/karteevo.svg", alt: "Karteevo storefront" },
            { src: "/projects/api-stack.svg", alt: "Karteevo commerce stack" },
          ],
        },
      ],
      stills: ["/projects/karteevo.svg", "/projects/api-stack.svg"],
      links: [
        { label: "Live Store", url: "https://www.karteevo.com/" },
        {
          label: "Admin Dashboard",
          url: "https://karteevoadmin.vercel.app/dashboard-login",
        },
      ],
    },
  },
  {
    slug: "moryella",
    client: "MORYELLE BEAUTÉ",
    project: "Beauty Store & Admin",
    extra: "E-commerce",
    image: "/projects/moryella.svg",
    thumb: "/projects/moryella.svg",
    cat: ["production", "creative"],
    highlight: true,
    vimeo: null,
    details: {
      relevance:
        "A luxury beauty and cosmetics storefront — skincare, couture cosmetics, fragrance and wellness collections — with a companion admin panel for products, orders and content.",
      services: [
        [
          "Luxury Storefront Design",
          "Product & Collection Pages",
          "Admin Dashboard",
          "Order Management",
        ],
      ],
      credits: [
        [
          "Role Full-Stack Developer — Mohamed Jasil",
          "Frontend React · Next.js · Tailwind CSS",
          "Backend Node.js · REST APIs",
        ],
        ["Database PostgreSQL", "Live moryella.vercel.app"],
      ],
      slides: [
        {
          type: "stills",
          images: [
            { src: "/projects/moryella.svg", alt: "Moryelle Beauté storefront" },
            { src: "/projects/api-stack.svg", alt: "Moryelle admin system" },
          ],
        },
      ],
      stills: ["/projects/moryella.svg", "/projects/api-stack.svg"],
      links: [
        { label: "Live Store", url: "https://moryella.vercel.app/" },
        { label: "Admin Panel", url: "https://moryella-admin.vercel.app/" },
      ],
    },
  },
];

export const ASA_ABOUT_SECTIONS = [
  {
    label: "About Me",
    parts: [
      {
        type: "text" as const,
        value:
          "I'm Mohamed Jasil, a software developer based in Kerala, India. ",
      },
      {
        type: "note" as const,
        line1: "[Full-Stack Development",
        line2: "Web · APIs · AI Tools]",
      },
      {
        type: "text" as const,
        value:
          " I enjoy turning ideas into practical digital solutions. My work focuses on full-stack development, web applications, responsive interfaces, and backend systems.",
      },
    ],
    items: null,
  },
  {
    label: "Focus & AI",
    parts: [
      {
        type: "text" as const,
        value:
          "Beyond development, I'm interested in AI, machine learning, AI-powered video creation, and exploring emerging technologies. I believe in continuous learning, solving real-world problems, and building products that make a difference.",
      },
    ],
    items: null,
  },
  {
    label: "Experience",
    parts: [
      {
        type: "text" as const,
        value:
          "Software Developer at Willowy Infotech — Calicut, Kerala. Working on full-stack applications, web architecture, API integrations, database systems, and production-ready digital solutions.",
      },
    ],
    items: null,
  },
  {
    label: "Services",
    parts: [
      {
        type: "text" as const,
        value:
          "End-to-end engineering and creative technical capabilities across modern web stacks and AI-powered production.",
      },
    ],
    items: [
      {
        num: "01",
        title: "Web & E-commerce Development.",
        text: "Modern, responsive business websites and complete online stores with product management, variants, inventory, cart, checkout, and payment integration.",
      },
      {
        num: "02",
        title: "Full-Stack & API Development.",
        text: "Complete frontend and backend solutions powered by React, Next.js, TypeScript, Node.js, Express.js, secure REST APIs, MongoDB, MySQL, and PostgreSQL.",
      },
      {
        num: "03",
        title: "AI-Powered Creative Content.",
        text: "Exploring AI tools and AI-assisted video and visual content creation alongside modern web applications to bring ideas to life cleanly.",
      },
    ],
  },
];

export const ASA_CONTACT_DATA = {
  headline: "Have an idea or project in mind?",
  subline: "Let's connect and build something meaningful together.",
  experienceSummary: "Software Developer · Willowy Infotech",
  location: "Calicut, Kerala, India",
  githubUrl: "https://github.com/0xjasil",
  linkedinUrl: "https://linkedin.com/in/mjasil",
  portfolioUrl: "https://mjasilof.vercel.app",
  email: "contact@mjasil.vercel.app",
  phone: "Calicut, Kerala, India",
  phoneHref: "https://mjasilof.vercel.app",
  addressLine1: "github.com/0xjasil",
  addressLine2: "linkedin.com/in/mjasil",
  instagram: "0xjasil",
  services: [
    "Web Development — Modern, responsive websites.",
    "Full-Stack Development — Complete frontend and backend solutions.",
    "API Development — Secure and scalable REST APIs.",
    "E-commerce Development — Online stores and shopping experiences.",
    "AI-Powered Creative Content — AI-assisted video and visual content creation.",
  ],
  team: [
    {
      role: "Experience",
      name: "Software Developer · Willowy Infotech, Calicut, Kerala",
    },
    { role: "Frontend", name: "React, Next.js, Vite, JavaScript, TypeScript" },
    { role: "Backend", name: "Node.js, Express.js, REST APIs" },
    { role: "Database", name: "MongoDB, MySQL, PostgreSQL" },
    { role: "Styling", name: "Tailwind CSS, Material UI" },
    { role: "Tools", name: "Git, GitHub, Postman" },
    { role: "Other", name: "AI Tools, AI Video Creation" },
  ],
};

export const ASA_LORE_CARDS: SeedLoreCard[] = [
  {
    n: 1,
    title: "MOODEST — Abaya E-Commerce Platform Architecture",
    src: "/projects/moodest.svg",
    w: 1600,
    h: 1000,
  },
  {
    n: 2,
    title: "Architecture Next LMS — Courses & Student Workflows",
    src: "https://res.cloudinary.com/smyenhjq/image/upload/v1796137033/mjasil-portfolio/projects/rhna4vbwtfxwdlsxcbkl.jpg",
    w: 497,
    h: 1024,
  },
  {
    n: 3,
    title: "Marathon Management Portal — Registrations & Event Operations",
    src: "/projects/marathon.svg",
    w: 1600,
    h: 1000,
  },
  {
    n: 4,
    title: "Business & Corporate Websites — Responsive Grid Craft",
    src: "/projects/corporate.svg",
    w: 1600,
    h: 1000,
  },
  {
    n: 5,
    title: "AI-Powered Creative Content & Video Exploration",
    src: "/projects/ai-video.svg",
    w: 1200,
    h: 1500,
  },
  {
    n: 6,
    title: "Full-Stack Engineering @ Willowy Infotech, Calicut",
    src: "/projects/api-stack.svg",
    w: 1400,
    h: 1000,
  },
];
