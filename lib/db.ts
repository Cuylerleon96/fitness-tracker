import Database from 'better-sqlite3';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import { fileURLToPath } from 'url';

// Simple database wrapper for SQLite
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database(path.join(process.cwd(), 'fitness.db'));

// Initialize tables
function initDB() {
  // Workouts table
  db.exec(`
    CREATE TABLE IF NOT EXISTS workouts (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      exercise TEXT NOT NULL,
      weight REAL,
      reps INTEGER,
      sets INTEGER,
      rpe INTEGER,
      notes TEXT,
      status TEXT DEFAULT 'completed',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Settings table for passcode
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    )
  `);

  // Insert default passcode if not exists
  const row = db.prepare('SELECT * FROM settings WHERE key = ?').get('passcode');
  if (!row) {
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run('passcode', '1234');
  }
}

initDB();

export type Workout = {
  id: string;
  date: string;
  exercise: string;
  weight: number | null;
  reps: number | null;
  sets: number | null;
  rpe: number | null;
  notes: string;
  status: 'completed' | 'skipped' | 'modified';
};

export type Settings = {
  passcode: string;
};

export function getWorkouts(): Workout[] {
  return db.prepare('SELECT * FROM workouts ORDER BY date DESC').all() as Workout[];
}

export function addWorkout(workout: Omit<Workout, 'id' | 'created_at'>): Workout {
  const id = uuidv4();
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO workouts (id, date, exercise, weight, reps, sets, rpe, notes, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, workout.date, workout.exercise, workout.weight, workout.reps, workout.sets, workout.rpe, workout.notes, workout.status, now);
  
  return { id, ...workout, created_at: now } as Workout;
}

export function updateWorkout(id: string, updates: Partial<Omit<Workout, 'id' | 'created_at'>>): void {
  const fields = Object.keys(updates).map(key => `${key} = ?`).join(', ');
  const values = Object.values(updates);
  db.prepare(`UPDATE workouts SET ${fields} WHERE id = ?`).run(...values, id);
}

export function deleteWorkout(id: string): void {
  db.prepare('DELETE FROM workouts WHERE id = ?').run(id);
}

export function getSettings(): Settings {
  const row = db.prepare('SELECT * FROM settings WHERE key = ?').get('passcode');
  return { passcode: row ? row.value : '1234' };
}

export function updatePasscode(newPasscode: string): void {
  db.prepare('UPDATE settings SET value = ? WHERE key = ?').run(newPasscode, 'passcode');
}