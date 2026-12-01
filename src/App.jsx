import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { NexusProvider, useNexus } from './context/NexusContext';
import { AppShell } from './layouts/AppShell';
import { LoginPage } from './pages/LoginPage';
import { NetworkCommandCentre } from './pages/central/NetworkCommandCentre';
import { SouthIndiaMapPage } from './pages/central/SouthIndiaMapPage';
import { BranchComparisonPage } from './pages/central/BranchComparisonPage';
import { CentralizedInventoryPage } from './pages/central/CentralizedInventoryPage';
import { StockTransfersPage } from './pages/central/StockTransfersPage';
import { BranchDashboardPage } from './pages/branch/BranchDashboardPage';
import { PosBillingPage } from './pages/branch/PosBillingPage';
import { QueueManagementPage } from './pages/branch/QueueManagementPage';
import { TableManagementPage } from './pages/branch/TableManagementPage';
import { KitchenOperationsPage } from './pages/branch/KitchenOperationsPage';
import { SweetsDepartmentPage } from './pages/branch/SweetsDepartmentPage';
import { FoodDepartmentPage } from './pages/branch/FoodDepartmentPage';
import { InventoryExpiryPage } from './pages/branch/InventoryExpiryPage';
import { EmployeeManagementPage } from './pages/branch/EmployeeManagementPage';
import { Virtual3DBranchPage } from './pages/branch/Virtual3DBranchPage';
import { AiInsightsPage } from './pages/bi/AiInsightsPage';
import { ReportsCenterPage } from './pages/bi/ReportsCenterPage';
import { EodClosingPage } from './pages/bi/EodClosingPage';
import { NotificationsPage } from './pages/admin/NotificationsPage';
import { SettingsAuditPage } from './pages/admin/SettingsAuditPage';
import { ROLES } from './data/catalog';

function ProtectedShell() {
  const { state } = useNexus();
  if (!state.session.isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <AppShell />;
}

function DefaultRedirect() {
  const { state } = useNexus();
  if (!state.session.isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  const r = ROLES.find((x) => x.id === state.session.role);
  return <Navigate to={r?.defaultRoute || '/central'} replace />;
}

export default function App() {
  return (
    <NexusProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3200,
            style: {
              background: '#182235',
              color: '#F7F4ED',
              fontSize: '12px',
              fontWeight: 600,
              border: '1px solid rgba(196,154,83,0.35)',
            },
          }}
        />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<DefaultRedirect />} />

          <Route element={<ProtectedShell />}>
            {/* Central Management */}
            <Route path="/central" element={<NetworkCommandCentre />} />
            <Route path="/network-map" element={<SouthIndiaMapPage />} />
            <Route path="/comparison" element={<BranchComparisonPage />} />
            <Route path="/central-inventory" element={<CentralizedInventoryPage />} />
            <Route path="/stock-transfers" element={<StockTransfersPage />} />
            <Route
              path="/consolidated-reports"
              element={<ReportsCenterPage defaultConsolidated />}
            />
            <Route
              path="/network-notifications"
              element={<NotificationsPage defaultLevel="central" />}
            />

            {/* Branch Operations */}
            <Route path="/branch" element={<BranchDashboardPage />} />
            <Route path="/pos" element={<PosBillingPage />} />
            <Route path="/queue" element={<QueueManagementPage />} />
            <Route path="/tables" element={<TableManagementPage />} />
            <Route path="/kitchen" element={<KitchenOperationsPage />} />
            <Route path="/sweets" element={<SweetsDepartmentPage />} />
            <Route path="/food" element={<FoodDepartmentPage />} />
            <Route path="/inventory" element={<InventoryExpiryPage />} />
            <Route path="/employees" element={<EmployeeManagementPage />} />
            <Route path="/virtual-3d" element={<Virtual3DBranchPage />} />

            {/* Business Intelligence */}
            <Route path="/ai-insights" element={<AiInsightsPage />} />
            <Route path="/reports" element={<ReportsCenterPage />} />
            <Route path="/eod-closing" element={<EodClosingPage />} />

            {/* Administration */}
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/settings" element={<SettingsAuditPage />} />
          </Route>

          <Route path="*" element={<DefaultRedirect />} />
        </Routes>
      </BrowserRouter>
    </NexusProvider>
  );
}
