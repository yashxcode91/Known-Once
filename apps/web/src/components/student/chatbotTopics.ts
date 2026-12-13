import {
  Accessibility,
  AlertCircle,
  BookOpen,
  CalendarPlus,
  Compass,
  GraduationCap,
  HeartHandshake,
  House,
  MessageSquareHeart,
  ShieldCheck,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

export interface ChatTopic {
  id: string;
  label: string;
  question: string;
  answer: string;
  actionLabel?: string;
  actionTo?: string;
  keywords: string[];
  icon: LucideIcon;
  urgent?: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  actionLabel?: string;
  actionTo?: string;
  urgent?: boolean;
  showQuickTopics?: boolean;
}

/** 12 hardcoded support topics displayed in a compact 3 x 4 selector. */
export const CHAT_TOPICS: ChatTopic[] = [
  {
    id: 'stressed',
    label: 'Stress / anxiety',
    question: 'Hi, I have a concern about feeling stressed and overwhelmed.',
    answer:
      'Thank you for sharing that. You do not have to manage this alone—you can start with our short wellbeing guides or send a confidential Mental Wellbeing request to the Counselling desk.',
    actionLabel: 'Request wellbeing support',
    actionTo: '/dashboard/student/requests?service=counselling-desk',
    keywords: ['stress', 'anxious', 'anxiety', 'overwhelm', 'sad', 'depress', 'lonely', 'sleep', 'mental', 'burnout', 'panic', 'worried'],
    icon: HeartHandshake,
  },
  {
    id: 'counselling',
    label: 'Book counselling',
    question: 'How do I book a counselling appointment?',
    answer:
      'You can book an in-person, video, or phone slot directly with the Counselling desk. Once booked, it appears under your upcoming appointments.',
    actionLabel: 'Book appointment',
    actionTo: '/dashboard/student/appointments?service=counselling-desk',
    keywords: ['counsel', 'therap', 'talk', 'session', 'book', 'appointment'],
    icon: CalendarPlus,
  },
  {
    id: 'track',
    label: 'Track request',
    question: 'I want to check or cancel my support request.',
    answer:
      'Open Support requests to view live statuses (Open, In review, Resolved, Cancelled) or cancel any open request.',
    actionLabel: 'View my requests',
    actionTo: '/dashboard/student/requests',
    keywords: ['track', 'status', 'progress', 'cancel', 'update'],
    icon: MessageSquareHeart,
  },
  {
    id: 'deadline',
    label: 'Deadlines',
    question: 'Hi, I have a concern about missing coursework deadlines.',
    answer:
      'Reaching out early gives you the most options. Academic mentoring can help coordinate extensions, mitigating circumstances, and workload plans.',
    actionLabel: 'Request academic help',
    actionTo: '/dashboard/student/requests?service=academic-mentoring',
    keywords: ['deadline', 'extension', 'late', 'missed', 'coursework', 'assignment', 'mitigating', 'fail'],
    icon: GraduationCap,
  },
  {
    id: 'mentoring',
    label: 'Study mentoring',
    question: 'Where can I find academic or peer mentoring?',
    answer:
      'Both Peer guidance and Academic mentoring offer 1-to-1 study planning and coursework support. You can check availability in the support directory.',
    actionLabel: 'Open directory',
    actionTo: '/dashboard/student/directory',
    keywords: ['mentor', 'study', 'peer', 'tutor', 'writing'],
    icon: BookOpen,
  },
  {
    id: 'accessibility',
    label: 'Exam support',
    question: 'Hi, I have a concern about exam adjustments or accessibility.',
    answer:
      'Our Disability & access team arranges extra exam time, quiet rooms, and assistive technology across your modules without making you repeat your story.',
    actionLabel: 'Book Disability & access',
    actionTo: '/dashboard/student/appointments?service=disability-access',
    keywords: ['exam', 'adjust', 'disab', 'access', 'extra time', 'assistive', 'neuro'],
    icon: Accessibility,
  },
  {
    id: 'funds',
    label: 'Emergency funds',
    question: 'Hi, I have an urgent financial hardship concern.',
    answer:
      'Financial support & hardship handles emergency bursaries and short-term grants confidentially. Submit a High or Urgent support request so they can respond quickly.',
    actionLabel: 'Request financial help',
    actionTo: '/dashboard/student/requests?service=financial-support',
    keywords: ['fund', 'money', 'hardship', 'bursary', 'grant', 'broke', 'tuition', 'stipend'],
    icon: Wallet,
  },
  {
    id: 'budget',
    label: 'Budget advice',
    question: 'Can someone help me with student budgeting?',
    answer:
      'Yes—you can book a private check-in with Financial support & hardship for term budgeting, fee plans, and funding signposting.',
    actionLabel: 'Book finance check-in',
    actionTo: '/dashboard/student/appointments?service=financial-support',
    keywords: ['budget', 'expense', 'finance', 'debt', 'bill', 'loan'],
    icon: Wallet,
  },
  {
    id: 'housing',
    label: 'Housing',
    question: 'Hi, I have a concern about my housing or accommodation.',
    answer:
      'Housing & accommodation helps with hall room transfers, roommate conflicts, and private tenancy contract advice.',
    actionLabel: 'Contact Housing team',
    actionTo: '/dashboard/student/requests?service=housing-accommodation',
    keywords: ['housing', 'room', 'rent', 'tenancy', 'landlord', 'dorm', 'accommodation', 'hall'],
    icon: House,
  },
  {
    id: 'privacy',
    label: 'Privacy & safety',
    question: 'Hi, I have a privacy concern about who sees my data.',
    answer:
      'Your requests and appointments are protected by server-verified authentication and RBAC. Only you and authorized support/admin staff can view them.',
    actionLabel: 'Manage my profile',
    actionTo: '/dashboard/student/profile',
    keywords: ['privacy', 'data', 'confidential', 'safe', 'security', 'profile', 'who sees', 'consent'],
    icon: ShieldCheck,
  },
  {
    id: 'urgent',
    label: 'Urgent help',
    question: 'I need urgent or crisis help right now.',
    answer:
      'This portal is not monitored for 24/7 emergencies. If you or anyone else is in immediate danger, please call campus security or local emergency services (999 / 112 / 911) right away.',
    actionLabel: 'Read urgent guidance',
    actionTo: '/dashboard/student/resources',
    keywords: ['urgent', 'emergency', 'crisis', 'danger', 'suicide', 'harm', '999', '911', '112'],
    icon: AlertCircle,
    urgent: true,
  },
  {
    id: 'directory',
    label: 'All services',
    question: 'What university support services are available?',
    answer:
      'You can browse all live support services in the directory, or submit a request with "No preference" and our team will route it to the right place.',
    actionLabel: 'Explore directory',
    actionTo: '/dashboard/student/directory',
    keywords: ['all', 'service', 'directory', 'resource', 'guide', 'option'],
    icon: Compass,
  },
];

export function createWelcomeMessage(firstName: string): ChatMessage {
  return {
    id: 'welcome',
    sender: 'bot',
    text: `Hi ${firstName}! Tell me your concern (for example, "Hi, I have a concern about stress, deadlines, or housing") or pick a topic below.`,
    showQuickTopics: true,
  };
}

export function matchHardcodedTopic(input: string): ChatTopic | null {
  const normalized = input.trim().toLowerCase();
  if (!normalized) return null;
  for (const topic of CHAT_TOPICS) {
    if (topic.keywords.some((kw) => normalized.includes(kw))) {
      return topic;
    }
  }
  return null;
}
