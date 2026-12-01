import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import {
  formatINR,
  formatIndianDateTime,
  formatIndianDate,
  getExpiryStatus,
  calculateWorkingHours,
} from '../utils/formatters';
import { computeBranchMetrics, computeNetworkMetrics, computeStationProductivity } from '../utils/selectors';

export const REPORT_TYPES = [
  { id: 'daily_sales', label: 'Daily Sales Report', scope: 'both' },
  { id: 'customer_traffic', label: 'Customer Traffic Report', scope: 'both' },
  { id: 'pos_counter', label: 'POS & Counter Report', scope: 'both' },
  { id: 'inventory', label: 'Inventory Report', scope: 'both' },
  { id: 'expiry', label: 'Expiry & FEFO Report', scope: 'both' },
  { id: 'kitchen_productivity', label: 'Kitchen Productivity Report', scope: 'both' },
  { id: 'table_occupancy', label: 'Table Occupancy Report', scope: 'branch' },
  { id: 'sweets_sales', label: 'Sweets Sales Report', scope: 'both' },
  { id: 'food_department', label: 'Food Department Report', scope: 'both' },
  { id: 'employee_attendance', label: 'Employee Attendance Report', scope: 'both' },
  { id: 'branch_performance', label: 'Branch Performance Report', scope: 'central' },
  { id: 'state_performance', label: 'State-wise Performance Report', scope: 'central' },
  { id: 'consolidated_multi_branch', label: 'Consolidated Multi-Branch Report', scope: 'central' },
  { id: 'stock_transfer', label: 'Centralized Stock Transfer Report', scope: 'central' },
];

