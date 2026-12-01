import { format, subDays, addDays, subMinutes, subHours } from 'date-fns';
import {
  BRANCH_DEFINITIONS,
  STANDARD_FOOD_CATALOG,
  STANDARD_SWEETS_CATALOG,
  STANDARD_INVENTORY_TEMPLATE,
  KITCHEN_STATIONS,
} from './catalog';

// Deterministic pseudo-random generator for crisp repeatable demo data
function createRng(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const FIRST_NAMES = [
  'Karthik', 'Priya', 'Arjun', 'Lakshmi', 'Vikram', 'Divya', 'Suresh', 'Anitha',
  'Balaji', 'Kavitha', 'Manoj', 'Deepa', 'Nitin', 'Swathi', 'Rajesh', 'Meera',
  'Praveen', 'Shalini', 'Gokul', 'Nandini', 'Harish', 'Revathi', 'Dinesh', 'Keerthi',
];
const LAST_NAMES = [
  'Subramanian', 'Krishnan', 'Nair', 'Reddy', 'Gowda', 'Iyer', 'Rao', 'Pillai',
  'Venkatesh', 'Murugan', 'Ramasamy', 'Shetty', 'Naidu', 'Natarajan',
];

const DESIGNATIONS_BY_DEPT = {
  Billing: ['Senior Cashier', 'POS Executive'],
  Kitchen: ['Head Chef', 'Sous Chef', 'Dosa Master', 'Tandoor Chef'],
  Service: ['Floor Captain', 'Steward', 'Host Desk'],
  Sweets: ['Master Halwai', 'Sweets Counter Lead'],
  Food: ['Pantry Supervisor', 'Food Quality Lead'],
  Inventory: ['Store Keeper', 'Receiving Executive'],
  Management: ['Branch Manager', 'Shift Supervisor'],
};

const DEPARTMENTS_PATTERN = [
  'Management', 'Management',
  'Billing', 'Billing',
  'Kitchen', 'Kitchen', 'Kitchen', 'Kitchen',
  'Service', 'Service', 'Service',
  'Sweets', 'Sweets',
  'Food',
  'Inventory',
];

function buildEmployees(branch, rng, now) {
  const todayStr = format(now, 'yyyy-MM-dd');
  return DEPARTMENTS_PATTERN.map((dept, idx) => {
    const fName = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)];
    const lName = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
    const desigList = DESIGNATIONS_BY_DEPT[dept];
    const designation = idx === 0 ? 'Branch Manager' : desigList[idx % desigList.length];
    const name = idx === 0 ? branch.manager : `${fName} ${lName}`;

    const shiftIdx = idx % 3;
    const shift =
      shiftIdx === 0
        ? 'Morning (06:00 - 14:00)'
        : shiftIdx === 1
        ? 'General (09:00 - 18:00)'
        : 'Evening (14:00 - 22:00)';

    let attendance = 'Present';
    const roll = rng();
    if (idx > 0 && roll < (branch.healthBias === 'critical' ? 0.22 : 0.12)) {
      attendance = 'Absent';
    } else if (idx > 0 && roll < 0.22) {
      attendance = 'On Break';
    }

    const startHour = shiftIdx === 0 ? 6 : shiftIdx === 1 ? 9 : 13;
    const startMin = Math.floor(rng() * 18);
    const clockInDate = new Date(`${todayStr}T${String(startHour).padStart(2, '0')}:${String(startMin).padStart(2, '0')}:00`);
    const clockIn = attendance === 'Absent' ? null : (clockInDate > now ? subHours(now, 3).toISOString() : clockInDate.toISOString());
    const clockOut = attendance === 'Present' && shiftIdx === 0 && now.getHours() >= 14
      ? new Date(`${todayStr}T14:25:00`).toISOString()
      : null;

    return {
      id: `${branch.code}-EMP-${String(idx + 1).padStart(3, '0')}`,
      name,
      department: dept,
      designation,
      shift,
      branchId: branch.id,
      attendance,
      clockIn,
      clockOut,
      breakMinutes: attendance === 'Absent' ? 0 : 30,
    };
  });
}

