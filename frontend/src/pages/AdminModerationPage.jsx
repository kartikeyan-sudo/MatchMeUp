import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle, Loader2, ShieldAlert, Trash2, RefreshCw } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { api } from '../services/api';
import { useToast } from '../hooks/useToast';
import { formatShortDate } from '../utils/validators';

export const AdminModerationPage = () => {
  const { showToast } = useToast();
  const [reports, setReports] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.adminListReports(statusFilter);
      setReports(data || []);
    } catch (err) {
      showToast(err.message || 'Could not load reports.', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, showToast]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleStatusUpdate = async (reportId, status) => {
    setBusyId(reportId);
    try {
      await api.adminUpdateReportStatus(reportId, status);
      setReports((prev) =>
        prev.map((r) => (r.report_id === reportId ? { ...r, status } : r))
      );
      showToast(`Report marked ${status}.`, 'success');
    } catch (err) {
      showToast(err.message || 'Status update failed.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveUser = async (report) => {
    setBusyId(report.report_id);
    try {
      await api.adminDeleteUser(report.reported_user_id);
      await api.adminUpdateReportStatus(report.report_id, 'ACTION_TAKEN');
      showToast(`Removed reported user (${report.reported_user_name}).`, 'info');
      loadReports();
    } catch (err) {
      showToast(err.message || 'Could not remove user.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleCleanupMessages = async () => {
    try {
      const res = await api.adminTriggerCleanup();
      showToast(
        `Cleanup complete: ${res.deleted_count} expired messages removed.`,
        'success'
      );
    } catch (err) {
      showToast(err.message || 'Cleanup failed.', 'error');
    }
  };

  return (
    <AppShell>
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-extrabold flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-[#FF4D79]" /> Moderation
            </h1>
            <p className="text-xs text-[#A1A1AA]">Review user safety reports & cleanup</p>
          </div>

          <button
            type="button"
            onClick={handleCleanupMessages}
            className="px-3 py-2 rounded-xl bg-[#1C1C24] border border-white/10 text-xs font-semibold text-white hover:bg-white/10 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#A855F7]" /> Run 7d Cleanup
          </button>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-2xl bg-[#1C1C24] border border-white/10 text-xs text-white"
        >
          <option value="">All Reports</option>
          <option value="OPEN">OPEN</option>
          <option value="REVIEWED">REVIEWED</option>
          <option value="ACTION_TAKEN">ACTION_TAKEN</option>
          <option value="DISMISSED">DISMISSED</option>
        </select>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-[#FF4D79]" />
          </div>
        ) : reports.length === 0 ? (
          <div className="p-8 rounded-3xl bg-[#1C1C24] border border-white/10 text-center text-sm text-[#A1A1AA]">
            No moderation reports found.
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map((rep) => (
              <div
                key={rep.report_id}
                className="p-4 rounded-3xl bg-[#1C1C24] border border-white/10 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FF4D79]/15 text-[#FF4D79]">
                    {rep.reason}
                  </span>
                  <span className="text-[11px] font-semibold text-[#A1A1AA]">{rep.status}</span>
                </div>

                <div className="text-xs text-zinc-200">
                  <div>
                    <span className="text-[#A1A1AA]">Reported:</span>{' '}
                    <strong>{rep.reported_user_name}</strong> ({rep.reported_user_university || 'N/A'})
                  </div>
                  <div>
                    <span className="text-[#A1A1AA]">By:</span> {rep.reporter_name} •{' '}
                    {formatShortDate(rep.created_at)}
                  </div>
                </div>

                {rep.description && (
                  <p className="text-xs text-[#A1A1AA] bg-[#101014] p-2.5 rounded-xl">
                    {rep.description}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={busyId === rep.report_id}
                    onClick={() => handleStatusUpdate(rep.report_id, 'REVIEWED')}
                    className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-white flex items-center gap-1"
                  >
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> Mark Reviewed
                  </button>

                  <button
                    type="button"
                    disabled={busyId === rep.report_id}
                    onClick={() => handleStatusUpdate(rep.report_id, 'DISMISSED')}
                    className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#A1A1AA]"
                  >
                    Dismiss
                  </button>

                  <button
                    type="button"
                    disabled={busyId === rep.report_id}
                    onClick={() => handleRemoveUser(rep)}
                    className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-xs font-semibold text-rose-300 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove Account
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
};
