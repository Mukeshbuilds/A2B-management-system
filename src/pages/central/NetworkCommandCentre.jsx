import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  IndianRupee,
  TrendingUp,
  Users,
  ShoppingBag,
  UserCheck,
  UtensilsCrossed,
  Flame,
  AlertTriangle,
  ArrowUpRight,
  MapPin,
  Clock,
  Award,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useNexus } from '../../context/NexusContext';
import { computeNetworkMetrics } from '../../utils/selectors';
import { formatINR, formatNumberIN } from '../../utils/formatters';
import { KpiCard } from '../../components/KpiCard';
import { HealthBadge, StatusBadge } from '../../components/StatusBadge';

export function NetworkCommandCentre() {
  const { state, dispatch } = useNexus();
  const navigate = useNavigate();
  const [trendMode, setTrendMode] = useState('weekly');

  const network = computeNetworkMetrics(state);
  const { totals, branchMetrics, stateRollups, weeklyTrend, operationalGroups, highlights } = network;

  const openBranchDashboard = (branchId) => {
    dispatch({ type: 'SELECT_BRANCH', payload: branchId });
    navigate('/branch');
  };

  const chartData = trendMode === 'daily' ? weeklyTrend.slice(-3) : weeklyTrend;

  return (
    <div className="space-y-5">
      {/* Editorial Command Banner */}
      <div className="nexus-panel rounded-md bg-gradient-to-r from-[#182235] via-[#1F2D45] to-[#781724] text-[#F7F4ED] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-none">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-[#C49A53]">
            <span>Central Headquarters Command</span>
            <span>•</span>
            <span>{network.statesCovered.length} States Covered</span>
            <span>•</span>
            <span>{network.branchCount} Simulated Branches</span>
          </div>
          <h2 className="mt-1 font-display text-xl lg:text-2xl font-bold tracking-tight">
            South India A2B Network Telemetry
          </h2>
          <p className="mt-1 text-xs text-[#E9E7E1]/75 max-w-2xl">
            Live aggregated operations across Tamil Nadu, Karnataka, Kerala, Andhra Pradesh, and Telangana. Select any outlet to inspect branch-level POS, kitchen, and 3D floor operations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => navigate('/network-map')}
            className="px-3.5 py-2 rounded bg-[#C49A53] hover:bg-[#b58b44] text-[#182235] text-xs font-bold flex items-center gap-1.5 transition"
          >
            <MapPin className="w-3.5 h-3.5" />
            Interactive South India Map
          </button>
          <button
            onClick={() => navigate('/stock-transfers')}
            className="px-3.5 py-2 rounded bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 transition"
          >
            Inter-Branch Stock Transfer
          </button>
        </div>
      </div>

      {/* 9 Network KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-3">
        <KpiCard
          label="Branches"
          value={network.branchCount}
          subtext={`${network.statesCovered.length} States active`}
          icon={Building2}
          accent="navy"
          onClick={() => navigate('/network-map')}
        />
        <KpiCard
          label="Network Revenue"
          value={formatINR(totals.revenue, true)}
          subtext={formatINR(totals.revenue)}
          icon={IndianRupee}
          accent="red"
        />
        <KpiCard
          label="Est. Net Profit"
          value={formatINR(totals.estimatedNetProfit, true)}
          subtext="Rev − COGS − Exp"
          icon={TrendingUp}
          accent="green"
        />
        <KpiCard
          label="Customers"
          value={formatNumberIN(totals.customers)}
          subtext="Served today"
          icon={Users}
          accent="gold"
        />
        <KpiCard
          label="Total Orders"
          value={formatNumberIN(totals.orders)}
          subtext="Food + Sweets POS"
          icon={ShoppingBag}
          accent="navy"
        />
        <KpiCard
          label="Staff Present"
          value={`${totals.presentEmployees}/${totals.totalEmployees}`}
          subtext={`${Math.round((totals.presentEmployees / Math.max(1, totals.totalEmployees)) * 100)}% attendance`}
          icon={UserCheck}
          accent="green"
        />
        <KpiCard
          label="Occupied Tables"
          value={`${totals.occupiedTables}/${totals.totalTables}`}
          subtext={`${Math.round((totals.occupiedTables / Math.max(1, totals.totalTables)) * 100)}% occupancy`}
          icon={UtensilsCrossed}
          accent="gold"
        />
        <KpiCard
          label="Kitchen Pending"
          value={totals.pendingKitchen}
          subtext={`${totals.delayedKitchen} delayed`}
          icon={Flame}
          accent={totals.delayedKitchen > 0 ? 'orange' : 'green'}
        />
        <KpiCard
          label="Inventory Alerts"
          value={totals.criticalInventoryAlerts}
          subtext="Low / Expiry flags"
          icon={AlertTriangle}
          accent={totals.criticalInventoryAlerts > 5 ? 'red' : 'orange'}
          onClick={() => navigate('/central-inventory')}
        />
      </div>

      {/* Asymmetric Main Workspace: Left 8 cols analytics, Right 4 cols Live Operational Monitoring */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 space-y-5">
          {/* Revenue Trend & Department Split */}
          <div className="nexus-panel rounded-md p-4 lg:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#202329]">
                  Network Revenue &amp; Department Momentum
                </h3>
                <p className="text-xs text-[#202329]/60">
                  Restaurant Food vs. Sweets &amp; Savouries consolidated revenue (INR)
                </p>
              </div>
              <div className="flex items-center gap-1 bg-[#F7F4ED] p-1 rounded border border-[#E2DDD3]">
                {['daily', 'weekly'].map((m) => (
                  <button
                    key={m}
                    onClick={() => setTrendMode(m)}
                    className={`px-2.5 py-1 rounded text-xs font-semibold capitalize transition ${
                      trendMode === m ? 'bg-[#A91D2B] text-white' : 'text-[#202329]/70'
                    }`}
                  >
                    {m === 'daily' ? 'Recent 3 Days' : '7-Day Trend'}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="foodGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#A91D2B" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#A91D2B" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="sweetGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C49A53" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#C49A53" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9E7E1" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#202329' }} />
                  <YAxis tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => formatINR(v)} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area type="monotone" dataKey="foodRev" name="Restaurant Food" stroke="#A91D2B" strokeWidth={2} fill="url(#foodGrad)" />
                  <Area type="monotone" dataKey="sweetsRev" name="Sweets Dept" stroke="#C49A53" strokeWidth={2} fill="url(#sweetGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* State-wise & Branch-wise Comparison Charts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="nexus-panel rounded-md p-4">
              <h3 className="text-sm font-bold text-[#202329]">Revenue by State</h3>
              <p className="text-[11px] text-[#202329]/60 mb-3">South India regional contribution</p>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stateRollups} layout="vertical" margin={{ left: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E9E7E1" />
                    <XAxis type="number" tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 10 }} />
                    <YAxis type="category" dataKey="state" width={92} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => formatINR(v)} />
                    <Bar dataKey="foodRevenue" name="Food" stackId="a" fill="#A91D2B" />
                    <Bar dataKey="sweetsRevenue" name="Sweets" stackId="a" fill="#C49A53" radius={[0, 3, 3, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="nexus-panel rounded-md p-4">
              <h3 className="text-sm font-bold text-[#202329]">
                Attendance &amp; Kitchen Efficiency
              </h3>
              <p className="text-[11px] text-[#202329]/60 mb-3">
                Attendance % vs. Average Prep Time (min)
              </p>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={branchMetrics}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E9E7E1" />
                    <XAxis dataKey="city" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="attendancePct" name="Attendance %" fill="#25865A" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="avgPrepTimeMin" name="Avg Prep (m)" fill="#182235" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Right Operational Monitoring Column */}
        <div className="xl:col-span-4 space-y-5">
          {/* Live Health Summary */}
          <div className="nexus-panel rounded-md p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-[#202329]">Live Operational Health</h3>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#25865A]/12 text-[#25865A] font-semibold">
                LIVE SYNC
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded bg-[#25865A]/10 border border-[#25865A]/25">
                <div className="text-lg font-bold text-[#25865A]">{operationalGroups.normal.length}</div>
                <div className="text-[10px] font-semibold uppercase text-[#202329]/70">Normal</div>
              </div>
              <div className="p-2.5 rounded bg-[#D98A35]/12 border border-[#D98A35]/30">
                <div className="text-lg font-bold text-[#B36A19]">{operationalGroups.attention.length}</div>
                <div className="text-[10px] font-semibold uppercase text-[#202329]/70">Attention</div>
              </div>
              <div className="p-2.5 rounded bg-[#A91D2B]/12 border border-[#A91D2B]/30">
                <div className="text-lg font-bold text-[#A91D2B]">{operationalGroups.critical.length}</div>
                <div className="text-[10px] font-semibold uppercase text-[#202329]/70">Critical</div>
              </div>
            </div>

            <div className="mt-4 space-y-2 max-h-64 overflow-y-auto pr-1">
              {branchMetrics.map((m) => (
                <div
                  key={m.branchId}
                  onClick={() => openBranchDashboard(m.branchId)}
                  className="p-2.5 rounded border border-[#E2DDD3] hover:border-[#A91D2B] bg-[#FAF8F3] cursor-pointer transition flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-[#202329] truncate">{m.name}</span>
                    </div>
                    <div className="text-[11px] text-[#202329]/60 mt-0.5">
                      Low stock: {m.lowStockCount} • Delayed KDS: {m.delayedKitchenCount}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <HealthBadge health={m.operationalHealth} />
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#202329]/50" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Network Leaders Callout */}
          <div className="nexus-panel-ivory rounded-md p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-[#C49A53]" />
              <h3 className="text-sm font-bold text-[#202329]">Network Benchmarks</h3>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-[#E2DDD3]">
                <span className="text-[#202329]/65">Top Revenue Branch</span>
                <span className="font-bold text-[#202329]">
                  {highlights.highestRevenueBranch?.name} ({formatINR(highlights.highestRevenueBranch?.revenue)})
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#E2DDD3]">
                <span className="text-[#202329]/65">Highest Customer Traffic</span>
                <span className="font-bold text-[#202329]">
                  {highlights.highestTrafficBranch?.name} ({highlights.highestTrafficBranch?.customersServed})
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#E2DDD3]">
                <span className="text-[#202329]/65">Fastest Kitchen Prep</span>
                <span className="font-bold text-[#25865A]">
                  {highlights.lowestPrepBranch?.name} ({highlights.lowestPrepBranch?.avgPrepTimeMin} min)
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#202329]/65">Critical Alert Focus</span>
                <span className="font-bold text-[#A91D2B]">
                  {highlights.criticalInventoryBranch?.name}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Branch Performance Ranking Table */}
      <div className="nexus-panel rounded-md overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E2DDD3] bg-[#FAF8F3] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#202329]">Branch Performance Ranking</h3>
            <p className="text-[11px] text-[#202329]/60">
              Click any branch row to switch into that branch's executive operations
            </p>
          </div>
          <button
            onClick={() => navigate('/comparison')}
            className="text-xs font-semibold text-[#A91D2B] hover:underline"
          >
            Full Branch Comparison →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F7F4ED] text-[#202329]/70 uppercase text-[10px] tracking-wider border-b border-[#E2DDD3]">
              <tr>
                <th className="py-2.5 px-4 text-left">Rank &amp; Branch</th>
                <th className="py-2.5 px-3 text-left">State</th>
                <th className="py-2.5 px-3 text-right">Revenue</th>
                <th className="py-2.5 px-3 text-right">Est. Profit</th>
                <th className="py-2.5 px-3 text-right">Orders</th>
                <th className="py-2.5 px-3 text-right">Customers</th>
                <th className="py-2.5 px-3 text-right">Prep Time</th>
                <th className="py-2.5 px-3 text-right">Attendance</th>
                <th className="py-2.5 px-4 text-center">Health</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9E7E1]">
              {network.rankings.map((m, idx) => (
                <tr
                  key={m.branchId}
                  onClick={() => openBranchDashboard(m.branchId)}
                  className="hover:bg-[#FAF8F3] cursor-pointer transition"
                >
                  <td className="py-2.5 px-4 font-semibold text-[#202329]">
                    <span className="inline-block w-5 text-[#A91D2B] font-mono">#{idx + 1}</span>
                    {m.name}
                    {m.branchId === 'adyar' && (
                      <StatusBadge tone="gold" className="ml-2">
                        Flagship
                      </StatusBadge>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-[#202329]/70">{m.state}</td>
                  <td className="py-2.5 px-3 text-right font-semibold tabular-nums">{formatINR(m.revenue)}</td>
                  <td className="py-2.5 px-3 text-right font-semibold text-[#25865A] tabular-nums">
                    {formatINR(m.estimatedNetProfit)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{m.orderCount}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{m.customersServed}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#202329]/45" />
                      {m.avgPrepTimeMin}m
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{m.attendancePct}%</td>
                  <td className="py-2.5 px-4 text-center">
                    <HealthBadge health={m.operationalHealth} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
