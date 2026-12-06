import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  MonitorPlay,
  Plus,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { useCigarStore } from '../store/CigarStore';
import { PokerRankingRecord } from '../types';
import { downloadCsv } from '../utils/csv';
import { formatDateTime } from '../utils/format';

interface PokerRankingWorkspaceProps {
  onOpenTvMode: (month: string) => void;
}

function getCurrentMonthStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export const PokerRankingWorkspace: React.FC<PokerRankingWorkspaceProps> = ({ onOpenTvMode }) => {
  const { pokerRankings, members, upsertPokerRanking, updatePokerRanking, deletePokerRanking } =
    useCigarStore();

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthStr());
  const [playerName, setPlayerName] = useState('');
  const [pointsInput, setPointsInput] = useState<string>('3');
  const [entryMode, setEntryMode] = useState<'add' | 'set'>('add');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const [editTarget, setEditTarget] = useState<PokerRankingRecord | null>(null);
  const [editForm, setEditForm] = useState({
    playerName: '',
    points: 0,
    gamesPlayed: 1,
    note: '',
  });
  const [deleteTarget, setDeleteTarget] = useState<PokerRankingRecord | null>(null);

  const monthRankings = useMemo(() => {
    return (pokerRankings ?? [])
      .filter((r) => r.month === selectedMonth)
      .sort((a, b) => b.points - a.points || a.updatedAt.localeCompare(b.updatedAt));
  }, [pokerRankings, selectedMonth]);

  const playerSuggestions = useMemo(() => {
    const names = new Set<string>();
    members.forEach((m) => names.add(m.name));
    (pokerRankings ?? []).forEach((r) => names.add(r.playerName));
    return Array.from(names);
  }, [members, pokerRankings]);

  const tvUrl = `${window.location.origin}/tv`;

  const handleCopyTvUrl = async () => {
    try {
      await navigator.clipboard.writeText(tvUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSubmitScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFeedback(null);
    const pts = Number(pointsInput);
    if (!playerName.trim()) {
      setFeedback({ type: 'err', text: '请输入玩家姓名' });
      return;
    }
    if (Number.isNaN(pts)) {
      setFeedback({ type: 'err', text: '请输入有效的积分数字' });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await upsertPokerRanking({
        month: selectedMonth,
        playerName: playerName.trim(),
        points: pts,
        mode: entryMode,
        gamesDelta: 1,
        note,
      });
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error ?? '录入积分失败' });
        return;
      }
      setFeedback({
        type: 'ok',
        text: `已${entryMode === 'add' ? '累加' : '设定'}「${playerName.trim()}」(${selectedMonth}) 积分：${pts} 分`,
      });
      setPlayerName('');
      setNote('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (rec: PokerRankingRecord) => {
    setEditTarget(rec);
    setEditForm({
      playerName: rec.playerName,
      points: rec.points,
      gamesPlayed: rec.gamesPlayed,
      note: rec.note ?? '',
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const res = await updatePokerRanking(editTarget.id, editForm);
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error ?? '更新失败' });
        return;
      }
      setEditTarget(null);
      setFeedback({ type: 'ok', text: `已更新「${editForm.playerName}」的排名积分` });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const res = await deletePokerRanking(deleteTarget.id);
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error ?? '删除失败' });
        return;
      }
      setFeedback({ type: 'ok', text: `已从 ${selectedMonth} 排行榜移除「${deleteTarget.playerName}」` });
      setDeleteTarget(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-4 lg:p-8 max-w-[1440px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl lg:text-2xl font-semibold tracking-tight text-ivory">
            德州扑克每月玩家排名
          </h1>
          <p className="text-sm text-ash mt-0.5">
            录入玩家每月参赛积分，支持在电视浏览器免登录全屏挂屏展示（每 30 秒自动同步）
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value || getCurrentMonthStr())}
            className="px-3 py-2 rounded-xl bg-cedar border border-brass/25 text-xs font-mono text-ivory focus:outline-none focus:border-brass"
          />
          <button
            type="button"
            onClick={handleCopyTvUrl}
            className="px-3.5 py-2 rounded-xl bg-cedar hover:bg-mahogany border border-brass/20 text-xs font-medium text-ivory flex items-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 text-brass" />
            <span>{copiedUrl ? '已复制电视链接' : '复制电视大屏链接'}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenTvMode(selectedMonth)}
            className="px-4 py-2 rounded-xl bg-brass hover:bg-brass-light text-espresso text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <MonitorPlay className="w-4 h-4" />
            <span>打开电视大屏展示</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Score Entry Form */}
        <form
          onSubmit={handleSubmitScore}
          className="lg:col-span-4 p-5 rounded-xl bg-cedar border border-brass/20 space-y-4 self-start"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-ivory pb-2 border-b border-brass/10">
            <Trophy className="w-4 h-4 text-brass" />
            <span>录入玩家积分 ({selectedMonth})</span>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-ash">玩家姓名 *</label>
            <input
              type="text"
              required
              list="poker-player-suggestions"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="输入或选择玩家姓名"
              className="w-full px-3 py-2.5 rounded-lg bg-mahogany border border-brass/20 text-sm text-ivory focus:outline-none focus:border-brass"
            />
            <datalist id="poker-player-suggestions">
              {playerSuggestions.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-ash">录入方式</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setEntryMode('add')}
                className={`py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                  entryMode === 'add'
                    ? 'bg-brass text-espresso border-brass font-semibold'
                    : 'bg-mahogany text-ash border-brass/15'
                }`}
              >
                累加积分 (+场次)
              </button>
              <button
                type="button"
                onClick={() => setEntryMode('set')}
                className={`py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                  entryMode === 'set'
                    ? 'bg-brass text-espresso border-brass font-semibold'
                    : 'bg-mahogany text-ash border-brass/15'
                }`}
              >
                直接设为总分
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-ash">单场赛事名次快捷选择</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { rankLabel: '🥇 第一名', pts: '3', noteText: '单场第一名' },
                { rankLabel: '🥈 第二名', pts: '2', noteText: '单场第二名' },
                { rankLabel: '🥉 第三名', pts: '1', noteText: '单场第三名' },
              ].map((preset) => {
                const isSelected = entryMode === 'add' && pointsInput === preset.pts;
                return (
                  <button
                    key={preset.pts}
                    type="button"
                    onClick={() => {
                      setEntryMode('add');
                      setPointsInput(preset.pts);
                      if (!note.trim() || note.startsWith('单场第')) {
                        setNote(preset.noteText);
                      }
                    }}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-brass text-espresso border-brass shadow-sm'
                        : 'bg-mahogany text-ivory/85 border-brass/20 hover:border-brass/50'
                    }`}
                  >
                    <div>{preset.rankLabel}</div>
                    <div className={`text-[11px] font-mono mt-0.5 ${isSelected ? 'text-espresso/80' : 'text-brass'}`}>
                      +{preset.pts} 分
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-ash">
              {entryMode === 'add' ? '本次增减积分（可填正负数）' : '本月总积分'}
            </label>
            <input
              type="number"
              step="0.5"
              required
              value={pointsInput}
              onChange={(e) => setPointsInput(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-mahogany border border-brass/20 font-mono text-base text-ivory focus:outline-none focus:border-brass"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-ash">备注（可选）</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="如：周五夜赛冠军"
              className="w-full px-3 py-2.5 rounded-lg bg-mahogany border border-brass/20 text-xs text-ivory focus:outline-none focus:border-brass"
            />
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-lg text-xs border flex items-center gap-2 ${
                feedback.type === 'ok'
                  ? 'bg-sage/15 border-sage/35 text-sage'
                  : 'bg-crimson/15 border-crimson/35 text-crimson'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl bg-brass hover:bg-brass-light text-espresso text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
          >
            <Plus className="w-4 h-4" />
            <span>{isSubmitting ? '正在保存...' : '确认录入积分'}</span>
          </button>

          <div className="p-3 rounded-lg bg-mahogany/60 border border-brass/10 text-[11px] text-ash leading-relaxed">
            电视浏览器直接访问：<br />
            <span className="font-mono text-brass break-all">{tvUrl}</span>
          </div>
        </form>

        {/* Right: Monthly Leaderboard */}
        <div className="lg:col-span-8 rounded-xl bg-cedar border border-brass/15 overflow-hidden">
          <div className="p-4 border-b border-brass/15 flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-ivory">
              {selectedMonth} 排行榜（共 {monthRankings.length} 位玩家）
            </h2>
            <button
              type="button"
              disabled={monthRankings.length === 0}
              onClick={() =>
                downloadCsv(
                  `德州扑克积分榜_${selectedMonth}.csv`,
                  ['排名', '月份', '玩家姓名', '积分', '参赛场次', '备注', '更新时间'],
                  monthRankings.map((r, i) => [
                    i + 1,
                    r.month,
                    r.playerName,
                    r.points,
                    r.gamesPlayed,
                    r.note ?? '',
                    formatDateTime(r.updatedAt),
                  ]),
                )
              }
              className="px-2.5 py-1.5 rounded-lg bg-mahogany hover:bg-brass/15 text-ash hover:text-brass border border-brass/20 text-xs font-medium flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>导出 CSV</span>
            </button>
          </div>

          <div className="divide-y divide-brass/10">
            {monthRankings.length === 0 ? (
              <div className="p-10 text-center text-sm text-ash">
                本月暂无玩家积分记录，请在左侧表单录入。
              </div>
            ) : (
              monthRankings.map((rec, idx) => {
                const rank = idx + 1;
                return (
                  <div
                    key={rec.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-mahogany/40 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-lg flex items-center justify-center font-mono text-sm font-bold shrink-0 ${
                          rank === 1
                            ? 'bg-brass text-espresso'
                            : rank === 2
                              ? 'bg-[#E2E8F0] text-[#0F172A]'
                              : rank === 3
                                ? 'bg-[#D97746] text-espresso'
                                : 'bg-mahogany text-ash border border-brass/15'
                        }`}
                      >
                        {rank}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-ivory truncate">
                          {rec.playerName}
                        </div>
                        <div className="text-xs text-ash font-mono">
                          参赛 {rec.gamesPlayed} 场 · 更新于 {formatDateTime(rec.updatedAt)}
                          {rec.note ? ` · ${rec.note}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div className="font-mono text-lg font-bold text-brass tabular-nums">
                        {rec.points} <span className="text-xs font-normal text-ash">分</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(rec)}
                          className="px-2.5 py-1.5 rounded-lg bg-mahogany hover:bg-espresso text-ash hover:text-brass border border-brass/15 text-xs flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>编辑</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(rec)}
                          className="px-2.5 py-1.5 rounded-lg bg-mahogany hover:bg-crimson/20 text-ash hover:text-crimson border border-brass/15 text-xs flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>删除</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-sm rounded-2xl bg-cedar border border-brass/30 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-ivory">编辑玩家排名</h3>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="p-1.5 rounded-lg bg-mahogany text-ash cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="text-ash">玩家姓名 *</label>
                <input
                  required
                  value={editForm.playerName}
                  onChange={(e) => setEditForm({ ...editForm, playerName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-ash">积分</label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={editForm.points}
                    onChange={(e) => setEditForm({ ...editForm, points: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-ash">参赛场次</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={editForm.gamesPlayed}
                    onChange={(e) =>
                      setEditForm({ ...editForm, gamesPlayed: Math.max(1, Number(e.target.value) || 1) })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-ash">备注</label>
                <input
                  value={editForm.note}
                  onChange={(e) => setEditForm({ ...editForm, note: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 rounded-xl bg-brass text-espresso text-sm font-bold cursor-pointer disabled:opacity-45"
            >
              保存修改
            </button>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-cedar border border-crimson/40 p-5 space-y-4">
            <h3 className="text-base font-semibold text-ivory">
              确认删除「{deleteTarget.playerName}」的本月排名？
            </h3>
            <p className="text-xs text-ash">
              将从 {deleteTarget.month} 积分榜中移除该玩家（当前积分 {deleteTarget.points} 分）。
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="py-2.5 rounded-xl bg-mahogany border border-brass/20 text-xs font-semibold text-ivory cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => void handleConfirmDelete()}
                className="py-2.5 rounded-xl bg-crimson text-white text-xs font-bold cursor-pointer disabled:opacity-45"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
