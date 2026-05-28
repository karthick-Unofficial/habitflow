import React, { useState, useEffect } from 'react';
import { storage } from '../utils/storage';
import { Plus, Trash2, TrendingUp, TrendingDown, X, Settings, Heart, AlertTriangle, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';

const BASE_COLORS = {
  'Food':'#e8593a','Transport':'#3a7bd5','Housing':'#8b5cf6','Utilities':'#f5a623',
  'Health':'#2dba74','Entertainment':'#ec4899','Shopping':'#06b6d4','Education':'#10b981',
  'Salary':'#2dba74','Freelance':'#3a7bd5','Investment':'#8b5cf6','Gift':'#ec4899',
  'Other Income':'#f5a623','Other':'#6b7280',
};
const COLOR_PALETTE = ['#e8593a','#3a7bd5','#2dba74','#f5a623','#8b5cf6','#ec4899','#06b6d4','#10b981','#f97316','#84cc16','#14b8a6','#a855f7'];

const BASE_CATEGORIES = {
  income: ['Salary','Freelance','Investment','Gift','Other Income'],
  expense: ['Food','Transport','Housing','Utilities','Health','Entertainment','Shopping','Education','Other'],
};

function WalletHealth({ income, expense, balance, transactions }) {
  const savingsRate = income > 0 ? Math.round((balance / income) * 100) : 0;
  const topExpense = Object.entries(
    transactions.filter(t => t.type === 'expense').reduce((acc, t) => { acc[t.category] = (acc[t.category]||0)+t.amount; return acc; }, {})
  ).sort((a,b)=>b[1]-a[1])[0];

  let healthScore = 100;
  let healthLabel = 'Excellent';
  let healthColor = '#2dba74';
  let tips = [];

  if (savingsRate < 0) { healthScore -= 40; tips.push('You\'re spending more than you earn! Time to trim the fat 🐷'); }
  else if (savingsRate < 10) { healthScore -= 20; tips.push('Try to save at least 10% of income 💡'); }
  else if (savingsRate >= 20) { tips.push('Great savings rate! You\'re crushing it 🏆'); }

  if (topExpense && topExpense[1] > income * 0.4) { healthScore -= 15; tips.push(`${topExpense[0]} is eating ${Math.round(topExpense[1]/income*100)}% of your income 👀`); }
  if (income === 0) { healthScore = 0; tips.push('Add some income to get started! 💰'); }

  if (healthScore >= 80) { healthLabel = 'Excellent 🎉'; healthColor = '#2dba74'; }
  else if (healthScore >= 60) { healthLabel = 'Good 👍'; healthColor = '#3a7bd5'; }
  else if (healthScore >= 40) { healthLabel = 'Fair ⚠️'; healthColor = '#f5a623'; }
  else { healthLabel = 'Needs Work 🚨'; healthColor = '#e8593a'; }

  return (
    <div className="card" style={{ marginBottom: 20, borderLeft: `4px solid ${healthColor}` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <Heart size={18} style={{ color: healthColor }}/>
        <span style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 15 }}>Wallet Health</span>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: 18, color: healthColor }}>{healthLabel}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 14 }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 2 }}>Savings Rate</div>
          <div style={{ fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: 22, color: savingsRate >= 0 ? '#2dba74' : '#e8593a' }}>{savingsRate}%</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 2 }}>Health Score</div>
          <div style={{ fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: 22, color: healthColor }}>{Math.max(0, healthScore)}/100</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 2 }}>Top Expense</div>
          <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>{topExpense ? topExpense[0] : '—'}</div>
        </div>
      </div>
      {/* Health bar */}
      <div style={{ height: 8, borderRadius: 4, background: 'var(--bg2)', overflow: 'hidden', marginBottom: 12 }}>
        <div style={{ height: '100%', background: healthColor, width: `${Math.max(0,healthScore)}%`, borderRadius: 4, transition: 'width 0.8s ease' }}/>
      </div>
      {tips.map((tip, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, color: 'var(--text2)', marginTop: 6 }}>
          {healthScore >= 80 ? <CheckCircle size={14} style={{ color: '#2dba74', flexShrink: 0, marginTop: 2 }}/> : <AlertTriangle size={14} style={{ color: '#f5a623', flexShrink: 0, marginTop: 2 }}/>}
          {tip}
        </div>
      ))}
    </div>
  );
}

