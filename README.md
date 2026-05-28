# HabitFlow

A local-first personal productivity app. All your data lives as plain JSON files
inside `server/data/` — readable, editable, and easy to back up.

## Data files

```
server/data/
  habits.json           ← your habit definitions
  habitLogs.json        ← daily check-in log
  transactions.json     ← income & expenses
  tasks.json            ← calendar tasks by date
  workouts.json         ← workout sessions
  notes.json            ← rich-text notes
  settings.json         ← app preferences (dark mode, etc.)
  customCategories.json ← your custom finance categories
```

You can open any of these in a text editor and edit them directly.

## Quick start

```bash
# 1. Install root dependencies (React + concurrently)
npm install

# 2. Install server dependencies
cd server && npm install && cd ..

# 3. Run both together
npm start
```

This launches:
- **Express API** → http://localhost:3001  (reads/writes the JSON files)
- **React app**   → http://localhost:3000  (open this in your browser)

## Run separately (two terminals)

```bash
# Terminal 1
cd server && node index.js

# Terminal 2
npx react-scripts start
```

## API reference

| Method | URL           | What it does                         |
|--------|---------------|--------------------------------------|
| GET    | /api/:key     | Read one JSON file                   |
| PUT    | /api/:key     | Write one JSON file                  |
| GET    | /api          | List all files with sizes & modified |
| GET    | /api/export   | Download all data as a JSON bundle   |
| POST   | /api/import   | Restore from a JSON bundle           |
| GET    | /health       | Server health check                  |

## Backup

Copy the `server/data/` folder — that's your entire dataset.
