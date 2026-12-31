import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { PortalSection, UserRole } from '../data/schoolStore';

interface ChatItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface GeminiSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  userRole: UserRole;
  activeSection: PortalSection;
  schoolContext: string;
}

const ROLE_QUICK_PROMPTS: Record<UserRole, string[]> = {
  admin: [
    'Summarize today’s attendance and pending fees',
    'Create 5 quick quiz questions on Ohm’s Law',
    'Draft a circular about the school science fair',
  ],
  student: [
    'Explain photosynthesis limiting factors simply',
    'Help me plan a 2-hour exam revision schedule',
    'Draft a short leave note for a family event',
  ],
};

export function GeminiSidebar({
  isOpen,
  onClose,
  userRole,
  activeSection,
  schoolContext,
}: GeminiSidebarProps) {
  const [messages, setMessages] = useState<ChatItem[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hi! I’m your Gemini assistant for ClassBridge. I can help you right inside the ${activeSection} view—ask anything or tap a quick prompt below.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isLoading]);

  const sendMessage = async (promptText: string) => {
    const cleaned = promptText.trim();
    if (!cleaned || isLoading) return;
    setError(null);
    const priorHistory = messages
      .filter((m) => m.id !== 'welcome' && m.id !== 'welcome-reset')
      .map((m) => ({ role: m.role, text: m.text }));
    const userMsg: ChatItem = { id: `u-${Date.now()}`, role: 'user', text: cleaned };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 30000);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          prompt: cleaned,
          role: userRole,
          section: activeSection,
          schoolContext,
          history: priorHistory,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'Could not reach the Gemini assistant.');
      }
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: data.reply! },
      ]);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setError('Request timed out after 30 seconds. Please try again.');
      } else {
        setError(err instanceof Error ? err.message : 'Something went wrong.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (!isOpen) return null;

  return (
    <aside
      aria-label="Gemini AI assistant sidebar"
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-[340px] flex-col border-l border-slate-200 bg-white shadow-xl xl:static xl:w-[340px] xl:shrink-0 xl:shadow-none xl:h-screen xl:sticky xl:top-0"
    >
      {/* Header */}
      <div className="flex h-16 items-center justify-between border-b border-slate-200 bg-gradient-to-r from-indigo-600 via-sky-600 to-cyan-600 px-4 text-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15">
            <Sparkles className="h-4 w-4 text-white" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold leading-tight truncate">
              Gemini Assistant
            </p>
            <p className="text-[11px] text-white/80 capitalize truncate">
              {userRole} · {activeSection}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              setMessages([
                {
                  id: 'welcome-reset',
                  role: 'assistant',
                  text: 'Chat cleared! How can I help with your school tasks?',
                },
              ])
            }
            aria-label="Clear assistant chat"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Gemini sidebar"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="border-b border-slate-100 bg-slate-50 px-3.5 py-3">
        <p className="mb-2 text-[11px] font-medium text-slate-500">Quick prompts</p>
        <div className="flex flex-col gap-1.5">
          {ROLE_QUICK_PROMPTS[userRole].map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={isLoading}
              onClick={() => void sendMessage(prompt)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-left text-xs text-slate-700 transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-sky-900 disabled:opacity-50 cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation History */}
      <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-800'
              }`}
            >
              {msg.text}
            </div>
            {msg.role === 'assistant' && msg.id !== 'welcome' && (
              <button
                type="button"
                onClick={() => void handleCopy(msg.id, msg.text)}
                className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {copiedId === msg.id ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    Copy
                  </>
                )}
              </button>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce" />
            <span className="h-2 w-2 rounded-full bg-sky-500 animate-bounce [animation-delay:120ms]" />
            <span className="h-2 w-2 rounded-full bg-cyan-500 animate-bounce [animation-delay:240ms]" />
            <span className="ml-1">Thinking...</span>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-800">
            {error}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input Composer */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Gemini anything..."
          aria-label="Ask Gemini assistant"
          className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-sky-600 focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          aria-label="Send message"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </form>
    </aside>
  );
}
