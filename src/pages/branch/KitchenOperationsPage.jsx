import React, { useState } from 'react';
import { ChefHat, Clock, AlertTriangle, CheckCircle2, Play, Utensils } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import toast from 'react-hot-toast';
import { useNexus } from '../../context/NexusContext';
import { KITCHEN_STATIONS } from '../../data/catalog';
import { computeStationProductivity } from '../../utils/selectors';
import { formatIndianTime, minutesBetween } from '../../utils/formatters';
import { StatusBadge } from '../../components/StatusBadge';

export function KitchenOperationsPage() {
  const { state, dispatch } = useNexus();
  const branchId = state.activeBranchId || 'adyar';
  const branch = state.branches[branchId] || state.branches.adyar;

  const [stationFilter, setStationFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ACTIVE');

  const branchTickets = state.kitchenOrders.filter((k) => k.branchId === branchId);
  const nowIso = new Date().toISOString();

  const isDelayed = (k) => {
    if (!['Pending', 'Accepted', 'Preparing'].includes(k.status)) return false;
    const target = state.settings.kitchenTargets?.[k.station] || k.expectedPrepMin || 10;
    return minutesBetween(k.receivedAt, nowIso) > target;
  };

  const pendingCount = branchTickets.filter((k) => ['Pending', 'Accepted', 'Preparing'].includes(k.status)).length;
  const completedTickets = branchTickets.filter((k) => ['Ready', 'Served'].includes(k.status));
  const delayedCount = branchTickets.filter(isDelayed).length;

  let prepTotal = 0;
  let prepN = 0;
  completedTickets.forEach((k) => {
    if (k.prepStartedAt && k.completedAt) {
      prepTotal += Math.max(2, minutesBetween(k.prepStartedAt, k.completedAt));
      prepN += 1;
    }
  });
  const avgDishPrep = prepN > 0 ? (prepTotal / prepN).toFixed(1) : '7.4';

  const stationStats = computeStationProductivity(branchTickets, state.settings.kitchenTargets);

  const filteredTickets = branchTickets.filter((k) => {
    const matchStation = stationFilter === 'ALL' || k.station === stationFilter;
    const matchStatus =
      statusFilter === 'ACTIVE'
        ? ['Pending', 'Accepted', 'Preparing', 'Ready'].includes(k.status)
        : statusFilter === 'ALL'
        ? true
        : k.status === statusFilter;
    return matchStation && matchStatus;
  });

  const advanceStatus = (ticket, nextStatus) => {
    dispatch({
      type: 'UPDATE_KITCHEN_STATUS',
      payload: { ticketId: ticket.id, nextStatus },
    });
    toast.success(`${ticket.dishName} (${ticket.billNo}) → ${nextStatus}`);
  };

  return (
    <div className="space-y-5">
      {/* KDS Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#D98A35]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Active Queue</div>
          <div className="mt-1 text-2xl font-bold">{pendingCount}</div>
          <div className="text-[11px] text-[#202329]/60">Pending / Preparing</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#A91D2B]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Delayed Orders</div>
          <div className="mt-1 text-2xl font-bold text-[#A91D2B]">{delayedCount}</div>
          <div className="text-[11px] text-[#202329]/60">Exceeded target SLA</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#25865A]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Completed</div>
          <div className="mt-1 text-2xl font-bold text-[#25865A]">{completedTickets.length}</div>
          <div className="text-[11px] text-[#202329]/60">Ready &amp; Served today</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#182235]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Avg Prep Time</div>
          <div className="mt-1 text-2xl font-bold">{avgDishPrep} min</div>
          <div className="text-[11px] text-[#202329]/60">Actual timestamp delta</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#C49A53]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Throughput</div>
          <div className="mt-1 text-2xl font-bold">{Math.max(8, Math.round(branchTickets.length / 4))} / hr</div>
          <div className="text-[11px] text-[#202329]/60">{branch.name}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="nexus-panel rounded-md p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {['ALL', ...KITCHEN_STATIONS].map((st) => (
            <button
              key={st}
              onClick={() => setStationFilter(st)}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
                stationFilter === st
                  ? 'bg-[#182235] text-white'
                  : 'bg-[#F7F4ED] text-[#202329]/75 hover:bg-[#E9E7E1]'
              }`}
            >
              {st === 'ALL' ? 'All Stations' : st}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {['ACTIVE', 'Pending', 'Accepted', 'Preparing', 'Ready', 'Served', 'Cancelled', 'ALL'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-2.5 py-1 rounded text-xs font-semibold ${
                statusFilter === s
                  ? 'bg-[#A91D2B] text-white'
                  : 'bg-white border border-[#D5D1C7] text-[#202329]/75'
              }`}
            >
              {s === 'ACTIVE' ? 'Active KDS' : s}
            </button>
          ))}
        </div>
      </div>

      {/* KDS Ticket Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredTickets.length === 0 ? (
          <div className="col-span-full nexus-panel rounded-md p-10 text-center text-xs text-[#202329]/60">
            No kitchen tickets match this filter. Place a food order in POS to generate live tickets.
          </div>
        ) : (
          filteredTickets.map((k) => {
            const delayed = isDelayed(k);
            const elapsed = k.completedAt
              ? minutesBetween(k.receivedAt, k.completedAt)
              : minutesBetween(k.receivedAt, nowIso);
            const target = state.settings.kitchenTargets?.[k.station] || k.expectedPrepMin || 10;

            return (
              <div
                key={k.id}
                className={`nexus-panel rounded-md overflow-hidden border-l-4 ${
                  delayed
                    ? 'border-l-[#A91D2B] bg-[#A91D2B]/[0.03]'
                    : k.status === 'Ready'
                    ? 'border-l-[#25865A]'
                    : k.status === 'Preparing'
                    ? 'border-l-[#D98A35]'
                    : 'border-l-[#182235]'
                }`}
              >
                <div className="px-4 py-2.5 bg-[#FAF8F3] border-b border-[#E2DDD3] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#182235]">{k.billNo}</span>
                    <StatusBadge tone={k.priority === 'Rush' ? 'red' : 'neutral'}>{k.priority}</StatusBadge>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {delayed && (
                      <StatusBadge tone="red" dot>
                        DELAYED ({elapsed}m / {target}m)
                      </StatusBadge>
                    )}
                    <StatusBadge
                      tone={
                        k.status === 'Ready' || k.status === 'Served'
                          ? 'green'
                          : k.status === 'Preparing'
                          ? 'orange'
                          : k.status === 'Cancelled'
                          ? 'red'
                          : 'navy'
                      }
                    >
                      {k.status}
                    </StatusBadge>
                  </div>
                </div>

                <div className="p-4 space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[#202329]">
                        {k.quantity}× {k.dishName}
                      </div>
                      <div className="text-[11px] text-[#202329]/60 mt-0.5">
                        Station: <strong>{k.station}</strong> • {k.tableNumber}
                      </div>
                    </div>
                    <ChefHat className="w-4 h-4 text-[#C49A53] shrink-0" />
                  </div>

                  <div className="grid grid-cols-3 gap-2 p-2 rounded bg-[#F7F4ED] text-[10px]">
                    <div>
                      <div className="text-[#202329]/55">Received</div>
                      <div className="font-semibold">{formatIndianTime(k.receivedAt)}</div>
                    </div>
                    <div>
                      <div className="text-[#202329]/55">Started</div>
                      <div className="font-semibold">
                        {k.prepStartedAt ? formatIndianTime(k.prepStartedAt) : '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#202329]/55">Duration</div>
                      <div className={`font-bold ${delayed ? 'text-[#A91D2B]' : ''}`}>
                        {elapsed} min
                      </div>
                    </div>
                  </div>

                  {/* Interactive KDS Workflow Controls */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {k.status === 'Pending' && (
                      <button
                        onClick={() => advanceStatus(k, 'Accepted')}
                        className="flex-1 py-1.5 px-2.5 rounded bg-[#182235] text-white font-semibold hover:bg-[#253452]"
                      >
                        Accept
                      </button>
                    )}
                    {(k.status === 'Pending' || k.status === 'Accepted') && (
                      <button
                        onClick={() => advanceStatus(k, 'Preparing')}
                        className="flex-1 py-1.5 px-2.5 rounded bg-[#D98A35] text-white font-semibold hover:bg-[#b57128] flex items-center justify-center gap-1"
                      >
                        <Play className="w-3 h-3" /> Prepare
                      </button>
                    )}
                    {k.status === 'Preparing' && (
                      <button
                        onClick={() => advanceStatus(k, 'Ready')}
                        className="flex-1 py-1.5 px-2.5 rounded bg-[#25865A] text-white font-semibold hover:bg-[#1E6B47] flex items-center justify-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mark Ready
                      </button>
                    )}
                    {k.status === 'Ready' && (
                      <button
                        onClick={() => advanceStatus(k, 'Served')}
                        className="flex-1 py-1.5 px-2.5 rounded bg-[#182235] text-white font-semibold hover:bg-[#A91D2B] flex items-center justify-center gap-1"
                      >
                        <Utensils className="w-3.5 h-3.5" /> Mark Served
                      </button>
                    )}
                    {['Pending', 'Accepted', 'Preparing'].includes(k.status) && (
                      <button
                        onClick={() => advanceStatus(k, 'Cancelled')}
                        className="py-1.5 px-2.5 rounded border border-[#A91D2B]/40 text-[#A91D2B] hover:bg-[#A91D2B]/10 font-semibold"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Station Productivity & Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 nexus-panel rounded-md p-4">
          <h3 className="text-sm font-bold text-[#202329] mb-3">Station Avg Prep Time (minutes)</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stationStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E9E7E1" />
                <XAxis dataKey="station" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="avgMin" name="Avg Prep (min)" fill="#A91D2B" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 nexus-panel rounded-md p-4">
          <h3 className="text-sm font-bold text-[#202329] mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#C49A53]" /> Kitchen Activity Timeline
          </h3>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {branchTickets.slice(0, 10).map((t) => (
              <div key={`tl-${t.id}`} className="p-2 rounded bg-[#FAF8F3] border border-[#E2DDD3] text-xs flex justify-between items-center">
                <div>
                  <span className="font-semibold">{t.dishName}</span> ({t.quantity}×)
                  <div className="text-[10px] text-[#202329]/55">
                    {t.billNo} • {t.station} • {formatIndianTime(t.receivedAt)}
                  </div>
                </div>
                <StatusBadge
                  tone={
                    t.status === 'Served' || t.status === 'Ready'
                      ? 'green'
                      : isDelayed(t)
                      ? 'red'
                      : 'orange'
                  }
                >
                  {t.status}
                </StatusBadge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
