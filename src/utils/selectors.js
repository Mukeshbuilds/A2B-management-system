import { getExpiryStatus, minutesBetween, calculateWorkingHours, getTodayKey } from './formatters';
import { BRANCH_DEFINITIONS, KITCHEN_STATIONS } from '../data/catalog';

export function getBranchesInScope(state, overrideScope = null) {
  const scope = overrideScope || state.scope;
  const allBranches = Object.values(state.branches);
  if (!scope || scope === 'ALL') return allBranches;
  if (scope.startsWith('STATE:')) {
    const st = scope.replace('STATE:', '');
    return allBranches.filter((b) => b.state === st);
  }
  if (scope.startsWith('BRANCH:')) {
    const id = scope.replace('BRANCH:', '');
    return allBranches.filter((b) => b.id === id);
  }
  return allBranches;
}

export function computeBranchMetrics(state, branchId) {
  const branch = state.branches[branchId];
  if (!branch) return null;

  const orders = state.orders.filter((o) => o.branchId === branchId);
  const kitchenOrders = state.kitchenOrders.filter((k) => k.branchId === branchId);
  const queue = state.queue.filter((q) => q.branchId === branchId);
  const employees = state.employees.filter((e) => e.branchId === branchId);

  const revenue = orders.reduce((s, o) => s + o.grandTotal, 0);
  const subtotal = orders.reduce((s, o) => s + o.subtotal, 0);
  const discounts = orders.reduce((s, o) => s + o.discountAmount, 0);
  const tax = orders.reduce((s, o) => s + o.taxAmount, 0);

  let foodRevenue = 0;
  let sweetsRevenue = 0;
  let cogs = 0;
  orders.forEach((o) => {
    o.items.forEach((it) => {
      if (it.department === 'Sweets') sweetsRevenue += it.total;
      else foodRevenue += it.total;
      cogs += it.cost || Math.round(it.total * 0.4);
    });
  });

  const expenses = branch.baseDailyExpenses;
  const estimatedNetProfit = revenue - cogs - expenses;
  const orderCount = orders.length;
  const customersServed = orders.reduce((s, o) => s + (o.customerCount || 1), 0);
  const aov = orderCount > 0 ? Math.round(revenue / orderCount) : 0;

  // Payment breakdown
  const paymentBreakdown = { Cash: 0, UPI: 0, Card: 0 };
  orders.forEach((o) => {
    paymentBreakdown[o.paymentMethod] = (paymentBreakdown[o.paymentMethod] || 0) + o.grandTotal;
  });

  // Tables
  const totalTables = branch.tables.length;
  const availableTables = branch.tables.filter((t) => t.status === 'Available').length;
  const occupiedTables = branch.tables.filter((t) => t.status === 'Occupied').length;
  const reservedTables = branch.tables.filter((t) => t.status === 'Reserved').length;
  const cleaningTables = branch.tables.filter((t) => t.status === 'Cleaning').length;
  const tableOccupancyPct = totalTables > 0 ? Math.round((occupiedTables / totalTables) * 100) : 0;

  // Employees
  const totalEmployees = employees.length;
  const presentEmployees = employees.filter((e) => e.attendance === 'Present' || e.attendance === 'On Break').length;
  const absentEmployees = employees.filter((e) => e.attendance === 'Absent').length;
  const attendancePct = totalEmployees > 0 ? Math.round((presentEmployees / totalEmployees) * 100) : 0;
  let totalWorkHours = 0;
  let totalOvertime = 0;
  employees.forEach((e) => {
    if (e.clockIn) {
      const wh = calculateWorkingHours(e.clockIn, e.clockOut, e.breakMinutes);
      totalWorkHours += wh.totalHours;
      totalOvertime += wh.overtimeHours;
    }
  });

  // Kitchen
  const pendingKitchen = kitchenOrders.filter((k) => ['Pending', 'Accepted', 'Preparing'].includes(k.status));
  const completedKitchen = kitchenOrders.filter((k) => ['Ready', 'Served'].includes(k.status));
  const nowIso = new Date().toISOString();
  const delayedKitchen = pendingKitchen.filter((k) => {
    const elapsed = minutesBetween(k.receivedAt, nowIso);
    const target = state.settings?.kitchenTargets?.[k.station] || k.expectedPrepMin || 10;
    return elapsed > target;
  });

  let prepSum = 0;
  let prepCount = 0;
  completedKitchen.forEach((k) => {
    if (k.prepStartedAt && k.completedAt) {
      prepSum += Math.max(2, minutesBetween(k.prepStartedAt, k.completedAt));
      prepCount += 1;
    }
  });
  const avgPrepTimeMin = prepCount > 0 ? +(prepSum / prepCount).toFixed(1) : 7.5;

  // Inventory & Sweets Expiry
  const lowStockItems = branch.inventory.filter((inv) => inv.quantity <= inv.reorderLevel);
  const expiringInventory = branch.inventory.filter((inv) => getExpiryStatus(inv.expiryDate) === 'expiring_soon');
  const expiredInventory = branch.inventory.filter((inv) => getExpiryStatus(inv.expiryDate) === 'expired');

  const expiredSweetBatches = [];
  const expiringSweetBatches = [];
  let sweetsStockKg = 0;
  let sweetsWastageKg = 0;
  branch.sweets.forEach((sw) => {
    sweetsWastageKg += sw.wastageKg || 0;
    sw.batches.forEach((b) => {
      if (b.qtyKg <= 0) return;
      const st = getExpiryStatus(b.expiryDate);
      if (st === 'expired') expiredSweetBatches.push({ sweet: sw.name, ...b });
      else {
        sweetsStockKg += b.qtyKg;
        if (st === 'expiring_soon') expiringSweetBatches.push({ sweet: sw.name, ...b });
      }
    });
  });

  const foodWastageUnits = branch.foodMenu.reduce((s, f) => s + (f.wastageQty || 0), 0);
  const foodWastageValue = branch.foodMenu.reduce((s, f) => s + (f.wastageQty || 0) * f.cost, 0);
  const sweetsWastageValue = branch.sweets.reduce((s, sw) => s + (sw.wastageKg || 0) * sw.costPerKg, 0);
  const totalWastageValue = Math.round(foodWastageValue + sweetsWastageValue);

  const criticalAlertsCount =
    expiredInventory.length +
    expiredSweetBatches.length +
    delayedKitchen.length +
    (lowStockItems.length >= 4 ? 1 : 0);

  const warningAlertsCount =
    lowStockItems.length + expiringInventory.length + expiringSweetBatches.length;

  let operationalHealth = 'normal';
  if (criticalAlertsCount > 0 || delayedKitchen.length >= 2 || expiredInventory.length > 0) {
    operationalHealth = 'critical';
  } else if (warningAlertsCount >= 3 || delayedKitchen.length === 1 || absentEmployees >= 3) {
    operationalHealth = 'attention';
  }

  const waitingQueueCount = queue.filter((q) => q.status === 'Waiting').length;
  const todayKey = getTodayKey();
  const isTodayClosed = state.eodClosings.some((c) => c.branchId === branchId && c.date === todayKey);

  const inventoryValuation = Math.round(
    branch.inventory.reduce((s, i) => s + i.quantity * i.purchaseCost, 0)
  );

  // Inventory efficiency score (higher is better, 0-100)
  const inventoryEfficiency = Math.max(
    55,
    Math.min(
      99,
      Math.round(100 - lowStockItems.length * 4 - expiredInventory.length * 10 - expiringInventory.length * 2)
    )
  );

  return {
    branchId,
    name: branch.name,
    code: branch.code,
    city: branch.city,
    state: branch.state,
    manager: branch.manager,
    mapCoords: branch.mapCoords,
    revenue,
    subtotal,
    discounts,
    tax,
    foodRevenue,
    sweetsRevenue,
    cogs,
    expenses,
    estimatedNetProfit,
    orderCount,
    customersServed,
    aov,
    paymentBreakdown,
    totalTables,
    availableTables,
    occupiedTables,
    reservedTables,
    cleaningTables,
    tableOccupancyPct,
    totalEmployees,
    presentEmployees,
    absentEmployees,
    attendancePct,
    totalWorkHours: +totalWorkHours.toFixed(1),
    totalOvertime: +totalOvertime.toFixed(1),
    pendingKitchenCount: pendingKitchen.length,
    completedKitchenCount: completedKitchen.length,
    delayedKitchenCount: delayedKitchen.length,
    avgPrepTimeMin,
    lowStockCount: lowStockItems.length,
    expiringInventoryCount: expiringInventory.length,
    expiredInventoryCount: expiredInventory.length,
    expiringSweetBatchesCount: expiringSweetBatches.length,
    expiredSweetBatchesCount: expiredSweetBatches.length,
    criticalAlertsCount,
    warningAlertsCount,
    operationalHealth,
    waitingQueueCount,
    totalWastageValue,
    foodWastageUnits,
    sweetsWastageKg: +sweetsWastageKg.toFixed(2),
    sweetsStockKg: +sweetsStockKg.toFixed(2),
    inventoryValuation,
    inventoryEfficiency,
    isTodayClosed,
    orders,
    kitchenOrders,
    historicalSales: branch.historicalSales,
  };
}

