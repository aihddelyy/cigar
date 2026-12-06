import React, { useState } from 'react';
import { InventoryWorkspace } from './components/InventoryWorkspace';
import { LayoutShell } from './components/LayoutShell';
import { LoginScreen } from './components/LoginScreen';
import { MembersWorkspace } from './components/MembersWorkspace';
import { OverviewWorkspace } from './components/OverviewWorkspace';
import { PokerRankingWorkspace } from './components/PokerRankingWorkspace';
import { PokerTvScreen } from './components/PokerTvScreen';
import { PosWorkspace } from './components/PosWorkspace';
import { StaffWorkspace } from './components/StaffWorkspace';
import { StockInWorkspace } from './components/StockInWorkspace';
import { CigarStoreProvider, useCigarStore } from './store/CigarStore';
import { NavTab } from './types';

function checkInitialTvMode(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('tv') === '1';
  } catch {
    return false;
  }
}

const MainRouter: React.FC = () => {
  const { currentStaff, isLoading } = useCigarStore();
  const [activeTab, setActiveTab] = useState<NavTab>('pos');
  const [isTvMode, setIsTvMode] = useState<boolean>(checkInitialTvMode);

  const enterTvMode = (month: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('tv', '1');
    url.searchParams.set('month', month);
    window.history.replaceState({}, '', url.toString());
    setIsTvMode(true);
  };

  const exitTvMode = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('tv');
    url.searchParams.delete('month');
    window.history.replaceState({}, '', url.toString());
    setIsTvMode(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] bg-espresso text-ivory flex items-center justify-center">
        <div className="text-sm text-brass tracking-wider">正在连接云端数据库...</div>
      </div>
    );
  }

  // TV Leaderboard mode works without login so TV browsers can stay open 24/7
  if (isTvMode) {
    return <PokerTvScreen onExitTv={exitTvMode} />;
  }

  if (!currentStaff) {
    return <LoginScreen />;
  }

  return (
    <LayoutShell activeTab={activeTab} onChangeTab={setActiveTab}>
      {activeTab === 'pos' && <PosWorkspace />}
      {activeTab === 'stockin' && <StockInWorkspace />}
      {activeTab === 'inventory' && <InventoryWorkspace />}
      {activeTab === 'members' && <MembersWorkspace />}
      {activeTab === 'poker' && <PokerRankingWorkspace onOpenTvMode={enterTvMode} />}
      {activeTab === 'overview' && <OverviewWorkspace onNavigate={setActiveTab} />}
      {activeTab === 'staff' && <StaffWorkspace />}
    </LayoutShell>
  );
};

export const App: React.FC = () => {
  return (
    <CigarStoreProvider>
      <MainRouter />
    </CigarStoreProvider>
  );
};

export default App;
