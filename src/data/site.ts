// Single source of truth for personal details shown across the site.
export const site = {
  name: 'Anthony Thomas',
  url: 'https://anthonythomas.dev',
  role: 'Full-stack developer',
  tagline: 'Full-stack developer and University of Houston computer science graduate. I build TypeScript apps, and I put AI in them where it actually helps.',
  status: 'Open to entry-level SWE roles',
  email: 'anthonyethomas03@gmail.com',
  github: 'https://github.com/anth0n7',
  linkedin: 'https://linkedin.com/in/anthony-thomas-dev',
  resume: '/Anthony_Thomas_Resume.pdf',
  // The Anthony tape in the room.
  intro: 'I’m Anthony, a full-stack developer. I finished my B.S. in Computer Science at the University of Houston in May 2026, and I’m looking for my first role as a software engineer.',
  about: [
    {
      heading: 'What I like building',
      lines: [
        'Apps that go past basic CRUD and solve a problem I actually have. I work mostly in TypeScript, with React on the front and Node and PostgreSQL behind it.',
        'When I put AI in a product, I build guardrails around what the model returns, like stopping it from inventing skills on someone’s résumé.',
      ],
    },
    {
      heading: 'How I work',
      lines: ['I’m at my best debugging across the whole stack, and I write down why I made a decision, not just what I did.'],
    },
  ],
  skills: ['TypeScript', 'React', 'Node.js', 'Express', 'PostgreSQL', 'Next.js', 'SQLite', 'Tailwind CSS', 'Electron', 'Vitest', 'Claude API', 'Git'],
  education: {
    school: 'University of Houston',
    degree: 'B.S. in Computer Science',
    when: 'May 2026',
    gpa: '3.83',
    coursework: ['Software Engineering', 'Database Systems', 'Artificial Intelligence', 'Operating Systems', 'Computer Networks', 'Cybersecurity'],
  },
} as const;
