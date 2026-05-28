import React, { useState } from 'react';
import { storage } from '../utils/storage';
import { format, subDays, startOfWeek, endOfWeek, eachDayOfInterval } from 'date-fns';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

const COLORS = ['#e8593a','#3a7bd5','#2dba74','#f5a623','#8b5cf6','#ec4899','#06b6d4','#10b981'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px', fontSize: 13 }}>
      <div style={{ fontWeight: 700, marginBottom: 4, color: 'var(--text2)' }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color }}>{p.name}: <strong>{typeof p.value === 'number' ? p.value.toFixed(1) : p.value}</strong></div>
      ))}
    </div>
  );
};

function ChartToggle({ options, value, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 4, background: 'var(--bg2)', padding: 3, borderRadius: 8 }}>
      {options.map(opt => (
        <button key={opt.id} onClick={() => onChange(opt.id)}
          style={{ padding: '4px 10px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600,
            background: value === opt.id ? 'var(--surface)' : 'transparent',
            color: value === opt.id ? 'var(--text)' : 'var(--text2)',
            boxShadow: value === opt.id ? '0 1px 4px rgba(0,0,0,0.1)' : 'none',
            transition: 'all 0.2s' }}>
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function EmptyState({ msg }) {
  return (
    <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text2)', fontSize: 13, flexDirection: 'column', gap: 8 }}>
      <span style={{ fontSize: 32 }}>📊</span><span>{msg}</span>
    </div>
  );
}

const chartProps = { margin: { top: 5, right: 10, left: 0, bottom: 5 } };

export default function Analytics() {
  const habits = storage.get('habits');
  const logs = storage.get('habitLogs');
  const transactions = storage.get('transactions');
  const workouts = storage.get('workouts');
  const tasks = storage.get('tasks');

  const [habitChart, setHabitChart] = useState('line');
  const [financeChart, setFinanceChart] = useState('bar');
  const [expenseChart, setExpenseChart] = useState('pie');
  const [workoutChart, setWorkoutChart] = useState('bar');
  const [taskChart, setTaskChart] = useState('bar');

  const last14 = Array.from({ length: 14 }, (_, i) => {
    const d = format(subDays(new Date(), 13 - i), 'yyyy-MM-dd');
    const completed = habits.filter(h => !!logs[`${h.id}_${d}`]).length;
    return { date: format(new Date(d + 'T00:00:00'), 'MMM d'), completed, total: habits.length, rate: habits.length ? Math.round(completed / habits.length * 100) : 0 };
  });

  const financeData = Array.from({ length: 6 }, (_, i) => {
    const d = subDays(new Date(), (5 - i) * 30);
    const month = format(d, 'yyyy-MM');
    const label = format(d, 'MMM');
    const income = transactions.filter(t => t.type === 'income' && t.date.startsWith(month)).reduce((s, t) => s + t.amount, 0);
    const expense = transactions.filter(t => t.type === 'expense' && t.date.startsWith(month)).reduce((s, t) => s + t.amount, 0);
    return { label, income, expense, savings: income - expense };
  });

  const catMap = {};
  transactions.filter(t => t.type === 'expense').forEach(t => { catMap[t.category] = (catMap[t.category] || 0) + t.amount; });
  const pieData = Object.entries(catMap).sort((a,b) => b[1]-a[1]).slice(0,7).map(([name, value]) => ({ name, value: Math.round(value) }));

  const workoutData = Array.from({ length: 8 }, (_, i) => {
    const weekStart = startOfWeek(subDays(new Date(), (7-i)*7));
    const weekEnd = endOfWeek(weekStart);
    const weekWorkouts = workouts.filter(w => { const d = new Date(w.date); return d >= weekStart && d <= weekEnd; });
    return { week: `W${i+1}`, sessions: weekWorkouts.length, calories: Math.round(weekWorkouts.reduce((s,w)=>s+(parseFloat(w.calories)||0),0)), minutes: Math.round(weekWorkouts.reduce((s,w)=>s+(parseFloat(w.duration)||0),0)) };
  });

  const taskData = Array.from({ length: 7 }, (_, i) => {
    const d = format(subDays(new Date(), 6-i), 'yyyy-MM-dd');
    const dayTasks = tasks[d] || [];
    return { day: format(new Date(d+'T00:00:00'), 'EEE'), total: dayTasks.length, done: dayTasks.filter(t=>t.done).length };
  });

  const radarData = habits.slice(0,6).map(h => {
    const last7 = Array.from({length:7},(_,i) => format(subDays(new Date(),i),'yyyy-MM-dd'));
    return { habit: h.icon+' '+h.name.slice(0,8), score: Math.round(last7.filter(d=>logs[`${h.id}_${d}`]).length/7*100) };
  });

  const wTypeMap = {};
  workouts.forEach(w => { wTypeMap[w.type] = (wTypeMap[w.type]||0)+1; });
  const wTypePie = Object.entries(wTypeMap).map(([name,value]) => ({ name, value }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <h2 className="section-title">Analytics Dashboard</h2>

      {/* Habits */}
      <div className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 14 }}>Habit Completion (14 days)</div>
            <ChartToggle value={habitChart} onChange={setHabitChart} options={[{id:'line',label:'Line'},{id:'bar',label:'Bar'},{id:'area',label:'Area'}]}/>
          </div>
          {habits.length === 0 ? <EmptyState msg="No habits to show"/> : (
            <ResponsiveContainer width="100%" height={220}>
              {habitChart === 'line' ? (
                <LineChart data={last14} {...chartProps}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false}/>
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false} axisLine={false} unit="%"/>
                  <Tooltip content={<CustomTooltip/>}/>
                  <Line type="monotone" dataKey="rate" stroke="#e8593a" strokeWidth={2.5} dot={{ fill: '#e8593a', r: 3 }} name="Rate %"/>
                </LineChart>
              ) : habitChart === 'bar' ? (
                <BarChart data={last14} {...chartProps}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false}/>
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false} axisLine={false} unit="%"/>
                  <Tooltip content={<CustomTooltip/>}/>
                  <Bar dataKey="rate" fill="#e8593a" name="Rate %" radius={[4,4,0,0]}/>
                </BarChart>
              ) : (
                <AreaChart data={last14} {...chartProps}>
                  <defs><linearGradient id="habitGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#e8593a" stopOpacity={0.3}/><stop offset="95%" stopColor="#e8593a" stopOpacity={0}/></linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false}/>
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false} axisLine={false} unit="%"/>
                  <Tooltip content={<CustomTooltip/>}/>
                  <Area type="monotone" dataKey="rate" stroke="#e8593a" fill="url(#habitGrad)" strokeWidth={2} name="Rate %"/>
                </AreaChart>
              )}
            </ResponsiveContainer>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 14 }}>Income vs Expenses (6 months)</div>
            <ChartToggle value={financeChart} onChange={setFinanceChart} options={[{id:'bar',label:'Bar'},{id:'line',label:'Line'},{id:'area',label:'Area'}]}/>
          </div>
          {transactions.length === 0 ? <EmptyState msg="No transactions yet"/> : (
            <ResponsiveContainer width="100%" height={220}>
              {financeChart === 'bar' ? (
                <BarChart data={financeData} {...chartProps}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false}/>
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false} axisLine={false}/>
                  <Tooltip content={<CustomTooltip/>}/><Legend wrapperStyle={{ fontSize: 12 }}/>
                  <Bar dataKey="income" fill="#2dba74" name="Income" radius={[4,4,0,0]}/>
                  <Bar dataKey="expense" fill="#e8593a" name="Expense" radius={[4,4,0,0]}/>
                </BarChart>
              ) : financeChart === 'line' ? (
                <LineChart data={financeData} {...chartProps}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false}/>
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false} axisLine={false}/>
                  <Tooltip content={<CustomTooltip/>}/><Legend wrapperStyle={{ fontSize: 12 }}/>
                  <Line type="monotone" dataKey="income" stroke="#2dba74" strokeWidth={2} name="Income"/>
                  <Line type="monotone" dataKey="expense" stroke="#e8593a" strokeWidth={2} name="Expense"/>
                </LineChart>
              ) : (
                <AreaChart data={financeData} {...chartProps}>
                  <defs>
                    <linearGradient id="incG" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#2dba74" stopOpacity={0.3}/><stop offset="95%" stopColor="#2dba74" stopOpacity={0}/></linearGradient>
                    <linearGradient id="expG" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#e8593a" stopOpacity={0.3}/><stop offset="95%" stopColor="#e8593a" stopOpacity={0}/></linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false}/>
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false} axisLine={false}/>
                  <Tooltip content={<CustomTooltip/>}/><Legend wrapperStyle={{ fontSize: 12 }}/>
                  <Area type="monotone" dataKey="income" stroke="#2dba74" fill="url(#incG)" strokeWidth={2} name="Income"/>
                  <Area type="monotone" dataKey="expense" stroke="#e8593a" fill="url(#expG)" strokeWidth={2} name="Expense"/>
                </AreaChart>
              )}
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Expense + Workout type */}
      <div className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 14 }}>Spending Breakdown</div>
            <ChartToggle value={expenseChart} onChange={setExpenseChart} options={[{id:'pie',label:'Pie'},{id:'donut',label:'Donut'},{id:'bar',label:'Bar'}]}/>
          </div>
          {pieData.length === 0 ? <EmptyState msg="No expenses logged"/> : expenseChart === 'bar' ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={pieData} layout="vertical" {...chartProps}>
                <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false}/>
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: 'var(--text2)' }} width={80}/>
                <Tooltip formatter={v => `₹${v.toLocaleString()}`}/>
                <Bar dataKey="value" radius={[0,4,4,0]}>
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <ResponsiveContainer width="60%" height={200}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={expenseChart==='donut'?50:0} outerRadius={80} dataKey="value" paddingAngle={2}>
                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                  </Pie>
                  <Tooltip formatter={v => `₹${v.toLocaleString()}`}/>
                </PieChart>
              </ResponsiveContainer>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {pieData.map((d, i) => (
                  <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                    <div style={{ width: 10, height: 10, borderRadius: 2, background: COLORS[i%COLORS.length], flexShrink: 0 }}/>
                    <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</span>
                    <span style={{ color: 'var(--text2)', fontWeight: 600 }}>₹{d.value.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, marginBottom: 16, fontSize: 14 }}>Workout Types</div>
          {wTypePie.length === 0 ? <EmptyState msg="No workouts logged"/> : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <ResponsiveContainer width="60%" height={200}>
                <PieChart>
                  <Pie data={wTypePie} cx="50%" cy="50%" outerRadius={80} dataKey="value" paddingAngle={2}>
                    {wTypePie.map((_, i) => <Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                  </Pie>
                  <Tooltip/>
                </PieChart>
              </ResponsiveContainer>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {wTypePie.map((d, i) => (
                  <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                    <div style={{ width: 10, height: 10, borderRadius: 2, background: COLORS[i%COLORS.length], flexShrink: 0 }}/>
                    <span style={{ flex: 1 }}>{d.name}</span>
                    <span style={{ color: 'var(--text2)', fontWeight: 600 }}>{d.value}x</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Workout + Tasks */}
      <div className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 14 }}>Weekly Workout Activity</div>
            <ChartToggle value={workoutChart} onChange={setWorkoutChart} options={[{id:'bar',label:'Bar'},{id:'line',label:'Line'}]}/>
          </div>
          {workouts.length === 0 ? <EmptyState msg="No workout data"/> : (
            <ResponsiveContainer width="100%" height={220}>
              {workoutChart === 'bar' ? (
                <BarChart data={workoutData} {...chartProps}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
                  <XAxis dataKey="week" tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false}/>
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false} axisLine={false}/>
                  <Tooltip content={<CustomTooltip/>}/><Legend wrapperStyle={{ fontSize: 12 }}/>
                  <Bar dataKey="sessions" fill="#8b5cf6" name="Sessions" radius={[4,4,0,0]}/>
                  <Bar dataKey="minutes" fill="#06b6d4" name="Minutes" radius={[4,4,0,0]}/>
                </BarChart>
              ) : (
                <LineChart data={workoutData} {...chartProps}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
                  <XAxis dataKey="week" tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false}/>
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false} axisLine={false}/>
                  <Tooltip content={<CustomTooltip/>}/><Legend wrapperStyle={{ fontSize: 12 }}/>
                  <Line type="monotone" dataKey="sessions" stroke="#8b5cf6" strokeWidth={2} name="Sessions"/>
                  <Line type="monotone" dataKey="minutes" stroke="#06b6d4" strokeWidth={2} name="Minutes"/>
                </LineChart>
              )}
            </ResponsiveContainer>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 14 }}>Task Completion (7 days)</div>
            <ChartToggle value={taskChart} onChange={setTaskChart} options={[{id:'bar',label:'Bar'},{id:'line',label:'Line'}]}/>
          </div>
          {Object.keys(tasks).length === 0 ? <EmptyState msg="No tasks recorded"/> : (
            <ResponsiveContainer width="100%" height={220}>
              {taskChart === 'bar' ? (
                <BarChart data={taskData} {...chartProps}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false}/>
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false} axisLine={false}/>
                  <Tooltip content={<CustomTooltip/>}/><Legend wrapperStyle={{ fontSize: 12 }}/>
                  <Bar dataKey="total" fill="var(--border)" name="Total" radius={[4,4,0,0]}/>
                  <Bar dataKey="done" fill="#2dba74" name="Done" radius={[4,4,0,0]}/>
                </BarChart>
              ) : (
                <LineChart data={taskData} {...chartProps}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false}/>
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false} axisLine={false}/>
                  <Tooltip content={<CustomTooltip/>}/><Legend wrapperStyle={{ fontSize: 12 }}/>
                  <Line type="monotone" dataKey="total" stroke="var(--border)" strokeWidth={2} name="Total"/>
                  <Line type="monotone" dataKey="done" stroke="#2dba74" strokeWidth={2} name="Done"/>
                </LineChart>
              )}
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {radarData.length > 0 && (
        <div className="card">
          <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, marginBottom: 16, fontSize: 14 }}>Habit Performance Radar (Last 7 Days)</div>
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="var(--border)"/>
              <PolarAngleAxis dataKey="habit" tick={{ fontSize: 11, fill: 'var(--text2)' }}/>
              <PolarRadiusAxis angle={30} domain={[0,100]} tick={{ fontSize: 10, fill: 'var(--text2)' }}/>
              <Radar name="Score" dataKey="score" stroke="#e8593a" fill="#e8593a" fillOpacity={0.3}/>
              <Tooltip content={<CustomTooltip/>}/>
            </RadarChart>
          </ResponsiveContainer>
        </div>
      )}

      {transactions.length > 0 && (
        <div className="card">
          <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, marginBottom: 16, fontSize: 14 }}>Monthly Savings Trend</div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={financeData} {...chartProps}>
              <defs><linearGradient id="savGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#2dba74" stopOpacity={0.2}/><stop offset="95%" stopColor="#2dba74" stopOpacity={0}/></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false}/>
              <YAxis tick={{ fontSize: 11, fill: 'var(--text2)' }} tickLine={false} axisLine={false}/>
              <Tooltip content={<CustomTooltip/>}/>
              <Line type="monotone" dataKey="savings" stroke="#2dba74" strokeWidth={2.5} dot={{ fill: '#2dba74', r: 4 }} name="Savings"/>
              <Line type="monotone" dataKey="income" stroke="#3a7bd5" strokeWidth={1.5} strokeDasharray="5 5" dot={false} name="Income"/>
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
