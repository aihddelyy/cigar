import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Award, Crown, Flame, RefreshCw, Trophy } from 'lucide-react';
import { useCigarStore } from '../store/CigarStore';

interface PokerTvScreenProps {
  onExitTv: () => void;
}

function getCurrentMonthStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function formatMonthTitle(monthStr: string): string {
  const [y, m] = monthStr.split('-');
  if (!y || !m) return monthStr;
  return `${y}年${Number(m)}月`;
}

export const PokerTvScreen: React.FC<PokerTvScreenProps> = ({ onExitTv }) => {
  const { pokerRankings, refreshPokerRankings, storageMode } = useCigarStore();

  const initialMonth = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const m = params.get('month');
    return m && /^\d{4}-\d{2}$/.test(m) ? m : getCurrentMonthStr();
  }, []);

  const [selectedMonth, setSelectedMonth] = useState(initialMonth);
  const [nowClock, setNowClock] = useState(() => new Date());
  const [lastSyncedAt, setLastSyncedAt] = useState(() => new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const listContainerRef = useRef<HTMLDivElement | null>(null);

  // Live clock every second
  useEffect(() => {
    const timer = setInterval(() => setNowClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Auto-refresh leaderboard from D1 every 30 seconds
  useEffect(() => {
    const poll = setInterval(async () => {
      await refreshPokerRankings();
      setLastSyncedAt(new Date());
    }, 30000);
    return () => clearInterval(poll);
  }, [refreshPokerRankings]);

  const monthRankings = useMemo(() => {
    return (pokerRankings ?? [])
      .filter((r) => r.month === selectedMonth)
      .sort((a, b) => b.points - a.points || a.updatedAt.localeCompare(b.updatedAt));
  }, [pokerRankings, selectedMonth]);

  // Smooth auto-scroll when the list overflows the TV viewport
  useEffect(() => {
    const el = listContainerRef.current;
    if (!el || monthRankings.length === 0) return;

    let pauseUntil = Date.now() + 2000;
    let direction: 'down' | 'reset_wait' = 'down';

    const timer = setInterval(() => {
      if (isPaused) return;
      if (el.scrollHeight <= el.clientHeight + 4) return;
      if (Date.now() < pauseUntil) return;

      if (direction === 'down') {
        const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
        if (atBottom) {
          direction = 'reset_wait';
          pauseUntil = Date.now() + 2500;
        } else {
          el.scrollTop += 1;
        }
      } else {
        el.scrollTop = 0;
        direction = 'down';
        pauseUntil = Date.now() + 2500;
      }
    }, 35);

    return () => clearInterval(timer);
  }, [monthRankings, isPaused]);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await refreshPokerRankings();
    setLastSyncedAt(new Date());
    setIsRefreshing(false);
  };

  const clockStr = nowClock.toLocaleTimeString('zh-CN', { hour12: false });
  const syncStr = lastSyncedAt.toLocaleTimeString('zh-CN', { hour12: false });

  return (
    <div className="h-[100dvh] bg-[#0B0908] text-ivory flex flex-col p-6 lg:p-8 overflow-hidden select-none">
      {/* Top TV Header */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-brass/25 shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-brass/15 border border-brass/40 flex items-center justify-center text-brass shrink-0">
            <Trophy className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-bold tracking-[0.2em] text-brass uppercase flex items-center gap-1.5">
                <Flame className="w-4 h-4" />
                U茄德扑酒馆
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-sage/15 text-sage border border-sage/30 font-mono">
                {storageMode === 'd1' ? '云端实时同步' : '本地模式'} · 每30秒自动刷新
              </span>
            </div>
            <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-ivory mt-1">
              {formatMonthTitle(selectedMonth)} 德州扑克积分排行榜
            </h1>
          </div>
        </div>

        {/* Clock & Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-cedar border border-brass/20 text-right">
            <div className="font-mono text-2xl font-bold text-brass tabular-nums">{clockStr}</div>
            <div className="text-[11px] font-mono text-ash">上次同步 {syncStr}</div>
          </div>

          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value || getCurrentMonthStr())}
            className="px-3.5 py-2.5 rounded-xl bg-cedar border border-brass/25 text-sm font-mono text-ivory focus:outline-none focus:border-brass"
          />

          <button
            type="button"
            onClick={() => void handleManualRefresh()}
            className="px-3.5 py-2.5 rounded-xl bg-cedar hover:bg-mahogany border border-brass/25 text-xs font-medium text-brass flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>刷新</span>
          </button>

          <button
            type="button"
            onClick={onExitTv}
            className="px-3.5 py-2.5 rounded-xl bg-cedar hover:bg-mahogany border border-brass/20 text-xs font-medium text-ash hover:text-ivory flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>返回后台</span>
          </button>
        </div>
      </header>

      {/* Column Header */}
      {monthRankings.length > 0 && (
        <div className="grid grid-cols-12 gap-4 px-6 py-3 text-xs font-semibold tracking-wider text-ash uppercase border-b border-brass/15 shrink-0">
          <div className="col-span-2 sm:col-span-1">名次</div>
          <div className="col-span-5 sm:col-span-5">玩家姓名</div>
          <div className="col-span-2 hidden sm:block text-center">参赛场次</div>
          <div className="col-span-2 hidden sm:block">备注</div>
          <div className="col-span-5 sm:col-span-2 text-right">积分</div>
        </div>
      )}

      {/* Single-Row-Per-Player Scrollable Leaderboard */}
      <main
        ref={listContainerRef}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="flex-1 overflow-y-auto py-4 space-y-2.5 pr-1"
      >
        {monthRankings.length === 0 ? (
          <div className="h-full min-h-[300px] rounded-3xl bg-cedar/60 border border-dashed border-brass/25 flex flex-col items-center justify-center text-center p-8">
            <Trophy className="w-16 h-16 text-brass/40 mb-4" />
            <div className="text-2xl font-semibold text-ivory">
              {formatMonthTitle(selectedMonth)} 暂未录入玩家积分
            </div>
            <p className="text-base text-ash mt-2">
              请在收银台或管理后台的「德扑排行」页面录入玩家姓名与积分，大屏将自动刷新展示。
            </p>
          </div>
        ) : (
          monthRankings.map((player, idx) => {
            const rank = idx + 1;
            const rowStyle =
              rank === 1
                ? 'bg-gradient-to-r from-[#2E2212] via-[#1B1613] to-[#15110E] border-brass/70 shadow-[0_0_24px_rgba(201,151,91,0.12)]'
                : rank === 2
                  ? 'bg-gradient-to-r from-[#22252A] via-[#1B1613] to-[#15110E] border-[#CBD5E1]/40'
                  : rank === 3
                    ? 'bg-gradient-to-r from-[#281C16] via-[#1B1613] to-[#15110E] border-[#D97746]/45'
                    : 'bg-cedar border-brass/15';

            const badgeStyle =
              rank === 1
                ? 'bg-brass text-espresso'
                : rank === 2
                  ? 'bg-[#E2E8F0] text-[#0F172A]'
                  : rank === 3
                    ? 'bg-[#D97746] text-espresso'
                    : 'bg-mahogany text-brass border border-brass/25';

            const scoreColor =
              rank === 1
                ? 'text-brass'
                : rank === 2
                  ? 'text-[#E2E8F0]'
                  : rank === 3
                    ? 'text-[#FDBA74]'
                    : 'text-ivory';

            return (
              <div
                key={player.id}
                className={`grid grid-cols-12 items-center gap-4 px-6 py-4 rounded-2xl border ${rowStyle}`}
              >
                {/* Rank */}
                <div className="col-span-2 sm:col-span-1 flex items-center gap-2">
                  <span
                    className={`w-11 h-11 rounded-xl flex items-center justify-center font-mono text-xl font-extrabold shrink-0 ${badgeStyle}`}
                  >
                    {rank}
                  </span>
                </div>

                {/* Player Name */}
                <div className="col-span-5 sm:col-span-5 flex items-center gap-3 min-w-0">
                  {rank === 1 && <Crown className="w-6 h-6 text-brass shrink-0" />}
                  {(rank === 2 || rank === 3) && (
                    <Award
                      className={`w-5 h-5 shrink-0 ${rank === 2 ? 'text-[#E2E8F0]' : 'text-[#FDBA74]'}`}
                    />
                  )}
                  <span className="text-xl lg:text-2xl font-bold text-ivory truncate">
                    {player.playerName}
                  </span>
                </div>

                {/* Games Played */}
                <div className="col-span-2 hidden sm:block text-center font-mono text-base text-ash">
                  {player.gamesPlayed} 场
                </div>

                {/* Note */}
                <div className="col-span-2 hidden sm:block text-sm text-ash truncate">
                  {player.note ?? '—'}
                </div>

                {/* Points */}
                <div className="col-span-5 sm:col-span-2 text-right flex items-baseline justify-end gap-1.5">
                  <span
                    className={`text-3xl lg:text-4xl font-extrabold font-mono tabular-nums ${scoreColor}`}
                  >
                    {player.points}
                  </span>
                  <span className="text-sm text-ash">分</span>
                </div>
              </div>
            );
          })
        )}
      </main>

      {/* Footer */}
      <footer className="pt-4 border-t border-brass/15 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ash shrink-0">
        <span>
          U茄德扑酒馆 · 德州扑克月度积分荣誉榜（共 {monthRankings.length} 位上榜玩家 · 超出屏幕自动滚动）
        </span>
        <span className="font-mono">TV DISPLAY MODE · {window.location.origin}/?tv=1</span>
      </footer>
    </div>
  );
};
