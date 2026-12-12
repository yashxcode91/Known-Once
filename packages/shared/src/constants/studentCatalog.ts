export const SUPPORT_REQUEST_CATEGORIES = [
  'MENTAL_WELLBEING',
  'ACADEMIC',
  'FINANCIAL',
  'ACCESSIBILITY',
  'HOUSING',
  'OTHER',
] as const;

export type SupportRequestCategory = (typeof SUPPORT_REQUEST_CATEGORIES)[number];

export const SUPPORT_REQUEST_STATUSES = [
  'OPEN',
  'IN_REVIEW',
  'RESOLVED',
  'CANCELLED',
] as const;

export type SupportRequestStatus = (typeof SUPPORT_REQUEST_STATUSES)[number];

export const SUPPORT_REQUEST_URGENCIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'] as const;

export type SupportRequestUrgency = (typeof SUPPORT_REQUEST_URGENCIES)[number];

export const APPOINTMENT_MODES = ['IN_PERSON', 'VIDEO', 'PHONE'] as const;

export type AppointmentMode = (typeof APPOINTMENT_MODES)[number];

export const APPOINTMENT_STATUSES = ['SCHEDULED', 'CANCELLED', 'COMPLETED'] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const CATEGORY_LABELS: Record<SupportRequestCategory, string> = {
  MENTAL_WELLBEING: 'Mental wellbeing',
  ACADEMIC: 'Academic support',
  FINANCIAL: 'Financial support',
  ACCESSIBILITY: 'Disability & access',
  HOUSING: 'Housing',
  OTHER: 'Other',
};

export const REQUEST_STATUS_LABELS: Record<SupportRequestStatus, string> = {
  OPEN: 'Open',
  IN_REVIEW: 'In review',
  RESOLVED: 'Resolved',
  CANCELLED: 'Cancelled',
};

export const URGENCY_LABELS: Record<SupportRequestUrgency, string> = {
  LOW: 'Low',
  NORMAL: 'Normal',
  HIGH: 'High',
  URGENT: 'Urgent',
};

export const APPOINTMENT_MODE_LABELS: Record<AppointmentMode, string> = {
  IN_PERSON: 'In person',
  VIDEO: 'Video call',
  PHONE: 'Phone',
};

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  SCHEDULED: 'Scheduled',
  CANCELLED: 'Cancelled',
  COMPLETED: 'Completed',
};

export interface SupportService {
  id: string;
  name: string;
  category: SupportRequestCategory;
  description: string;
  location: string;
  contact: string;
  /** Current utilisation as a percentage (0-100); preview data from the prototype. */
  capacityPercent: number;
}

export const SUPPORT_SERVICES: SupportService[] = [
  {
    id: 'counselling-desk',
    name: 'Counselling desk',
    category: 'MENTAL_WELLBEING',
    description:
      'Confidential one-to-one counselling and wellbeing check-ins with qualified university counsellors.',
    location: 'Student Wellbeing Centre, Room 104',
    contact: 'counselling@university.edu',
    capacityPercent: 92,
  },
  {
    id: 'peer-guidance',
    name: 'Peer guidance',
    category: 'MENTAL_WELLBEING',
    description:
      'Trained peer supporters for everyday study stress, homesickness, and settling into university life.',
    location: 'Library Atrium, Help Point',
    contact: 'peerguidance@university.edu',
    capacityPercent: 35,
  },
  {
    id: 'academic-mentoring',
    name: 'Academic mentoring',
    category: 'ACADEMIC',
    description:
      'Study skills, assignment planning, and academic adjustments agreed with your department tutor.',
    location: 'Teaching Block B, Mentoring Suite',
    contact: 'mentoring@university.edu',
    capacityPercent: 64,
  },
  {
    id: 'financial-support',
    name: 'Financial support & hardship',
    category: 'FINANCIAL',
    description:
      'Hardship grants, budgeting advice, and fee guidance handled by the student finance team.',
    location: 'Student Services, Ground Floor',
    contact: 'finance.support@university.edu',
    capacityPercent: 78,
  },
  {
    id: 'disability-access',
    name: 'Disability & access',
    category: 'ACCESSIBILITY',
    description:
      'Accessibility plans, assistive technology, and exam adjustment coordination.',
    location: 'Accessibility Hub, North Wing',
    contact: 'access@university.edu',
    capacityPercent: 58,
  },
  {
    id: 'housing-support',
    name: 'Housing & accommodation',
    category: 'HOUSING',
    description:
      'Accommodation advice, tenancy questions, and emergency housing referrals.',
    location: 'Residences Office, Student Village',
    contact: 'housing@university.edu',
    capacityPercent: 71,
  },
];