export function computeNetworkMetrics(state, scopeOverride = null) {
  const branches = getBranchesInScope(state, scopeOverride);
  const branchMetrics = branches.map((b) => computeBranchMetrics(state, b.id));

  const totals = branchMetrics.reduce(
    (acc, m) => {
      acc.revenue += m.revenue;
      acc.foodRevenue += m.foodRevenue;
      acc.sweetsRevenue += m.sweetsRevenue;
      acc.cogs += m.cogs;
      acc.expenses += m.expenses;
      acc.estimatedNetProfit += m.estimatedNetProfit;
      acc.orders += m.orderCount;
      acc.customers += m.customersServed;
      acc.totalEmployees += m.totalEmployees;
      acc.presentEmployees += m.presentEmployees;
      acc.occupiedTables += m.occupiedTables;
      acc.totalTables += m.totalTables;
      acc.pendingKitchen += m.pendingKitchenCount;
      acc.delayedKitchen += m.delayedKitchenCount;
      acc.criticalInventoryAlerts += m.lowStockCount + m.expiredInventoryCount + m.expiringInventoryCount;
      acc.wastageValue += m.totalWastageValue;
      return acc;
    },
    {
      revenue: 0,
      foodRevenue: 0,
      sweetsRevenue: 0,
      cogs: 0,
      expenses: 0,
      estimatedNetProfit: 0,
      orders: 0,
      customers: 0,
      totalEmployees: 0,
      presentEmployees: 0,
      occupiedTables: 0,
      totalTables: 0,
      pendingKitchen: 0,
      delayedKitchen: 0,
      criticalInventoryAlerts: 0,
      wastageValue: 0,
    }
  );

  const statesCovered = [...new Set(branches.map((b) => b.state))];
  const sortedByRev = [...branchMetrics].sort((a, b) => b.revenue - a.revenue);
  const sortedByTraffic = [...branchMetrics].sort((a, b) => b.customersServed - a.customersServed);
  const sortedByPrep = [...branchMetrics].sort((a, b) => a.avgPrepTimeMin - b.avgPrepTimeMin);
  const sortedByAlerts = [...branchMetrics].sort((a, b) => b.criticalAlertsCount - a.criticalAlertsCount);

  // State-wise aggregation
  const stateMap = {};
  branchMetrics.forEach((m) => {
    if (!stateMap[m.state]) {
      stateMap[m.state] = {
        state: m.state,
        branches: 0,
        revenue: 0,
        foodRevenue: 0,
        sweetsRevenue: 0,
        orders: 0,
        customers: 0,
        profit: 0,
        presentEmployees: 0,
        totalEmployees: 0,
      };
    }
    const st = stateMap[m.state];
    st.branches += 1;
    st.revenue += m.revenue;
    st.foodRevenue += m.foodRevenue;
    st.sweetsRevenue += m.sweetsRevenue;
    st.orders += m.orderCount;
    st.customers += m.customersServed;
    st.profit += m.estimatedNetProfit;
    st.presentEmployees += m.presentEmployees;
    st.totalEmployees += m.totalEmployees;
  });

  // 7-day trend aggregated across scoped branches
  const trendMap = {};
  branches.forEach((b) => {
    b.historicalSales.forEach((d) => {
      if (!trendMap[d.date]) {
        trendMap[d.date] = { date: d.date, label: d.label, revenue: 0, foodRev: 0, sweetsRev: 0, orders: 0, customers: 0 };
      }
      trendMap[d.date].revenue += d.revenue;
      trendMap[d.date].foodRev += d.foodRev;
      trendMap[d.date].sweetsRev += d.sweetsRev;
      trendMap[d.date].orders += d.orders;
      trendMap[d.date].customers += d.customers;
    });
  });
  const todayLabel = 'Today';
  const weeklyTrend = [
    ...Object.values(trendMap).sort((a, b) => a.date.localeCompare(b.date)),
    {
      date: getTodayKey(),
      label: todayLabel,
      revenue: totals.revenue,
      foodRev: totals.foodRevenue,
      sweetsRev: totals.sweetsRevenue,
      orders: totals.orders,
      customers: totals.customers,
    },
  ];

  return {
    branchCount: branches.length,
    statesCovered,
    totals,
    branchMetrics,
    rankings: sortedByRev,
    stateRollups: Object.values(stateMap).sort((a, b) => b.revenue - a.revenue),
    weeklyTrend,
    highlights: {
      highestRevenueBranch: sortedByRev[0] || null,
      highestTrafficBranch: sortedByTraffic[0] || null,
      lowestPrepBranch: sortedByPrep[0] || null,
      criticalInventoryBranch: sortedByAlerts[0] || null,
      bestDepartment: totals.foodRevenue >= totals.sweetsRevenue ? 'Restaurant Food' : 'Sweets & Savouries',
    },
    operationalGroups: {
      normal: branchMetrics.filter((m) => m.operationalHealth === 'normal'),
      attention: branchMetrics.filter((m) => m.operationalHealth === 'attention'),
      critical: branchMetrics.filter((m) => m.operationalHealth === 'critical'),
    },
  };
}

