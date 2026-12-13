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
