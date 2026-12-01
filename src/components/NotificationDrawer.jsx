import React, { useState } from 'react';
import { X, Bell, CheckCheck, AlertTriangle, Info, ShieldAlert } from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { formatIndianDateTime } from '../utils/formatters';
import { StatusBadge } from './StatusBadge';

export function NotificationDrawer({ open, onClose }) {
  const { state, dispatch } = useNexus();
  const [filterLevel, setFilterLevel] = useState('all');

  if (!open) return null;

  const filtered = state.notifications.filter((n) => {
    if (filterLevel === 'central') return n.level === 'central';
    if (filterLevel === 'branch') return n.level === 'branch';
    if (filterLevel === 'unread') return !n.read;
    return true;
  });

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#202329]/40 backdrop-blur-[1px]">
      <div className="w-full max-w-md bg-[#F7F4ED] h-full shadow-2xl border-l border-[#D8D3C8] flex flex-col">
        <div className="px-5 py-4 bg-[#182235] text-[#F7F4ED] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-[#C49A53]" />
            <div>
              <h2 className="text-sm font-semibold">Central &amp; Branch Alerts</h2>
              <p className="text-[11px] text-[#E9E7E1]/70">
                {unreadCount} unread operational notifications
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded hover:bg-white/10 text-[#E9E7E1]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-2.5 bg-white border-b border-[#E2DDD3] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 text-xs">
            {[
              { id: 'all', label: 'All' },
              { id: 'unread', label: 'Unread' },
              { id: 'central', label: 'Central' },
              { id: 'branch', label: 'Branch' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterLevel(tab.id)}
                className={`px-2.5 py-1 rounded text-xs font-medium transition ${
                  filterLevel === tab.id
                    ? 'bg-[#A91D2B] text-white'
                    : 'text-[#202329]/70 hover:bg-[#E9E7E1]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => dispatch({ type: 'MARK_ALL_NOTIFICATIONS_READ' })}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#A91D2B] hover:underline"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark all read
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="text-center py-12 text-sm text-[#202329]/60">
              No notifications match this filter.
            </div>
          ) : (
            filtered.map((n) => {
              const branchName = state.branches[n.branchId]?.name || 'Network';
              const Icon =
                n.severity === 'Critical'
                  ? ShieldAlert
                  : n.severity === 'Warning'
                  ? AlertTriangle
                  : Info;
              const tone =
                n.severity === 'Critical'
                  ? 'red'
                  : n.severity === 'Warning'
                  ? 'orange'
                  : 'navy';

              return (
                <div
                  key={n.id}
                  onClick={() => dispatch({ type: 'MARK_NOTIFICATION_READ', payload: n.id })}
                  className={`p-3.5 rounded-md border cursor-pointer transition ${
                    n.read
                      ? 'bg-white/70 border-[#E2DDD3] opacity-75'
                      : 'bg-white border-[#C49A53]/60 shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          n.severity === 'Critical'
                            ? 'text-[#A91D2B]'
                            : n.severity === 'Warning'
                            ? 'text-[#D98A35]'
                            : 'text-[#182235]'
                        }`}
                      />
                      <span className="text-xs font-semibold text-[#202329]">
                        {n.title}
                      </span>
                    </div>
                    {!n.read && (
                      <span className="w-2 h-2 rounded-full bg-[#A91D2B] shrink-0 mt-1" />
                    )}
                  </div>
                  <p className="mt-1.5 text-xs text-[#202329]/75 leading-relaxed">
                    {n.message}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between text-[10px] text-[#202329]/55">
                    <div className="flex items-center gap-1.5">
                      <StatusBadge tone={tone}>{n.severity}</StatusBadge>
                      <span className="uppercase font-semibold">{n.level}</span>
                      <span>• {branchName}</span>
                    </div>
                    <span>{formatIndianDateTime(n.timestamp)}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
