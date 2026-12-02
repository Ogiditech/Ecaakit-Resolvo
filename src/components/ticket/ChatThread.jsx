import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, CheckCheck, ShieldCheck, Info, Clock, AlertCircle } from 'lucide-react';
import TypingIndicator from '../TypingIndicator';
import { timeAgo } from '../../utils/format';

const SECURE_EVENT = /verified|blocked|reversal|passcode/i;

function Bubble({ msg }) {
  if (msg.from === 'system') {
    const secure = SECURE_EVENT.test(msg.text);
    return (
      <div className="flex justify-center">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-center text-[11px] font-medium ${
            secure ? 'bg-emerald-500/10 text-emerald-400' : 'bg-line/10 text-muted'
          }`}
        >
          {secure ? <ShieldCheck size={12} className="shrink-0" /> : <Info size={12} className="shrink-0" />}
          {msg.text}
        </span>
      </div>
    );
  }

  const mine = msg.from === 'agent';
  return (
    <div className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
      <div
        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed transition-opacity sm:max-w-[75%] ${
          mine
            ? 'rounded-br-md bg-gradient-to-br from-violet-600 to-sky-500 text-white shadow-[0_8px_24px_-12px_rgba(139,92,246,.8)]'
            : 'rounded-bl-md bg-elevated'
        } ${msg.pending ? 'opacity-70' : ''}`}
      >
        {msg.text}
      </div>
      <span className="mt-1 flex items-center gap-1 px-1 text-[10px] text-muted">
        {mine && msg.agentName && <span>{msg.agentName.split(' ')[0]} ·</span>}
        {msg.ai && <span className="text-violet-400">AI-assisted ·</span>}
        {msg.pending ? (
          <span className="inline-flex items-center gap-0.5">
            <Clock size={11} /> Sending…
          </span>
        ) : msg.failed ? (
          <span className="inline-flex items-center gap-0.5 text-rose-400">
            <AlertCircle size={11} /> Not sent
          </span>
        ) : (
          <>
            {timeAgo(msg.createdAt)}
            {mine &&
              (msg.seen ? (
                <span className="inline-flex items-center gap-0.5 text-sky-400">
                  <CheckCheck size={13} /> Seen
                </span>
              ) : (
                <Check size={13} />
              ))}
          </>
        )}
      </span>
    </div>
  );
}

export default function ChatThread({ messages, customerTyping, customerFirstName }) {
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, customerTyping]);

  return (
    <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
      <AnimatePresence initial={false}>
        {messages.map((msg) => (
          <motion.div
            key={msg.clientKey || msg.id}
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.25 }}
          >
            <Bubble msg={msg} />
          </motion.div>
        ))}
        {customerTyping && (
          <motion.div key="typing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <TypingIndicator label={`${customerFirstName} is typing…`} />
          </motion.div>
        )}
      </AnimatePresence>
      <div ref={endRef} />
    </div>
  );
}
