import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { PrismaClient, type AppointmentMode, type AppointmentStatus, type SupportRequestStatus } from '@prisma/client';
import { SUPPORT_SERVICES, type SupportRequestCategory } from '../packages/shared/src/constants/studentCatalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();
const BCRYPT_ROUNDS = 12;

interface DepartmentSeed {
  name: string;
  code: string;
  category: SupportRequestCategory;
  description: string;
  location: string;
  leadName: string;
  leadEmail: string;
  capacityPercent: number;
}

const DEPARTMENTS: DepartmentSeed[] = [
  {
    name: 'Computer Science',
    code: 'CS',
    category: 'ACADEMIC',
    description: 'Academic mentoring, coursework stress coordination, and digital wellbeing support.',
    location: 'Turing Building, Level 2',
    leadName: 'Prof. Marcus Reid',
    leadEmail: 'marcus.reid@knownonce.edu',
    capacityPercent: 72,
  },
  {
    name: 'Engineering',
    code: 'ENG',
    category: 'ACADEMIC',
    description: 'Lab workload support, disability adjustments, and peer tutoring coordination.',
    location: 'Brunel Hall, Room 104',
    leadName: 'Dr. Elena Brooks',
    leadEmail: 'elena.brooks@knownonce.edu',
    capacityPercent: 64,
  },
  {
    name: 'Business & Management',
    code: 'BUS',
    category: 'FINANCIAL',
    description: 'Placement guidance, financial hardship signposting, and advisor check-ins.',
    location: 'Commerce Wing, Level 1',
    leadName: 'Priya Venkatesh',
    leadEmail: 'priya.venkatesh@knownonce.edu',
    capacityPercent: 55,
  },
  {
    name: 'Medicine & Health',
    code: 'MED',
    category: 'MENTAL_WELLBEING',
    description: 'Clinical placement wellbeing support, counselling liaison, and pastoral care.',
    location: 'Health Sciences Block, Floor 3',
    leadName: 'David Okafor',
    leadEmail: 'david.okafor@knownonce.edu',
    capacityPercent: 81,
  },
  {
    name: 'Law',
    code: 'LAW',
    category: 'HOUSING',
    description: 'Tenancy & housing advice, exam wellbeing support, and case coordination.',
    location: 'Founders Court, Room 210',
    leadName: 'Hannah Gallagher',
    leadEmail: 'hannah.gallagher@knownonce.edu',
    capacityPercent: 48,
  },
  {
    name: 'Arts & Humanities',
    code: 'ART',
    category: 'MENTAL_WELLBEING',
    description: 'Studio balance mentoring, pastoral check-ins, and creative workload support.',
    location: 'Old Quadrangle, Room 112',
    leadName: 'Dr. Maya Lin',
    leadEmail: 'maya.lin@knownonce.edu',
    capacityPercent: 61,
  },
  {
    name: 'Social Sciences',
    code: 'SOC',
    category: 'OTHER',
    description: 'Research fieldwork wellbeing, community inclusion, and advisor check-ins.',
    location: 'Babbage Hall, Level 3',
    leadName: 'Prof. Liam Carter',
    leadEmail: 'liam.carter@knownonce.edu',
    capacityPercent: 54,
  },
  {
    name: 'Natural Sciences',
    code: 'SCI',
    category: 'ACADEMIC',
    description: 'Laboratory timetable adjustments, tutor liaison, and exam resilience mentoring.',
    location: 'Faraday Lab, Suite 208',
    leadName: 'Dr. Kavita Nair',
    leadEmail: 'kavita.nair@knownonce.edu',
    capacityPercent: 67,
  },
  {
    name: 'Education & Teaching',
    code: 'EDU',
    category: 'ACADEMIC',
    description: 'School placement wellbeing, mentoring check-ins, and bursary signposting.',
    location: 'Pestalozzi Wing, Room 105',
    leadName: 'Sarah Thornton',
    leadEmail: 'sarah.thornton@knownonce.edu',
    capacityPercent: 52,
  },
  {
    name: 'Architecture & Design',
    code: 'ARC',
    category: 'ACCESSIBILITY',
    description: 'Critique stress guidance, studio ergonomics, and accessibility accommodations.',
    location: 'Studio Annex, Floor 2',
    leadName: 'Mateo Alvarez',
    leadEmail: 'mateo.alvarez@knownonce.edu',
    capacityPercent: 69,
  },
  {
    name: 'Psychology & Neuroscience',
    code: 'PSY',
    category: 'MENTAL_WELLBEING',
    description: 'Peer-assisted study care, counselling referrals, and assessment wellbeing.',
    location: 'Pavlov Building, Level 1',
    leadName: 'Dr. Nisha Patel',
    leadEmail: 'nisha.patel@knownonce.edu',
    capacityPercent: 76,
  },
  {
    name: 'Environmental & Earth Sciences',
    code: 'ENV',
    category: 'HOUSING',
    description: 'Field-trip wellbeing planning, bursary advice, and student living support.',
    location: 'Darwin Quadrangle, Suite 118',
    leadName: 'Dr. Owen Fletcher',
    leadEmail: 'owen.fletcher@knownonce.edu',
    capacityPercent: 57,
  },
];

