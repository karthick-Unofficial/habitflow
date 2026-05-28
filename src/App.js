import React, { useState, useEffect } from 'react';
import { storage } from './utils/storage';
import { useStorage } from './hooks/useStorage';
import HabitTracker   from './components/HabitTracker';
import BudgetTracker  from './components/BudgetTracker';
import CalendarTasks  from './components/CalendarTasks';
import HealthMonitor  from './components/HealthMonitor';
import Analytics      from './components/Analytics';
import NotesMaker     from './components/NotesMaker';
import './App.css';

import {
  Activity, DollarSign, Calendar, Heart, BarChart2,
  Moon, Sun, Download, Upload, Menu, X, Flame, BookOpen,
  AlertCircle, Loader
} from 'lucide-react';

const TABS = [
  { id: 'habits',    label: 'Habits',    icon: Flame },
  { id: 'budget',    label: 'Finance',   icon: DollarSign },
  { id: 'calendar',  label: 'Calendar',  icon: Calendar },
  { id: 'health',    label: 'Health',    icon: Heart },
  { id: 'analytics', label: 'Analytics', icon: BarChart2 },
  { id: 'notes',     label: 'Notes',     icon: BookOpen },
];

const COMPONENTS = {
  habits:    HabitTracker,
  budget:    BudgetTracker,
  calendar:  CalendarTasks,
  health:    HealthMonitor,
  analytics: Analytics,
  notes:     NotesMaker,
};

export default function App() {
  const { ready, serverOk } = useStorage();

  const [tab,       setTab]       = useState('habits');
  const [dark,      setDark]      = useState(false);
  const [menuOpen,  setMenuOpen]  = useState(false);
  const [importMsg, setImportMsg] = useState('');

  // After data loads, apply saved dark-mode preference
  useEffect(() => {
    if (ready) {
      const savedDark = storage.get('settings')?.darkMode ?? false;
      setDark(savedDark);
      document.documentElement.setAttribute('data-theme', savedDark ? 'dark' : 'light');
    }
  }, [ready]);

  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.setAttribute('data-theme', next ? 'dark' : 'light');
    const s = storage.get('settings');
    storage.set('settings', { ...s, darkMode: next });
  };

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const ok = await storage.importAll(ev.target.result);
      setImportMsg(ok ? '✓ Imported!' : '✗ Failed');
      setTimeout(() => setImportMsg(''), 3000);
      if (ok) window.location.reload();
    };
    reader.readAsText(file);
  };

  // ── Loading screen ────────────────────────────────────────────────────────
  if (!ready) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 16, background: 'var(--bg)', color: 'var(--text2)' }}>
        <Activity size={36} style={{ color: 'var(--accent)', animation: 'spin 1s linear infinite' }}/>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 18 }}>Loading HabitFlow…</div>
        <div style={{ fontSize: 13 }}>Reading your data files</div>
      </div>
    );
  }

  const ActiveComponent = COMPONENTS[tab];

  return (
    <div className="app">
      {/* Server offline banner */}
      {!serverOk && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, zIndex: 9999,
          background: '#f5a62322', borderBottom: '1px solid #f5a623',
          padding: '8px 20px', display: 'flex', alignItems: 'center', gap: 10, fontSize: 13,
        }}>
          <AlertCircle size={15} style={{ color: '#f5a623', flexShrink: 0 }}/>
          <span><strong>Server not running</strong> — data won't be saved to files.
            Start it with: <code style={{ background: 'var(--bg2)', padding: '1px 6px', borderRadius: 4 }}>cd server && node index.js</code>
          </span>
        </div>
      )}

      <aside className={`sidebar ${menuOpen ? 'open' : ''}`} style={!serverOk ? { paddingTop: 38 } : {}}>
        <div className="sidebar-header">
          <div className="logo"><Activity size={22}/><span>HabitFlow</span></div>
          <button className="close-menu" onClick={() => setMenuOpen(false)}><X size={18}/></button>
        </div>
        <nav className="sidebar-nav">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item ${tab === id ? 'active' : ''}`}
              onClick={() => { setTab(id); setMenuOpen(false); }}>
              <Icon size={18}/><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          {/* Server status dot */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px',
            fontSize: 12, color: 'var(--text2)' }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%',
              background: serverOk ? '#2dba74' : '#f5a623',
              boxShadow: serverOk ? '0 0 6px #2dba7488' : '0 0 6px #f5a62388' }}/>
            {serverOk ? 'Files synced' : 'Server offline'}
          </div>

          <button className="icon-btn" onClick={toggleDark}>
            {dark ? <Sun size={16}/> : <Moon size={16}/>}
            <span>{dark ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
          <button className="icon-btn" onClick={() => storage.downloadAll()}>
            <Download size={16}/><span>Export JSON</span>
          </button>
          <label className="icon-btn">
            <Upload size={16}/><span>Import JSON</span>
            <input type="file" accept=".json" onChange={handleImport} style={{ display: 'none' }}/>
          </label>
          {importMsg && <div className="import-msg">{importMsg}</div>}
        </div>
      </aside>

      <div className="main-area" style={!serverOk ? { paddingTop: 38 } : {}}>
        <header className="top-bar">
          <button className="hamburger" onClick={() => setMenuOpen(o => !o)}><Menu size={20}/></button>
          <div className="top-title">{TABS.find(t => t.id === tab)?.label}</div>
          <button className="theme-toggle-top" onClick={toggleDark}>
            {dark ? <Sun size={18}/> : <Moon size={18}/>}
          </button>
        </header>
        <main className="content" style={tab === 'notes' ? { padding: '0 20px 20px', overflow: 'hidden' } : {}}>
          <ActiveComponent />
        </main>
      </div>

      {menuOpen && <div className="overlay" onClick={() => setMenuOpen(false)}/>}
    </div>
  );
}
