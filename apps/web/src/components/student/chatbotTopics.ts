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
];
