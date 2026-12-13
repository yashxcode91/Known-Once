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

  return (
    <section
      aria-label="Known Once support assistant"
      className="fixed right-4 bottom-4 z-50 flex h-[520px] max-h-[calc(100vh-2rem)] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-hairline bg-white shadow-[0_18px_48px_rgba(34,37,32,0.20)] sm:right-5 sm:bottom-5 sm:w-[390px]"
    >
      <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-olive-800 via-olive-700 to-olive-600 px-3.5 py-3 text-white">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15">
            <MessageSquareHeart className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold leading-tight">Known Once Assistant</p>
            <p className="truncate text-[11px] text-olive-100/85">Instant student support guide</p>
          </div>
        </div>
      </div>
    </section>
  );
}
