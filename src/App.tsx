import React, { useEffect, useState } from 'react';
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

function checkIsTvRoute(): boolean {
  try {
    const path = window.location.pathname.replace(/\/+$/, '');
    if (path === '/tv') return true;
    return new URLSearchParams(window.location.search).get('tv') === '1';
  } catch {
    return false;
  }
}

const MainRouter: React.FC = () => {
  const { currentStaff, isLoading } = useCigarStore();
  const [activeTab, setActiveTab] = useState<NavTab>('pos');
  const [isTvMode, setIsTvMode] = useState<boolean>(checkIsTvRoute);

  useEffect(() => {
    const handlePop = () => setIsTvMode(checkIsTvRoute());
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const enterTvMode = (month: string) => {
    const url = new URL(window.location.origin + '/tv');
    if (month) url.searchParams.set('month', month);
    window.history.pushState({}, '', url.toString());
    setIsTvMode(true);
  };

  const exitTvMode = () => {
    window.history.pushState({}, '', '/');
    setIsTvMode(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] bg-espresso text-ivory flex items-center justify-center">
        <div className="text-sm text-brass tracking-wider">正在连接云端数据库...</div>
      </div>
    );
  }

  // Standalone /tv page works without login so TV browsers can stay open 24/7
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