function buildTables(branch, rng, now) {
  const capacities = [2, 2, 4, 4, 4, 4, 4, 6, 6, 4, 4, 2, 8, 6, 4];
  const zones = [
    'Express Zone', 'Express Zone', 'Main Dining', 'Main Dining', 'Main Dining',
    'Main Dining', 'Main Dining', 'Family Bay', 'Family Bay', 'Window Bay',
    'Window Bay', 'Express Zone', 'Banquet Bay', 'Family Bay', 'Main Dining',
  ];

  return capacities.map((cap, idx) => {
    const num = idx + 1;
    const roll = rng();
    let status = 'Available';
    if (roll < 0.44) status = 'Occupied';
    else if (roll < 0.56) status = 'Reserved';
    else if (roll < 0.65) status = 'Cleaning';

    const occupiedMinsAgo = 8 + Math.floor(rng() * 38);
    const arrivalTime = status === 'Occupied' ? subMinutes(now, occupiedMinsAgo).toISOString() : null;
    const customerCount = status === 'Occupied' ? Math.max(1, Math.min(cap, Math.ceil(cap * (0.5 + rng() * 0.5)))) : 0;

    return {
      id: `${branch.id}-T${String(num).padStart(2, '0')}`,
      tableNumber: `T-${String(num).padStart(2, '0')}`,
      capacity: cap,
      zone: zones[idx],
      status,
      customerCount,
      sessionId: status === 'Occupied' ? `SESS-${branch.id.slice(0, 2).toUpperCase()}-${100 + num}` : null,
      activeOrderId: null,
      arrivalTime,
    };
  });
}

function buildInventory(branch, rng, now) {
  return STANDARD_INVENTORY_TEMPLATE.map((tpl, idx) => {
    const scale = branch.scaleFactor;
    let qty = +(tpl.avgDaily * (1.8 + rng() * 2.4) * scale).toFixed(1);

    // Deliberate realistic alerts across branches
    if ((branch.id === 'adyar' && (idx === 3 || idx === 17)) ||
        (branch.healthBias === 'critical' && idx % 5 === 0) ||
        (branch.healthBias === 'attention' && idx % 7 === 0)) {
      qty = +(tpl.reorderLevel * (0.45 + rng() * 0.35)).toFixed(1);
    }

    let expiryOffset = tpl.shelfDays;
    if (idx === 3 || idx === 17) expiryOffset = 1; // Expiring tomorrow
    if (branch.id === 'adyar' && idx === 5) expiryOffset = 1; // Malai paneer expiring soon
    if (branch.id === 'kochi' && idx === 4) expiryOffset = -1; // 1 expired item in Kochi for demo alert
    if (branch.id === 'hyderabad' && idx === 16) expiryOffset = -1;

    const purchaseDate = format(subDays(now, Math.max(1, Math.min(10, Math.floor(tpl.shelfDays / 3)))), 'yyyy-MM-dd');
    const expiryDate = format(addDays(now, expiryOffset), 'yyyy-MM-dd');

    return {
      id: `${branch.id}-INV-${String(idx + 1).padStart(3, '0')}`,
      name: tpl.name,
      category: tpl.category,
      quantity: Math.max(0, qty),
      unit: tpl.unit,
      purchaseCost: tpl.purchaseCost,
      supplier: tpl.supplier,
      batch: `B-${branch.code.slice(-2)}-${240 + idx}`,
      purchaseDate,
      expiryDate,
      reorderLevel: Math.round(tpl.reorderLevel * scale),
      avgDailyConsumption: +(tpl.avgDaily * scale).toFixed(1),
    };
  });
}

