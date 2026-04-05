const GIST_ID_KEY = 'fitness_gist_id';
const GH_TOKEN_KEY = 'fitness_gh_token';

// Simple Fitness Tracker - Single User, LocalStorage + GitHub Sync

const PLAN = {
  exercises: [
    { name: "Pull-ups", weight: true, bodyweight: true, progression: true },
    { name: "Dips", weight: true, bodyweight: true, progression: true },
    { name: "Rows", weight: true, bodyweight: false, progression: false },
    { name: "Lunges", weight: true, bodyweight: true, progression: true },
    { name: "Push-ups", weight: false, bodyweight: true, progression: true },
    { name: "Hinge", weight: true, bodyweight: false, progression: false },
    { name: "Squats", weight: true, bodyweight: true, progression: true },
    { name: "Core", weight: false, bodyweight: true, progression: false },
  ],
  schedule: {
    "Monday": ["Pull-ups", "Rows", "Core"],
    "Tuesday": ["Squats", "Lunges", "Hinge"],
    "Wednesday": ["Dips", "Push-ups", "Core"],
    "Thursday": ["Rest"],
    "Friday": ["Pull-ups", "Dips", "Rows"],
    "Saturday": ["Squats", "Lunges", "Core"],
    "Sunday": ["Rest"]
  }
};

// Initialize localStorage keys
const LOGS_KEY = 'fitness_logs';
const NOTES_KEY = 'coach_notes';

function getTodayName() {
  return new Date().toLocaleDateString('en-US', { weekday: 'long' });
}

function getTodayExercises() {
  const day = getTodayName();
  return PLAN.schedule[day] || [];
}

function loadLogs() {
  const data = localStorage.getItem(LOGS_KEY);
  return data ? JSON.parse(data) : [];
}

function saveLogs(logs) {
  localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
}

function getExerciseSelectOptions() {
  return PLAN.exercises.map(ex => `<option value="${ex.name}">${ex.name}</option>`).join('');
}

function renderTodayWorkout() {
  const container = document.getElementById('today-workout');
  const exercises = getTodayExercises();
  if (exercises.length === 0) {
    container.innerHTML = '<p class="text-gray-400">Rest day or no scheduled exercises.</p>';
    return;
  }
  container.innerHTML = exercises.map(ex => `
    <div class="exercise-row bg-gray-800 p-3 rounded">
      <div class="flex justify-between items-center">
        <span class="font-semibold text-emerald-300">${ex}</span>
        <button onclick="markDone('${ex}')" class="btn text-sm">Log Set</button>
      </div>
    </div>
  `).join('');
}

function markDone(exercise) {
  // Pre-fill the form
  const select = document.getElementById('exercise-select');
  select.value = exercise;
  document.getElementById('sets').value = 3;
  document.getElementById('reps').value = '';
  document.getElementById('weight').value = '';
  document.getElementById('notes').value = '';
  document.getElementById('rpe').value = 7;
  document.getElementById('rpe-val').textContent = '7';
  document.getElementById('log-form').scrollIntoView({ behavior: 'smooth' });
  document.getElementById('reps').focus();
}

function addLogEntry(e) {
  e.preventDefault();
  const exercise = document.getElementById('exercise-select').value;
  if (!exercise) return alert('Select an exercise');

  const log = {
    date: new Date().toISOString(),
    exercise,
    weight: document.getElementById('weight').value ? parseFloat(document.getElementById('weight').value) : null,
    reps: parseInt(document.getElementById('reps').value),
    sets: parseInt(document.getElementById('sets').value),
    rest: document.getElementById('rest').value ? parseInt(document.getElementById('rest').value) : null,
    rpe: parseInt(document.getElementById('rpe').value),
    notes: document.getElementById('notes').value.trim()
  };

  const logs = loadLogs();
  logs.unshift(log); // add to top
  saveLogs(logs);

  document.getElementById('log-form').reset();
  document.getElementById('rpe-val').textContent = '7';
  renderRecentLogs();
  updateStats();
  renderProgressChart();
}

function renderRecentLogs() {
  const container = document.getElementById('recent-logs');
  const logs = loadLogs().slice(0, 10);
  if (logs.length === 0) {
    container.innerHTML = '<p class="text-gray-500">No logs yet.</p>';
    return;
  }
  container.innerHTML = logs.map(log => `
    <div class="exercise-row text-sm">
      <div class="flex justify-between">
        <strong>${log.exercise}</strong>
        <span class="text-gray-400">${new Date(log.date).toLocaleDateString()}</span>
      </div>
      <div class="text-gray-300">
        ${log.sets}×${log.reps}${log.weight ? ` @ ${log.weight}kg` : ' (BW)'}
        ${log.rpe ? ` • RPE ${log.rpe}` : ''}
      </div>
      ${log.notes ? `<div class="text-gray-500 italic mt-1">${log.notes}</div>` : ''}
    </div>
  `).join('');
}

