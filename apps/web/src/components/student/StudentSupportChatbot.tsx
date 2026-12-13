import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, LayoutGrid, MessageSquareHeart, RotateCcw, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { CHAT_TOPICS, createWelcomeMessage, matchHardcodedTopic, type ChatMessage, type ChatTopic } from './chatbotTopics';

export function StudentSupportChatbot() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const firstName = user?.fullName?.trim().split(/\s+/)[0] || 'there';

  const [isOpen, setIsOpen] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [createWelcomeMessage(firstName)]);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const appendTopicReply = (userText: string, topic: ChatTopic) => {
    const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setShowGrid(false);
    setMessages((prev) => [
      ...prev,
      { id: `u-${stamp}`, sender: 'user', text: userText },
      {
        id: `b-${stamp}`,
        sender: 'bot',
        text: topic.answer,
        actionLabel: topic.actionLabel,
        actionTo: topic.actionTo,
        urgent: topic.urgent,
      },
    ]);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    setInput('');
    setShowGrid(false);

    const matched = matchHardcodedTopic(trimmed);
    if (matched) {
      appendTopicReply(trimmed, matched);
      return;
    }

    const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const isGreeting = /^(hi|hello|hey|good morning|good afternoon|good evening)\b/i.test(trimmed);
    const mentionsConcern = /\b(concern|issue|problem|help|worried|need|question)\b/i.test(trimmed);

    let replyText =
      'I can connect you straight to the right team or answer preset topics. Pick one of the 12 topics in the 3×4 menu, or submit a support request with your own details.';
    let actionLabel: string | undefined = 'Submit a support request';
    let actionTo: string | undefined = '/dashboard/student/requests';

    if (mentionsConcern) {
      replyText =
        'I hear you—thank you for bringing this up. Could you tell me which area fits best (e.g. stress, deadlines, money, housing, or privacy), or pick from the quick topics below? You can also submit your concern directly to a university team.';
    } else if (isGreeting) {
      replyText = `Hi ${firstName}! What is on your mind today? Share your concern in a few words or pick one of the quick topics below.`;
      actionLabel = undefined;
      actionTo = undefined;
    }

    setMessages((prev) => [
      ...prev,
      { id: `u-${stamp}`, sender: 'user', text: trimmed },
      {
        id: `b-${stamp}`,
        sender: 'bot',
        text: replyText,
        actionLabel,
        actionTo,
        showQuickTopics: true,
      },
    ]);
  };

  const handleReset = () => {
    setMessages([createWelcomeMessage(firstName)]);
    setShowGrid(false);
  };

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
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setShowGrid((prev) => !prev)}
            aria-expanded={showGrid}
            title="Toggle 3×4 topics menu"
            className={cn(
              'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer',
              showGrid ? 'bg-white text-olive-800' : 'bg-white/15 text-white hover:bg-white/25',
            )}
          >
            <LayoutGrid className="h-3 w-3" />
            <span>3×4</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset conversation"
            title="New chat"
            className="rounded-lg p-1.5 text-olive-100 transition-colors hover:bg-white/20 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close support assistant"
            title="Minimize"
            className="rounded-lg p-1.5 text-olive-100 transition-colors hover:bg-white/20 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="relative flex-1 overflow-y-auto bg-canvas/50 p-3.5">
        <div className="space-y-3">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={cn('flex flex-col gap-2', msg.sender === 'user' ? 'items-end' : 'items-start')}
            >
              <div
                className={cn(
                  'max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs',
                  msg.sender === 'user'
                    ? 'rounded-br-sm bg-olive-600 text-white'
                    : msg.urgent
                      ? 'rounded-bl-sm border border-terracotta-500/30 bg-terracotta-50 text-ink-900'
                      : 'rounded-bl-sm border border-hairline bg-white text-ink-900',
                )}
              >
                <p>{msg.text}</p>
                {msg.actionLabel && msg.actionTo && (
                  <button
                    type="button"
                    onClick={() => {
                      navigate(msg.actionTo!);
                      setIsOpen(false);
                    }}
                    className="mt-2 inline-flex items-center gap-1 rounded-md bg-olive-100 px-2.5 py-1 text-[11px] font-semibold text-olive-800 transition-colors hover:bg-olive-200 cursor-pointer"
                  >
                    <span>{msg.actionLabel}</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>

              {msg.showQuickTopics && (
                <div className="w-full pt-0.5">
                  <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Quick support topics">
                    {CHAT_TOPICS.map((topic) => {
                      const Icon = topic.icon;
                      return (
                        <button
                          key={topic.id}
                          type="button"
                          onClick={() => appendTopicReply(topic.question, topic)}
                          className={cn(
                            'flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-[11px] font-medium transition-colors cursor-pointer',
                            topic.urgent
                              ? 'border-terracotta-500/30 bg-terracotta-50 text-terracotta-600 hover:bg-terracotta-500/10'
                              : 'border-hairline bg-white text-ink-800 hover:border-olive-300 hover:bg-olive-50',
                          )}
                        >
                          <Icon
                            className={cn(
                              'h-3 w-3 shrink-0',
                              topic.urgent ? 'text-terracotta-600' : 'text-olive-700',
                            )}
                          />
                          <span className="truncate">{topic.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ))}
          <div ref={endRef} />
        </div>

        {showGrid && (
          <div className="sticky bottom-0 mt-3 rounded-xl border border-hairline bg-white p-2.5 shadow-lg">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-[11px] font-semibold text-ink-700">Quick topics (3×4)</span>
              <button
                type="button"
                onClick={() => setShowGrid(false)}
                className="text-[11px] text-ink-400 hover:text-ink-900 cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {CHAT_TOPICS.map((topic) => {
                const Icon = topic.icon;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => appendTopicReply(topic.question, topic)}
                    className={cn(
                      'flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-[11px] font-medium transition-colors cursor-pointer',
                      topic.urgent
                        ? 'border-terracotta-500/30 bg-terracotta-50 text-terracotta-600 hover:bg-terracotta-500/10'
                        : 'border-hairline bg-surface text-ink-800 hover:border-olive-300 hover:bg-olive-50',
                    )}
                  >
                    <Icon
                      className={cn(
                        'h-3 w-3 shrink-0',
                        topic.urgent ? 'text-terracotta-600' : 'text-olive-700',
                      )}
                    />
                    <span className="truncate">{topic.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-hairline bg-white px-3 py-2.5"
      >
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Hi, I have a concern about…"
          aria-label="Ask the student assistant"
          className="h-9 min-w-0 flex-1 rounded-lg border border-hairline bg-surface px-3 text-xs text-ink-900 placeholder:text-ink-400 focus:border-olive-600 focus:outline-none focus:ring-2 focus:ring-olive-600/15"
        />
        <Button type="submit" size="sm" className="shrink-0" aria-label="Send message">
          <Send className="h-3.5 w-3.5" />
        </Button>
      </form>
    </section>
  );
}
