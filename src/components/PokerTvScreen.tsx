import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Calendar,
  Crown,
  Flame,
  Maximize2,
  Medal,
  Palette,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useCigarStore } from '../store/CigarStore';

type TvStyleKey = 'gold' | 'arena' | 'emerald' | 'cinema';

interface TvThemeConfig {
  label: string;
  desc: string;
  rootBg: string;
  spotlight: string;
  bgTintClass: string;
  bgImageOpacity: string;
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
}

const YOUTUBE_LIVE_BACKGROUNDS = Array.from(
  { length: 50 },
  (_, idx) => `/poker/live-${String(idx + 1).padStart(2, '0')}.jpg`,
);

const TV_THEMES: Record<TvStyleKey, TvThemeConfig> = {
  gold: {
    label: '黑金奢华',
    desc: '黑金雪茄吧 · 直播现场光影背景',
    rootBg: 'bg-[#120d09] text-[#f8f7f6]',
    spotlight:
      'radial-gradient(ellipse 75% 45% at 50% 0%, rgba(201, 151, 91, 0.20) 0%, rgba(127, 29, 29, 0.08) 48%, transparent 78%)',
    bgTintClass: 'bg-gradient-to-b from-[#120d09]/45 via-[#120d09]/35 to-[#120d09]/65',
    bgImageOpacity: 'opacity-80',
    accentHex: '#C9975B',
    accentText: 'text-[#C9975B]',
    accentSoftBg: 'bg-[#C9975B]/20 border-[#C9975B]/45',
    cardBg: 'bg-[#18120d]/72 backdrop-blur-md',
    cardBorder: 'border-[#C9975B]/35',
    headerBorder: 'border-[#C9975B]/30',
    rowTop1Bg: 'bg-gradient-to-r from-[#C9975B]/28 via-[#C9975B]/12 to-transparent',
    rowTop2Bg: 'bg-[#f8f7f6]/[0.07]',
    rowTop3Bg: 'bg-[#C9975B]/[0.08]',
    scoreBarFrom: '#C9975B',
    scoreBarTo: '#f3d19c',
  },
  arena: {
    label: '热血赛事',
    desc: 'WSOP 霓虹竞技 · 冠亚季军卡座',
    rootBg: 'bg-[#090b14] text-slate-50',
    spotlight:
      'radial-gradient(ellipse 80% 50% at 50% 0%, rgba(239, 68, 68, 0.20) 0%, rgba(245, 158, 11, 0.14) 38%, rgba(15, 23, 42, 0.20) 72%, transparent 90%)',
    bgTintClass: 'bg-gradient-to-b from-[#090b14]/45 via-[#090b14]/32 to-[#090b14]/65',
    bgImageOpacity: 'opacity-85',
    accentHex: '#f59e0b',
    accentText: 'text-amber-400',
    accentSoftBg: 'bg-red-500/20 border-red-500/45',
    cardBg: 'bg-[#101424]/72 backdrop-blur-md',
    cardBorder: 'border-amber-500/35',
    headerBorder: 'border-red-500/35',
    rowTop1Bg: 'bg-gradient-to-r from-amber-500/25 via-red-500/12 to-transparent',
    rowTop2Bg: 'bg-slate-200/[0.07]',
    rowTop3Bg: 'bg-amber-600/[0.09]',
    scoreBarFrom: '#ef4444',
    scoreBarTo: '#fbbf24',
  },
  emerald: {
    label: '翡翠牌桌',
    desc: '经典祖母绿呢绒 · 镶金牌桌',
    rootBg: 'bg-[#071e15] text-[#f4f7f5]',
    spotlight:
      'radial-gradient(ellipse 80% 55% at 50% 35%, rgba(16, 185, 129, 0.20) 0%, rgba(212, 175, 55, 0.10) 45%, transparent 80%)',
    bgTintClass: 'bg-gradient-to-b from-[#071e15]/48 via-[#071e15]/36 to-[#071e15]/68',
    bgImageOpacity: 'opacity-78',
    accentHex: '#d4af37',
    accentText: 'text-[#e5c158]',
    accentSoftBg: 'bg-emerald-500/20 border-[#d4af37]/45',
    cardBg: 'bg-[#0a261b]/72 backdrop-blur-md',
    cardBorder: 'border-[#d4af37]/45',
    headerBorder: 'border-[#d4af37]/35',
    rowTop1Bg: 'bg-gradient-to-r from-[#d4af37]/28 via-emerald-500/12 to-transparent',
    rowTop2Bg: 'bg-white/[0.07]',
    rowTop3Bg: 'bg-[#d4af37]/[0.09]',
    scoreBarFrom: '#10b981',
    scoreBarTo: '#e5c158',
  },
  cinema: {
    label: '极简巨幕',
    desc: '纯黑 OLED · 超大号远距字体',
    rootBg: 'bg-black text-white',
    spotlight:
      'radial-gradient(ellipse 70% 35% at 50% 0%, rgba(255, 255, 255, 0.08) 0%, transparent 70%)',
    bgTintClass: 'bg-gradient-to-b from-black/55 via-black/45 to-black/72',
    bgImageOpacity: 'opacity-65',
    accentHex: '#f5c469',
    accentText: 'text-[#f5c469]',
    accentSoftBg: 'bg-white/12 border-white/25',
    cardBg: 'bg-zinc-950/72 backdrop-blur-md',
    cardBorder: 'border-zinc-700/80',
    headerBorder: 'border-zinc-800',
    rowTop1Bg: 'bg-gradient-to-r from-[#f5c469]/22 via-white/[0.05] to-transparent',
    rowTop2Bg: 'bg-white/[0.05]',
    rowTop3Bg: 'bg-white/[0.03]',
    scoreBarFrom: '#f5c469',
    scoreBarTo: '#ffffff',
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

export const PokerTvScreen: React.FC = () => {
  const { pokerRankings, pokerEntries, pokerSettings, refreshPokerRankings, storageMode } = useCigarStore();

  const initialParams = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const m = params.get('month');
    const s = params.get('style') as TvStyleKey | null;
    return {
      month: m && /^\d{4}-\d{2}$/.test(m) ? m : getCurrentMonthStr(),
      style: s && s in TV_THEMES ? s : ('emerald' as TvStyleKey),
    };
  }, []);

  const [selectedMonth, setSelectedMonth] = useState(initialParams.month);
  const [styleKey, setStyleKey] = useState<TvStyleKey>(initialParams.style);
  const [bgIndex, setBgIndex] = useState(0);
  const [nowClock, setNowClock] = useState(() => new Date());
  const [lastSyncedAt, setLastSyncedAt] = useState(() => new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const theme = TV_THEMES[styleKey];

  const scheduleAutoHideControls = () => {
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      setControlsOpen(false);
    }, 6000);
  };

  const openControls = () => {
    setControlsOpen(true);
    scheduleAutoHideControls();
  };

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
    scheduleAutoHideControls();
  };

  const handleStyleChange = (nextStyle: TvStyleKey) => {
    setStyleKey(nextStyle);
    const url = new URL(window.location.href);
    url.searchParams.set('style', nextStyle);
    window.history.replaceState({}, '', url.toString());
  };

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'U茄德扑酒馆积分荣誉榜';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNowClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Rotate 50 HD YouTube poker live stream background photos every 8 seconds ONLY on desktop/TV
  useEffect(() => {
    if (!isDesktop) return;
    const bgTimer = setInterval(() => {
      setBgIndex((prev) => (prev + 1) % YOUTUBE_LIVE_BACKGROUNDS.length);
    }, 8000);
    return () => clearInterval(bgTimer);
  }, [isDesktop]);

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
  const totalEvents = useMemo(() => {
    const entriesForMonth = (pokerEntries ?? []).filter((e) => e.month === selectedMonth);
    if (entriesForMonth.length > 0) {
      return new Set(entriesForMonth.map((e) => e.sessionCode)).size;
    }
    return Math.floor(totalGames / 3);
  }, [pokerEntries, selectedMonth, totalGames]);

  const restRankings = useMemo(() => monthRankings.slice(3), [monthRankings]);

  const matchedPlayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return monthRankings
      .map((player, idx) => ({ player, rank: idx + 1 }))
      .filter(({ player }) => player.playerName.toLowerCase().includes(q));
  }, [monthRankings, searchQuery]);

  const scrollToPlayerRow = (playerId: string) => {
    const target = document.getElementById(`player-row-${playerId}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const rewardSetting = useMemo(
    () => (pokerSettings ?? []).find((s) => s.month === selectedMonth),
    [pokerSettings, selectedMonth],
  );
  const tickerEnabled = rewardSetting ? rewardSetting.tickerEnabled : true;
  const tickerDirection = rewardSetting?.tickerDirection === 'right' ? 'right' : 'left';
  const rewardItems = useMemo(() => {
    const items: { badge: string; text: string; tone: string }[] = [];
    if (rewardSetting?.reward1?.trim()) {
      items.push({ badge: '🥇 月榜第一名', text: rewardSetting.reward1.trim(), tone: 'text-[#fde047]' });
    }
    if (rewardSetting?.reward2?.trim()) {
      items.push({ badge: '🥈 月榜第二名', text: rewardSetting.reward2.trim(), tone: 'text-slate-200' });
    }
    if (rewardSetting?.reward3?.trim()) {
      items.push({ badge: '🥉 月榜第三名', text: rewardSetting.reward3.trim(), tone: 'text-amber-400' });
    }
    return items;
  }, [rewardSetting]);

  const latestMatchReport = useMemo(() => {
    const monthList = (pokerEntries ?? [])
      .filter((e) => e.month === selectedMonth)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (monthList.length === 0) return null;

    const latestCode = monthList[0].sessionCode;
    const rankOrder = (label?: string) => {
      if (!label) return 99;
      if (label.includes('一') || label.includes('1')) return 1;
      if (label.includes('二') || label.includes('2')) return 2;
      if (label.includes('三') || label.includes('3')) return 3;
      return 50;
    };

    const sessionEntries = monthList
      .filter((e) => e.sessionCode === latestCode)
      .sort((a, b) => rankOrder(a.rankLabel) - rankOrder(b.rankLabel) || b.points - a.points)
      .slice(0, 3);

    return {
      sessionCode: latestCode,
      winners: sessionEntries,
    };
  }, [pokerEntries, selectedMonth]);

  useEffect(() => {
    const el = listContainerRef.current;
    if (!el || restRankings.length === 0) return;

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
  }, [restRankings, isPaused]);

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
  const top3 = monthRankings.slice(0, 3);

  return (
    <div
      className={`relative min-h-[100dvh] lg:h-[100dvh] ${theme.rootBg} flex flex-col px-3 py-3 sm:px-6 lg:px-10 lg:py-3 overflow-y-auto lg:overflow-hidden select-none transition-colors duration-500`}
    >
      {/* Background Layer: Desktop/TV rotates 50 HD live photos; Mobile uses crisp zero-download SVG poker pattern */}
      {isDesktop ? (
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          {[bgIndex, (bgIndex + 1) % YOUTUBE_LIVE_BACKGROUNDS.length].map((idx) => (
            <img
              key={YOUTUBE_LIVE_BACKGROUNDS[idx]}
              src={YOUTUBE_LIVE_BACKGROUNDS[idx]}
              alt="Poker Live Stream Atmosphere"
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
                idx === bgIndex ? theme.bgImageOpacity : 'opacity-0'
              }`}
            />
          ))}
          {/* Subtle Vignette Overlay for High TV Readability */}
          <div className={`absolute inset-0 ${theme.bgTintClass}`} />
        </div>
      ) : (
        <div className="pointer-events-none fixed inset-0 overflow-hidden opacity-[0.09]">
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern
                id="mobile-poker-pattern"
                width="72"
                height="72"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M36 0 L72 36 L36 72 L0 36 Z"
                  fill="none"
                  stroke={theme.accentHex}
                  strokeWidth="0.6"
                  strokeOpacity="0.45"
                />
                <text x="18" y="23" textAnchor="middle" fill={theme.accentHex} fontSize="13">
                  ♠
                </text>
                <text x="54" y="23" textAnchor="middle" fill="#ef4444" fontSize="13">
                  ♥
                </text>
                <text x="18" y="59" textAnchor="middle" fill="#ef4444" fontSize="13">
                  ♦
                </text>
                <text x="54" y="59" textAnchor="middle" fill={theme.accentHex} fontSize="13">
                  ♣
                </text>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#mobile-poker-pattern)" />
          </svg>
        </div>
      )}

      {/* Ambient Spotlight */}
      <div className="pointer-events-none fixed inset-0" style={{ background: theme.spotlight }} />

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

      {/* Top-Left Prominent Live Digital Clock (Desktop / TV) */}
      <div
        className={`hidden sm:flex flex-col items-start fixed top-3 left-3 sm:top-4 sm:left-5 z-20 px-3.5 py-2 rounded-xl border shadow-lg ${theme.cardBg} ${theme.cardBorder}`}
      >
        <div className="text-2xl lg:text-3xl font-mono font-black tracking-wider text-white tabular-nums leading-none">
          {clockStr}
        </div>
        <div className="text-[11px] lg:text-xs text-white/65 font-mono tabular-nums mt-1">
          {dateStr} · 同步 {syncStr}
        </div>
      </div>

      {/* Auto-Hiding Floating Control Bar (Top-Right Trigger + Slide-Down Drawer) */}
      <div
        className="fixed top-3 right-3 sm:top-4 sm:right-5 z-30 flex flex-col items-end gap-2"
        onMouseEnter={openControls}
        onMouseLeave={scheduleAutoHideControls}
      >
        {!controlsOpen ? (
          <button
            type="button"
            onClick={openControls}
            title="展开控制栏（切换主题 / 月份 / 刷新 / 全屏）"
            className={`p-2 rounded-xl border opacity-45 hover:opacity-100 transition-opacity shadow-lg cursor-pointer ${theme.cardBg} ${theme.cardBorder}`}
          >
            <SlidersHorizontal className={`w-4 h-4 ${theme.accentText}`} />
          </button>
        ) : (
          <div
            className={`flex flex-wrap items-center justify-end gap-2 p-2 rounded-2xl border shadow-2xl max-w-[92vw] ${theme.cardBg} ${theme.cardBorder}`}
          >
            <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-black/30">
              <Palette className={`w-3.5 h-3.5 ml-1.5 mr-0.5 ${theme.accentText}`} />
              {(Object.keys(TV_THEMES) as TvStyleKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    handleStyleChange(key);
                    scheduleAutoHideControls();
                  }}
                  title={TV_THEMES[key].desc}
                  className={`px-2 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    styleKey === key
                      ? 'text-black shadow-sm'
                      : 'text-white/75 hover:text-white hover:bg-white/10'
                  }`}
                  style={styleKey === key ? { backgroundColor: theme.accentHex } : undefined}
                >
                  {TV_THEMES[key].label}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-1.5 rounded-xl bg-black/35 px-2.5 py-1.5 text-xs font-semibold border border-white/10">
              <Calendar className={`w-3.5 h-3.5 ${theme.accentText}`} />
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => {
                  setSelectedMonth(e.target.value);
                  scheduleAutoHideControls();
                }}
                className="bg-transparent text-white focus:outline-none cursor-pointer"
              />
            </label>

            <button
              type="button"
              onClick={() => {
                void handleManualRefresh();
                scheduleAutoHideControls();
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-black font-extrabold text-xs shadow-md transition-all active:scale-95 cursor-pointer"
              style={{ backgroundColor: theme.accentHex }}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>刷新</span>
            </button>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              title="切换全屏"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>全屏</span>
            </button>

            <button
              type="button"
              onClick={() => setControlsOpen(false)}
              title="收起控制栏"
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* 1. Centered Championship Header */}
      <header
        className={`relative z-10 max-w-6xl w-full mx-auto flex flex-col items-center text-center gap-1.5 pb-2.5 mb-2.5 border-b ${theme.headerBorder} shrink-0`}
      >
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <div
            className={`relative w-8 h-8 rounded-lg border flex items-center justify-center shadow-lg ${theme.accentSoftBg}`}
          >
            <Trophy className={`w-4 h-4 ${theme.accentText}`} />
            <span
              className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full animate-ping opacity-75"
              style={{ backgroundColor: theme.accentHex }}
            />
            <span
              className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: theme.accentHex }}
            />
          </div>
          <span className={`text-sm lg:text-base font-extrabold tracking-[0.2em] uppercase ${theme.accentText}`}>
            {formatMonthTitle(selectedMonth)} · TEXAS HOLD&apos;EM CHAMPIONSHIP
          </span>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-bold ${theme.accentSoftBg}`}>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            {storageMode === 'd1' ? '实时同步' : '本地模式'} · {dateStr} {clockStr}
          </span>
          <span className="hidden sm:inline text-xs text-white/50 font-mono tabular-nums">
            同步 {syncStr}
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl lg:text-5xl font-black tracking-wide text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] leading-tight">
          U茄德扑酒馆积分荣誉榜
        </h1>
      </header>

      {/* Top 3 Podium Cards (Gold / Silver / Bronze across all themes) */}
      {top3.length > 0 && (
        <section className="relative z-10 max-w-6xl w-full mx-auto grid grid-cols-1 sm:grid-cols-3 gap-2.5 lg:gap-3 mb-2.5 shrink-0">
          {top3.map((p, idx) => {
            const podiumStyles = [
              {
                card: 'from-[#facc15]/32 via-[#eab308]/16 to-[#422006]/75 border-[#facc15]/80 shadow-[0_0_24px_rgba(250,204,21,0.22)]',
                labelColor: 'text-[#fde047]',
                scoreColor: 'text-[#fde047]',
                label: '🥇 CHAMPION · 榜首',
              },
              {
                card: 'from-[#e2e8f0]/30 via-[#94a3b8]/16 to-[#1e293b]/80 border-[#e2e8f0]/75 shadow-[0_0_20px_rgba(226,232,240,0.16)]',
                labelColor: 'text-[#f1f5f9]',
                scoreColor: 'text-[#e2e8f0]',
                label: '🥈 RUNNER-UP · 亚军',
              },
              {
                card: 'from-[#d97706]/32 via-[#b45309]/18 to-[#451a03]/80 border-[#ea580c]/75 shadow-[0_0_20px_rgba(217,119,6,0.18)]',
                labelColor: 'text-[#fdba74]',
                scoreColor: 'text-[#fb923c]',
                label: '🥉 3RD PLACE · 季军',
              },
            ];
            const st = podiumStyles[idx];
            return (
              <div
                key={p.id}
                className={`rounded-xl bg-gradient-to-br ${st.card} border backdrop-blur-md px-3.5 py-2.5 flex flex-col justify-between`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className={`text-[11px] font-black tracking-widest uppercase ${st.labelColor}`}>
                      {st.label}
                    </span>
                    <div className="text-xl lg:text-2xl font-black text-white truncate mt-0.5">
                      {p.playerName}
                    </div>
                  </div>
                  <div className="text-right pl-2 shrink-0">
                    <div className={`text-2xl lg:text-3xl font-black tabular-nums leading-none ${st.scoreColor}`}>
                      {p.points.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-white/70 mt-0.5">积分</div>
                  </div>
                </div>
                <div className="mt-2 pt-1.5 border-t border-white/15 flex items-center justify-between text-xs lg:text-sm">
                  <span className="text-white/75 font-semibold">场次数量</span>
                  <span className="font-black text-white tabular-nums">{p.gamesPlayed} 场</span>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Live Stats Summary Bar */}
      <section className="relative z-10 max-w-6xl w-full mx-auto grid grid-cols-3 gap-2 lg:gap-3 mb-2.5 shrink-0">
        <div className={`flex items-center justify-between px-2.5 sm:px-4 py-2 rounded-xl border shadow-lg ${theme.cardBg} ${theme.cardBorder}`}>
          <div>
            <p className="text-[11px] sm:text-xs font-semibold text-white/60">本月上榜玩家</p>
            <p className="text-lg sm:text-xl lg:text-2xl font-black text-white mt-0.5 tabular-nums">
              {monthRankings.length} <span className="text-xs sm:text-sm lg:text-base font-bold text-white/70">位</span>
            </p>
          </div>
          <div className={`hidden sm:flex w-9 h-9 rounded-lg border items-center justify-center ${theme.accentSoftBg}`}>
            <Users className={`w-5 h-5 ${theme.accentText}`} />
          </div>
        </div>

        <div className={`flex items-center justify-between px-2.5 sm:px-4 py-2 rounded-xl border shadow-lg ${theme.cardBg} ${theme.cardBorder}`}>
          <div>
            <p className="text-[11px] sm:text-xs font-semibold text-white/60">累计入圈人次</p>
            <p className="text-lg sm:text-xl lg:text-2xl font-black text-white mt-0.5 tabular-nums">
              {totalGames} <span className="text-xs sm:text-sm lg:text-base font-bold text-white/70">人次</span>
            </p>
          </div>
          <div className={`hidden sm:flex w-9 h-9 rounded-lg border items-center justify-center ${theme.accentSoftBg}`}>
            <Flame className={`w-5 h-5 ${theme.accentText}`} />
          </div>
        </div>

        <div className={`flex items-center justify-between px-2.5 sm:px-4 py-2 rounded-xl border shadow-lg ${theme.cardBg} ${theme.cardBorder}`}>
          <div>
            <p className="text-[11px] sm:text-xs font-semibold text-white/60">累计场次数量</p>
            <p className="text-lg sm:text-xl lg:text-2xl font-black text-white mt-0.5 tabular-nums">
              {totalEvents} <span className="text-xs sm:text-sm lg:text-base font-bold text-white/70">场</span>
            </p>
          </div>
          <div className={`hidden sm:flex w-9 h-9 rounded-lg border items-center justify-center ${theme.accentSoftBg}`}>
            <Trophy className={`w-5 h-5 ${theme.accentText}`} />
          </div>
        </div>
      </section>

      {/* Mobile Quick Search: Find My Rank (Hidden on Desktop/TV) */}
      {monthRankings.length > 0 && (
        <section className="lg:hidden relative z-10 max-w-6xl w-full mx-auto mb-2.5 shrink-0">
          <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border shadow-lg ${theme.cardBg} ${theme.cardBorder}`}>
            <Search className={`w-4 h-4 shrink-0 ${theme.accentText}`} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="输入花名快速查我的排名..."
              className="flex-1 bg-transparent text-sm text-white placeholder:text-white/50 focus:outline-none select-text"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="p-1 rounded-lg bg-white/10 text-white/80 cursor-pointer"
                aria-label="清空搜索"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {searchQuery.trim() !== '' && (
            <div className={`mt-2 rounded-xl border p-2.5 space-y-2 shadow-xl ${theme.cardBg} ${theme.cardBorder}`}>
              {matchedPlayers.length === 0 ? (
                <p className="text-xs text-white/65 text-center py-1">
                  本月榜单暂未找到「{searchQuery.trim()}」
                </p>
              ) : (
                matchedPlayers.slice(0, 5).map(({ player, rank }) => {
                  const prevPlayer = rank > 1 ? monthRankings[rank - 2] : null;
                  const diffPrev = prevPlayer ? Number((prevPlayer.points - player.points).toFixed(2)) : 0;
                  return (
                    <button
                      key={player.id}
                      type="button"
                      onClick={() => scrollToPlayerRow(player.id)}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`font-mono text-sm font-black ${theme.accentText}`}>
                            第 {rank} 名
                          </span>
                          <span className="text-sm font-black text-white truncate">
                            {player.playerName}
                          </span>
                        </div>
                        <div className="text-[11px] text-white/70 mt-0.5">
                          参赛 {player.gamesPlayed} 场
                          {prevPlayer ? ` · 距第 ${rank - 1} 名差 ${diffPrev} 分` : ' · 当前榜首领跑'}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className={`text-base font-black tabular-nums ${theme.accentText}`}>
                          {player.points.toLocaleString()} 分
                        </div>
                        <div className="text-[10px] text-white/60">点击定位</div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </section>
      )}

      {/* One-Player-Per-Row 65-inch TV & Mobile Responsive Leaderboard */}
      <main
        className={`relative z-10 max-w-6xl w-full mx-auto lg:flex-1 lg:min-h-0 flex flex-col rounded-2xl border shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden ${theme.cardBg} ${theme.cardBorder}`}
      >
        <div
          className={`grid grid-cols-12 items-center px-3 sm:px-8 lg:px-12 py-2 bg-black/45 border-b text-[11px] sm:text-xs lg:text-base font-extrabold tracking-widest shrink-0 ${theme.headerBorder} ${theme.accentText}`}
        >
          <div className="col-span-2 text-left">名次</div>
          <div className="col-span-5 sm:col-span-6 text-center">玩家姓名</div>
          <div className="col-span-2 text-center">场次</div>
          <div className="col-span-3 sm:col-span-2 text-right">积分</div>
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
          (() => {
            const renderPlayerRow = (player: (typeof monthRankings)[number], rank: number) => {
              const isTop1 = rank === 1;
              const isTop2 = rank === 2;
              const isTop3 = rank === 3;
              const isMatched =
                searchQuery.trim() !== '' &&
                player.playerName.toLowerCase().includes(searchQuery.trim().toLowerCase());
              const pct = Math.max(8, Math.round((player.points / maxPoints) * 100));

              return (
                <div
                  key={player.id}
                  id={`player-row-${player.id}`}
                  className={`grid grid-cols-12 items-center px-3 sm:px-8 lg:px-12 py-2.5 lg:py-2.5 transition-colors ${
                    isMatched
                      ? 'bg-amber-400/25 ring-2 ring-inset ring-amber-400/90'
                      : isTop1
                      ? theme.rowTop1Bg
                      : isTop2
                      ? theme.rowTop2Bg
                      : isTop3
                      ? theme.rowTop3Bg
                      : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="col-span-2 flex items-center">
                    {isTop1 ? (
                      <div
                        className="w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10 rounded-xl text-black font-black text-base sm:text-lg lg:text-xl flex items-center justify-center shadow-lg"
                        style={{ backgroundColor: theme.accentHex }}
                      >
                        <Crown className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
                      </div>
                    ) : isTop2 ? (
                      <div className="w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10 rounded-xl bg-gradient-to-br from-zinc-100 to-zinc-400 text-black font-black text-base sm:text-lg lg:text-xl flex items-center justify-center shadow-md">
                        <Medal className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
                      </div>
                    ) : isTop3 ? (
                      <div className="w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10 rounded-xl bg-gradient-to-br from-amber-600 to-amber-800 text-white font-black text-base sm:text-lg lg:text-xl flex items-center justify-center shadow-md">
                        <Award className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
                      </div>
                    ) : (
                      <div
                        className={`w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10 rounded-xl bg-black/40 border font-black text-sm sm:text-lg lg:text-xl flex items-center justify-center tabular-nums ${theme.cardBorder} ${theme.accentText}`}
                      >
                        {rank}
                      </div>
                    )}
                  </div>

                  {/* Centered Player Name (No TOP 1 badge, aligned across all rows) */}
                  <div className="col-span-5 sm:col-span-6 text-center px-1.5 sm:px-4">
                    <span
                      className={`block truncate tracking-wide ${
                        isTop1
                          ? styleKey === 'cinema'
                            ? 'text-lg sm:text-2xl lg:text-4xl font-black text-white'
                            : 'text-lg sm:text-2xl lg:text-3xl font-black text-white'
                          : isTop2 || isTop3
                          ? styleKey === 'cinema'
                            ? 'text-base sm:text-2xl lg:text-3xl font-black text-white'
                            : 'text-base sm:text-xl lg:text-3xl font-black text-white'
                          : styleKey === 'cinema'
                          ? 'text-base sm:text-2xl lg:text-3xl font-bold text-white/90'
                          : 'text-base sm:text-xl lg:text-2xl font-bold text-white/90'
                      }`}
                    >
                      {player.playerName}
                    </span>
                  </div>

                  <div className="col-span-2 flex justify-center">
                    <span
                      className={`px-2 sm:px-3.5 py-0.5 sm:py-1 rounded-full bg-black/40 border text-xs sm:text-sm lg:text-base font-bold text-white/85 tabular-nums ${theme.cardBorder}`}
                    >
                      {player.gamesPlayed} 场
                    </span>
                  </div>

                  <div className="col-span-3 sm:col-span-2 flex flex-col items-end">
                    <span
                      className={`font-black tabular-nums leading-none ${
                        isTop1
                          ? styleKey === 'cinema'
                            ? 'text-lg sm:text-2xl lg:text-4xl'
                            : 'text-lg sm:text-2xl lg:text-3xl'
                          : styleKey === 'cinema'
                          ? 'text-base sm:text-2xl lg:text-3xl'
                          : 'text-base sm:text-xl lg:text-2xl'
                      } ${theme.accentText}`}
                    >
                      {player.points.toLocaleString()}
                    </span>
                    <div className="w-16 sm:w-24 lg:w-28 h-1 rounded-full bg-black/50 overflow-hidden mt-1 sm:mt-1.5">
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
            };

            return (
              <>
                {/* Fixed Top 3 Ranks (Do Not Scroll) */}
                <div className="shrink-0 divide-y divide-white/10 border-b border-white/20">
                  {top3.map((player, idx) => renderPlayerRow(player, idx + 1))}
                </div>

                {/* Auto-Scrolling Remaining Players (Rank 4+ on TV, natural scroll on Mobile) */}
                {restRankings.length > 0 && (
                  <div
                    ref={listContainerRef}
                    onMouseEnter={() => setIsPaused(true)}
                    onMouseLeave={() => setIsPaused(false)}
                    className="lg:flex-1 lg:min-h-0 lg:overflow-y-auto divide-y divide-white/10 scrollbar-none"
                  >
                    {restRankings.map((player, idx) => renderPlayerRow(player, idx + 4))}
                  </div>
                )}
              </>
            );
          })()
        )}

        {monthRankings.length > 0 && (
          <div
            className={`px-8 py-1.5 bg-black/55 border-t flex items-center justify-between text-xs shrink-0 ${theme.headerBorder} ${theme.accentText}`}
          >
            <span>♠ ♥ ♣ ♦ 荣耀积分 · 每 30 秒自动同步最新战绩</span>
            <span>当前风格：{theme.label} · 共 {monthRankings.length} 位上榜玩家</span>
          </div>
        )}
      </main>

      {/* Bottom Reward & Latest Match Marquee Ticker */}
      {tickerEnabled && (
        <footer
          className={`relative z-10 max-w-6xl w-full mx-auto mt-2.5 rounded-xl border overflow-hidden flex items-center shrink-0 shadow-lg ${theme.cardBg} ${theme.cardBorder}`}
        >
          <div
            className="px-3.5 sm:px-4 py-2 text-xs lg:text-sm font-black text-black flex items-center gap-1.5 shrink-0 z-10"
            style={{ backgroundColor: theme.accentHex }}
          >
            <Trophy className="w-4 h-4" />
            <span>{latestMatchReport ? '战报 · 奖励' : '本月奖励'}</span>
          </div>
          <div className="flex-1 overflow-hidden py-2">
            <div
              className={
                tickerDirection === 'right'
                  ? 'animate-poker-marquee-right'
                  : 'animate-poker-marquee-left'
              }
            >
              {[0, 1].map((dupIdx) => (
                <div key={dupIdx} className="flex items-center gap-10 pr-10 whitespace-nowrap text-xs sm:text-sm lg:text-base font-bold">
                  {latestMatchReport && (
                    <span className="inline-flex items-center gap-2.5">
                      <span className="text-amber-300">
                        🔥 单场最新战报（{latestMatchReport.sessionCode}场）：
                      </span>
                      {latestMatchReport.winners.map((w, wIdx) => {
                        const medal = wIdx === 0 ? '🥇' : wIdx === 1 ? '🥈' : '🥉';
                        const label = w.rankLabel || (wIdx === 0 ? '第一名' : wIdx === 1 ? '第二名' : '第三名');
                        return (
                          <span key={`${dupIdx}-${w.id}`} className="inline-flex items-center gap-1 text-white">
                            <span>{medal}</span>
                            <span className="text-white/75">本场{label}</span>
                            <span className="text-[#fde047] font-black">{w.playerName}</span>
                            <span className="text-emerald-300 font-mono">
                              ({w.points >= 0 ? `+${w.points}` : w.points}分)
                            </span>
                          </span>
                        );
                      })}
                    </span>
                  )}
                  {latestMatchReport && rewardItems.length > 0 && (
                    <span className="text-white/35">✦</span>
                  )}
                  {rewardItems.length > 0 ? (
                    <span className="inline-flex items-center gap-6">
                      <span className={theme.accentText}>
                        🏆 {formatMonthTitle(selectedMonth)}累计积分榜奖励：
                      </span>
                      {rewardItems.map((item) => (
                        <span key={`${dupIdx}-${item.badge}`} className="inline-flex items-center gap-1.5">
                          <span className={item.tone}>{item.badge}：</span>
                          <span className="text-white">{item.text}</span>
                        </span>
                      ))}
                    </span>
                  ) : !latestMatchReport ? (
                    <span className="text-white/85">
                      🏆 {formatMonthTitle(selectedMonth)} 累计积分榜冠亚季军专属奖励火热争夺中，敬请在后台「月度奖励与飞播条」设置具体奖品 · ♠ ♥ ♣ ♦ 祝各位牌手好运连连！
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};
