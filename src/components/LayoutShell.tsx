import React from 'react';
import {
  ArchiveRestore,
  BarChart3,
  Boxes,
  Crown,
  Flame,
  LogOut,
  Receipt,
  Thermometer,
  Trophy,
  UserCog,
} from 'lucide-react';
import { NavTab } from '../types';
import { useCigarStore } from '../store/CigarStore';

interface LayoutShellProps {
  activeTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
  children: React.ReactNode;
}

const DESKTOP_NAV: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'pos', label: 'POS 销售收银', icon: Receipt },
  { id: 'stockin', label: '入库登记', icon: ArchiveRestore },
  { id: 'inventory', label: '库存台账', icon: Boxes },
  { id: 'members', label: '会员与挂账', icon: Crown },
  { id: 'overview', label: '经营概览', icon: BarChart3 },
  { id: 'poker', label: '德扑排行', icon: Trophy },
  { id: 'staff', label: '员工与权限', icon: UserCog },
];

const MOBILE_NAV: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'pos', label: '收银', icon: Receipt },
  { id: 'stockin', label: '入库', icon: ArchiveRestore },
  { id: 'inventory', label: '库存', icon: Boxes },
  { id: 'members', label: '会员', icon: Crown },
  { id: 'poker', label: '排行', icon: Trophy },
];

export const LayoutShell: React.FC<LayoutShellProps> = ({ activeTab, onChangeTab, children }) => {
  const { currentStaff, logout, products, storageMode } = useCigarStore();
  const lowStockCount = products.filter((p) => p.stockSticks <= p.lowStockThreshold).length;
  const staffName = currentStaff?.name ?? '未登录';
  const staffRoleLabel = currentStaff?.role === 'admin' ? '管理员' : '收银员';

  return (
    <div className="min-h-[100dvh] bg-espresso text-ivory flex flex-col lg:flex-row">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 bg-cedar border-r border-brass/15 flex-col justify-between py-6 px-4 z-40">
        <div className="flex flex-col gap-7">
          {/* Brand */}
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-lg bg-brass/15 border border-brass/30 flex items-center justify-center text-brass">
              <Flame className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold tracking-wider text-brass">
                U茄德扑酒馆
              </span>
              <span className="text-xs text-ash tracking-wide">进销存与收银系统</span>
            </div>
          </div>

          {/* Humidor Environment Pill */}
          <div className="mx-1 px-3 py-2.5 rounded-lg bg-mahogany/80 border border-brass/15 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-ash">
              <Thermometer className="w-3.5 h-3.5 text-sage" />
              养护柜环境
            </span>
            <span className="font-mono tabular-nums text-sage font-medium">
              18.2°C · 68.5%
            </span>
          </div>

          {/* Nav Links */}
          <nav className="flex flex-col gap-1.5">
            {DESKTOP_NAV.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm transition-all cursor-pointer ${
                    active
                      ? 'bg-brass text-espresso font-semibold shadow-sm'
                      : 'text-ash hover:bg-mahogany hover:text-ivory'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'inventory' && lowStockCount > 0 && (
                    <span
                      className={`text-[11px] font-mono px-1.5 py-0.5 rounded ${
                        active
                          ? 'bg-espresso/20 text-espresso'
                          : 'bg-amber-aged/20 text-amber-aged'
                      }`}
                    >
                      {lowStockCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Shift Operator Card + Logout */}
        <div className="mx-1 p-3.5 rounded-lg bg-mahogany/70 border border-brass/15 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onChangeTab('staff')}
            className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-brass/20 border border-brass/30 flex items-center justify-center text-brass font-semibold text-sm shrink-0">
              {staffName.slice(0, 1)}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-medium text-ivory truncate">
                {staffName} ({staffRoleLabel})
              </span>
              <span className="text-[11px] text-sage flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-sage inline-block" />
                {storageMode === 'd1' ? 'D1 云端同步' : '本地模式'}
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={logout}
            title="退出登录"
            className="p-2 rounded-lg bg-cedar hover:bg-crimson/20 text-ash hover:text-crimson border border-brass/15 shrink-0 cursor-pointer transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-cedar/95 backdrop-blur-md border-b border-brass/15 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brass/15 border border-brass/30 flex items-center justify-center text-brass">
            <Flame className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-wide text-ivory flex items-center gap-2">
              <span>U茄德扑酒馆</span>
            </div>
            <div className="text-[11px] text-ash font-mono">18.2°C · 68.5% RH</div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChangeTab('poker')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1 min-h-[36px] ${
              activeTab === 'poker'
                ? 'bg-brass text-espresso border-brass'
                : 'bg-mahogany text-ivory border-brass/20'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>排行</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('staff')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1 min-h-[36px] ${
              activeTab === 'staff'
                ? 'bg-brass text-espresso border-brass'
                : 'bg-mahogany text-ivory border-brass/20'
            }`}
          >
            <UserCog className="w-3.5 h-3.5" />
            <span>员工</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('overview')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1 min-h-[36px] ${
              activeTab === 'overview'
                ? 'bg-brass text-espresso border-brass'
                : 'bg-mahogany text-ivory border-brass/20'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>概览</span>
          </button>
          <button
            type="button"
            onClick={logout}
            title="退出登录"
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium border bg-mahogany text-ash hover:text-crimson border-brass/20 flex items-center gap-1 min-h-[36px]"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 pb-20 lg:pb-0 min-w-0">{children}</main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-cedar/95 backdrop-blur-md border-t border-brass/15 px-2 py-1.5 grid grid-cols-5 gap-1">
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              className={`flex flex-col items-center justify-center py-1.5 rounded-lg min-h-[48px] transition-colors ${
                active ? 'text-brass bg-brass/10' : 'text-ash'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] mt-0.5 font-medium">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
