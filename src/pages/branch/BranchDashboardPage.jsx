import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IndianRupee,
  TrendingUp,
  ShoppingBag,
  Users,
  Receipt,
  UtensilsCrossed,
  UserCheck,
  Flame,
  Clock,
  Box,
  CreditCard,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useNexus } from '../../context/NexusContext';
import {
  computeBranchMetrics,
  computeHourlyTraffic,
  computeStationProductivity,
} from '../../utils/selectors';
import { formatINR, formatIndianDateTime } from '../../utils/formatters';
import { KpiCard } from '../../components/KpiCard';
import { HealthBadge } from '../../components/StatusBadge';
import { BRANCH_DEFINITIONS } from '../../data/catalog';

const PIE_COLORS = ['#A91D2B', '#C49A53', '#182235'];

export function BranchDashboardPage() {
  const { state, dispatch } = useNexus();
  const navigate = useNavigate();
  const [salesPeriod, setSalesPeriod] = useState('weekly');

  const branchId = state.activeBranchId || 'adyar';
  const branch = state.branches[branchId] || state.branches.adyar;
  const metrics = computeBranchMetrics(state, branch.id);
  const hourlyData = computeHourlyTraffic(metrics.orders);
  const stationProd = computeStationProductivity(metrics.kitchenOrders, state.settings.kitchenTargets);

  const paymentData = [
    { name: 'UPI', value: metrics.paymentBreakdown.UPI || 0 },
    { name: 'Card', value: metrics.paymentBreakdown.Card || 0 },
    { name: 'Cash', value: metrics.paymentBreakdown.Cash || 0 },
  ];

  const deptData = [
    { name: 'Food Dept', revenue: metrics.foodRevenue },
    { name: 'Sweets Dept', revenue: metrics.sweetsRevenue },
  ];

  // Sales chart series depending on Hourly / Daily / Weekly / Monthly view
  const salesChartData =
    salesPeriod === 'hourly'
      ? hourlyData.map((h) => ({ label: h.label, revenue: h.revenue, orders: h.orders }))
      : salesPeriod === 'daily'
      ? [
          ...branch.historicalSales.slice(-1).map((d) => ({ label: 'Yesterday', revenue: d.revenue, orders: d.orders })),
          { label: 'Today (Live)', revenue: metrics.revenue, orders: metrics.orderCount },
        ]
      : salesPeriod === 'monthly'
      ? [
          { label: 'Week 1 (Est)', revenue: Math.round(metrics.historicalSales[0].revenue * 6.8) },
          { label: 'Week 2 (Est)', revenue: Math.round(metrics.historicalSales[1].revenue * 7.1) },
          { label: 'Week 3 (Est)', revenue: Math.round(metrics.historicalSales[2].revenue * 6.9) },
          {
            label: 'Week 4 (MTD)',
            revenue:
              branch.historicalSales.reduce((s, d) => s + d.revenue, 0) + metrics.revenue,
          },
        ]
      : [
          ...branch.historicalSales.map((d) => ({ label: d.label, revenue: d.revenue, orders: d.orders })),
          { label: 'Today', revenue: metrics.revenue, orders: metrics.orderCount },
        ];

  const branchAudit = state.auditLogs.filter((a) => a.branchId === branch.id).slice(0, 7);

  return (
    <div className="space-y-5">
      {/* Branch Identity Header */}
      <div className="nexus-panel rounded-md p-4 lg:p-5 bg-gradient-to-r from-[#FAF8F3] to-white flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#A91D2B] font-semibold">
            <span>{branch.code}</span>
            <span>•</span>
            <span>
              {branch.city}, {branch.state}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-3">
            <h2 className="font-display text-xl lg:text-2xl font-bold text-[#202329]">
              {branch.name} — Executive Dashboard
            </h2>
            <HealthBadge health={metrics.operationalHealth} />
          </div>
          <p className="text-xs text-[#202329]/60 mt-0.5">
            Manager: {branch.manager} • {branch.address}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={branch.id}
            onChange={(e) => dispatch({ type: 'SELECT_BRANCH', payload: e.target.value })}
            className="px-3 py-2 rounded border border-[#D5D1C7] bg-white text-xs font-semibold"
          >
            {BRANCH_DEFINITIONS.map((b) => (
              <option key={b.id} value={b.id}>
                Switch Branch: {b.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => navigate('/pos')}
            className="px-3.5 py-2 rounded bg-[#A91D2B] hover:bg-[#781724] text-white text-xs font-bold flex items-center gap-1.5"
          >
            <CreditCard className="w-3.5 h-3.5" />
            Open POS Counter
          </button>
          <button
            onClick={() => navigate('/virtual-3d')}
            className="px-3.5 py-2 rounded bg-[#182235] hover:bg-[#243452] text-[#F7F4ED] text-xs font-bold flex items-center gap-1.5"
          >
            <Box className="w-3.5 h-3.5 text-[#C49A53]" />
            3D Virtual Branch
          </button>
        </div>
      </div>

      {/* 10 Branch KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <KpiCard
          label="Today's Revenue"
          value={formatINR(metrics.revenue)}
          subtext={`Tax: ${formatINR(metrics.tax)}`}
          icon={IndianRupee}
          accent="red"
        />
        <KpiCard
          label="Est. Net Profit"
          value={formatINR(metrics.estimatedNetProfit)}
          subtext={`COGS ${formatINR(metrics.cogs, true)} | Exp ${formatINR(metrics.expenses, true)}`}
          icon={TrendingUp}
          accent="green"
        />
        <KpiCard
          label="Total Orders"
          value={metrics.orderCount}
          subtext="Completed bills today"
          icon={ShoppingBag}
          accent="navy"
          onClick={() => navigate('/pos')}
        />
        <KpiCard
          label="Total Customers"
          value={metrics.customersServed}
          subtext={`${metrics.waitingQueueCount} waiting in queue`}
          icon={Users}
          accent="gold"
          onClick={() => navigate('/queue')}
        />
        <KpiCard
          label="Avg Order Value"
          value={formatINR(metrics.aov)}
          subtext="Per bill average"
          icon={Receipt}
          accent="navy"
        />
        <KpiCard
          label="Available Tables"
          value={`${metrics.availableTables}/${metrics.totalTables}`}
          subtext={`${metrics.cleaningTables} cleaning • ${metrics.reservedTables} reserved`}
          icon={UtensilsCrossed}
          accent="green"
          onClick={() => navigate('/tables')}
        />
        <KpiCard
          label="Occupied Tables"
          value={`${metrics.occupiedTables} (${metrics.tableOccupancyPct}%)`}
          subtext="Live dining floor"
          icon={UtensilsCrossed}
          accent="gold"
          onClick={() => navigate('/tables')}
        />
        <KpiCard
          label="Employees Present"
          value={`${metrics.presentEmployees}/${metrics.totalEmployees}`}
          subtext={`${metrics.totalWorkHours} hrs logged today`}
          icon={UserCheck}
          accent="green"
          onClick={() => navigate('/employees')}
        />
        <KpiCard
          label="Pending Kitchen"
          value={metrics.pendingKitchenCount}
          subtext={`${metrics.delayedKitchenCount} delayed tickets`}
          icon={Flame}
          accent={metrics.delayedKitchenCount > 0 ? 'orange' : 'green'}
          onClick={() => navigate('/kitchen')}
        />
        <KpiCard
          label="Avg Prep Time"
          value={`${metrics.avgPrepTimeMin} min`}
          subtext={`Wastage est: ${formatINR(metrics.totalWastageValue)}`}
          icon={Clock}
          accent="red"
          onClick={() => navigate('/kitchen')}
        />
      </div>

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Sales Trend + Customer Traffic */}
        <div className="xl:col-span-8 space-y-5">
          <div className="nexus-panel rounded-md p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-bold text-[#202329]">Sales Revenue Analytics</h3>
                <p className="text-[11px] text-[#202329]/60">
                  Switch between Hourly, Daily, Weekly, and Monthly rollups
                </p>
              </div>
              <div className="flex bg-[#F7F4ED] p-1 rounded border border-[#E2DDD3] text-xs">
                {['hourly', 'daily', 'weekly', 'monthly'].map((p) => (
                  <button
                    key={p}
                    onClick={() => setSalesPeriod(p)}
                    className={`px-2.5 py-1 rounded capitalize font-semibold ${
                      salesPeriod === p ? 'bg-[#A91D2B] text-white' : 'text-[#202329]/70'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={salesChartData}>
                  <defs>
                    <linearGradient id="branchRevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#A91D2B" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#A91D2B" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9E7E1" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => formatINR(v)} />
                  <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#A91D2B" strokeWidth={2.2} fill="url(#branchRevGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Hourly Customer Traffic */}
            <div className="nexus-panel rounded-md p-4">
              <h3 className="text-sm font-bold text-[#202329]">Customer Traffic by Hour</h3>
              <p className="text-[11px] text-[#202329]/60 mb-3">
                Identifies breakfast, lunch &amp; evening peak windows
              </p>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hourlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E9E7E1" />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="customers" name="Customers" fill="#C49A53" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Kitchen Station Productivity */}
            <div className="nexus-panel rounded-md p-4">
              <h3 className="text-sm font-bold text-[#202329]">Kitchen Productivity by Station</h3>
              <p className="text-[11px] text-[#202329]/60 mb-3">
                Completed vs. pending tickets per culinary station
              </p>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stationProd}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E9E7E1" />
                    <XAxis dataKey="station" tick={{ fontSize: 9.5 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                    <Bar dataKey="completed" name="Completed" fill="#25865A" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="pending" name="Pending" fill="#D98A35" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Dept Split, Payment Mix, Wastage & Activity Feed */}
        <div className="xl:col-span-4 space-y-5">
          <div className="nexus-panel rounded-md p-4">
            <h3 className="text-sm font-bold text-[#202329]">Department Revenue Split</h3>
            <div className="h-44 mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9E7E1" />
                  <XAxis type="number" tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 10 }} />
                  <YAxis type="category" dataKey="name" width={85} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => formatINR(v)} />
                  <Bar dataKey="revenue" fill="#182235" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="nexus-panel rounded-md p-4">
            <h3 className="text-sm font-bold text-[#202329]">Payment Method Breakdown</h3>
            <div className="h-44 flex items-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={38}
                    outerRadius={62}
                    paddingAngle={3}
                  >
                    {paymentData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatINR(v)} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Alerts & Operational Feed */}
          <div className="nexus-panel rounded-md p-4">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-sm font-bold text-[#202329]">Operational Activity Feed</h3>
              {metrics.lowStockCount > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#A91D2B]">
                  <AlertTriangle className="w-3.5 h-3.5" /> {metrics.lowStockCount} low stock
                </span>
              )}
            </div>
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {branchAudit.length === 0 ? (
                <p className="text-xs text-[#202329]/55">No recent events logged for this branch yet.</p>
              ) : (
                branchAudit.map((ev) => (
                  <div key={ev.id} className="p-2.5 rounded bg-[#FAF8F3] border border-[#E2DDD3] text-xs">
                    <div className="font-semibold text-[#202329]">{ev.action}</div>
                    <div className="flex justify-between text-[10px] text-[#202329]/60 mt-0.5">
                      <span>{ev.module}</span>
                      <span>{formatIndianDateTime(ev.timestamp)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
