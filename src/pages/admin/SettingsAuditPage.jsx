import React, { useState } from 'react';
import { Settings, Shield, RotateCcw, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNexus } from '../../context/NexusContext';
import { formatIndianDateTime } from '../../utils/formatters';
import { StatusBadge } from '../../components/StatusBadge';

export function SettingsAuditPage() {
  const { state, dispatch } = useNexus();
  const [gstFoodPct, setGstFoodPct] = useState(state.settings.gstFoodPct);
  const [gstSweetsPct, setGstSweetsPct] = useState(state.settings.gstSweetsPct);
  const [autoDeductRecipes, setAutoDeductRecipes] = useState(state.settings.autoDeductRecipes);
  const [kitchenTargets, setKitchenTargets] = useState(state.settings.kitchenTargets);
  const [moduleFilter, setModuleFilter] = useState('ALL');

  const handleSaveSettings = (e) => {
    e.preventDefault();
    dispatch({
      type: 'UPDATE_SETTINGS',
      payload: {
        gstFoodPct: Number(gstFoodPct),
        gstSweetsPct: Number(gstSweetsPct),
        autoDeductRecipes,
        kitchenTargets,
      },
    });
    toast.success('Enterprise settings saved and logged to Audit Trail');
  };

  const modules = ['ALL', ...new Set(state.auditLogs.map((a) => a.module))];
  const filteredLogs =
    moduleFilter === 'ALL'
      ? state.auditLogs
      : state.auditLogs.filter((a) => a.module === moduleFilter);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Settings Form */}
        <form onSubmit={handleSaveSettings} className="lg:col-span-5 nexus-panel rounded-md p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2DDD3] pb-3">
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4 text-[#A91D2B]" />
              <h2 className="text-sm font-bold">Operational Configuration</h2>
            </div>
            <StatusBadge tone="gold">LocalStorage Persisted</StatusBadge>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-[#202329]/70 mb-1">Food GST Rate (%)</label>
              <input
                type="number"
                value={gstFoodPct}
                onChange={(e) => setGstFoodPct(e.target.value)}
                className="w-full px-3 py-2 rounded border border-[#D5D1C7] font-semibold"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#202329]/70 mb-1">Sweets GST Rate (%)</label>
              <input
                type="number"
                value={gstSweetsPct}
                onChange={(e) => setGstSweetsPct(e.target.value)}
                className="w-full px-3 py-2 rounded border border-[#D5D1C7] font-semibold"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer p-2.5 rounded bg-[#FAF8F3] border border-[#E2DDD3]">
            <input
              type="checkbox"
              checked={autoDeductRecipes}
              onChange={(e) => setAutoDeductRecipes(e.target.checked)}
              className="rounded text-[#A91D2B]"
            />
            Automatically deduct dish recipe ingredients from Inventory upon POS payment
          </label>

          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase text-[#202329]/65">
              Kitchen Preparation SLA Targets (Minutes)
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {Object.entries(kitchenTargets).map(([st, val]) => (
                <div key={st} className="flex items-center justify-between p-2 rounded border border-[#E2DDD3]">
                  <span>{st}</span>
                  <input
                    type="number"
                    min="2"
                    max="45"
                    value={val}
                    onChange={(e) =>
                      setKitchenTargets({ ...kitchenTargets, [st]: Number(e.target.value) })
                    }
                    className="w-14 px-2 py-1 rounded border border-[#D5D1C7] text-right font-bold"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              className="flex-1 py-2.5 px-4 rounded bg-[#182235] hover:bg-[#243452] text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" /> Save Configuration
            </button>
            <button
              type="button"
              onClick={() => {
                dispatch({ type: 'RESET_DEMO_DATA' });
                toast.success('All demo data reset to baseline');
              }}
              className="py-2.5 px-4 rounded border border-[#A91D2B] text-[#A91D2B] hover:bg-[#A91D2B]/10 text-xs font-bold flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Demo
            </button>
          </div>
        </form>

        {/* Audit Logs */}
        <div className="lg:col-span-7 nexus-panel rounded-md overflow-hidden">
          <div className="px-4 py-3 bg-[#FAF8F3] border-b border-[#E2DDD3] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#182235]" />
              <h3 className="text-sm font-bold">System Audit Trail ({filteredLogs.length})</h3>
            </div>
            <select
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              className="px-2.5 py-1 rounded border border-[#D5D1C7] text-xs bg-white"
            >
              {modules.map((m) => (
                <option key={m} value={m}>
                  {m === 'ALL' ? 'All Modules' : m}
                </option>
              ))}
            </select>
          </div>
          <div className="max-h-[520px] overflow-y-auto divide-y divide-[#E9E7E1] text-xs">
            {filteredLogs.map((log) => (
              <div key={log.id} className="p-3 hover:bg-[#FAF8F3]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#202329]">{log.action}</span>
                  <StatusBadge tone="navy">{log.module}</StatusBadge>
                </div>
                <div className="mt-1 text-[11px] text-[#202329]/70 flex flex-wrap gap-3">
                  <span>User: <strong>{log.user}</strong> ({log.role})</span>
                  <span>Branch: <strong>{state.branches[log.branchId]?.name || log.branchId}</strong></span>
                  <span>{formatIndianDateTime(log.timestamp)}</span>
                </div>
                {(log.previousValue !== '—' || log.newValue !== '—') && (
                  <div className="mt-1 text-[10px] font-mono text-[#202329]/60">
                    Prev: {log.previousValue} → New: {log.newValue}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
