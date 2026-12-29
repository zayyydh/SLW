export type ApproachItem = {
  id: string;
  number: string;
  title: string;
  description: string;
};

export type ProjectItem = {
  id: string;
  number: string;
  title: string;
  description: string;
  visual: string;
};

export type Person = {
  id: string;
  name: string;
  role: string;
  image: string;
  group: 'leader' | 'team';
};

/**
 * Single source of truth for company copy and profile metadata.
 * Keep all supplied wording unchanged when editing this file.
 */
export const company = {
  name: 'SynoraAI Labs',
  tagline: 'Synergies Amplified',
  logo: '/assets/brand/synora-transparent.png',
  logoMark: '/assets/brand/synora-mark.png',
  intro: 'We are SynoraAI Labs.',
  description:
    'A deep-tech startup that builds intelligent solutions for the industries that keep the world running. From healthcare to education, logistics to food processing, wildlife to the ecosystems that sustain us we build for the sectors that matter most and move the least.',
  founding:
    'Founded at BIT Campus by a group of alumni and academicians.',
  intersection:
    'We exist at the intersection of AI, IoT, and emerging technology, working with industries that are ready for transformation or are in need of one.',
};

export const approach: ApproachItem[] = [
  {
    id: 'explore',
    number: '01',
    title: 'Explore',
    description: "Get to emerging technology before it becomes someone else's mainstream.",
  },
  {
    id: 'challenge',
    number: '02',
    title: 'Challenge',
    description: "Ask the questions that haven't been asked. That is where progress begins.",
  },
  {
    id: 'build',
    number: '03',
    title: 'Build',
    description: 'Craft solutions that are scalable, resilient, and built to outlast the problem.',
  },
  {
    id: 'impact',
    number: '04',
    title: 'Impact',
    description: 'Ensure every solution we build creates real-world change.',
  },
];

export const projects: ProjectItem[] = [
  {
    id: 'education',
    number: '01',
    title: 'Education',
    description:
      'Institutions run on connections. We build platforms that make learning environments smarter, more collaborative, and genuinely responsive to the people inside them.',
    visual: 'education',
  },
  {
    id: 'logistics',
    number: '02',
    title: 'Logistics & Operations',
    description:
      'Building systems that bring real-time clarity to supply chains, field operations, and complex workflows removing friction without removing control.',
    visual: 'logistics',
  },
  {
    id: 'healthcare',
    number: '03',
    title: 'Healthcare Technology',
    description:
      'Technology that belongs at the point of care. We close the gap between what medicine knows and what the right person sees at the right moment.',
    visual: 'healthcare',
  },
  {
    id: 'security',
    number: '04',
    title: 'Security & Surveillance',
    description:
      'Intelligent systems that move security from reactive to predictive. We build sensor-driven protection that watches, understands, and responds before a threat becomes reality.',
    visual: 'security',
  },
];

export const leaders: Person[] = [
  {
    id: 'sanjay-wasade',
    name: 'Mr. Sanjay Wasade',
    role: 'Founder · Experienced working with companies including Accenture and IBM · NYU Stern and BITS Pilani alumnus',
    image: '/assets/people/leaders/sanjay-wasade.png',
    group: 'leader',
  },
  {
    id: 'satyanarayana-chanagala',
    name: 'Dr. Satyanarayana Chanagala',
    role: 'Academician, researcher, and entrepreneur with 29+ years in Electronics Engineering · Alumni of IITK, Multiple patents registered and granted by the Government of India.',
    image: '/assets/people/leaders/satyanarayana-chanagala.png',
    group: 'leader',
  },
  {
    id: 'padmanabhan-seshaiyer',
    name: 'Dr. Padmanabhan Seshaiyer',
    role: 'Strategic Advisor · 35+ years in computational mathematics and STEM · Program Director · Academic Leader · Social Entrepreneur · US',
    image: '/assets/people/leaders/padmanabhan-seshaiyer.png',
    group: 'leader',
  },
  {
    id: 'lovely-sharma',
    name: 'Mr. Lovely Sharma',
    role: 'AI-Enabled Full Stack Engineer · IoT Systems Expert · Have built large number of software applications · DevOps/ MLOps',
    image: '/assets/people/leaders/lovely-sharma.png',
    group: 'leader',
  },
];

export const team: Person[] = [
  {
    id: 'piyush-gupta',
    name: 'Piyush Gupta',
    role: 'Full Stack · IoT · Embedded · MERN',
    image: '/assets/people/team/piyush-gupta.png',
    group: 'team',
  },
  {
    id: 'sarbani-sinha',
    name: 'Sarbani Sinha',
    role: 'UI/UX · Figma · Design Systems',
    image: '/assets/people/team/sarbani-sinha.png',
    group: 'team',
  },
  {
    id: 'aniket-bahuriya',
    name: 'Aniket Bahuriya',
    role: 'Full Stack Developer · Python Engineer',
    image: '/assets/people/team/aniket-bahuriya.png',
    group: 'team',
  },
  {
    id: 'soheb-ansari',
    name: 'Soheb Ansari',
    role: 'React · Django · Python · SQL',
    image: '/assets/people/team/soheb-ansari.png',
    group: 'team',
  },
  {
    id: 'pragati-dehankar',
    name: 'Pragati Dehankar',
    role: 'Frontend · React.js · Next.js',
    image: '/assets/people/team/pragati-dehankar.png',
    group: 'team',
  },
];

export const contact = {
  emails: ['synoralabs@gmail.com', 'swasade@gmail.com'],
  phones: ['7893342245', '9823047225'],
};
