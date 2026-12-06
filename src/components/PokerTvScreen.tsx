import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award, Calendar, Crown, Flame, Medal, Palette, RefreshCw, Sparkles, Trophy, Users } from 'lucide-react';
import { useCigarStore } from '../store/CigarStore';

type TvStyleKey = 'gold' | 'arena' | 'emerald' | 'cinema';

interface TvThemeConfig {
  label: string;
  desc: string;
  rootBg: string;
  spotlight: string;
  accentHex: string;
  accentText: string;
  accentSoftBg: string;
  cardBg: string;
  cardBorder: string;
  headerBorder: string;
  rowTop1Bg: string;
  rowTop2Bg: string;
  rowTop3Bg: string;
  scoreBarFrom: string;
  scoreBarTo: string;
  showLegends: boolean;
  showTop3Podium: boolean;
  isEmeraldFelt?: boolean;
}

const TV_THEMES: Record<TvStyleKey, TvThemeConfig> = {
  gold: {
    label: '黑金奢华',
    desc: '黑金雪茄吧 · 华人名人堂',
    rootBg: 'bg-[#120d09] text-[#f8f7f6]',
    spotlight:
      'radial-gradient(ellipse 75% 45% at 50% 0%, rgba(201, 151, 91, 0.22) 0%, rgba(127, 29, 29, 0.08) 48%, transparent 78%)',
    accentHex: '#C9975B',
    accentText: 'text-[#C9975B]',
    accentSoftBg: 'bg-[#C9975B]/15 border-[#C9975B]/35',
    cardBg: 'bg-[#18120d]/90',
    cardBorder: 'border-[#C9975B]/30',
    headerBorder: 'border-[#C9975B]/25',
    rowTop1Bg: 'bg-gradient-to-r from-[#C9975B]/22 via-[#C9975B]/10 to-transparent',
    rowTop2Bg: 'bg-[#f8f7f6]/[0.05]',
    rowTop3Bg: 'bg-[#C9975B]/[0.06]',
    scoreBarFrom: '#C9975B',
    scoreBarTo: '#f3d19c',
    showLegends: true,
    showTop3Podium: false,
  },
  arena: {
    label: '热血赛事',
    desc: 'WSOP 霓虹竞技 · 冠亚季军卡座',
    rootBg: 'bg-[#090b14] text-slate-50',
    spotlight:
      'radial-gradient(ellipse 80% 50% at 50% 0%, rgba(239, 68, 68, 0.22) 0%, rgba(245, 158, 11, 0.14) 38%, rgba(15, 23, 42, 0.2) 72%, transparent 90%)',
    accentHex: '#f59e0b',
    accentText: 'text-amber-400',
    accentSoftBg: 'bg-red-500/15 border-red-500/40',
    cardBg: 'bg-[#101424]/90',
    cardBorder: 'border-amber-500/30',
    headerBorder: 'border-red-500/30',
    rowTop1Bg: 'bg-gradient-to-r from-amber-500/20 via-red-500/10 to-transparent',
    rowTop2Bg: 'bg-slate-200/[0.05]',
    rowTop3Bg: 'bg-amber-600/[0.08]',
    scoreBarFrom: '#ef4444',
    scoreBarTo: '#fbbf24',
    showLegends: false,
    showTop3Podium: true,
  },
  emerald: {
    label: '翡翠赌桌',
    desc: '经典祖母绿呢绒 · 镶金牌桌',
    rootBg: 'bg-[#071e15] text-[#f4f7f5]',
    spotlight:
      'radial-gradient(ellipse 80% 55% at 50% 35%, rgba(16, 185, 129, 0.22) 0%, rgba(212, 175, 55, 0.10) 45%, transparent 80%)',
    accentHex: '#d4af37',
    accentText: 'text-[#e5c158]',
    accentSoftBg: 'bg-emerald-500/15 border-[#d4af37]/40',
    cardBg: 'bg-[#0a261b]/90',
    cardBorder: 'border-[#d4af37]/40',
    headerBorder: 'border-[#d4af37]/30',
    rowTop1Bg: 'bg-gradient-to-r from-[#d4af37]/25 via-emerald-500/10 to-transparent',
    rowTop2Bg: 'bg-white/[0.05]',
    rowTop3Bg: 'bg-[#d4af37]/[0.08]',
    scoreBarFrom: '#10b981',
    scoreBarTo: '#e5c158',
    showLegends: true,
    showTop3Podium: false,
    isEmeraldFelt: true,
  },
  cinema: {
    label: '极简巨幕',
    desc: '纯黑 OLED · 超大号远距字体',
    rootBg: 'bg-black text-white',
    spotlight:
      'radial-gradient(ellipse 70% 35% at 50% 0%, rgba(255, 255, 255, 0.08) 0%, transparent 70%)',
    accentHex: '#f5c469',
    accentText: 'text-[#f5c469]',
    accentSoftBg: 'bg-white/10 border-white/20',
    cardBg: 'bg-zinc-950/95',
    cardBorder: 'border-zinc-800',
    headerBorder: 'border-zinc-800',
    rowTop1Bg: 'bg-gradient-to-r from-[#f5c469]/18 via-white/[0.03] to-transparent',
    rowTop2Bg: 'bg-white/[0.03]',
    rowTop3Bg: 'bg-white/[0.02]',
    scoreBarFrom: '#f5c469',
    scoreBarTo: '#ffffff',
    showLegends: false,
    showTop3Podium: false,
  },
};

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
    <path d="M29 31 C29 22 51 22 51 31 C49 27 31 27 29 31 Z" fill="#1e150e" stroke="#C9975B" strokeWidth="1.3" />
    <circle cx="40" cy="39" r="10.5" fill="#231810" stroke="#C9975B" strokeWidth="1.4" />
    <rect x="31.5" y="36" width="7" height="4.5" rx="1.5" fill="#120d08" stroke="#C9975B" strokeWidth="1.2" />
    <rect x="41.5" y="36" width="7" height="4.5" rx="1.5" fill="#120d08" stroke="#C9975B" strokeWidth="1.2" />
    <line x1="38.5" y1="38" x2="41.5" y2="38" stroke="#C9975B" strokeWidth="1.2" />
    <path d="M18 76 C18 58 28 52 40 52 C52 52 62 58 62 76 Z" fill="#1a120c" stroke="#C9975B" strokeWidth="1.4" />
    <path d="M35 52 L40 65 L45 52" fill="none" stroke="#C9975B" strokeWidth="1.3" />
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
    <path d="M25 46 C24 23 31 18 40 18 C49 18 56 23 55 46" fill="#1e150e" stroke="#C9975B" strokeWidth="1.4" />
    <circle cx="40" cy="38" r="10" fill="#231810" stroke="#C9975B" strokeWidth="1.3" />
    <path d="M20 76 C20 59 29 53 40 53 C51 53 60 59 60 76 Z" fill="#1a120c" stroke="#C9975B" strokeWidth="1.4" />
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
    <path d="M29 32 C29 20 51 20 51 32 L47 28 L33 28 Z" fill="#1e150e" stroke="#C9975B" strokeWidth="1.3" />
    <circle cx="40" cy="39" r="10" fill="#231810" stroke="#C9975B" strokeWidth="1.4" />
    <path d="M18 76 C18 58 28 52 40 52 C52 52 62 58 62 76 Z" fill="#1a120c" stroke="#C9975B" strokeWidth="1.4" />
    <polygon points="40,53 36,64 40,68 44,64" fill="#C9975B" opacity="0.85" />
    <rect x="47" y="54" width="24" height="16" rx="3" fill="#120d08" stroke="#C9975B" strokeWidth="1.2" />
    <text x="59" y="65" textAnchor="middle" fill="#C9975B" fontSize="8.5" fontWeight="900">
      K♠K♣
    </text>
  </svg>
);

