import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { createInitialState } from '../data/seedData';
import { getExpiryStatus, getTodayKey } from '../utils/formatters';

const STORAGE_KEY = 'a2b_nexus_demo_state_v1';

const NexusContext = createContext(null);

function appendAudit(state, { user, role, branchId, action, module, previousValue = '—', newValue = '—' }) {
  const entry = {
    id: `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    user: user || state.session.userName,
    role: role || state.session.role,
    branchId: branchId || state.activeBranchId,
    action,
    module,
    timestamp: new Date().toISOString(),
    previousValue,
    newValue,
  };
  return [entry, ...state.auditLogs].slice(0, 150);
}

function appendNotification(state, notif) {
  const entry = {
    id: `NOTIF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    read: false,
    ...notif,
  };
  return [entry, ...state.notifications].slice(0, 100);
}

function nexusReducer(state, action) {
  switch (action.type) {
    case 'LOGIN': {
      const { userName, role, branchId } = action.payload;
      const targetBranch = branchId || state.activeBranchId || 'adyar';
      const isCentral = role === 'Super Admin' || role === 'Central Operations Manager';
      return {
        ...state,
        session: {
          isAuthenticated: true,
          userName: userName || 'Enterprise Operator',
          role,
          assignedBranchId: targetBranch,
        },
        activeBranchId: targetBranch,
        scope: isCentral ? 'ALL' : `BRANCH:${targetBranch}`,
        auditLogs: appendAudit(state, {
          user: userName || 'Enterprise Operator',
          role,
          branchId: targetBranch,
          action: 'User Signed In (Demo)',
          module: 'Authentication',
          newValue: `${role} @ ${targetBranch.toUpperCase()}`,
        }),
      };
    }

    case 'LOGOUT':
      return {
        ...state,
        session: {
          ...state.session,
          isAuthenticated: false,
        },
      };

    case 'SWITCH_ROLE': {
      const { role, branchId } = action.payload;
      const targetBranch = branchId || state.activeBranchId;
      const isCentral = role === 'Super Admin' || role === 'Central Operations Manager';
      return {
        ...state,
        session: {
          ...state.session,
          role,
          assignedBranchId: targetBranch,
        },
        activeBranchId: targetBranch,
        scope: isCentral ? state.scope : `BRANCH:${targetBranch}`,
      };
    }

    case 'SET_SCOPE': {
      const scope = action.payload;
      let activeBranchId = state.activeBranchId;
      if (scope.startsWith('BRANCH:')) {
        activeBranchId = scope.replace('BRANCH:', '');
      } else if (scope.startsWith('STATE:')) {
        const st = scope.replace('STATE:', '');
        const firstInState = Object.values(state.branches).find((b) => b.state === st);
        if (firstInState) activeBranchId = firstInState.id;
      }
      return {
        ...state,
        scope,
        activeBranchId,
      };
    }

    case 'SELECT_BRANCH': {
      const branchId = action.payload;
      return {
        ...state,
        activeBranchId: branchId,
        scope: `BRANCH:${branchId}`,
      };
    }

    case 'COMPLETE_POS_ORDER': {
      const { order } = action.payload;
      // Duplicate prevention
      if (state.orders.some((o) => o.id === order.id || o.billNo === order.billNo)) {
        return state;
      }

      const branch = state.branches[order.branchId];
      if (!branch) return state;

      let updatedInventory = branch.inventory.map((i) => ({ ...i }));
      const newMovements = [];
      let updatedFoodMenu = branch.foodMenu.map((f) => ({ ...f }));
      let updatedSweets = branch.sweets.map((s) => ({
        ...s,
        batches: s.batches.map((b) => ({ ...b })),
      }));
      const newKitchenTickets = [];
      let newNotifications = [...state.notifications];

      order.items.forEach((item, idx) => {
        if (item.department === 'Food') {
          const menuIdx = updatedFoodMenu.findIndex((f) => f.id === item.id);
          if (menuIdx >= 0) {
            const dish = updatedFoodMenu[menuIdx];
            updatedFoodMenu[menuIdx] = {
              ...dish,
              soldQty: (dish.soldQty || 0) + item.qty,
            };

            // Deduct recipe ingredients if enabled
            if (state.settings.autoDeductRecipes && Array.isArray(dish.recipe)) {
              dish.recipe.forEach((ing) => {
                const invIdx = updatedInventory.findIndex((i) => i.name === ing.item);
                if (invIdx >= 0) {
                  const inv = updatedInventory[invIdx];
                  const deduct = +(ing.qty * item.qty).toFixed(3);
                  const nextQty = +Math.max(0, inv.quantity - deduct).toFixed(2);
                  updatedInventory[invIdx] = { ...inv, quantity: nextQty };
                  newMovements.push({
                    id: `${order.id}-MOV-${invIdx}-${idx}`,
                    itemName: inv.name,
                    type: 'POS Recipe Deduction',
                    delta: -deduct,
                    unit: inv.unit,
                    timestamp: order.timestamp,
                    actor: `POS ${order.counterId}`,
                    note: `${item.qty}x ${dish.name} (${order.billNo})`,
                  });
                  if (inv.quantity > inv.reorderLevel && nextQty <= inv.reorderLevel) {
                    newNotifications = [
                      {
                        id: `NOTIF-LOW-${Date.now()}-${invIdx}`,
                        level: 'branch',
                        branchId: order.branchId,
                        severity: 'Warning',
                        title: `Low Stock Triggered: ${inv.name}`,
                        message: `Remaining stock (${nextQty} ${inv.unit}) dropped below reorder level (${inv.reorderLevel} ${inv.unit}) after order ${order.billNo}.`,
                        timestamp: new Date().toISOString(),
                        read: false,
                      },
                      ...newNotifications,
                    ];
                  }
                }
              });
            }

            // Send food order to Kitchen Display System
            newKitchenTickets.push({
              id: `${order.id}-K${idx + 1}`,
              orderId: order.id,
              billNo: order.billNo,
              branchId: order.branchId,
              dishId: dish.id,
              dishName: dish.name,
              quantity: item.qty,
              station: dish.station,
              priority: order.tableId ? 'High' : 'Normal',
              status: 'Pending',
              receivedAt: order.timestamp,
              prepStartedAt: null,
              completedAt: null,
              expectedPrepMin: dish.expectedPrepMin,
              tableNumber: order.tableNumber || 'Takeaway',
            });
          }
        } else if (item.department === 'Sweets') {
          // FEFO deduction from non-expired batches only
          const swIdx = updatedSweets.findIndex((s) => s.id === item.id);
          if (swIdx >= 0) {
            let remainingKg = item.qtyKg || (item.grams || 0) / 1000;
            const sw = updatedSweets[swIdx];
            const sortedBatches = [...sw.batches].sort((a, b) =>
              a.expiryDate.localeCompare(b.expiryDate)
            );
            const updatedBatches = sortedBatches.map((b) => {
              if (remainingKg <= 0 || getExpiryStatus(b.expiryDate) === 'expired') return b;
              const take = Math.min(b.qtyKg, remainingKg);
              remainingKg = +(remainingKg - take).toFixed(3);
              return { ...b, qtyKg: +(b.qtyKg - take).toFixed(3) };
            });
            updatedSweets[swIdx] = {
              ...sw,
              soldKg: +((sw.soldKg || 0) + (item.qtyKg || 0)).toFixed(3),
              batches: updatedBatches,
            };
          }
        }
      });

      // Update counters
      const updatedCounters = branch.counters.map((c) =>
        c.id === order.counterId
          ? {
              ...c,
              ordersProcessed: c.ordersProcessed + 1,
              salesGenerated: c.salesGenerated + order.grandTotal,
            }
          : c
      );

      // Link order to table if dine-in
      const updatedTables = branch.tables.map((t) =>
        t.id === order.tableId
          ? {
              ...t,
              status: 'Occupied',
              activeOrderId: order.id,
              arrivalTime: t.arrivalTime || order.timestamp,
              customerCount: t.customerCount || order.customerCount || 2,
            }
          : t
      );

      return {
        ...state,
        branches: {
          ...state.branches,
          [order.branchId]: {
            ...branch,
            inventory: updatedInventory,
            inventoryMovements: [...newMovements, ...branch.inventoryMovements].slice(0, 120),
            foodMenu: updatedFoodMenu,
            sweets: updatedSweets,
            counters: updatedCounters,
            tables: updatedTables,
          },
        },
        orders: [order, ...state.orders],
        kitchenOrders: [...newKitchenTickets, ...state.kitchenOrders],
        notifications: newNotifications.slice(0, 100),
        auditLogs: appendAudit(state, {
          branchId: order.branchId,
          action: `POS Bill Completed (${order.billNo})`,
          module: 'POS & Billing',
          newValue: `₹${order.grandTotal} (${order.paymentMethod})`,
        }),
      };
    }

    case 'UPDATE_KITCHEN_STATUS': {
      const { ticketId, nextStatus } = action.payload;
      const nowIso = new Date().toISOString();
      let targetTicket = null;

      const updatedTickets = state.kitchenOrders.map((k) => {
        if (k.id !== ticketId) return k;
        targetTicket = k;
        return {
          ...k,
          status: nextStatus,
          prepStartedAt:
            nextStatus === 'Accepted' || nextStatus === 'Preparing'
              ? k.prepStartedAt || nowIso
              : k.prepStartedAt,
          completedAt:
            nextStatus === 'Ready' || nextStatus === 'Served'
              ? k.completedAt || nowIso
              : nextStatus === 'Cancelled'
              ? nowIso
              : k.completedAt,
        };
      });

      if (!targetTicket) return state;

      return {
        ...state,
        kitchenOrders: updatedTickets,
        auditLogs: appendAudit(state, {
          branchId: targetTicket.branchId,
          action: `KDS Ticket ${nextStatus}: ${targetTicket.dishName}`,
          module: 'Kitchen Operations',
          previousValue: targetTicket.status,
          newValue: nextStatus,
        }),
      };
    }

    case 'ADD_QUEUE_CUSTOMER': {
      const { branchId, groupSize, preference } = action.payload;
      const entry = {
        id: `${branchId}-Q-${Date.now()}`,
        sessionId: `GUEST-${Math.floor(1000 + Math.random() * 9000)}`,
        branchId,
        groupSize: Number(groupSize) || 2,
        arrivalTime: new Date().toISOString(),
        status: 'Waiting',
        preference: preference || 'Main Dining',
        assignedTableId: null,
        seatedTime: null,
        departureTime: null,
      };
      return {
        ...state,
        queue: [entry, ...state.queue],
        auditLogs: appendAudit(state, {
          branchId,
          action: `Customer Group Queued (${entry.sessionId})`,
          module: 'Customer & Queue',
          newValue: `Party of ${entry.groupSize}`,
        }),
      };
    }

    case 'ALLOCATE_TABLE_FROM_QUEUE': {
      const { queueId, tableId, branchId } = action.payload;
      const branch = state.branches[branchId];
      if (!branch) return state;

      const targetTable = branch.tables.find((t) => t.id === tableId);
      const queueEntry = state.queue.find((q) => q.id === queueId);
      if (!targetTable || !queueEntry || targetTable.status !== 'Available') {
        return state;
      }

      const nowIso = new Date().toISOString();
      return {
        ...state,
        queue: state.queue.map((q) =>
          q.id === queueId
            ? { ...q, status: 'Seated', assignedTableId: tableId, seatedTime: nowIso }
            : q
        ),
        branches: {
          ...state.branches,
          [branchId]: {
            ...branch,
            tables: branch.tables.map((t) =>
              t.id === tableId
                ? {
                    ...t,
                    status: 'Occupied',
                    customerCount: queueEntry.groupSize,
                    sessionId: queueEntry.sessionId,
                    arrivalTime: nowIso,
                  }
                : t
            ),
          },
        },
        auditLogs: appendAudit(state, {
          branchId,
          action: `Table ${targetTable.tableNumber} Allocated to ${queueEntry.sessionId}`,
          module: 'Table Management',
          previousValue: 'Available',
          newValue: `Occupied (${queueEntry.groupSize} guests)`,
        }),
      };
    }

    case 'UPDATE_TABLE_STATUS': {
      const { branchId, tableId, status, customerCount, reassignToTableId } = action.payload;
      const branch = state.branches[branchId];
      if (!branch) return state;

      const currentTable = branch.tables.find((t) => t.id === tableId);
      if (!currentTable) return state;

      const nowIso = new Date().toISOString();
      let updatedQueue = state.queue;

      // Reassign guests to another available table
      if (reassignToTableId) {
        const dest = branch.tables.find((t) => t.id === reassignToTableId);
        if (!dest || dest.status !== 'Available') return state;

        const updatedTables = branch.tables.map((t) => {
          if (t.id === tableId) {
            return {
              ...t,
              status: 'Available',
              customerCount: 0,
              sessionId: null,
              activeOrderId: null,
              arrivalTime: null,
            };
          }
          if (t.id === reassignToTableId) {
            return {
              ...t,
              status: 'Occupied',
              customerCount: currentTable.customerCount,
              sessionId: currentTable.sessionId,
              activeOrderId: currentTable.activeOrderId,
              arrivalTime: currentTable.arrivalTime || nowIso,
            };
          }
          return t;
        });

        return {
          ...state,
          branches: {
            ...state.branches,
            [branchId]: { ...branch, tables: updatedTables },
          },
          auditLogs: appendAudit(state, {
            branchId,
            action: `Table Reassigned ${currentTable.tableNumber} → ${dest.tableNumber}`,
            module: 'Table Management',
            previousValue: currentTable.tableNumber,
            newValue: dest.tableNumber,
          }),
        };
      }

      // Prevent double allocation
      if (status === 'Occupied' && currentTable.status === 'Occupied') {
        return state;
      }

      if (status === 'Available' && currentTable.sessionId) {
        updatedQueue = state.queue.map((q) =>
          q.sessionId === currentTable.sessionId && q.status === 'Seated'
            ? { ...q, status: 'Departed', departureTime: nowIso }
            : q
        );
      }

      const updatedTables = branch.tables.map((t) => {
        if (t.id !== tableId) return t;
        if (status === 'Available' || status === 'Cleaning') {
          return {
            ...t,
            status,
            customerCount: 0,
            sessionId: null,
            activeOrderId: null,
            arrivalTime: null,
          };
        }
        if (status === 'Reserved') {
          return {
            ...t,
            status: 'Reserved',
            customerCount: customerCount || t.capacity,
            sessionId: `RES-${Math.floor(100 + Math.random() * 900)}`,
          };
        }
        // Occupied
        return {
          ...t,
          status: 'Occupied',
          customerCount: customerCount || Math.min(t.capacity, 2),
          sessionId: t.sessionId || `WALK-${Math.floor(100 + Math.random() * 900)}`,
          arrivalTime: nowIso,
        };
      });

      return {
        ...state,
        queue: updatedQueue,
        branches: {
          ...state.branches,
          [branchId]: { ...branch, tables: updatedTables },
        },
        auditLogs: appendAudit(state, {
          branchId,
          action: `Table ${currentTable.tableNumber} → ${status}`,
          module: 'Table Management',
          previousValue: currentTable.status,
          newValue: status,
        }),
      };
    }

    case 'UPDATE_INVENTORY': {
      const { branchId, itemId, mode, deltaQty, newItem, note } = action.payload;
      const branch = state.branches[branchId];
      if (!branch) return state;

      let updatedInventory = [...branch.inventory];
      let movementRecord = null;
      let logAction = '';

      if (mode === 'add_new' && newItem) {
        updatedInventory = [
          {
            ...newItem,
            id: `${branchId}-INV-${Date.now()}`,
          },
          ...updatedInventory,
        ];
        movementRecord = {
          id: `MOV-${Date.now()}`,
          itemName: newItem.name,
          type: 'New Stock Entry',
          delta: Number(newItem.quantity),
          unit: newItem.unit,
          timestamp: new Date().toISOString(),
          actor: state.session.userName,
          note: note || 'Purchase Receipt',
        };
        logAction = `Added New Inventory Item: ${newItem.name}`;
      } else {
        const idx = updatedInventory.findIndex((i) => i.id === itemId);
        if (idx < 0) return state;
        const item = updatedInventory[idx];
        const nextQty = +(item.quantity + Number(deltaQty)).toFixed(2);
        if (nextQty < 0) return state; // Prevent negative inventory

        updatedInventory[idx] = { ...item, quantity: nextQty };
        movementRecord = {
          id: `MOV-${Date.now()}`,
          itemName: item.name,
          type: mode === 'wastage' ? 'Wastage Recorded' : deltaQty >= 0 ? 'Purchase / Restock' : 'Stock Adjustment',
          delta: Number(deltaQty),
          unit: item.unit,
          timestamp: new Date().toISOString(),
          actor: state.session.userName,
          note: note || 'Manual update',
        };
        logAction = `${movementRecord.type}: ${item.name} (${deltaQty >= 0 ? '+' : ''}${deltaQty} ${item.unit})`;
      }

      return {
        ...state,
        branches: {
          ...state.branches,
          [branchId]: {
            ...branch,
            inventory: updatedInventory,
            inventoryMovements: movementRecord
              ? [movementRecord, ...branch.inventoryMovements].slice(0, 120)
              : branch.inventoryMovements,
          },
        },
        auditLogs: appendAudit(state, {
          branchId,
          action: logAction,
          module: 'Inventory & Expiry',
          newValue: note || 'Updated',
        }),
      };
    }

    case 'ADD_SWEETS_BATCH': {
      const { branchId, sweetId, batchNo, qtyKg, productionDate, expiryDate } = action.payload;
      const branch = state.branches[branchId];
      if (!branch) return state;

      return {
        ...state,
        branches: {
          ...state.branches,
          [branchId]: {
            ...branch,
            sweets: branch.sweets.map((sw) =>
              sw.id === sweetId
                ? {
                    ...sw,
                    batches: [
                      ...sw.batches,
                      {
                        batchNo,
                        qtyKg: Number(qtyKg),
                        productionDate,
                        expiryDate,
                      },
                    ],
                  }
                : sw
            ),
          },
        },
        auditLogs: appendAudit(state, {
          branchId,
          action: `Sweets Batch Added (${batchNo})`,
          module: 'Sweets Department',
          newValue: `+${qtyKg} kg (Exp: ${expiryDate})`,
        }),
      };
    }

    case 'RECORD_SWEETS_WASTAGE': {
      const { branchId, sweetId, batchNo, qtyKg } = action.payload;
      const branch = state.branches[branchId];
      if (!branch) return state;

      const sw = branch.sweets.find((s) => s.id === sweetId);
      const batch = sw?.batches.find((b) => b.batchNo === batchNo);
      if (!sw || !batch || batch.qtyKg < qtyKg) return state;

      return {
        ...state,
        branches: {
          ...state.branches,
          [branchId]: {
            ...branch,
            sweets: branch.sweets.map((s) =>
              s.id === sweetId
                ? {
                    ...s,
                    wastageKg: +((s.wastageKg || 0) + Number(qtyKg)).toFixed(2),
                    batches: s.batches.map((b) =>
                      b.batchNo === batchNo
                        ? { ...b, qtyKg: +Math.max(0, b.qtyKg - Number(qtyKg)).toFixed(2) }
                        : b
                    ),
                  }
                : s
            ),
          },
        },
        auditLogs: appendAudit(state, {
          branchId,
          action: `Sweets Wastage Logged: ${sw.name}`,
          module: 'Sweets Department',
          newValue: `${qtyKg} kg (Batch ${batchNo})`,
        }),
      };
    }

    case 'TOGGLE_DISH_AVAILABILITY': {
      const { branchId, dishId } = action.payload;
      const branch = state.branches[branchId];
      if (!branch) return state;
      return {
        ...state,
        branches: {
          ...state.branches,
          [branchId]: {
            ...branch,
            foodMenu: branch.foodMenu.map((f) =>
              f.id === dishId ? { ...f, available: !f.available } : f
            ),
          },
        },
      };
    }

    case 'UPDATE_FOOD_PRODUCTION': {
      const { branchId, dishId, producedDelta = 0, wastageDelta = 0 } = action.payload;
      const branch = state.branches[branchId];
      if (!branch) return state;
      return {
        ...state,
        branches: {
          ...state.branches,
          [branchId]: {
            ...branch,
            foodMenu: branch.foodMenu.map((f) =>
              f.id === dishId
                ? {
                    ...f,
                    producedQty: Math.max(0, (f.producedQty || 0) + Number(producedDelta)),
                    wastageQty: Math.max(0, (f.wastageQty || 0) + Number(wastageDelta)),
                  }
                : f
            ),
          },
        },
      };
    }

    case 'UPDATE_BRANCH_PRICING': {
      const { branchId, itemId, department, newPrice } = action.payload;
      const branch = state.branches[branchId];
      if (!branch) return state;
      return {
        ...state,
        branches: {
          ...state.branches,
          [branchId]: {
            ...branch,
            foodMenu:
              department === 'Food'
                ? branch.foodMenu.map((f) => (f.id === itemId ? { ...f, price: Number(newPrice) } : f))
                : branch.foodMenu,
            sweets:
              department === 'Sweets'
                ? branch.sweets.map((s) => (s.id === itemId ? { ...s, pricePerKg: Number(newPrice) } : s))
                : branch.sweets,
          },
        },
        auditLogs: appendAudit(state, {
          branchId,
          action: `Branch Price Updated (${itemId})`,
          module: 'Centralized Pricing',
          newValue: `₹${newPrice}`,
        }),
      };
    }

    case 'EXECUTE_STOCK_TRANSFER': {
      const { fromBranchId, toBranchId, itemName, quantity, note } = action.payload;
      const qty = Number(quantity);
      if (!fromBranchId || !toBranchId || fromBranchId === toBranchId || qty <= 0) return state;

      const srcBranch = state.branches[fromBranchId];
      const dstBranch = state.branches[toBranchId];
      if (!srcBranch || !dstBranch) return state;

      const srcItem = srcBranch.inventory.find((i) => i.name === itemName);
      if (!srcItem || srcItem.quantity < qty) return state; // Prevent negative stock

      const nowIso = new Date().toISOString();
      const updatedSrcInv = srcBranch.inventory.map((i) =>
        i.name === itemName ? { ...i, quantity: +(i.quantity - qty).toFixed(2) } : i
      );

      const dstHasItem = dstBranch.inventory.some((i) => i.name === itemName);
      const updatedDstInv = dstHasItem
        ? dstBranch.inventory.map((i) =>
            i.name === itemName ? { ...i, quantity: +(i.quantity + qty).toFixed(2) } : i
          )
        : [
            {
              ...srcItem,
              id: `${toBranchId}-INV-${Date.now()}`,
              quantity: qty,
            },
            ...dstBranch.inventory,
          ];

      const transferRecord = {
        id: `TRF-${Date.now().toString().slice(-5)}`,
        fromBranchId,
        toBranchId,
        itemName,
        quantity: qty,
        unit: srcItem.unit,
        timestamp: nowIso,
        initiatedBy: state.session.userName,
        status: 'Completed',
        note: note || 'DEMO CROSS-BRANCH TRANSFER',
      };

      return {
        ...state,
        branches: {
          ...state.branches,
          [fromBranchId]: {
            ...srcBranch,
            inventory: updatedSrcInv,
            inventoryMovements: [
              {
                id: `MOV-TRF-OUT-${Date.now()}`,
                itemName,
                type: 'Transfer Out',
                delta: -qty,
                unit: srcItem.unit,
                timestamp: nowIso,
                actor: state.session.userName,
                note: `To ${dstBranch.name} (DEMO)`,
              },
              ...srcBranch.inventoryMovements,
            ].slice(0, 120),
          },
          [toBranchId]: {
            ...dstBranch,
            inventory: updatedDstInv,
            inventoryMovements: [
              {
                id: `MOV-TRF-IN-${Date.now()}`,
                itemName,
                type: 'Transfer In',
                delta: qty,
                unit: srcItem.unit,
                timestamp: nowIso,
                actor: state.session.userName,
                note: `From ${srcBranch.name} (DEMO)`,
              },
              ...dstBranch.inventoryMovements,
            ].slice(0, 120),
          },
        },
        stockTransfers: [transferRecord, ...state.stockTransfers],
        notifications: appendNotification(state, {
          level: 'central',
          branchId: toBranchId,
          severity: 'Informational',
          title: `Stock Transfer Completed: ${itemName}`,
          message: `${qty} ${srcItem.unit} transferred from ${srcBranch.name} to ${dstBranch.name} (DEMO DATA).`,
        }),
        auditLogs: appendAudit(state, {
          branchId: fromBranchId,
          action: `Stock Transfer: ${itemName} (${qty} ${srcItem.unit})`,
          module: 'Stock Transfers',
          previousValue: `${srcBranch.name}: ${srcItem.quantity} ${srcItem.unit}`,
          newValue: `${srcBranch.name} → ${dstBranch.name}`,
        }),
      };
    }

    case 'UPDATE_EMPLOYEE_ATTENDANCE': {
      const { employeeId, attendance, clockAction } = action.payload;
      const nowIso = new Date().toISOString();
      let targetEmp = null;

      const updatedEmployees = state.employees.map((e) => {
        if (e.id !== employeeId) return e;
        targetEmp = e;
        if (clockAction === 'clock_in') {
          return { ...e, attendance: 'Present', clockIn: nowIso, clockOut: null };
        }
        if (clockAction === 'clock_out') {
          return { ...e, clockOut: nowIso };
        }
        return {
          ...e,
          attendance,
          clockIn: attendance === 'Absent' ? null : e.clockIn || nowIso,
        };
      });

      if (!targetEmp) return state;

      return {
        ...state,
        employees: updatedEmployees,
        auditLogs: appendAudit(state, {
          branchId: targetEmp.branchId,
          action: `Employee Attendance Updated: ${targetEmp.name}`,
          module: 'Employee Management',
          previousValue: targetEmp.attendance,
          newValue: clockAction ? clockAction.replace('_', ' ') : attendance,
        }),
      };
    }

    case 'ADD_EMPLOYEE': {
      const emp = action.payload;
      return {
        ...state,
        employees: [emp, ...state.employees],
        auditLogs: appendAudit(state, {
          branchId: emp.branchId,
          action: `New Employee Onboarded: ${emp.name}`,
          module: 'Employee Management',
          newValue: `${emp.department} — ${emp.designation}`,
        }),
      };
    }

    case 'SUBMIT_EOD_CLOSING': {
      const { closingRecord } = action.payload;
      // Prevent duplicate closing for same branch + date
      if (
        state.eodClosings.some(
          (c) => c.branchId === closingRecord.branchId && c.date === closingRecord.date
        )
      ) {
        return state;
      }

      return {
        ...state,
        eodClosings: [closingRecord, ...state.eodClosings],
        notifications: appendNotification(state, {
          level: 'central',
          branchId: closingRecord.branchId,
          severity: 'Informational',
          title: `EOD Closing Submitted: ${closingRecord.branchName}`,
          message: `Closed for ${closingRecord.date} with Net Est. Profit ₹${closingRecord.estimatedProfit.toLocaleString('en-IN')}.`,
        }),
        auditLogs: appendAudit(state, {
          branchId: closingRecord.branchId,
          action: `End-of-Day Closing Confirmed (${closingRecord.date})`,
          module: 'End-of-Day Closing',
          previousValue: 'Open',
          newValue: `Closed — Rev ₹${closingRecord.revenue}`,
        }),
      };
    }

    case 'MARK_NOTIFICATION_READ':
      return {
        ...state,
        notifications: state.notifications.map((n) =>
          n.id === action.payload ? { ...n, read: true } : n
        ),
      };

    case 'MARK_ALL_NOTIFICATIONS_READ':
      return {
        ...state,
        notifications: state.notifications.map((n) => ({ ...n, read: true })),
      };

    case 'UPDATE_SETTINGS':
      return {
        ...state,
        settings: { ...state.settings, ...action.payload },
        auditLogs: appendAudit(state, {
          action: 'System Settings Updated',
          module: 'Settings & Audit Logs',
          newValue: Object.keys(action.payload).join(', '),
        }),
      };

    case 'LOG_REPORT_DOWNLOAD': {
      const { reportName, format, branchLabel } = action.payload;
      return {
        ...state,
        auditLogs: appendAudit(state, {
          action: `Report Downloaded: ${reportName} (${format})`,
          module: 'Reports & Downloads',
          newValue: branchLabel,
        }),
      };
    }

    case 'RESET_DEMO_DATA': {
      localStorage.removeItem(STORAGE_KEY);
      const fresh = createInitialState();
      return {
        ...fresh,
        session: {
          ...fresh.session,
          isAuthenticated: state.session.isAuthenticated,
          userName: state.session.userName,
          role: state.session.role,
        },
      };
    }

    default:
      return state;
  }
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.branches && parsed.branches.adyar) {
        return parsed;
      }
    }
  } catch {
    // Fallback to clean seed
  }
  return createInitialState();
}

export function NexusProvider({ children }) {
  const [state, dispatch] = useReducer(nexusReducer, undefined, loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in private mode
    }
  }, [state]);

  return (
    <NexusContext.Provider value={{ state, dispatch }}>
      {children}
    </NexusContext.Provider>
  );
}

export function useNexus() {
  const ctx = useContext(NexusContext);
  if (!ctx) throw new Error('useNexus must be used within NexusProvider');
  return ctx;
}
