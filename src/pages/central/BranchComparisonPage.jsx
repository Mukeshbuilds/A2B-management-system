import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Award, Clock, Users, AlertTriangle, TrendingUp, ArrowUpRight } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import { computeNetworkMetrics } from '../../utils/selectors';
import { formatINR } from '../../utils/formatters';
import { STATES_LIST } from '../../data/catalog';
import { HealthBadge } from '../../components/StatusBadge';

export function BranchComparisonPage() {
  const { state, dispatch } = useNexus();
  const navigate = useNavigate();
  const [stateFilter, setStateFilter] = useState('ALL');

  const scopeOverride = stateFilter === 'ALL' ? 'ALL' : `STATE:${stateFilter}`;
  const network = computeNetworkMetrics(state, scopeOverride);
  const { branchMetrics, highlights } = network;

  const openBranch = (id) => {
    dispatch({ type: 'SELECT_BRANCH', payload: id });
    navigate('/branch');
  };

  return (
    <div className="space-y-5">
      {/* Header & State Filter */}
      <div className="nexus-panel rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#202329]">
            Multi-Branch Performance Comparison
          </h2>
          <p className="text-xs text-[#202329]/60">
            Compare revenue, customer traffic, department split, kitchen speed, inventory efficiency, and wastage across states
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setStateFilter('ALL')}
            className={`px-2.5 py-1 rounded text-xs font-semibold ${
              stateFilter === 'ALL' ? 'bg-[#182235] text-white' : 'bg-[#F7F4ED] text-[#202329]/75'
            }`}
          >
            All States
          </button>
          {STATES_LIST.map((st) => (
            <button
              key={st}
              onClick={() => setStateFilter(st)}
              className={`px-2.5 py-1 rounded text-xs font-semibold ${
                stateFilter === st ? 'bg-[#A91D2B] text-white' : 'bg-[#F7F4ED] text-[#202329]/75'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* 5 Highlights Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="nexus-panel rounded-md p-3.5 border-l-4 border-l-[#A91D2B]">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#202329]/60">
            <Award className="w-3.5 h-3.5 text-[#A91D2B]" /> Highest Revenue
          </div>
          <div className="mt-1.5 text-sm font-bold">{highlights.highestRevenueBranch?.name}</div>
          <div className="text-xs text-[#25865A] font-semibold">
            {formatINR(highlights.highestRevenueBranch?.revenue)}
          </div>
        </div>

        <div className="nexus-panel rounded-md p-3.5 border-l-4 border-l-[#C49A53]">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#202329]/60">
            <Users className="w-3.5 h-3.5 text-[#C49A53]" /> Highest Traffic
          </div>
          <div className="mt-1.5 text-sm font-bold">{highlights.highestTrafficBranch?.name}</div>
          <div className="text-xs text-[#202329]/70 font-semibold">
            {highlights.highestTrafficBranch?.customersServed} customers
          </div>
        </div>

        <div className="nexus-panel rounded-md p-3.5 border-l-4 border-l-[#182235]">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#202329]/60">
            <TrendingUp className="w-3.5 h-3.5 text-[#182235]" /> Best Department
          </div>
          <div className="mt-1.5 text-sm font-bold">{highlights.bestDepartment}</div>
          <div className="text-xs text-[#202329]/70">
            Food {formatINR(network.totals.foodRevenue, true)} vs Sweets {formatINR(network.totals.sweetsRevenue, true)}
          </div>
        </div>

        <div className="nexus-panel rounded-md p-3.5 border-l-4 border-l-[#25865A]">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#202329]/60">
            <Clock className="w-3.5 h-3.5 text-[#25865A]" /> Fastest Kitchen Prep
          </div>
          <div className="mt-1.5 text-sm font-bold">{highlights.lowestPrepBranch?.name}</div>
          <div className="text-xs text-[#25865A] font-semibold">
            {highlights.lowestPrepBranch?.avgPrepTimeMin} min avg
          </div>
        </div>

        <div className="nexus-panel rounded-md p-3.5 border-l-4 border-l-[#D98A35]">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#202329]/60">
            <AlertTriangle className="w-3.5 h-3.5 text-[#D98A35]" /> Critical Inventory Alerts
          </div>
          <div className="mt-1.5 text-sm font-bold">{highlights.criticalInventoryBranch?.name}</div>
          <div className="text-xs text-[#A91D2B] font-semibold">
            {highlights.criticalInventoryBranch?.criticalAlertsCount} critical / {highlights.criticalInventoryBranch?.lowStockCount} low stock
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="nexus-panel rounded-md p-4">
          <h3 className="text-sm font-bold text-[#202329]">Revenue by Branch (Food vs Sweets)</h3>
          <div className="h-64 mt-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchMetrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E9E7E1" />
                <XAxis dataKey="city" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="foodRevenue" name="Food Dept" fill="#A91D2B" radius={[3, 3, 0, 0]} />
                <Bar dataKey="sweetsRevenue" name="Sweets Dept" fill="#C49A53" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="nexus-panel rounded-md p-4">
          <h3 className="text-sm font-bold text-[#202329]">
            Orders, Customer Traffic &amp; Inventory Efficiency
          </h3>
          <div className="h-64 mt-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchMetrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E9E7E1" />
                <XAxis dataKey="city" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="orderCount" name="Orders" fill="#182235" radius={[3, 3, 0, 0]} />
                <Bar dataKey="customersServed" name="Customers" fill="#25865A" radius={[3, 3, 0, 0]} />
                <Bar dataKey="inventoryEfficiency" name="Inv Efficiency %" fill="#D98A35" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Full Comparison Matrix Table */}
      <div className="nexus-panel rounded-md overflow-hidden">
        <div className="px-4 py-3 bg-[#FAF8F3] border-b border-[#E2DDD3]">
          <h3 className="text-sm font-bold text-[#202329]">Complete Multi-Metric Branch Matrix</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F7F4ED] text-[10px] uppercase tracking-wider text-[#202329]/70 border-b border-[#E2DDD3]">
              <tr>
                <th className="py-2.5 px-3 text-left">Branch</th>
                <th className="py-2.5 px-3 text-right">Total Rev</th>
                <th className="py-2.5 px-3 text-right">Food Rev</th>
                <th className="py-2.5 px-3 text-right">Sweets Rev</th>
                <th className="py-2.5 px-3 text-right">Orders</th>
                <th className="py-2.5 px-3 text-right">Traffic</th>
                <th className="py-2.5 px-3 text-right">Attendance</th>
                <th className="py-2.5 px-3 text-right">Prep Time</th>
                <th className="py-2.5 px-3 text-right">Inv Efficiency</th>
                <th className="py-2.5 px-3 text-right">Wastage</th>
                <th className="py-2.5 px-3 text-center">Health</th>
                <th className="py-2.5 px-3 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9E7E1]">
              {branchMetrics.map((m) => (
                <tr key={m.branchId} className="hover:bg-[#FAF8F3]">
                  <td className="py-2.5 px-3 font-bold">
                    {m.name}
                    <div className="text-[10px] font-normal text-[#202329]/55">{m.state}</div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold tabular-nums">{formatINR(m.revenue)}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{formatINR(m.foodRevenue)}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{formatINR(m.sweetsRevenue)}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{m.orderCount}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{m.customersServed}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{m.attendancePct}%</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{m.avgPrepTimeMin}m</td>
                  <td className="py-2.5 px-3 text-right font-semibold text-[#25865A] tabular-nums">
                    {m.inventoryEfficiency}%
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#A91D2B] tabular-nums">
                    {formatINR(m.totalWastageValue)}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <HealthBadge health={m.operationalHealth} />
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      onClick={() => openBranch(m.branchId)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#182235] text-white text-[11px] font-semibold hover:bg-[#A91D2B] transition"
                    >
                      Open <ArrowUpRight className="w-3 h-3" />
                    </button>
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
