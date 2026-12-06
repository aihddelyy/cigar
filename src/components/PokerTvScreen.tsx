import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award, Calendar, Crown, Flame, Medal, RefreshCw, Sparkles, Trophy, Users } from 'lucide-react';
import { useCigarStore } from '../store/CigarStore';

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

const DavidChiuPortraitSvg: React.FC = () => (
  <svg viewBox="0 0 80 80" className="w-full h-full bg-[#120d08]" aria-label="David Chiu 邱芳全">
    <defs>
      <radialGradient id="chiuGlow" cx="50%" cy="35%" r="60%">
        <stop offset="0%" stopColor="#C9975B" stopOpacity="0.34" />
        <stop offset="100%" stopColor="#120d08" stopOpacity="1" />
      </radialGradient>
    </defs>
    <rect width="80" height="80" fill="url(#chiuGlow)" />
    {/* Classic Gentleman Hair & Glasses */}
    <path d="M29 31 C29 22 51 22 51 31 C49 27 31 27 29 31 Z" fill="#1e150e" stroke="#C9975B" strokeWidth="1.3" />
    <circle cx="40" cy="39" r="10.5" fill="#231810" stroke="#C9975B" strokeWidth="1.4" />
    <rect x="31.5" y="36" width="7" height="4.5" rx="1.5" fill="#120d08" stroke="#C9975B" strokeWidth="1.2" />
    <rect x="41.5" y="36" width="7" height="4.5" rx="1.5" fill="#120d08" stroke="#C9975B" strokeWidth="1.2" />
    <line x1="38.5" y1="38" x2="41.5" y2="38" stroke="#C9975B" strokeWidth="1.2" />
    {/* Tailored Suit */}
    <path d="M18 76 C18 58 28 52 40 52 C52 52 62 58 62 76 Z" fill="#1a120c" stroke="#C9975B" strokeWidth="1.4" />
    <path d="M35 52 L40 65 L45 52" fill="none" stroke="#C9975B" strokeWidth="1.3" />
    {/* 5x Bracelet Badge */}
    <rect x="47" y="54" width="24" height="16" rx="3" fill="#120d08" stroke="#C9975B" strokeWidth="1.2" />
    <text x="59" y="65" textAnchor="middle" fill="#C9975B" fontSize="8.5" fontWeight="900">
      A♠A<tspan fill="#ef4444">♦</tspan>
    </text>
  </svg>
);

const JjLiuPortraitSvg: React.FC = () => (
  <svg viewBox="0 0 80 80" className="w-full h-full bg-[#120d08]" aria-label="JJ Liu 刘璇">
    <defs>
      <radialGradient id="liuGlow" cx="50%" cy="35%" r="60%">
        <stop offset="0%" stopColor="#C9975B" stopOpacity="0.34" />
        <stop offset="100%" stopColor="#120d08" stopOpacity="1" />
      </radialGradient>
    </defs>
    <rect width="80" height="80" fill="url(#liuGlow)" />
    {/* Elegant Hair & Crown Accent */}
    <path d="M25 46 C24 23 31 18 40 18 C49 18 56 23 55 46" fill="#1e150e" stroke="#C9975B" strokeWidth="1.4" />
    <circle cx="40" cy="38" r="10" fill="#231810" stroke="#C9975B" strokeWidth="1.3" />
    <path d="M20 76 C20 59 29 53 40 53 C51 53 60 59 60 76 Z" fill="#1a120c" stroke="#C9975B" strokeWidth="1.4" />
    {/* Queen of Poker Badge */}
    <rect x="47" y="54" width="24" height="16" rx="3" fill="#120d08" stroke="#C9975B" strokeWidth="1.2" />
    <text x="59" y="65" textAnchor="middle" fill="#f8f7f6" fontSize="8.5" fontWeight="900">
      Q♠Q<tspan fill="#ef4444">♥</tspan>
    </text>
  </svg>
);