function updateStats() {
  const logs = loadLogs();
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  const weekLogs = logs.filter(l => new Date(l.date) >= oneWeekAgo);

  // Total volume = sum(weight * reps * sets)
  const volume = weekLogs.reduce((sum, l) => sum + (l.weight || 0) * l.reps * l.sets, 0);

  // Sessions = unique days
  const sessions = new Set(weekLogs.map(l => l.date.split('T')[0])).size;

  document.getElementById('total-volume').textContent = volume.toLocaleString() + ' kg';
  document.getElementById('sessions-count').textContent = sessions;
}

function renderProgressChart() {
  const canvas = document.getElementById('progress-chart');
  const ctx = canvas.getContext('2d');
  const exSelect = document.getElementById('progress-exercise');
  exSelect.innerHTML = '<option value="">Choose...</option>' + PLAN.exercises.map(ex => `<option value="${ex.name}">${ex.name}</option>`).join('');

  exSelect.onchange = function() {
    const exercise = this.value;
    if (!exercise) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    const logs = loadLogs().filter(l => l.exercise === exercise && l.weight);
    if (logs.length === 0) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#9ca3af';
      ctx.fillText('No weight data for this exercise', 10, 80);
      return;
    }

    // Simple line chart
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const padding = 30;
    const w = canvas.width - padding * 2;
    const h = canvas.height - padding * 2;
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;

    const weights = logs.map(l => l.weight).reverse();
    const maxWeight = Math.max(...weights);
    const minWeight = Math.min(...weights);
    const range = maxWeight - minWeight || 1;

    ctx.beginPath();
    weights.forEach((weight, i) => {
      const x = padding + (i / (weights.length - 1 || 1)) * w;
      const y = padding + h - ((weight - minWeight) / range) * h;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Draw labels
    ctx.fillStyle = '#e5e7eb';
    ctx.font = '10px sans-serif';
    ctx.fillText(`${maxWeight}kg`, padding - 20, padding);
    ctx.fillText(`${minWeight}kg`, padding - 20, canvas.height - padding);
  };
}

// Init
document.getElementById('exercise-select').innerHTML = getExerciseSelectOptions();
document.getElementById('log-form').onsubmit = addLogEntry;
document.getElementById('rpe').oninput = e => document.getElementById('rpe-val').textContent = e.target.value;

// Load saved GitHub token
const savedToken = localStorage.getItem(GH_TOKEN_KEY);
if (savedToken) document.getElementById('gh-token').value = savedToken;

// Auto-sync after adding log
const originalAddLog = addLogEntry;
addLogEntry = function(e) {
  originalAddLog(e);
  setTimeout(syncToGitHub, 1000); // debounced sync
};

renderTodayWorkout();
renderRecentLogs();
updateStats();
renderProgressChart();

async function syncToGitHub() {
  const token = document.getElementById('gh-token').value.trim();
  if (!token) return;
  const status = document.getElementById('sync-status');
  status.textContent = 'Syncing...';
  const logs = loadLogs();
  const gistId = localStorage.getItem(GIST_ID_KEY);
  const url = gistId ? `https://api.github.com/gists/${gistId}` : 'https://api.github.com/gists';
  const method = gistId ? 'PATCH' : 'POST';
  const files = {
    'fitness_logs.json': { content: JSON.stringify(logs, null, 2) }
  };
  try {
    const res = await fetch(url, {
      method,
      headers: {
        'Authorization': `token ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ description: 'Fitness tracker logs', files })
    });
    const data = await res.json();
    if (res.ok) {
      if (!gistId) localStorage.setItem(GIST_ID_KEY, data.id);
      localStorage.setItem(GH_TOKEN_KEY, token);
      status.textContent = `✓ Synced (${new Date().toLocaleTimeString()})`;
    } else {
      status.textContent = 'Sync failed: ' + (data.message || 'unknown');
    }
  } catch (err) {
    status.textContent = 'Sync error: ' + err.message;
  }
}

// Load from GitHub on startup if token exists
function loadFromGitHub() {
  const token = localStorage.getItem(GH_TOKEN_KEY);
  const gistId = localStorage.getItem(GIST_ID_KEY);
  if (!token || !gistId) return;
  fetch(`https://api.github.com/gists/${gistId}`, {
    headers: { 'Authorization': `token ${token}` }
  })
    .then(r => r.json())
    .then(data => {
      if (data.files && data.files['fitness_logs.json']) {
        const content = JSON.parse(data.files['fitness_logs.json'].content);
        saveLogs(content);
        renderRecentLogs();
        updateStats();
        renderProgressChart();
        console.log('Loaded logs from GitHub');
      }
    })
    .catch(err => console.error('GitHub load failed:', err));
}

// Load remote logs on startup
loadFromGitHub();