function buildSweets(branch, rng, now) {
  return STANDARD_SWEETS_CATALOG.map((sw, idx) => {
    const scale = branch.scaleFactor;
    const priceMultiplier = branch.state === 'Karnataka' ? 1.05 : branch.state === 'Telangana' ? 1.03 : 1.0;
    const pricePerKg = Math.round((sw.pricePerKg * priceMultiplier) / 5) * 5;

    // Create 2 FEFO batches per sweet (Batch A expires earlier, Batch B fresher)
    const expAOffset = idx === 7 ? -1 : idx === 1 || idx === 4 ? 1 : 2 + (idx % 4);
    const expBOffset = 6 + (idx % 7);

    const qtyA = +(4 + rng() * 10 * scale).toFixed(2);
    const qtyB = +(8 + rng() * 14 * scale).toFixed(2);
    const soldKg = +(6 + rng() * 18 * scale).toFixed(2);
    const wastageKg = +(0.15 + rng() * 0.6).toFixed(2);

    return {
      id: sw.id,
      name: sw.name,
      category: sw.category,
      pricePerKg,
      costPerKg: sw.costPerKg,
      soldKg,
      wastageKg,
      batches: [
        {
          batchNo: `SW-${branch.code.slice(-2)}-${idx + 1}A`,
          qtyKg: qtyA,
          productionDate: format(subDays(now, 3), 'yyyy-MM-dd'),
          expiryDate: format(addDays(now, expAOffset), 'yyyy-MM-dd'),
        },
        {
          batchNo: `SW-${branch.code.slice(-2)}-${idx + 1}B`,
          qtyKg: qtyB,
          productionDate: format(subDays(now, 1), 'yyyy-MM-dd'),
          expiryDate: format(addDays(now, expBOffset), 'yyyy-MM-dd'),
        },
      ],
    };
  });
}

function buildFoodMenu(branch, rng) {
  const priceMultiplier = branch.state === 'Karnataka' ? 1.05 : branch.state === 'Telangana' ? 1.04 : 1.0;
  return STANDARD_FOOD_CATALOG.map((fd, idx) => {
    const scale = branch.scaleFactor;
    const price = Math.round((fd.basePrice * priceMultiplier) / 5) * 5;
    const soldQty = Math.round((14 + rng() * 38) * scale);
    const producedQty = soldQty + Math.round(6 + rng() * 14);
    const wastageQty = idx % 4 === 0 ? Math.round(1 + rng() * 3) : 0;

    return {
      ...fd,
      price,
      available: true,
      producedQty,
      soldQty,
      wastageQty,
    };
  });
}

function buildHistoricalSales(branch, rng, now) {
  const days = [];
  for (let d = 7; d >= 1; d--) {
    const dateObj = subDays(now, d);
    const isWeekend = dateObj.getDay() === 0 || dateObj.getDay() === 6;
    const mult = branch.scaleFactor * (isWeekend ? 1.24 : 0.92 + rng() * 0.16);
    const foodRev = Math.round(32000 * mult);
    const sweetsRev = Math.round(18000 * mult);
    const revenue = foodRev + sweetsRev;
    const orders = Math.round(34 * mult);
    const customers = Math.round(orders * 2.4);
    const cogs = Math.round(revenue * 0.39);
    const expenses = Math.round(branch.baseDailyExpenses * (0.95 + rng() * 0.1));
    const wastageCost = Math.round(revenue * (branch.healthBias === 'critical' ? 0.032 : 0.016));

    days.push({
      date: format(dateObj, 'yyyy-MM-dd'),
      label: format(dateObj, 'dd MMM'),
      revenue,
      foodRev,
      sweetsRev,
      orders,
      customers,
      cogs,
      expenses,
      wastageCost,
    });
  }
  return days;
}