const STAFF_SEEDS = [
  { fullName: 'Dr. Elena Brooks', email: 'elena.brooks@knownonce.edu', username: 'elena.brooks', password: 'Staff#201', deptCode: 'ENG' },
  { fullName: 'Prof. Marcus Reid', email: 'marcus.reid@knownonce.edu', username: 'marcus.reid', password: 'Staff#202', deptCode: 'CS' },
  { fullName: 'Priya Venkatesh', email: 'priya.venkatesh@knownonce.edu', username: 'priya.venkatesh', password: 'Staff#203', deptCode: 'BUS' },
  { fullName: 'David Okafor', email: 'david.okafor@knownonce.edu', username: 'david.okafor', password: 'Staff#204', deptCode: 'MED' },
  { fullName: 'Hannah Gallagher', email: 'hannah.gallagher@knownonce.edu', username: 'hannah.gallagher', password: 'Staff#205', deptCode: 'LAW' },
];

const STUDENT_NAMES_40 = [
  'Aarav Sharma', 'Ananya Patel', 'Rohan Verma', 'Diya Nair', 'Kabir Mehta',
  'Ishita Gupta', 'Vivaan Singh', 'Meera Krishnan', 'Aditya Joshi', 'Sanya Kapoor',
  'Arjun Reddy', 'Kavya Iyer', 'Siddharth Rao', 'Neha Kulkarni', 'Pranav Malhotra',
  'Riya Deshmukh', 'Devansh Agarwal', 'Pooja Chatterjee', 'Nikhil Bansal', 'Tanvi Sinha',
  'Karan Thakur', 'Shruti Menon', 'Harshvardhan Tiwari', 'Aditi Saxena', 'Manav Choudhary',
  'Sneha Mukherjee', 'Yuvraj Chauhan', 'Priya Nambiar', 'Varun Sengupta', 'Nandini Pillai',
  'Akash Mishra', 'Kritika Bhatia', 'Rahul Khanna', 'Simran Kaur', 'Omkar Gokhale',
  'Bhavya Hegde', 'Tushar Jain', 'Zoya Khan', 'Lakshay Arora', 'Maya Subramanian',
];

const FACULTIES = [
  'Computer Science',
  'Engineering',
  'Business & Management',
  'Medicine & Health',
  'Arts & Humanities',
  'Social Sciences',
  'Natural Sciences',
  'Law',
];

