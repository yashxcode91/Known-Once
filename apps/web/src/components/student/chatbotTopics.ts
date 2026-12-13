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
];
