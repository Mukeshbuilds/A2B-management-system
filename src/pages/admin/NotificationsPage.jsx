import React, { useState } from 'react';
import { Bell, CheckCheck, ShieldAlert, AlertTriangle, Info } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import { formatIndianDateTime } from '../../utils/formatters';
import { StatusBadge } from '../../components/StatusBadge';

export function NotificationsPage({ defaultLevel = 'all' }) {
  const { state, dispatch } = useNexus();
  const [levelFilter, setLevelFilter] = useState(defaultLevel);
  const [severityFilter, setSeverityFilter] = useState('all');

  const filtered = state.notifications.filter((n) => {
    const matchLevel = levelFilter === 'all' || n.level === levelFilter;
    const matchSeverity = severityFilter === 'all' || n.severity === severityFilter;
    return matchLevel && matchSeverity;
  });

  return (
    <div className="space-y-5">
      <div className="nexus-panel rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#202329] flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#A91D2B]" />
            Centralized &amp; Branch Notification Centre
          </h2>
          <p className="text-xs text-[#202329]/60">
            Track critical stock alerts, kitchen delays, EOD closing reminders, and cross-branch transfers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="px-3 py-1.5 rounded border border-[#D5D1C7] bg-white font-semibold"
          >
            <option value="all">All Levels</option>
            <option value="central">Central Headquarters</option>
            <option value="branch">Branch Operations</option>
          </select>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-3 py-1.5 rounded border border-[#D5D1C7] bg-white font-semibold"
          >
            <option value="all">All Severities</option>
            <option value="Critical">Critical</option>
            <option value="Warning">Warning</option>
            <option value="Informational">Informational</option>
          </select>

          <button
            onClick={() => dispatch({ type: 'MARK_ALL_NOTIFICATIONS_READ' })}
            className="px-3 py-1.5 rounded bg-[#182235] text-white font-semibold flex items-center gap-1.5"
          >
            <CheckCheck className="w-3.5 h-3.5" /> Mark All Read
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {filtered.map((n) => {
          const Icon =
            n.severity === 'Critical' ? ShieldAlert : n.severity === 'Warning' ? AlertTriangle : Info;
          const tone = n.severity === 'Critical' ? 'red' : n.severity === 'Warning' ? 'orange' : 'navy';
          const branchName = state.branches[n.branchId]?.name || 'South India Network';

          return (
            <div
              key={n.id}
              onClick={() => dispatch({ type: 'MARK_NOTIFICATION_READ', payload: n.id })}
              className={`nexus-panel rounded-md p-4 cursor-pointer transition flex items-start justify-between gap-4 ${
                n.read ? 'opacity-70' : 'border-l-4 border-l-[#A91D2B]'
              }`}
            >
              <div className="flex items-start gap-3">
                <Icon
                  className={`w-5 h-5 mt-0.5 shrink-0 ${
                    n.severity === 'Critical'
                      ? 'text-[#A91D2B]'
                      : n.severity === 'Warning'
                      ? 'text-[#D98A35]'
                      : 'text-[#182235]'
                  }`}
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#202329]">{n.title}</span>
                    <StatusBadge tone={tone}>{n.severity}</StatusBadge>
                    <StatusBadge tone="neutral">{n.level.toUpperCase()}</StatusBadge>
                  </div>
                  <p className="mt-1 text-xs text-[#202329]/75">{n.message}</p>
                  <div className="mt-1.5 text-[11px] text-[#202329]/55">
                    {branchName} • {formatIndianDateTime(n.timestamp)}
                  </div>
                </div>
              </div>
              {!n.read && (
                <span className="px-2 py-0.5 rounded bg-[#A91D2B] text-white text-[10px] font-bold shrink-0">
                  UNREAD
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