const AaronZangPortraitSvg: React.FC = () => (
  <svg viewBox="0 0 80 80" className="w-full h-full bg-[#120d08]" aria-label="Aaron Zang 臧书奴">
    <defs>
      <radialGradient id="zangGlow" cx="50%" cy="35%" r="60%">
        <stop offset="0%" stopColor="#C9975B" stopOpacity="0.34" />
        <stop offset="100%" stopColor="#120d08" stopOpacity="1" />
      </radialGradient>
    </defs>
    <rect width="80" height="80" fill="url(#zangGlow)" />
    {/* Sharp Modern Hair & Suit */}
    <path d="M29 32 C29 20 51 20 51 32 L47 28 L33 28 Z" fill="#1e150e" stroke="#C9975B" strokeWidth="1.3" />
    <circle cx="40" cy="39" r="10" fill="#231810" stroke="#C9975B" strokeWidth="1.4" />
    <path d="M18 76 C18 58 28 52 40 52 C52 52 62 58 62 76 Z" fill="#1a120c" stroke="#C9975B" strokeWidth="1.4" />
    <polygon points="40,53 36,64 40,68 44,64" fill="#C9975B" opacity="0.85" />
    {/* High Roller K-K Badge */}
    <rect x="47" y="54" width="24" height="16" rx="3" fill="#120d08" stroke="#C9975B" strokeWidth="1.2" />
    <text x="59" y="65" textAnchor="middle" fill="#C9975B" fontSize="8.5" fontWeight="900">
      K♠K♣
    </text>
  </svg>
);

