import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Building2, Globe2, Sparkles, Layers } from 'lucide-react';
import toast from 'react-hot-toast';
import { BrandMark } from '../components/BrandMark';
import { ROLES, BRANCH_DEFINITIONS } from '../data/catalog';
import { useNexus } from '../context/NexusContext';

export function LoginPage() {
  const { dispatch } = useNexus();
  const navigate = useNavigate();

  const [userName, setUserName] = useState('Arvind Subramanian');
  const [selectedRole, setSelectedRole] = useState('Super Admin');
  const [selectedBranch, setSelectedBranch] = useState('adyar');

  const roleInfo = ROLES.find((r) => r.id === selectedRole) || ROLES[0];
  const isCentralRole = roleInfo.level === 'central';

  const handleLogin = (e) => {
    e.preventDefault();
    dispatch({
      type: 'LOGIN',
      payload: {
        userName: userName.trim() || 'Enterprise Operator',
        role: selectedRole,
        branchId: selectedBranch,
      },
    });
    toast.success(`Signed in as ${selectedRole} (Demo Mode)`);
    navigate(roleInfo.defaultRoute);
  };

  return (
    <div className="min-h-screen bg-[#182235] flex flex-col lg:flex-row">
      {/* Left Brand & Enterprise Narrative Panel */}
      <div className="lg:w-[54%] relative overflow-hidden bg-gradient-to-br from-[#781724] via-[#A91D2B] to-[#561019] text-[#F7F4ED] p-8 lg:p-14 flex flex-col justify-between">
        {/* Subtle geometric architectural grid */}
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, #C49A53 1px, transparent 1px), linear-gradient(to bottom, #C49A53 1px, transparent 1px)',
            backgroundSize: '42px 42px',
          }}
        />
        <div className="relative z-10">
          <BrandMark size={42} light />
          <div className="mt-10 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F7F4ED]/10 border border-[#C49A53]/40 text-xs font-medium text-[#F7F4ED]">
              <Sparkles className="w-3.5 h-3.5 text-[#C49A53]" />
              South India Multi-State Operations Command Platform
            </div>
            <h1 className="mt-5 font-display text-3xl lg:text-5xl font-bold leading-tight tracking-tight">
              One Network. Every Branch. Complete Control.
            </h1>
            <p className="mt-4 text-sm lg:text-base text-[#F7F4ED]/85 leading-relaxed">
              A2B NEXUS unifies central multi-state oversight with real-time branch execution — linking POS billing, FEFO sweets batches, kitchen displays, inventory recipes, workforce shifts, and an interactive 3D branch simulation.
            </p>
          </div>
        </div>

        <div className="relative z-10 mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-white/15 pt-7">
          <div className="bg-black/20 backdrop-blur-sm border border-white/10 rounded-md p-3.5">
            <Globe2 className="w-4 h-4 text-[#C49A53]" />
            <div className="mt-2 text-lg font-bold">5 States • 8 Outlets</div>
            <p className="text-[11px] text-[#F7F4ED]/70">
              TN, KA, KL, AP &amp; Telangana simulated network
            </p>
          </div>
          <div className="bg-black/20 backdrop-blur-sm border border-white/10 rounded-md p-3.5">
            <Layers className="w-4 h-4 text-[#C49A53]" />
            <div className="mt-2 text-lg font-bold">Unified State</div>
            <p className="text-[11px] text-[#F7F4ED]/70">
              POS deducts recipes, updates KDS, reports &amp; 3D view
            </p>
          </div>
          <div className="bg-black/20 backdrop-blur-sm border border-white/10 rounded-md p-3.5">
            <Building2 className="w-4 h-4 text-[#C49A53]" />
            <div className="mt-2 text-lg font-bold">Adyar Flagship</div>
            <p className="text-[11px] text-[#F7F4ED]/70">
              Full 15-table floor, 2 counters, 20 dishes &amp; 15 sweets
            </p>
          </div>
        </div>
      </div>

      {/* Right Interactive Role Sign-In Panel */}
      <div className="lg:w-[46%] bg-[#F7F4ED] p-8 lg:p-14 flex items-center justify-center">
        <div className="w-full max-w-md">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#A91D2B] font-semibold">
                Enterprise Demonstration Access
              </span>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#202329]">
                Sign in to Command Centre
              </h2>
            </div>
            <ShieldCheck className="w-6 h-6 text-[#C49A53]" />
          </div>

          <div className="mt-3 p-3 rounded-md bg-[#C49A53]/12 border border-[#C49A53]/35 text-xs text-[#202329]/80">
            <strong>Assessment Notice:</strong> All outlets, metrics, and transactions are fictional{' '}
            <span className="font-mono font-semibold text-[#781724]">DEMO DATA</span> stored locally in your browser.
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#202329]/70 mb-1.5">
                Operator Name
              </label>
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#D5D1C7] text-sm focus:outline-none focus:ring-2 focus:ring-[#A91D2B]/30 focus:border-[#A91D2B]"
                placeholder="Enter operator name"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#202329]/70 mb-1.5">
                Select Demonstration Role
              </label>
              <div className="grid grid-cols-1 gap-1.5 max-h-56 overflow-y-auto pr-1">
                {ROLES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedRole(r.id)}
                    className={`text-left px-3.5 py-2.5 rounded-md border transition ${
                      selectedRole === r.id
                        ? 'bg-[#182235] text-[#F7F4ED] border-[#182235] shadow-sm'
                        : 'bg-white text-[#202329] border-[#E2DDD3] hover:border-[#A91D2B]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">{r.label}</span>
                      <span
                        className={`text-[10px] uppercase font-mono px-1.5 py-0.5 rounded ${
                          selectedRole === r.id
                            ? 'bg-[#C49A53]/25 text-[#C49A53]'
                            : 'bg-[#E9E7E1] text-[#202329]/65'
                        }`}
                      >
                        {r.level}
                      </span>
                    </div>
                    <p
                      className={`mt-0.5 text-[11px] ${
                        selectedRole === r.id ? 'text-[#E9E7E1]/75' : 'text-[#202329]/60'
                      }`}
                    >
                      {r.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#202329]/70 mb-1.5">
                {isCentralRole ? 'Default Focus Branch (for Branch Drilldowns)' : 'Assigned A2B Branch'}
              </label>
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#D5D1C7] text-sm focus:outline-none focus:ring-2 focus:ring-[#A91D2B]/30 focus:border-[#A91D2B]"
              >
                {BRANCH_DEFINITIONS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} — {b.city}, {b.state} {b.isPrimary ? '(Primary Demo)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full mt-2 py-3 px-4 rounded-md bg-[#A91D2B] hover:bg-[#781724] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition"
            >
              Launch A2B NEXUS Workspace
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