function buildSeededOrdersAndKitchen(branch, foodMenu, sweets, tables, employees, rng, now) {
  const orderCount = branch.isPrimary ? 34 : Math.round(24 * branch.scaleFactor + 6);
  const orders = [];
  const kitchenOrders = [];
  const paymentMethods = ['UPI', 'UPI', 'Card', 'Cash'];
  const billers = employees.filter((e) => e.department === 'Billing');
  const occupiedTables = tables.filter((t) => t.status === 'Occupied');

  let c1Sales = 0;
  let c1Count = 0;
  let c2Sales = 0;
  let c2Count = 0;

  // Spread orders across realistic peak hours today (07:30 to current hour)
  const peakHoursPool = [8, 8, 9, 9, 10, 12, 13, 13, 14, 16, 17, 18, 19, 20, 20];

  for (let i = 0; i < orderCount; i++) {
    const isRecent = i >= orderCount - 7;
    const hour = isRecent
      ? Math.max(7, now.getHours() - Math.floor((orderCount - i) / 3))
      : peakHoursPool[i % peakHoursPool.length];
    const min = Math.floor(rng() * 55);
    const orderTime = new Date(now);
    orderTime.setHours(Math.min(now.getHours(), hour), min, 0, 0);
    if (orderTime > now) {
      orderTime.setTime(subMinutes(now, (orderCount - i) * 6).getTime());
    }

    const items = [];
    const foodPickCount = 2 + Math.floor(rng() * 3);
    for (let f = 0; f < foodPickCount; f++) {
      const fd = foodMenu[Math.floor(rng() * foodMenu.length)];
      const qty = 1 + Math.floor(rng() * 3);
      items.push({
        id: fd.id,
        name: fd.name,
        department: 'Food',
        station: fd.station,
        qty,
        unitLabel: `${qty} plate`,
        unitPrice: fd.price,
        cost: fd.cost * qty,
        total: fd.price * qty,
        expectedPrepMin: fd.expectedPrepMin,
      });
    }

    // 55% of orders also include weight-based sweets
    if (rng() < 0.55) {
      const sw = sweets[Math.floor(rng() * sweets.length)];
      const gramsOptions = [250, 500, 750, 1000];
      const grams = gramsOptions[Math.floor(rng() * gramsOptions.length)];
      const kg = grams / 1000;
      const total = Math.round(sw.pricePerKg * kg);
      items.push({
        id: sw.id,
        name: sw.name,
        department: 'Sweets',
        grams,
        qtyKg: kg,
        unitLabel: grams >= 1000 ? '1 kg' : `${grams} g`,
        unitPrice: sw.pricePerKg,
        cost: Math.round(sw.costPerKg * kg),
        total,
      });
    }

    const subtotal = items.reduce((acc, it) => acc + it.total, 0);
    const discountPct = i % 7 === 0 ? 5 : 0;
    const discountAmount = Math.round((subtotal * discountPct) / 100);
    const gstRate = 5;
    const taxAmount = Math.round(((subtotal - discountAmount) * gstRate) / 100);
    const grandTotal = subtotal - discountAmount + taxAmount;
    const counterId = i % 2 === 0 ? 'C1' : 'C2';
    const paymentMethod = paymentMethods[Math.floor(rng() * paymentMethods.length)];
    const customerCount = 1 + Math.floor(rng() * 4);

    if (counterId === 'C1') {
      c1Sales += grandTotal;
      c1Count += 1;
    } else {
      c2Sales += grandTotal;
      c2Count += 1;
    }

    const linkedTable = isRecent && occupiedTables.length > 0 ? occupiedTables[i % occupiedTables.length] : null;
    const billNo = `${branch.code.replace('A2B-', '')}-${format(now, 'ddMM')}-${String(101 + i)}`;
    const orderId = `${branch.id}-ORD-${1001 + i}`;

    if (linkedTable && !linkedTable.activeOrderId) {
      linkedTable.activeOrderId = orderId;
    }

    orders.push({
      id: orderId,
      billNo,
      branchId: branch.id,
      counterId,
      tableId: linkedTable ? linkedTable.id : null,
      tableNumber: linkedTable ? linkedTable.tableNumber : 'Counter / Takeaway',
      sessionId: linkedTable ? linkedTable.sessionId : `WALK-${200 + i}`,
      customerCount,
      items,
      subtotal,
      discountPct,
      discountAmount,
      gstRate,
      taxAmount,
      grandTotal,
      paymentMethod,
      timestamp: orderTime.toISOString(),
      status: 'Completed',
    });

    // Generate KDS kitchen tickets for food items
    const foodItems = items.filter((it) => it.department === 'Food');
    foodItems.forEach((fi, fiIdx) => {
      let kStatus = 'Served';
      let receivedAt = orderTime;
      let prepStartedAt = addMinutesSafe(orderTime, 1);
      let completedAt = addMinutesSafe(orderTime, Math.max(4, fi.expectedPrepMin - 1));

      if (i === orderCount - 1) {
        kStatus = fiIdx === 0 ? 'Pending' : 'Accepted';
        receivedAt = subMinutes(now, 4);
        prepStartedAt = kStatus === 'Accepted' ? subMinutes(now, 2) : null;
        completedAt = null;
      } else if (i === orderCount - 2) {
        // Deliberate delayed order for KDS demo!
        kStatus = 'Preparing';
        receivedAt = subMinutes(now, fi.expectedPrepMin + 9);
        prepStartedAt = subMinutes(now, fi.expectedPrepMin + 7);
        completedAt = null;
      } else if (i === orderCount - 3) {
        kStatus = fiIdx === 0 ? 'Ready' : 'Preparing';
        receivedAt = subMinutes(now, 7);
        prepStartedAt = subMinutes(now, 5);
        completedAt = kStatus === 'Ready' ? subMinutes(now, 1) : null;
      } else if (i === orderCount - 4 && branch.healthBias === 'critical') {
        kStatus = 'Preparing';
        receivedAt = subMinutes(now, fi.expectedPrepMin + 12);
        prepStartedAt = subMinutes(now, fi.expectedPrepMin + 10);
        completedAt = null;
      }

      kitchenOrders.push({
        id: `${orderId}-K${fiIdx + 1}`,
        orderId,
        billNo,
        branchId: branch.id,
        dishId: fi.id,
        dishName: fi.name,
        quantity: fi.qty,
        station: fi.station || KITCHEN_STATIONS[0],
        priority: i >= orderCount - 2 ? 'Rush' : 'Normal',
        status: kStatus,
        receivedAt: receivedAt.toISOString(),
        prepStartedAt: prepStartedAt ? prepStartedAt.toISOString() : null,
        completedAt: completedAt ? completedAt.toISOString() : null,
        expectedPrepMin: fi.expectedPrepMin,
        tableNumber: linkedTable ? linkedTable.tableNumber : 'Takeaway',
      });
    });
  }

  const counters = [
    {
      id: 'C1',
      name: 'Counter 1 (Main POS)',
      cashier: billers[0]?.name || 'Senior Cashier',
      status: 'Active',
      ordersProcessed: c1Count,
      salesGenerated: c1Sales,
    },
    {
      id: 'C2',
      name: 'Counter 2 (Sweets & Express)',
      cashier: billers[1]?.name || 'POS Executive',
      status: 'Active',
      ordersProcessed: c2Count,
      salesGenerated: c2Sales,
    },
  ];

  return { orders, kitchenOrders, counters };
}

