import React, { useState, useEffect, useRef } from 'react';
import { storage } from '../utils/storage';
import {
  Plus, Trash2, Check, Flame, X, Edit2, ChevronLeft,
  TrendingUp, Calendar, Award, Zap, Target
} from 'lucide-react';
import { format, subDays, isToday, startOfMonth, endOfMonth, eachDayOfInterval, getDay } from 'date-fns';

const PRESET_COLORS = [
  '#e8593a','#3a7bd5','#2dba74','#f5a623','#8b5cf6','#ec4899',
  '#06b6d4','#10b981','#f97316','#84cc16','#14b8a6','#a855f7',
  '#ef4444','#3b82f6','#22c55e','#eab308','#6366f1','#db2777',
];

const PRESET_ICONS = [
  '💪','🧘','📚','🥗','💧','🏃','🎯','🛌','✍️','🧠','🎨','🏋️',
  '🚴','🧗','🏊','🎵','🌿','🧹','💊','🐕','🛁','📖','🍎','☕',
  '🧘‍♀️','🏄','⛹️','🎸','✏️','🔬','🌅','🚶',
];

const MOTIVATIONAL = [
  "You're on fire! 🔥", "Keep crushing it! 💪", "Consistency is key! 🗝️",
  "One day at a time! 🌱", "You legend! 🏆", "Habit unlocked! 🎮",
  "Your future self thanks you! 🤝", "Dopamine earned! 🧠",
];

function getMotivational() {
  return MOTIVATIONAL[Math.floor(Math.random() * MOTIVATIONAL.length)];
}

