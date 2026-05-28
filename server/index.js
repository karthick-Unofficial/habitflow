const express = require('express');
const cors    = require('cors');
const fs      = require('fs');
const path    = require('path');

const app     = express();
const PORT    = 3001;
const DATA_DIR = path.join(__dirname, 'data');

// ── Ensure data directory exists ──────────────────────────────────────────────
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

// ── Default shapes written on first run ───────────────────────────────────────
const DEFAULTS = {
  habits:           [],
  habitLogs:        {},
  transactions:     [],
  tasks:            {},
  workouts:         [],
  notes:            [],
  settings:         { darkMode: false, name: 'User' },
  customCategories: { income: [], expense: [] },
};

// Seed any missing files with empty defaults
Object.entries(DEFAULTS).forEach(([key, defaultVal]) => {
  const file = path.join(DATA_DIR, `${key}.json`);
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, JSON.stringify(defaultVal, null, 2), 'utf8');
    console.log(`  created data/${key}.json`);
  }
});

// ── Helpers ────────────────────────────────────────────────────────────────────
function filePath(key) {
  return path.join(DATA_DIR, `${key}.json`);
}

function readFile(key) {
  try {
    const raw = fs.readFileSync(filePath(key), 'utf8');
    return JSON.parse(raw);
  } catch {
    return DEFAULTS[key] ?? null;
  }
}

function writeFile(key, data) {
  fs.writeFileSync(filePath(key), JSON.stringify(data, null, 2), 'utf8');
}

const VALID_KEYS = new Set(Object.keys(DEFAULTS));

function validateKey(req, res, next) {
  if (!VALID_KEYS.has(req.params.key)) {
    return res.status(400).json({ error: `Unknown key "${req.params.key}"` });
  }
  next();
}

// ── Middleware ─────────────────────────────────────────────────────────────────
app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json({ limit: '10mb' }));

// ── Routes ─────────────────────────────────────────────────────────────────────

// GET /api/:key  →  read one JSON file
app.get('/api/:key', validateKey, (req, res) => {
  const data = readFile(req.params.key);
  res.json({ ok: true, data });
});

// PUT /api/:key  →  write entire JSON file
app.put('/api/:key', validateKey, (req, res) => {
  try {
    writeFile(req.params.key, req.body.data);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api  →  list all files + their sizes
app.get('/api', (req, res) => {
  const files = [...VALID_KEYS].map(key => {
    const fp = filePath(key);
    const stat = fs.existsSync(fp) ? fs.statSync(fp) : null;
    return {
      key,
      file: `data/${key}.json`,
      size: stat ? stat.size : 0,
      modified: stat ? stat.mtime : null,
    };
  });
  res.json({ ok: true, files });
});

// POST /api/export  →  download all data as one JSON bundle
app.get('/api/export', (req, res) => {
  const bundle = {};
  VALID_KEYS.forEach(key => { bundle[key] = readFile(key); });
  res.setHeader('Content-Disposition', `attachment; filename="habitflow_${new Date().toISOString().split('T')[0]}.json"`);
  res.setHeader('Content-Type', 'application/json');
  res.send(JSON.stringify(bundle, null, 2));
});

// POST /api/import  →  restore all data from a bundle
app.post('/api/import', (req, res) => {
  try {
    const bundle = req.body;
    VALID_KEYS.forEach(key => {
      if (bundle[key] !== undefined) writeFile(key, bundle[key]);
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Health check
app.get('/health', (req, res) => res.json({ ok: true, dataDir: DATA_DIR }));

// ── Start ──────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n  HabitFlow API running at http://localhost:${PORT}`);
  console.log(`  Data files stored in: ${DATA_DIR}\n`);
  console.log('  Files:');
  VALID_KEYS.forEach(k => console.log(`    data/${k}.json`));
  console.log('');
});
