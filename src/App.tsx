import React, { useState } from 'react';
import { InventoryWorkspace } from './components/InventoryWorkspace';
import { LayoutShell } from './components/LayoutShell';
import { LoginScreen } from './components/LoginScreen';
import { MembersWorkspace } from './components/MembersWorkspace';
import { OverviewWorkspace } from './components/OverviewWorkspace';
import { PosWorkspace } from './components/PosWorkspace';
import { StaffWorkspace } from './components/StaffWorkspace';
import { StockInWorkspace } from './components/StockInWorkspace';
import { CigarStoreProvider, useCigarStore } from './store/CigarStore';
import { NavTab } from './types';

const MainRouter: React.FC = () => {
  const { currentStaff, isLoading } = useCigarStore();
  const [activeTab, setActiveTab] = useState<NavTab>('pos');

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] bg-espresso text-ivory flex items-center justify-center">
        <div className="text-sm text-brass tracking-wider">正在连接云端数据库...</div>
      </div>
    );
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
