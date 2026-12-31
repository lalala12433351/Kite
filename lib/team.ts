import fs from 'fs';
import path from 'path';
import { dataDir } from '@/lib/content';
import { atomicWriteJson } from '@/lib/safeJsonStore';

export type TeamGroup = 'leadership' | 'staff';

export type TeamMember = {
  id: string;
  group: TeamGroup;
  name: string;
  position: string;
  bio: string;
  /** Shown on leadership cards only */
  email: string;
  /** Site path (/images/…, /uploads/team/…) or full URL; blank shows the initial */
  image: string;
};

export type TeamContent = {
  heroHighlight: string;
  heroTitle: string;
  heroSubtitle: string;
  heroDescription: string;
  leadershipHeading: string;
  /** Blank hides the heading */
  staffHeading: string;
  ctaText: string;
};

/** Members are listed in display order within each group. */
export type TeamData = { content: TeamContent; members: TeamMember[] };

const FILE = path.join(dataDir, 'team.json');

/** Used until the team is first saved from the superadmin. */
export const DEFAULT_TEAM: TeamData = {
  content: {
    heroHighlight: 'The Crew',
    heroTitle: 'Behind Kite',
    heroSubtitle:
      'At Kite, our team is a blend of seasoned aviation professionals, skilled trainers, and passionate mentors who share one mission – to shape the next generation of aviation and hospitality leaders.',
    heroDescription:
      'With years of industry experience and a commitment to excellence, our faculty brings real-world insights into every training session, ensuring our students gain not just knowledge, but the confidence and skills to excel.',
    leadershipHeading: 'Leadership Team',
    staffHeading: '',
    ctaText: 'Meet More of Our Crowd',
  },
  members: [
    {
      id: 't-jyothish-ramachandran',
      group: 'leadership',
      name: 'Jyothish Ramachandran',
      position: 'Managing Director (MD)',
      bio: 'Leads Kite with vision, expertise, and a passion for shaping future aviation and hospitality leaders.',
      email: 'md@kiteaviation.in',
      image: '/images/jyothish_ramachandran.png',
    },
    {
      id: 't-jabir-c',
      group: 'leadership',
      name: 'Jabir C',
      position: 'Chief Executive Officer (CEO)',
      bio: 'Leads Kite with vision and a passion for excellence.',
      email: 'ceo@kiteaviation.in',
      image: '/images/jabir-c.png',
    },
    {
      id: 't-faisal-c',
      group: 'leadership',
      name: 'Faisal C',
      position: 'Chief Operating Officer (COO)',
      bio: 'Transforms vision into action, ensuring every department operates with precision and purpose.',
      email: 'coo@kiteaviation.in',
      image: '/images/fisal.png',
    },
    {
      id: 't-sugesh-raghavan',
      group: 'leadership',
      name: 'Sugesh Raghavan',
      position: 'Chief Technology Officer (CTO)',
      bio: "Leads Kite's technology innovations to enhance training and operational excellence.",
      email: 'cto@kiteaviation.in',
      image: '/images/sugesh.png',
    },
    {
      id: 't-syeda-samrin-shams',
      group: 'staff',
      name: 'Syeda Samrin Shams',
      position: 'Head of Department (HOD)',
      bio: 'Leads the department with expertise, ensuring excellence in training and student success.',
      email: 'hod@kiteaviation.in',
      image: '/images/shamrin.png',
    },
    {
      id: 't-anasuya-menon',
      group: 'staff',
      name: 'Anasuya Menon',
      position: 'Trainer',
      bio: 'With 10+ years of expertise, I build confidence, communication, and grooming skills that prepare learners for professional success.',
      email: '',
      image: '/images/anasuya.png',
    },
    {
      id: 't-debashrita-das',
      group: 'staff',
      name: 'Debashrita Das',
      position: 'Trainer',
      bio: 'Ex-Cabin Crew turned Trainer, bringing global service excellence, grooming expertise, and soft skills mastery into the classroom.',
      email: '',
      image: '/images/debashritadas.png',
    },
    {
      id: 't-arun-kurumbaya',
      group: 'staff',
      name: 'Arun Kurumbaya',
      position: 'Trainer',
      bio: 'Brings extensive experience to training, combining real-world insights, interactive methods, and mentorship to build student confidence and career readiness.',
      email: '',
      image: '/images/arun.png',
    },
    {
      id: 't-leo-lawrence',
      group: 'staff',
      name: 'Leo Lawrence',
      position: 'Trainer',
      bio: 'Passionate English teacher in language, literature, and ESL, advocating "Language Acquisition over Language Learning." Skilled in TESOL, literary analysis, and tech-based teaching to engage students.',
      email: '',
      image: '/images/leo.png',
    },
  ],
};

function text(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeContent(raw: unknown): TeamContent {
  const source = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const content = { ...DEFAULT_TEAM.content };
  for (const key of Object.keys(content) as (keyof TeamContent)[]) {
    // A saved blank is kept, so text can be removed from the page.
    if (typeof source[key] === 'string') content[key] = text(source[key]);
  }
  return content;
}

function normalizeMember(raw: unknown, index: number): TeamMember {
  const item = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    id: text(item.id) || `t-${index + 1}`,
    group: item.group === 'leadership' ? 'leadership' : 'staff',
    name: text(item.name),
    position: text(item.position),
    bio: text(item.bio),
    email: text(item.email),
    image: text(item.image),
  };
}

export function readTeam(): TeamData {
  if (!fs.existsSync(FILE)) return DEFAULT_TEAM;
  try {
    const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    if (!Array.isArray(raw?.members)) throw new Error('members list is missing');
    return { content: normalizeContent(raw.content), members: raw.members.map(normalizeMember) };
  } catch (error) {
    console.error('[team] Could not read team.json, showing the default team.', error);
    return DEFAULT_TEAM;
  }
}

/** Validate and save. Throws with a message meant for the admin. */
export function writeTeam(input: { content?: unknown; members?: unknown }): TeamData {
  if (!Array.isArray(input?.members) || input.members.length === 0) {
    throw new Error('Keep at least one team member. Nothing was saved.');
  }

  const members = input.members.map(normalizeMember);
  const ids = new Set<string>();
  members.forEach((member, index) => {
    const who = member.name || `Member ${index + 1}`;
    if (!member.name) throw new Error('Every team member needs a name.');
    if (!member.position) throw new Error(`${who} needs a position.`);
    if (member.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(member.email)) {
      throw new Error(`${who} has an invalid email address.`);
    }
    if (member.image && !/^(\/(?!\/)|https?:\/\/)/i.test(member.image)) {
      throw new Error(`${who} has an invalid photo address.`);
    }
    if (ids.has(member.id)) throw new Error('Two team members share the same id. Reload and try again.');
    ids.add(member.id);
  });

  const data: TeamData = { content: normalizeContent(input.content), members };
  if (!data.content.heroHighlight && !data.content.heroTitle) throw new Error('The page needs a title.');
  atomicWriteJson(FILE, data);
  return data;
}
