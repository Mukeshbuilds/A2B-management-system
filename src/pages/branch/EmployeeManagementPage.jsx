import React, { useState } from 'react';
import { UserCheck, Clock, Plus, LogIn, LogOut } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import toast from 'react-hot-toast';
import { useNexus } from '../../context/NexusContext';
import { calculateWorkingHours, formatIndianTime } from '../../utils/formatters';
import { StatusBadge } from '../../components/StatusBadge';

const DEPARTMENTS = ['Billing', 'Kitchen', 'Service', 'Sweets', 'Food', 'Inventory', 'Management'];

export function EmployeeManagementPage() {
  const { state, dispatch } = useNexus();
  const branchId = state.activeBranchId || 'adyar';
  const branch = state.branches[branchId] || state.branches.adyar;

  const [deptFilter, setDeptFilter] = useState('ALL');
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDept, setNewDept] = useState('Service');
  const [newDesig, setNewDesig] = useState('Steward');
  const [newShift, setNewShift] = useState('Morning (06:00 - 14:00)');

  const branchEmployees = state.employees.filter((e) => e.branchId === branchId);
  const filtered = deptFilter === 'ALL' ? branchEmployees : branchEmployees.filter((e) => e.department === deptFilter);

  const presentCount = branchEmployees.filter((e) => e.attendance === 'Present' || e.attendance === 'On Break').length;
  const absentCount = branchEmployees.filter((e) => e.attendance === 'Absent').length;

  let totalHours = 0;
  let totalOvertime = 0;
  branchEmployees.forEach((e) => {
    if (e.clockIn) {
      const wh = calculateWorkingHours(e.clockIn, e.clockOut, e.breakMinutes);
      totalHours += wh.totalHours;
      totalOvertime += wh.overtimeHours;
    }
  });
  const avgWorkHrs = presentCount > 0 ? (totalHours / presentCount).toFixed(1) : '0';

  const deptStaffing = DEPARTMENTS.map((d) => {
    const list = branchEmployees.filter((e) => e.department === d);
    return {
      department: d,
      present: list.filter((e) => e.attendance !== 'Absent').length,
      total: list.length,
    };
  });

  const handleAddEmployee = (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    dispatch({
      type: 'ADD_EMPLOYEE',
      payload: {
        id: `${branch.code}-EMP-${String(branchEmployees.length + 1).padStart(3, '0')}`,
        name: newName.trim(),
        department: newDept,
        designation: newDesig,
        shift: newShift,
        branchId,
        attendance: 'Present',
        clockIn: new Date().toISOString(),
        clockOut: null,
        breakMinutes: 30,
      },
    });
    toast.success(`Added ${newName} to ${branch.name}`);
    setNewName('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#182235]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Total Staff</div>
          <div className="mt-1 text-2xl font-bold">{branchEmployees.length}</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#25865A]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Present</div>
          <div className="mt-1 text-2xl font-bold text-[#25865A]">{presentCount}</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#A91D2B]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Absent</div>
          <div className="mt-1 text-2xl font-bold text-[#A91D2B]">{absentCount}</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#C49A53]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Avg Working Hrs</div>
          <div className="mt-1 text-2xl font-bold">{avgWorkHrs} h</div>
        </div>
        <div className="nexus-panel rounded-md p-3.5 border-t-2 border-t-[#D98A35]">
          <div className="text-[10px] font-bold uppercase text-[#202329]/60">Total Overtime</div>
          <div className="mt-1 text-2xl font-bold">{totalOvertime.toFixed(1)} h</div>
        </div>
      </div>

      {/* Controls & Department Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 nexus-panel rounded-md p-4">
          <h3 className="text-sm font-bold text-[#202329] mb-2">Department-wise Staffing</h3>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptStaffing}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E9E7E1" />
                <XAxis dataKey="department" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="present" name="Present" fill="#25865A" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 nexus-panel rounded-md p-4 flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold">Shift &amp; Attendance Roster — {branch.name}</h3>
              <p className="text-[11px] text-[#202329]/60">
                Working hours &amp; overtime are dynamically calculated from clock-in/clock-out timestamps (Demo Mode)
              </p>
            </div>
            <button
              onClick={() => setShowAdd(!showAdd)}
              className="px-3 py-1.5 rounded bg-[#A91D2B] text-white text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Staff
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['ALL', ...DEPARTMENTS].map((d) => (
              <button
                key={d}
                onClick={() => setDeptFilter(d)}
                className={`px-2.5 py-1 rounded text-xs font-semibold ${
                  deptFilter === d ? 'bg-[#182235] text-white' : 'bg-[#F7F4ED] text-[#202329]/75'
                }`}
              >
                {d === 'ALL' ? 'All Departments' : d}
              </button>
            ))}
          </div>

          {showAdd && (
            <form onSubmit={handleAddEmployee} className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#E2DDD3] text-xs">
              <input
                type="text"
                required
                placeholder="Employee Name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="px-2.5 py-1.5 rounded border border-[#D5D1C7]"
              />
              <select
                value={newDept}
                onChange={(e) => setNewDept(e.target.value)}
                className="px-2.5 py-1.5 rounded border border-[#D5D1C7] bg-white"
              >
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <input
                type="text"
                placeholder="Designation"
                value={newDesig}
                onChange={(e) => setNewDesig(e.target.value)}
                className="px-2.5 py-1.5 rounded border border-[#D5D1C7]"
              />
              <button type="submit" className="px-3 py-1.5 rounded bg-[#25865A] text-white font-bold">
                Save Staff
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Employee Roster Table */}
      <div className="nexus-panel rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F7F4ED] text-[10px] uppercase tracking-wider text-[#202329]/70 border-b border-[#E2DDD3]">
              <tr>
                <th className="py-2.5 px-3 text-left">Employee</th>
                <th className="py-2.5 px-3 text-left">Department &amp; Role</th>
                <th className="py-2.5 px-3 text-left">Shift</th>
                <th className="py-2.5 px-3 text-center">Attendance</th>
                <th className="py-2.5 px-3 text-left">Clock-In / Out</th>
                <th className="py-2.5 px-3 text-right">Work Hrs</th>
                <th className="py-2.5 px-3 text-right">Overtime</th>
                <th className="py-2.5 px-3 text-center">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9E7E1]">
              {filtered.map((emp) => {
                const wh = calculateWorkingHours(emp.clockIn, emp.clockOut, emp.breakMinutes);
                return (
                  <tr key={emp.id} className="hover:bg-[#FAF8F3]">
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-[#202329]">{emp.name}</div>
                      <div className="text-[10px] font-mono text-[#202329]/55">{emp.id}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold">{emp.department}</div>
                      <div className="text-[10px] text-[#202329]/60">{emp.designation}</div>
                    </td>
                    <td className="py-2.5 px-3 text-[#202329]/75">{emp.shift}</td>
                    <td className="py-2.5 px-3 text-center">
                      <StatusBadge
                        tone={
                          emp.attendance === 'Present'
                            ? 'green'
                            : emp.attendance === 'On Break'
                            ? 'orange'
                            : 'red'
                        }
                      >
                        {emp.attendance}
                      </StatusBadge>
                    </td>
                    <td className="py-2.5 px-3 tabular-nums">
                      <div>In: {emp.clockIn ? formatIndianTime(emp.clockIn) : '—'}</div>
                      <div className="text-[10px] text-[#202329]/55">
                        Out: {emp.clockOut ? formatIndianTime(emp.clockOut) : 'Active'}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold tabular-nums">{wh.totalHours} h</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#D98A35] tabular-nums">
                      {wh.overtimeHours} h
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => {
                            dispatch({
                              type: 'UPDATE_EMPLOYEE_ATTENDANCE',
                              payload: { employeeId: emp.id, clockAction: 'clock_in' },
                            });
                            toast.success(`${emp.name} clocked in`);
                          }}
                          className="p-1.5 rounded bg-[#25865A]/15 text-[#1E6B47] hover:bg-[#25865A]/25"
                          title="Clock In"
                        >
                          <LogIn className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            dispatch({
                              type: 'UPDATE_EMPLOYEE_ATTENDANCE',
                              payload: { employeeId: emp.id, clockAction: 'clock_out' },
                            });
                            toast.success(`${emp.name} clocked out`);
                          }}
                          className="p-1.5 rounded bg-[#182235]/10 text-[#182235] hover:bg-[#182235]/20"
                          title="Clock Out"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            const next = emp.attendance === 'Present' ? 'Absent' : 'Present';
                            dispatch({
                              type: 'UPDATE_EMPLOYEE_ATTENDANCE',
                              payload: { employeeId: emp.id, attendance: next },
                            });
                          }}
                          className="px-2 py-1 rounded border border-[#D5D1C7] text-[10px] font-semibold hover:bg-[#E9E7E1]"
                        >
                          Toggle
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
