import React, { useState } from 'react';
import { UtensilsCrossed, Users, Clock, RefreshCw, Sparkles, ArrowRightLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNexus } from '../../context/NexusContext';
import { formatIndianTime, minutesBetween } from '../../utils/formatters';
import { StatusBadge } from '../../components/StatusBadge';

export function TableManagementPage() {
  const { state, dispatch } = useNexus();
  const branchId = state.activeBranchId || 'adyar';
  const branch = state.branches[branchId] || state.branches.adyar;

  const [selectedTableId, setSelectedTableId] = useState(branch.tables[0]?.id);
  const [guestCountInput, setGuestCountInput] = useState(4);
  const [reassignTargetId, setReassignTargetId] = useState('');

  const tables = branch.tables;
  const selectedTable = tables.find((t) => t.id === selectedTableId) || tables[0];

  const availableTables = tables.filter((t) => t.status === 'Available');
  const occupiedCount = tables.filter((t) => t.status === 'Occupied').length;
  const occupancyPct = Math.round((occupiedCount / tables.length) * 100);
  const completedDineIn = state.orders.filter((o) => o.branchId === branchId && o.tableId).length;
  const turnoverRate = (completedDineIn / tables.length).toFixed(2);

  const statusColors = (status) => {
    switch (status) {
      case 'Available':
        return 'bg-[#25865A]/10 border-[#25865A]/45 text-[#1E6B47]';
      case 'Occupied':
        return 'bg-[#A91D2B]/12 border-[#A91D2B]/50 text-[#781724]';
      case 'Reserved':
        return 'bg-[#C49A53]/18 border-[#C49A53]/60 text-[#7A5618]';
      case 'Cleaning':
        return 'bg-[#D98A35]/15 border-[#D98A35]/50 text-[#9B5A12]';
      default:
        return 'bg-white border-[#E2DDD3]';
    }
  };

  const updateStatus = (status) => {
    if (!selectedTable) return;
    if (status === 'Occupied' && selectedTable.status === 'Occupied') {
      toast.error(`${selectedTable.tableNumber} is already occupied (Double allocation prevented).`);
      return;
    }
    dispatch({
      type: 'UPDATE_TABLE_STATUS',
      payload: {
        branchId,
        tableId: selectedTable.id,
        status,
        customerCount: Number(guestCountInput) || selectedTable.capacity,
      },
    });
    toast.success(`${selectedTable.tableNumber} marked as ${status}`);
  };

  const handleReassign = () => {
    if (!selectedTable || !reassignTargetId) return;
    dispatch({
      type: 'UPDATE_TABLE_STATUS',
      payload: {
        branchId,
        tableId: selectedTable.id,
        reassignToTableId: reassignTargetId,
      },
    });
    setSelectedTableId(reassignTargetId);
    setReassignTargetId('');
    toast.success('Guests reassigned to new table');
  };

  return (
    <div className="space-y-5">
      {/* Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="nexus-panel rounded-md p-3.5">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Available</div>
          <div className="mt-1 text-2xl font-bold text-[#25865A]">{availableTables.length}</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Occupied</div>
          <div className="mt-1 text-2xl font-bold text-[#A91D2B]">{occupiedCount}</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Reserved</div>
          <div className="mt-1 text-2xl font-bold text-[#96702E]">
            {tables.filter((t) => t.status === 'Reserved').length}
          </div>
        </div>
        <div className="nexus-panel rounded-md p-3.5">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Occupancy</div>
          <div className="mt-1 text-2xl font-bold text-[#182235]">{occupancyPct}%</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Table Turnover</div>
          <div className="mt-1 text-2xl font-bold text-[#182235]">{turnoverRate}×</div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* 15-Table Interactive Floor Plan */}
        <div className="xl:col-span-8 nexus-panel rounded-md p-4 lg:p-5 bg-[#FAF8F3]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#202329]">
                Interactive Dining Floor Layout — {branch.name} (15 Tables)
              </h3>
              <p className="text-[11px] text-[#202329]/60">
                Synchronized live with Queue Allocation, POS Dine-in Billing &amp; 3D Virtual Branch
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#25865A]" /> Available</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#A91D2B]" /> Occupied</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#C49A53]" /> Reserved</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#D98A35]" /> Cleaning</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {tables.map((t) => {
              const isSelected = selectedTable?.id === t.id;
              const duration = t.arrivalTime ? minutesBetween(t.arrivalTime) : 0;
              return (
                <button
                  key={t.id}
                  onClick={() => setSelectedTableId(t.id)}
                  className={`text-left p-3 rounded-md border-2 transition-all ${statusColors(
                    t.status
                  )} ${isSelected ? 'ring-2 ring-[#182235] shadow-md scale-[1.01]' : 'hover:shadow-sm'}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-sm">{t.tableNumber}</span>
                    <span className="text-[10px] font-semibold uppercase">{t.capacity}P</span>
                  </div>
                  <div className="text-[10px] opacity-75 mt-0.5 truncate">{t.zone}</div>
                  <div className="mt-2.5 text-xs font-bold">{t.status}</div>
                  {t.status === 'Occupied' ? (
                    <div className="mt-1 text-[10px] flex items-center justify-between">
                      <span>{t.customerCount} guests</span>
                      <span>{duration}m</span>
                    </div>
                  ) : (
                    <div className="mt-1 text-[10px] opacity-70">Ready</div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Table Control Inspector */}
        <div className="xl:col-span-4">
          {selectedTable && (
            <div className="nexus-panel rounded-md overflow-hidden">
              <div className="px-4 py-3 bg-[#182235] text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UtensilsCrossed className="w-4 h-4 text-[#C49A53]" />
                  <span className="font-bold text-sm">
                    {selectedTable.tableNumber} Control
                  </span>
                </div>
                <StatusBadge
                  tone={
                    selectedTable.status === 'Available'
                      ? 'green'
                      : selectedTable.status === 'Occupied'
                      ? 'red'
                      : selectedTable.status === 'Reserved'
                      ? 'gold'
                      : 'orange'
                  }
                >
                  {selectedTable.status}
                </StatusBadge>
              </div>

              <div className="p-4 space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-2.5 bg-[#FAF8F3] p-3 rounded border border-[#E2DDD3]">
                  <div>
                    <div className="text-[10px] uppercase text-[#202329]/55">Zone</div>
                    <div className="font-bold">{selectedTable.zone}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-[#202329]/55">Capacity</div>
                    <div className="font-bold">{selectedTable.capacity} Seats</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-[#202329]/55">Guests Seated</div>
                    <div className="font-bold flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> {selectedTable.customerCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-[#202329]/55">Dining Duration</div>
                    <div className="font-bold flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />{' '}
                      {selectedTable.arrivalTime ? `${minutesBetween(selectedTable.arrivalTime)} min` : '—'}
                    </div>
                  </div>
                </div>

                {selectedTable.arrivalTime && (
                  <div className="text-[11px] text-[#202329]/70">
                    Session: <strong className="font-mono">{selectedTable.sessionId}</strong> • Arrival:{' '}
                    {formatIndianTime(selectedTable.arrivalTime)}
                    {selectedTable.activeOrderId && (
                      <div>Active Order: <strong className="font-mono">{selectedTable.activeOrderId}</strong></div>
                    )}
                  </div>
                )}

                {selectedTable.status === 'Available' && (
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-[#202329]/65 mb-1">
                      Party Size to Allocate
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={selectedTable.capacity}
                      value={guestCountInput}
                      onChange={(e) => setGuestCountInput(e.target.value)}
                      className="w-full px-3 py-1.5 rounded border border-[#D5D1C7] font-semibold"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => updateStatus('Occupied')}
                    disabled={selectedTable.status === 'Occupied'}
                    className="py-2 px-3 rounded bg-[#A91D2B] hover:bg-[#781724] disabled:bg-[#D5D1C7] text-white font-semibold"
                  >
                    Allocate Table
                  </button>
                  <button
                    onClick={() => updateStatus('Available')}
                    className="py-2 px-3 rounded bg-[#25865A] hover:bg-[#1E6B47] text-white font-semibold"
                  >
                    Release (Available)
                  </button>
                  <button
                    onClick={() => updateStatus('Reserved')}
                    disabled={selectedTable.status === 'Occupied'}
                    className="py-2 px-3 rounded border border-[#C49A53] text-[#7A5618] hover:bg-[#C49A53]/15 font-semibold disabled:opacity-45"
                  >
                    Reserve
                  </button>
                  <button
                    onClick={() => updateStatus('Cleaning')}
                    className="py-2 px-3 rounded border border-[#D98A35] text-[#9B5A12] hover:bg-[#D98A35]/15 font-semibold flex items-center justify-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Mark Cleaning
                  </button>
                </div>

                {selectedTable.status === 'Occupied' && availableTables.length > 0 && (
                  <div className="pt-3 border-t border-[#E2DDD3] space-y-2">
                    <label className="block text-[11px] font-semibold uppercase text-[#202329]/65">
                      Reassign Guests to Available Table
                    </label>
                    <div className="flex gap-2">
                      <select
                        value={reassignTargetId}
                        onChange={(e) => setReassignTargetId(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 rounded border border-[#D5D1C7] bg-white"
                      >
                        <option value="">Choose target table...</option>
                        {availableTables.map((av) => (
                          <option key={av.id} value={av.id}>
                            {av.tableNumber} ({av.capacity} seats • {av.zone})
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={handleReassign}
                        disabled={!reassignTargetId}
                        className="px-3 py-1.5 rounded bg-[#182235] text-white font-semibold disabled:opacity-45 flex items-center gap-1"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" /> Move
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