const PokerLegendsBanner: React.FC<{ isEmerald?: boolean }> = ({ isEmerald }) => {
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
    <section
      className={`relative max-w-6xl w-full mx-auto mb-4 rounded-2xl px-5 py-3.5 shadow-2xl overflow-hidden shrink-0 border ${
        isEmerald
          ? 'bg-[#092419]/90 border-[#d4af37]/35'
          : 'bg-[#1a140f]/85 border-[#C9975B]/25'
      }`}
    >
      <div className="flex items-center justify-between gap-4">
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

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
          {legends.map((legend) => (
            <div
              key={legend.name}
              className={`flex items-center gap-3 p-2.5 rounded-xl border shadow-md ${
                isEmerald
                  ? 'bg-[#061811]/90 border-[#d4af37]/25'
                  : 'bg-[#110c08]/90 border-[#C9975B]/20'
              }`}
            >
              <div className="w-14 h-14 rounded-lg overflow-hidden border border-[#C9975B]/45 shrink-0 shadow-inner">
                {legend.imgSrc ? (
                  <img src={legend.imgSrc} alt={legend.name} className="w-full h-full object-cover" />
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

  const initialParams = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const m = params.get('month');
    const s = params.get('style') as TvStyleKey | null;
    return {
      month: m && /^\d{4}-\d{2}$/.test(m) ? m : getCurrentMonthStr(),
      style: s && s in TV_THEMES ? s : ('gold' as TvStyleKey),
    };
  }, []);

  const [selectedMonth, setSelectedMonth] = useState(initialParams.month);
  const [styleKey, setStyleKey] = useState<TvStyleKey>(initialParams.style);
  const [nowClock, setNowClock] = useState(() => new Date());
  const [lastSyncedAt, setLastSyncedAt] = useState(() => new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const theme = TV_THEMES[styleKey];

  const handleStyleChange = (nextStyle: TvStyleKey) => {
    setStyleKey(nextStyle);
    const url = new URL(window.location.href);
    url.searchParams.set('style', nextStyle);
    window.history.replaceState({}, '', url.toString());
  };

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
  const top3 = monthRankings.slice(0, 3);

  return (
    <div
      className={`relative h-[100dvh] ${theme.rootBg} flex flex-col px-6 py-4 lg:px-12 lg:py-6 overflow-hidden select-none transition-colors duration-500`}
    >
      {/* Ambient Spotlight */}
      <div className="pointer-events-none absolute inset-0" style={{ background: theme.spotlight }} />

      {/* Subtle Suit Watermarks */}
      {styleKey !== 'cinema' && (
        <>
          <div className="pointer-events-none absolute -left-8 bottom-8 text-[220px] leading-none text-white/[0.03] font-serif">
            ♠
          </div>
          <div className="pointer-events-none absolute -right-8 top-28 text-[220px] leading-none text-red-500/[0.03] font-serif">
            ♥
          </div>
        </>
      )}

      {/* 1. Championship Header */}
      <header
        className={`relative z-10 max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 pb-4 mb-4 border-b ${theme.headerBorder} shrink-0`}
      >
        <div className="flex items-center gap-5">
          <div
            className={`relative w-16 h-16 rounded-2xl border flex items-center justify-center shadow-lg ${theme.accentSoftBg}`}
          >
            <Trophy className={`w-9 h-9 ${theme.accentText}`} />
            <span
              className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full animate-ping opacity-75"
              style={{ backgroundColor: theme.accentHex }}
            />
            <span
              className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full"
              style={{ backgroundColor: theme.accentHex }}
            />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className={`text-sm lg:text-base font-extrabold tracking-[0.2em] uppercase ${theme.accentText}`}>
                U茄德扑酒馆 · TEXAS HOLD&apos;EM CHAMPIONSHIP
              </span>
              <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-bold ${theme.accentSoftBg}`}>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                {storageMode === 'd1' ? '云端实时同步 · 30s 自动刷新' : '本地演示模式'}
              </span>
            </div>
            <h1 className="text-3xl lg:text-5xl font-black tracking-tight mt-1 text-white">
              {formatMonthTitle(selectedMonth)} 德州扑克积分荣誉榜
            </h1>
          </div>
        </div>

        {/* Right: Style Switcher (for previewing variants), Clock, Month Picker & Refresh */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="text-right pr-3 border-r border-white/15">
            <div className="text-3xl lg:text-5xl font-mono font-black tracking-wider text-white tabular-nums leading-none">
              {clockStr}
            </div>
            <div className="text-xs lg:text-sm text-white/60 mt-1 font-mono tabular-nums">
              {dateStr} · 同步 {syncStr}
            </div>
          </div>

          {/* Style Variant Switcher */}
          <div className={`inline-flex items-center gap-1 p-1 rounded-xl border ${theme.cardBg} ${theme.cardBorder}`}>
            <Palette className={`w-4 h-4 ml-1.5 mr-0.5 ${theme.accentText}`} />
            {(Object.keys(TV_THEMES) as TvStyleKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleStyleChange(key)}
                title={TV_THEMES[key].desc}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  styleKey === key
                    ? 'text-black shadow-sm'
                    : 'text-white/70 hover:text-white hover:bg-white/10'
                }`}
                style={styleKey === key ? { backgroundColor: theme.accentHex } : undefined}
              >
                {TV_THEMES[key].label}
              </button>
            ))}
          </div>

          <label className={`inline-flex items-center gap-2 border rounded-xl px-3 py-2 text-sm font-semibold ${theme.cardBg} ${theme.cardBorder}`}>
            <Calendar className={`w-4 h-4 ${theme.accentText}`} />
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent text-white focus:outline-none cursor-pointer"
            />
          </label>

          <button
            type="button"
            onClick={handleManualRefresh}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-black font-extrabold text-sm shadow-lg transition-all active:scale-95 cursor-pointer"
            style={{ backgroundColor: theme.accentHex }}
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>刷新</span>
          </button>
        </div>
      </header>

      {/* 2A. Chinese Poker Legends Banner (for 'gold' & 'emerald') */}
      {theme.showLegends && <PokerLegendsBanner isEmerald={theme.isEmeraldFelt} />}

      {/* 2B. Top 3 Podium Cards (for 'arena'热血赛事版) */}
      {theme.showTop3Podium && top3.length > 0 && (
        <section className="relative z-10 max-w-6xl w-full mx-auto grid grid-cols-3 gap-4 mb-4 shrink-0">
          {top3.map((p, idx) => {
            const medalColors = [
              'from-amber-400/25 via-red-500/10 to-transparent border-amber-400/60',
              'from-slate-300/20 via-slate-500/5 to-transparent border-slate-300/45',
              'from-orange-500/20 via-amber-800/10 to-transparent border-orange-400/45',
            ];
            const labels = ['CHAMPION · 榜首', 'RUNNER-UP · 亚军', '3RD PLACE · 季军'];
            return (
              <div
                key={p.id}
                className={`rounded-2xl bg-gradient-to-br ${medalColors[idx]} border p-4 flex items-center justify-between shadow-xl`}
              >
                <div className="min-w-0">
                  <span className="text-[11px] font-black tracking-widest uppercase text-amber-300/90">
                    {labels[idx]}
                  </span>
                  <div className="text-2xl lg:text-3xl font-black text-white truncate mt-1">
                    {p.playerName}
                  </div>
                  <div className="text-xs text-white/65 mt-1">{p.gamesPlayed} 场参赛</div>
                </div>
                <div className="text-right pl-3">
                  <div className="text-3xl lg:text-4xl font-black text-amber-400 tabular-nums">
                    {p.points.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-white/60">积分</div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* 3. Live Stats Summary Bar */}
      <section className="relative z-10 max-w-6xl w-full mx-auto grid grid-cols-3 gap-4 mb-4 shrink-0">
        <div className={`flex items-center justify-between px-5 py-3 rounded-xl border shadow-lg ${theme.cardBg} ${theme.cardBorder}`}>
          <div>
            <p className="text-xs lg:text-sm font-semibold text-white/60">本月上榜玩家</p>
            <p className="text-2xl lg:text-4xl font-black text-white mt-0.5 tabular-nums">
              {monthRankings.length} <span className="text-base lg:text-xl font-bold text-white/70">位</span>
            </p>
          </div>
          <div className={`w-11 h-11 rounded-xl border flex items-center justify-center ${theme.accentSoftBg}`}>
            <Users className={`w-6 h-6 ${theme.accentText}`} />
          </div>
        </div>

        <div className={`flex items-center justify-between px-5 py-3 rounded-xl border shadow-lg ${theme.cardBg} ${theme.cardBorder}`}>
          <div>
            <p className="text-xs lg:text-sm font-semibold text-white/60">累计参赛人次</p>
            <p className="text-2xl lg:text-4xl font-black text-white mt-0.5 tabular-nums">
              {totalGames} <span className="text-base lg:text-xl font-bold text-white/70">人次</span>
            </p>
          </div>
          <div className={`w-11 h-11 rounded-xl border flex items-center justify-center ${theme.accentSoftBg}`}>
            <Flame className={`w-6 h-6 ${theme.accentText}`} />
          </div>
        </div>

        <div className={`flex items-center justify-between px-5 py-3 rounded-xl border shadow-lg ${theme.cardBg} ${theme.cardBorder}`}>
          <div className="min-w-0 pr-2">
            <p className={`text-xs lg:text-sm font-bold ${theme.accentText}`}>当前榜首</p>
            <p className="text-xl lg:text-3xl font-black text-white mt-0.5 truncate tabular-nums">
              {leader ? (
                <>
                  {leader.playerName} · <span className={theme.accentText}>{leader.points.toLocaleString()}</span> 分
                </>
              ) : (
                <span className="text-white/50">虚位以待</span>
              )}
            </p>
          </div>
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center shadow-md shrink-0 text-black"
            style={{ backgroundColor: theme.accentHex }}
          >
            <Crown className="w-6 h-6" />
          </div>
        </div>
      </section>

      {/* 4. One-Player-Per-Row 65-inch TV Leaderboard */}
      <main
        className={`relative z-10 max-w-6xl w-full mx-auto flex-1 min-h-0 flex flex-col rounded-2xl border shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden ${theme.cardBg} ${theme.cardBorder}`}
      >
        <div
          className={`grid grid-cols-12 items-center px-8 lg:px-12 py-3.5 bg-black/40 border-b text-sm lg:text-lg font-extrabold tracking-widest shrink-0 ${theme.headerBorder} ${theme.accentText}`}
        >
          <div className="col-span-2 text-left">名次</div>
          <div className="col-span-6 text-center">玩家姓名</div>
          <div className="col-span-2 text-center">参赛场次</div>
          <div className="col-span-2 text-right">积分</div>
        </div>

        {monthRankings.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
            <Sparkles className={`w-16 h-16 opacity-40 mb-4 ${theme.accentText}`} />
            <p className="text-2xl lg:text-4xl font-black text-white/80">
              {formatMonthTitle(selectedMonth)} 暂无积分记录
            </p>
            <p className="text-base lg:text-xl text-white/50 mt-2">
              请由管理员在后台录入玩家战绩，大屏将自动实时刷新
            </p>
          </div>
        ) : (
          <div
            ref={listContainerRef}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className="flex-1 min-h-0 overflow-y-auto divide-y divide-white/10 scrollbar-none"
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
                      ? theme.rowTop1Bg
                      : isTop2
                      ? theme.rowTop2Bg
                      : isTop3
                      ? theme.rowTop3Bg
                      : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="col-span-2 flex items-center gap-3">
                    {isTop1 ? (
                      <div
                        className="w-12 h-12 lg:w-14 lg:h-14 rounded-xl text-black font-black text-2xl lg:text-3xl flex items-center justify-center shadow-lg"
                        style={{ backgroundColor: theme.accentHex }}
                      >
                        <Crown className="w-7 h-7 lg:w-8 lg:h-8" />
                      </div>
                    ) : isTop2 ? (
                      <div className="w-12 h-12 lg:w-14 lg:h-14 rounded-xl bg-gradient-to-br from-zinc-100 to-zinc-400 text-black font-black text-2xl lg:text-3xl flex items-center justify-center shadow-md">
                        <Medal className="w-7 h-7 lg:w-8 lg:h-8" />
                      </div>
                    ) : isTop3 ? (
                      <div className="w-12 h-12 lg:w-14 lg:h-14 rounded-xl bg-gradient-to-br from-amber-600 to-amber-800 text-white font-black text-2xl lg:text-3xl flex items-center justify-center shadow-md">
                        <Award className="w-7 h-7 lg:w-8 lg:h-8" />
                      </div>
                    ) : (
                      <div
                        className={`w-12 h-12 lg:w-14 lg:h-14 rounded-xl bg-black/40 border font-black text-2xl lg:text-3xl flex items-center justify-center tabular-nums ${theme.cardBorder} ${theme.accentText}`}
                      >
                        {rank}
                      </div>
                    )}
                    <span
                      className={`text-xl lg:text-2xl font-black tabular-nums ${
                        isTop1 ? theme.accentText : isTop2 ? 'text-zinc-200' : isTop3 ? 'text-amber-400' : 'text-white/50'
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
                          ? styleKey === 'cinema'
                            ? 'text-4xl lg:text-6xl font-black text-white'
                            : 'text-3xl lg:text-5xl font-black text-white'
                          : isTop2 || isTop3
                          ? styleKey === 'cinema'
                            ? 'text-3xl lg:text-5xl font-black text-white'
                            : 'text-3xl lg:text-4xl font-black text-white'
                          : styleKey === 'cinema'
                          ? 'text-3xl lg:text-5xl font-bold text-white/90'
                          : 'text-2xl lg:text-4xl font-bold text-white/90'
                      }`}
                    >
                      {player.playerName}
                    </span>
                  </div>

                  <div className="col-span-2 flex justify-center">
                    <span
                      className={`px-4 py-1.5 rounded-full bg-black/40 border text-base lg:text-xl font-bold text-white/85 tabular-nums ${theme.cardBorder}`}
                    >
                      {player.gamesPlayed} 场
                    </span>
                  </div>

                  <div className="col-span-2 flex flex-col items-end">
                    <span
                      className={`font-black tabular-nums leading-none ${
                        isTop1
                          ? styleKey === 'cinema'
                            ? 'text-4xl lg:text-6xl'
                            : 'text-3xl lg:text-5xl'
                          : styleKey === 'cinema'
                          ? 'text-3xl lg:text-5xl'
                          : 'text-2xl lg:text-4xl'
                      } ${theme.accentText}`}
                    >
                      {player.points.toLocaleString()}
                    </span>
                    <div className="w-24 lg:w-32 h-1.5 rounded-full bg-black/50 overflow-hidden mt-2">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          background: `linear-gradient(90deg, ${theme.scoreBarFrom}, ${theme.scoreBarTo})`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {monthRankings.length > 0 && (
          <div
            className={`px-8 py-2 bg-black/50 border-t flex items-center justify-between text-xs lg:text-sm shrink-0 ${theme.headerBorder} ${theme.accentText}`}
          >
            <span>♠ ♥ ♣ ♦ 荣耀积分 · 每 30 秒自动同步最新战绩</span>
            <span>当前风格：{theme.label} · 共 {monthRankings.length} 位上榜玩家</span>
          </div>
        )}
      </main>
    </div>
  );
};