// GitHub-style calendar heatmap
function ConsistencyCalendar({ habitId, logs, color }) {
  const today = new Date();
  const weeks = 26; // 6 months
  const cells = [];

  for (let w = weeks - 1; w >= 0; w--) {
    const weekCells = [];
    for (let d = 0; d < 7; d++) {
      const daysAgo = w * 7 + (6 - d);
      const date = subDays(today, daysAgo);
      const key = `${habitId}_${format(date, 'yyyy-MM-dd')}`;
      const done = !!logs[key];
      weekCells.push({ date, done, key });
    }
    cells.push(weekCells);
  }

  const months = [];
  let lastMonth = null;
  cells.forEach((week, wi) => {
    const m = format(week[0].date, 'MMM');
    if (m !== lastMonth) { months.push({ label: m, col: wi }); lastMonth = m; }
  });

  return (
    <div style={{ overflowX: 'auto' }}>
      <div style={{ minWidth: 520 }}>
        {/* Month labels */}
        <div style={{ display: 'flex', paddingLeft: 24, marginBottom: 4, position: 'relative', height: 16 }}>
          {months.map(({ label, col }) => (
            <div key={col + label} style={{
              position: 'absolute', left: 24 + col * 14, fontSize: 10,
              color: 'var(--text2)', fontWeight: 600
            }}>{label}</div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 0 }}>
          {/* Day labels */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginRight: 4 }}>
            {['','M','','W','','F',''].map((l, i) => (
              <div key={i} style={{ height: 12, fontSize: 9, color: 'var(--text2)', lineHeight: '12px', width: 16, textAlign: 'right' }}>{l}</div>
            ))}
          </div>
          {/* Grid */}
          <div style={{ display: 'flex', gap: 2 }}>
            {cells.map((week, wi) => (
              <div key={wi} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {week.map(({ date, done }) => (
                  <div key={date.toISOString()} title={format(date, 'MMM d, yyyy') + (done ? ' ✓' : '')}
                    style={{
                      width: 12, height: 12, borderRadius: 2,
                      background: done ? color : 'var(--bg2)',
                      opacity: done ? 1 : 0.5,
                      transition: 'all 0.2s',
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 8, fontSize: 10, color: 'var(--text2)' }}>
          <span>Less</span>
          {[0.15, 0.35, 0.6, 0.8, 1].map((op, i) => (
            <div key={i} style={{ width: 10, height: 10, borderRadius: 2, background: color, opacity: op }}/>
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
}

// Habit Detail / Analytics view
function HabitDetail({ habit, logs, onBack, onToggle }) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const last30 = Array.from({ length: 30 }, (_, i) => format(subDays(new Date(), 29 - i), 'yyyy-MM-dd'));
  const last7 = last30.slice(-7);

  const totalDone = Object.keys(logs).filter(k => k.startsWith(habit.id + '_')).length;
  const streak = (() => {
    let s = 0, d = new Date();
    while (logs[`${habit.id}_${format(d, 'yyyy-MM-dd')}`]) { s++; d = subDays(d, 1); }
    return s;
  })();
  const bestStreak = (() => {
    const allKeys = Object.keys(logs).filter(k => k.startsWith(habit.id + '_')).map(k => k.replace(habit.id + '_', '')).sort();
    let best = 0, cur = 0;
    allKeys.forEach((dateStr, i) => {
      if (i === 0) { cur = 1; }
      else {
        const prev = new Date(allKeys[i - 1]);
        const curr = new Date(dateStr);
        const diff = (curr - prev) / 86400000;
        cur = diff === 1 ? cur + 1 : 1;
      }
      best = Math.max(best, cur);
    });
    return best;
  })();
  const weekRate = Math.round(last7.filter(d => logs[`${habit.id}_${d}`]).length / 7 * 100);
  const monthRate = Math.round(last30.filter(d => logs[`${habit.id}_${d}`]).length / 30 * 100);

  // Monthly calendar
  const monthDays = eachDayOfInterval({ start: startOfMonth(new Date()), end: endOfMonth(new Date()) });
  const firstDow = getDay(monthDays[0]);

  return (
    <div style={{ animation: 'slideIn 0.3s ease' }}>
      <style>{`@keyframes slideIn { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }`}</style>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)', display: 'flex', alignItems: 'center', gap: 4, fontSize: 14, fontWeight: 600 }}>
          <ChevronLeft size={18}/> Back
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 32 }}>{habit.icon}</span>
          <div>
            <h2 style={{ fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: 22 }}>{habit.name}</h2>
            <div style={{ fontSize: 12, color: 'var(--text2)' }}>{habit.frequency} · {habit.goal} {habit.unit}</div>
          </div>
        </div>
        <button onClick={() => onToggle(habit.id, today)}
          style={{ marginLeft: 'auto', padding: '8px 20px', borderRadius: 10, border: 'none', cursor: 'pointer',
            background: logs[`${habit.id}_${today}`] ? habit.color : 'var(--bg2)',
            color: logs[`${habit.id}_${today}`] ? '#fff' : 'var(--text)', fontWeight: 700, fontSize: 14,
            display: 'flex', alignItems: 'center', gap: 6, transition: 'all 0.2s' }}>
          <Check size={15}/> {logs[`${habit.id}_${today}`] ? 'Done Today!' : 'Mark Today'}
        </button>
      </div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
        {[
          { label: 'Current Streak', value: streak + ' 🔥', sub: 'days', color: streak > 0 ? '#f5a623' : 'var(--text)' },
          { label: 'Best Streak', value: bestStreak + ' 🏆', sub: 'days ever', color: '#8b5cf6' },
          { label: 'This Week', value: weekRate + '%', sub: 'completion', color: habit.color },
          { label: 'This Month', value: monthRate + '%', sub: 'completion', color: '#2dba74' },
        ].map(s => (
          <div key={s.label} className="stat-card" style={{ borderLeft: `3px solid ${s.color}` }}>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value" style={{ color: s.color, fontSize: 22 }}>{s.value}</div>
            <div className="stat-sub">{s.sub}</div>
          </div>
        ))}
      </div>

      {/* Consistency Calendar */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 14, marginBottom: 4 }}>Consistency Calendar</div>
        <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 14 }}>
          {totalDone} total completions · Like GitHub but for your habits 🟩
        </div>
        <ConsistencyCalendar habitId={habit.id} logs={logs} color={habit.color} />
      </div>

      {/* Monthly view */}
      <div className="card">
        <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 14, marginBottom: 14 }}>
          {format(new Date(), 'MMMM yyyy')} — Day by Day
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginBottom: 8 }}>
          {['S','M','T','W','T','F','S'].map((d, i) => (
            <div key={i} style={{ textAlign: 'center', fontSize: 11, color: 'var(--text2)', fontWeight: 700, paddingBottom: 4 }}>{d}</div>
          ))}
          {Array.from({ length: firstDow }, (_, i) => <div key={'empty'+i}/>)}
          {monthDays.map(day => {
            const ds = format(day, 'yyyy-MM-dd');
            const done = !!logs[`${habit.id}_${ds}`];
            const isTod = isToday(day);
            return (
              <div key={ds} style={{ textAlign: 'center', padding: '6px 0' }}>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%', margin: '0 auto',
                  background: done ? habit.color : isTod ? 'var(--bg2)' : 'transparent',
                  border: isTod ? `2px solid ${habit.color}` : '2px solid transparent',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, fontWeight: done || isTod ? 700 : 400,
                  color: done ? '#fff' : isTod ? habit.color : 'var(--text2)',
                }}>
                  {done ? '✓' : format(day, 'd')}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// Custom color picker with hex input
function ColorPicker({ value, onChange }) {
  const [custom, setCustom] = useState('');
  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
        {PRESET_COLORS.map(c => (
          <button key={c} onClick={() => onChange(c)}
            style={{ width: 28, height: 28, borderRadius: '50%', background: c, border: `3px solid ${value === c ? 'var(--text)' : 'transparent'}`, cursor: 'pointer', transition: 'transform 0.15s', transform: value === c ? 'scale(1.2)' : 'scale(1)' }}/>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input type="color" value={value} onChange={e => onChange(e.target.value)}
          style={{ width: 36, height: 36, borderRadius: 8, border: '2px solid var(--border)', cursor: 'pointer', padding: 2 }}/>
        <input className="input" placeholder="#custom" value={custom} style={{ width: 110, fontSize: 13 }}
          onChange={e => { setCustom(e.target.value); if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) onChange(e.target.value); }}/>
        <span style={{ fontSize: 12, color: 'var(--text2)' }}>Custom color</span>
      </div>
    </div>
  );
}

const DAYS_OF_WEEK = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

export default function HabitTracker() {
  const [habits, setHabits]       = useState(() => storage.get('habits'));
  const [logs, setLogs]           = useState(() => storage.get('habitLogs'));
  const [showForm, setShowForm]   = useState(false);
  const [editHabit, setEditHabit] = useState(null);
  const [detailHabit, setDetailHabit] = useState(null);
  const [toast, setToast]         = useState('');
  const [form, setForm] = useState({
    name: '', icon: '💪', color: PRESET_COLORS[0], goal: 1, unit: 'times',
    frequency: 'daily', timesPerWeek: 3, selectedDays: ['Mon','Wed','Fri'],
  });

  const today = format(new Date(), 'yyyy-MM-dd');
  const last7 = Array.from({ length: 7 }, (_, i) => format(subDays(new Date(), 6 - i), 'yyyy-MM-dd'));

  useEffect(() => { storage.set('habits', habits); }, [habits]);
  useEffect(() => { storage.set('habitLogs', logs); }, [logs]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const saveHabit = () => {
    if (!form.name.trim()) return;
    if (editHabit) {
      setHabits(h => h.map(x => x.id === editHabit.id ? { ...x, ...form } : x));
      showToast('Habit updated! ✨');
    } else {
      setHabits(h => [...h, { ...form, id: Date.now().toString(), createdAt: today }]);
      showToast('New habit created! 🌱');
    }
    setForm({ name: '', icon: '💪', color: PRESET_COLORS[0], goal: 1, unit: 'times', frequency: 'daily', timesPerWeek: 3, selectedDays: ['Mon','Wed','Fri'] });
    setShowForm(false); setEditHabit(null);
  };

  const deleteHabit = (id) => {
    setHabits(h => h.filter(x => x.id !== id));
    const newLogs = { ...logs };
    Object.keys(newLogs).filter(k => k.startsWith(id + '_')).forEach(k => delete newLogs[k]);
    setLogs(newLogs);
    showToast('Habit deleted. Goodbye! 👋');
  };

  const toggleLog = (habitId, date) => {
    setLogs(l => {
      const key = `${habitId}_${date}`;
      const newVal = !l[key];
      if (newVal && date === today) showToast(getMotivational());
      return { ...l, [key]: newVal };
    });
  };

  const isLogged = (habitId, date) => !!logs[`${habitId}_${date}`];

  const getStreak = (habitId) => {
    let streak = 0, d = new Date();
    while (logs[`${habitId}_${format(d, 'yyyy-MM-dd')}`]) { streak++; d = subDays(d, 1); }
    return streak;
  };

  const completedToday = habits.filter(h => isLogged(h.id, today)).length;

  const openEdit = (h) => {
    setEditHabit(h);
    setForm({ name: h.name, icon: h.icon, color: h.color, goal: h.goal, unit: h.unit,
      frequency: h.frequency, timesPerWeek: h.timesPerWeek || 3, selectedDays: h.selectedDays || ['Mon','Wed','Fri'] });
    setShowForm(true);
  };

  const toggleDay = (day) => {
    setForm(f => ({
      ...f,
      selectedDays: f.selectedDays.includes(day) ? f.selectedDays.filter(d => d !== day) : [...f.selectedDays, day]
    }));
  };

  if (detailHabit) {
    return <HabitDetail habit={detailHabit} logs={logs}
      onBack={() => setDetailHabit(null)} onToggle={toggleLog} />;
  }

  return (
    <div>
      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', top: 20, right: 20, background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 12, padding: '12px 20px', fontWeight: 700, fontSize: 14, zIndex: 9999,
          boxShadow: '0 8px 32px rgba(0,0,0,0.15)', animation: 'toastIn 0.3s ease',
          color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8,
        }}>
          {toast}
        </div>
      )}
      <style>{`
        @keyframes toastIn { from { opacity: 0; transform: translateY(-10px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes popIn { from { transform: scale(0.8); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        .habit-row:hover { background: var(--bg2) !important; }
        .check-btn:hover { transform: scale(1.15) !important; }
      `}</style>

      {/* Stats */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-label">Today's Progress</div>
          <div className="stat-value" style={{ color: 'var(--accent)' }}>{completedToday}/{habits.length}</div>
          <div style={{ height: 4, borderRadius: 2, background: 'var(--bg2)', marginTop: 8, overflow: 'hidden' }}>
            <div style={{ height: '100%', background: 'var(--accent)', width: habits.length ? `${completedToday/habits.length*100}%` : '0%', transition: 'width 0.5s ease', borderRadius: 2 }}/>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Habits</div>
          <div className="stat-value">{habits.length}</div>
          <div className="stat-sub">being tracked</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Best Streak</div>
          <div className="stat-value" style={{ color: 'var(--yellow)' }}>
            {habits.length ? Math.max(...habits.map(h => getStreak(h.id))) : 0} 🔥
          </div>
          <div className="stat-sub">days in a row</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Week Rate</div>
          <div className="stat-value" style={{ color: 'var(--green)' }}>
            {habits.length
              ? Math.round((last7.reduce((acc, d) => acc + habits.filter(h => isLogged(h.id, d)).length, 0) / (habits.length * 7)) * 100)
              : 0}%
          </div>
          <div className="stat-sub">completion rate</div>
        </div>
      </div>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 className="section-title" style={{ marginBottom: 0 }}>My Habits</h2>
        <button className="btn btn-primary" onClick={() => { setShowForm(true); setEditHabit(null); setForm({ name:'',icon:'💪',color:PRESET_COLORS[0],goal:1,unit:'times',frequency:'daily',timesPerWeek:3,selectedDays:['Mon','Wed','Fri'] }); }}>
          <Plus size={16}/> Add Habit
        </button>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="card" style={{ marginBottom: 20, animation: 'popIn 0.25s ease' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
            <h3 style={{ fontFamily: 'var(--font-head)', fontWeight: 700 }}>{editHabit ? '✏️ Edit Habit' : '✨ New Habit'}</h3>
            <button onClick={() => { setShowForm(false); setEditHabit(null); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)' }}><X size={18}/></button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Habit Name</label>
              <input className="input" placeholder="e.g. Morning Run" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}/>
            </div>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Goal</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="input" type="number" min={1} style={{ width: 80 }} value={form.goal} onChange={e => setForm(f => ({ ...f, goal: parseInt(e.target.value) || 1 }))}/>
                <input className="input" placeholder="unit" style={{ flex: 1 }} value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}/>
              </div>
            </div>
          </div>

          {/* Frequency */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 6 }}>Frequency</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {['daily', 'times_per_week', 'selected_days'].map(f => (
                <button key={f} onClick={() => setForm(fm => ({ ...fm, frequency: f }))}
                  style={{ padding: '6px 14px', borderRadius: 20, border: `2px solid ${form.frequency === f ? 'var(--accent)' : 'var(--border)'}`,
                    background: form.frequency === f ? 'var(--accent)' : 'var(--bg)', color: form.frequency === f ? '#fff' : 'var(--text)',
                    cursor: 'pointer', fontSize: 13, fontWeight: 600, transition: 'all 0.2s' }}>
                  {f === 'daily' ? '📅 Daily' : f === 'times_per_week' ? '🗓️ Times/Week' : '📌 Specific Days'}
                </button>
              ))}
            </div>
            {form.frequency === 'times_per_week' && (
              <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 13, color: 'var(--text2)' }}>Times per week:</span>
                <input type="number" min={1} max={7} className="input" style={{ width: 70 }} value={form.timesPerWeek}
                  onChange={e => setForm(f => ({ ...f, timesPerWeek: parseInt(e.target.value) || 1 }))}/>
              </div>
            )}
            {form.frequency === 'selected_days' && (
              <div style={{ marginTop: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {DAYS_OF_WEEK.map(d => (
                  <button key={d} onClick={() => toggleDay(d)}
                    style={{ padding: '4px 12px', borderRadius: 20, border: `2px solid ${form.selectedDays.includes(d) ? 'var(--accent)' : 'var(--border)'}`,
                      background: form.selectedDays.includes(d) ? 'var(--accent)' : 'var(--bg)',
                      color: form.selectedDays.includes(d) ? '#fff' : 'var(--text)',
                      cursor: 'pointer', fontSize: 13, fontWeight: 600, transition: 'all 0.15s' }}>
                    {d}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Icons */}
          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 6 }}>Icon</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxHeight: 120, overflowY: 'auto' }}>
              {PRESET_ICONS.map(ic => (
                <button key={ic} onClick={() => setForm(f => ({ ...f, icon: ic }))}
                  style={{ fontSize: 20, padding: '4px 8px', borderRadius: 8,
                    border: `2px solid ${form.icon === ic ? 'var(--accent)' : 'var(--border)'}`,
                    background: form.icon === ic ? 'var(--accent)22' : 'var(--bg)',
                    cursor: 'pointer', transition: 'all 0.15s', transform: form.icon === ic ? 'scale(1.2)' : 'scale(1)' }}>
                  {ic}
                </button>
              ))}
            </div>
          </div>

          {/* Colors */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 6 }}>Color</label>
            <ColorPicker value={form.color} onChange={c => setForm(f => ({ ...f, color: c }))} />
          </div>

          {/* Preview */}
          <div style={{ marginBottom: 16, padding: '10px 14px', borderRadius: 10, background: 'var(--bg2)', display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 24 }}>{form.icon}</span>
            <div>
              <div style={{ fontWeight: 700, color: form.color }}>{form.name || 'Habit Name'}</div>
              <div style={{ fontSize: 12, color: 'var(--text2)' }}>{form.goal} {form.unit} · {form.frequency.replace(/_/g,' ')}</div>
            </div>
            <div style={{ marginLeft: 'auto', width: 14, height: 14, borderRadius: '50%', background: form.color }}/>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-primary" onClick={saveHabit}>{editHabit ? 'Update Habit' : 'Create Habit'}</button>
            <button className="btn btn-ghost" onClick={() => { setShowForm(false); setEditHabit(null); }}>Cancel</button>
          </div>
        </div>
      )}

      {/* Habits list */}
      {habits.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text2)' }}>
          <div style={{ fontSize: 52, marginBottom: 12 }}>🌱</div>
          <div style={{ fontFamily: 'var(--font-head)', fontSize: 18, marginBottom: 8 }}>No habits yet!</div>
          <div style={{ fontSize: 14 }}>Your future self is waiting. Add your first habit!</div>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr repeat(7, 44px) 80px 60px', gap: 0,
            padding: '10px 16px', borderBottom: '1px solid var(--border)', background: 'var(--bg)' }}>
            <div style={{ fontSize: 11, color: 'var(--text2)', fontWeight: 600 }}>HABIT</div>
            {last7.map(d => (
              <div key={d} style={{ textAlign: 'center', fontSize: 11, color: isToday(new Date(d + 'T00:00:00')) ? 'var(--accent)' : 'var(--text2)', fontWeight: 600 }}>
                {format(new Date(d + 'T00:00:00'), 'EEE')[0]}<br/>
                <span style={{ fontWeight: 800 }}>{format(new Date(d + 'T00:00:00'), 'd')}</span>
              </div>
            ))}
            <div style={{ fontSize: 11, color: 'var(--text2)', fontWeight: 600, textAlign: 'center' }}>STREAK</div>
            <div/>
          </div>
          {habits.map((h, i) => (
            <div key={h.id} className="habit-row" style={{
              display: 'grid', gridTemplateColumns: '1fr repeat(7, 44px) 80px 60px', gap: 0,
              padding: '12px 16px', borderBottom: i < habits.length - 1 ? '1px solid var(--border)' : 'none',
              alignItems: 'center', transition: 'background 0.15s', cursor: 'pointer',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }} onClick={() => setDetailHabit(h)}>
                <span style={{ fontSize: 22, transition: 'transform 0.2s' }}>{h.icon}</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14, color: h.color }}>{h.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text2)' }}>
                    {h.frequency === 'selected_days' ? h.selectedDays?.join(',') : h.frequency === 'times_per_week' ? `${h.timesPerWeek}×/wk` : 'daily'}
                  </div>
                </div>
              </div>
              {last7.map(d => (
                <div key={d} style={{ textAlign: 'center' }}>
                  <button className="check-btn" onClick={(e) => { e.stopPropagation(); toggleLog(h.id, d); }}
                    style={{ width: 30, height: 30, borderRadius: '50%', border: 'none', cursor: 'pointer',
                      background: isLogged(h.id, d) ? h.color : 'var(--bg2)',
                      color: isLogged(h.id, d) ? '#fff' : 'var(--text2)',
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'all 0.15s', transform: isLogged(h.id, d) ? 'scale(1.1)' : 'scale(1)',
                      boxShadow: isLogged(h.id, d) ? `0 2px 8px ${h.color}55` : 'none',
                    }}>
                    {isLogged(h.id, d) ? <Check size={14}/> : ''}
                  </button>
                </div>
              ))}
              <div style={{ textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                <Flame size={14} style={{ color: getStreak(h.id) > 0 ? '#f5a623' : 'var(--text2)' }}/>
                <span style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 15 }}>{getStreak(h.id)}</span>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button onClick={(e) => { e.stopPropagation(); openEdit(h); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)', padding: 4 }}><Edit2 size={14}/></button>
                <button onClick={(e) => { e.stopPropagation(); deleteHabit(h.id); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)', padding: 4 }}><Trash2 size={14}/></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
