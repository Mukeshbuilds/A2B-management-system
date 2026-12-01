import React, { useState, Component } from 'react';
import {
  Box,
  RotateCcw,
  Eye,
  CreditCard,
  ChefHat,
  UtensilsCrossed,
  Cookie,
  Soup,
  Clock,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useNexus } from '../../context/NexusContext';
import { A2BBranchScene } from '../../three/A2BBranchScene';
import { formatINR, getExpiryStatus, minutesBetween } from '../../utils/formatters';
import { StatusBadge } from '../../components/StatusBadge';
import { BRANCH_DEFINITIONS } from '../../data/catalog';

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="h-[520px] flex flex-col items-center justify-center bg-[#FAF8F3] text-center p-6">
          <Box className="w-10 h-10 text-[#A91D2B] mb-2" />
          <h3 className="text-sm font-bold">3D WebGL Context Unavailable</h3>
          <p className="text-xs text-[#202329]/65 mt-1 max-w-md">
            Your browser environment disabled WebGL hardware rendering. Use the department buttons above to inspect live zone data.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

export function Virtual3DBranchPage() {
  const { state, dispatch } = useNexus();
  const branchId = state.activeBranchId || 'adyar';
  const branch = state.branches[branchId] || state.branches.adyar;

  const [viewPreset, setViewPreset] = useState('iso');
  const [activeZone, setActiveZone] = useState(null);
  const [selectedEntity, setSelectedEntity] = useState({ type: 'table', id: branch.tables[0]?.id });

  const branchKitchen = state.kitchenOrders.filter((k) => k.branchId === branchId);
  const waitingQueue = state.queue.filter((q) => q.branchId === branchId && q.status === 'Waiting');

  const handleZoneClick = (zone) => {
    setActiveZone(zone);
    if (zone === 'billing') {
      setSelectedEntity({ type: 'counter', id: 'C1' });
    } else if (zone === 'dining') {
      setSelectedEntity({ type: 'table', id: branch.tables[0]?.id });
    } else {
      setSelectedEntity({ type: 'zone', id: zone });
      if (zone === 'kitchen') setViewPreset('kitchen');
      if (zone === 'sweets') setViewPreset('sweets');
    }
  };

  const renderInspector = () => {
    if (!selectedEntity) {
      return (
        <div className="p-6 text-center text-xs text-[#202329]/60">
          Click any 3D Table, Billing Counter, Kitchen, Sweets Showcase, or Food Serving Zone to inspect live branch telemetry.
        </div>
      );
    }

    if (selectedEntity.type === 'table') {
      const table = branch.tables.find((t) => t.id === selectedEntity.id) || branch.tables[0];
      const duration = table.arrivalTime ? minutesBetween(table.arrivalTime) : 0;
      return (
        <div className="p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-[#E2DDD3] pb-2.5">
            <div>
              <div className="text-[10px] font-mono uppercase text-[#202329]/55">Zone 3 • Customer Dining</div>
              <h4 className="text-base font-bold text-[#202329]">{table.tableNumber} ({table.zone})</h4>
            </div>
            <StatusBadge
              tone={
                table.status === 'Available'
                  ? 'green'
                  : table.status === 'Occupied'
                  ? 'red'
                  : table.status === 'Reserved'
                  ? 'gold'
                  : 'orange'
              }
            >
              {table.status}
            </StatusBadge>
          </div>

          <div className="grid grid-cols-2 gap-2 bg-[#FAF8F3] p-3 rounded border border-[#E2DDD3]">
            <div>
              <span className="text-[10px] text-[#202329]/55">Capacity</span>
              <div className="font-bold">{table.capacity} Seats</div>
            </div>
            <div>
              <span className="text-[10px] text-[#202329]/55">Customer Count</span>
              <div className="font-bold flex items-center gap-1">
                <Users className="w-3.5 h-3.5" /> {table.customerCount}
              </div>
            </div>
            <div>
              <span className="text-[10px] text-[#202329]/55">Active Order</span>
              <div className="font-mono font-bold text-[11px]">{table.activeOrderId || 'None'}</div>
            </div>
            <div>
              <span className="text-[10px] text-[#202329]/55">Dining Duration</span>
              <div className="font-bold flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> {duration} min
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={() => {
                if (table.status === 'Occupied') {
                  toast.error('Table already occupied');
                  return;
                }
                dispatch({
                  type: 'UPDATE_TABLE_STATUS',
                  payload: { branchId, tableId: table.id, status: 'Occupied', customerCount: Math.min(4, table.capacity) },
                });
                toast.success(`${table.tableNumber} allocated in 3D & Table Manager`);
              }}
              disabled={table.status === 'Occupied'}
              className="py-2 rounded bg-[#A91D2B] text-white font-semibold disabled:bg-[#D5D1C7]"
            >
              Allocate Table
            </button>
            <button
              onClick={() => {
                dispatch({
                  type: 'UPDATE_TABLE_STATUS',
                  payload: { branchId, tableId: table.id, status: 'Available' },
                });
                toast.success(`${table.tableNumber} released`);
              }}
              className="py-2 rounded bg-[#25865A] text-white font-semibold"
            >
              Release Table
            </button>
          </div>
        </div>
      );
    }

    if (selectedEntity.type === 'counter') {
      const counter = branch.counters.find((c) => c.id === selectedEntity.id) || branch.counters[0];
      return (
        <div className="p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-[#E2DDD3] pb-2.5">
            <div>
              <div className="text-[10px] font-mono uppercase text-[#202329]/55">Zone 1 • Billing Counter</div>
              <h4 className="text-base font-bold">{counter.name}</h4>
            </div>
            <StatusBadge tone="green">{counter.status}</StatusBadge>
          </div>
          <div className="space-y-2 bg-[#FAF8F3] p-3 rounded border border-[#E2DDD3]">
            <div className="flex justify-between"><span>Counter ID:</span><strong>{counter.id}</strong></div>
            <div className="flex justify-between"><span>Cashier:</span><strong>{counter.cashier}</strong></div>
            <div className="flex justify-between"><span>Orders Processed:</span><strong>{counter.ordersProcessed}</strong></div>
            <div className="flex justify-between"><span>Sales Generated:</span><strong className="text-[#A91D2B]">{formatINR(counter.salesGenerated)}</strong></div>
            <div className="flex justify-between"><span>Waiting Queue:</span><strong>{waitingQueue.length} parties</strong></div>
          </div>
        </div>
      );
    }

    if (selectedEntity.id === 'kitchen') {
      const activeK = branchKitchen.filter((k) => ['Pending', 'Accepted', 'Preparing'].includes(k.status));
      const delayedK = activeK.filter((k) => minutesBetween(k.receivedAt) > (k.expectedPrepMin || 10));
      return (
        <div className="p-4 space-y-3 text-xs">
          <div className="border-b border-[#E2DDD3] pb-2">
            <div className="text-[10px] font-mono uppercase text-[#202329]/55">Zone 2 • Culinary Production</div>
            <h4 className="text-base font-bold">Kitchen Operations Live Feed</h4>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center bg-[#FAF8F3] p-2.5 rounded border border-[#E2DDD3]">
            <div><div className="text-[10px]">Active</div><div className="font-bold text-sm">{activeK.length}</div></div>
            <div><div className="text-[10px]">Preparing</div><div className="font-bold text-sm text-[#D98A35]">{activeK.filter((k) => k.status === 'Preparing').length}</div></div>
            <div><div className="text-[10px]">Delayed</div><div className="font-bold text-sm text-[#A91D2B]">{delayedK.length}</div></div>
          </div>
          <div className="space-y-1.5 max-h-56 overflow-y-auto">
            {activeK.slice(0, 6).map((k) => (
              <div key={k.id} className="p-2 rounded border border-[#E2DDD3] flex justify-between items-center">
                <div>
                  <div className="font-bold">{k.quantity}× {k.dishName}</div>
                  <div className="text-[10px] text-[#202329]/60">{k.station} • {k.billNo}</div>
                </div>
                <StatusBadge tone={k.status === 'Preparing' ? 'orange' : 'navy'}>{k.status}</StatusBadge>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (selectedEntity.id === 'sweets') {
      return (
        <div className="p-4 space-y-3 text-xs">
          <div className="border-b border-[#E2DDD3] pb-2">
            <div className="text-[10px] font-mono uppercase text-[#202329]/55">Zone 4 • Sweets Glass Showcase</div>
            <h4 className="text-base font-bold">FEFO Sweets Display</h4>
          </div>
          <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
            {branch.sweets.slice(0, 8).map((sw) => {
              const freshKg = sw.batches.reduce((s, b) => s + (getExpiryStatus(b.expiryDate) !== 'expired' ? b.qtyKg : 0), 0);
              const nextExp = [...sw.batches].sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))[0];
              return (
                <div key={sw.id} className="p-2 rounded bg-[#FAF8F3] border border-[#E2DDD3] flex justify-between items-center">
                  <div>
                    <div className="font-bold">{sw.name}</div>
                    <div className="text-[10px] text-[#202329]/60">
                      ₹{sw.pricePerKg}/kg • Exp: {nextExp?.expiryDate}
                    </div>
                  </div>
                  <StatusBadge tone={freshKg < 6 ? 'orange' : 'green'}>
                    {freshKg.toFixed(1)} kg
                  </StatusBadge>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // Zone 5: Food Department
    return (
      <div className="p-4 space-y-3 text-xs">
        <div className="border-b border-[#E2DDD3] pb-2">
          <div className="text-[10px] font-mono uppercase text-[#202329]/55">Zone 5 • Hot Food Counter</div>
          <h4 className="text-base font-bold">Food Serving &amp; Pass-Through</h4>
        </div>
        <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
          {branch.foodMenu.slice(0, 8).map((fd) => {
            const rem = Math.max(0, fd.producedQty - fd.soldQty - fd.wastageQty);
            return (
              <div key={fd.id} className="p-2 rounded bg-[#FAF8F3] border border-[#E2DDD3] flex justify-between items-center">
                <div>
                  <div className="font-bold">{fd.name}</div>
                  <div className="text-[10px] text-[#202329]/60">
                    {fd.station} • ₹{fd.price}
                  </div>
                </div>
                <StatusBadge tone={fd.available ? 'green' : 'red'}>
                  {fd.available ? `${rem} left` : 'Paused'}
                </StatusBadge>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Top 3D Controls & Department Navigation */}
      <div className="nexus-panel rounded-md p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'billing', label: 'Billing Counters', icon: CreditCard },
            { id: 'kitchen', label: 'Kitchen Zone', icon: ChefHat },
            { id: 'dining', label: 'Dining (15 Tables)', icon: UtensilsCrossed },
            { id: 'sweets', label: 'Sweets Showcase', icon: Cookie },
            { id: 'food', label: 'Food Serving', icon: Soup },
          ].map((z) => {
            const Icon = z.icon;
            return (
              <button
                key={z.id}
                onClick={() => handleZoneClick(z.id)}
                className={`px-2.5 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 transition ${
                  activeZone === z.id
                    ? 'bg-[#A91D2B] text-white'
                    : 'bg-[#F7F4ED] text-[#202329]/80 hover:bg-[#E9E7E1]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {z.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={branch.id}
            onChange={(e) => dispatch({ type: 'SELECT_BRANCH', payload: e.target.value })}
            className="px-2.5 py-1.5 rounded border border-[#D5D1C7] text-xs font-semibold bg-white"
          >
            {BRANCH_DEFINITIONS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <button
            onClick={() => {
              setViewPreset('iso');
              setActiveZone(null);
            }}
            className="px-2.5 py-1.5 rounded border border-[#D5D1C7] bg-white hover:bg-[#FAF8F3] text-xs font-semibold flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Isometric Reset
          </button>
          <button
            onClick={() => setViewPreset('top')}
            className="px-2.5 py-1.5 rounded bg-[#182235] text-white text-xs font-semibold flex items-center gap-1"
          >
            <Eye className="w-3.5 h-3.5" /> Top View
          </button>
        </div>
      </div>

      {/* 3D Canvas + Contextual Side Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 nexus-panel rounded-md overflow-hidden relative">
          <div className="h-[520px] w-full bg-[#EFECE4]">
            <WebGLErrorBoundary>
              <A2BBranchScene
                branch={branch}
                kitchenOrders={branchKitchen}
                waitingQueueCount={waitingQueue.length}
                selectedEntity={selectedEntity}
                activeZone={activeZone}
                viewPreset={viewPreset}
                onSelectEntity={setSelectedEntity}
              />
            </WebGLErrorBoundary>
          </div>

          {/* Floating Status Legend */}
          <div className="px-4 py-2.5 bg-white border-t border-[#E2DDD3] flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-3 font-semibold">
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#25865A]" /> Available</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#A91D2B]" /> Occupied</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#C49A53]" /> Reserved</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#D98A35]" /> Cleaning</span>
            </div>
            <span className="text-[#202329]/60">
              Drag to Rotate • Scroll to Zoom • Right-Drag to Pan • Click any 3D object
            </span>
          </div>
        </div>

        {/* Right Contextual Inspector */}
        <div className="xl:col-span-4 space-y-4">
          <div className="nexus-panel rounded-md overflow-hidden">
            <div className="px-4 py-3 bg-[#182235] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Box className="w-4 h-4 text-[#C49A53]" />
                <span className="text-sm font-bold">3D Digital Twin Inspector</span>
              </div>
              <span className="text-[10px] font-mono text-[#C49A53]">{branch.code}</span>
            </div>
            {renderInspector()}
          </div>

          <div className="nexus-panel-ivory rounded-md p-4 text-xs space-y-2">
            <div className="font-bold text-[#202329]">Live State Synchronization</div>
            <p className="text-[#202329]/70 leading-relaxed">
              This 3D cutaway simulation reads directly from <strong>{branch.name}</strong>'s shared application state. Allocating a table here updates Table Management, and completing a POS order increments the 3D billing counter and kitchen burner glow.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