export function buildReportDataset(state, { reportType, branchScope, stateFilter, departmentFilter, startDate, endDate }) {
  const allBranches = Object.values(state.branches).filter((b) => {
    if (branchScope && branchScope !== 'ALL') return b.id === branchScope;
    if (stateFilter && stateFilter !== 'ALL') return b.state === stateFilter;
    return true;
  });

  const branchIds = new Set(allBranches.map((b) => b.id));
  const scopeLabel =
    branchScope && branchScope !== 'ALL'
      ? state.branches[branchScope]?.name || branchScope
      : stateFilter && stateFilter !== 'ALL'
      ? `${stateFilter} Region`
      : 'South India Network (All 8 Demo Branches)';

  const filterOrdersByDate = (orders) =>
    orders.filter((o) => {
      if (!branchIds.has(o.branchId)) return false;
      const d = o.timestamp.slice(0, 10);
      if (startDate && d < startDate) return false;
      if (endDate && d > endDate) return false;
      if (departmentFilter && departmentFilter !== 'ALL') {
        return o.items.some((it) => it.department === departmentFilter);
      }
      return true;
    });

  const scopedOrders = filterOrdersByDate(state.orders);
  const branchMetricsList = allBranches.map((b) => computeBranchMetrics(state, b.id));
  const network = computeNetworkMetrics(state, branchScope && branchScope !== 'ALL' ? `BRANCH:${branchScope}` : stateFilter && stateFilter !== 'ALL' ? `STATE:${stateFilter}` : 'ALL');

  let title = REPORT_TYPES.find((r) => r.id === reportType)?.label || 'A2B NEXUS Report';
  let columns = [];
  let rows = [];
  let summary = [
    { label: 'Scope', value: scopeLabel },
    { label: 'Total Revenue', value: formatINR(network.totals.revenue) },
    { label: 'Estimated Net Profit', value: formatINR(network.totals.estimatedNetProfit) },
    { label: 'Total Orders', value: String(network.totals.orders) },
    { label: 'Customers Served', value: String(network.totals.customers) },
  ];

  switch (reportType) {
    case 'daily_sales':
    case 'consolidated_multi_branch':
    case 'branch_performance': {
      columns = [
        'Branch',
        'State',
        'Orders',
        'Customers',
        'Food Rev (₹)',
        'Sweets Rev (₹)',
        'Total Rev (₹)',
        'COGS (₹)',
        'Est. Expenses (₹)',
        'Est. Profit (₹)',
      ];
      rows = branchMetricsList.map((m) => [
        m.name,
        m.state,
        m.orderCount,
        m.customersServed,
        Math.round(m.foodRevenue),
        Math.round(m.sweetsRevenue),
        Math.round(m.revenue),
        Math.round(m.cogs),
        Math.round(m.expenses),
        Math.round(m.estimatedNetProfit),
      ]);
      break;
    }

    case 'state_performance': {
      columns = ['State', 'Branches', 'Orders', 'Customers', 'Food Rev (₹)', 'Sweets Rev (₹)', 'Total Rev (₹)', 'Est. Profit (₹)'];
      rows = network.stateRollups.map((st) => [
        st.state,
        st.branches,
        st.orders,
        st.customers,
        Math.round(st.foodRevenue),
        Math.round(st.sweetsRevenue),
        Math.round(st.revenue),
        Math.round(st.profit),
      ]);
      break;
    }

    case 'customer_traffic': {
      columns = ['Branch', 'State', 'Total Customers', 'Orders', 'Avg Party Size', 'Occupied Tables', 'Waiting Queue'];
      rows = branchMetricsList.map((m) => [
        m.name,
        m.state,
        m.customersServed,
        m.orderCount,
        m.orderCount ? (m.customersServed / m.orderCount).toFixed(1) : '0',
        `${m.occupiedTables}/${m.totalTables}`,
        m.waitingQueueCount,
      ]);
      break;
    }

    case 'pos_counter': {
      columns = ['Branch', 'Counter ID', 'Counter Name', 'Cashier', 'Orders Processed', 'Sales (₹)', 'Status'];
      allBranches.forEach((b) => {
        b.counters.forEach((c) => {
          rows.push([b.name, c.id, c.name, c.cashier, c.ordersProcessed, Math.round(c.salesGenerated), c.status]);
        });
      });
      break;
    }

    case 'inventory': {
      columns = ['Branch', 'Item', 'Category', 'Qty', 'Unit', 'Reorder Level', 'Valuation (₹)', 'Expiry Date', 'Status'];
      allBranches.forEach((b) => {
        b.inventory.forEach((inv) => {
          const st = inv.quantity <= inv.reorderLevel ? 'Low Stock' : 'Healthy';
          rows.push([
            b.name,
            inv.name,
            inv.category,
            inv.quantity,
            inv.unit,
            inv.reorderLevel,
            Math.round(inv.quantity * inv.purchaseCost),
            inv.expiryDate,
            st,
          ]);
        });
      });
      break;
    }

    case 'expiry': {
      columns = ['Branch', 'Type', 'Item / Batch', 'Qty', 'Expiry Date', 'Expiry Status'];
      allBranches.forEach((b) => {
        b.inventory.forEach((inv) => {
          const est = getExpiryStatus(inv.expiryDate);
          if (est !== 'healthy') {
            rows.push([b.name, 'Inventory', `${inv.name} (${inv.batch})`, `${inv.quantity} ${inv.unit}`, inv.expiryDate, est.toUpperCase()]);
          }
        });
        b.sweets.forEach((sw) => {
          sw.batches.forEach((bt) => {
            const est = getExpiryStatus(bt.expiryDate);
            if (bt.qtyKg > 0 && est !== 'healthy') {
              rows.push([b.name, 'Sweets FEFO', `${sw.name} (${bt.batchNo})`, `${bt.qtyKg} kg`, bt.expiryDate, est.toUpperCase()]);
            }
          });
        });
      });
      if (rows.length === 0) {
        rows.push([scopeLabel, 'All Clear', 'No expired or expiring items', '—', '—', 'HEALTHY']);
      }
      break;
    }

    case 'kitchen_productivity': {
      columns = ['Station', 'Total Tickets', 'Completed', 'Active Pending', 'Delayed', 'Avg Prep Time (min)'];
      const scopedKitchen = state.kitchenOrders.filter((k) => branchIds.has(k.branchId));
      const prod = computeStationProductivity(scopedKitchen, state.settings.kitchenTargets);
      rows = prod.map((p) => [p.station, p.total, p.completed, p.pending, p.delayed, p.avgMin]);
      break;
    }

    case 'table_occupancy': {
      columns = ['Branch', 'Table', 'Zone', 'Capacity', 'Status', 'Guests', 'Session ID'];
      allBranches.forEach((b) => {
        b.tables.forEach((t) => {
          rows.push([b.name, t.tableNumber, t.zone, t.capacity, t.status, t.customerCount, t.sessionId || '—']);
        });
      });
      break;
    }

    case 'sweets_sales': {
      columns = ['Branch', 'Sweet', 'Category', 'Price/kg (₹)', 'Sold (kg)', 'Stock (kg)', 'Wastage (kg)', 'Revenue (₹)'];
      allBranches.forEach((b) => {
        b.sweets.forEach((sw) => {
          const stockKg = sw.batches.reduce((acc, bt) => acc + (getExpiryStatus(bt.expiryDate) !== 'expired' ? bt.qtyKg : 0), 0);
          rows.push([
            b.name,
            sw.name,
            sw.category,
            sw.pricePerKg,
            sw.soldKg.toFixed(2),
            stockKg.toFixed(2),
            sw.wastageKg.toFixed(2),
            Math.round(sw.soldKg * sw.pricePerKg),
          ]);
        });
      });
      break;
    }

    case 'food_department': {
      columns = ['Branch', 'Dish', 'Station', 'Price (₹)', 'Produced', 'Sold', 'Wastage', 'Revenue (₹)'];
      allBranches.forEach((b) => {
        b.foodMenu.forEach((fd) => {
          rows.push([b.name, fd.name, fd.station, fd.price, fd.producedQty, fd.soldQty, fd.wastageQty, Math.round(fd.soldQty * fd.price)]);
        });
      });
      break;
    }

    case 'employee_attendance': {
      columns = ['Branch', 'Emp ID', 'Name', 'Department', 'Shift', 'Attendance', 'Work Hrs', 'Overtime'];
      state.employees
        .filter((e) => branchIds.has(e.branchId))
        .forEach((e) => {
          const wh = calculateWorkingHours(e.clockIn, e.clockOut, e.breakMinutes);
          rows.push([
            state.branches[e.branchId]?.name || e.branchId,
            e.id,
            e.name,
            e.department,
            e.shift,
            e.attendance,
            wh.totalHours,
            wh.overtimeHours,
          ]);
        });
      break;
    }

    case 'stock_transfer': {
      columns = ['Transfer ID', 'Source Branch', 'Destination Branch', 'Item', 'Qty', 'Unit', 'Date & Time', 'Initiated By', 'Status'];
      rows = state.stockTransfers.map((tr) => [
        tr.id,
        state.branches[tr.fromBranchId]?.name || tr.fromBranchId,
        state.branches[tr.toBranchId]?.name || tr.toBranchId,
        tr.itemName,
        tr.quantity,
        tr.unit,
        formatIndianDateTime(tr.timestamp),
        tr.initiatedBy,
        tr.status,
      ]);
      break;
    }

    default: {
      columns = ['Bill No', 'Branch', 'Counter', 'Payment', 'Subtotal (₹)', 'Tax (₹)', 'Grand Total (₹)', 'Time'];
      rows = scopedOrders.map((o) => [
        o.billNo,
        state.branches[o.branchId]?.name || o.branchId,
        o.counterId,
        o.paymentMethod,
        o.subtotal,
        o.taxAmount,
        o.grandTotal,
        formatIndianDateTime(o.timestamp),
      ]);
    }
  }

  const safeSlug = scopeLabel.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');
  const titleSlug = title.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');
  const filenameBase = `A2B_${safeSlug}_${titleSlug}`;

  return {
    title,
    scopeLabel,
    dateRangeLabel: `${formatIndianDate(startDate || new Date())} to ${formatIndianDate(endDate || new Date())}`,
    generatedAt: formatIndianDateTime(new Date()),
    summary,
    columns,
    rows,
    filenameBase,
  };
}

