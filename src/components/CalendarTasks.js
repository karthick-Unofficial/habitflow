import React, { useState, useEffect } from 'react';
import { storage } from '../utils/storage';
import { Plus, Trash2, Check, ChevronLeft, ChevronRight, X, Circle } from 'lucide-react';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay, addMonths, subMonths } from 'date-fns';

const PRIORITY = { high: { label: 'High', color: 'var(--accent)' }, medium: { label: 'Medium', color: 'var(--yellow)' }, low: { label: 'Low', color: 'var(--green)' } };

export default function CalendarTasks() {
  const [tasks, setTasks]       = useState(() => storage.get('tasks'));
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', priority: 'medium', time: '' });

  useEffect(() => { storage.set('tasks', tasks); }, [tasks]);

  const addTask = () => {
    if (!form.title.trim()) return;
    const task = { ...form, id: Date.now().toString(), done: false, createdAt: new Date().toISOString() };
    setTasks(t => ({ ...t, [selectedDate]: [...(t[selectedDate] || []), task] }));
    setForm({ title: '', priority: 'medium', time: '' });
    setShowForm(false);
  };

  const toggleTask = (date, id) => {
    setTasks(t => ({ ...t, [date]: (t[date] || []).map(task => task.id === id ? { ...task, done: !task.done } : task) }));
  };

  const deleteTask = (date, id) => {
    setTasks(t => {
      const updated = (t[date] || []).filter(task => task.id !== id);
      if (updated.length === 0) { const n = { ...t }; delete n[date]; return n; }
      return { ...t, [date]: updated };
    });
  };

  // Calendar grid
  const monthStart = startOfMonth(currentMonth);
  const monthEnd   = endOfMonth(currentMonth);
  const calStart   = startOfWeek(monthStart);
  const calEnd     = endOfWeek(monthEnd);
  const days = [];
  let d = calStart;
  while (d <= calEnd) { days.push(d); d = addDays(d, 1); }

  const getDayTaskCount = (day) => (tasks[format(day, 'yyyy-MM-dd')] || []).length;
  const getDayDoneCount = (day) => (tasks[format(day, 'yyyy-MM-dd')] || []).filter(t => t.done).length;

  const selectedTasks = tasks[selectedDate] || [];
  const totalToday = selectedTasks.length;
  const doneToday  = selectedTasks.filter(t => t.done).length;

  // All upcoming tasks
  const allDates = Object.keys(tasks).sort();
  const upcoming = allDates.slice(0, 7).flatMap(date => (tasks[date] || []).filter(t => !t.done).map(t => ({ ...t, date })));

  return (
    <div className="grid-2" style={{ alignItems: 'start' }}>
      {/* Calendar */}
      <div>
        <div className="card" style={{ marginBottom: 16 }}>
          {/* Month nav */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <button className="btn btn-ghost" style={{ padding: '6px 10px' }} onClick={() => setCurrentMonth(m => subMonths(m, 1))}><ChevronLeft size={16}/></button>
            <h3 style={{ fontFamily: 'var(--font-head)', fontWeight: 700 }}>{format(currentMonth, 'MMMM yyyy')}</h3>
            <button className="btn btn-ghost" style={{ padding: '6px 10px' }} onClick={() => setCurrentMonth(m => addMonths(m, 1))}><ChevronRight size={16}/></button>
          </div>

          {/* Day headers */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', marginBottom: 4 }}>
            {['Su','Mo','Tu','We','Th','Fr','Sa'].map(d => (
              <div key={d} style={{ textAlign: 'center', fontSize: 11, fontWeight: 700, color: 'var(--text2)', padding: '4px 0' }}>{d}</div>
            ))}
          </div>

          {/* Day cells */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2 }}>
            {days.map((day, i) => {
              const dateStr  = format(day, 'yyyy-MM-dd');
              const isToday  = isSameDay(day, new Date());
              const isSel    = dateStr === selectedDate;
              const inMonth  = isSameMonth(day, currentMonth);
              const count    = getDayTaskCount(day);
              const done     = getDayDoneCount(day);
              return (
                <button key={i} onClick={() => setSelectedDate(dateStr)}
                  style={{ padding: '8px 4px', borderRadius: 8, border: 'none', cursor: 'pointer', textAlign: 'center',
                    background: isSel ? 'var(--accent)' : isToday ? 'var(--bg2)' : 'transparent',
                    color: isSel ? '#fff' : !inMonth ? 'var(--border)' : isToday ? 'var(--accent)' : 'var(--text)',
                    position: 'relative', transition: 'all 0.15s' }}>
                  <div style={{ fontWeight: isToday || isSel ? 700 : 400, fontSize: 13 }}>{format(day, 'd')}</div>
                  {count > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 2, marginTop: 2 }}>
                      {done < count && <span style={{ width: 5, height: 5, borderRadius: '50%', background: isSel ? 'rgba(255,255,255,0.8)' : 'var(--accent)', display: 'inline-block' }}/>}
                      {done > 0 && <span style={{ width: 5, height: 5, borderRadius: '50%', background: isSel ? 'rgba(255,255,255,0.8)' : 'var(--green)', display: 'inline-block' }}/>}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Upcoming */}
        <div className="card">
          <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, marginBottom: 12, fontSize: 14 }}>Pending Tasks</div>
          {upcoming.length === 0 ? (
            <div style={{ color: 'var(--text2)', fontSize: 13, textAlign: 'center', padding: 16 }}>All caught up! 🎉</div>
          ) : upcoming.slice(0, 6).map(t => (
            <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: PRIORITY[t.priority]?.color, flexShrink: 0 }}/>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</div>
                <div style={{ fontSize: 11, color: 'var(--text2)' }}>{t.date}{t.time ? ` · ${t.time}` : ''}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Day view */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <div style={{ fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: 18 }}>
              {format(new Date(selectedDate + 'T00:00:00'), 'EEE, MMM d')}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>
              {totalToday > 0 ? `${doneToday}/${totalToday} tasks done` : 'No tasks'}
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => setShowForm(s => !s)}><Plus size={15}/> Task</button>
        </div>

        {/* Progress bar */}
        {totalToday > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ height: 6, borderRadius: 3, background: 'var(--bg2)', overflow: 'hidden' }}>
              <div style={{ height: '100%', background: 'var(--green)', width: `${doneToday/totalToday*100}%`, transition: 'width 0.3s', borderRadius: 3 }}/>
            </div>
          </div>
        )}

        {showForm && (
          <div style={{ background: 'var(--bg)', borderRadius: 10, padding: 14, marginBottom: 16, border: '1px solid var(--border)' }}>
            <input className="input" placeholder="Task title..." value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              onKeyDown={e => e.key === 'Enter' && addTask()} style={{ marginBottom: 8 }}/>
            <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
              <select className="select" style={{ flex: 1 }} value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>
              <input className="input" type="time" style={{ width: 120 }} value={form.time} onChange={e => setForm(f => ({ ...f, time: e.target.value }))}/>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-primary" onClick={addTask}>Add</button>
              <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </div>
        )}

        {selectedTasks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text2)' }}>
            <div style={{ fontSize: 36, marginBottom: 8 }}>📋</div>
            <div style={{ fontSize: 14 }}>No tasks for this day</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[...selectedTasks].sort((a,b) => { const p = { high: 0, medium: 1, low: 2 }; return p[a.priority] - p[b.priority]; }).map(task => (
              <div key={task.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 10, background: task.done ? 'var(--bg)' : 'var(--surface)', border: '1px solid var(--border)' }}>
                <button onClick={() => toggleTask(selectedDate, task.id)}
                  style={{ width: 22, height: 22, borderRadius: '50%', border: `2px solid ${PRIORITY[task.priority]?.color}`, background: task.done ? PRIORITY[task.priority]?.color : 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {task.done && <Check size={12} color="#fff"/>}
                </button>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 500, textDecoration: task.done ? 'line-through' : 'none', color: task.done ? 'var(--text2)' : 'var(--text)' }}>{task.title}</div>
                  {task.time && <div style={{ fontSize: 11, color: 'var(--text2)' }}>{task.time}</div>}
                </div>
                <span className={`badge badge-${task.priority === 'high' ? 'red' : task.priority === 'medium' ? 'yellow' : 'green'}`}>{PRIORITY[task.priority]?.label}</span>
                <button onClick={() => deleteTask(selectedDate, task.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)' }}><Trash2 size={13}/></button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
