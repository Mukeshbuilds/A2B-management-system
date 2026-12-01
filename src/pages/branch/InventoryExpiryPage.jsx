import React, { useState } from 'react';
import { PackageCheck, Plus, AlertTriangle, RefreshCw, History, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNexus } from '../../context/NexusContext';
import { formatINR, formatIndianDateTime, getExpiryStatus } from '../../utils/formatters';
import { StatusBadge } from '../../components/StatusBadge';

const INVENTORY_CATEGORIES = [
  'All',
  'Raw ingredients',
  'Dairy',
  'Vegetables',
  'Grains',
  'Oil and ghee',
  'Sweets',
  'Beverages',
  'Packaging',
  'Finished products',
];

export function InventoryExpiryPage() {
  const { state, dispatch } = useNexus();
  const branchId = state.activeBranchId || 'adyar';
  const branch = state.branches[branchId] || state.branches.adyar;

  const [catFilter, setCatFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const [newItem, setNewItem] = useState({
    name: '',
    category: 'Raw ingredients',
    quantity: 20,
    unit: 'kg',
    purchaseCost: 85,
    supplier: 'A2B Central Commissary',
    batch: `B-${Date.now().toString().slice(-4)}`,
    purchaseDate: new Date().toISOString().slice(0, 10),
    expiryDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    reorderLevel: 10,
    avgDailyConsumption: 5,
  });

  const inventory = branch.inventory;
  const filtered = inventory.filter(
    (i) =>
      (catFilter === 'All' || i.category === catFilter) &&
      i.name.toLowerCase().includes(search.toLowerCase())
  );

  const totalValuation = inventory.reduce((s, i) => s + i.quantity * i.purchaseCost, 0);
  const lowStockItems = inventory.filter((i) => i.quantity <= i.reorderLevel);
  const expiryItems = inventory.filter((i) => getExpiryStatus(i.expiryDate) !== 'healthy');

  const handleAdjust = (item, delta, mode = 'adjust') => {
    if (item.quantity + delta < 0) {
      toast.error('Cannot reduce stock below 0 (Negative inventory prevented).');
      return;
    }
    dispatch({
      type: 'UPDATE_INVENTORY',
      payload: {
        branchId,
        itemId: item.id,
        mode,
        deltaQty: delta,
        note: mode === 'wastage' ? 'Spoilage / Wastage logged' : delta > 0 ? 'Purchase Restock' : 'Kitchen Draw',
      },
    });
    toast.success(`${item.name}: ${delta > 0 ? '+' : ''}${delta} ${item.unit}`);
  };

  const handleAddNew = (e) => {
    e.preventDefault();
    if (!newItem.name.trim()) {
      toast.error('Item name is required.');
      return;
    }
    dispatch({
      type: 'UPDATE_INVENTORY',
      payload: {
        branchId,
        mode: 'add_new',
        newItem: {
          ...newItem,
          quantity: Number(newItem.quantity),
          purchaseCost: Number(newItem.purchaseCost),
          reorderLevel: Number(newItem.reorderLevel),
          avgDailyConsumption: Number(newItem.avgDailyConsumption),
        },
        note: 'Manual Purchase Entry',
      },
    });
    toast.success(`Added ${newItem.name} to ${branch.name} inventory`);
    setShowAddForm(false);
    setNewItem({ ...newItem, name: '' });
  };

  return (
    <div className="space-y-5">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#182235]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Inventory Valuation</div>
          <div className="mt-1 text-xl font-bold">{formatINR(totalValuation)}</div>
          <div className="text-[11px] text-[#202329]/60">{inventory.length} SKUs tracked</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#D98A35]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Low Stock Alerts</div>
          <div className="mt-1 text-xl font-bold text-[#D98A35]">{lowStockItems.length}</div>
          <div className="text-[11px] text-[#202329]/60">Below reorder level</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#A91D2B]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Expiry Watch &amp; Expired</div>
          <div className="mt-1 text-xl font-bold text-[#A91D2B]">{expiryItems.length}</div>
          <div className="text-[11px] text-[#202329]/60">Requires FEFO action</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#25865A]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Auto Reorder Suggestions</div>
          <div className="mt-1 text-xl font-bold text-[#25865A]">{lowStockItems.length} Items</div>
          <div className="text-[11px] text-[#202329]/60">3-day demand buffer</div>
        </div>
      </div>

      {/* Reorder Suggestions Banner */}
      {lowStockItems.length > 0 && (
        <div className="nexus-panel rounded-md p-3.5 bg-[#D98A35]/10 border-[#D98A35]/40 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <AlertTriangle className="w-4 h-4 text-[#A36016]" />
            <span>
              <strong>Reorder Recommendations:</strong>{' '}
              {lowStockItems
                .slice(0, 4)
                .map(
                  (i) =>
                    `${i.name} (Suggest +${Math.max(10, Math.round(i.avgDailyConsumption * 3 - i.quantity))} ${i.unit})`
                )
                .join(' • ')}
            </span>
          </div>
          <button
            onClick={() => {
              lowStockItems.forEach((i) => {
                const addQty = Math.max(10, Math.round(i.avgDailyConsumption * 3 - i.quantity));
                handleAdjust(i, addQty, 'purchase');
              });
            }}
            className="px-3 py-1.5 rounded bg-[#182235] text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Restock All Low Items (Demo PO)
          </button>
        </div>
      )}

      {/* Filter & Add Stock Bar */}
      <div className="nexus-panel rounded-md p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ingredient or batch..."
            className="px-3 py-1.5 rounded border border-[#D5D1C7] text-xs w-56"
          />
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-1.5 rounded border border-[#D5D1C7] text-xs bg-white font-medium"
          >
            {INVENTORY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-3.5 py-2 rounded bg-[#A91D2B] hover:bg-[#781724] text-white text-xs font-bold flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          {showAddForm ? 'Close Form' : 'New Purchase Entry'}
        </button>
      </div>

      {/* New Purchase Entry Form */}
      {showAddForm && (
        <form onSubmit={handleAddNew} className="nexus-panel rounded-md p-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <input
            type="text"
            required
            placeholder="Item Name (e.g. Cashew W180)"
            value={newItem.name}
            onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
            className="px-3 py-2 rounded border border-[#D5D1C7]"
          />
          <select
            value={newItem.category}
            onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
            className="px-3 py-2 rounded border border-[#D5D1C7] bg-white"
          >
            {INVENTORY_CATEGORIES.filter((c) => c !== 'All').map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <div className="flex gap-1.5">
            <input
              type="number"
              min="1"
              placeholder="Qty"
              value={newItem.quantity}
              onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#D5D1C7]"
            />
            <select
              value={newItem.unit}
              onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
              className="px-2 py-2 rounded border border-[#D5D1C7] bg-white"
            >
              {['kg', 'g', 'L', 'ml', 'units'].map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
          <input
            type="number"
            min="1"
            placeholder="Cost/unit (₹)"
            value={newItem.purchaseCost}
            onChange={(e) => setNewItem({ ...newItem, purchaseCost: e.target.value })}
            className="px-3 py-2 rounded border border-[#D5D1C7]"
          />
          <input
            type="text"
            placeholder="Supplier"
            value={newItem.supplier}
            onChange={(e) => setNewItem({ ...newItem, supplier: e.target.value })}
            className="px-3 py-2 rounded border border-[#D5D1C7]"
          />
          <input
            type="date"
            value={newItem.expiryDate}
            onChange={(e) => setNewItem({ ...newItem, expiryDate: e.target.value })}
            className="px-3 py-2 rounded border border-[#D5D1C7]"
          />
          <input
            type="number"
            min="1"
            placeholder="Reorder Level"
            value={newItem.reorderLevel}
            onChange={(e) => setNewItem({ ...newItem, reorderLevel: e.target.value })}
            className="px-3 py-2 rounded border border-[#D5D1C7]"
          />
          <button type="submit" className="px-4 py-2 rounded bg-[#25865A] text-white font-bold">
            Save Stock Entry
          </button>
        </form>
      )}

      {/* Main Inventory Table & Movement History */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 nexus-panel rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F7F4ED] text-[10px] uppercase tracking-wider text-[#202329]/70 border-b border-[#E2DDD3]">
                <tr>
                  <th className="py-2.5 px-3 text-left">Item &amp; Batch</th>
                  <th className="py-2.5 px-3 text-left">Category</th>
                  <th className="py-2.5 px-3 text-right">Stock</th>
                  <th className="py-2.5 px-3 text-right">Reorder</th>
                  <th className="py-2.5 px-3 text-left">Expiry</th>
                  <th className="py-2.5 px-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E7E1]">
                {filtered.map((item) => {
                  const isLow = item.quantity <= item.reorderLevel;
                  const expSt = getExpiryStatus(item.expiryDate);
                  return (
                    <tr key={item.id} className="hover:bg-[#FAF8F3]">
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-[#202329]">{item.name}</div>
                        <div className="text-[10px] text-[#202329]/55">
                          {item.batch} • {item.supplier}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-[#202329]/75">{item.category}</td>
                      <td className="py-2.5 px-3 text-right font-bold tabular-nums">
                        <span className={isLow ? 'text-[#A91D2B]' : 'text-[#202329]'}>
                          {item.quantity} {item.unit}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-[#202329]/60">
                        {item.reorderLevel} {item.unit}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <span className="tabular-nums">{item.expiryDate}</span>
                          {expSt === 'expired' && <StatusBadge tone="red">Expired</StatusBadge>}
                          {expSt === 'expiring_soon' && <StatusBadge tone="orange">Soon</StatusBadge>}
                          {expSt === 'healthy' && !isLow && <StatusBadge tone="green">OK</StatusBadge>}
                          {isLow && expSt === 'healthy' && <StatusBadge tone="orange">Low</StatusBadge>}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleAdjust(item, 10, 'purchase')}
                            className="px-2 py-1 rounded bg-[#25865A]/15 text-[#1E6B47] font-bold hover:bg-[#25865A]/25"
                            title="Add +10 stock"
                          >
                            +10
                          </button>
                          <button
                            onClick={() => handleAdjust(item, -2, 'adjust')}
                            className="px-2 py-1 rounded bg-[#E9E7E1] text-[#202329] font-bold hover:bg-[#D5D1C7]"
                            title="Consume -2"
                          >
                            -2
                          </button>
                          <button
                            onClick={() => handleAdjust(item, -1, 'wastage')}
                            className="p-1 rounded text-[#A91D2B] hover:bg-[#A91D2B]/10"
                            title="Record 1 unit wastage"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Movement History */}
        <div className="xl:col-span-4 nexus-panel rounded-md p-4">
          <h3 className="text-sm font-bold text-[#202329] mb-3 flex items-center gap-2">
            <History className="w-4 h-4 text-[#A91D2B]" /> Stock Movement Ledger
          </h3>
          <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
            {branch.inventoryMovements.map((mv) => (
              <div key={mv.id} className="p-2.5 rounded bg-[#FAF8F3] border border-[#E2DDD3] text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#202329]">{mv.itemName}</span>
                  <span
                    className={`font-mono font-bold ${
                      mv.delta >= 0 ? 'text-[#25865A]' : 'text-[#A91D2B]'
                    }`}
                  >
                    {mv.delta >= 0 ? '+' : ''}
                    {mv.delta} {mv.unit}
                  </span>
                </div>
                <div className="text-[11px] text-[#202329]/70 mt-0.5">
                  {mv.type} • {mv.note}
                </div>
                <div className="text-[10px] text-[#202329]/50 mt-0.5 flex justify-between">
                  <span>{mv.actor}</span>
                  <span>{formatIndianDateTime(mv.timestamp)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