export default function BudgetTracker() {
  const [transactions, setTransactions] = useState(() => storage.get('transactions'));
  const [customCats, setCustomCats] = useState(() => storage.get('customCategories'));
  const [showForm, setShowForm] = useState(false);
  const [showCatManager, setShowCatManager] = useState(false);
  const [newCat, setNewCat] = useState({ type: 'expense', name: '', color: COLOR_PALETTE[0] });
  const [form, setForm] = useState({ type: 'expense', amount: '', category: 'Food', description: '', date: format(new Date(), 'yyyy-MM-dd') });
  const [filterMonth, setFilterMonth] = useState(format(new Date(), 'yyyy-MM'));

  useEffect(() => { storage.set('transactions', transactions); }, [transactions]);
  useEffect(() => { storage.set('customCategories', customCats); }, [customCats]);

  const allCategories = {
    income: [...BASE_CATEGORIES.income, ...(customCats.income || []).map(c => c.name)],
    expense: [...BASE_CATEGORIES.expense, ...(customCats.expense || []).map(c => c.name)],
  };
  const catColors = {
    ...BASE_COLORS,
    ...(customCats.income || []).reduce((acc, c) => { acc[c.name] = c.color; return acc; }, {}),
    ...(customCats.expense || []).reduce((acc, c) => { acc[c.name] = c.color; return acc; }, {}),
  };

  const addTx = () => {
    if (!form.amount || isNaN(form.amount)) return;
    setTransactions(t => [{ ...form, amount: parseFloat(form.amount), id: Date.now().toString() }, ...t]);
    setForm({ type: 'expense', amount: '', category: 'Food', description: '', date: format(new Date(), 'yyyy-MM-dd') });
    setShowForm(false);
  };

  const addCustomCategory = () => {
    if (!newCat.name.trim()) return;
    setCustomCats(cc => ({
      ...cc,
      [newCat.type]: [...(cc[newCat.type] || []), { name: newCat.name.trim(), color: newCat.color }]
    }));
    setNewCat({ type: 'expense', name: '', color: COLOR_PALETTE[0] });
  };

  const removeCustomCat = (type, name) => {
    setCustomCats(cc => ({ ...cc, [type]: cc[type].filter(c => c.name !== name) }));
  };

  const filtered = transactions.filter(t => t.date.startsWith(filterMonth));
  const totalIncome = filtered.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExpense = filtered.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const balance = totalIncome - totalExpense;

  const catTotals = {};
  filtered.filter(t => t.type === 'expense').forEach(t => { catTotals[t.category] = (catTotals[t.category] || 0) + t.amount; });
  const sortedCats = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);

  return (
    <div>
      {/* Wallet Health */}
      <WalletHealth income={totalIncome} expense={totalExpense} balance={balance} transactions={filtered} />

      {/* Stats */}
      <div className="grid-3" style={{ marginBottom: 24 }}>
        <div className="stat-card" style={{ borderLeft: '4px solid var(--green)' }}>
          <div className="stat-label">Income</div>
          <div className="stat-value" style={{ color: 'var(--green)' }}>₹{totalIncome.toLocaleString()}</div>
          <div className="stat-sub">{filterMonth}</div>
        </div>
        <div className="stat-card" style={{ borderLeft: '4px solid var(--accent)' }}>
          <div className="stat-label">Expenses</div>
          <div className="stat-value" style={{ color: 'var(--accent)' }}>₹{totalExpense.toLocaleString()}</div>
          <div className="stat-sub">{filterMonth}</div>
        </div>
        <div className="stat-card" style={{ borderLeft: `4px solid ${balance >= 0 ? 'var(--green)' : 'var(--accent)'}` }}>
          <div className="stat-label">Balance</div>
          <div className="stat-value" style={{ color: balance >= 0 ? 'var(--green)' : 'var(--accent)' }}>
            {balance >= 0 ? '+' : ''}₹{balance.toLocaleString()}
          </div>
          <div className="stat-sub">net this month</div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <h2 className="section-title" style={{ marginBottom: 0 }}>Transactions</h2>
          <input type="month" className="input" style={{ width: 160 }} value={filterMonth} onChange={e => setFilterMonth(e.target.value)}/>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-ghost" onClick={() => setShowCatManager(m => !m)} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Settings size={15}/> Categories
          </button>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>
            <Plus size={16}/> Add
          </button>
        </div>
      </div>

      {/* Category Manager */}
      {showCatManager && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
            <h3 style={{ fontFamily: 'var(--font-head)', fontWeight: 700 }}>🏷️ Manage Custom Categories</h3>
            <button onClick={() => setShowCatManager(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)' }}><X size={18}/></button>
          </div>
          <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap', alignItems: 'center' }}>
            <select className="select" style={{ width: 120 }} value={newCat.type} onChange={e => setNewCat(c => ({ ...c, type: e.target.value }))}>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
            <input className="input" placeholder="Category name" style={{ flex: 1, minWidth: 120 }} value={newCat.name} onChange={e => setNewCat(c => ({ ...c, name: e.target.value }))}/>
            <div style={{ display: 'flex', gap: 4 }}>
              {COLOR_PALETTE.map(c => (
                <button key={c} onClick={() => setNewCat(nc => ({ ...nc, color: c }))}
                  style={{ width: 22, height: 22, borderRadius: '50%', background: c, border: `2px solid ${newCat.color === c ? 'var(--text)' : 'transparent'}`, cursor: 'pointer' }}/>
              ))}
            </div>
            <button className="btn btn-primary" onClick={addCustomCategory}><Plus size={14}/> Add</button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {['income','expense'].map(type =>
              (customCats[type] || []).map(cat => (
                <div key={cat.name} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 20,
                  background: cat.color + '22', border: `1.5px solid ${cat.color}`, fontSize: 13 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: cat.color }}/>
                  <span style={{ color: 'var(--text)' }}>{cat.name}</span>
                  <span style={{ fontSize: 10, color: 'var(--text2)' }}>({type})</span>
                  <button onClick={() => removeCustomCat(type, cat.name)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)', padding: 0, lineHeight: 1 }}>×</button>
                </div>
              ))
            )}
            {(!customCats.income?.length && !customCats.expense?.length) && (
              <div style={{ fontSize: 13, color: 'var(--text2)' }}>No custom categories yet. Add one above!</div>
            )}
          </div>
        </div>
      )}

      {showForm && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
            <h3 style={{ fontFamily: 'var(--font-head)', fontWeight: 700 }}>New Transaction</h3>
            <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)' }}><X size={18}/></button>
          </div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            {['expense','income'].map(t => (
              <button key={t} onClick={() => setForm(f => ({ ...f, type: t, category: t === 'income' ? 'Salary' : 'Food' }))}
                className="btn" style={{ background: form.type === t ? (t === 'income' ? 'var(--green)' : 'var(--accent)') : 'var(--bg2)',
                  color: form.type === t ? '#fff' : 'var(--text)', flex: 1 }}>
                {t === 'income' ? <TrendingUp size={14}/> : <TrendingDown size={14}/>}
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
          <div className="grid-2" style={{ marginBottom: 12 }}>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Amount (₹)</label>
              <input className="input" type="number" placeholder="0.00" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}/>
            </div>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Category</label>
              <select className="select" style={{ width: '100%' }} value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                {allCategories[form.type].map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="grid-2" style={{ marginBottom: 14 }}>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Description</label>
              <input className="input" placeholder="Note (optional)" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}/>
            </div>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 4 }}>Date</label>
              <input className="input" type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))}/>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-primary" onClick={addTx}>Add Transaction</button>
            <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="grid-2">
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 14 }}>Recent Transactions</div>
          <div style={{ maxHeight: 420, overflowY: 'auto' }}>
            {filtered.length === 0 ? (
              <div style={{ padding: 32, textAlign: 'center', color: 'var(--text2)', fontSize: 14 }}>No transactions this month 💸</div>
            ) : filtered.map(t => (
              <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: (catColors[t.category] || '#888') + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <span style={{ fontSize: 14, color: catColors[t.category] || '#888' }}>{t.type === 'income' ? '↑' : '↓'}</span>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.description || t.category}</div>
                  <div style={{ fontSize: 11, color: 'var(--text2)' }}>{t.category} · {t.date}</div>
                </div>
                <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 14, color: t.type === 'income' ? 'var(--green)' : 'var(--accent)', flexShrink: 0 }}>
                  {t.type === 'income' ? '+' : '-'}₹{t.amount.toLocaleString()}
                </div>
                <button onClick={() => setTransactions(ts => ts.filter(x => x.id !== t.id))}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text2)', padding: 2 }}>
                  <Trash2 size={13}/>
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 14, marginBottom: 16 }}>Spending by Category</div>
          {sortedCats.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text2)', fontSize: 14, padding: 20 }}>No expenses recorded</div>
          ) : sortedCats.map(([cat, amt]) => (
            <div key={cat} style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 13 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: catColors[cat] || '#888' }}/>
                  <span style={{ fontWeight: 500 }}>{cat}</span>
                </div>
                <span style={{ color: 'var(--text2)' }}>₹{amt.toLocaleString()} · {Math.round(amt / totalExpense * 100)}%</span>
              </div>
              <div style={{ height: 6, borderRadius: 3, background: 'var(--bg2)', overflow: 'hidden' }}>
                <div style={{ height: '100%', borderRadius: 3, background: catColors[cat] || '#888', width: `${amt / totalExpense * 100}%`, transition: 'width 0.5s' }}/>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
