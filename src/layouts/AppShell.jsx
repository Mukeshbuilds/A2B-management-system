import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Map,
  GitCompare,
  Boxes,
  ArrowLeftRight,
  FileSpreadsheet,
  BellRing,
  Store,
  CreditCard,
  Users,
  UtensilsCrossed,
  ChefHat,
  Cookie,
  Soup,
  PackageCheck,
  UserCheck,
  Box,
  Sparkles,
  FileDown,
  LockKeyhole,
  Bell,
  Settings,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { BrandMark } from '../components/BrandMark';
import { NotificationDrawer } from '../components/NotificationDrawer';
import { useNexus } from '../context/NexusContext';
import { BRANCH_DEFINITIONS, STATES_LIST, ROLES } from '../data/catalog';
import { formatIndianDate } from '../utils/formatters';

export const NAV_GROUPS = [
  {
    id: 'central',
    title: 'Central Management',
    items: [
      { to: '/central', label: 'Network Command Centre', icon: LayoutDashboard, roles: ['Super Admin', 'Central Operations Manager'] },
      { to: '/network-map', label: 'South India Branch Network', icon: Map, roles: ['Super Admin', 'Central Operations Manager'] },
      { to: '/comparison', label: 'Branch Comparison', icon: GitCompare, roles: ['Super Admin', 'Central Operations Manager'] },
      { to: '/central-inventory', label: 'Centralized Inventory', icon: Boxes, roles: ['Super Admin', 'Central Operations Manager', 'Inventory Manager'] },
      { to: '/stock-transfers', label: 'Stock Transfers', icon: ArrowLeftRight, roles: ['Super Admin', 'Central Operations Manager', 'Inventory Manager'] },
      { to: '/consolidated-reports', label: 'Consolidated Reports', icon: FileSpreadsheet, roles: ['Super Admin', 'Central Operations Manager'] },
      { to: '/network-notifications', label: 'Network Notifications', icon: BellRing, roles: ['Super Admin', 'Central Operations Manager'] },
    ],
  },
  {
    id: 'branch',
    title: 'Branch Operations',
    items: [
      { to: '/branch', label: 'Executive Dashboard', icon: Store, roles: ['Super Admin', 'Central Operations Manager', 'Branch Manager', 'Cashier', 'HR Manager'] },
      { to: '/pos', label: 'POS & Billing', icon: CreditCard, roles: ['Super Admin', 'Branch Manager', 'Cashier'] },
      { to: '/queue', label: 'Customer & Queue', icon: Users, roles: ['Super Admin', 'Branch Manager', 'Cashier'] },
      { to: '/tables', label: 'Table Management', icon: UtensilsCrossed, roles: ['Super Admin', 'Branch Manager', 'Cashier'] },
      { to: '/kitchen', label: 'Kitchen Operations', icon: ChefHat, roles: ['Super Admin', 'Branch Manager', 'Kitchen Manager'] },
      { to: '/sweets', label: 'Sweets Department', icon: Cookie, roles: ['Super Admin', 'Branch Manager', 'Cashier', 'Inventory Manager'] },
      { to: '/food', label: 'Food Department', icon: Soup, roles: ['Super Admin', 'Branch Manager', 'Kitchen Manager', 'Cashier'] },
      { to: '/inventory', label: 'Inventory & Expiry', icon: PackageCheck, roles: ['Super Admin', 'Branch Manager', 'Kitchen Manager', 'Inventory Manager'] },
      { to: '/employees', label: 'Employee Management', icon: UserCheck, roles: ['Super Admin', 'Branch Manager', 'HR Manager'] },
      { to: '/virtual-3d', label: '3D Virtual Branch', icon: Box, roles: ['Super Admin', 'Central Operations Manager', 'Branch Manager', 'Cashier', 'Kitchen Manager'] },
    ],
  },
  {
    id: 'bi',
    title: 'Business Intelligence',
    items: [
      { to: '/ai-insights', label: 'AI Business Insights', icon: Sparkles, roles: ['Super Admin', 'Central Operations Manager', 'Branch Manager'] },
      { to: '/reports', label: 'Reports & Downloads', icon: FileDown, roles: ['Super Admin', 'Central Operations Manager', 'Branch Manager', 'Inventory Manager', 'HR Manager'] },
      { to: '/eod-closing', label: 'End-of-Day Closing', icon: LockKeyhole, roles: ['Super Admin', 'Central Operations Manager', 'Branch Manager'] },
    ],
  },
  {
    id: 'admin',
    title: 'Administration',
    items: [
      { to: '/notifications', label: 'Notifications', icon: Bell, roles: ['Super Admin', 'Central Operations Manager', 'Branch Manager', 'Cashier', 'Kitchen Manager', 'Inventory Manager', 'HR Manager'] },
      { to: '/settings', label: 'Settings & Audit Logs', icon: Settings, roles: ['Super Admin', 'Central Operations Manager', 'Branch Manager'] },
    ],
  },
];

