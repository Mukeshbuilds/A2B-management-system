import React from 'react';
import {
  Sparkles,
  Clock,
  TrendingUp,
  ChefHat,
  Package,
  Users,
  Globe2,
  ArrowRight,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useNexus } from '../../context/NexusContext';
import {
  computeBranchMetrics,
  computeNetworkMetrics,
  computeHourlyTraffic,
  computeStationProductivity,
} from '../../utils/selectors';
import { formatINR, getExpiryStatus } from '../../utils/formatters';
import { StatusBadge } from '../../components/StatusBadge';

export function AiInsightsPage() {
  const { state } = useNexus();
  const branchId = state.activeBranchId || 'adyar';
  const branch = state.branches[branchId] || state.branches.adyar;

  const branchMetrics = computeBranchMetrics(state, branchId);
  const network = computeNetworkMetrics(state);
  const hourly = computeHourlyTraffic(branchMetrics.orders);
  const stationProd = computeStationProductivity(branchMetrics.kitchenOrders, state.settings.kitchenTargets);

  // 1. Peak-hour Intelligence
  const peakHour = [...hourly].sort((a, b) => b.customers - a.customers)[0];

  // 2. Sales Intelligence
  const sortedFood = [...branch.foodMenu].sort((a, b) => b.soldQty * b.price - a.soldQty * a.price);
  const bestDish = sortedFood[0];
  const slowDish = sortedFood[sortedFood.length - 1];
  const sortedSweets = [...branch.sweets].sort((a, b) => b.soldKg * b.pricePerKg - a.soldKg * a.pricePerKg);
  const bestSweet = sortedSweets[0];

  // 3. Kitchen Intelligence
  const busiestStation = [...stationProd].sort((a, b) => b.total - a.total)[0];
  const slowestStation = [...stationProd].sort((a, b) => b.avgMin - a.avgMin)[0];

  // 4. Inventory Intelligence
  const lowStock = branch.inventory.filter((i) => i.quantity <= i.reorderLevel);
  const expiringSoon = branch.inventory.filter((i) => getExpiryStatus(i.expiryDate) !== 'healthy');
  const excessStock = branch.inventory.filter((i) => i.quantity > i.avgDailyConsumption * 5);

  // 5. Simple Moving Average (3-day SMA) Demand Forecast
  const hist = branch.historicalSales;
  const last3Rev = hist.slice(-3).map((d) => d.revenue);
  const sma3 = Math.round(last3Rev.reduce((s, v) => s + v, 0) / Math.max(1, last3Rev.length));
  const forecastData = [
    ...hist.map((d) => ({ day: d.label, actual: d.revenue, forecast: null })),
    { day: 'Tomorrow (Est)', actual: null, forecast: sma3 },
    { day: 'Day +2 (Est)', actual: null, forecast: Math.round(sma3 * 1.03) },
    { day: 'Day +3 (Est)', actual: null, forecast: Math.round(sma3 * 1.05) },
  ];

  // 6. Rule-based Actionable Insights Cards
  const insights = [
    {
      category: 'Peak-Hour Intelligence',
      icon: Clock,
      tone: 'gold',
      title: `Peak Traffic Window at ${peakHour?.label || '13:00'}`,
      evidence: `${peakHour?.customers || 0} guests across ${peakHour?.orders || 0} orders (${formatINR(peakHour?.revenue || 0)}).`,
      recommendation: `Pre-batch Dosa Batter and assign 2 express stewards 30 minutes prior to ${peakHour?.label || '13:00'}.`,
    },
    {
      category: 'Sales Intelligence',
      icon: TrendingUp,
      tone: 'green',
      title: `${bestDish?.name} & ${bestSweet?.name} Lead Revenue`,
      evidence: `Food Dept ${formatINR(branchMetrics.foodRevenue)} vs Sweets ${formatINR(branchMetrics.sweetsRevenue)}. Slowest SKU: ${slowDish?.name} (${slowDish?.soldQty} sold).`,
      recommendation: `Bundle ${slowDish?.name} as a counter combo or highlight ${bestSweet?.name} at POS billing counters.`,
    },
    {
      category: 'Kitchen Bottleneck Detection',
      icon: ChefHat,
      tone: branchMetrics.delayedKitchenCount > 0 ? 'red' : 'green',
      title: `${branchMetrics.delayedKitchenCount} Delayed Tickets • ${busiestStation?.station} Highest Load`,
      evidence: `${busiestStation?.station} handled ${busiestStation?.total} tickets; ${slowestStation?.station} averages ${slowestStation?.avgMin} min prep.`,
      recommendation:
        branchMetrics.delayedKitchenCount > 0
          ? `Reallocate 1 prep cook to ${slowestStation?.station} to clear delayed tickets under target SLA.`
          : 'All stations operating within target preparation SLA.',
    },
    {
      category: 'Inventory & Expiry Intelligence',
      icon: Package,
      tone: lowStock.length + expiringSoon.length > 0 ? 'orange' : 'green',
      title: `${lowStock.length} Low Stock • ${expiringSoon.length} Expiry Alerts • ${excessStock.length} Excess`,
      evidence: lowStock.length
        ? `Critical restock needed: ${lowStock.slice(0, 3).map((i) => i.name).join(', ')}.`
        : 'All core SKUs above reorder threshold.',
      recommendation:
        expiringSoon.length > 0
          ? `Prioritize FEFO usage of ${expiringSoon[0].name} before expiry (${expiringSoon[0].expiryDate}) and issue PO for low items.`
          : 'Maintain standard 3-day commissary replenishment cycle.',
    },
    {
      category: 'Employee Workload Intelligence',
      icon: Users,
      tone: branchMetrics.absentEmployees >= 3 ? 'orange' : 'navy',
      title: `${branchMetrics.presentEmployees}/${branchMetrics.totalEmployees} Staff Present (${branchMetrics.attendancePct}%)`,
      evidence: `${branchMetrics.totalWorkHours} hrs worked today with ${branchMetrics.totalOvertime} hrs overtime.`,
      recommendation:
        branchMetrics.absentEmployees >= 2
          ? `Cover ${branchMetrics.absentEmployees} absent slots using cross-trained Service/Food staff during evening peak.`
          : 'Staffing ratio aligns cleanly with current table occupancy.',
    },
    {
      category: 'Network Benchmark Intelligence',
      icon: Globe2,
      tone: 'navy',
      title: `Top Outlet: ${network.highlights.highestRevenueBranch?.name}`,
      evidence: `Network Wastage: ${formatINR(network.totals.wastageValue)} • Highest alerts at ${network.highlights.criticalInventoryBranch?.name}.`,
      recommendation: `Consider inter-branch stock transfer from surplus outlets to ${network.highlights.criticalInventoryBranch?.name}.`,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Transparency Header */}
      <div className="nexus-panel rounded-md p-4 bg-[#182235] text-[#F7F4ED] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-[#C49A53]">
            <Sparkles className="w-3.5 h-3.5" />
            Transparent Rule-Based Operational Intelligence
          </div>
          <h2 className="mt-1 font-display text-xl font-bold">
            A2B NEXUS Business Insights &amp; Demand Estimates — {branch.name}
          </h2>
          <p className="text-xs text-[#E9E7E1]/75 mt-0.5">
            Generated deterministically from live shared branch &amp; network telemetry using rule thresholds and 3-day simple moving averages.
          </p>
        </div>
        <StatusBadge tone="gold">
          <Info className="w-3 h-3" /> Rule-Based + Moving Average (No Black-Box ML Claim)
        </StatusBadge>
      </div>

      {/* 6 Rule-based Insight Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {insights.map((ins) => {
          const Icon = ins.icon;
          return (
            <div key={ins.category} className="nexus-panel rounded-md p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between">
                  <StatusBadge tone={ins.tone}>{ins.category}</StatusBadge>
                  <Icon className="w-4 h-4 text-[#202329]/55" />
                </div>
                <h3 className="mt-2.5 text-sm font-bold text-[#202329]">{ins.title}</h3>
                <p className="mt-1 text-xs text-[#202329]/70 leading-relaxed">{ins.evidence}</p>
              </div>

              <div className="p-2.5 rounded bg-[#FAF8F3] border border-[#E2DDD3] text-xs">
                <div className="text-[10px] font-bold uppercase text-[#A91D2B] flex items-center gap-1">
                  <ArrowRight className="w-3 h-3" /> Recommended Action
                </div>
                <p className="mt-0.5 text-[#202329]/85">{ins.recommendation}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Simple Moving Average Demand Forecast Chart */}
      <div className="nexus-panel rounded-md p-4 lg:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-bold text-[#202329]">
              3-Day Simple Moving Average (SMA) Revenue Demand Estimate
            </h3>
            <p className="text-xs text-[#202329]/60">
              Estimated next-day demand ({formatINR(sma3)}) calculated from trailing 3-day historical revenue (Estimated — Demo Forecast)
            </p>
          </div>
          <StatusBadge tone="navy">Est. Next Day: {formatINR(sma3)}</StatusBadge>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={forecastData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E9E7E1" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => (v ? formatINR(v) : '—')} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="actual" name="Historical Sales (Actual Demo)" stroke="#182235" strokeWidth={2.5} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="forecast" name="Estimated Demand (SMA Forecast)" stroke="#A91D2B" strokeWidth={2.5} strokeDasharray="5 4" dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
