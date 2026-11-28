// Professional content for the portfolio.
// Every fact here comes from the original site (hero, skills, experience,
// certificates, stats, reviews, contact). Do not add claims that are not
// backed by the original content.

export const profile = {
  name: "Shivam Raval",
  title: "Senior Android Developer",
  shortTitle: "Sr. Android Developer",
  location: "Ahmedabad, India",
  email: "ravalshivam311222000@gmail.com",
  intro:
    "Innovative Android Developer with extensive experience in creating scalable, high-performance applications and a strong foundation in Kotlin, Java, and modern architectural patterns. Proven track record in enhancing application stability and user engagement. Eager to leverage expertise as a Sr. Android Developer to drive impactful software solutions.",
  /** Phrases from the intro that get emphasis in the UI. */
  introHighlights: [
    "Innovative Android Developer",
    "scalable, high-performance applications",
    "Kotlin, Java",
    "application stability",
    "user engagement",
    "Sr. Android Developer",
  ],
};

export const socials = [
  { label: "Email", href: `mailto:${profile.email}`, handle: profile.email },
  { label: "LinkedIn", href: "https://linkedin.com/in/theshiv", handle: "in/theshiv" },
  { label: "GitHub", href: "https://github.com/Shivam-31122000", handle: "Shivam-31122000" },
];

export interface Skill {
  name: string;
  /** What the technology is (neutral definition). */
  what: string;
  /** Where it shows up in Shivam's own work, from the original site. */
  usage: string;
}

export interface SkillGroup {
  id: string;
  num: string;
  title: string;
  summary: string;
  color: string;
  skills: Skill[];
}

export const skillGroups: SkillGroup[] = [
  {
    id: "core",
    num: "01",
    title: "Core Android",
    summary: "Kotlin, Java, Android SDK, Jetpack Compose, XML Layouts, Custom Views.",
    color: "#3ddc84",
    skills: [
      { name: "Kotlin", what: "Modern, concise language for Android.", usage: "A core strength called out in my introduction and used on Fancall." },
      { name: "Java", what: "The original Android language, still at the heart of many codebases.", usage: "A core strength called out in my introduction, alongside Kotlin." },
      { name: "Android SDK", what: "The platform APIs every Android app is built on.", usage: "The foundation of the 11 live Play Store apps in this portfolio." },
      { name: "Jetpack Compose", what: "Android's declarative UI toolkit.", usage: "Part of my Core Android stack." },
      { name: "XML Layouts", what: "The classic Android view system for building screens.", usage: "Part of my Core Android stack." },
      { name: "Custom Views", what: "Hand-built UI components beyond the standard widgets.", usage: "Part of my Core Android stack." },
    ],
  },
  {
    id: "architecture",
    num: "02",
    title: "Architecture",
    summary: "MVVM, Clean Architecture, Dagger/Hilt, Coroutines, Room DB, Retrofit.",
    color: "#60a5fa",
    skills: [
      { name: "MVVM", what: "Separates UI from state and business logic.", usage: "One of the architecture patterns I build with." },
      { name: "Clean Architecture", what: "Layered design that keeps domain logic independent.", usage: "One of the architecture patterns I build with." },
      { name: "Dagger / Hilt", what: "Compile-time dependency injection for Android.", usage: "Part of my architecture toolkit." },
      { name: "Coroutines", what: "Structured concurrency for asynchronous work in Kotlin.", usage: "Part of my architecture toolkit." },
      { name: "Room DB", what: "Jetpack's SQLite persistence layer.", usage: "Part of my architecture toolkit." },
      { name: "Retrofit", what: "Type-safe HTTP client for REST APIs.", usage: "Part of my architecture toolkit." },
    ],
  },
  {
    id: "integrations",
    num: "03",
    title: "Integrations",
    summary: "Agora (Video/Voice), Socket.IO (Real-time), Meta Integration, Firebase.",
    color: "#c084fc",
    skills: [
      { name: "Agora", what: "Real-time video and voice SDK.", usage: "Architected Agora-based 1:1 video/voice calls at Fancall." },
      { name: "Socket.IO", what: "Real-time, bidirectional messaging.", usage: "Powered real-time chat at Fancall." },
      { name: "Meta Integration", what: "Facebook and Instagram SDKs.", usage: "Integrated Meta (FB/IG) login at Fancall." },
      { name: "Firebase", what: "Google's app platform: messaging, analytics and more.", usage: "Integrated FCM and Analytics at Fancall." },
      { name: "Google Vision API", what: "Image and document understanding from Google Cloud.", usage: "Built an integrated document scanner at Solution Analysts." },
      { name: "MSG91", what: "Messaging and OTP service.", usage: "Part of the Fancall project stack." },
    ],
  },
];

