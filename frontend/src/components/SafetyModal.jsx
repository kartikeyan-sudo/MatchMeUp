import React, { useState } from 'react';
import { Ban, Flag, Loader2, X } from 'lucide-react';
import { REPORT_REASONS } from '../utils/constants';
import { api } from '../services/api';
import { useToast } from '../hooks/useToast';

export const SafetyModal = ({ targetUser, onClose, onBlocked }) => {
  const [tab, setTab] = useState('menu'); // 'menu' | 'report' | 'block'
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  if (!targetUser) return null;

  const handleBlock = async () => {
    setSubmitting(true);
    try {
      await api.blockUser(targetUser.user_id);
      showToast(`${targetUser.full_name} has been blocked.`, 'info');
      onBlocked?.(targetUser.user_id);
      onClose();
    } catch (err) {
      showToast(err.message || 'Failed to block user.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.createReport({
        reported_user_id: targetUser.user_id,
        reason,
        description
      });
      showToast('Report submitted. Thank you for keeping MatchMe - Up safe.', 'success');
      onClose();
    } catch (err) {
      showToast(err.message || 'Could not submit report.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-[400px] rounded-3xl bg-[#1C1C24] border border-white/10 p-5 shadow-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-white">
            Safety Options • {targetUser.full_name}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-[#A1A1AA] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {tab === 'menu' && (
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => setTab('report')}
              className="w-full p-3.5 rounded-2xl bg-[#101014] hover:bg-white/5 border border-white/10 flex items-center gap-3 text-left transition-colors"
            >
              <Flag className="w-5 h-5 text-[#FF4D79]" />
              <div>
                <div className="text-sm font-semibold text-white">Report {targetUser.full_name}</div>
                <div className="text-xs text-[#A1A1AA]">Fake profile, harassment, spam, or other issues</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setTab('block')}
              className="w-full p-3.5 rounded-2xl bg-[#101014] hover:bg-rose-500/10 border border-white/10 flex items-center gap-3 text-left transition-colors"
            >
              <Ban className="w-5 h-5 text-rose-400" />
              <div>
                <div className="text-sm font-semibold text-rose-300">Block {targetUser.full_name}</div>
                <div className="text-xs text-[#A1A1AA]">Hide profile from Discover & prevent all messaging</div>
              </div>
            </button>
          </div>
        )}

        {tab === 'block' && (
          <div>
            <p className="text-sm text-[#A1A1AA] leading-relaxed mb-5">
              Blocking <span className="text-white font-semibold">{targetUser.full_name}</span> will hide them from your Discover feed, remove active conversations from your view, and stop any future interactions.
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setTab('menu')}
                className="flex-1 py-3 rounded-2xl bg-white/5 text-sm font-semibold text-[#A1A1AA] hover:text-white"
              >
                Back
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleBlock}
                className="flex-1 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-sm font-bold text-white flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Confirm Block
              </button>
            </div>
          </div>
        )}

        {tab === 'report' && (
          <form onSubmit={handleReport} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                Reason
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#101014] border border-white/10 text-sm text-white focus:outline-none focus:border-[#FF4D79]"
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                Additional details (optional)
              </label>
              <textarea
                rows={3}
                maxLength={500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what happened..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#101014] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#FF4D79]"
              />
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setTab('menu')}
                className="flex-1 py-3 rounded-2xl bg-white/5 text-sm font-semibold text-[#A1A1AA] hover:text-white"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-3 rounded-2xl gradient-primary text-sm font-bold text-white flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Submit Report
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
