import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowLeftRight, AlertTriangle, Package, Tag, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNexus } from '../../context/NexusContext';
import { BRANCH_DEFINITIONS, STANDARD_INVENTORY_TEMPLATE } from '../../data/catalog';
import { formatINR, getExpiryStatus } from '../../utils/formatters';
import { StatusBadge } from '../../components/StatusBadge';

export function CentralizedInventoryPage() {
  const { state, dispatch } = useNexus();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('inventory'); // 'inventory' | 'catalogue'
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [pricingBranch, setPricingBranch] = useState('adyar');
  const [editingPrice, setEditingPrice] = useState({});

  const branches = Object.values(state.branches);
  const categories = ['ALL', ...new Set(STANDARD_INVENTORY_TEMPLATE.map((i) => i.category))];

  const filteredItems = STANDARD_INVENTORY_TEMPLATE.filter((tpl) => {
    const matchCat = categoryFilter === 'ALL' || tpl.category === categoryFilter;
    const matchSearch = tpl.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const targetBranchObj = state.branches[pricingBranch] || state.branches.adyar;

  const savePrice = (itemId, department, defaultVal) => {
    const val = Number(editingPrice[`${pricingBranch}-${itemId}`] ?? defaultVal);
    if (!val || val <= 0) {
      toast.error('Enter a valid positive price');
      return;
    }
    dispatch({
      type: 'UPDATE_BRANCH_PRICING',
      payload: { branchId: pricingBranch, itemId, department, newPrice: val },
    });
    toast.success(`Updated ${targetBranchObj.name} price to ₹${val}`);
  };

  return (
    <div className="space-y-5">
      {/* Header & Tabs */}
      <div className="nexus-panel rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#202329]">
            Centralized Inventory, Standardized Catalogue &amp; Branch Pricing
          </h2>
          <p className="text-xs text-[#202329]/60">
            Compare live stock across all 8 South India branches or configure regional branch pricing overrides
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-[#F7F4ED] p-1 rounded border border-[#E2DDD3]">
            <button
              onClick={() => setActiveTab('inventory')}
              className={`px-3 py-1.5 rounded text-xs font-semibold ${
                activeTab === 'inventory' ? 'bg-[#182235] text-white' : 'text-[#202329]/75'
              }`}
            >
              Network Inventory Matrix
            </button>
            <button
              onClick={() => setActiveTab('catalogue')}
              className={`px-3 py-1.5 rounded text-xs font-semibold ${
                activeTab === 'catalogue' ? 'bg-[#A91D2B] text-white' : 'text-[#202329]/75'
              }`}
            >
              Catalogue &amp; Branch Pricing
            </button>
          </div>
          <button
            onClick={() => navigate('/stock-transfers')}
            className="px-3 py-2 rounded bg-[#A91D2B] hover:bg-[#781724] text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            Transfer Stock
          </button>
        </div>
      </div>

      {activeTab === 'inventory' ? (
        <>
          {/* Branch Inventory Valuation Summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {branches.map((b) => {
              const lowCount = b.inventory.filter((i) => i.quantity <= i.reorderLevel).length;
              const expCount = b.inventory.filter((i) => getExpiryStatus(i.expiryDate) !== 'healthy').length;
              const val = b.inventory.reduce((s, i) => s + i.quantity * i.purchaseCost, 0);
              return (
                <div key={b.id} className="nexus-panel rounded-md p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#202329]">{b.name}</span>
                    <Package className="w-3.5 h-3.5 text-[#C49A53]" />
                  </div>
                  <div className="mt-1.5 text-base font-bold text-[#182235]">{formatINR(val)}</div>
                  <div className="mt-1 flex items-center gap-2 text-[11px]">
                    <span className={lowCount > 0 ? 'text-[#A91D2B] font-semibold' : 'text-[#25865A]'}>
                      {lowCount} low stock
                    </span>
                    <span>•</span>
                    <span className={expCount > 0 ? 'text-[#D98A35] font-semibold' : 'text-[#202329]/60'}>
                      {expCount} expiry flags
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Search & Category Filter */}
          <div className="nexus-panel rounded-md p-3.5 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#202329]/45" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search standardized inventory item..."
                className="w-full pl-9 pr-3 py-1.5 rounded border border-[#D5D1C7] text-xs focus:outline-none focus:ring-2 focus:ring-[#A91D2B]/30"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-1.5 rounded border border-[#D5D1C7] text-xs bg-white font-medium"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'ALL' ? 'All Categories' : c}
                </option>
              ))}
            </select>
          </div>

          {/* Branch-wise Inventory Comparison Matrix */}
          <div className="nexus-panel rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#F7F4ED] text-[10px] uppercase tracking-wider text-[#202329]/70 border-b border-[#E2DDD3]">
                  <tr>
                    <th className="py-2.5 px-3 text-left sticky left-0 bg-[#F7F4ED]">Item &amp; Category</th>
                    {branches.map((b) => (
                      <th key={b.id} className="py-2.5 px-2.5 text-right">
                        {b.city}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9E7E1]">
                  {filteredItems.map((tpl) => (
                    <tr key={tpl.name} className="hover:bg-[#FAF8F3]">
                      <td className="py-2.5 px-3 sticky left-0 bg-white font-semibold">
                        <div>{tpl.name}</div>
                        <div className="text-[10px] text-[#202329]/55">
                          {tpl.category} • Unit: {tpl.unit}
                        </div>
                      </td>
                      {branches.map((b) => {
                        const inv = b.inventory.find((i) => i.name === tpl.name);
                        const isLow = inv && inv.quantity <= inv.reorderLevel;
                        const expSt = inv ? getExpiryStatus(inv.expiryDate) : 'healthy';
                        return (
                          <td key={b.id} className="py-2.5 px-2.5 text-right tabular-nums">
                            {inv ? (
                              <span
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-semibold ${
                                  expSt === 'expired'
                                    ? 'bg-[#A91D2B]/15 text-[#A91D2B]'
                                    : isLow
                                    ? 'bg-[#D98A35]/15 text-[#A36016]'
                                    : 'text-[#202329]'
                                }`}
                              >
                                {(isLow || expSt === 'expired') && (
                                  <AlertTriangle className="w-3 h-3 shrink-0" />
                                )}
                                {inv.quantity} {inv.unit}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Standardized Product Catalogue & Branch-wise Pricing Configuration */
        <div className="space-y-4">
          <div className="nexus-panel rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-[#A91D2B]" />
              <span className="text-xs font-bold uppercase tracking-wider text-[#202329]">
                Configure Branch Pricing:
              </span>
              <select
                value={pricingBranch}
                onChange={(e) => setPricingBranch(e.target.value)}
                className="px-3 py-1.5 rounded border border-[#D5D1C7] text-xs font-semibold bg-[#FAF8F3]"
              >
                {BRANCH_DEFINITIONS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.state})
                  </option>
                ))}
              </select>
            </div>
            <StatusBadge tone="gold">
              Changes reflect immediately in POS for {targetBranchObj.name}
            </StatusBadge>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Food Catalogue Pricing */}
            <div className="nexus-panel rounded-md overflow-hidden">
              <div className="px-4 py-3 bg-[#182235] text-white text-xs font-bold uppercase tracking-wider">
                Restaurant Food Catalogue ({targetBranchObj.foodMenu.length} Items)
              </div>
              <div className="max-h-[460px] overflow-y-auto divide-y divide-[#E9E7E1]">
                {targetBranchObj.foodMenu.map((fd) => {
                  const key = `${pricingBranch}-${fd.id}`;
                  return (
                    <div key={fd.id} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-semibold text-[#202329]">{fd.name}</div>
                        <div className="text-[10px] text-[#202329]/55">
                          {fd.station} • Cost ₹{fd.cost}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[#202329]/50">₹</span>
                        <input
                          type="number"
                          value={editingPrice[key] ?? fd.price}
                          onChange={(e) =>
                            setEditingPrice({ ...editingPrice, [key]: e.target.value })
                          }
                          className="w-20 px-2 py-1 rounded border border-[#D5D1C7] text-right font-semibold tabular-nums"
                        />
                        <button
                          onClick={() => savePrice(fd.id, 'Food', fd.price)}
                          className="p-1.5 rounded bg-[#25865A] text-white hover:bg-[#1E6B47]"
                          title="Save price"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Sweets Catalogue Pricing */}
            <div className="nexus-panel rounded-md overflow-hidden">
              <div className="px-4 py-3 bg-[#781724] text-white text-xs font-bold uppercase tracking-wider">
                Sweets &amp; Savouries Catalogue ({targetBranchObj.sweets.length} Items / kg)
              </div>
              <div className="max-h-[460px] overflow-y-auto divide-y divide-[#E9E7E1]">
                {targetBranchObj.sweets.map((sw) => {
                  const key = `${pricingBranch}-${sw.id}`;
                  return (
                    <div key={sw.id} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-semibold text-[#202329]">{sw.name}</div>
                        <div className="text-[10px] text-[#202329]/55">
                          {sw.category} • Cost ₹{sw.costPerKg}/kg
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[#202329]/50">₹/kg</span>
                        <input
                          type="number"
                          value={editingPrice[key] ?? sw.pricePerKg}
                          onChange={(e) =>
                            setEditingPrice({ ...editingPrice, [key]: e.target.value })
                          }
                          className="w-20 px-2 py-1 rounded border border-[#D5D1C7] text-right font-semibold tabular-nums"
                        />
                        <button
                          onClick={() => savePrice(sw.id, 'Sweets', sw.pricePerKg)}
                          className="p-1.5 rounded bg-[#25865A] text-white hover:bg-[#1E6B47]"
                          title="Save price per kg"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
