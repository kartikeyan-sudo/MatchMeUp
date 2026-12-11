import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Loader2,
  Lock,
  Send,
  ShieldAlert,
  Sparkles
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { SafetyModal } from '../components/SafetyModal';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { api } from '../services/api';
import { COPY, MAX_MATCH_MESSAGES } from '../utils/constants';
import { formatMessageTime } from '../utils/validators';

export const ChatPage = () => {
  const { matchId } = useParams();
  const { authUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [match, setMatch] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showSafety, setShowSafety] = useState(false);

  const bottomRef = useRef(null);

  const fetchConversation = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.getMessages(matchId);
      setMatch(res.match);
      setMessages(res.messages || []);
    } catch (err) {
      if (!silent) {
        showToast(err.message || 'Could not load conversation.', 'error');
        navigate('/matches', { replace: true });
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [matchId, navigate, showToast]);

  useEffect(() => {
    fetchConversation(false);
    const interval = setInterval(() => {
      fetchConversation(true);
    }, 4500);
    return () => clearInterval(interval);
  }, [fetchConversation]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean || sending) return;

    setSending(true);
    try {
      const res = await api.sendMessage(matchId, clean);
      setText('');
      setMessages((prev) => [...prev, res.message]);
      setMatch((prev) => ({ ...prev, ...res.match }));
    } catch (err) {
      showToast(err.message || 'Failed to send message.', 'error');
      fetchConversation(true);
    } finally {
      setSending(false);
    }
  };

  const partner = match?.partner;
  const messagesRemaining = match?.messages_remaining ?? MAX_MATCH_MESSAGES;
  const isLocked = match?.chat_status === 'LOCKED' || messagesRemaining <= 0;

  return (
    <AppShell hideBottomNav>
      {/* Top Chat Partner Bar */}
      <div className="px-4 py-3 bg-[#1C1C24]/95 border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/matches')}
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-white shrink-0"
            aria-label="Back to matches"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          {partner && (
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={partner.photo_urls?.[0] || 'https://placehold.co/100x100/1C1C24/FFFFFF?text=M'}
                alt={partner.full_name}
                className="w-10 h-10 rounded-full object-cover border border-white/15 shrink-0"
              />
              <div className="min-w-0">
                <div className="text-sm font-bold text-white truncate">{partner.full_name}</div>
                <div className="text-[11px] text-[#A1A1AA] truncate">{partner.university}</div>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="px-2.5 py-1 rounded-full bg-[#101014] border border-white/10 text-[11px] font-bold">
            Messages remaining:{' '}
            <span className={isLocked ? 'text-zinc-400' : 'text-[#FF4D79]'}>
              {messagesRemaining}/{MAX_MATCH_MESSAGES}
            </span>
          </div>

          {partner && (
            <button
              type="button"
              onClick={() => setShowSafety(true)}
              className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-[#A1A1AA] hover:text-white"
              aria-label="Safety options"
            >
              <ShieldAlert className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 7-day deletion notice */}
      <div className="px-4 py-2 bg-[#A855F7]/10 border-b border-[#A855F7]/20 flex items-center justify-center gap-1.5 text-[11px] text-purple-200">
        <Clock className="w-3.5 h-3.5 text-[#A855F7] shrink-0" />
        <span>{COPY.MESSAGE_RETENTION_NOTICE}</span>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-7 h-7 animate-spin text-[#FF4D79]" />
          </div>
        ) : (
          <>
            {/* Intro Match Banner */}
            <div className="p-4 rounded-3xl bg-[#1C1C24] border border-[#FF4D79]/25 text-center">
              <div className="inline-flex items-center gap-1 text-xs font-black tracking-wider text-[#FF4D79]">
                <Sparkles className="w-3.5 h-3.5" /> {COPY.MATCH_TITLE}
              </div>
              <p className="mt-1.5 text-xs text-zinc-300 leading-relaxed">
                {COPY.MATCH_CHAT_INTRO}
              </p>
            </div>

            {messages.map((msg) => {
              const isMine = msg.sender_id === authUser?.id;
              return (
                <div
                  key={msg.message_id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed break-words ${
                      isMine
                        ? 'gradient-primary text-white rounded-br-md shadow-sm'
                        : 'bg-[#1C1C24] border border-white/10 text-zinc-100 rounded-bl-md'
                    }`}
                  >
                    {msg.message}
                  </div>
                  <span className="mt-1 px-1 text-[10px] text-[#A1A1AA]">
                    {formatMessageTime(msg.created_at)}
                  </span>
                </div>
              );
            })}

            {isLocked && (
              <div className="mt-4 p-5 rounded-3xl bg-[#1C1C24] border border-[#A855F7]/30 text-center">
                <div className="w-11 h-11 mx-auto rounded-2xl bg-[#A855F7]/15 flex items-center justify-center mb-2.5">
                  <Lock className="w-5 h-5 text-[#A855F7]" />
                </div>
                <h3 className="text-sm font-black tracking-wider text-white">
                  {COPY.CHAT_LIMIT_TITLE}
                </h3>
                <p className="mt-1.5 text-xs text-[#A1A1AA] leading-relaxed">
                  {COPY.CHAT_LIMIT_BODY}
                </p>
              </div>
            )}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {/* Composer */}
      {!loading && !isLocked && (
        <form
          onSubmit={handleSend}
          className="p-3 bg-[#1C1C24]/95 border-t border-white/10 flex items-center gap-2"
        >
          <input
            type="text"
            maxLength={1000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Send message (${messagesRemaining}/${MAX_MATCH_MESSAGES} left)...`}
            className="flex-1 px-4 py-3 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#FF4D79]"
          />
          <button
            type="submit"
            disabled={!text.trim() || sending}
            className="p-3.5 rounded-2xl gradient-primary text-white shadow-glow hover:opacity-95 disabled:opacity-45 transition-all"
            aria-label="Send message"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>
      )}

      {showSafety && partner && (
        <SafetyModal
          targetUser={partner}
          onClose={() => setShowSafety(false)}
          onBlocked={() => navigate('/matches', { replace: true })}
        />
      )}
    </AppShell>
  );
};