export function computeHourlyTraffic(orders) {
  const buckets = {};
  for (let h = 7; h <= 22; h++) {
    const label = `${String(h).padStart(2, '0')}:00`;
    buckets[h] = { hour: h, label, orders: 0, customers: 0, revenue: 0 };
  }
  orders.forEach((o) => {
    const hr = new Date(o.timestamp).getHours();
    if (buckets[hr]) {
      buckets[hr].orders += 1;
      buckets[hr].customers += o.customerCount || 1;
      buckets[hr].revenue += o.grandTotal;
    }
  });
  return Object.values(buckets);
}

export function computeStationProductivity(kitchenOrders, targets = {}) {
  const nowIso = new Date().toISOString();
  return KITCHEN_STATIONS.map((station) => {
    const list = kitchenOrders.filter((k) => k.station === station);
    const completed = list.filter((k) => ['Ready', 'Served'].includes(k.status));
    const pending = list.filter((k) => ['Pending', 'Accepted', 'Preparing'].includes(k.status));
    const delayed = pending.filter((k) => minutesBetween(k.receivedAt, nowIso) > (targets[station] || k.expectedPrepMin || 10));
    let avgMin = 0;
    if (completed.length > 0) {
      const sum = completed.reduce((acc, k) => {
        if (k.prepStartedAt && k.completedAt) {
          return acc + Math.max(2, minutesBetween(k.prepStartedAt, k.completedAt));
        }
        return acc + (k.expectedPrepMin || 7);
      }, 0);
      avgMin = +(sum / completed.length).toFixed(1);
    }
    return {
      station,
      total: list.length,
      completed: completed.length,
      pending: pending.length,
      delayed: delayed.length,
      avgMin,
    };
  });
}

export function getBranchDefinition(branchId) {
  return BRANCH_DEFINITIONS.find((b) => b.id === branchId) || BRANCH_DEFINITIONS[0];
}
