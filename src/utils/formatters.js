import { format, differenceInMinutes, parseISO, isBefore, addDays } from 'date-fns';

export function formatINR(amount, compact = false) {
  const num = Number(amount || 0);
  if (compact) {
    if (Math.abs(num) >= 10000000) {
      return `₹${(num / 10000000).toFixed(2)} Cr`;
    }
    if (Math.abs(num) >= 100000) {
      return `₹${(num / 100000).toFixed(2)} L`;
    }
    if (Math.abs(num) >= 1000) {
      return `₹${(num / 1000).toFixed(1)}K`;
    }
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function formatNumberIN(num) {
  return new Intl.NumberFormat('en-IN').format(Math.round(Number(num || 0)));
}

export function formatIndianDate(dateInput) {
  if (!dateInput) return '—';
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return '—';
  return format(d, 'dd MMM yyyy');
}

export function formatIndianDateTime(dateInput) {
  if (!dateInput) return '—';
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return '—';
  return format(d, 'dd MMM yyyy, hh:mm a');
}

export function formatIndianTime(dateInput) {
  if (!dateInput) return '—';
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return '—';
  return format(d, 'hh:mm a');
}

export function minutesBetween(startIso, endIso = new Date().toISOString()) {
  if (!startIso) return 0;
  const s = typeof startIso === 'string' ? parseISO(startIso) : startIso;
  const e = typeof endIso === 'string' ? parseISO(endIso) : endIso;
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return 0;
  return Math.max(0, differenceInMinutes(e, s));
}

export function calculateWorkingHours(clockInIso, clockOutIso, breakMinutes = 30) {
  if (!clockInIso) return { totalHours: 0, overtimeHours: 0 };
  const end = clockOutIso || new Date().toISOString();
  const mins = minutesBetween(clockInIso, end);
  const netMins = Math.max(0, mins - (breakMinutes || 0));
  const hours = +(netMins / 60).toFixed(2);
  const overtime = +Math.max(0, hours - 8).toFixed(2);
  return { totalHours: hours, overtimeHours: overtime };
}

export function getExpiryStatus(expiryDateStr, referenceDate = new Date()) {
  if (!expiryDateStr) return 'healthy';
  const exp = new Date(expiryDateStr);
  const todayStart = new Date(referenceDate);
  todayStart.setHours(0, 0, 0, 0);
  if (isBefore(exp, todayStart)) return 'expired';
  if (isBefore(exp, addDays(todayStart, 2))) return 'expiring_soon';
  if (isBefore(exp, addDays(todayStart, 5))) return 'watch';
  return 'healthy';
}

export function getTodayKey() {
  return format(new Date(), 'yyyy-MM-dd');
}

export function convertQuantityToBase(qty, unit, targetUnit) {
  if (unit === targetUnit) return qty;
  if (unit === 'g' && targetUnit === 'kg') return qty / 1000;
  if (unit === 'kg' && targetUnit === 'g') return qty * 1000;
  if (unit === 'ml' && targetUnit === 'L') return qty / 1000;
  if (unit === 'L' && targetUnit === 'ml') return qty * 1000;
  return qty;
}

export function formatWeight(kgVal) {
  const num = Number(kgVal || 0);
  if (num < 1 && num > 0) {
    return `${Math.round(num * 1000)} g`;
  }
  return `${num.toFixed(2).replace(/\.00$/, '')} kg`;
}
