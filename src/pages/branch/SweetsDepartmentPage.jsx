import React, { useState } from 'react';
import { Scale, Plus, AlertTriangle, Trash2, TrendingUp } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNexus } from '../../context/NexusContext';
import { formatINR, formatWeight, getExpiryStatus } from '../../utils/formatters';
import { StatusBadge } from '../../components/StatusBadge';

export function SweetsDepartmentPage() {
  const { state, dispatch } = useNexus();
  const branchId = state.activeBranchId || 'adyar';
  const branch = state.branches[branchId] || state.branches.adyar;

  const [selectedSweetId, setSelectedSweetId] = useState(branch.sweets[0]?.id);
  const [newBatchQty, setNewBatchQty] = useState('10');
  const [newBatchExpiry, setNewBatchExpiry] = useState(
    new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10)
  );

  const sweets = branch.sweets;
  const totalDeptRev = sweets.reduce((s, sw) => s + sw.soldKg * sw.pricePerKg, 0);
  const totalSoldKg = sweets.reduce((s, sw) => s + sw.soldKg, 0);
  const bestSeller = [...sweets].sort((a, b) => b.soldKg * b.pricePerKg - a.soldKg * a.pricePerKg)[0];

  const handleAddBatch = (e) => {
    e.preventDefault();
    const qty = Number(newBatchQty);
    if (!selectedSweetId || qty <= 0) {
      toast.error('Enter valid batch quantity in kg.');
      return;
    }
    const batchNo = `SW-${branch.code.slice(-2)}-${Date.now().toString().slice(-4)}`;
    dispatch({
      type: 'ADD_SWEETS_BATCH',
      payload: {
        branchId,
        sweetId: selectedSweetId,
        batchNo,
        qtyKg: qty,
        productionDate: new Date().toISOString().slice(0, 10),
        expiryDate: newBatchExpiry,
      },
    });
    toast.success(`Added FEFO Batch ${batchNo} (+${qty} kg)`);
  };

  const handleLogWastage = (sweetId, batchNo, maxKg) => {
    const wastageQty = Math.min(maxKg, 0.5);
    if (wastageQty <= 0) return;
    dispatch({
      type: 'RECORD_SWEETS_WASTAGE',
      payload: { branchId, sweetId, batchNo, qtyKg: wastageQty },
    });
    toast.success(`Logged ${wastageQty} kg wastage/disposal from batch ${batchNo}`);
  };

  return (
    <div className="space-y-5">
      {/* KPI Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#A91D2B]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Sweets Dept Revenue</div>
          <div className="mt-1 text-xl font-bold">{formatINR(totalDeptRev)}</div>
          <div className="text-[11px] text-[#202329]/60">{totalSoldKg.toFixed(1)} kg sold</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#C49A53]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Best-Selling Sweet</div>
          <div className="mt-1 text-xl font-bold truncate">{bestSeller?.name}</div>
          <div className="text-[11px] text-[#25865A] font-semibold">
            {bestSeller?.soldKg.toFixed(1)} kg ({formatINR(bestSeller?.soldKg * bestSeller?.pricePerKg)})
          </div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#25865A]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Active SKU Catalogue</div>
          <div className="mt-1 text-xl font-bold">{sweets.length} Varieties</div>
          <div className="text-[11px] text-[#202329]/60">FEFO (First Expiry, First Out)</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#D98A35]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Total Wastage</div>
          <div className="mt-1 text-xl font-bold text-[#A91D2B]">
            {sweets.reduce((s, sw) => s + sw.wastageKg, 0).toFixed(2)} kg
          </div>
          <div className="text-[11px] text-[#202329]/60">Expired batches auto-blocked in POS</div>
        </div>
      </div>

      {/* Add Fresh Production Batch Form */}
      <form onSubmit={handleAddBatch} className="nexus-panel rounded-md p-4 flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[180px]">
          <label className="block text-[10px] font-bold uppercase text-[#202329]/65 mb-1">
            Select Sweet Product
          </label>
          <select
            value={selectedSweetId}
            onChange={(e) => setSelectedSweetId(e.target.value)}
            className="w-full px-3 py-2 rounded border border-[#D5D1C7] text-xs font-semibold bg-white"
          >
            {sweets.map((sw) => (
              <option key={sw.id} value={sw.id}>
                {sw.id} — {sw.name} (₹{sw.pricePerKg}/kg)
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase text-[#202329]/65 mb-1">
            Production Qty (kg)
          </label>
          <input
            type="number"
            step="0.5"
            min="0.5"
            value={newBatchQty}
            onChange={(e) => setNewBatchQty(e.target.value)}
            className="w-32 px-3 py-2 rounded border border-[#D5D1C7] text-xs font-semibold"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase text-[#202329]/65 mb-1">
            Expiry Date
          </label>
          <input
            type="date"
            value={newBatchExpiry}
            onChange={(e) => setNewBatchExpiry(e.target.value)}
            className="px-3 py-2 rounded border border-[#D5D1C7] text-xs font-semibold"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded bg-[#A91D2B] hover:bg-[#781724] text-white text-xs font-bold flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          Add FEFO Production Batch
        </button>
      </form>

      {/* Sweets FEFO Catalogue Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {sweets.map((sw) => {
          const sortedBatches = [...sw.batches].sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
          const sellableKg = sortedBatches.reduce(
            (acc, b) => acc + (getExpiryStatus(b.expiryDate) !== 'expired' ? b.qtyKg : 0),
            0
          );
          const isLow = sellableKg < 6;

          return (
            <div key={sw.id} className="nexus-panel rounded-md overflow-hidden">
              <div className="px-4 py-3 bg-[#FAF8F3] border-b border-[#E2DDD3] flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-[#202329]/55">{sw.id}</span>
                    <span className="text-sm font-bold text-[#202329]">{sw.name}</span>
                  </div>
                  <div className="text-[11px] text-[#202329]/60">
                    {sw.category} • Cost ₹{sw.costPerKg}/kg
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-[#A91D2B]">₹{sw.pricePerKg}/kg</div>
                  {isLow && <StatusBadge tone="orange">Low Stock</StatusBadge>}
                </div>
              </div>

              <div className="p-4 space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-2 text-center bg-[#F7F4ED] p-2 rounded">
                  <div>
                    <div className="text-[10px] text-[#202329]/55">Fresh Stock</div>
                    <div className="font-bold text-[#25865A]">{formatWeight(sellableKg)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#202329]/55">Sold Today</div>
                    <div className="font-bold">{formatWeight(sw.soldKg)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#202329]/55">Revenue</div>
                    <div className="font-bold">{formatINR(sw.soldKg * sw.pricePerKg)}</div>
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-bold uppercase text-[#202329]/60 mb-1.5 flex items-center gap-1">
                    <Scale className="w-3 h-3" /> FEFO Batch Queue
                  </div>
                  <div className="space-y-1.5">
                    {sortedBatches.map((bt) => {
                      const est = getExpiryStatus(bt.expiryDate);
                      return (
                        <div
                          key={bt.batchNo}
                          className={`p-2 rounded border flex items-center justify-between gap-2 ${
                            est === 'expired'
                              ? 'bg-[#A91D2B]/10 border-[#A91D2B]/35'
                              : est === 'expiring_soon'
                              ? 'bg-[#D98A35]/10 border-[#D98A35]/35'
                              : 'bg-white border-[#E2DDD3]'
                          }`}
                        >
                          <div>
                            <div className="font-mono font-bold text-[11px]">{bt.batchNo}</div>
                            <div className="text-[10px] text-[#202329]/65">
                              Mfg: {bt.productionDate} • Exp: {bt.expiryDate}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold tabular-nums">{bt.qtyKg} kg</span>
                            {est === 'expired' ? (
                              <StatusBadge tone="red">
                                <AlertTriangle className="w-3 h-3" /> Blocked
                              </StatusBadge>
                            ) : est === 'expiring_soon' ? (
                              <StatusBadge tone="orange">Sell 1st</StatusBadge>
                            ) : (
                              <StatusBadge tone="green">Fresh</StatusBadge>
                            )}
                            {bt.qtyKg > 0 && (
                              <button
                                onClick={() => handleLogWastage(sw.id, bt.batchNo, bt.qtyKg)}
                                title="Log 0.5 kg wastage / discard"
                                className="p-1 rounded hover:bg-[#A91D2B]/15 text-[#A91D2B]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
