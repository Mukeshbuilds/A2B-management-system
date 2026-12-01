import React, { useState } from 'react';
import { ArrowLeftRight, CheckCircle2, AlertCircle, History } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNexus } from '../../context/NexusContext';
import { BRANCH_DEFINITIONS } from '../../data/catalog';
import { formatIndianDateTime } from '../../utils/formatters';
import { StatusBadge } from '../../components/StatusBadge';

export function StockTransfersPage() {
  const { state, dispatch } = useNexus();
  const [fromBranchId, setFromBranchId] = useState('adyar');
  const [toBranchId, setToBranchId] = useState('tnagar');
  const [itemName, setItemName] = useState('Pure Cow Ghee');
  const [quantity, setQuantity] = useState('5');
  const [note, setNote] = useState('Inter-branch demand balancing (DEMO)');

  const srcBranch = state.branches[fromBranchId];
  const dstBranch = state.branches[toBranchId];
  const srcItem = srcBranch?.inventory.find((i) => i.name === itemName);
  const dstItem = dstBranch?.inventory.find((i) => i.name === itemName);

  const qtyNum = Number(quantity) || 0;
  const isSameBranch = fromBranchId === toBranchId;
  const hasInsufficientStock = !srcItem || qtyNum > srcItem.quantity || qtyNum <= 0;

  const handleTransfer = (e) => {
    e.preventDefault();
    if (isSameBranch) {
      toast.error('Source and destination branches must be different.');
      return;
    }
    if (!srcItem || qtyNum <= 0) {
      toast.error('Enter a valid positive transfer quantity.');
      return;
    }
    if (qtyNum > srcItem.quantity) {
      toast.error(`Insufficient stock at ${srcBranch.name}. Available: ${srcItem.quantity} ${srcItem.unit}`);
      return;
    }

    dispatch({
      type: 'EXECUTE_STOCK_TRANSFER',
      payload: {
        fromBranchId,
        toBranchId,
        itemName,
        quantity: qtyNum,
        note,
      },
    });
    toast.success(`Transferred ${qtyNum} ${srcItem.unit} of ${itemName} (${srcBranch.name} → ${dstBranch.name})`);
  };

  return (
    <div className="space-y-5">
      <div className="nexus-panel rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#202329]">
            Centralized Cross-Branch Stock Transfers
          </h2>
          <p className="text-xs text-[#202329]/60">
            Rebalance inventory across South India branches with live stock validation and negative-stock prevention (DEMO DATA)
          </p>
        </div>
        <StatusBadge tone="gold">DEMO CROSS-BRANCH LOGISTICS</StatusBadge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Transfer Workflow Form */}
        <form onSubmit={handleTransfer} className="lg:col-span-5 nexus-panel rounded-md p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#E2DDD3] pb-3">
            <ArrowLeftRight className="w-4 h-4 text-[#A91D2B]" />
            <h3 className="text-sm font-bold">Initiate Stock Transfer</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase text-[#202329]/70 mb-1">
                Source Branch
              </label>
              <select
                value={fromBranchId}
                onChange={(e) => setFromBranchId(e.target.value)}
                className="w-full px-3 py-2 rounded border border-[#D5D1C7] text-xs font-semibold bg-white"
              >
                {BRANCH_DEFINITIONS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.city})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase text-[#202329]/70 mb-1">
                Destination Branch
              </label>
              <select
                value={toBranchId}
                onChange={(e) => setToBranchId(e.target.value)}
                className="w-full px-3 py-2 rounded border border-[#D5D1C7] text-xs font-semibold bg-white"
              >
                {BRANCH_DEFINITIONS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.city})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#202329]/70 mb-1">
              Inventory Item
            </label>
            <select
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              className="w-full px-3 py-2 rounded border border-[#D5D1C7] text-xs font-semibold bg-white"
            >
              {srcBranch?.inventory.map((i) => (
                <option key={i.id} value={i.name}>
                  {i.name} (Avail: {i.quantity} {i.unit})
                </option>
              ))}
            </select>
          </div>

          {/* Live Stock Preview Box */}
          <div className="p-3 rounded bg-[#FAF8F3] border border-[#E2DDD3] grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="text-[10px] uppercase text-[#202329]/55 font-semibold">
                {srcBranch?.name} Stock
              </div>
              <div className="text-sm font-bold text-[#202329] mt-0.5">
                {srcItem ? `${srcItem.quantity} ${srcItem.unit}` : '0'}
              </div>
              {qtyNum > 0 && srcItem && (
                <div className="text-[11px] text-[#A91D2B]">
                  After transfer: {(srcItem.quantity - qtyNum).toFixed(2)} {srcItem.unit}
                </div>
              )}
            </div>
            <div>
              <div className="text-[10px] uppercase text-[#202329]/55 font-semibold">
                {dstBranch?.name} Stock
              </div>
              <div className="text-sm font-bold text-[#202329] mt-0.5">
                {dstItem ? `${dstItem.quantity} ${dstItem.unit}` : '0'}
              </div>
              {qtyNum > 0 && dstItem && (
                <div className="text-[11px] text-[#25865A]">
                  After transfer: {(dstItem.quantity + qtyNum).toFixed(2)} {dstItem.unit}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#202329]/70 mb-1">
              Transfer Quantity ({srcItem?.unit || 'units'})
            </label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full px-3 py-2 rounded border border-[#D5D1C7] text-sm font-semibold tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase text-[#202329]/70 mb-1">
              Transfer Reference / Note
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 rounded border border-[#D5D1C7] text-xs"
            />
          </div>

          {(isSameBranch || hasInsufficientStock) && (
            <div className="p-2.5 rounded bg-[#A91D2B]/10 border border-[#A91D2B]/30 text-xs text-[#8C1521] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                {isSameBranch
                  ? 'Select two different branches to transfer.'
                  : 'Quantity exceeds available source stock or is invalid.'}
              </span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSameBranch || hasInsufficientStock}
            className="w-full py-2.5 px-4 rounded bg-[#A91D2B] hover:bg-[#781724] disabled:bg-[#D5D1C7] text-white text-xs font-bold flex items-center justify-center gap-2 transition"
          >
            <CheckCircle2 className="w-4 h-4" />
            Confirm Cross-Branch Transfer
          </button>
        </form>

        {/* Transfer History Table */}
        <div className="lg:col-span-7 nexus-panel rounded-md overflow-hidden">
          <div className="px-4 py-3 bg-[#FAF8F3] border-b border-[#E2DDD3] flex items-center gap-2">
            <History className="w-4 h-4 text-[#182235]" />
            <h3 className="text-sm font-bold text-[#202329]">
              Transfer Audit History ({state.stockTransfers.length} Records)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F7F4ED] text-[10px] uppercase tracking-wider text-[#202329]/70 border-b border-[#E2DDD3]">
                <tr>
                  <th className="py-2.5 px-3 text-left">ID &amp; Time</th>
                  <th className="py-2.5 px-3 text-left">Route</th>
                  <th className="py-2.5 px-3 text-left">Item &amp; Qty</th>
                  <th className="py-2.5 px-3 text-left">Initiated By</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E7E1]">
                {state.stockTransfers.map((tr) => (
                  <tr key={tr.id} className="hover:bg-[#FAF8F3]">
                    <td className="py-2.5 px-3">
                      <div className="font-mono font-bold text-[#182235]">{tr.id}</div>
                      <div className="text-[10px] text-[#202329]/55">
                        {formatIndianDateTime(tr.timestamp)}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold">
                        {state.branches[tr.fromBranchId]?.name} → {state.branches[tr.toBranchId]?.name}
                      </div>
                      <div className="text-[10px] text-[#202329]/55">{tr.note}</div>
                    </td>
                    <td className="py-2.5 px-3 font-semibold">
                      {tr.itemName}
                      <div className="text-[11px] text-[#A91D2B]">
                        {tr.quantity} {tr.unit}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-[#202329]/75">{tr.initiatedBy}</td>
                    <td className="py-2.5 px-3 text-center">
                      <StatusBadge tone="green">{tr.status}</StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
