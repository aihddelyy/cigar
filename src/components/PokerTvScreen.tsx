import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Award, Crown, Flame, Medal, RefreshCw, Sparkles, Trophy } from 'lucide-react';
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

  useEffect(() => {
    const timer = setInterval(() => setNowClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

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

  const maxPoints = useMemo(() => {
    if (monthRankings.length === 0) return 1;
    return Math.max(1, ...monthRankings.map((r) => r.points));
  }, [monthRankings]);

  const totalGames = useMemo(
    () => monthRankings.reduce((sum, r) => sum + r.gamesPlayed, 0),
    [monthRankings],
  );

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
  const dateStr = nowClock.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const syncStr = lastSyncedAt.toLocaleTimeString('zh-CN', { hour12: false });
  const leader = monthRankings[0];

  return (
    <div className="relative h-[100dvh] bg-[#090706] text-ivory flex flex-col p-6 lg:px-12 lg:py-8 overflow-hidden select-none">
      {/* Ambient Radial Spotlight & Subtle Suit Watermark */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 75% 45% at 50% 0%, rgba(201, 151, 91, 0.16) 0%, rgba(201, 151, 91, 0.04) 45%, transparent 75%)',
        }}
      />
      <div className="pointer-events-none absolute top-10 right-14 text-[140px] font-serif text-brass/[0.03] leading-none tracking-widest hidden xl:block">
        ♠ ♥ ♣ ♦
      </div>

      {/* Broadcast Header */}
      <header className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-brass/25 shrink-0">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brass/30 via-brass/10 to-transparent border border-brass/50 shadow-[0_0_30px_rgba(201,151,91,0.2)] flex items-center justify-center text-brass shrink-0">
            <Trophy className="w-9 h-9" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-brass/15 border border-brass/35 text-xs lg:text-sm font-bold tracking-[0.18em] text-brass uppercase">
                <Flame className="w-4 h-4" />
                U茄德扑酒馆
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs lg:text-sm px-3 py-1 rounded-full bg-sage/15 text-sage border border-sage/30 font-mono">
                <span className="w-2 h-2 rounded-full bg-sage animate-pulse" />
                {storageMode === 'd1' ? '云端实时同步' : '本地模式'} · 30s 自动刷新
              </span>
            </div>
            <h1 className="text-3xl lg:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-[#F5EFE6] via-[#DFB277] to-[#C9975B] bg-clip-text text-transparent mt-2">
              {formatMonthTitle(selectedMonth)} 德州扑克积分荣誉榜
            </h1>
          </div>
        </div>

        {/* Right: Clock & Subtle Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2.5 rounded-xl bg-cedar/90 border border-brass/25 shadow-inner text-right">
            <div className="font-mono text-2xl lg:text-3xl font-bold text-brass tabular-nums leading-tight">
              {clockStr}
            </div>
            <div className="text-xs font-mono text-ash">
              {dateStr} · 同步 {syncStr}
            </div>
          </div>

          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value || getCurrentMonthStr())}
            className="px-3 py-2.5 rounded-xl bg-cedar/80 border border-brass/20 text-xs font-mono text-ivory focus:outline-none focus:border-brass"
          />

          <button
            type="button"
            onClick={() => void handleManualRefresh()}
            title="立即刷新"
            className="p-2.5 rounded-xl bg-cedar/80 hover:bg-mahogany border border-brass/20 text-brass cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onExitTv}
            className="px-3.5 py-2.5 rounded-xl bg-cedar/80 hover:bg-mahogany border border-brass/15 text-xs font-medium text-ash hover:text-ivory flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>后台</span>
          </button>
        </div>
      </header>

      {/* Summary Bar */}
      {monthRankings.length > 0 && (
        <div className="relative z-10 w-full max-w-6xl mx-auto grid grid-cols-3 gap-4 py-4 shrink-0">
          <div className="px-5 py-3 rounded-xl bg-cedar/70 border border-brass/15 flex items-center justify-between">
            <span className="text-xs lg:text-base text-ash">本月上榜玩家</span>
            <span className="font-mono text-xl lg:text-2xl font-bold text-ivory">
              {monthRankings.length} <span className="text-xs lg:text-sm font-normal text-ash">位</span>
            </span>
          </div>
          <div className="px-5 py-3 rounded-xl bg-cedar/70 border border-brass/15 flex items-center justify-between">
            <span className="text-xs lg:text-base text-ash">累计参赛人次</span>
            <span className="font-mono text-xl lg:text-2xl font-bold text-ivory">
              {totalGames} <span className="text-xs lg:text-sm font-normal text-ash">场</span>
            </span>
          </div>
          <div className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#281E12]/90 to-cedar/70 border border-brass/30 flex items-center justify-between gap-2">
            <span className="text-xs lg:text-base text-brass flex items-center gap-1.5 shrink-0">
              <Sparkles className="w-4 h-4" />
              当前榜首
            </span>
            <span className="text-base lg:text-xl font-bold text-ivory truncate">
              {leader ? `${leader.playerName} (${leader.points}分)` : '—'}
            </span>
          </div>
        </div>
      )}

      {/* Column Header */}
      {monthRankings.length > 0 && (
        <div className="relative z-10 w-full max-w-6xl mx-auto grid grid-cols-12 gap-4 px-8 py-3 text-xs lg:text-sm font-semibold tracking-[0.14em] text-ash/90 uppercase border-b border-brass/15 shrink-0">
          <div className="col-span-2">名次</div>
          <div className="col-span-6 text-center">玩家姓名</div>
          <div className="col-span-2 hidden sm:block text-center">参赛场次</div>
          <div className="col-span-4 sm:col-span-2 text-right">积分</div>
        </div>
      )}

      {/* Single-Row-Per-Player Auto-Scrolling Leaderboard */}
      <main
        ref={listContainerRef}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="relative z-10 w-full max-w-6xl mx-auto flex-1 overflow-y-auto py-3.5 space-y-3 pr-1"
      >
        {monthRankings.length === 0 ? (
          <div className="h-full min-h-[300px] rounded-3xl bg-cedar/50 border border-dashed border-brass/25 flex flex-col items-center justify-center text-center p-8">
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
            const barWidth = Math.max(4, Math.min(100, Math.round((player.points / maxPoints) * 100)));

            const rowStyle =
              rank === 1
                ? 'bg-gradient-to-r from-[#332412] via-[#1E1712] to-[#14100D] border-brass/80 border-l-4 border-l-brass shadow-[0_6px_28px_rgba(201,151,91,0.16)]'
                : rank === 2
                  ? 'bg-gradient-to-r from-[#23272E] via-[#191614] to-[#14100D] border-[#CBD5E1]/45 border-l-4 border-l-[#E2E8F0]'
                  : rank === 3
                    ? 'bg-gradient-to-r from-[#2A1D16] via-[#191614] to-[#14100D] border-[#D97746]/50 border-l-4 border-l-[#D97746]'
                    : 'bg-cedar/85 border-brass/15 hover:border-brass/30';

            const badgeStyle =
              rank === 1
                ? 'bg-gradient-to-br from-[#F0CA8E] to-[#B88242] text-espresso shadow-md'
                : rank === 2
                  ? 'bg-gradient-to-br from-[#F1F5F9] to-[#94A3B8] text-[#0F172A]'
                  : rank === 3
                    ? 'bg-gradient-to-br from-[#FDBA74] to-[#C25E2E] text-espresso'
                    : 'bg-mahogany text-brass border border-brass/25';

            const scoreColor =
              rank === 1
                ? 'text-[#F0CA8E]'
                : rank === 2
                  ? 'text-[#E2E8F0]'
                  : rank === 3
                    ? 'text-[#FDBA74]'
                    : 'text-ivory';

            return (
              <div
                key={player.id}
                className={`relative overflow-hidden grid grid-cols-12 items-center gap-4 px-6 lg:px-8 py-4 lg:py-5 rounded-2xl border transition-colors ${rowStyle}`}
              >
                {/* Subtle Proportional Score Bar */}
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 bg-brass/[0.04]"
                  style={{ width: `${barWidth}%` }}
                />

                {/* Rank */}
                <div className="relative col-span-2 flex items-center">
                  <span
                    className={`w-12 h-12 lg:w-14 lg:h-14 rounded-xl flex items-center justify-center font-mono text-xl lg:text-2xl font-extrabold shrink-0 ${badgeStyle}`}
                  >
                    {rank}
                  </span>
                </div>

                {/* Player Name (Centered) */}
                <div className="relative col-span-6 flex flex-col items-center justify-center text-center min-w-0">
                  <div className="flex items-center justify-center gap-3 max-w-full">
                    {rank === 1 && <Crown className="w-7 h-7 lg:w-8 lg:h-8 text-[#F0CA8E] shrink-0" />}
                    {rank === 2 && <Medal className="w-6 h-6 lg:w-7 lg:h-7 text-[#E2E8F0] shrink-0" />}
                    {rank === 3 && <Award className="w-6 h-6 lg:w-7 lg:h-7 text-[#FDBA74] shrink-0" />}
                    <span className="text-2xl lg:text-4xl font-extrabold text-ivory truncate">
                      {player.playerName}
                    </span>
                    {rank === 1 && (
                      <span className="hidden md:inline-block text-xs font-bold tracking-wider px-2.5 py-1 rounded bg-brass/20 text-brass border border-brass/40 uppercase shrink-0">
                        TOP 1
                      </span>
                    )}
                  </div>
                  {player.note && (
                    <span className="text-xs lg:text-sm text-ash truncate max-w-full mt-1">
                      {player.note}
                    </span>
                  )}
                </div>

                {/* Games Played */}
                <div className="relative col-span-2 hidden sm:flex justify-center">
                  <span className="px-3.5 py-1.5 rounded-full bg-espresso/70 border border-brass/15 font-mono text-sm lg:text-lg text-ash">
                    {player.gamesPlayed} 场
                  </span>
                </div>

                {/* Points */}
                <div className="relative col-span-4 sm:col-span-2 text-right flex items-baseline justify-end gap-1.5">
                  <span
                    className={`text-3xl lg:text-5xl font-extrabold font-mono tabular-nums ${scoreColor}`}
                  >
                    {player.points}
                  </span>
                  <span className="text-sm lg:text-lg text-ash">分</span>
                </div>
              </div>
            );
          })
        )}
      </main>

      {/* Footer */}
      <footer className="relative z-10 pt-3 border-t border-brass/15 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ash shrink-0">
        <span>
          U茄德扑酒馆 · 德州扑克月度积分荣誉榜（超出屏幕将自动平滑滚动）
        </span>
        <span className="font-mono text-brass/70">TV DISPLAY · {window.location.origin}/?tv=1</span>
      </footer>
    </div>
  );
};
