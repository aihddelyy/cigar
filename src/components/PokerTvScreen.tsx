import React, { useEffect, useMemo, useState } from 'react';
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

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await refreshPokerRankings();
    setLastSyncedAt(new Date());
    setIsRefreshing(false);
  };

  const monthRankings = useMemo(() => {
    return (pokerRankings ?? [])
      .filter((r) => r.month === selectedMonth)
      .sort((a, b) => b.points - a.points || a.updatedAt.localeCompare(b.updatedAt));
  }, [pokerRankings, selectedMonth]);

  const top3 = monthRankings.slice(0, 3);
  const rest = monthRankings.slice(3);

  const clockStr = nowClock.toLocaleTimeString('zh-CN', { hour12: false });
  const syncStr = lastSyncedAt.toLocaleTimeString('zh-CN', { hour12: false });

  return (
    <div className="min-h-[100dvh] bg-[#0B0908] text-ivory flex flex-col justify-between p-6 lg:p-10 select-none">
      {/* Top TV Header */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-brass/25">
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

      {/* Main Leaderboard Content */}
      <main className="flex-1 py-8 space-y-8">
        {monthRankings.length === 0 ? (
          <div className="h-96 rounded-3xl bg-cedar/60 border border-dashed border-brass/25 flex flex-col items-center justify-center text-center p-8">
            <Trophy className="w-16 h-16 text-brass/40 mb-4" />
            <div className="text-2xl font-semibold text-ivory">
              {formatMonthTitle(selectedMonth)} 暂未录入玩家积分
            </div>
            <p className="text-base text-ash mt-2">
              请在收银台或管理后台的「德扑排行」页面录入玩家姓名与积分，大屏将自动刷新展示。
            </p>
          </div>
        ) : (
          <>
            {/* Top 3 Podium Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {top3.map((player, idx) => {
                const rank = idx + 1;
                const styles =
                  rank === 1
                    ? {
                        card: 'bg-gradient-to-br from-[#2B2012] via-[#1B1613] to-[#15110E] border-brass shadow-[0_0_40px_rgba(201,151,91,0.16)]',
                        badge: 'bg-brass text-espresso',
                        label: '冠军 · NO.1',
                        score: 'text-brass',
                      }
                    : rank === 2
                      ? {
                          card: 'bg-gradient-to-br from-[#222428] via-[#1B1613] to-[#15110E] border-[#CBD5E1]/45',
                          badge: 'bg-[#E2E8F0] text-[#0F172A]',
                          label: '亚军 · NO.2',
                          score: 'text-[#E2E8F0]',
                        }
                      : {
                          card: 'bg-gradient-to-br from-[#261B16] via-[#1B1613] to-[#15110E] border-[#D97746]/45',
                          badge: 'bg-[#D97746] text-espresso',
                          label: '季军 · NO.3',
                          score: 'text-[#FDBA74]',
                        };

                return (
                  <div
                    key={player.id}
                    className={`rounded-2xl border-2 p-6 lg:p-7 flex flex-col justify-between gap-4 ${styles.card}`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold tracking-wider ${styles.badge}`}
                      >
                        {styles.label}
                      </span>
                      {rank === 1 ? (
                        <Crown className="w-7 h-7 text-brass" />
                      ) : (
                        <Award className="w-6 h-6 text-ash" />
                      )}
                    </div>

                    <div>
                      <div className="text-2xl lg:text-3xl font-bold text-ivory truncate">
                        {player.playerName}
                      </div>
                      {player.note && (
                        <div className="text-xs text-ash mt-1 truncate">{player.note}</div>
                      )}
                    </div>

                    <div className="pt-4 border-t border-brass/15 flex items-baseline justify-between">
                      <span className="text-xs text-ash font-mono">
                        参赛 {player.gamesPlayed} 场
                      </span>
                      <div className="flex items-baseline gap-1.5">
                        <span
                          className={`text-4xl lg:text-5xl font-extrabold font-mono tabular-nums ${styles.score}`}
                        >
                          {player.points}
                        </span>
                        <span className="text-sm text-ash">分</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Ranks 4+ */}
            {rest.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {rest.map((player, idx) => {
                  const rank = idx + 4;
                  return (
                    <div
                      key={player.id}
                      className="px-5 py-4 rounded-xl bg-cedar border border-brass/20 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span className="w-10 h-10 rounded-lg bg-mahogany border border-brass/20 flex items-center justify-center font-mono text-lg font-bold text-brass shrink-0">
                          {rank}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xl font-semibold text-ivory truncate">
                            {player.playerName}
                          </div>
                          <div className="text-xs text-ash font-mono">
                            参赛 {player.gamesPlayed} 场{player.note ? ` · ${player.note}` : ''}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-baseline gap-1 shrink-0">
                        <span className="text-2xl lg:text-3xl font-bold font-mono tabular-nums text-ivory">
                          {player.points}
                        </span>
                        <span className="text-xs text-ash">分</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="pt-4 border-t border-brass/15 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ash">
        <span>U茄德扑酒馆 · 德州扑克月度积分荣誉榜（共 {monthRankings.length} 位上榜玩家）</span>
        <span className="font-mono">TV DISPLAY MODE · {window.location.origin}/?tv=1</span>
      </footer>
    </div>
  );
};