export interface GuidanceResource {
  id: string;
  title: string;
  category: SupportRequestCategory;
  summary: string;
  readMinutes: number;
  body: string[];
}

export const GUIDANCE_RESOURCES: GuidanceResource[] = [
  {
    id: 'managing-exam-stress',
    title: 'Managing exam stress',
    category: 'MENTAL_WELLBEING',
    summary: 'A calm, step-by-step plan for revision weeks: sleep, focus blocks, and when to ask for help.',
    readMinutes: 5,
    body: [
      'Break revision into short, timed focus blocks with regular breaks. Studying in 25–40 minute blocks is easier to sustain than long, unstructured sessions.',
      'Protect your sleep during exam season. A consistent wind-down routine helps memory consolidate and keeps anxiety manageable.',
      'If stress starts affecting sleep, appetite, or your ability to study for several days, book a check-in with the counselling desk or submit a support request — early support makes a real difference.',
    ],
  },
  {
    id: 'building-study-routine',
    title: 'Building a study routine that sticks',
    category: 'ACADEMIC',
    summary: 'Anchor lectures, tutorials, and independent study into a weekly rhythm you can actually keep.',
    readMinutes: 4,
    body: [
      'Start by mapping your fixed commitments: lectures, labs, and deadlines. Everything else fits around what is already scheduled.',
      'Give each module one short planning session per week. Decide the single most important task for that module and schedule it before anything else.',
      'Review your routine every fortnight with your academic mentor. Small adjustments early in term prevent deadline pile-ups later.',
    ],
  },
  {
    id: 'budget-basics-students',
    title: 'Budget basics for student life',
    category: 'FINANCIAL',
    summary: 'Track essentials first — rent, food, travel — then plan discretionary spending without guilt.',
    readMinutes: 4,
    body: [
      'List your non-negotiables first: rent, groceries, travel, and phone. Ring-fencing essentials removes most month-end surprises.',
      'Keep one simple spending log for two weeks. Most students find two or three subscriptions or habits they can trim without feeling deprived.',
      'If money worries are affecting your studies, contact the financial support team early. Hardship support exists precisely for unexpected costs.',
    ],
  },
  {
    id: 'requesting-accessibility-support',
    title: 'Requesting accessibility support',
    category: 'ACCESSIBILITY',
    summary: 'How accessibility plans work, what adjustments are available, and how to get one set up.',
    readMinutes: 5,
    body: [
      'An accessibility plan records the adjustments you need for learning and assessment — things like extended time, alternative formats, or assistive technology.',
      'You do not need a formal diagnosis to start a conversation. Contact the Disability & access team with what is difficult right now, and they will guide the next steps.',
      'Plans are reviewed with you each year, and your department receives only the adjustments they need to implement — your personal details stay with the access team.',
    ],
  },
  {
    id: 'settling-into-accommodation',
    title: 'Settling into university accommodation',
    category: 'HOUSING',
    summary: 'Practical steps for your first weeks: neighbours, shared spaces, and who to contact when issues arise.',
    readMinutes: 3,
    body: [
      'Agree simple shared-space expectations with flatmates early — kitchen rotas and quiet hours prevent most friction.',
      'Save the residences office number and your hall manager contact. Small maintenance issues fixed early rarely become big ones.',
      'Feeling homesick in your first weeks is normal. Peer guidance and hall events are good low-pressure ways to meet people.',
    ],
  },
  {
    id: 'talking-to-your-tutor',
    title: 'Talking to your tutor when things slip',
    category: 'ACADEMIC',
    summary: 'A short script for raising missed deadlines or falling behind before it becomes a crisis.',
    readMinutes: 3,
    body: [
      'Tutors hear about slipped deadlines often — an honest, early email is always better received than silence.',
      'Say what happened in one line, what you have done so far, and exactly what you are asking for. For example: two more days, or a meeting to plan catch-up work.',
      'If the situation involves your wellbeing, you can ask for help through this portal first and mention that support is already in place.',
    ],
  },
];

export function getSupportServiceById(serviceId: string): SupportService | undefined {
  return SUPPORT_SERVICES.find((service) => service.id === serviceId);
}
