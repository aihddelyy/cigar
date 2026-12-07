import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  Gift,
  Hash,
  History,
  MonitorPlay,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { useCigarStore } from '../store/CigarStore';
import { PokerEntryRecord, PokerRankingRecord } from '../types';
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

function getTodaySessionPrefix(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function incrementSessionCode(code: string): string {
  const prefix = getTodaySessionPrefix();
  const m = code.match(/^(\d{8})(\d{2,})$/);
  if (m && m[1] === prefix) {
    const nextSeq = Number(m[2]) + 1;
    return `${prefix}${String(nextSeq).padStart(2, '0')}`;
  }
  return `${prefix}01`;
}

function decrementSessionCode(code: string): string {
  const prefix = getTodaySessionPrefix();
  const m = code.match(/^(\d{8})(\d{2,})$/);
  if (m) {
    const prevSeq = Math.max(1, Number(m[2]) - 1);
    return `${m[1]}${String(prevSeq).padStart(2, '0')}`;
  }
  return `${prefix}01`;
}

export const PokerRankingWorkspace: React.FC<PokerRankingWorkspaceProps> = ({ onOpenTvMode }) => {
  const {
    pokerRankings,
    pokerEntries,
    pokerSettings,
    members,
    upsertPokerRanking,
    updatePokerRanking,
    deletePokerRanking,
    deletePokerEntry,
    savePokerSettings,
  } = useCigarStore();

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthStr());
  const [sessionCode, setSessionCode] = useState(() => `${getTodaySessionPrefix()}01`);
  const [playerName, setPlayerName] = useState('');
  const [pointsInput, setPointsInput] = useState<string>('3');
  const [rankLabel, setRankLabel] = useState<string>('第一名');
  const [entryMode, setEntryMode] = useState<'add' | 'set'>('add');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const [reward1, setReward1] = useState('');
  const [reward2, setReward2] = useState('');
  const [reward3, setReward3] = useState('');
  const [tickerDirection, setTickerDirection] = useState<'left' | 'right'>('left');
  const [tickerEnabled, setTickerEnabled] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsFeedback, setSettingsFeedback] = useState<string | null>(null);

  useEffect(() => {
    const current = (pokerSettings ?? []).find((s) => s.month === selectedMonth);
    setReward1(current?.reward1 ?? '');
    setReward2(current?.reward2 ?? '');
    setReward3(current?.reward3 ?? '');
    setTickerDirection(current?.tickerDirection ?? 'left');
    setTickerEnabled(current ? current.tickerEnabled : true);
    setSettingsFeedback(null);
  }, [pokerSettings, selectedMonth]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingSettings) return;
    setSavingSettings(true);
    setSettingsFeedback(null);
    try {
      const res = await savePokerSettings({
        month: selectedMonth,
        reward1,
        reward2,
        reward3,
        tickerDirection,
        tickerEnabled,
      });
      setSettingsFeedback(res.ok ? '已保存，大屏将自动同步飞播条' : (res.error ?? '保存失败'));
    } finally {
      setSavingSettings(false);
    }
  };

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

  const monthEntries = useMemo(() => {
    return (pokerEntries ?? [])
      .filter((e) => e.month === selectedMonth)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [pokerEntries, selectedMonth]);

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
      const cleanSession = sessionCode.trim() || `${getTodaySessionPrefix()}01`;
      const existingSessionCount = monthEntries.filter((item) => item.sessionCode === cleanSession).length;
      const res = await upsertPokerRanking({
        month: selectedMonth,
        sessionCode: cleanSession,
        playerName: playerName.trim(),
        rankLabel: entryMode === 'add' ? rankLabel : '设定总分',
        points: pts,
        mode: entryMode,
        gamesDelta: 1,
        note,
      });
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error ?? '录入积分失败' });
        return;
      }
      const nextCount = existingSessionCount + 1;
      if (nextCount >= 3) {
        const nextSession = incrementSessionCode(cleanSession);
        setSessionCode(nextSession);
        if (entryMode === 'add') {
          setPointsInput('3');
          setRankLabel('第一名');
        }
        setFeedback({
          type: 'ok',
          text: `场次 ${cleanSession} 已录满 3 名（${playerName.trim()} ${pts}分），已自动切换至下一场 ${nextSession}`,
        });
      } else {
        if (entryMode === 'add') {
          if (pointsInput === '3') {
            setPointsInput('2');
            setRankLabel('第二名');
          } else if (pointsInput === '2') {
            setPointsInput('1');
            setRankLabel('第三名');
          }
        }
        setFeedback({
          type: 'ok',
          text: `场次 ${cleanSession}（${nextCount}/3）：已${entryMode === 'add' ? '累加' : '设定'}「${playerName.trim()}」(${selectedMonth}) 积分 ${pts} 分`,
        });
      }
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

  const handleUndoEntry = async (entry: PokerEntryRecord) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const res = await deletePokerEntry(entry.id);
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error ?? '撤销失败' });
        return;
      }
      setFeedback({
        type: 'ok',
        text:
          entry.mode === 'add'
            ? `已撤销场次 ${entry.sessionCode}「${entry.playerName}」的 ${entry.points} 分，并同步扣回排行榜积分与场次`
            : `已删除场次 ${entry.sessionCode}「${entry.playerName}」的设定总分流水`,
      });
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
        {/* Left Column: Score Entry Form + Reward Ticker Settings */}
        <div className="lg:col-span-4 space-y-6 self-start">
          <form
            onSubmit={handleSubmitScore}
            className="p-5 rounded-xl bg-cedar border border-brass/20 space-y-4"
          >
          <div className="flex items-center gap-2 text-sm font-semibold text-ivory pb-2 border-b border-brass/10">
            <Trophy className="w-4 h-4 text-brass" />
            <span>录入玩家积分 ({selectedMonth})</span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs text-ash">当日场次编号 *</label>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setSessionCode((prev) => decrementSessionCode(prev))}
                  className="text-[11px] text-ash hover:text-ivory font-semibold cursor-pointer"
                >
                  - 上一场
                </button>
                <button
                  type="button"
                  onClick={() => setSessionCode((prev) => incrementSessionCode(prev))}
                  className="text-[11px] text-brass hover:text-brass-light font-semibold cursor-pointer"
                >
                  + 下一场
                </button>
              </div>
            </div>
            <div className="relative">
              <Hash className="w-3.5 h-3.5 text-brass absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={sessionCode}
                onChange={(e) => setSessionCode(e.target.value)}
                placeholder="如：2026120701"
                className="w-full pl-8 pr-3 py-2.5 rounded-lg bg-mahogany border border-brass/20 font-mono text-sm text-ivory focus:outline-none focus:border-brass"
              />
            </div>
            <p className="text-[11px] text-ash/80">
              当前场次已录 {monthEntries.filter((e) => e.sessionCode === sessionCode.trim()).length}/3 名，录满 3 名自动切换下一场
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-ash">玩家姓名 *</label>
            <input
              type="text"
              required
              list="poker-player-suggestions"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="输入姓名，或点击右侧排行榜直接带入"
              className="w-full px-3 py-2.5 rounded-lg bg-mahogany border border-brass/20 text-sm text-ivory focus:outline-none focus:border-brass"
            />
            <datalist id="poker-player-suggestions">
              {playerSuggestions.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
            <p className="text-[11px] text-ash/80">支持直接点击右侧排行榜中的玩家带入姓名</p>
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
                      setRankLabel(preset.rankLabel.replace(/^[^\s]+\s/, ''));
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
              onChange={(e) => {
                setPointsInput(e.target.value);
                setRankLabel('自定义');
              }}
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
              className={`p-3 rounded-lg text-xs border flex items-center justify-between gap-2 ${
                feedback.type === 'ok'
                  ? 'bg-sage/15 border-sage/35 text-sage'
                  : 'bg-crimson/15 border-crimson/35 text-crimson'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{feedback.text}</span>
              </div>
              {feedback.type === 'ok' && monthEntries[0] && !feedback.text.startsWith('已撤销') && (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleUndoEntry(monthEntries[0])}
                  className="px-2.5 py-1 rounded-md bg-sage/20 hover:bg-sage/30 border border-sage/40 text-sage font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>撤销</span>
                </button>
              )}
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

          {/* Reward & Marquee Ticker Settings Card */}
          <form
            onSubmit={handleSaveSettings}
            className="p-5 rounded-xl bg-cedar border border-brass/20 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-brass/10">
              <div className="flex items-center gap-2 text-sm font-semibold text-ivory">
                <Gift className="w-4 h-4 text-brass" />
                <span>月度奖励与飞播条 ({selectedMonth})</span>
              </div>
              <label className="inline-flex items-center gap-1.5 text-xs text-ash cursor-pointer">
                <input
                  type="checkbox"
                  checked={tickerEnabled}
                  onChange={(e) => setTickerEnabled(e.target.checked)}
                  className="accent-brass cursor-pointer"
                />
                <span>开启飞播</span>
              </label>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="space-y-1">
                <label className="block text-ash">🥇 第一名奖励</label>
                <input
                  type="text"
                  value={reward1}
                  onChange={(e) => setReward1(e.target.value)}
                  placeholder="如：冠军奖杯 + 古巴雪茄礼盒"
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory focus:outline-none focus:border-brass"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-ash">🥈 第二名奖励</label>
                <input
                  type="text"
                  value={reward2}
                  onChange={(e) => setReward2(e.target.value)}
                  placeholder="如：亚军精选雪茄 3 支"
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory focus:outline-none focus:border-brass"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-ash">🥉 第三名奖励</label>
                <input
                  type="text"
                  value={reward3}
                  onChange={(e) => setReward3(e.target.value)}
                  placeholder="如：季军威士忌/特调饮品券"
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory focus:outline-none focus:border-brass"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-ash">大屏飞播滚动方向</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTickerDirection('left')}
                  className={`py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                    tickerDirection === 'left'
                      ? 'bg-brass text-espresso border-brass font-semibold'
                      : 'bg-mahogany text-ash border-brass/15'
                  }`}
                >
                  ← 向左滚动
                </button>
                <button
                  type="button"
                  onClick={() => setTickerDirection('right')}
                  className={`py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                    tickerDirection === 'right'
                      ? 'bg-brass text-espresso border-brass font-semibold'
                      : 'bg-mahogany text-ash border-brass/15'
                  }`}
                >
                  向右滚动 →
                </button>
              </div>
            </div>

            {settingsFeedback && (
              <div className="p-2.5 rounded-lg bg-sage/15 border border-sage/35 text-xs text-sage">
                {settingsFeedback}
              </div>
            )}

            <button
              type="submit"
              disabled={savingSettings}
              className="w-full py-2.5 rounded-xl bg-mahogany hover:bg-brass/20 border border-brass/35 text-brass-light text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingSettings ? '保存中...' : '保存奖励设置'}</span>
            </button>
          </form>
        </div>

        {/* Right: Monthly Leaderboard */}
        <div className="lg:col-span-8 rounded-xl bg-cedar border border-brass/15 overflow-hidden">
          <div className="p-4 border-b border-brass/15 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-ivory">
                {selectedMonth} 排行榜（共 {monthRankings.length} 位玩家）
              </h2>
              <p className="text-[11px] text-ash mt-0.5">点击任意玩家行即可将姓名带入左侧录入框</p>
            </div>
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
                const isPicked = playerName.trim() === rec.playerName;
                return (
                  <div
                    key={rec.id}
                    onClick={() => setPlayerName(rec.playerName)}
                    title="点击将玩家姓名带入左侧录入框"
                    className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition-colors ${
                      isPicked
                        ? 'bg-brass/15 border-l-2 border-l-brass'
                        : 'hover:bg-mahogany/40'
                    }`}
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
                      <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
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

      {/* Bottom: Poker Entry Logs (Session History) */}
      <div className="rounded-xl bg-cedar border border-brass/15 overflow-hidden">
        <div className="p-4 border-b border-brass/15 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-brass" />
            <h2 className="text-base font-semibold text-ivory">
              {selectedMonth} 积分录入记录（共 {monthEntries.length} 条流水）
            </h2>
          </div>
          <span className="text-xs text-ash">
            独立场次数：{new Set(monthEntries.map((e) => e.sessionCode)).size} 场
          </span>
        </div>

        <div className="divide-y divide-brass/10 max-h-[360px] overflow-y-auto">
          {monthEntries.length === 0 ? (
            <div className="py-10 text-center text-xs text-ash">
              {selectedMonth} 暂无场次录入流水记录（新录入的积分将自动记入此处）
            </div>
          ) : (
            monthEntries.map((entry) => (
              <div
                key={entry.id}
                className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-mahogany/30"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="px-2.5 py-1 rounded-md bg-mahogany border border-brass/25 font-mono text-xs font-bold text-brass shrink-0">
                    {entry.sessionCode}
                  </span>
                  <span className="text-sm font-semibold text-ivory truncate">{entry.playerName}</span>
                  {entry.rankLabel && (
                    <span className="px-2 py-0.5 rounded-full bg-brass/15 border border-brass/30 text-[11px] font-medium text-brass-light shrink-0">
                      {entry.rankLabel}
                    </span>
                  )}
                  {entry.note && <span className="text-xs text-ash truncate">{entry.note}</span>}
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <span className="font-mono text-sm font-bold text-brass">
                    {entry.mode === 'add' ? `${entry.points >= 0 ? '+' : ''}${entry.points}` : `设为 ${entry.points}`} 分
                  </span>
                  <span className="text-[11px] text-ash font-mono hidden sm:inline">
                    {formatDateTime(entry.createdAt)}
                  </span>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => void handleUndoEntry(entry)}
                    title="撤销此条录入并同步扣回积分与场次"
                    className="px-2.5 py-1.5 rounded-lg bg-mahogany hover:bg-crimson/20 text-ash hover:text-crimson border border-brass/15 text-xs flex items-center gap-1 cursor-pointer disabled:opacity-45"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>撤销</span>
                  </button>
                </div>
              </div>
            ))
          )}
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
