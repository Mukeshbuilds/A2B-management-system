import React, { useState } from 'react';
import { Soup, Plus, Trash2, CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNexus } from '../../context/NexusContext';
import { KITCHEN_STATIONS } from '../../data/catalog';
import { formatINR } from '../../utils/formatters';
import { StatusBadge } from '../../components/StatusBadge';

export function FoodDepartmentPage() {
  const { state, dispatch } = useNexus();
  const branchId = state.activeBranchId || 'adyar';
  const branch = state.branches[branchId] || state.branches.adyar;

  const [stationFilter, setStationFilter] = useState('ALL');

  const menu = branch.foodMenu;
  const filtered = stationFilter === 'ALL' ? menu : menu.filter((f) => f.station === stationFilter);

  const totalProduced = menu.reduce((s, f) => s + f.producedQty, 0);
  const totalSold = menu.reduce((s, f) => s + f.soldQty, 0);
  const totalWastage = menu.reduce((s, f) => s + f.wastageQty, 0);
  const totalRevenue = menu.reduce((s, f) => s + f.soldQty * f.price, 0);
  const bestDish = [...menu].sort((a, b) => b.soldQty * b.price - a.soldQty * a.price)[0];

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#A91D2B]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Food Revenue</div>
          <div className="mt-1 text-xl font-bold">{formatINR(totalRevenue)}</div>
          <div className="text-[11px] text-[#202329]/60">{totalSold} plates sold</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#182235]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Produced / Remaining</div>
          <div className="mt-1 text-xl font-bold">
            {totalProduced} / {Math.max(0, totalProduced - totalSold - totalWastage)}
          </div>
          <div className="text-[11px] text-[#202329]/60">Portions tracked today</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#C49A53]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Best-Selling Dish</div>
          <div className="mt-1 text-lg font-bold truncate">{bestDish?.name}</div>
          <div className="text-[11px] text-[#25865A] font-semibold">
            {bestDish?.soldQty} sold ({formatINR(bestDish?.soldQty * bestDish?.price)})
          </div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#D98A35]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Food Wastage</div>
          <div className="mt-1 text-xl font-bold text-[#A91D2B]">{totalWastage} plates</div>
          <div className="text-[11px] text-[#202329]/60">Logged waste/spoilage</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#25865A]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Auto Recipe Deduction</div>
          <div className="mt-1 text-xl font-bold text-[#25865A]">
            {state.settings.autoDeductRecipes ? 'Active' : 'Manual'}
          </div>
          <div className="text-[11px] text-[#202329]/60">Linked to branch inventory</div>
        </div>
      </div>

      {/* Station Filter */}
      <div className="nexus-panel rounded-md p-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {['ALL', ...KITCHEN_STATIONS].map((st) => (
            <button
              key={st}
              onClick={() => setStationFilter(st)}
              className={`px-2.5 py-1 rounded text-xs font-semibold ${
                stationFilter === st ? 'bg-[#182235] text-white' : 'bg-[#F7F4ED] text-[#202329]/75'
              }`}
            >
              {st === 'ALL' ? 'All 20 Dishes' : st}
            </button>
          ))}
        </div>
        <span className="text-xs text-[#202329]/60 flex items-center gap-1.5">
          <Soup className="w-4 h-4 text-[#A91D2B]" />
          Toggle availability or log kitchen batch production
        </span>
      </div>

      {/* Menu & Recipe Table */}
      <div className="nexus-panel rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F7F4ED] text-[10px] uppercase tracking-wider text-[#202329]/70 border-b border-[#E2DDD3]">
              <tr>
                <th className="py-2.5 px-3 text-left">Dish &amp; Station</th>
                <th className="py-2.5 px-3 text-left">Recipe Ingredients (per plate)</th>
                <th className="py-2.5 px-3 text-right">Price</th>
                <th className="py-2.5 px-3 text-right">Produced</th>
                <th className="py-2.5 px-3 text-right">Sold</th>
                <th className="py-2.5 px-3 text-right">Remaining</th>
                <th className="py-2.5 px-3 text-right">Wastage</th>
                <th className="py-2.5 px-3 text-right">Revenue</th>
                <th className="py-2.5 px-3 text-center">Status &amp; Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9E7E1]">
              {filtered.map((fd) => {
                const remaining = Math.max(0, fd.producedQty - fd.soldQty - fd.wastageQty);
                return (
                  <tr key={fd.id} className="hover:bg-[#FAF8F3]">
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-[#202329]">{fd.name}</div>
                      <div className="text-[10px] text-[#202329]/60">
                        {fd.station} • {fd.expectedPrepMin}m prep
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex flex-wrap gap-1">
                        {fd.recipe.map((r, idx) => (
                          <span
                            key={idx}
                            className="px-1.5 py-0.5 rounded bg-[#F7F4ED] border border-[#E2DDD3] text-[10px]"
                          >
                            {r.item}: {r.qty} {r.unit}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                      {formatINR(fd.price)}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{fd.producedQty}</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#25865A] tabular-nums">
                      {fd.soldQty}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{remaining}</td>
                    <td className="py-2.5 px-3 text-right text-[#A91D2B] tabular-nums">{fd.wastageQty}</td>
                    <td className="py-2.5 px-3 text-right font-bold tabular-nums">
                      {formatINR(fd.soldQty * fd.price)}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => {
                            dispatch({
                              type: 'TOGGLE_DISH_AVAILABILITY',
                              payload: { branchId, dishId: fd.id },
                            });
                            toast.success(`${fd.name} marked ${fd.available ? 'Unavailable' : 'Available'}`);
                          }}
                          title="Toggle POS Availability"
                        >
                          {fd.available ? (
                            <StatusBadge tone="green">
                              <CheckCircle2 className="w-3 h-3" /> Active
                            </StatusBadge>
                          ) : (
                            <StatusBadge tone="red">
                              <XCircle className="w-3 h-3" /> Off
                            </StatusBadge>
                          )}
                        </button>
                        <button
                          onClick={() => {
                            dispatch({
                              type: 'UPDATE_FOOD_PRODUCTION',
                              payload: { branchId, dishId: fd.id, producedDelta: 10 },
                            });
                            toast.success(`+10 portions produced for ${fd.name}`);
                          }}
                          className="p-1 rounded bg-[#182235] text-white hover:bg-[#25865A]"
                          title="Produce +10 portions"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            dispatch({
                              type: 'UPDATE_FOOD_PRODUCTION',
                              payload: { branchId, dishId: fd.id, wastageDelta: 1 },
                            });
                            toast.success(`Logged 1 wasted portion for ${fd.name}`);
                          }}
                          className="p-1 rounded border border-[#A91D2B]/30 text-[#A91D2B] hover:bg-[#A91D2B]/10"
                          title="Log 1 portion wastage"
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
    </div>
  );
}
