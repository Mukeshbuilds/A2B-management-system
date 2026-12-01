import React, { useState } from 'react';
import {
  Search,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  Scale,
  Printer,
  Download,
  CheckCircle2,
  CreditCard,
  Banknote,
  Smartphone,
  AlertTriangle,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useNexus } from '../../context/NexusContext';
import { formatINR, formatIndianDateTime, getExpiryStatus } from '../../utils/formatters';
import { exportPOSReceiptPDF } from '../../reports/reportGenerator';
import { StatusBadge } from '../../components/StatusBadge';

export function PosBillingPage() {
  const { state, dispatch } = useNexus();
  const branchId = state.activeBranchId || 'adyar';
  const branch = state.branches[branchId] || state.branches.adyar;

  const [counterId, setCounterId] = useState('C1');
  const [selectedTableId, setSelectedTableId] = useState('');
  const [deptTab, setDeptTab] = useState('All'); // 'All' | 'Food' | 'Sweets'
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [discountPct, setDiscountPct] = useState(0);
  const [gstRate, setGstRate] = useState(state.settings.gstFoodPct || 5);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Weight-based sweet selection modal state
  const [sweetModalItem, setSweetModalItem] = useState(null);
  const [sweetWeightGrams, setSweetWeightGrams] = useState(500);

  // Completed Receipt modal
  const [receiptOrder, setReceiptOrder] = useState(null);

  const occupiedOrAvailableTables = branch.tables.filter(
    (t) => t.status === 'Occupied' || t.status === 'Available'
  );

  // Available FEFO non-expired kg for a sweet
  const getSellableKg = (sweet) =>
    sweet.batches.reduce((acc, b) => {
      if (getExpiryStatus(b.expiryDate) === 'expired') return acc;
      return acc + b.qtyKg;
    }, 0);

  const addFoodToCart = (dish) => {
    if (!dish.available) {
      toast.error(`${dish.name} is currently marked unavailable.`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.id === dish.id && c.department === 'Food');
      if (existing) {
        return prev.map((c) =>
          c.id === dish.id && c.department === 'Food'
            ? { ...c, qty: c.qty + 1, total: (c.qty + 1) * c.unitPrice }
            : c
        );
      }
      return [
        ...prev,
        {
          id: dish.id,
          name: dish.name,
          department: 'Food',
          station: dish.station,
          qty: 1,
          unitLabel: '1 plate',
          unitPrice: dish.price,
          cost: dish.cost,
          total: dish.price,
          expectedPrepMin: dish.expectedPrepMin,
        },
      ];
    });
  };

  const openSweetModal = (sw) => {
    const sellable = getSellableKg(sw);
    if (sellable <= 0) {
      toast.error(`Cannot sell ${sw.name}: All batches are expired or out of stock (FEFO Protection).`);
      return;
    }
    setSweetModalItem(sw);
    setSweetWeightGrams(500);
  };

  const confirmAddSweet = () => {
    if (!sweetModalItem) return;
    const grams = Number(sweetWeightGrams);
    if (!grams || grams <= 0) {
      toast.error('Enter a valid weight in grams.');
      return;
    }
    const qtyKg = +(grams / 1000).toFixed(3);
    const sellable = getSellableKg(sweetModalItem);
    if (qtyKg > sellable) {
      toast.error(`Only ${sellable.toFixed(2)} kg of fresh non-expired stock available.`);
      return;
    }

    const total = Math.round(sweetModalItem.pricePerKg * qtyKg);
    const cost = Math.round(sweetModalItem.costPerKg * qtyKg);
    const unitLabel = grams >= 1000 ? `${(grams / 1000).toFixed(2).replace(/\.00$/, '')} kg` : `${grams} g`;

    setCart((prev) => [
      ...prev,
      {
        id: sweetModalItem.id,
        cartKey: `${sweetModalItem.id}-${Date.now()}`,
        name: sweetModalItem.name,
        department: 'Sweets',
        grams,
        qtyKg,
        qty: 1,
        unitLabel,
        unitPrice: sweetModalItem.pricePerKg,
        cost,
        total,
      },
    ]);
    setSweetModalItem(null);
    toast.success(`Added ${unitLabel} ${sweetModalItem.name} (₹${total})`);
  };

  const updateFoodQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((it) => {
          if (it.id !== id || it.department !== 'Food') return it;
          const nextQty = it.qty + delta;
          if (nextQty <= 0) return null;
          return {
            ...it,
            qty: nextQty,
            unitLabel: `${nextQty} plate${nextQty > 1 ? 's' : ''}`,
            total: nextQty * it.unitPrice,
            cost: (it.cost / it.qty) * nextQty,
          };
        })
        .filter(Boolean)
    );
  };

  const removeCartItem = (idx) => {
    setCart((prev) => prev.filter((_, i) => i !== idx));
  };

  const subtotal = cart.reduce((s, it) => s + it.total, 0);
  const discountAmount = Math.round((subtotal * Number(discountPct || 0)) / 100);
  const taxAmount = Math.round(((subtotal - discountAmount) * Number(gstRate || 0)) / 100);
  const grandTotal = subtotal - discountAmount + taxAmount;

  const handleCheckout = () => {
    if (cart.length === 0 || isSubmitting) return;
    setIsSubmitting(true);

    const linkedTable = branch.tables.find((t) => t.id === selectedTableId);
    const billSeq = state.orders.filter((o) => o.branchId === branchId).length + 101;
    const now = new Date();
    const billNo = `${branch.code.replace('A2B-', '')}-${String(now.getDate()).padStart(2, '0')}${String(
      now.getMonth() + 1
    ).padStart(2, '0')}-${billSeq}`;

    const order = {
      id: `${branchId}-ORD-${Date.now()}`,
      billNo,
      branchId,
      counterId,
      tableId: linkedTable ? linkedTable.id : null,
      tableNumber: linkedTable ? linkedTable.tableNumber : 'Counter / Takeaway',
      sessionId: linkedTable?.sessionId || `POS-${billSeq}`,
      customerCount: linkedTable?.customerCount || 2,
      items: cart.map((c) => ({ ...c })),
      subtotal,
      discountPct: Number(discountPct || 0),
      discountAmount,
      gstRate: Number(gstRate || 0),
      taxAmount,
      grandTotal,
      paymentMethod,
      timestamp: now.toISOString(),
      status: 'Completed',
    };

    dispatch({ type: 'COMPLETE_POS_ORDER', payload: { order } });
    setReceiptOrder(order);
    setCart([]);
    setDiscountPct(0);
    setIsSubmitting(false);

    const hasFood = order.items.some((i) => i.department === 'Food');
    toast.success(
      hasFood
        ? `Bill ${billNo} paid! Stock deducted & sent to Kitchen.`
        : `Bill ${billNo} paid & FEFO sweets stock updated.`
    );
  };

  const filteredFood = branch.foodMenu.filter(
    (f) =>
      (deptTab === 'All' || deptTab === 'Food') &&
      f.name.toLowerCase().includes(search.toLowerCase())
  );

  const filteredSweets = branch.sweets.filter(
    (s) =>
      (deptTab === 'All' || deptTab === 'Sweets') &&
      s.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {/* POS Top Bar: Counter + Table + Search */}
      <div className="nexus-panel rounded-md p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex bg-[#F7F4ED] p-1 rounded border border-[#E2DDD3]">
            {branch.counters.map((c) => (
              <button
                key={c.id}
                onClick={() => setCounterId(c.id)}
                className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
                  counterId === c.id ? 'bg-[#182235] text-white' : 'text-[#202329]/75'
                }`}
              >
                {c.id}: {c.cashier.split(' ')[0]} ({formatINR(c.salesGenerated, true)})
              </button>
            ))}
          </div>

          <select
            value={selectedTableId}
            onChange={(e) => setSelectedTableId(e.target.value)}
            className="px-3 py-1.5 rounded border border-[#D5D1C7] bg-white text-xs font-semibold"
          >
            <option value="">Counter / Takeaway Order</option>
            {occupiedOrAvailableTables.map((t) => (
              <option key={t.id} value={t.id}>
                Dine-in: {t.tableNumber} ({t.status} • {t.capacity} seats)
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-2 text-[#202329]/45" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Ghee Roast, Mysore Pak, Coffee..."
              className="w-full pl-9 pr-3 py-1.5 rounded border border-[#D5D1C7] text-xs"
            />
          </div>
          <div className="flex bg-[#F7F4ED] p-1 rounded border border-[#E2DDD3] text-xs">
            {['All', 'Food', 'Sweets'].map((t) => (
              <button
                key={t}
                onClick={() => setDeptTab(t)}
                className={`px-2.5 py-1 rounded font-semibold ${
                  deptTab === t ? 'bg-[#A91D2B] text-white' : 'text-[#202329]/75'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Split: Left Product Grid, Right Billing Cart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 space-y-5">
          {/* Restaurant Food Section */}
          {filteredFood.length > 0 && (
            <div className="nexus-panel rounded-md p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-[#202329]">
                  Restaurant Food Menu ({filteredFood.length})
                </h3>
                <span className="text-[11px] text-[#202329]/55">
                  Auto-dispatches to Kitchen Display &amp; deducts recipe stock
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {filteredFood.map((dish) => (
                  <button
                    key={dish.id}
                    onClick={() => addFoodToCart(dish)}
                    disabled={!dish.available}
                    className={`text-left p-3 rounded-md border transition ${
                      dish.available
                        ? 'bg-[#FAF8F3] border-[#E2DDD3] hover:border-[#A91D2B] hover:bg-white'
                        : 'bg-gray-100 border-gray-200 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="text-[10px] font-semibold uppercase text-[#A91D2B]">
                      {dish.station}
                    </div>
                    <div className="mt-1 text-xs font-bold text-[#202329] line-clamp-2">
                      {dish.name}
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-sm font-bold text-[#182235] tabular-nums">
                        {formatINR(dish.price)}
                      </span>
                      <span className="text-[10px] text-[#202329]/55">~{dish.expectedPrepMin}m</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Sweets Weight-Based Section */}
          {filteredSweets.length > 0 && (
            <div className="nexus-panel rounded-md p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-[#C49A53]" />
                  <h3 className="text-sm font-bold text-[#202329]">
                    Sweets &amp; Savouries (Weight-Based kg / grams • FEFO)
                  </h3>
                </div>
                <StatusBadge tone="gold">Expired batches blocked</StatusBadge>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {filteredSweets.map((sw) => {
                  const sellable = getSellableKg(sw);
                  const hasExpiredOnly = sellable <= 0;
                  return (
                    <button
                      key={sw.id}
                      onClick={() => openSweetModal(sw)}
                      className={`text-left p-3 rounded-md border transition ${
                        hasExpiredOnly
                          ? 'bg-[#A91D2B]/5 border-[#A91D2B]/30 opacity-75'
                          : 'bg-[#FAF8F3] border-[#E2DDD3] hover:border-[#C49A53] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold uppercase text-[#96702E]">
                          {sw.category}
                        </span>
                        {hasExpiredOnly && (
                          <AlertTriangle className="w-3.5 h-3.5 text-[#A91D2B]" />
                        )}
                      </div>
                      <div className="mt-1 text-xs font-bold text-[#202329]">{sw.name}</div>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-sm font-bold text-[#781724] tabular-nums">
                          ₹{sw.pricePerKg}/kg
                        </span>
                        <span className="text-[10px] font-semibold text-[#25865A]">
                          {sellable.toFixed(1)} kg
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right: Active Billing Cart & Payment */}
        <div className="xl:col-span-4">
          <div className="nexus-panel rounded-md overflow-hidden sticky top-20">
            <div className="px-4 py-3 bg-[#182235] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-[#C49A53]" />
                <span className="text-sm font-bold">Active Bill ({counterId})</span>
              </div>
              <span className="text-xs text-[#C49A53] font-semibold">
                {cart.length} items
              </span>
            </div>

            <div className="p-4 space-y-3">
              {cart.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#202329]/55">
                  Select Food dishes or Weight-based Sweets to start billing.
                </div>
              ) : (
                <div className="max-h-64 overflow-y-auto divide-y divide-[#E9E7E1] pr-1">
                  {cart.map((it, idx) => (
                    <div key={it.cartKey || it.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-bold text-[#202329] truncate">{it.name}</div>
                        <div className="text-[11px] text-[#202329]/60">
                          {it.department === 'Sweets'
                            ? `${it.unitLabel} @ ₹${it.unitPrice}/kg`
                            : `${formatINR(it.unitPrice)} × ${it.qty}`}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {it.department === 'Food' && (
                          <div className="flex items-center border border-[#D5D1C7] rounded">
                            <button
                              onClick={() => updateFoodQty(it.id, -1)}
                              className="p-1 hover:bg-[#E9E7E1]"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2 font-bold tabular-nums">{it.qty}</span>
                            <button
                              onClick={() => updateFoodQty(it.id, 1)}
                              className="p-1 hover:bg-[#E9E7E1]"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                        <span className="font-bold tabular-nums w-16 text-right">
                          {formatINR(it.total)}
                        </span>
                        <button
                          onClick={() => removeCartItem(idx)}
                          className="p-1 text-[#A91D2B] hover:bg-[#A91D2B]/10 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Discount & GST Controls */}
              <div className="pt-3 border-t border-[#E2DDD3] grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-[#202329]/60 mb-1">
                    Discount (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="30"
                    value={discountPct}
                    onChange={(e) => setDiscountPct(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded border border-[#D5D1C7] font-semibold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-[#202329]/60 mb-1">
                    GST Rate (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="18"
                    value={gstRate}
                    onChange={(e) => setGstRate(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded border border-[#D5D1C7] font-semibold tabular-nums"
                  />
                </div>
              </div>

              {/* Totals Breakdown */}
              <div className="p-3 rounded bg-[#FAF8F3] border border-[#E2DDD3] space-y-1.5 text-xs">
                <div className="flex justify-between text-[#202329]/70">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#25865A]">
                  <span>Discount ({discountPct || 0}%)</span>
                  <span className="tabular-nums">-{formatINR(discountAmount)}</span>
                </div>
                <div className="flex justify-between text-[#202329]/70">
                  <span>GST ({gstRate || 0}%)</span>
                  <span className="tabular-nums">{formatINR(taxAmount)}</span>
                </div>
                <div className="pt-1.5 border-t border-[#D5D1C7] flex justify-between text-base font-bold text-[#202329]">
                  <span>Grand Total</span>
                  <span className="text-[#A91D2B] tabular-nums">{formatINR(grandTotal)}</span>
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <div className="text-[10px] font-semibold uppercase text-[#202329]/60 mb-1.5">
                  Demo Payment Mode
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'UPI', icon: Smartphone },
                    { id: 'Card', icon: CreditCard },
                    { id: 'Cash', icon: Banknote },
                  ].map((pm) => {
                    const Icon = pm.icon;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPaymentMethod(pm.id)}
                        className={`py-2 rounded border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                          paymentMethod === pm.id
                            ? 'bg-[#182235] text-white border-[#182235]'
                            : 'bg-white text-[#202329] border-[#D5D1C7]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {pm.id}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                disabled={cart.length === 0 || isSubmitting}
                onClick={handleCheckout}
                className="w-full py-3 rounded bg-[#A91D2B] hover:bg-[#781724] disabled:bg-[#D5D1C7] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                Complete Demo Payment ({formatINR(grandTotal)})
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Weight-based Sweets Modal */}
      {sweetModalItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-md max-w-md w-full shadow-xl border border-[#E2DDD3] overflow-hidden">
            <div className="px-4 py-3 bg-[#781724] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#C49A53]" />
                <h3 className="text-sm font-bold">{sweetModalItem.name} — Weight Selection</h3>
              </div>
              <button onClick={() => setSweetModalItem(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div className="flex justify-between text-xs bg-[#FAF8F3] p-3 rounded border border-[#E2DDD3]">
                <span>Rate per kg: <strong>₹{sweetModalItem.pricePerKg}/kg</strong></span>
                <span>Fresh FEFO Stock: <strong className="text-[#25865A]">{getSellableKg(sweetModalItem).toFixed(2)} kg</strong></span>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#202329]/70 mb-2">Quick Weight Presets</div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[100, 250, 500, 750, 1000].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setSweetWeightGrams(g)}
                      className={`py-2 rounded border text-xs font-bold ${
                        Number(sweetWeightGrams) === g
                          ? 'bg-[#A91D2B] text-white border-[#A91D2B]'
                          : 'bg-white border-[#D5D1C7]'
                      }`}
                    >
                      {g === 1000 ? '1 kg' : `${g}g`}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202329]/70 mb-1">
                  Custom Weight (in grams)
                </label>
                <input
                  type="number"
                  min="50"
                  step="50"
                  value={sweetWeightGrams}
                  onChange={(e) => setSweetWeightGrams(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-[#D5D1C7] text-sm font-bold tabular-nums"
                />
              </div>

              <div className="p-3 rounded bg-[#182235] text-white flex items-center justify-between">
                <span className="text-xs">Calculated Price ({(Number(sweetWeightGrams || 0) / 1000).toFixed(3)} kg)</span>
                <span className="text-lg font-bold text-[#C49A53] tabular-nums">
                  {formatINR(Math.round((sweetModalItem.pricePerKg * Number(sweetWeightGrams || 0)) / 1000))}
                </span>
              </div>

              <button
                type="button"
                onClick={confirmAddSweet}
                className="w-full py-2.5 rounded bg-[#A91D2B] hover:bg-[#781724] text-white text-xs font-bold"
              >
                Add Weight Item to Bill
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-md max-w-md w-full shadow-2xl border border-[#E2DDD3] overflow-hidden">
            <div className="px-4 py-3 bg-[#A91D2B] text-white flex items-center justify-between no-print">
              <span className="text-sm font-bold">A2B Official Demo Receipt</span>
              <button onClick={() => setReceiptOrder(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 text-xs space-y-3">
              <div className="text-center border-b border-dashed border-[#D5D1C7] pb-3">
                <div className="font-display text-lg font-bold text-[#781724]">
                  Adyar Ananda Bhavan (A2B)
                </div>
                <div className="text-[11px] text-[#202329]/70">{branch.name} — {branch.city}</div>
                <div className="mt-1 inline-block px-2 py-0.5 rounded bg-[#E9E7E1] font-mono text-[10px] font-bold">
                  DEMO RECEIPT
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1 text-[11px]">
                <div>Bill No: <strong>{receiptOrder.billNo}</strong></div>
                <div className="text-right">Counter: <strong>{receiptOrder.counterId}</strong></div>
                <div>Table: <strong>{receiptOrder.tableNumber}</strong></div>
                <div className="text-right">Mode: <strong>{receiptOrder.paymentMethod}</strong></div>
                <div className="col-span-2 text-[#202329]/65">
                  Date: {formatIndianDateTime(receiptOrder.timestamp)}
                </div>
              </div>

              <table className="w-full border-t border-b border-dashed border-[#D5D1C7] py-2">
                <thead>
                  <tr className="text-[10px] uppercase text-[#202329]/60">
                    <th className="py-1.5 text-left">Item</th>
                    <th className="py-1.5 text-center">Qty</th>
                    <th className="py-1.5 text-right">Amt</th>
                  </tr>
                </thead>
                <tbody>
                  {receiptOrder.items.map((it, idx) => (
                    <tr key={idx}>
                      <td className="py-1 font-medium">{it.name}</td>
                      <td className="py-1 text-center">{it.unitLabel}</td>
                      <td className="py-1 text-right tabular-nums">{formatINR(it.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatINR(receiptOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#25865A]">
                  <span>Discount ({receiptOrder.discountPct}%)</span>
                  <span>-{formatINR(receiptOrder.discountAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST ({receiptOrder.gstRate}%)</span>
                  <span>{formatINR(receiptOrder.taxAmount)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold pt-1 border-t border-[#E2DDD3]">
                  <span>Grand Total</span>
                  <span className="text-[#A91D2B]">{formatINR(receiptOrder.grandTotal)}</span>
                </div>
              </div>

              <div className="pt-3 flex gap-2 no-print">
                <button
                  onClick={() => window.print()}
                  className="flex-1 py-2 rounded border border-[#D5D1C7] hover:bg-[#FAF8F3] font-semibold flex items-center justify-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
                <button
                  onClick={() => {
                    exportPOSReceiptPDF(receiptOrder, branch.name);
                    toast.success('Receipt PDF downloaded');
                  }}
                  className="flex-1 py-2 rounded bg-[#182235] hover:bg-[#243452] text-white font-semibold flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