export function exportReportPDF(dataset) {
  const doc = new jsPDF({ orientation: dataset.columns.length > 7 ? 'landscape' : 'portrait' });

  // A2B Enterprise Header Bar
  doc.setFillColor(169, 29, 43);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text('A2B NEXUS — Enterprise Operations Report', 14, 11);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('Adyar Ananda Bhavan | DEMO DATA — Fictional Assessment Simulation', 14, 18);

  doc.setTextColor(32, 35, 41);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(dataset.title, 14, 34);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Scope: ${dataset.scopeLabel}`, 14, 41);
  doc.text(`Date Range: ${dataset.dateRangeLabel}   |   Generated: ${dataset.generatedAt}`, 14, 46);

  // Summary strip
  let xPos = 14;
  dataset.summary.slice(0, 4).forEach((s) => {
    doc.setFont('helvetica', 'bold');
    doc.text(`${s.label}: ${s.value}`, xPos, 54);
    xPos += 64;
  });

  autoTable(doc, {
    startY: 60,
    head: [dataset.columns],
    body: dataset.rows,
    theme: 'grid',
    headStyles: { fillColor: [120, 23, 36], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: [32, 35, 41] },
    alternateRowStyles: { fillColor: [247, 244, 237] },
  });

  doc.save(`${dataset.filenameBase}.pdf`);
}

export function exportReportExcel(dataset) {
  const wb = XLSX.utils.book_new();
  const sheetData = [
    ['A2B NEXUS — Enterprise Operations Report (DEMO DATA)'],
    [dataset.title],
    [`Scope: ${dataset.scopeLabel}`, `Date Range: ${dataset.dateRangeLabel}`, `Generated: ${dataset.generatedAt}`],
    [],
    dataset.columns,
    ...dataset.rows,
  ];
  const ws = XLSX.utils.aoa_to_sheet(sheetData);
  XLSX.utils.book_append_sheet(wb, ws, 'A2B Report');
  XLSX.writeFile(wb, `${dataset.filenameBase}.xlsx`);
}

export function exportReportCSV(dataset) {
  const escapeCell = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [
    dataset.columns.map(escapeCell).join(','),
    ...dataset.rows.map((r) => r.map(escapeCell).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${dataset.filenameBase}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportPOSReceiptPDF(order, branchName) {
  const doc = new jsPDF({ unit: 'mm', format: [80, 175] });
  doc.setFillColor(169, 29, 43);
  doc.rect(0, 0, 80, 18, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('A2B — Adyar Ananda Bhavan', 40, 8, { align: 'center' });
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.text(`${branchName} | DEMO RECEIPT`, 40, 14, { align: 'center' });

  doc.setTextColor(32, 35, 41);
  doc.setFontSize(7.5);
  doc.text(`Bill No: ${order.billNo}`, 5, 24);
  doc.text(`Counter: ${order.counterId}   |   Table: ${order.tableNumber}`, 5, 29);
  doc.text(`Date: ${formatIndianDateTime(order.timestamp)}`, 5, 34);
  doc.text(`Payment: ${order.paymentMethod}`, 5, 39);

  autoTable(doc, {
    startY: 43,
    margin: { left: 4, right: 4 },
    head: [['Item', 'Qty', 'Amt']],
    body: order.items.map((it) => [it.name, it.unitLabel, `₹${it.total}`]),
    styles: { fontSize: 6.8, cellPadding: 1.5 },
    headStyles: { fillColor: [120, 23, 36] },
  });

  const y = doc.lastAutoTable.finalY + 5;
  doc.setFontSize(8);
  doc.text(`Subtotal: ₹${order.subtotal}`, 5, y);
  doc.text(`Discount (${order.discountPct}%): -₹${order.discountAmount}`, 5, y + 5);
  doc.text(`GST (${order.gstRate}%): ₹${order.taxAmount}`, 5, y + 10);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`Grand Total: ₹${order.grandTotal}`, 5, y + 17);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.text('Thank you for dining at A2B NEXUS (Demo)', 40, y + 26, { align: 'center' });

  doc.save(`A2B_Receipt_${order.billNo}.pdf`);
}