export interface Experience {
  role: string;
  period: string;
  company: string;
  location: string;
  link: string;
  summary?: string;
  points: string[];
}

/** Ordered newest first, as on the original site. */
export const experiences: Experience[] = [
  {
    role: "Sr. Software Engineer",
    period: "03/2026 – 06/2026",
    company: "Solution Analysts",
    location: "Ahmedabad, India",
    link: "https://www.solutionanalysts.com/",
    summary:
      "Spearheaded the development of a multinational automotive e-commerce platform for the Saudi Arabian market, facilitating seamless browsing and purchasing of both new showroom and second-hand vehicles.",
    points: [
      "Architected and integrated advanced AI-driven conversational chat support to enhance user engagement and provide real-time assistance.",
      "Implemented Google Vision API to enable a robust, integrated document scanner, digitizing and automating end-to-end paperwork processing.",
      "Ensured high-quality application performance and reliability while collaborating across cross-functional teams in a fast-paced environment.",
      "Delivered scalable digital solutions that modernized the vehicle purchasing journey and significantly streamlined administrative workflows.",
    ],
  },
  {
    role: "Software Engineer",
    period: "10/2025 – 02/2026",
    company: "Ivy Mobility",
    location: "Chennai, India",
    link: "https://www.ivymobility.com",
    summary:
      "In a fast-paced 2-month engagement at Ivy Mobility, a B2B SaaS company, I applied my Android development skills to a sophisticated enterprise application. This role provided me with hands-on experience in refining a mission-critical platform used daily by a global workforce, focusing on performance enhancements and UI polish.",
    points: [],
  },
  {
    role: "Sr. Android Developer",
    period: "02/2024 – 10/2025",
    company: "Fancall Private Limited",
    location: "Ahmedabad, India",
    link: "https://fancall.in",
    summary:
      "Led the complete technical development of the Fancall app, independently driving its growth to 195,000+ downloads and increasing app stability by 45%. Drove key integrations and features that defined the user experience and platform scalability.",
    points: [
      "Architected Agora-based 1:1 video/voice calls and a custom chat with in-app payments.",
      "Developed a first-of-its-kind Reel feature with swipe navigation and rich media controls.",
      "Integrated Meta (FB/IG) login, Socket.IO for real-time chat, and Firebase (FCM, Analytics).",
      "Implemented a custom event logging system to support targeted marketing campaigns.",
      "Boosted crash-free users from 55% to 99% through performance optimization and lifecycle management.",
    ],
  },
  {
    role: "Android Developer",
    period: "01/2022 – 01/2024",
    company: "Hyperlink Infosystem",
    location: "Ahmedabad, India",
    link: "https://www.hyperlinkinfosystem.com",
    points: [
      "Worked on multiple client-facing projects focusing on scalable and robust Android solutions.",
      "Collaborated within cross-functional teams to deliver high-quality applications.",
      "Managed client communication and ensured timely delivery.",
    ],
  },
  {
    role: "PHP Web Intern",
    period: "2020 – 2021",
    company: "Creart Solutions",
    location: "Ahmedabad, India",
    link: "https://www.creartsolutions.com/",
    points: ["Worked on PHP-based backend projects and conducted trending tech research."],
  },
];

/** Chronological order — the story ends at the most senior role. */
export const journey: Experience[] = [...experiences].reverse();

export interface Certificate {
  id: string;
  title: string;
  issuer?: string;
  link: string;
}