const EXTRA_DEPT_STUDENTS = [
  { fullName: 'Reyansh Kapoor', email: 'reyansh.kapoor.41@student.knownonce.edu', username: 'reyansh.kapoor.41', password: 'Student#141', studentIdentifier: 'STU-2026-141', department: 'Computer Science', yearOfStudy: 2 },
  { fullName: 'Aanya Desai', email: 'aanya.desai.42@student.knownonce.edu', username: 'aanya.desai.42', password: 'Student#142', studentIdentifier: 'STU-2026-142', department: 'Engineering', yearOfStudy: 3 },
  { fullName: 'Vihaan Bose', email: 'vihaan.bose.43@student.knownonce.edu', username: 'vihaan.bose.43', password: 'Student#143', studentIdentifier: 'STU-2026-143', department: 'Business & Management', yearOfStudy: 1 },
  { fullName: 'Suhana Parekh', email: 'suhana.parekh.44@student.knownonce.edu', username: 'suhana.parekh.44', password: 'Student#144', studentIdentifier: 'STU-2026-144', department: 'Medicine & Health', yearOfStudy: 4 },
  { fullName: 'Kabir Sethi', email: 'kabir.sethi.45@student.knownonce.edu', username: 'kabir.sethi.45', password: 'Student#145', studentIdentifier: 'STU-2026-145', department: 'Law', yearOfStudy: 2 },
];

const NEW_6_DEPT_STUDENT_NAMES: Array<{ department: string; names: string[] }> = [
  {
    department: 'Arts & Humanities',
    names: ['Ira Kulkarni', 'Samir Bhatt', 'Myra Chopra', 'Nakul Joshi', 'Tanya Seth', 'Yashika Bose', 'Rishi Oberoi', 'Chahat Verma'],
  },
  {
    department: 'Social Sciences',
    names: ['Eshan Malhotra', 'Palak Tandon', 'Raghav Dua', 'Komal Sood', 'Dhruv Puri', 'Srishti Vyas', 'Arnav Kohli', 'Mahi Rawat'],
  },
  {
    department: 'Natural Sciences',
    names: ['Pratham Grover', 'Anvi Gill', 'Siddhi Deshpande', 'Vedant Dixit', 'Jhanvi Mahajan', 'Aarush Bhardwaj', 'Kiara Saxena', 'Harshit Bedi'],
  },
  {
    department: 'Education & Teaching',
    names: ['Lavanya Rane', 'Tejas Salvi', 'Rhea Goswami', 'Advait Shinde', 'Niharika Parikh', 'Shaurya Goel', 'Trisha Datta', 'Parth Kukreja'],
  },
  {
    department: 'Architecture & Design',
    names: ['Ayaan Qureshi', 'Sanvi Lamba', 'Kunal Phadke', 'Mahika Soni', 'Devrat Chauhan', 'Alisha Talwar', 'Ojas Kamat', 'Vaishnavi Pillai'],
  },
  {
    department: 'Psychology & Neuroscience',
    names: ['Samarth Shetty', 'Ishani Sen', 'Pranjal Nayak', 'Vanya Kothari', 'Utkarsh Mishra', 'Adwita Hegde', 'Naman Mathur', 'Kriti Bhaskar'],
  },
  {
    department: 'Environmental & Earth Sciences',
    names: ['Mihir Gokhale', 'Tarini Rao', 'Zubin Tata', 'Charvi Bansal', 'Rehan Siddiqui', 'Apeksha Nair', 'Soham Patwardhan', 'Gauri Kulkarni'],
  },
];

const EXTRA_6_DEPT_STUDENTS = NEW_6_DEPT_STUDENT_NAMES.flatMap((group, deptIdx) =>
  group.names.map((fullName, memberIdx) => {
    const num = 146 + deptIdx * 8 + memberIdx;
    const slug = fullName.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.+|\.+$/g, '');
    return {
      fullName,
      email: `${slug}.${num}@student.knownonce.edu`,
      username: `${slug}.${num}`.slice(0, 30),
      password: `Student#${num}`,
      studentIdentifier: `STU-2026-${num}`,
      department: group.department,
      yearOfStudy: ((deptIdx + memberIdx) % 4) + 1,
    };
  }),
);

