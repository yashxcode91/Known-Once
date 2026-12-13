import { useState } from 'react';
import { MessageSquareHeart } from 'lucide-react';

export function StudentSupportChatbot() {
  const [isOpen, setIsOpen] = useState(false);

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open student support assistant"
        className="fixed right-5 bottom-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-olive-700 px-4 py-3 text-xs font-semibold text-white shadow-[0_10px_28px_rgba(44,54,37,0.28)] transition-all hover:-translate-y-0.5 hover:bg-olive-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-olive-600 focus-visible:ring-offset-2 cursor-pointer"
      >
        <MessageSquareHeart className="h-4.5 w-4.5 shrink-0" />
        <span>Support chat</span>
      </button>
    );
  }

  return null;
}