export const certificates: Certificate[] = [
  { id: "01", title: "Introduction to Data Science in Python", issuer: "University of Michigan", link: "https://coursera.org/share/dbea0b2205e7f475823bbdbfa3e61979" },
  { id: "02", title: "Software Development Processes and Methodologies", issuer: "University of Minnesota", link: "https://coursera.org/share/21052a6ca1f63baa9fda9e5997de284e" },
  { id: "03", title: "Algorithmic Toolbox", issuer: "University of California San Diego", link: "https://coursera.org/share/ac0a675a87dda454ec6754a0008e1a1b" },
  { id: "04", title: "The Bits and Bytes of Computer Networking", issuer: "Google", link: "https://coursera.org/share/aee258c4e6d7b1b53d7751e4c660a1e8" },
  { id: "05", title: "Programming for Everybody (Getting Started with Python)", issuer: "University of Michigan", link: "https://coursera.org/share/a6e04699af2ea4308861341403360eb9" },
  { id: "06", title: "Be10x AI Workshop 2026", link: "https://certx.in/certificate/0270772f-3809-4400-b29b-1e1c61cd0997944097" },
];

/** Headline numbers from the experience section of the original site. */
export const milestones = [
  { value: 195000, suffix: "+", label: "Fancall downloads", note: "Grown under my technical lead" },
  { value: 99, suffix: "%", label: "Crash-free users", note: "Up from 55% at Fancall" },
  { value: 45, suffix: "%", label: "Stability increase", note: "Fancall app stability" },
  { value: 11, suffix: "", label: "Live Play Store apps", note: "Featured in this portfolio" },
];

/** Counters from the original stats ribbon. */
export const stats = [
  { label: "Projects Completed", value: "50+" },
  { label: "Happy Clients", value: "30+" },
  { label: "Years Experience", value: "5+" },
  { label: "Lines of Code", value: "100k+" },
  { label: "Coffee Cups", value: "1000+" },
];

/** Client reviews, carried over unchanged from the original site. */
export const reviews = [
  { name: "Aarav Sharma", role: "Client, Fancall Private Limited", content: "Shivam led the complete technical development of our platform, scaling it to 195,000+ users. The performance improvements and Agora integrations were absolutely world-class.", rating: 5 },
  { name: "Omar Al-Fayed", role: "Client, SAMACO Motors", content: "We needed a premium digital showroom reflecting our luxury vehicle line. Shivam delivered an exceptionally sleek application, seamlessly handling test drives and service bookings.", rating: 5 },
  { name: "Sami Haddad", role: "Client, PAC Automotive", content: "An outstanding experience. Through his expertise, we digitized our vehicle purchasing journey and revolutionized our administrative workflows with flawless AI support.", rating: 4.5 },
  { name: "Tariq Mansour", role: "Client, BMW Egypt", content: "A premium brand demands a premium digital interface. Shivam developed highly robust systems for BMW Egypt that perfectly aligned with our international brand guidelines.", rating: 5 },
  { name: "Youssef Ibrahim", role: "Client, MINI Egypt", content: "We wanted a modern, fast, and energetic app. The digital interaction he delivered for MINI is exactly what we needed to retain our vibrant customer base.", rating: 4.5 },
  { name: "Zainab Al-Hassan", role: "Client, Meet & Greet Service", content: "Our VIP airport concierge platform requires extreme reliability and speed. The application architecture Shivam built was smooth, stable, and highly professional.", rating: 5 },
  { name: "Khalid Bin Salman", role: "Client, Al Mana Automotive", content: "Exceptional attention to detail. Managing our showroom catalog and roadside assistance tracking in one unified mobile app was executed brilliantly.", rating: 4.5 },
  { name: "Rami Khoury", role: "Client, BNK Automotive", content: "The level of engineering and clean UI implementation was highly impressive. Outstanding cross-functional collaboration and extremely fast delivery times.", rating: 4.5 },
  { name: "Hassan El-Sayed", role: "Client, Ezz Elarab", content: "Our users love the smooth transitions and reliable push notifications. Shivam optimized our platform to be extremely lightweight and crash-free.", rating: 5 },
  { name: "Faisal Alesayi", role: "Client, Alesayi Motors", content: "From the virtual showroom integrations to real-time chat APIs, the architectural knowledge provided here modernized our entire sales pipeline.", rating: 5 },
  { name: "Nabil Tawfiq", role: "Client, SNA (Natco)", content: "Top-tier Android networking and application state management. The app is incredibly resilient, saving us hundreds of hours in customer support.", rating: 4.5 },
];