const PokerLegendsBanner: React.FC = () => {
  const royalFlush = [
    { rank: 'A', suit: '♠', rot: '-rotate-12 translate-y-1' },
    { rank: 'K', suit: '♠', rot: '-rotate-6' },
    { rank: 'Q', suit: '♠', rot: 'rotate-0 -translate-y-0.5' },
    { rank: 'J', suit: '♠', rot: 'rotate-6' },
    { rank: '10', suit: '♠', rot: 'rotate-12 translate-y-1' },
  ];

  const legends = [
    {
      name: '陈强尼 Johnny Chan',
      title: '东方快车 · 10条WSOP金手链',
      quote: '“耐心与侵略性铸就冠军”',
      imgSrc: '/poker/chan.jpg',
      fallback: null,
    },
    {
      name: '邱芳全 David Chiu',
      title: '华人传奇 · 5条WSOP金手链',
      quote: '“专注牌桌上的每一次抉择”',
      imgSrc: null as string | null,
      fallback: <DavidChiuPortraitSvg />,
    },
    {
      name: '刘璇 JJ Liu',
      title: '华人德扑女王 · WPT传奇',
      quote: '“无畏之心，敏锐洞察全局”',
      imgSrc: null as string | null,
      fallback: <JjLiuPortraitSvg />,
    },
    {
      name: '臧书奴 Aaron Zang',
      title: 'Triton 百万豪客赛冠军',
      quote: '“敢于全下，方能问鼎巅峰”',
      imgSrc: null as string | null,
      fallback: <AaronZangPortraitSvg />,
    },
  ];

  return (
    <section className="relative max-w-6xl w-full mx-auto mb-4 rounded-2xl bg-[#1a140f]/85 border border-[#C9975B]/25 px-5 py-3.5 shadow-2xl overflow-hidden shrink-0">
      <div className="flex items-center justify-between gap-4">
        {/* Left Decorative Royal Flush Cards */}
        <div className="hidden xl:flex flex-col items-center justify-center gap-1.5 px-2 shrink-0">
          <div className="flex -space-x-3">
            {royalFlush.map((card) => (
              <div
                key={card.rank}
                className={`w-10 h-14 rounded-lg bg-gradient-to-b from-[#251c14] to-[#120d09] border border-[#C9975B]/60 shadow-lg flex flex-col items-center justify-center ${card.rot}`}
              >
                <span className="text-xs font-black text-[#C9975B] leading-none">{card.rank}</span>
                <span className="text-sm text-[#f8f7f6] leading-none mt-0.5">{card.suit}</span>
              </div>
            ))}
          </div>
          <span className="text-[10px] font-extrabold tracking-[0.22em] text-[#C9975B]/85 uppercase">
            Royal Flush
          </span>
        </div>

        {/* 4 Texas Hold'em Hall of Fame Portraits */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
          {legends.map((legend) => (
            <div
              key={legend.name}
              className="flex items-center gap-3 p-2.5 rounded-xl bg-[#110c08]/90 border border-[#C9975B]/20 shadow-md"
            >
              <div className="w-14 h-14 rounded-lg overflow-hidden border border-[#C9975B]/45 shrink-0 shadow-inner">
                {legend.imgSrc ? (
                  <img
                    src={legend.imgSrc}
                    alt={legend.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  legend.fallback
                )}
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-black text-[#f8f7f6] truncate">{legend.name}</h3>
                <p className="text-[11px] font-bold text-[#C9975B] truncate">{legend.title}</p>
                <p className="text-[11px] text-[#f8f7f6]/65 italic truncate mt-0.5">{legend.quote}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Right Decorative Stacked Poker Chips */}
        <div className="hidden xl:flex flex-col items-center justify-center gap-1.5 px-2 shrink-0">
          <div className="flex items-end gap-2">
            <div className="flex flex-col -space-y-2.5">
              <div className="w-10 h-4 rounded-full bg-gradient-to-r from-[#C9975B] via-[#e5be8a] to-[#a9783f] border-2 border-[#120d09] shadow-md" />
              <div className="w-10 h-4 rounded-full bg-[#241a12] border-2 border-[#C9975B] shadow-md" />
              <div className="w-10 h-4 rounded-full bg-gradient-to-r from-[#C9975B] via-[#e5be8a] to-[#a9783f] border-2 border-[#120d09] shadow-md" />
              <div className="w-10 h-4 rounded-full bg-[#7f1d1d] border-2 border-[#C9975B] shadow-md" />
            </div>
            <div className="flex flex-col -space-y-2.5">
              <div className="w-10 h-4 rounded-full bg-[#241a12] border-2 border-[#C9975B] shadow-md" />
              <div className="w-10 h-4 rounded-full bg-gradient-to-r from-[#C9975B] via-[#e5be8a] to-[#a9783f] border-2 border-[#120d09] shadow-md" />
              <div className="w-10 h-4 rounded-full bg-[#7f1d1d] border-2 border-[#C9975B] shadow-md" />
            </div>
          </div>
          <span className="text-[10px] font-extrabold tracking-[0.22em] text-[#C9975B]/85 uppercase">
            All In · Glory
          </span>
        </div>
      </div>
    </section>
  );
};

export const PokerTvScreen: React.FC = () => {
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
    <div className="relative h-[100dvh] bg-[#120d09] text-[#f8f7f6] flex flex-col px-6 py-4 lg:px-12 lg:py-6 overflow-hidden select-none">
      {/* Ambient Radial Gold & Crimson Lounge Spotlights */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 75% 45% at 50% 0%, rgba(201, 151, 91, 0.2) 0%, rgba(127, 29, 29, 0.08) 48%, transparent 78%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            'radial-gradient(#C9975B 1px, transparent 1px), radial-gradient(#C9975B 1px, transparent 1px)',
          backgroundSize: '44px 44px',
          backgroundPosition: '0 0, 22px 22px',
        }}
      />
      {/* Subtle Giant Poker Suit Watermarks */}
      <div className="pointer-events-none absolute -left-8 bottom-8 text-[220px] leading-none text-[#C9975B]/[0.03] font-serif">
        ♠
      </div>
      <div className="pointer-events-none absolute -right-8 top-28 text-[220px] leading-none text-red-500/[0.03] font-serif">
        ♥
      </div>

      {/* 1. Championship Header */}
      <header className="relative z-10 max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 pb-4 mb-4 border-b border-[#C9975B]/25 shrink-0">
        <div className="flex items-center gap-5">
          <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-[#C9975B]/30 via-[#C9975B]/15 to-transparent border border-[#C9975B]/50 flex items-center justify-center shadow-[0_0_28px_rgba(201,151,91,0.28)]">
            <Trophy className="w-9 h-9 text-[#C9975B]" />
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#C9975B] animate-ping opacity-75" />
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#C9975B]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm lg:text-base font-extrabold tracking-[0.22em] text-[#C9975B] uppercase">
                U茄德扑酒馆 · TEXAS HOLD&apos;EM CHAMPIONSHIP
              </span>
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C9975B]/15 border border-[#C9975B]/35 text-xs font-bold text-[#e5be8a]">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                {storageMode === 'd1' ? '云端实时同步 · 30s 自动刷新' : '本地演示模式'}
              </span>
            </div>
            <h1 className="text-3xl lg:text-5xl font-black tracking-tight mt-1 bg-gradient-to-r from-[#f8f7f6] via-[#f2d3a4] to-[#C9975B] bg-clip-text text-transparent">
              {formatMonthTitle(selectedMonth)} 德州扑克积分荣誉榜
            </h1>
          </div>
        </div>

        {/* Right: Digital Clock, Month Picker & Refresh (No Admin/Exit Entry) */}
        <div className="flex items-center gap-4">
          <div className="text-right pr-4 border-r border-[#C9975B]/20">
            <div className="text-4xl lg:text-5xl font-mono font-black tracking-wider text-[#f8f7f6] tabular-nums leading-none">
              {clockStr}
            </div>
            <div className="text-xs lg:text-sm text-[#f8f7f6]/60 mt-1.5 font-mono tabular-nums">
              {dateStr} · 上次同步 {syncStr}
            </div>
          </div>

          <label className="inline-flex items-center gap-2 bg-[#1d150f] border border-[#C9975B]/30 rounded-xl px-3.5 py-2.5 text-sm lg:text-base font-semibold text-[#f8f7f6]">
            <Calendar className="w-4 h-4 text-[#C9975B]" />
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent text-[#f8f7f6] focus:outline-none cursor-pointer"
            />
          </label>

          <button
            type="button"
            onClick={handleManualRefresh}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C9975B] hover:bg-[#d8a76c] text-[#120d09] font-extrabold text-sm lg:text-base shadow-lg shadow-[#C9975B]/20 transition-all active:scale-95 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>刷新</span>
          </button>
        </div>
      </header>

      {/* 2. Texas Hold'em Hall of Fame & Poker Graphics Banner */}
      <PokerLegendsBanner />

      {/* 3. Live Stats Summary Bar */}
      <section className="relative z-10 max-w-6xl w-full mx-auto grid grid-cols-3 gap-4 mb-4 shrink-0">
        <div className="flex items-center justify-between px-5 py-3.5 rounded-xl bg-[#1a140f]/85 border border-[#C9975B]/20 shadow-lg">
          <div>
            <p className="text-xs lg:text-sm font-semibold text-[#f8f7f6]/60">本月上榜玩家</p>
            <p className="text-2xl lg:text-4xl font-black text-[#f8f7f6] mt-0.5 tabular-nums">
              {monthRankings.length} <span className="text-base lg:text-xl font-bold text-[#f8f7f6]/70">位</span>
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#C9975B]/15 border border-[#C9975B]/30 flex items-center justify-center">
            <Users className="w-6 h-6 text-[#C9975B]" />
          </div>
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 rounded-xl bg-[#1a140f]/85 border border-[#C9975B]/20 shadow-lg">
          <div>
            <p className="text-xs lg:text-sm font-semibold text-[#f8f7f6]/60">累计参赛人次</p>
            <p className="text-2xl lg:text-4xl font-black text-[#f8f7f6] mt-0.5 tabular-nums">
              {totalGames} <span className="text-base lg:text-xl font-bold text-[#f8f7f6]/70">人次</span>
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#C9975B]/15 border border-[#C9975B]/30 flex items-center justify-center">
            <Flame className="w-6 h-6 text-[#C9975B]" />
          </div>
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 rounded-xl bg-gradient-to-r from-[#C9975B]/20 via-[#C9975B]/10 to-[#1a140f]/90 border border-[#C9975B]/45 shadow-lg">
          <div className="min-w-0 pr-2">
            <p className="text-xs lg:text-sm font-bold text-[#C9975B]">当前榜首</p>
            <p className="text-xl lg:text-3xl font-black text-[#f8f7f6] mt-0.5 truncate tabular-nums">
              {leader ? (
                <>
                  {leader.playerName} · <span className="text-[#C9975B]">{leader.points.toLocaleString()}</span> 分
                </>
              ) : (
                <span className="text-[#f8f7f6]/50">虚位以待</span>
              )}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#C9975B] flex items-center justify-center shadow-md shadow-[#C9975B]/30 shrink-0">
            <Crown className="w-6 h-6 text-[#120d09]" />
          </div>
        </div>
      </section>

      {/* 4. One-Player-Per-Row 65-inch TV Leaderboard */}
      <main className="relative z-10 max-w-6xl w-full mx-auto flex-1 min-h-0 flex flex-col rounded-2xl bg-[#18120d]/90 border border-[#C9975B]/30 shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden">
        {/* Column Headers */}
        <div className="grid grid-cols-12 items-center px-8 lg:px-12 py-3.5 bg-[#110c08]/95 border-b border-[#C9975B]/25 text-sm lg:text-lg font-extrabold text-[#C9975B] tracking-widest shrink-0">
          <div className="col-span-2 text-left">名次</div>
          <div className="col-span-6 text-center">玩家姓名</div>
          <div className="col-span-2 text-center">参赛场次</div>
          <div className="col-span-2 text-right">积分</div>
        </div>

        {/* Scrollable Rows */}
        {monthRankings.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
            <Sparkles className="w-16 h-16 text-[#C9975B]/40 mb-4" />
            <p className="text-2xl lg:text-4xl font-black text-[#f8f7f6]/80">
              {formatMonthTitle(selectedMonth)} 暂无积分记录
            </p>
            <p className="text-base lg:text-xl text-[#f8f7f6]/50 mt-2">
              请由管理员在后台录入玩家战绩，大屏将自动实时刷新
            </p>
          </div>
        ) : (
          <div
            ref={listContainerRef}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className="flex-1 min-h-0 overflow-y-auto divide-y divide-[#C9975B]/15 scrollbar-none"
          >
            {monthRankings.map((player, idx) => {
              const rank = idx + 1;
              const isTop1 = rank === 1;
              const isTop2 = rank === 2;
              const isTop3 = rank === 3;
              const pct = Math.max(8, Math.round((player.points / maxPoints) * 100));

              return (
                <div
                  key={player.id}
                  className={`grid grid-cols-12 items-center px-8 lg:px-12 py-4 lg:py-5 transition-colors ${
                    isTop1
                      ? 'bg-gradient-to-r from-[#C9975B]/20 via-[#C9975B]/10 to-transparent'
                      : isTop2
                      ? 'bg-[#f8f7f6]/[0.05]'
                      : isTop3
                      ? 'bg-[#C9975B]/[0.06]'
                      : 'hover:bg-[#f8f7f6]/[0.03]'
                  }`}
                >
                  {/* Rank Badge */}
                  <div className="col-span-2 flex items-center gap-3">
                    {isTop1 ? (
                      <div className="w-12 h-12 lg:w-14 lg:h-14 rounded-xl bg-gradient-to-br from-[#f3d19c] to-[#C9975B] text-[#120d09] font-black text-2xl lg:text-3xl flex items-center justify-center shadow-lg shadow-[#C9975B]/35 ring-2 ring-[#f3d19c]/70">
                        <Crown className="w-7 h-7 lg:w-8 lg:h-8" />
                      </div>
                    ) : isTop2 ? (
                      <div className="w-12 h-12 lg:w-14 lg:h-14 rounded-xl bg-gradient-to-br from-zinc-100 to-zinc-400 text-[#120d09] font-black text-2xl lg:text-3xl flex items-center justify-center shadow-md ring-2 ring-zinc-200/60">
                        <Medal className="w-7 h-7 lg:w-8 lg:h-8" />
                      </div>
                    ) : isTop3 ? (
                      <div className="w-12 h-12 lg:w-14 lg:h-14 rounded-xl bg-gradient-to-br from-amber-600 to-amber-800 text-[#f8f7f6] font-black text-2xl lg:text-3xl flex items-center justify-center shadow-md ring-2 ring-amber-500/50">
                        <Award className="w-7 h-7 lg:w-8 lg:h-8" />
                      </div>
                    ) : (
                      <div className="w-12 h-12 lg:w-14 lg:h-14 rounded-xl bg-[#110c08] border border-[#C9975B]/30 text-[#C9975B] font-black text-2xl lg:text-3xl flex items-center justify-center tabular-nums">
                        {rank}
                      </div>
                    )}
                    <span
                      className={`text-xl lg:text-2xl font-black tabular-nums ${
                        isTop1 ? 'text-[#f3d19c]' : isTop2 ? 'text-zinc-200' : isTop3 ? 'text-amber-400' : 'text-[#f8f7f6]/50'
                      }`}
                    >
                      #{rank}
                    </span>
                  </div>

                  {/* Centered Player Name (No TOP 1 badge, aligned across all rows) */}
                  <div className="col-span-6 text-center px-4">
                    <span
                      className={`block truncate tracking-wide ${
                        isTop1
                          ? 'text-3xl lg:text-5xl font-black text-[#f8f7f6]'
                          : isTop2 || isTop3
                          ? 'text-3xl lg:text-4xl font-black text-[#f8f7f6]'
                          : 'text-2xl lg:text-4xl font-bold text-[#f8f7f6]/90'
                      }`}
                    >
                      {player.playerName}
                    </span>
                  </div>

                  {/* Games Played */}
                  <div className="col-span-2 flex justify-center">
                    <span className="px-4 py-1.5 rounded-full bg-[#110c08]/85 border border-[#C9975B]/25 text-base lg:text-xl font-bold text-[#f8f7f6]/85 tabular-nums">
                      {player.gamesPlayed} 场
                    </span>
                  </div>

                  {/* Points + Progress Bar */}
                  <div className="col-span-2 flex flex-col items-end">
                    <span
                      className={`font-black tabular-nums leading-none ${
                        isTop1
                          ? 'text-3xl lg:text-5xl text-[#f3d19c]'
                          : 'text-2xl lg:text-4xl text-[#C9975B]'
                      }`}
                    >
                      {player.points.toLocaleString()}
                    </span>
                    <div className="w-24 lg:w-32 h-1.5 rounded-full bg-[#110c08] overflow-hidden mt-2">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#C9975B] to-[#f3d19c]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer Auto-Scroll Indicator */}
        {monthRankings.length > 0 && (
          <div className="px-8 py-2 bg-[#110c08]/95 border-t border-[#C9975B]/20 flex items-center justify-between text-xs lg:text-sm text-[#C9975B]/75 shrink-0">
            <span>♠ ♥ ♣ ♦ 荣耀积分 · 每 30 秒自动同步最新战绩</span>
            <span>自动轮播榜单 · 共 {monthRankings.length} 位上榜玩家</span>
          </div>
        )}
      </main>
    </div>
  );
};
