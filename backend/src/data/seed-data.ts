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
    categories?: string[];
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
    image:
      "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804326/mjasil-portfolio/projects/m8a9clthyglmdhhdgtee.jpg",
    thumb:
      "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto,w_600,c_limit/v1796804326/mjasil-portfolio/projects/m8a9clthyglmdhhdgtee.jpg",
    cat: ["production", "creative"],
    highlight: true,
    vimeo: null,
    details: {
      categories: ["E-commerce Platforms", "Admin Panels & Dashboards"],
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
            {
              src: "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804326/mjasil-portfolio/projects/m8a9clthyglmdhhdgtee.jpg",
              alt: "Modest Studio — Storefront Hero",
            },
            {
              src: "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804327/mjasil-portfolio/stills/eythasgbgzbubrzevqsh.jpg",
              alt: "Modest Studio — Abaya Categories & New Arrivals",
            },
            {
              src: "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804327/mjasil-portfolio/stills/kgdqxk0co67pck5gbdqs.jpg",
              alt: "Modest Studio — Editorial Collection Grid",
            },
          ],
        },
      ],
      stills: [
        "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804326/mjasil-portfolio/projects/m8a9clthyglmdhhdgtee.jpg",
        "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804327/mjasil-portfolio/stills/eythasgbgzbubrzevqsh.jpg",
        "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804327/mjasil-portfolio/stills/kgdqxk0co67pck5gbdqs.jpg",
      ],
      links: [
        { label: "Live Store", url: "https://modest-eta.vercel.app/" },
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
      "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804310/mjasil-portfolio/projects/h0l5kr7f0d5apxycepra.jpg",
    thumb:
      "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto,w_600,c_limit/v1796804310/mjasil-portfolio/projects/h0l5kr7f0d5apxycepra.jpg",
    cat: ["production"],
    highlight: true,
    vimeo: null,
    details: {
      categories: [
        "Learning Management Systems (LMS)",
        "Full-Stack Web Applications",
        "Admin Panels & Dashboards",
      ],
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
              src: "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804310/mjasil-portfolio/projects/h0l5kr7f0d5apxycepra.jpg",
              alt: "Architecture Next — Courses & Hero",
            },
            {
              src: "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804310/mjasil-portfolio/stills/hzqrxvv0aa3vmytbntnt.jpg",
              alt: "Architecture Next — Curriculum Grid",
            },
            {
              src: "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804312/mjasil-portfolio/stills/coiplftqxmwvlaxnaexz.jpg",
              alt: "Architecture Next — AI Design Workshops",
            },
          ],
        },
      ],
      stills: [
        "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804310/mjasil-portfolio/projects/h0l5kr7f0d5apxycepra.jpg",
        "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804310/mjasil-portfolio/stills/hzqrxvv0aa3vmytbntnt.jpg",
        "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804312/mjasil-portfolio/stills/coiplftqxmwvlaxnaexz.jpg",
      ],
      links: [
        { label: "Live Site", url: "https://www.architecturenext.in/courses" },
      ],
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
      categories: ["Event Management Platforms", "Full-Stack Web Applications"],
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
      categories: ["Static & Dynamic Websites", "Content Management Systems (CMS)"],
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
      categories: [
        "Inventory & Product Management Systems",
        "Admin Panels & Dashboards",
      ],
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
    image:
      "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804337/mjasil-portfolio/projects/sorwrkz3qrdg6rwxosob.jpg",
    thumb:
      "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto,w_600,c_limit/v1796804337/mjasil-portfolio/projects/sorwrkz3qrdg6rwxosob.jpg",
    cat: ["creative", "production"],
    highlight: true,
    vimeo: null,
    details: {
      categories: ["Static & Dynamic Websites", "Full-Stack Web Applications"],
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
            {
              src: "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804337/mjasil-portfolio/projects/sorwrkz3qrdg6rwxosob.jpg",
              alt: "ATTIKS Architecture — Hero Showcase",
            },
            {
              src: "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804337/mjasil-portfolio/stills/ug3ustt6ixfhqto4ca5h.jpg",
              alt: "ATTIKS Architecture — Studio Team",
            },
            {
              src: "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804337/mjasil-portfolio/stills/g3wqeolx2vzzj5hcitwl.jpg",
              alt: "ATTIKS Architecture — Residential & Client Reviews",
            },
          ],
        },
      ],
      stills: [
        "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804337/mjasil-portfolio/projects/sorwrkz3qrdg6rwxosob.jpg",
        "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804337/mjasil-portfolio/stills/ug3ustt6ixfhqto4ca5h.jpg",
        "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804337/mjasil-portfolio/stills/g3wqeolx2vzzj5hcitwl.jpg",
      ],
      links: [{ label: "Live Site", url: "https://attiks-fr.vercel.app/" }],
    },
  },
  {
    slug: "karteevo",
    client: "KARTEEVO",
    project: "Superstore & Admin",
    extra: "E-commerce",
    image:
      "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804335/mjasil-portfolio/projects/xyb2qz5chvlirvhghymf.jpg",
    thumb:
      "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto,w_600,c_limit/v1796804335/mjasil-portfolio/projects/xyb2qz5chvlirvhghymf.jpg",
    cat: ["production"],
    highlight: true,
    vimeo: null,
    details: {
      categories: [
        "E-commerce Platforms",
        "Admin Panels & Dashboards",
        "REST API Development & Integration",
      ],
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
            {
              src: "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804335/mjasil-portfolio/projects/xyb2qz5chvlirvhghymf.jpg",
              alt: "Karteevo — Superstore & Search Header",
            },
            {
              src: "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804335/mjasil-portfolio/stills/uwpl7q5tfy18ktmkz99w.jpg",
              alt: "Karteevo — Category Discovery & Favorites",
            },
            {
              src: "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804335/mjasil-portfolio/stills/u4p6ypjez0uho0kyqs41.jpg",
              alt: "Karteevo — Atelier Standard & Sweepstakes",
            },
          ],
        },
      ],
      stills: [
        "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804335/mjasil-portfolio/projects/xyb2qz5chvlirvhghymf.jpg",
        "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804335/mjasil-portfolio/stills/uwpl7q5tfy18ktmkz99w.jpg",
        "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804335/mjasil-portfolio/stills/u4p6ypjez0uho0kyqs41.jpg",
      ],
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
    image:
      "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804323/mjasil-portfolio/projects/yhshgpqw02dqnk1vdptg.jpg",
    thumb:
      "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto,w_600,c_limit/v1796804323/mjasil-portfolio/projects/yhshgpqw02dqnk1vdptg.jpg",
    cat: ["production", "creative"],
    highlight: true,
    vimeo: null,
    details: {
      categories: ["E-commerce Platforms", "Admin Panels & Dashboards"],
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
            {
              src: "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804323/mjasil-portfolio/projects/yhshgpqw02dqnk1vdptg.jpg",
              alt: "Moryelle Beauté — Luxury Storefront Hero",
            },
            {
              src: "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804323/mjasil-portfolio/stills/wmhtqj95ykvrcrxcrtle.jpg",
              alt: "Moryelle Beauté — Curated Categories",
            },
            {
              src: "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804324/mjasil-portfolio/stills/rnevfioqxrvv7fpg25mf.jpg",
              alt: "Moryelle Beauté — Skincare Catalog",
            },
          ],
        },
      ],
      stills: [
        "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804323/mjasil-portfolio/projects/yhshgpqw02dqnk1vdptg.jpg",
        "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804323/mjasil-portfolio/stills/wmhtqj95ykvrcrxcrtle.jpg",
        "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804324/mjasil-portfolio/stills/rnevfioqxrvv7fpg25mf.jpg",
      ],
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
    title: "E-Commerce Platform Architecture",
    src: "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804326/mjasil-portfolio/projects/m8a9clthyglmdhhdgtee.jpg",
    w: 1600,
    h: 1000,
  },
  {
    n: 2,
    title: "LMS — Courses & Student Workflows",
    src: "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796804310/mjasil-portfolio/projects/h0l5kr7f0d5apxycepra.jpg",
    w: 1600,
    h: 1000,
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