export function AppShell() {
  const { state, dispatch } = useNexus();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState({
    central: true,
    branch: true,
    bi: true,
    admin: true,
  });

  const currentRole = state.session.role;
  const isCentralRole = currentRole === 'Super Admin' || currentRole === 'Central Operations Manager';
  const unreadNotifs = state.notifications.filter((n) => !n.read).length;
  const activeBranch = state.branches[state.activeBranchId] || state.branches.adyar;

  const toggleGroup = (id) => {
    setExpandedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleScopeChange = (val) => {
    dispatch({ type: 'SET_SCOPE', payload: val });
    if (val.startsWith('BRANCH:')) {
      const bName = state.branches[val.replace('BRANCH:', '')]?.name;
      toast.success(`Switched active scope to ${bName}`);
    } else if (val.startsWith('STATE:')) {
      toast.success(`Filtered network to ${val.replace('STATE:', '')}`);
    } else {
      toast.success('Viewing All South India Branches');
    }
  };

  const handleResetDemo = () => {
    dispatch({ type: 'RESET_DEMO_DATA' });
    toast.success('Demo dataset restored to initial baseline');
  };

  const handleRoleSwitch = (newRole) => {
    dispatch({
      type: 'SWITCH_ROLE',
      payload: { role: newRole, branchId: state.activeBranchId },
    });
    const r = ROLES.find((x) => x.id === newRole);
    toast.success(`Role switched to ${newRole}`);
    if (r) navigate(r.defaultRoute);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#182235] text-[#F7F4ED]">
      <div className="h-14 px-3.5 border-b border-white/10 flex items-center justify-between shrink-0">
        {!collapsed ? <BrandMark size={30} light /> : (
          <div className="w-8 h-8 mx-auto rounded bg-[#A91D2B] flex items-center justify-center font-display font-bold text-sm border border-[#C49A53]/50">
            A2B
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:inline-flex p-1.5 rounded hover:bg-white/10 text-[#E9E7E1]/70"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto py-3 px-2 space-y-4">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((it) => it.roles.includes(currentRole));
          if (visibleItems.length === 0) return null;
          const isOpen = expandedGroups[group.id];

          return (
            <div key={group.id}>
              {!collapsed && (
                <button
                  onClick={() => toggleGroup(group.id)}
                  className="w-full px-2.5 py-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-[#C49A53]/90 hover:text-[#C49A53]"
                >
                  <span>{group.title}</span>
                  {isOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                </button>
              )}

              {(isOpen || collapsed) && (
                <div className="mt-1 space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileMenuOpen(false)}
                        title={collapsed ? item.label : undefined}
                        className={({ isActive }) =>
                          `flex items-center gap-2.5 px-2.5 py-2 rounded text-xs font-medium transition ${
                            isActive
                              ? 'bg-[#A91D2B] text-white shadow-sm'
                              : 'text-[#E9E7E1]/75 hover:bg-white/8 hover:text-white'
                          }`
                        }
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Sidebar Bottom Controls */}
      <div className="p-2.5 border-t border-white/10 space-y-2 shrink-0">
        {!collapsed && (
          <div className="px-2 py-2 rounded bg-white/5 border border-white/10 text-[11px]">
            <div className="text-[#C49A53] font-semibold uppercase tracking-wider text-[10px]">
              Active Branch Context
            </div>
            <div className="font-semibold text-white truncate mt-0.5">{activeBranch.name}</div>
            <div className="text-[#E9E7E1]/60 text-[10px]">
              {activeBranch.city}, {activeBranch.state}
            </div>
          </div>
        )}
        <button
          onClick={handleResetDemo}
          className="w-full flex items-center justify-center gap-2 px-2.5 py-1.5 rounded bg-white/8 hover:bg-white/15 text-[11px] font-medium text-[#E9E7E1] transition"
          title="Reset Demo Data"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#C49A53]" />
          {!collapsed && <span>Reset Demo Data</span>}
        </button>
      </div>
    </div>
  );

  const currentPageLabel =
    NAV_GROUPS.flatMap((g) => g.items).find((i) => i.to === location.pathname)?.label ||
    'A2B NEXUS Workspace';

  return (
    <div className="min-h-screen flex bg-[#F7F4ED] text-[#202329]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-16' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full shadow-2xl">{renderSidebarContent()}</div>
          <div
            className="flex-1 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Command Header */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur border-b border-[#E2DDD3] px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded border border-[#E2DDD3] hover:bg-[#E9E7E1]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm lg:text-base font-bold text-[#202329] truncate">
                  {currentPageLabel}
                </h1>
                <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-[#A91D2B]/10 text-[#A91D2B] border border-[#A91D2B]/25">
                  DEMO DATA
                </span>
              </div>
              <p className="text-[11px] text-[#202329]/55 hidden sm:block">
                {formatIndianDate(new Date())} • Adyar Ananda Bhavan Simulated Operations Network
              </p>
            </div>
          </div>

          {/* Global Controls */}
          <div className="flex items-center gap-2 lg:gap-3">
            {/* Global Scope / Branch Selector */}
            <div className="flex items-center gap-1.5">
              <span className="hidden xl:inline text-[11px] font-semibold uppercase tracking-wider text-[#202329]/55">
                Scope:
              </span>
              <select
                value={state.scope}
                onChange={(e) => handleScopeChange(e.target.value)}
                disabled={!isCentralRole}
                className="px-2.5 py-1.5 rounded border border-[#D5D1C7] bg-[#FAF8F3] text-xs font-semibold text-[#202329] focus:outline-none focus:ring-2 focus:ring-[#A91D2B]/30 disabled:opacity-75 max-w-[200px]"
              >
                {isCentralRole && <option value="ALL">All Branches (8 Outlets)</option>}
                {isCentralRole && (
                  <optgroup label="Filter by State">
                    {STATES_LIST.map((st) => (
                      <option key={st} value={`STATE:${st}`}>
                        State: {st}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Individual Branches">
                  {BRANCH_DEFINITIONS.map((b) => (
                    <option key={b.id} value={`BRANCH:${b.id}`}>
                      {b.name} ({b.city})
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {/* Quick Role Switcher for Demo Assessment */}
            <select
              value={currentRole}
              onChange={(e) => handleRoleSwitch(e.target.value)}
              title="Switch Demo Role"
              className="hidden md:block px-2.5 py-1.5 rounded border border-[#D5D1C7] bg-white text-xs font-medium text-[#202329] focus:outline-none focus:ring-2 focus:ring-[#A91D2B]/30"
            >
              {ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  Role: {r.label}
                </option>
              ))}
            </select>

            {/* Notifications Button */}
            <button
              onClick={() => setDrawerOpen(true)}
              className="relative p-2 rounded border border-[#E2DDD3] bg-white hover:bg-[#FAF8F3] transition"
              title="Open Notifications"
            >
              <Bell className="w-4 h-4 text-[#202329]" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#A91D2B] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadNotifs}
                </span>
              )}
            </button>

            {/* User Pill + Sign Out */}
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-[#E2DDD3]">
              <div className="text-right leading-tight">
                <div className="text-xs font-semibold text-[#202329] truncate max-w-[115px]">
                  {state.session.userName}
                </div>
                <div className="text-[10px] text-[#A91D2B] font-medium">{currentRole}</div>
              </div>
              <button
                onClick={() => {
                  dispatch({ type: 'LOGOUT' });
                  navigate('/login');
                }}
                className="p-1.5 rounded hover:bg-[#E9E7E1] text-[#202329]/70"
                title="Sign out to role switcher"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <NotificationDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </div>
  );
}