const REFERRAL_TEMPLATES: { category: SupportRequestCategory; title: string; description: string }[] = [
  { category: 'MENTAL_WELLBEING', title: 'Managing pre-exam anxiety and sleep routine', description: 'Looking for practical coping strategies and a short counsellor check-in ahead of finals.' },
  { category: 'MENTAL_WELLBEING', title: 'Adjustment stress during semester transition', description: 'Feeling overwhelmed balancing lab schedules and personal commitments; would appreciate guidance.' },
  { category: 'MENTAL_WELLBEING', title: 'Request for recurring wellbeing check-in', description: 'Would like to establish regular support sessions for ongoing stress management.' },
  { category: 'ACADEMIC', title: 'Coursework deadline planning and study skills', description: 'Seeking structured academic mentoring to organize upcoming thesis milestones.' },
  { category: 'ACADEMIC', title: 'Mitigating circumstances advice for missed seminar', description: 'Had a brief illness last week and need guidance on academic extension options.' },
  { category: 'ACADEMIC', title: 'Peer study group and writing clinic referral', description: 'Looking for support improving technical report structure and citations.' },
  { category: 'FINANCIAL', title: 'Short-term emergency hardship fund inquiry', description: 'Unexpected rent increase this term; seeking advice on university bursary eligibility.' },
  { category: 'FINANCIAL', title: 'Student budgeting and part-time stipend support', description: 'Would like an appointment with a financial wellbeing advisor to review monthly expenses.' },
  { category: 'ACCESSIBILITY', title: 'Exam room adjustments and extra time setup', description: 'Submitting updated documentation to arrange quiet-room accommodations for assessments.' },
  { category: 'ACCESSIBILITY', title: 'Assistive note-taking software access request', description: 'Need help setting up screen-reader and lecture transcription tools for modules.' },
  { category: 'HOUSING', title: 'Off-campus tenancy contract review', description: 'Need advice before renewing private accommodation lease with shared housemates.' },
  { category: 'HOUSING', title: 'Hall room transfer due to noise disruption', description: 'Requesting guidance on relocating to a quieter campus residence wing.' },
  { category: 'OTHER', title: 'General student support signposting request', description: 'Unsure which university service fits best; looking for initial triage direction.' },
];

const REFERRAL_STATUSES: SupportRequestStatus[] = [
  'OPEN', 'OPEN', 'OPEN', 'OPEN',
  'IN_REVIEW', 'IN_REVIEW', 'IN_REVIEW',
  'RESOLVED', 'RESOLVED', 'RESOLVED',
  'CANCELLED',
];
const URGENCIES = ['LOW', 'NORMAL', 'NORMAL', 'HIGH', 'URGENT'];
const CONTACTS = ['EMAIL', 'PHONE', 'IN_PERSON', null];

const APPOINTMENT_STATUSES: AppointmentStatus[] = [
  'SCHEDULED', 'SCHEDULED', 'SCHEDULED', 'SCHEDULED', 'SCHEDULED',
  'COMPLETED', 'COMPLETED', 'COMPLETED',
  'CANCELLED',
];
const APPOINTMENT_MODES: AppointmentMode[] = ['IN_PERSON', 'VIDEO', 'PHONE'];
const APPOINTMENT_NOTES = [
  'Initial consultation and care plan discussion',
  'Follow-up check-in on coping strategies',
  'Academic adjustment and deadline review',
  'Budgeting & emergency support guidance',
  null,
];

