import React, { useState } from 'react';
import { Users, Clock, UserPlus, CheckCircle2, Sparkles } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import toast from 'react-hot-toast';
import { useNexus } from '../../context/NexusContext';
import { computeHourlyTraffic } from '../../utils/selectors';
import { formatIndianTime, minutesBetween } from '../../utils/formatters';
import { StatusBadge } from '../../components/StatusBadge';

export function QueueManagementPage() {
  const { state, dispatch } = useNexus();
  const branchId = state.activeBranchId || 'adyar';
  const branch = state.branches[branchId] || state.branches.adyar;

  const [groupSize, setGroupSize] = useState(4);
  const [preference, setPreference] = useState('Main Dining');

  const branchQueue = state.queue.filter((q) => q.branchId === branchId);
  const waitingQueue = branchQueue.filter((q) => q.status === 'Waiting');
  const recentSeated = branchQueue.filter((q) => q.status !== 'Waiting').slice(0, 8);
  const availableTables = branch.tables.filter((t) => t.status === 'Available');

  const avgWaitMins =
    waitingQueue.length > 0
      ? Math.round(
          waitingQueue.reduce((s, q) => s + minutesBetween(q.arrivalTime), 0) / waitingQueue.length
        )
      : 0;

  const estimatedDelay = Math.max(4, waitingQueue.length * 6 - availableTables.length * 2);

  const recommendTable = (size, pref) => {
    const fitting = availableTables
      .filter((t) => t.capacity >= size)
      .sort((a, b) => {
        const aPref = a.zone === pref ? 0 : 1;
        const bPref = b.zone === pref ? 0 : 1;
        if (aPref !== bPref) return aPref - bPref;
        return a.capacity - b.capacity;
      });
    return fitting[0] || null;
  };

  const handleRegisterGroup = (e) => {
    e.preventDefault();
    dispatch({
      type: 'ADD_QUEUE_CUSTOMER',
      payload: { branchId, groupSize: Number(groupSize), preference },
    });
    toast.success(`Anonymous guest session queued (Party of ${groupSize})`);
  };

  const handleSeatCustomer = (q, table) => {
    if (!table) {
      toast.error('No available table fits this party size right now.');
      return;
    }
    dispatch({
      type: 'ALLOCATE_TABLE_FROM_QUEUE',
      payload: { queueId: q.id, tableId: table.id, branchId },
    });
    toast.success(`Seated ${q.sessionId} at ${table.tableNumber}`);
  };

  const branchOrders = state.orders.filter((o) => o.branchId === branchId);
  const hourlyTraffic = computeHourlyTraffic(branchOrders);
  const peakBuckets = [
    { window: 'Morning (07–11)', count: hourlyTraffic.filter((h) => h.hour >= 7 && h.hour < 11).reduce((s, h) => s + h.customers, 0) },
    { window: 'Lunch (12–15)', count: hourlyTraffic.filter((h) => h.hour >= 12 && h.hour < 16).reduce((s, h) => s + h.customers, 0) },
    { window: 'Evening (16–18)', count: hourlyTraffic.filter((h) => h.hour >= 16 && h.hour < 19).reduce((s, h) => s + h.customers, 0) },
    { window: 'Dinner (19–22)', count: hourlyTraffic.filter((h) => h.hour >= 19 && h.hour <= 22).reduce((s, h) => s + h.customers, 0) },
  ];

  return (
    <div className="space-y-5">
      {/* Top KPI Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#A91D2B]">
          <div className="text-[11px] font-semibold uppercase text-[#202329]/60">Waiting Parties</div>
          <div className="mt-1 text-2xl font-bold">{waitingQueue.length}</div>
          <div className="text-[11px] text-[#202329]/60">
            {waitingQueue.reduce((s, q) => s + q.groupSize, 0)} guests total
          </div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#D98A35]">
          <div className="text-[11px] font-semibold uppercase text-[#202329]/60">Avg Wait Time</div>
          <div className="mt-1 text-2xl font-bold">{avgWaitMins} min</div>
          <div className="text-[11px] text-[#202329]/60">Live queue duration</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#182235]">
          <div className="text-[11px] font-semibold uppercase text-[#202329]/60">Estimated Delay</div>
          <div className="mt-1 text-2xl font-bold">{estimatedDelay} min</div>
          <div className="text-[11px] text-[#202329]/60">Based on free capacity</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#25865A]">
          <div className="text-[11px] font-semibold uppercase text-[#202329]/60">Available Tables</div>
          <div className="mt-1 text-2xl font-bold text-[#25865A]">{availableTables.length}</div>
          <div className="text-[11px] text-[#202329]/60">Ready for immediate seating</div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Register New Arrival + Active Queue */}
        <div className="xl:col-span-7 space-y-5">
          <form onSubmit={handleRegisterGroup} className="nexus-panel rounded-md p-4 flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase text-[#202329]/65 mb-1">
                Group Size
              </label>
              <select
                value={groupSize}
                onChange={(e) => setGroupSize(Number(e.target.value))}
                className="px-3 py-2 rounded border border-[#D5D1C7] text-xs font-semibold bg-white"
              >
                {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'Guest' : 'Guests'}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1 min-w-[160px]">
              <label className="block text-[11px] font-semibold uppercase text-[#202329]/65 mb-1">
                Zone Preference
              </label>
              <select
                value={preference}
                onChange={(e) => setPreference(e.target.value)}
                className="w-full px-3 py-2 rounded border border-[#D5D1C7] text-xs font-semibold bg-white"
              >
                <option value="Main Dining">Main Dining</option>
                <option value="Family Bay">Family Bay</option>
                <option value="Express Zone">Express Zone</option>
                <option value="Window Bay">Window Bay</option>
              </select>
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-[#A91D2B] hover:bg-[#781724] text-white text-xs font-bold flex items-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Register Arrival (Anonymous ID)
            </button>
          </form>

          <div className="nexus-panel rounded-md overflow-hidden">
            <div className="px-4 py-3 bg-[#FAF8F3] border-b border-[#E2DDD3] flex items-center justify-between">
              <h3 className="text-sm font-bold">Active Waiting Queue — {branch.name}</h3>
              <span className="text-[11px] text-[#202329]/60">Anonymous session tracking</span>
            </div>
            {waitingQueue.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#202329]/60">
                No waiting parties in queue. Walk-ins can be seated directly.
              </div>
            ) : (
              <div className="divide-y divide-[#E9E7E1]">
                {waitingQueue.map((q, idx) => {
                  const rec = recommendTable(q.groupSize, q.preference);
                  const waitMins = minutesBetween(q.arrivalTime);
                  return (
                    <div key={q.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-full bg-[#182235] text-white text-xs font-bold flex items-center justify-center">
                          #{idx + 1}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold font-mono">{q.sessionId}</span>
                            <StatusBadge tone="gold">
                              <Users className="w-3 h-3" /> {q.groupSize} Guests
                            </StatusBadge>
                          </div>
                          <div className="text-[11px] text-[#202329]/60 mt-0.5 flex items-center gap-2">
                            <span>Pref: {q.preference}</span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" /> Arrived {formatIndianTime(q.arrivalTime)} ({waitMins}m wait)
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {rec ? (
                          <button
                            onClick={() => handleSeatCustomer(q, rec)}
                            className="px-3 py-1.5 rounded bg-[#25865A] hover:bg-[#1E6B47] text-white text-xs font-semibold flex items-center gap-1.5"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            Allocate {rec.tableNumber} ({rec.capacity}-seat)
                          </button>
                        ) : (
                          <StatusBadge tone="orange">Waiting for {q.groupSize}+ seat table</StatusBadge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Peak Hour Analytics & Seated Log */}
        <div className="xl:col-span-5 space-y-5">
          <div className="nexus-panel rounded-md p-4">
            <h3 className="text-sm font-bold text-[#202329]">Peak Traffic Windows</h3>
            <p className="text-[11px] text-[#202329]/60 mb-3">
              Morning, Lunch, Evening &amp; Dinner customer load from branch orders
            </p>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={peakBuckets}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9E7E1" />
                  <XAxis dataKey="window" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Customers" fill="#A91D2B" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="nexus-panel rounded-md p-4">
            <h3 className="text-sm font-bold text-[#202329] mb-2.5">Recent Seating &amp; Departure Log</h3>
            {recentSeated.length === 0 ? (
              <p className="text-xs text-[#202329]/55">Allocate a waiting party to populate seating timestamps.</p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {recentSeated.map((s) => (
                  <div key={s.id} className="p-2.5 rounded bg-[#FAF8F3] border border-[#E2DDD3] text-xs flex justify-between items-center">
                    <div>
                      <span className="font-mono font-bold">{s.sessionId}</span> ({s.groupSize} guests)
                      <div className="text-[10px] text-[#202329]/60">
                        Seated: {formatIndianTime(s.seatedTime)} {s.departureTime ? `• Departed: ${formatIndianTime(s.departureTime)}` : ''}
                      </div>
                    </div>
                    <StatusBadge tone="green">
                      <CheckCircle2 className="w-3 h-3" /> {s.status}
                    </StatusBadge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
