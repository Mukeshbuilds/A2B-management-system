import React, { useState } from 'react';
import { LockKeyhole, CheckCircle2, FileText, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNexus } from '../../context/NexusContext';
import { computeBranchMetrics } from '../../utils/selectors';
import { formatINR, formatIndianDateTime, getTodayKey } from '../../utils/formatters';
import { exportReportPDF } from '../../reports/reportGenerator';
import { StatusBadge } from '../../components/StatusBadge';
import { BRANCH_DEFINITIONS } from '../../data/catalog';

export function EodClosingPage() {
  const { state, dispatch } = useNexus();
  const branchId = state.activeBranchId || 'adyar';
  const branch = state.branches[branchId] || state.branches.adyar;
  const metrics = computeBranchMetrics(state, branchId);
  const todayKey = getTodayKey();

  const [recordedExpenses, setRecordedExpenses] = useState(branch.baseDailyExpenses);
  const [closingNotes, setClosingNotes] = useState('All POS counters reconciled and cash verified (DEMO).');

  const alreadyClosedToday = state.eodClosings.some(
    (c) => c.branchId === branchId && c.date === todayKey
  );

  const estimatedOperatingProfit = metrics.revenue - metrics.cogs - Number(recordedExpenses || 0);

  const handleConfirmClosing = () => {
    if (alreadyClosedToday) {
      toast.error(`${branch.name} is already closed for ${todayKey} (Duplicate closing prevented).`);
      return;
    }

    const closingRecord = {
      id: `EOD-${branchId}-${todayKey}`,
      branchId,
      branchName: branch.name,
      date: todayKey,
      revenue: metrics.revenue,
      cogs: metrics.cogs,
      expenses: Number(recordedExpenses || 0),
      estimatedProfit: estimatedOperatingProfit,
      orders: metrics.orderCount,
      customers: metrics.customersServed,
      closedBy: state.session.userName,
      closedAt: new Date().toISOString(),
      notes: closingNotes,
      status: 'Closed',
    };

    dispatch({ type: 'SUBMIT_EOD_CLOSING', payload: { closingRecord } });
    toast.success(`End-of-Day Closing confirmed for ${branch.name} (${todayKey})`);
  };

  const handleDownloadClosingReport = () => {
    exportReportPDF({
      title: `End-of-Day Business Closing Report — ${branch.name}`,
      scopeLabel: `${branch.name} (${branch.city}, ${branch.state})`,
      dateRangeLabel: todayKey,
      generatedAt: formatIndianDateTime(new Date()),
      summary: [
        { label: 'Recorded Revenue', value: formatINR(metrics.revenue) },
        { label: 'Est. COGS', value: formatINR(metrics.cogs) },
        { label: 'Recorded Expenses', value: formatINR(recordedExpenses) },
        { label: 'Est. Net Profit', value: formatINR(estimatedOperatingProfit) },
      ],
      columns: ['Metric', 'Classification', 'Value'],
      rows: [
        ['Total POS Revenue', 'Recorded (POS)', formatINR(metrics.revenue)],
        ['Food Department Revenue', 'Recorded (POS)', formatINR(metrics.foodRevenue)],
        ['Sweets Department Revenue', 'Recorded (POS)', formatINR(metrics.sweetsRevenue)],
        ['Cost of Goods Sold (COGS)', 'Estimated (Recipe/Cost)', formatINR(metrics.cogs)],
        ['Operating Expenses', 'Recorded (Branch Input)', formatINR(recordedExpenses)],
        ['Estimated Operating Profit', 'Estimated (Rev - COGS - Exp)', formatINR(estimatedOperatingProfit)],
        ['Completed Orders / Customers', 'Recorded', `${metrics.orderCount} orders / ${metrics.customersServed} guests`],
        ['Food & Sweets Wastage', 'Recorded + Estimated Cost', formatINR(metrics.totalWastageValue)],
        ['Expiring / Expired Stock Flags', 'Inventory Audit', `${metrics.expiringInventoryCount + metrics.expiredInventoryCount} items`],
        ['Kitchen Avg Prep Time', 'Recorded Timestamps', `${metrics.avgPrepTimeMin} min`],
        ['Employee Attendance & Hours', 'Recorded Timestamps', `${metrics.presentEmployees}/${metrics.totalEmployees} (${metrics.totalWorkHours} hrs)`],
      ],
      filenameBase: `A2B_${branch.name.replace(/\s+/g, '_')}_EOD_Closing_${todayKey}`,
    });
    toast.success('EOD Closing PDF downloaded');
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="nexus-panel rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-[#202329]">
              End-of-Day Business Closing — {branch.name}
            </h2>
            {alreadyClosedToday ? (
              <StatusBadge tone="green">Closed Today ({todayKey})</StatusBadge>
            ) : (
              <StatusBadge tone="orange">Open Business Day ({todayKey})</StatusBadge>
            )}
          </div>
          <p className="text-xs text-[#202329]/60 mt-0.5">
            Formula: Estimated Net Profit = Recorded Revenue − Cost of Goods Sold − Recorded Expenses
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleDownloadClosingReport}
            className="px-3.5 py-2 rounded border border-[#182235] text-[#182235] hover:bg-[#182235]/5 text-xs font-bold flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5" /> Download Closing PDF
          </button>
          <button
            onClick={handleConfirmClosing}
            disabled={alreadyClosedToday}
            className="px-4 py-2 rounded bg-[#A91D2B] hover:bg-[#781724] disabled:bg-[#D5D1C7] text-white text-xs font-bold flex items-center gap-1.5"
          >
            <LockKeyhole className="w-3.5 h-3.5" />
            {alreadyClosedToday ? 'Already Closed' : 'Confirm EOD Closing'}
          </button>
        </div>
      </div>

      {/* Financial Reconciliation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="nexus-panel rounded-md p-4 border-t-2 border-t-[#182235]">
          <div className="flex justify-between text-[10px] font-bold uppercase text-[#202329]/60">
            <span>Total Revenue</span>
            <StatusBadge tone="navy">Recorded</StatusBadge>
          </div>
          <div className="mt-2 text-2xl font-bold">{formatINR(metrics.revenue)}</div>
          <div className="text-[11px] text-[#202329]/60 mt-1">
            UPI {formatINR(metrics.paymentBreakdown.UPI)} • Card {formatINR(metrics.paymentBreakdown.Card)} • Cash {formatINR(metrics.paymentBreakdown.Cash)}
          </div>
        </div>

        <div className="nexus-panel rounded-md p-4 border-t-2 border-t-[#D98A35]">
          <div className="flex justify-between text-[10px] font-bold uppercase text-[#202329]/60">
            <span>Cost of Goods Sold</span>
            <StatusBadge tone="orange">Estimated</StatusBadge>
          </div>
          <div className="mt-2 text-2xl font-bold">{formatINR(metrics.cogs)}</div>
          <div className="text-[11px] text-[#202329]/60 mt-1">Derived from standard dish &amp; sweet costs</div>
        </div>

        <div className="nexus-panel rounded-md p-4 border-t-2 border-t-[#A91D2B]">
          <div className="flex justify-between text-[10px] font-bold uppercase text-[#202329]/60">
            <span>Recorded Expenses</span>
            <StatusBadge tone="red">Recorded</StatusBadge>
          </div>
          <input
            type="number"
            value={recordedExpenses}
            disabled={alreadyClosedToday}
            onChange={(e) => setRecordedExpenses(e.target.value)}
            className="mt-2 w-full px-2.5 py-1 rounded border border-[#D5D1C7] text-lg font-bold tabular-nums"
          />
          <div className="text-[11px] text-[#202329]/60 mt-1">Utilities, shift &amp; daily overheads</div>
        </div>

        <div className="nexus-panel rounded-md p-4 border-t-2 border-t-[#25865A] bg-[#25865A]/[0.03]">
          <div className="flex justify-between text-[10px] font-bold uppercase text-[#202329]/60">
            <span>Est. Operating Profit</span>
            <StatusBadge tone="green">Estimated</StatusBadge>
          </div>
          <div className={`mt-2 text-2xl font-bold ${estimatedOperatingProfit >= 0 ? 'text-[#25865A]' : 'text-[#A91D2B]'}`}>
            {formatINR(estimatedOperatingProfit)}
          </div>
          <div className="text-[11px] text-[#202329]/60 mt-1">Rev − COGS − Expenses</div>
        </div>
      </div>

      {/* Operational Checklist & Central Network Closing Status */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 nexus-panel rounded-md p-4 space-y-3 text-xs">
          <h3 className="text-sm font-bold text-[#202329]">Operational Summary for Closing Review</h3>
          <div className="divide-y divide-[#E9E7E1]">
            <div className="py-2 flex justify-between"><span>Orders &amp; Customers Served</span><strong>{metrics.orderCount} orders / {metrics.customersServed} guests</strong></div>
            <div className="py-2 flex justify-between"><span>Food vs. Sweets Revenue</span><strong>{formatINR(metrics.foodRevenue)} / {formatINR(metrics.sweetsRevenue)}</strong></div>
            <div className="py-2 flex justify-between"><span>Kitchen Productivity</span><strong>{metrics.completedKitchenCount} served • {metrics.avgPrepTimeMin} min avg</strong></div>
            <div className="py-2 flex justify-between"><span>Table Occupancy Snapshot</span><strong>{metrics.occupiedTables}/{metrics.totalTables} currently occupied</strong></div>
            <div className="py-2 flex justify-between"><span>Expiring / Low Stock Flags</span><strong>{metrics.expiringInventoryCount} expiring • {metrics.lowStockCount} low stock</strong></div>
            <div className="py-2 flex justify-between"><span>Recorded Wastage Value</span><strong className="text-[#A91D2B]">{formatINR(metrics.totalWastageValue)}</strong></div>
            <div className="py-2 flex justify-between"><span>Attendance &amp; Working Hours</span><strong>{metrics.presentEmployees}/{metrics.totalEmployees} staff ({metrics.totalWorkHours} hrs)</strong></div>
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-[#202329]/60 mb-1">Manager Closing Notes</label>
            <input
              type="text"
              value={closingNotes}
              disabled={alreadyClosedToday}
              onChange={(e) => setClosingNotes(e.target.value)}
              className="w-full px-3 py-2 rounded border border-[#D5D1C7]"
            />
          </div>
        </div>

        {/* Network Closing Status & History */}
        <div className="lg:col-span-6 space-y-4">
          <div className="nexus-panel rounded-md overflow-hidden">
            <div className="px-4 py-3 bg-[#182235] text-white text-xs font-bold uppercase tracking-wider">
              Central Network Closing Status (Today: {todayKey})
            </div>
            <div className="p-3 grid grid-cols-2 gap-2 text-xs">
              {BRANCH_DEFINITIONS.map((b) => {
                const closed = state.eodClosings.some((c) => c.branchId === b.id && c.date === todayKey);
                return (
                  <div key={b.id} className="p-2 rounded border border-[#E2DDD3] flex items-center justify-between">
                    <span className="font-semibold truncate">{b.name}</span>
                    {closed ? (
                      <StatusBadge tone="green"><CheckCircle2 className="w-3 h-3" /> Closed</StatusBadge>
                    ) : (
                      <StatusBadge tone="orange"><AlertCircle className="w-3 h-3" /> Open</StatusBadge>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="nexus-panel rounded-md overflow-hidden">
            <div className="px-4 py-2.5 bg-[#FAF8F3] border-b border-[#E2DDD3] text-xs font-bold">
              EOD Closing History ({state.eodClosings.length} Records)
            </div>
            <div className="max-h-56 overflow-y-auto divide-y divide-[#E9E7E1] text-xs">
              {state.eodClosings.map((c) => (
                <div key={c.id} className="px-4 py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-bold">{c.branchName} — {c.date}</div>
                    <div className="text-[10px] text-[#202329]/60">Closed by {c.closedBy}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold tabular-nums">{formatINR(c.revenue)}</div>
                    <div className="text-[10px] text-[#25865A] font-semibold">
                      Est. Profit: {formatINR(c.estimatedProfit)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