async function ensureUser(params: {
  fullName: string;
  email: string;
  username: string;
  password: string;
  role: 'ADMIN' | 'SUPPORT_STAFF' | 'STUDENT';
  departmentId?: string | null;
  studentProfile?: {
    studentIdentifier: string;
    department: string;
    yearOfStudy: number;
    departmentId: string | null;
  };
}) {
  const existing = await prisma.user.findUnique({
    where: { email: params.email },
    select: { id: true },
  });

  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: {
        role: params.role,
        isActive: true,
        emailVerified: true,
        ...(params.departmentId !== undefined ? { departmentId: params.departmentId } : {}),
        ...(params.studentProfile
          ? {
              studentProfile: {
                upsert: {
                  create: params.studentProfile,
                  update: {
                    department: params.studentProfile.department,
                    departmentId: params.studentProfile.departmentId,
                    yearOfStudy: params.studentProfile.yearOfStudy,
                  },
                },
              },
            }
          : {}),
      },
      select: { id: true, email: true },
    });
  }

  const passwordHash = await bcrypt.hash(params.password, BCRYPT_ROUNDS);
  return prisma.user.create({
    data: {
      fullName: params.fullName,
      email: params.email,
      username: params.username,
      passwordHash,
      role: params.role,
      isActive: true,
      emailVerified: true,
      departmentId: params.departmentId ?? null,
      ...(params.studentProfile ? { studentProfile: { create: params.studentProfile } } : {}),
    },
    select: { id: true, email: true },
  });
}

