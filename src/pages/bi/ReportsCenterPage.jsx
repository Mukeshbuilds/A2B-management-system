import React, { useState } from 'react';
import { FileDown, FileSpreadsheet, FileText, Layers } from 'lucide-react';
import toast from 'react-hot-toast';
import { format, subDays } from 'date-fns';
import { useNexus } from '../../context/NexusContext';
import { BRANCH_DEFINITIONS, STATES_LIST } from '../../data/catalog';
import {
  REPORT_TYPES,
  buildReportDataset,
  exportReportPDF,
  exportReportExcel,
  exportReportCSV,
} from '../../reports/reportGenerator';
import { StatusBadge } from '../../components/StatusBadge';

export function ReportsCenterPage({ defaultConsolidated = false }) {
  const { state, dispatch } = useNexus();
  const isCentralRole =
    state.session.role === 'Super Admin' || state.session.role === 'Central Operations Manager';

  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const [reportType, setReportType] = useState(
    defaultConsolidated ? 'consolidated_multi_branch' : 'daily_sales'
  );
  const [branchScope, setBranchScope] = useState(
    defaultConsolidated || isCentralRole ? 'ALL' : state.activeBranchId
  );
  const [stateFilter, setStateFilter] = useState('ALL');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [datePreset, setDatePreset] = useState('today');
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(todayStr);

  const applyPreset = (preset) => {
    setDatePreset(preset);
    const now = new Date();
    if (preset === 'today') {
      setStartDate(todayStr);
      setEndDate(todayStr);
    } else if (preset === 'yesterday') {
      const y = format(subDays(now, 1), 'yyyy-MM-dd');
      setStartDate(y);
      setEndDate(y);
    } else if (preset === '7d') {
      setStartDate(format(subDays(now, 6), 'yyyy-MM-dd'));
      setEndDate(todayStr);
    } else if (preset === '30d') {
      setStartDate(format(subDays(now, 29), 'yyyy-MM-dd'));
      setEndDate(todayStr);
    }
  };

  const dataset = buildReportDataset(state, {
    reportType,
    branchScope,
    stateFilter,
    departmentFilter,
    startDate,
    endDate,
  });

  const handleDownload = (fmt) => {
    if (fmt === 'pdf') exportReportPDF(dataset);
    if (fmt === 'xlsx') exportReportExcel(dataset);
    if (fmt === 'csv') exportReportCSV(dataset);

    dispatch({
      type: 'LOG_REPORT_DOWNLOAD',
      payload: {
        reportName: dataset.title,
        format: fmt.toUpperCase(),
        branchLabel: dataset.scopeLabel,
      },
    });
    toast.success(`Downloaded ${dataset.filenameBase}.${fmt}`);
  };

  const handleConsolidatedPack = () => {
    const pack = buildReportDataset(state, {
      reportType: 'consolidated_multi_branch',
      branchScope: 'ALL',
      stateFilter: 'ALL',
      departmentFilter: 'ALL',
      startDate,
      endDate,
    });
    exportReportPDF(pack);
    exportReportExcel(pack);
    exportReportCSV(pack);
    dispatch({
      type: 'LOG_REPORT_DOWNLOAD',
      payload: {
        reportName: 'Consolidated Multi-Branch Pack (PDF + XLSX + CSV)',
        format: 'ALL',
        branchLabel: pack.scopeLabel,
      },
    });
    toast.success('Downloaded Consolidated Network Pack (PDF, Excel & CSV)');
  };

  return (
    <div className="space-y-5">
      {/* Filter Builder Panel */}
      <div className="nexus-panel rounded-md p-4 lg:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2DDD3] pb-3">
          <div>
            <h2 className="text-base font-bold text-[#202329]">
              Enterprise Reports &amp; Download Centre
            </h2>
            <p className="text-xs text-[#202329]/60">
              Generate real-time PDF, Excel (.xlsx), and CSV exports from shared A2B NEXUS demonstration data
            </p>
          </div>
          <button
            onClick={handleConsolidatedPack}
            className="px-3.5 py-2 rounded bg-[#182235] hover:bg-[#253552] text-[#F7F4ED] text-xs font-bold flex items-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5 text-[#C49A53]" />
            Download All / Consolidated Pack
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <div className="lg:col-span-2">
            <label className="block text-[10px] font-bold uppercase text-[#202329]/65 mb-1">
              Report Type (14 Enterprise Templates)
            </label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full px-3 py-2 rounded border border-[#D5D1C7] font-semibold bg-white"
            >
              {REPORT_TYPES.map((rt) => (
                <option key={rt.id} value={rt.id}>
                  {rt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-[#202329]/65 mb-1">
              Branch Scope
            </label>
            <select
              value={branchScope}
              onChange={(e) => setBranchScope(e.target.value)}
              disabled={!isCentralRole}
              className="w-full px-3 py-2 rounded border border-[#D5D1C7] font-semibold bg-white disabled:opacity-70"
            >
              <option value="ALL">All Branches</option>
              {BRANCH_DEFINITIONS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-[#202329]/65 mb-1">
              State Filter
            </label>
            <select
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setBranchScope('ALL');
              }}
              disabled={!isCentralRole}
              className="w-full px-3 py-2 rounded border border-[#D5D1C7] font-semibold bg-white disabled:opacity-70"
            >
              <option value="ALL">All South India States</option>
              {STATES_LIST.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-[#202329]/65 mb-1">
              Department
            </label>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full px-3 py-2 rounded border border-[#D5D1C7] font-semibold bg-white"
            >
              <option value="ALL">All Departments</option>
              <option value="Food">Food Department</option>
              <option value="Sweets">Sweets Department</option>
            </select>
          </div>
        </div>

        {/* Date Presets & Export Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { id: 'today', label: 'Today' },
              { id: 'yesterday', label: 'Yesterday' },
              { id: '7d', label: 'Last 7 Days' },
              { id: '30d', label: 'Last 30 Days' },
              { id: 'custom', label: 'Custom' },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => applyPreset(p.id)}
                className={`px-2.5 py-1.5 rounded font-semibold ${
                  datePreset === p.id ? 'bg-[#A91D2B] text-white' : 'bg-[#F7F4ED] text-[#202329]/75'
                }`}
              >
                {p.label}
              </button>
            ))}
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setDatePreset('custom');
                setStartDate(e.target.value);
              }}
              className="px-2 py-1 rounded border border-[#D5D1C7]"
            />
            <span>to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setDatePreset('custom');
                setEndDate(e.target.value);
              }}
              className="px-2 py-1 rounded border border-[#D5D1C7]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => handleDownload('pdf')}
              className="px-3.5 py-2 rounded bg-[#A91D2B] hover:bg-[#781724] text-white text-xs font-bold flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" /> Download PDF
            </button>
            <button
              onClick={() => handleDownload('xlsx')}
              className="px-3.5 py-2 rounded bg-[#25865A] hover:bg-[#1E6B47] text-white text-xs font-bold flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Download Excel (.xlsx)
            </button>
            <button
              onClick={() => handleDownload('csv')}
              className="px-3.5 py-2 rounded border border-[#182235] text-[#182235] hover:bg-[#182235]/5 text-xs font-bold flex items-center gap-1.5"
            >
              <FileDown className="w-3.5 h-3.5" /> Download CSV
            </button>
          </div>
        </div>
      </div>

      {/* Live Report Preview */}
      <div className="nexus-panel rounded-md overflow-hidden">
        <div className="px-4 py-3 bg-[#FAF8F3] border-b border-[#E2DDD3] flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-[#202329]">{dataset.title}</h3>
              <StatusBadge tone="gold">{dataset.rows.length} rows</StatusBadge>
            </div>
            <p className="text-[11px] text-[#202329]/60">
              {dataset.scopeLabel} • {dataset.dateRangeLabel} • File: <span className="font-mono">{dataset.filenameBase}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs">
            {dataset.summary.slice(1, 4).map((s) => (
              <div key={s.label} className="px-2.5 py-1 rounded bg-white border border-[#E2DDD3]">
                <span className="text-[#202329]/60">{s.label}: </span>
                <strong>{s.value}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto max-h-[460px]">
          <table className="w-full text-xs">
            <thead className="bg-[#F7F4ED] text-[10px] uppercase tracking-wider text-[#202329]/70 border-b border-[#E2DDD3] sticky top-0">
              <tr>
                {dataset.columns.map((col) => (
                  <th key={col} className="py-2.5 px-3 text-left whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9E7E1]">
              {dataset.rows.slice(0, 60).map((row, idx) => (
                <tr key={idx} className="hover:bg-[#FAF8F3]">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="py-2 px-3 whitespace-nowrap tabular-nums">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
