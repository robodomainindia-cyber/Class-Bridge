import { useState, type FormEvent } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import type { MessageItem, UserRole } from '../../data/schoolStore';

interface MessagesViewProps {
  role: UserRole;
  currentUserName: string;
  messages: MessageItem[];
  onSendMessage: (senderRole: 'admin' | 'student', text: string) => void;
}

export function MessagesView({
  role,
  currentUserName,
  messages,
  onSendMessage,
}: MessagesViewProps) {
  const [draft, setDraft] = useState('');
  const activeSender: 'admin' | 'student' = role === 'admin' ? 'admin' : 'student';

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSendMessage(activeSender, draft.trim());
    setDraft('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          School Messages
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Direct thread connecting Admins / Teachers with Students / Parents.
        </p>
      </div>

      <div className="flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 bg-gradient-to-r from-indigo-50/70 to-sky-50/70 px-5 py-3.5">
          <p className="text-sm font-semibold text-slate-900">School Message Board</p>
          <p className="text-xs text-slate-600">
            Posting as {currentUserName || activeSender} (
            {activeSender === 'admin' ? 'Admin / Teacher' : 'Student / Parent'})
          </p>
        </div>

        <div className="max-h-[400px] min-h-[240px] space-y-4 overflow-y-auto bg-slate-50/60 p-5">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <MessageSquare className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-medium text-slate-700">No messages yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Send the first update below to start the conversation.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.senderName === currentUserName || msg.senderRole === activeSender;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <p className="mb-1 text-xs text-slate-500">
                    {msg.senderName} ·{' '}
                    <span>{msg.senderRole === 'admin' ? 'Admin / Teacher' : 'Student / Parent'}</span>{' '}
                    · {msg.time}
                  </p>
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      isMine
                        ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-800'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <form
          onSubmit={handleSend}
          className="flex items-center gap-2 border-t border-slate-200 bg-white p-4"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write a message..."
            aria-label="Message text"
            className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
