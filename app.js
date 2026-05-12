const timeEl = document.getElementById('current-time');
const dateEl = document.getElementById('current-date');
const alarmList = document.getElementById('alarm-list');
const emptyMsg = document.getElementById('empty-msg');
const addBtn = document.getElementById('add-btn');
const timeInput = document.getElementById('alarm-time-input');
const labelInput = document.getElementById('alarm-label-input');
const ringOverlay = document.getElementById('ring-overlay');
const ringTimeEl = document.getElementById('ring-time');
const ringLabelEl = document.getElementById('ring-label');
const stopBtn = document.getElementById('stop-btn');

const DAYS = ['日', '月', '火', '水', '木', '金', '土'];

let alarms = JSON.parse(localStorage.getItem('alarms') || '[]');
let audioCtx = null;
let ringingNode = null;

function pad(n) {
  return String(n).padStart(2, '0');
}

function tick() {
  const now = new Date();
  const h = pad(now.getHours());
  const m = pad(now.getMinutes());
  const s = pad(now.getSeconds());
  timeEl.textContent = `${h}:${m}:${s}`;

  const y = now.getFullYear();
  const mo = pad(now.getMonth() + 1);
  const d = pad(now.getDate());
  const day = DAYS[now.getDay()];
  dateEl.textContent = `${y} / ${mo} / ${d} (${day})`;

  const currentHHMM = `${h}:${m}`;
  if (s === '00') {
    alarms.forEach(alarm => {
      if (alarm.enabled && alarm.time === currentHHMM) {
        triggerAlarm(alarm);
      }
    });
  }
}

function saveAlarms() {
  localStorage.setItem('alarms', JSON.stringify(alarms));
}

function renderAlarms() {
  const items = alarmList.querySelectorAll('.alarm-item');
  items.forEach(el => el.remove());

  emptyMsg.style.display = alarms.length === 0 ? 'block' : 'none';

  alarms.forEach((alarm, i) => {
    const item = document.createElement('div');
    item.className = 'alarm-item' + (alarm.enabled ? '' : ' off');

    const left = document.createElement('div');
    left.className = 'alarm-item-left';

    const timeDiv = document.createElement('div');
    timeDiv.className = 'alarm-item-time';
    timeDiv.textContent = alarm.time;

    const labelDiv = document.createElement('div');
    labelDiv.className = 'alarm-item-label';
    labelDiv.textContent = alarm.label || ' ';

    left.appendChild(timeDiv);
    left.appendChild(labelDiv);

    const toggle = document.createElement('button');
    toggle.className = 'toggle' + (alarm.enabled ? ' on' : '');
    toggle.setAttribute('aria-label', 'アラームのON/OFF');
    toggle.addEventListener('click', () => {
      alarms[i].enabled = !alarms[i].enabled;
      saveAlarms();
      renderAlarms();
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = '×';
    deleteBtn.setAttribute('aria-label', 'アラームを削除');
    deleteBtn.addEventListener('click', () => {
      alarms.splice(i, 1);
      saveAlarms();
      renderAlarms();
    });

    item.appendChild(left);
    item.appendChild(toggle);
    item.appendChild(deleteBtn);
    alarmList.appendChild(item);
  });
}

function startBeep() {
  if (!audioCtx) audioCtx = new AudioContext();

  const ctx = audioCtx;
  const master = ctx.createGain();
  master.gain.value = 0.4;
  master.connect(ctx.destination);

  let t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.connect(master);

  const beepPattern = [880, 0, 880, 0, 660];
  const interval = 0.18;

  beepPattern.forEach((freq, i) => {
    if (freq === 0) return;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t + i * interval);
    g.gain.linearRampToValueAtTime(0.6, t + i * interval + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + i * interval + interval * 0.9);
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq;
    o.connect(g);
    g.connect(master);
    o.start(t + i * interval);
    o.stop(t + i * interval + interval);
  });

  const totalDuration = beepPattern.length * interval + 0.3;
  ringingNode = setTimeout(() => startBeep(), totalDuration * 1000);
}

function stopBeep() {
  clearTimeout(ringingNode);
  ringingNode = null;
}

function triggerAlarm(alarm) {
  ringTimeEl.textContent = alarm.time;
  ringLabelEl.textContent = alarm.label || '';
  ringOverlay.classList.remove('hidden');
  startBeep();
}

stopBtn.addEventListener('click', () => {
  stopBeep();
  ringOverlay.classList.add('hidden');
});

addBtn.addEventListener('click', () => {
  const time = timeInput.value;
  if (!time) return;
  const label = labelInput.value.trim();
  alarms.push({ time, label, enabled: true });
  alarms.sort((a, b) => a.time.localeCompare(b.time));
  saveAlarms();
  renderAlarms();
  labelInput.value = '';
  timeInput.value = '';
});

timeInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') addBtn.click();
});

labelInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') addBtn.click();
});

renderAlarms();
tick();
setInterval(tick, 1000);
