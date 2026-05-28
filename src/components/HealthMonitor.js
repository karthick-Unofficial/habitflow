import React, { useState, useEffect } from 'react';
import { storage } from '../utils/storage';
import { Plus, Trash2, Activity, Heart, Zap, X } from 'lucide-react';
import { format, subDays } from 'date-fns';

const WORKOUT_TYPES = ['Running','Cycling','Swimming','Weight Training','HIIT','Yoga','Walking','Boxing','Rowing','Other'];
const MUSCLE_GROUPS = ['Full Body','Chest','Back','Legs','Shoulders','Arms','Core','Cardio'];

export default function HealthMonitor() {
  const [workouts, setWorkouts] = useState(() => storage.get('workouts'));
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    type: 'Running', date: format(new Date(), 'yyyy-MM-dd'), duration: '', calories: '',
    distance: '', sets: '', reps: '', weight: '', notes: '', muscleGroup: 'Full Body', feeling: 3
  });

  useEffect(() => { storage.set('workouts', workouts); }, [workouts]);

  const addWorkout = () => {
    if (!form.duration) return;
    setWorkouts(w => [{ ...form, id: Date.now().toString() }, ...w]);
    setForm({ type: 'Running', date: format(new Date(), 'yyyy-MM-dd'), duration: '', calories: '', distance: '', sets: '', reps: '', weight: '', notes: '', muscleGroup: 'Full Body', feeling: 3 });
    setShowForm(false);
  };

  // Stats
  const last30 = workouts.filter(w => {
    const d = new Date(w.date);
    return d >= subDays(new Date(), 30);
  });
  const totalCals = last30.reduce((s, w) => s + (parseFloat(w.calories) || 0), 0);
  const totalMins = last30.reduce((s, w) => s + (parseFloat(w.duration) || 0), 0);
  const avgFeeling = last30.length ? (last30.reduce((s, w) => s + w.feeling, 0) / last30.length).toFixed(1) : 0;

  // Group by week for display
  const recentWorkouts = workouts.slice(0, 10);

  const FEELING_EMOJI = { 1: '😫', 2: '😓', 3: '😊', 4: '💪', 5: '🔥' };
  const isStrengthType = ['Weight Training','HIIT','Boxing'].includes(form.type);

  return (
    <div>
      {/* Stats */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="stat-card" style={{ borderLeft: '4px solid var(--accent)' }}>
          <div className="stat-label">Workouts (30d)</div>
          <div className="stat-value" style={{ color: 'var(--accent)' }}>{last30.length}</div>
          <div className="stat-sub">sessions logged</div>
        </div>
        <div className="stat-card" style={{ borderLeft: '4px solid var(--yellow)' }}>
          <div className="stat-label">Calories Burned</div>
          <div className="stat-value" style={{ color: 'var(--yellow)' }}>{Math.round(totalCals).toLocaleString()}</div>
          <div className="stat-sub">kcal this month</div>
        </div>
        <div className="stat-card" style={{ borderLeft: '4px solid var(--purple)' }}>
          <div className="stat-label">Active Time</div>
          <div className="stat-value" style={{ color: 'var(--purple)' }}>{Math.round(totalMins / 60 * 10) / 10}h</div>
          <div className="stat-sub">{Math.round(totalMins)} minutes</div>
        </div>
        <div className="stat-card" style={{ borderLeft: '4px solid var(--green)' }}>
          <div className="stat-label">Avg Feeling</div>
          <div className="stat-value" style={{ color: 'var(--green)' }}>{avgFeeling} {FEELING_EMOJI[Math.round(avgFeeling)] || ''}</div>
          <div className="stat-sub">out of 5.0</div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 className="section-title" style={{ marginBottom: 0 }}>Workout Log</h2>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}><Plus size={16}/> Log Workout</button>
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
            <h3 style={{ fontFamily: 'var(--font-head)', fontWeight: 700 }}>Log Workout</h3>
            <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)' }}><X size={18}/></button>
          </div>

          <div className="grid-2" style={{ marginBottom: 12 }}>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Workout Type</label>
              <select className="select" style={{ width: '100%' }} value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                {WORKOUT_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Muscle Group</label>
              <select className="select" style={{ width: '100%' }} value={form.muscleGroup} onChange={e => setForm(f => ({ ...f, muscleGroup: e.target.value }))}>
                {MUSCLE_GROUPS.map(g => <option key={g}>{g}</option>)}
              </select>
            </div>
          </div>

          <div className="grid-2" style={{ marginBottom: 12 }}>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Date</label>
              <input className="input" type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))}/>
            </div>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Duration (minutes)</label>
              <input className="input" type="number" placeholder="45" value={form.duration} onChange={e => setForm(f => ({ ...f, duration: e.target.value }))}/>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: isStrengthType ? '1fr 1fr 1fr' : '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Calories Burned</label>
              <input className="input" type="number" placeholder="300" value={form.calories} onChange={e => setForm(f => ({ ...f, calories: e.target.value }))}/>
            </div>
            {!isStrengthType && (
              <div>
                <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Distance (km)</label>
                <input className="input" type="number" placeholder="5.0" step="0.1" value={form.distance} onChange={e => setForm(f => ({ ...f, distance: e.target.value }))}/>
              </div>
            )}
            {isStrengthType && (
              <>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Sets</label>
                  <input className="input" type="number" placeholder="4" value={form.sets} onChange={e => setForm(f => ({ ...f, sets: e.target.value }))}/>
                </div>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Reps</label>
                  <input className="input" type="number" placeholder="12" value={form.reps} onChange={e => setForm(f => ({ ...f, reps: e.target.value }))}/>
                </div>
              </>
            )}
          </div>

          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 6 }}>How did it feel? {FEELING_EMOJI[form.feeling]}</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {[1,2,3,4,5].map(n => (
                <button key={n} onClick={() => setForm(f => ({ ...f, feeling: n }))}
                  style={{ flex: 1, padding: '8px 4px', borderRadius: 8, border: `2px solid ${form.feeling === n ? 'var(--accent)' : 'var(--border)'}`, background: form.feeling === n ? 'var(--accent)' : 'var(--bg)', cursor: 'pointer', fontSize: 18, transition: 'all 0.15s' }}>
                  {FEELING_EMOJI[n]}
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Notes</label>
            <input className="input" placeholder="Any notes about this session..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}/>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-primary" onClick={addWorkout}>Log Workout</button>
            <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Workout cards */}
      {recentWorkouts.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text2)' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🏋️</div>
          <div style={{ fontFamily: 'var(--font-head)', fontSize: 18, marginBottom: 8 }}>No workouts logged yet</div>
          <div style={{ fontSize: 14 }}>Start tracking your fitness journey!</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {recentWorkouts.map(w => (
            <div key={w.id} className="card" style={{ padding: '16px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Activity size={20} color="#fff"/>
                  </div>
                  <div>
                    <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 16 }}>{w.type}</div>
                    <div style={{ fontSize: 12, color: 'var(--text2)' }}>{w.date} · {w.muscleGroup}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 20 }}>{FEELING_EMOJI[w.feeling]}</span>
                  <button onClick={() => setWorkouts(ws => ws.filter(x => x.id !== w.id))}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)' }}><Trash2 size={14}/></button>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 20, marginTop: 14, flexWrap: 'wrap' }}>
                {w.duration && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Zap size={14} style={{ color: 'var(--yellow)' }}/>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{w.duration} min</span>
                  </div>
                )}
                {w.calories && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Heart size={14} style={{ color: 'var(--accent)' }}/>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{w.calories} kcal</span>
                  </div>
                )}
                {w.distance && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Activity size={14} style={{ color: 'var(--green)' }}/>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{w.distance} km</span>
                  </div>
                )}
                {w.sets && <span style={{ fontSize: 13, color: 'var(--text2)' }}>{w.sets} sets × {w.reps} reps</span>}
              </div>
              {w.notes && <div style={{ marginTop: 10, fontSize: 13, color: 'var(--text2)', fontStyle: 'italic', borderTop: '1px solid var(--border)', paddingTop: 8 }}>{w.notes}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