async function main() {
  // 1. Seed default support services without overwriting admin edits
  for (const [index, service] of SUPPORT_SERVICES.entries()) {
    await prisma.supportService.upsert({
      where: { slug: service.id },
      update: {},
      create: {
        slug: service.id,
        name: service.name,
        category: service.category,
        description: service.description,
        location: service.location,
        contact: service.contact,
        capacityPercent: service.capacityPercent,
        isActive: true,
        sortOrder: index,
      },
    });
  }

  // 2. Seed default Admin account (skip overwrite if already exists)
  const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim() || 'Admin#1234';
  await ensureUser({
    fullName: 'Known Once Admin',
    email: 'admin@knownonce.edu',
    username: 'admin',
    password: adminPassword,
    role: 'ADMIN',
  });

  // 3. Seed 5 university departments
  const deptByCode = new Map<string, string>();
  const deptByName = new Map<string, string>();
  for (const spec of DEPARTMENTS) {
    const dept = await prisma.department.upsert({
      where: { code: spec.code },
      update: {},
      create: {
        name: spec.name,
        code: spec.code,
        category: spec.category,
        description: spec.description,
        location: spec.location,
        leadName: spec.leadName,
        capacityPercent: spec.capacityPercent,
        isActive: true,
      },
    });
    deptByCode.set(dept.code, dept.id);
    deptByName.set(dept.name, dept.id);
  }

  // 4. Seed 5 support staff leads linked to their departments
  for (const staff of STAFF_SEEDS) {
    await ensureUser({
      fullName: staff.fullName,
      email: staff.email,
      username: staff.username,
      password: staff.password,
      role: 'SUPPORT_STAFF',
      departmentId: deptByCode.get(staff.deptCode) ?? null,
    });
  }

  // 5. Seed 45 students (6 linked to each of the 5 departments + 15 across additional faculties)
  const studentInputs = [
    ...STUDENT_NAMES_40.map((fullName, i) => {
      const num = String(i + 1).padStart(2, '0');
      const slug = fullName.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.+|\.+$/g, '');
      return {
        fullName,
        email: `${slug}.${num}@student.knownonce.edu`,
        username: `${slug}.${num}`.slice(0, 30),
        password: `Student#${101 + i}`,
        studentIdentifier: `STU-2026-${101 + i}`,
        department: FACULTIES[i % FACULTIES.length],
        yearOfStudy: (i % 4) + 1,
      };
    }),
    ...EXTRA_DEPT_STUDENTS,
    ...EXTRA_6_DEPT_STUDENTS,
  ];

  const studentIds: string[] = [];
  for (const s of studentInputs) {
    const created = await ensureUser({
      fullName: s.fullName,
      email: s.email,
      username: s.username,
      password: s.password,
      role: 'STUDENT',
      studentProfile: {
        studentIdentifier: s.studentIdentifier,
        department: s.department,
        yearOfStudy: s.yearOfStudy,
        departmentId: deptByName.get(s.department) ?? null,
      },
    });
    studentIds.push(created.id);
  }

  // 6. Seed 50 demo referrals on a fresh database
  const now = Date.now();
  if ((await prisma.supportRequest.count()) === 0) {
    const activeServices = await prisma.supportService.findMany({
      where: { isActive: true },
      select: { slug: true, name: true, category: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    const servicesByCategory = new Map<string, typeof activeServices>();
    for (const svc of activeServices) {
      const list = servicesByCategory.get(svc.category) ?? [];
      list.push(svc);
      servicesByCategory.set(svc.category, list);
    }

    for (let i = 0; i < 50; i++) {
      const id = `seed_req_${String(i + 1).padStart(2, '0')}`;
      const userId = studentIds[(i * 7) % studentIds.length];
      const template = REFERRAL_TEMPLATES[i % REFERRAL_TEMPLATES.length];
      const status = REFERRAL_STATUSES[i % REFERRAL_STATUSES.length];
      const urgency = URGENCIES[(i * 3) % URGENCIES.length];
      const preferredContact = CONTACTS[i % CONTACTS.length];

      let serviceId: string | null = null;
      if (i % 5 !== 0) {
        const matching = servicesByCategory.get(template.category);
        const pool = matching && matching.length > 0 ? matching : activeServices;
        if (pool.length > 0) serviceId = pool[i % pool.length].slug;
      }

      const daysAgo = (status === 'OPEN' || status === 'IN_REVIEW') && i % 3 === 0 ? 9 + (i % 12) : i % 21;
      const createdAt = new Date(now - daysAgo * 24 * 60 * 60 * 1000 - (i % 8) * 3600 * 1000);
      const resolvedAt =
        status === 'RESOLVED'
          ? new Date(Math.min(now - 60_000, createdAt.getTime() + (12 + (i % 96)) * 3600 * 1000))
          : null;

      await prisma.supportRequest.upsert({
        where: { id },
        update: {},
        create: {
          id,
          userId,
          title: `${template.title} (#${i + 1})`,
          description: template.description,
          category: template.category,
          serviceId,
          urgency,
          preferredContact,
          status,
          resolvedAt,
          createdAt,
        },
      });
    }
  }

  // 7. Seed 30 demo appointments on a fresh database
  if ((await prisma.appointment.count()) === 0) {
    const activeServices = await prisma.supportService.findMany({
      where: { isActive: true },
      select: { slug: true, name: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });

    if (activeServices.length > 0) {
      for (let i = 0; i < 30; i++) {
        const id = `seed_appt_${String(i + 1).padStart(2, '0')}`;
        const userId = studentIds[(i * 11) % studentIds.length];
        const service = activeServices[i % activeServices.length];
        const status = APPOINTMENT_STATUSES[i % APPOINTMENT_STATUSES.length];
        const mode = APPOINTMENT_MODES[i % APPOINTMENT_MODES.length];
        const notes = APPOINTMENT_NOTES[i % APPOINTMENT_NOTES.length];
        const scheduledAt =
          status === 'SCHEDULED'
            ? new Date(now + (i % 7 === 0 ? -1 : 1 + (i % 14)) * 24 * 60 * 60 * 1000 + ((i % 6) + 9) * 3600 * 1000)
            : new Date(now - (2 + (i % 18)) * 24 * 60 * 60 * 1000);

        await prisma.appointment.upsert({
          where: { id },
          update: {},
          create: {
            id,
            userId,
            serviceId: service.slug,
            serviceName: service.name,
            scheduledAt,
            mode,
            notes,
            status,
          },
        });
      }
    }
  }

  const [roleCounts, deptCount, serviceCount, reqCount, apptCount] = await Promise.all([
    prisma.user.groupBy({ by: ['role'], _count: { _all: true } }),
    prisma.department.count(),
    prisma.supportService.count(),
    prisma.supportRequest.count(),
    prisma.appointment.count(),
  ]);

  console.log('Seed complete:', { roleCounts, deptCount, serviceCount, reqCount, apptCount });
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