function addMinutesSafe(dateObj, mins) {
  return new Date(dateObj.getTime() + mins * 60000);
}

function buildQueue(branch, rng, now) {
  const count = branch.isPrimary ? 4 : 2;
  const items = [];
  for (let i = 0; i < count; i++) {
    items.push({
      id: `${branch.id}-Q-${101 + i}`,
      sessionId: `GUEST-${branch.code.slice(-2)}${410 + i}`,
      groupSize: [2, 4, 3, 6][i % 4],
      arrivalTime: subMinutes(now, 14 - i * 3).toISOString(),
      status: 'Waiting',
      preference: i % 2 === 0 ? 'Main Dining' : 'Family Bay',
      assignedTableId: null,
      seatedTime: null,
      departureTime: null,
    });
  }
  return items;
}

export function createInitialState() {
  const now = new Date();
  const branches = {};
  let allOrders = [];
  let allKitchenOrders = [];
  let allQueue = [];
  let allEmployees = [];

  BRANCH_DEFINITIONS.forEach((def, bIdx) => {
    const rng = createRng(4200 + bIdx * 137);
    const employees = buildEmployees(def, rng, now);
    const tables = buildTables(def, rng, now);
    const inventory = buildInventory(def, rng, now);
    const sweets = buildSweets(def, rng, now);
    const foodMenu = buildFoodMenu(def, rng);
    const historicalSales = buildHistoricalSales(def, rng, now);
    const { orders, kitchenOrders, counters } = buildSeededOrdersAndKitchen(
      def,
      foodMenu,
      sweets,
      tables,
      employees,
      rng,
      now
    );
    const queue = buildQueue(def, rng, now);

    branches[def.id] = {
      ...def,
      counters,
      tables,
      inventory,
      sweets,
      foodMenu,
      historicalSales,
      inventoryMovements: [
        {
          id: `${def.id}-MOV-1`,
          itemName: 'Pure Cow Ghee',
          type: 'Purchase Entry',
          delta: 20,
          unit: 'L',
          timestamp: subHours(now, 4).toISOString(),
          actor: 'Store Receiving',
          note: 'Morning Commissary Dispatch (DEMO)',
        },
        {
          id: `${def.id}-MOV-2`,
          itemName: 'Dosa Batter',
          type: 'Production Consumption',
          delta: -12.5,
          unit: 'kg',
          timestamp: subHours(now, 2).toISOString(),
          actor: 'South Indian Kitchen',
          note: 'Breakfast peak service (DEMO)',
        },
      ],
    };

    allOrders = allOrders.concat(orders);
    allKitchenOrders = allKitchenOrders.concat(kitchenOrders);
    allQueue = allQueue.concat(
      queue.map((q) => ({ ...q, branchId: def.id }))
    );
    allEmployees = allEmployees.concat(employees);
  });

  const yesterdayKey = format(subDays(now, 1), 'yyyy-MM-dd');
  const eodClosings = BRANCH_DEFINITIONS.filter((b) => b.id !== 'kochi').map((b) => {
    const hist = branches[b.id].historicalSales[branches[b.id].historicalSales.length - 1];
    return {
      id: `EOD-${b.id}-${yesterdayKey}`,
      branchId: b.id,
      branchName: b.name,
      date: yesterdayKey,
      revenue: hist.revenue,
      cogs: hist.cogs,
      expenses: hist.expenses,
      estimatedProfit: hist.revenue - hist.cogs - hist.expenses,
      orders: hist.orders,
      customers: hist.customers,
      closedBy: b.manager,
      closedAt: new Date(`${yesterdayKey}T22:45:00`).toISOString(),
      status: 'Closed',
    };
  });

  const stockTransfers = [
    {
      id: 'TRF-1001',
      fromBranchId: 'adyar',
      toBranchId: 'tnagar',
      itemName: 'Pure Cow Ghee',
      quantity: 12,
      unit: 'L',
      timestamp: subHours(now, 5).toISOString(),
      initiatedBy: 'Central Operations (Demo)',
      status: 'Completed',
      note: 'DEMO TRANSFER — Weekend sweet batch balancing',
    },
    {
      id: 'TRF-1002',
      fromBranchId: 'bengaluru',
      toBranchId: 'mysuru',
      itemName: 'Cashew W240 Grade',
      quantity: 8,
      unit: 'kg',
      timestamp: subDays(now, 1).toISOString(),
      initiatedBy: 'Central Operations (Demo)',
      status: 'Completed',
      note: 'DEMO TRANSFER — Kaju Katli festive demand support',
    },
  ];

  const notifications = [
    {
      id: 'NOTIF-1',
      level: 'branch',
      branchId: 'adyar',
      severity: 'Warning',
      title: 'Low Stock: Full Cream Milk & Coconut Chutney Mix',
      message: 'Stock below reorder threshold at A2B Adyar. Automated reorder suggestion ready.',
      timestamp: subMinutes(now, 24).toISOString(),
      read: false,
    },
    {
      id: 'NOTIF-2',
      level: 'branch',
      branchId: 'adyar',
      severity: 'Critical',
      title: 'Kitchen Prep SLA Exceeded',
      message: 'Active rush order in South Indian / Tandoor station has exceeded target preparation time.',
      timestamp: subMinutes(now, 9).toISOString(),
      read: false,
    },
    {
      id: 'NOTIF-3',
      level: 'branch',
      branchId: 'adyar',
      severity: 'Warning',
      title: 'Sweets FEFO Expiry Alert',
      message: 'Batch A of Badam Halwa & Rasmalai expires within 24 hours. Prioritize counter sale.',
      timestamp: subHours(now, 1).toISOString(),
      read: false,
    },
    {
      id: 'NOTIF-4',
      level: 'central',
      branchId: 'kochi',
      severity: 'Critical',
      title: 'Pending EOD Closing: A2B Kochi',
      message: `Business day closing for ${yesterdayKey} has not been submitted by A2B Kochi.`,
      timestamp: subHours(now, 3).toISOString(),
      read: false,
    },
    {
      id: 'NOTIF-5',
      level: 'central',
      branchId: 'hyderabad',
      severity: 'Critical',
      title: 'Critical Inventory & Kitchen Delay: A2B Hyderabad',
      message: 'Multiple inventory items below reorder level and 1 expired dairy batch flagged.',
      timestamp: subMinutes(now, 45).toISOString(),
      read: false,
    },
    {
      id: 'NOTIF-6',
      level: 'central',
      branchId: 'adyar',
      severity: 'Informational',
      title: 'Cross-Branch Stock Transfer Recorded',
      message: '12 L Pure Cow Ghee transferred from A2B Adyar to A2B T. Nagar (DEMO DATA).',
      timestamp: subHours(now, 5).toISOString(),
      read: true,
    },
  ];

  const auditLogs = [
    {
      id: 'AUD-1',
      user: 'Central Operations (Demo)',
      role: 'Super Admin',
      branchId: 'adyar',
      action: 'Cross-Branch Stock Transfer',
      module: 'Stock Transfers',
      timestamp: subHours(now, 5).toISOString(),
      previousValue: 'Adyar Ghee: 42 L',
      newValue: 'Adyar Ghee: 30 L | T. Nagar +12 L',
    },
    {
      id: 'AUD-2',
      user: 'Karthikeyan Sundaram',
      role: 'Branch Manager',
      branchId: 'adyar',
      action: 'EOD Business Day Closed',
      module: 'End-of-Day Closing',
      timestamp: new Date(`${yesterdayKey}T22:45:00`).toISOString(),
      previousValue: 'Status: Open',
      newValue: 'Status: Closed (Yesterday)',
    },
  ];

  const settings = {
    gstFoodPct: 5,
    gstSweetsPct: 5,
    currency: 'INR',
    dateFormat: 'dd MMM yyyy',
    kitchenTargets: {
      'South Indian': 8,
      'North Indian': 13,
      Tandoor: 14,
      Snacks: 6,
      Beverages: 5,
      Desserts: 5,
    },
    reportBrandFooter: 'A2B NEXUS — Fictional Enterprise Demo Data (Not Verified Official Records)',
    autoDeductRecipes: true,
  };

  return {
    version: '1.0.0',
    session: {
      isAuthenticated: false,
      userName: 'Arvind Subramanian',
      role: 'Super Admin',
      assignedBranchId: 'adyar',
    },
    scope: 'ALL', // 'ALL' | 'STATE:<state>' | 'BRANCH:<id>'
    activeBranchId: 'adyar',
    branches,
    orders: allOrders,
    kitchenOrders: allKitchenOrders,
    queue: allQueue,
    employees: allEmployees,
    stockTransfers,
    notifications,
    eodClosings,
    auditLogs,
    settings,
  };
}
