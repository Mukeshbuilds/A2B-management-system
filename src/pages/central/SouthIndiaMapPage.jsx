import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Store,
  Box,
  Users,
  IndianRupee,
  ShoppingBag,
  ChefHat,
  Package,
  UserCheck,
  Filter,
} from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import { computeBranchMetrics } from '../../utils/selectors';
import { STATES_LIST } from '../../data/catalog';
import { formatINR } from '../../utils/formatters';
import { HealthBadge, StatusBadge } from '../../components/StatusBadge';

export function SouthIndiaMapPage() {
  const { state, dispatch } = useNexus();
  const navigate = useNavigate();
  const [stateFilter, setStateFilter] = useState('ALL');
  const [selectedBranchId, setSelectedBranchId] = useState(state.activeBranchId || 'adyar');

  const allMetrics = Object.keys(state.branches).map((id) => computeBranchMetrics(state, id));
  const filteredBranches =
    stateFilter === 'ALL' ? allMetrics : allMetrics.filter((b) => b.state === stateFilter);

  const selectedMetrics =
    allMetrics.find((b) => b.branchId === selectedBranchId) || filteredBranches[0] || allMetrics[0];

  const markerColor = (health) => {
    if (health === 'critical') return '#A91D2B';
    if (health === 'attention') return '#D98A35';
    return '#25865A';
  };

  const handleOpenBranch = (branchId, route) => {
    dispatch({ type: 'SELECT_BRANCH', payload: branchId });
    navigate(route);
  };

  return (
    <div className="space-y-5">
      {/* Filter Header */}
      <div className="nexus-panel rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#202329]">
            South India A2B Network Topology (Simulated Demo Map)
          </h2>
          <p className="text-xs text-[#202329]/60">
            Click any state or branch marker to inspect real-time operational condition and drill into branch control
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-[#202329]/60 mr-1" />
          <button
            onClick={() => setStateFilter('ALL')}
            className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
              stateFilter === 'ALL'
                ? 'bg-[#182235] text-white'
                : 'bg-[#F7F4ED] text-[#202329]/75 hover:bg-[#E9E7E1]'
            }`}
          >
            All 5 States
          </button>
          {STATES_LIST.map((st) => (
            <button
              key={st}
              onClick={() => {
                setStateFilter(st);
                const first = allMetrics.find((m) => m.state === st);
                if (first) setSelectedBranchId(first.branchId);
              }}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
                stateFilter === st
                  ? 'bg-[#A91D2B] text-white'
                  : 'bg-[#F7F4ED] text-[#202329]/75 hover:bg-[#E9E7E1]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Interactive SVG South India Map */}
        <div className="xl:col-span-7 nexus-panel rounded-md p-4 lg:p-5 bg-[#FAF8F3] relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-[#25865A]" /> Normal Ops
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D98A35]" /> Attention
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-[#A91D2B]" /> Critical Alert
              </span>
            </div>
            <span className="text-[10px] font-mono uppercase text-[#202329]/55">
              Interactive Geographic Vector Map
            </span>
          </div>

          <div className="w-full flex justify-center">
            <svg viewBox="0 0 430 465" className="w-full max-w-[520px] h-auto select-none">
              <defs>
                <radialGradient id="oceanGlow" cx="50%" cy="55%" r="60%">
                  <stop offset="0%" stopColor="#EAE5D9" />
                  <stop offset="100%" stopColor="#F7F4ED" />
                </radialGradient>
              </defs>
              <rect x="0" y="0" width="430" height="465" rx="10" fill="url(#oceanGlow)" />

              {/* Subtle Latitude / Longitude grid */}
              <g stroke="#DFD9CC" strokeWidth="0.7" strokeDasharray="3 3">
                <line x1="0" y1="110" x2="430" y2="110" />
                <line x1="0" y1="220" x2="430" y2="220" />
                <line x1="0" y1="330" x2="430" y2="330" />
                <line x1="140" y1="0" x2="140" y2="465" />
                <line x1="280" y1="0" x2="280" y2="465" />
              </g>

              {/* Sea labels */}
              <text x="34" y="345" fontSize="10" fill="#8D8679" fontStyle="italic">
                Arabian Sea
              </text>
              <text x="325" y="355" fontSize="10" fill="#8D8679" fontStyle="italic">
                Bay of Bengal
              </text>

              {/* TELANGANA */}
              <path
                d="M172,46 L252,38 L296,74 L286,126 L234,152 L175,138 L156,92 Z"
                fill={stateFilter === 'Telangana' ? '#E9D6C3' : '#EFECE4'}
                stroke="#B8B0A0"
                strokeWidth="1.5"
                className="cursor-pointer transition-colors hover:fill-[#E8DDD0]"
                onClick={() => setStateFilter('Telangana')}
              />
              <text x="220" y="84" textAnchor="middle" fontSize="10" fontWeight="700" fill="#504C45">
                TELANGANA
              </text>

              {/* ANDHRA PRADESH */}
              <path
                d="M286,126 L362,88 L374,114 L328,162 L306,220 L276,262 L232,250 L218,198 L234,152 Z"
                fill={stateFilter === 'Andhra Pradesh' ? '#E9D6C3' : '#F3EFE6'}
                stroke="#B8B0A0"
                strokeWidth="1.5"
                className="cursor-pointer transition-colors hover:fill-[#E8DDD0]"
                onClick={() => setStateFilter('Andhra Pradesh')}
              />
              <text x="275" y="196" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#504C45">
                ANDHRA PRADESH
              </text>

              {/* KARNATAKA */}
              <path
                d="M108,136 L175,138 L218,198 L232,250 L198,292 L152,318 L112,296 L92,216 Z"
                fill={stateFilter === 'Karnataka' ? '#E9D6C3' : '#ECE7DC'}
                stroke="#B8B0A0"
                strokeWidth="1.5"
                className="cursor-pointer transition-colors hover:fill-[#E8DDD0]"
                onClick={() => setStateFilter('Karnataka')}
              />
              <text x="155" y="218" textAnchor="middle" fontSize="10" fontWeight="700" fill="#504C45">
                KARNATAKA
              </text>

              {/* KERALA */}
              <path
                d="M112,296 L152,318 L148,365 L164,418 L142,428 L112,374 L98,325 Z"
                fill={stateFilter === 'Kerala' ? '#E9D6C3' : '#F2EDE2'}
                stroke="#B8B0A0"
                strokeWidth="1.5"
                className="cursor-pointer transition-colors hover:fill-[#E8DDD0]"
                onClick={() => setStateFilter('Kerala')}
              />
              <text x="118" y="356" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#504C45">
                KERALA
              </text>

              {/* TAMIL NADU */}
              <path
                d="M198,292 L232,250 L276,262 L302,286 L292,354 L244,412 L188,438 L164,418 L148,365 L152,318 Z"
                fill={stateFilter === 'Tamil Nadu' ? '#E9D6C3' : '#F7F1E5'}
                stroke="#B8B0A0"
                strokeWidth="1.5"
                className="cursor-pointer transition-colors hover:fill-[#E8DDD0]"
                onClick={() => setStateFilter('Tamil Nadu')}
              />
              <text x="230" y="366" textAnchor="middle" fontSize="10" fontWeight="700" fill="#781724">
                TAMIL NADU
              </text>

              {/* Network Supply Trunk Lines from Adyar Hub */}
              {allMetrics
                .filter((b) => b.branchId !== 'adyar')
                .map((b) => (
                  <line
                    key={`link-${b.branchId}`}
                    x1={292}
                    y1={298}
                    x2={b.mapCoords.x}
                    y2={b.mapCoords.y}
                    stroke="#C49A53"
                    strokeWidth="1.1"
                    strokeDasharray="4 3"
                    opacity={
                      stateFilter === 'ALL' || b.state === stateFilter ? 0.65 : 0.15
                    }
                  />
                ))}

              {/* Interactive Branch Markers */}
              {allMetrics.map((m) => {
                const visible = stateFilter === 'ALL' || m.state === stateFilter;
                const isSelected = selectedMetrics.branchId === m.branchId;
                const fill = markerColor(m.operationalHealth);
                const { x, y } = m.mapCoords;

                return (
                  <g
                    key={m.branchId}
                    transform={`translate(${x}, ${y})`}
                    className="cursor-pointer"
                    opacity={visible ? 1 : 0.25}
                    onClick={() => setSelectedBranchId(m.branchId)}
                  >
                    {isSelected && (
                      <circle r="16" fill="none" stroke="#182235" strokeWidth="2" strokeDasharray="3 2" />
                    )}
                    <circle r="11" fill={fill} opacity="0.2" />
                    <circle
                      r={m.branchId === 'adyar' ? 7.5 : 6}
                      fill={fill}
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <g transform="translate(10, -4)">
                      <rect
                        x="-2"
                        y="-9"
                        width={m.city.length * 6.2 + 12}
                        height="15"
                        rx="3"
                        fill={isSelected ? '#182235' : '#FFFFFF'}
                        stroke={isSelected ? '#182235' : '#D5D1C7'}
                        strokeWidth="0.8"
                      />
                      <text
                        x="4"
                        y="1.5"
                        fontSize="9"
                        fontWeight="700"
                        fill={isSelected ? '#F7F4ED' : '#202329'}
                      >
                        {m.city}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right Branch Information Panel & Branch List */}
        <div className="xl:col-span-5 space-y-4">
          {selectedMetrics && (
            <div className="nexus-panel rounded-md overflow-hidden">
              <div className="p-4 bg-[#182235] text-[#F7F4ED] flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-mono text-[#C49A53]">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>
                      {selectedMetrics.city}, {selectedMetrics.state}
                    </span>
                    <span>•</span>
                    <span>{selectedMetrics.code}</span>
                  </div>
                  <h3 className="mt-1 font-display text-xl font-bold">
                    {selectedMetrics.name}
                  </h3>
                  <p className="text-[11px] text-[#E9E7E1]/70">
                    Branch Manager: {selectedMetrics.manager} (Demo Record)
                  </p>
                </div>
                <HealthBadge health={selectedMetrics.operationalHealth} />
              </div>

              <div className="p-4 grid grid-cols-2 gap-3">
                <div className="p-3 rounded bg-[#FAF8F3] border border-[#E2DDD3]">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#202329]/60 font-semibold">
                    <IndianRupee className="w-3.5 h-3.5 text-[#A91D2B]" />
                    Today's Revenue
                  </div>
                  <div className="mt-1 text-lg font-bold text-[#202329]">
                    {formatINR(selectedMetrics.revenue)}
                  </div>
                </div>
                <div className="p-3 rounded bg-[#FAF8F3] border border-[#E2DDD3]">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#202329]/60 font-semibold">
                    <Users className="w-3.5 h-3.5 text-[#C49A53]" />
                    Customer Count
                  </div>
                  <div className="mt-1 text-lg font-bold text-[#202329]">
                    {selectedMetrics.customersServed} guests
                  </div>
                </div>
                <div className="p-3 rounded bg-[#FAF8F3] border border-[#E2DDD3]">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#202329]/60 font-semibold">
                    <ShoppingBag className="w-3.5 h-3.5 text-[#182235]" />
                    Total Orders
                  </div>
                  <div className="mt-1 text-lg font-bold text-[#202329]">
                    {selectedMetrics.orderCount}
                  </div>
                </div>
                <div className="p-3 rounded bg-[#FAF8F3] border border-[#E2DDD3]">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#202329]/60 font-semibold">
                    <UserCheck className="w-3.5 h-3.5 text-[#25865A]" />
                    Attendance
                  </div>
                  <div className="mt-1 text-lg font-bold text-[#202329]">
                    {selectedMetrics.presentEmployees}/{selectedMetrics.totalEmployees} ({selectedMetrics.attendancePct}%)
                  </div>
                </div>
              </div>

              <div className="px-4 pb-4 space-y-2 text-xs">
                <div className="p-2.5 rounded border border-[#E2DDD3] flex items-center justify-between">
                  <span className="flex items-center gap-2 font-medium text-[#202329]/80">
                    <Package className="w-4 h-4 text-[#D98A35]" />
                    Inventory Status
                  </span>
                  <span className="font-semibold">
                    {selectedMetrics.lowStockCount} Low Stock • {selectedMetrics.expiringInventoryCount + selectedMetrics.expiredInventoryCount} Expiry Flags
                  </span>
                </div>
                <div className="p-2.5 rounded border border-[#E2DDD3] flex items-center justify-between">
                  <span className="flex items-center gap-2 font-medium text-[#202329]/80">
                    <ChefHat className="w-4 h-4 text-[#A91D2B]" />
                    Kitchen Status
                  </span>
                  <span className="font-semibold">
                    {selectedMetrics.pendingKitchenCount} Pending • {selectedMetrics.delayedKitchenCount} Delayed ({selectedMetrics.avgPrepTimeMin}m avg)
                  </span>
                </div>
              </div>

              <div className="px-4 pb-4 flex flex-wrap gap-2">
                <button
                  onClick={() => handleOpenBranch(selectedMetrics.branchId, '/branch')}
                  className="flex-1 py-2 px-3 rounded bg-[#A91D2B] hover:bg-[#781724] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  <Store className="w-3.5 h-3.5" />
                  Open Branch Dashboard
                </button>
                <button
                  onClick={() => handleOpenBranch(selectedMetrics.branchId, '/virtual-3d')}
                  className="py-2 px-3 rounded bg-[#182235] hover:bg-[#23324d] text-[#F7F4ED] text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  <Box className="w-3.5 h-3.5 text-[#C49A53]" />
                  3D Virtual Branch
                </button>
              </div>
            </div>
          )}

          {/* Quick Branch Selector Strip */}
          <div className="nexus-panel rounded-md p-3.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#202329]/65 mb-2.5">
              Branches in Filter ({filteredBranches.length})
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredBranches.map((m) => (
                <button
                  key={m.branchId}
                  onClick={() => setSelectedBranchId(m.branchId)}
                  className={`text-left p-2.5 rounded border transition ${
                    selectedMetrics.branchId === m.branchId
                      ? 'border-[#A91D2B] bg-[#A91D2B]/5'
                      : 'border-[#E2DDD3] hover:bg-[#FAF8F3]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[#202329] truncate">{m.name}</span>
                    <StatusBadge
                      tone={
                        m.operationalHealth === 'critical'
                          ? 'red'
                          : m.operationalHealth === 'attention'
                          ? 'orange'
                          : 'green'
                      }
                    >
                      {m.operationalHealth}
                    </StatusBadge>
                  </div>
                  <div className="mt-1 text-[11px] text-[#202329]/60">
                    {formatINR(m.revenue)} • {m.orderCount} orders
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
