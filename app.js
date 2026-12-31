'use strict';

(() => {
  const SCHEMA_VERSION = 1;
  const STORAGE_KEY = 'graph-calc.state.v1';
  const LANG_KEY = 'graph-calc.language';
  const THEME_KEY = 'graph-calc.theme';
  const CURVE_COLORS = ['#2c5446', '#b55239', '#2d5e8c', '#9a6b1f', '#6d4575', '#2b7373'];
  const DARK_COLORS = ['#6fc0a0', '#e88b70', '#70a9e0', '#e0b35c', '#c395cc', '#6bc6c6'];

  const el = id => document.getElementById(id);

  // DOM References
  const canvas = el('graphCanvas');
  const ctx = canvas.getContext('2d');
  const workspace = el('workspace');
  const helpDialog = el('helpDialog');
  const langSelect = el('language');
  const themeSelect = el('themeSelect');
  const exprListEl = el('exprList');
  const presetListEl = el('presetList');
  const mathKeypadEl = el('mathKeypad');
  const pointReadout = el('pointReadout');
  const toastEl = el('toast');
  const toastMsgEl = el('toastMsg');
  const toastUndoBtn = el('toastUndo');

  const calcEnabledEl = el('calcEnabled');
  const calcFunc1El = el('calcFunc1');
  const calcFunc2El = el('calcFunc2');
  const calcAEl = el('calcA');
  const calcBEl = el('calcB');
  const calcEmptyMsg = el('calcEmptyMsg');
  const calcResultsEl = el('calcResults');
  const calcSignedVal = el('calcSignedVal');
  const calcAbsVal = el('calcAbsVal');
  const calcArcVal = el('calcArcVal');
  const calcArcRow = el('calcArcRow');

  // Safe browser storage wrappers
  function safeGet(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function safeSet(key, val) {
    try { localStorage.setItem(key, val); return true; } catch { return false; }
  }
  function safeRemove(key) {
    try { localStorage.removeItem(key); } catch {}
  }

  // Presets definition
  const PRESETS = [
    {
      id: 'wave',
      titleKey: 'presetWave',
      descKey: 'presetWaveDesc',
      formula: 'y = a·sin(b·x), y = 0.25x² − 1.5',
      view: { cx: 0, cy: 0, scale: 52 },
      angleUnit: 'rad',
      calc: { enabled: false, f1: 'e1', f2: '', a: 0, b: 2.5 },
      entries: [
        { id: 'e1', text: 'y = a*sin(b*x)', visible: true, colorIdx: 0 },
        { id: 'e2', text: 'y = 0.25*x^2 - 1.5', visible: true, colorIdx: 1 },
        { id: 'e3', text: 'a = 1.8', visible: true, colorIdx: 2, min: -4, max: 4, step: 0.05 },
        { id: 'e4', text: 'b = 1.2', visible: true, colorIdx: 3, min: 0.2, max: 4, step: 0.05 }
      ]
    },
    {
      id: 'lissajous',
      titleKey: 'presetLissajous',
      descKey: 'presetLissajousDesc',
      formula: '(a·sin(3t + c), 2·sin(2t))',
      view: { cx: 0, cy: 0, scale: 72 },
      angleUnit: 'rad',
      calc: { enabled: false, f1: '', f2: '', a: 0, b: 2 },
      entries: [
        { id: 'e1', text: '(a*sin(3*t + c), 2*sin(2*t))', visible: true, colorIdx: 0, tMin: 0, tMax: 6.2832 },
        { id: 'e2', text: 'a = 2.4', visible: true, colorIdx: 1, min: 0.5, max: 3.5, step: 0.05 },
        { id: 'e3', text: 'c = 0.8', visible: true, colorIdx: 2, min: 0, max: 6.28, step: 0.02 }
      ]
    },
    {
      id: 'rose',
      titleKey: 'presetRose',
      descKey: 'presetRoseDesc',
      formula: 'r = a·cos(k·θ)',
      view: { cx: 0, cy: 0, scale: 68 },
      angleUnit: 'rad',
      calc: { enabled: false, f1: '', f2: '', a: 0, b: 2 },
      entries: [
        { id: 'e1', text: 'r = a*cos(k*θ)', visible: true, colorIdx: 1, tMin: 0, tMax: 6.2832 },
        { id: 'e2', text: 'a = 2.6', visible: true, colorIdx: 0, min: 0.5, max: 4, step: 0.1 },
        { id: 'e3', text: 'k = 3', visible: true, colorIdx: 4, min: 1, max: 8, step: 1 }
      ]
    },
    {
      id: 'area',
      titleKey: 'presetArea',
      descKey: 'presetAreaDesc',
      formula: '∫₀^3.5 (sin(x)+1.2 − (0.15x²+0.3)) dx',
      view: { cx: 1.5, cy: 1.0, scale: 72 },
      angleUnit: 'rad',
      calc: { enabled: true, f1: 'e1', f2: 'e2', a: 0, b: 3.2 },
      entries: [
        { id: 'e1', text: 'y = sin(x) + 1.2', visible: true, colorIdx: 0 },
        { id: 'e2', text: 'y = 0.15*x^2 + 0.3', visible: true, colorIdx: 1 }
      ]
    },
    {
      id: 'asymptote',
      titleKey: 'presetAsymptote',
      descKey: 'presetAsymptoteDesc',
      formula: 'y = tan(x), y = 2/x',
      view: { cx: 0, cy: 0, scale: 48 },
      angleUnit: 'rad',
      calc: { enabled: false, f1: 'e1', f2: 'e2', a: 0.5, b: 2 },
      entries: [
        { id: 'e1', text: 'y = tan(x)', visible: true, colorIdx: 2 },
        { id: 'e2', text: 'y = 2/x', visible: true, colorIdx: 1 }
      ]
    }
  ];

  // App State
  let langChoice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  if (!langChoice) langChoice = matchLanguage(safeGet(LANG_KEY));
  let themeMode = safeGet(THEME_KEY) || 'auto';
  if (!['auto', 'light', 'dark'].includes(themeMode)) themeMode = 'auto';

  let state = createDefaultState();
  let writeGraph;
  let sharedGraph = false;
  function newEntryId() {
    return 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2,9);
  }
  let compiled = []; // parallel compiled info per entry
  let scope = {};    // live numeric parameter scope
  let keyPoints = []; // roots, extrema, intersections in view
  let selectedPoint = null;
  let hoverPoint = null;
  let playingIds = new Set();
  let playDirs = new Map();
  let animRaf = 0;
  let lastAnimTs = 0;
  let undoSnapshot = null;
  let dirtyFlag = false;
  let activeInputEl = null;
  let toastTimer = 0;
  let currentCalcValues = { signed: NaN, abs: NaN, arc: NaN };

  function currentLang() {
    return langChoice || detectLanguage(navigator.languages, navigator.language);
  }
  function tr(key) {
    const t = messages[currentLang()] || messages.en;
    return t[key] ?? messages.en[key] ?? key;
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function createDefaultState() {
    const p = PRESETS[0];
    return {
      schemaVersion: SCHEMA_VERSION,
      entries: clone(p.entries),
      view: clone(p.view),
      angleUnit: p.angleUnit,
      showGrid: true,
      showSnap: true,
      calc: clone(p.calc)
    };
  }

  function readBound(value) {
    if (value == null || String(value).trim() === '') return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  function sanitizeState(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const entriesRaw = Array.isArray(raw.entries) ? raw.entries : (Array.isArray(raw.e) ? raw.e : null);
    if (!entriesRaw) return null;
    const entries = [];
    for (let i = 0; i < Math.min(entriesRaw.length, 30); i++) {
      const it = entriesRaw[i];
      if (!it || typeof it !== 'object') continue;
      const text = typeof it.text === 'string' ? it.text : (typeof it.t === 'string' ? it.t : '');
      let id = (typeof it.id === 'string' && /^[A-Za-z0-9_-]{1,20}$/.test(it.id)) ? it.id : ('e' + (i + 1));
      if (entries.some(item => item.id === id)) id = newEntryId();
      const colorIdx = Number.isInteger(it.colorIdx) ? Math.abs(it.colorIdx) % CURVE_COLORS.length
        : (Number.isInteger(it.c) ? Math.abs(it.c) % CURVE_COLORS.length : i % CURVE_COLORS.length);
      const entry = {
        id,
        text: text.slice(0, 240),
        visible: it.visible !== false && it.v !== 0,
        colorIdx
      };
      if (Number.isFinite(Number(it.min))) entry.min = Number(it.min);
      if (Number.isFinite(Number(it.max))) entry.max = Number(it.max);
      if (Number.isFinite(Number(it.step)) && Number(it.step) > 0) entry.step = Number(it.step);
      if (Number.isFinite(Number(it.tMin))) entry.tMin = Number(it.tMin);
      if (Number.isFinite(Number(it.tMax))) entry.tMax = Number(it.tMax);
      entries.push(entry);
    }
    const v = raw.view || raw.v || {};
    const cx = Number.isFinite(Number(v.cx)) ? Number(v.cx) : 0;
    const cy = Number.isFinite(Number(v.cy)) ? Number(v.cy) : 0;
    const scale = Number.isFinite(Number(v.scale)) ? Math.max(4, Math.min(2000, Number(v.scale))) : 52;
    const c = raw.calc || raw.k || {};
    return {
      schemaVersion: SCHEMA_VERSION,
      entries: entries.length ? entries : [{ id: 'e1', text: '', visible: true, colorIdx: 0 }],
      view: { cx, cy, scale },
      angleUnit: (raw.angleUnit === 'deg' || raw.a === 'd') ? 'deg' : 'rad',
      showGrid: raw.showGrid !== false,
      showSnap: raw.showSnap !== false,
      calc: {
        enabled: Boolean(c.enabled || c.on),
        f1: typeof c.f1 === 'string' ? c.f1 : '',
        f2: typeof c.f2 === 'string' ? c.f2 : '',
        a: c.a === undefined ? 0 : readBound(c.a),
        b: c.b === undefined ? 2 : readBound(c.b)
      }
    };
  }

  function loadInitialState() {
    // 1. Check URL hash share payload first (highest priority, never overwrites saved prefs silently unless user edits)
    const fromHash = GraphMath.decodeStateHash(location.hash);
    if (fromHash) {
      const parsed = sanitizeState(fromHash);
      if (parsed) {
        // A shared graph has its own session history entry. Never overwrite the personal draft.
        sharedGraph = true;
        const clean = new URL(location.href);
        clean.hash = '';
        try { history.replaceState({ sharedGraph: parsed }, '', clean.href); } catch {}
        return parsed;
      }
    }
    const shared = sanitizeState(history.state?.sharedGraph);
    if (shared) {
      sharedGraph = true;
      return shared;
    }
    // 2. Check browser storage
    const raw = safeGet(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = sanitizeState(JSON.parse(raw));
        if (parsed) return parsed;
      } catch {
        safeRemove(STORAGE_KEY);
      }
    }
    // 3. Default interactive demo
    return createDefaultState();
  }

  function mergeChanges(base, edited, latest, decide) {
    const equal = (a,b) => JSON.stringify(a) === JSON.stringify(b);
    function merge(a, b, c, path) {
      if (equal(a,b) || equal(b,c)) return c;
      if (equal(a,c)) return b;
      if ([a,b,c].every(v => v && typeof v === 'object' && !Array.isArray(v))) {
        const output = { ...c };
        for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
          if (k === '__proto__') continue;
          const value = merge(a[k], b[k], c[k], path + '.' + k);
          if (value === undefined) delete output[k];
          else output[k] = value;
        }
        return output;
      }
      if ([a,b,c].every(v => Array.isArray(v) && v.every(r => r && r.id))) {
        const index = rows => new Map(rows.map(r => [r.id, r]));
        const old = index(a), local = index(b), result = index(c);
        for (const id of new Set([...old.keys(), ...local.keys()])) {
          const row = merge(old.get(id), local.get(id), result.get(id), path + '/' + id);
          if (row === undefined) result.delete(id);
          else result.set(id, row);
        }
        return [...result.values()];
      }
      return decide(path, c, b) ? b : c;
    }
    return merge(base, edited, latest, '');
  }

  function chooseChange(field, other, mine) {
    const modal = el('storageConflict');
    el('changeQuestion').textContent = tr('otherTab');
    const describe = value => {
      if (value === undefined) return tr('removeExpr');
      if (value === null || value === '') return '—';
      if (typeof value === 'object') return value.text || '—';
      return String(value);
    };
    el('keepStored').textContent = '↗  ' + describe(other);
    el('keepMine').textContent = '✎  ' + describe(mine);
    modal.returnValue = '';
    return new Promise(resolve => {
      modal.addEventListener('close', () => resolve(modal.returnValue === 'mine'), { once: true });
      modal.showModal();
    });
  }

  function makeWriter(key, initial, decode, apply, empty, fits) {
    let cursor = clone(initial);
    let pending = 0;
    let queue = Promise.resolve();
    let saved = false;
    try { saved = localStorage.getItem(key) !== null; } catch {}
    // Different renderer processes can see cached storage even when the
    // writer lock has changed hands. Detect sibling commits by revision.
    let last = null;
    window.addEventListener('storage', reconcile);
    function reconcile(event) {
      if (event.key !== key && event.key !== null) return;
      if (!event.newValue) { last = null; return; }
      if (!last || event.newValue !== localStorage.getItem(key)) return;
      if (pending) {
        setTimeout(() => reconcile(event), 35);
        return;
      }
      try {
        const incoming = JSON.parse(event.newValue);
        const own = last;
        last = null;
        if (incoming.revision && incoming.revision !== own.id && incoming.parent === own.parent) {
          writeChange(own.next, own.base);
        }
      } catch { /* Ignore malformed records from earlier versions. */ }
    }
    function writeChange(value, undoFrom) {
      const base = undoFrom || cursor;
      const next = clone(value);
      cursor = next;
      pending++;
      async function commitChange() {
        let accepted = next;
        try {
          // Yield to pending storage notifications before reading the shared record.
          await new Promise(resolve => setTimeout(resolve, 12));
          const raw = localStorage.getItem(key);
          const current = raw ? decode(JSON.parse(raw)) : (saved ? empty() : base);
          const choices = new Map();
          for (;;) {
            let question;
            accepted = mergeChanges(base, next, current || base, (field, other, mine) => {
              if (!choices.has(field)) question ??= [field, other, mine];
              return choices.get(field);
            });
            if (!question) break;
            choices.set(question[0], await chooseChange(...question));
          }
          if (!fits(accepted)) {
            accepted = current || base;
            showToast(tr('addExpr') + ' ≤ 30');
          } else {
            let stored = accepted;
            if (!Array.isArray(accepted)) {
              const parent = raw && JSON.parse(raw)?.revision || '';
              const id = Date.now().toString(36) + Math.random().toString(36).slice(2);
              last = { parent, id, base, next };
              stored = { ...accepted, parent, revision: id };
            }
            localStorage.setItem(key, JSON.stringify(stored));
            await new Promise(resolve => setTimeout(resolve, 12));
            saved = true;
          }
        } catch { /* A restricted browser still supports in-memory edits. */ }
        if (--pending === 0 && JSON.stringify(next) !== JSON.stringify(accepted)) {
          cursor = clone(accepted);
          apply(accepted);
        }
      }
      // Serialize edits in one page too, including environments without Web Locks.
      queue = queue.then(() => navigator.locks?.request
        ? navigator.locks.request(key, commitChange).catch(() => commitChange())
        : commitChange());
    }
    return writeChange;
  }

  function persistState() {
    if (sharedGraph) {
      try { history.replaceState({ sharedGraph: state }, ''); } catch {}
    } else writeGraph(state);
  }

  function applySavedGraph(incoming) {
    state = incoming;
    compileAll();
    renderExpressions();
    refreshIntegralSelectors();
    syncCanvasToggles();
    scheduleRender();
  }

  // Expose guards for site.js manual update check
  window.isAnySliderPlaying = () => playingIds.size > 0;
  window.hasUnsavedChanges = () => dirtyFlag;

  // Theme
  function effectiveDark() {
    if (themeMode === 'dark') return true;
    if (themeMode === 'light') return false;
    return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function applyTheme() {
    const dark = effectiveDark();
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#171c19' : '#2c5446');
    themeSelect.value = themeMode;
    scheduleRender();
  }

  function curveColor(idx) {
    const palette = effectiveDark() ? DARK_COLORS : CURVE_COLORS;
    return palette[Math.abs(idx) % palette.length];
  }

  // Toast (Top Layer popover="manual" per R098 + Undo per R099)
  function showToast(msg, options = {}) {
    const { duration = 2000, undoLabel = '', onUndo = null } = options;
    clearTimeout(toastTimer);
    toastMsgEl.textContent = String(msg ?? '');
    if (undoLabel && typeof onUndo === 'function') {
      toastUndoBtn.textContent = undoLabel;
      toastUndoBtn.hidden = false;
      toastUndoBtn.onclick = () => {
        hideToast();
        onUndo();
      };
    } else {
      toastUndoBtn.hidden = true;
      toastUndoBtn.onclick = null;
    }
    if (typeof toastEl.showPopover === 'function') {
      try { if (toastEl.matches(':popover-open')) toastEl.hidePopover(); } catch {}
      try { toastEl.showPopover(); } catch {}
    }
    toastEl.classList.add('show');
    toastTimer = setTimeout(hideToast, duration);
  }

  function hideToast() {
    clearTimeout(toastTimer);
    toastEl.classList.remove('show');
    if (typeof toastEl.hidePopover === 'function') {
      try { if (toastEl.matches(':popover-open')) toastEl.hidePopover(); } catch {}
    }
  }

  // Compile all expressions and resolve numeric parameter scope
  function compileAll() {
    scope = {};
    compiled = state.entries.map(entry => GraphMath.compileEntry(entry.text));

    // Resolve sliders in up to 4 passes for dependent sliders like b = 2*a
    const isDeg = state.angleUnit === 'deg';
    for (let pass = 0; pass < 4; pass++) {
      let changed = false;
      for (let i = 0; i < state.entries.length; i++) {
        const c = compiled[i];
        if (c.kind === 'slider' && !c.error) {
          const val = c.evalValue(scope, isDeg);
          if (Number.isFinite(val) && scope[c.name] !== val) {
            scope[c.name] = val;
            changed = true;
          }
        }
      }
      if (!changed) break;
    }
  }

  // Coordinate conversions
  let viewW = 600;
  let viewH = 400;
  let dpr = 1;

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    viewW = Math.max(100, Math.round(rect.width));
    viewH = Math.max(100, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const targetW = Math.round(viewW * dpr);
    const targetH = Math.round(viewH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    scheduleRender();
  }

  const worldToScreenX = x => viewW * 0.5 + (x - state.view.cx) * state.view.scale;
  const worldToScreenY = y => viewH * 0.5 - (y - state.view.cy) * state.view.scale;
  const screenToWorldX = px => state.view.cx + (px - viewW * 0.5) / state.view.scale;
  const screenToWorldY = py => state.view.cy - (py - viewH * 0.5) / state.view.scale;

  function niceStep(rawStep) {
    const exp = Math.floor(Math.log10(rawStep));
    const base = Math.pow(10, exp);
    const frac = rawStep / base;
    if (frac < 1.5) return base;
    if (frac < 3.5) return 2 * base;
    if (frac < 7.5) return 5 * base;
    return 10 * base;
  }

  function formatTick(val, step) {
    if (Math.abs(val) < step * 1e-6) return '0';
    const decimals = Math.max(0, Math.min(6, -Math.floor(Math.log10(step)) + 1));
    return Number(val.toFixed(decimals)).toString();
  }

  function getIntegralFuncs() {
    const f1Idx = state.entries.findIndex(e => e.id === state.calc.f1);
    const f2Idx = state.entries.findIndex(e => e.id === state.calc.f2);
    const c1 = f1Idx >= 0 ? compiled[f1Idx] : null;
    const c2 = f2Idx >= 0 ? compiled[f2Idx] : null;
    const f1 = c1 && c1.kind === 'explicit' && !c1.error ? c1 : null;
    const f2 = c2 && c2.kind === 'explicit' && !c2.error && f2Idx !== f1Idx ? c2 : null;
    return { f1, f2, f1Entry: f1 ? state.entries[f1Idx] : null };
  }

  let renderPending = false;
  function scheduleRender() {
    if (renderPending) return;
    renderPending = true;
    requestAnimationFrame(() => {
      renderPending = false;
      renderGraph();
    });
  }

  function renderGraph() {
    const dark = effectiveDark();
    const bgCol = dark ? '#1d2420' : '#fffefb';
    const minorGrid = dark ? 'rgba(255,255,255,0.045)' : 'rgba(36,47,40,0.06)';
    const majorGrid = dark ? 'rgba(255,255,255,0.11)' : 'rgba(36,47,40,0.13)';
    const axisCol = dark ? '#c2cbc4' : '#3a463d';
    const labelCol = dark ? '#9fa8a0' : '#657168';
    const isDeg = state.angleUnit === 'deg';

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = bgCol;
    ctx.fillRect(0, 0, viewW, viewH);

    const xMin = screenToWorldX(0);
    const xMax = screenToWorldX(viewW);
    const yMin = screenToWorldY(viewH);
    const yMax = screenToWorldY(0);
    const ySpan = yMax - yMin;

    // Grid & axes
    const major = niceStep(78 / state.view.scale);
    const minor = major / 4;
    if (state.showGrid) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = minorGrid;
      ctx.beginPath();
      for (let x = Math.floor(xMin / minor) * minor; x <= xMax; x += minor) {
        const sx = Math.round(worldToScreenX(x)) + 0.5;
        ctx.moveTo(sx, 0); ctx.lineTo(sx, viewH);
      }
      for (let y = Math.floor(yMin / minor) * minor; y <= yMax; y += minor) {
        const sy = Math.round(worldToScreenY(y)) + 0.5;
        ctx.moveTo(0, sy); ctx.lineTo(viewW, sy);
      }
      ctx.stroke();

      ctx.strokeStyle = majorGrid;
      ctx.beginPath();
      for (let x = Math.floor(xMin / major) * major; x <= xMax; x += major) {
        const sx = Math.round(worldToScreenX(x)) + 0.5;
        ctx.moveTo(sx, 0); ctx.lineTo(sx, viewH);
      }
      for (let y = Math.floor(yMin / major) * major; y <= yMax; y += major) {
        const sy = Math.round(worldToScreenY(y)) + 0.5;
        ctx.moveTo(0, sy); ctx.lineTo(viewW, sy);
      }
      ctx.stroke();
    }

    // Principal axes
    const ox = worldToScreenX(0);
    const oy = worldToScreenY(0);
    ctx.strokeStyle = axisCol;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (oy >= -2 && oy <= viewH + 2) { ctx.moveTo(0, oy); ctx.lineTo(viewW, oy); }
    if (ox >= -2 && ox <= viewW + 2) { ctx.moveTo(ox, 0); ctx.lineTo(ox, viewH); }
    ctx.stroke();

    // Tick numbers
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = labelCol;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'center';
    const labelY = Math.min(viewH - 16, Math.max(6, oy + 5));
    for (let x = Math.floor(xMin / major) * major; x <= xMax; x += major) {
      if (Math.abs(x) < major * 1e-5) continue;
      const sx = worldToScreenX(x);
      if (sx < 18 || sx > viewW - 18) continue;
      ctx.fillText(formatTick(x, major), sx, labelY);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const labelX = Math.min(viewW - 6, Math.max(32, ox - 6));
    for (let y = Math.floor(yMin / major) * major; y <= yMax; y += major) {
      if (Math.abs(y) < major * 1e-5) continue;
      const sy = worldToScreenY(y);
      if (sy < 14 || sy > viewH - 14) continue;
      ctx.fillText(formatTick(y, major), labelX, sy);
    }

    // Definite Integral Shaded Region (under curves)
    const { f1, f2, f1Entry } = getIntegralFuncs();
    if (state.calc.enabled && Number.isFinite(currentCalcValues.signed) && f1 && Number.isFinite(state.calc.a) && Number.isFinite(state.calc.b)) {
      const a = state.calc.a;
      const b = state.calc.b;
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      const col = curveColor(f1Entry.colorIdx);
      const samples = 180;
      const dx = (hi - lo) / samples;
      ctx.save();
      ctx.fillStyle = col;
      ctx.globalAlpha = dark ? 0.28 : 0.20;
      if (hi > lo) {
        ctx.beginPath();
        let started = false;
        const ptsTop = [];
        const ptsBot = [];
        for (let i = 0; i <= samples; i++) {
          const x = lo + i * dx;
          const y1 = f1.evalAt(x, scope, isDeg);
          const y2 = f2 ? f2.evalAt(x, scope, isDeg) : 0;
          if (Number.isFinite(y1) && Number.isFinite(y2) &&
              Math.abs(y1 - y2) < ySpan * 10) {
            ptsTop.push([worldToScreenX(x), worldToScreenY(y1)]);
            ptsBot.push([worldToScreenX(x), worldToScreenY(y2)]);
          }
        }
        if (ptsTop.length > 1) {
          ctx.moveTo(ptsTop[0][0], ptsTop[0][1]);
          started = true;
          for (let i = 1; i < ptsTop.length; i++) ctx.lineTo(ptsTop[i][0], ptsTop[i][1]);
          for (let i = ptsBot.length - 1; i >= 0; i--) ctx.lineTo(ptsBot[i][0], ptsBot[i][1]);
          if (started) { ctx.closePath(); ctx.fill(); }
        }
      }
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      const axisHandleY = Math.min(viewH - 22, Math.max(22, oy));
      for (const [label, bound] of [['a', a], ['b', b]]) {
        const bx = worldToScreenX(bound);
        if (bx >= -10 && bx <= viewW + 10) {
          ctx.beginPath();
          ctx.moveTo(bx, 0); ctx.lineTo(bx, viewH);
          ctx.stroke();
          // Draggable handle pill on x-axis
          ctx.setLineDash([]);
          ctx.globalAlpha = 1;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(bx, axisHandleY, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = bgCol;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = dark ? '#101713' : '#fff';
          ctx.font = 'bold 11px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, bx, axisHandleY + 0.5);
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.6;
          ctx.globalAlpha = 0.85;
        }
      }
      ctx.restore();
    }

    // Draw Curves
    const explicitCurves = [];
    for (let i = 0; i < state.entries.length; i++) {
      const entry = state.entries[i];
      const c = compiled[i];
      if (!entry.visible || !c || c.error || c.kind === 'empty' || c.kind === 'slider') continue;
      const col = curveColor(entry.colorIdx);
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();

      if (c.kind === 'explicit') {
        explicitCurves.push({ entry, c, col });
        const segCount = Math.min(900, Math.max(360, viewW * 1.4));
        const dx = (xMax - xMin) / segCount;
        let drawing = false;
        let prevY = NaN;
        let prevSy = NaN;
        const jumpLimit = Math.max(viewH * 0.9, 320);
        for (let s = 0; s <= segCount; s++) {
          const x = xMin + s * dx;
          const y = c.evalAt(x, scope, isDeg);
          if (!Number.isFinite(y)) {
            drawing = false;
            prevY = NaN;
            prevSy = NaN;
            continue;
          }
          const sx = worldToScreenX(x);
          const sy = worldToScreenY(y);
          const jumped = Number.isFinite(prevSy) && Math.abs(sy - prevSy) > jumpLimit;
          if (!drawing || jumped) {
            // Double check midpoint sign change for asymptotes like tan(x), 1/x
            ctx.moveTo(sx, sy);
            drawing = true;
          } else {
            ctx.lineTo(sx, sy);
          }
          prevY = y;
          prevSy = sy;
        }
      } else if (c.kind === 'parametric') {
        const tMin = Number.isFinite(entry.tMin) ? entry.tMin : 0;
        const tMax = Number.isFinite(entry.tMax) ? entry.tMax : Math.PI * 2;
        const steps = 600;
        const dt = (tMax - tMin) / steps;
        let drawing = false;
        let prevSx = NaN, prevSy = NaN;
        for (let s = 0; s <= steps; s++) {
          const t = tMin + s * dt;
          const pair = c.evalPair(t, scope, isDeg);
          const px = pair[0], py = pair[1];
          if (!Number.isFinite(px) || !Number.isFinite(py)) { drawing = false; continue; }
          const sx = worldToScreenX(px);
          const sy = worldToScreenY(py);
          if (!drawing || Math.hypot(sx - prevSx, sy - prevSy) > viewW) {
            ctx.moveTo(sx, sy);
            drawing = true;
          } else {
            ctx.lineTo(sx, sy);
          }
          prevSx = sx; prevSy = sy;
        }
      } else if (c.kind === 'polar') {
        const defaultMax = isDeg ? 360 : Math.PI * 2;
        const tMin = Number.isFinite(entry.tMin) ? entry.tMin : 0;
        const tMax = Number.isFinite(entry.tMax) ? entry.tMax : defaultMax;
        const steps = 720;
        const dt = (tMax - tMin) / steps;
        let drawing = false;
        let prevSx = NaN, prevSy = NaN;
        for (let s = 0; s <= steps; s++) {
          const th = tMin + s * dt;
          const r = c.evalAt(th, scope, isDeg);
          if (!Number.isFinite(r)) { drawing = false; continue; }
          const rad = isDeg ? th * Math.PI / 180 : th;
          const sx = worldToScreenX(r * Math.cos(rad));
          const sy = worldToScreenY(r * Math.sin(rad));
          if (!drawing || Math.hypot(sx - prevSx, sy - prevSy) > viewW) {
            ctx.moveTo(sx, sy);
            drawing = true;
          } else {
            ctx.lineTo(sx, sy);
          }
          prevSx = sx; prevSy = sy;
        }
      }

      ctx.stroke();
      ctx.restore();
    }

    // Compute & draw snap points (roots, extrema, intersections)
    keyPoints = [];
    if (state.showSnap && explicitCurves.length > 0 && !playingIds.size) {
      const sampleRes = Math.min(360, Math.max(200, Math.round(viewW * 0.5)));
      for (const ec of explicitCurves) {
        for (const p of GraphMath.findRoots(ec.c.evalAt, xMin, xMax, scope, isDeg, sampleRes)) {
          keyPoints.push({ ...p, label: ec.entry.text, color: ec.col, typeKey: 'pointRoot', entry: ec.entry, fn: ec.c.evalAt });
        }
        for (const p of GraphMath.findExtrema(ec.c.evalAt, xMin, xMax, ySpan, scope, isDeg, Math.round(sampleRes * 0.7))) {
          keyPoints.push({ ...p, label: ec.entry.text, color: ec.col, typeKey: 'pointExt', entry: ec.entry, fn: ec.c.evalAt });
        }
      }
      for (let i = 0; i < explicitCurves.length; i++) {
        for (let j = i + 1; j < explicitCurves.length; j++) {
          const A = explicitCurves[i], B = explicitCurves[j];
          for (const p of GraphMath.findIntersections(A.c.evalAt, B.c.evalAt, xMin, xMax, yMin, yMax, scope, isDeg, sampleRes)) {
            keyPoints.push({ ...p, label: `${A.entry.text} ∩ ${B.entry.text}`, color: dark ? '#ebe8df' : '#242f28', typeKey: 'pointInt' });
          }
        }
      }
    }

    // Also compute fast intersections during animation (no extrema overhead)
    if (state.showSnap && playingIds.size && explicitCurves.length > 1) {
      for (let i = 0; i < explicitCurves.length; i++) {
        for (let j = i + 1; j < explicitCurves.length; j++) {
          const A = explicitCurves[i], B = explicitCurves[j];
          for (const p of GraphMath.findIntersections(A.c.evalAt, B.c.evalAt, xMin, xMax, yMin, yMax, scope, isDeg, 160)) {
            keyPoints.push({ ...p, label: '', color: dark ? '#ebe8df' : '#242f28', typeKey: 'pointInt' });
          }
        }
      }
    }

    for (const p of keyPoints) {
      const sx = worldToScreenX(p.x);
      const sy = worldToScreenY(p.y);
      if (sx < -6 || sx > viewW + 6 || sy < -6 || sy > viewH + 6) continue;
      ctx.beginPath();
      ctx.arc(sx, sy, p.typeKey === 'pointInt' ? 5 : 4, 0, Math.PI * 2);
      ctx.fillStyle = p.typeKey === 'pointInt' ? (dark ? '#ebe8df' : '#242f28') : bgCol;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = p.typeKey === 'pointInt' ? bgCol : p.color;
      ctx.stroke();
    }

    // Active hover or selected point ring
    const activePt = selectedPoint || hoverPoint;
    if (activePt) {
      const sx = worldToScreenX(activePt.x);
      const sy = worldToScreenY(activePt.y);
      ctx.beginPath();
      ctx.arc(sx, sy, 8, 0, Math.PI * 2);
      ctx.fillStyle = activePt.color || (dark ? '#6fc0a0' : '#2c5446');
      ctx.globalAlpha = 0.25;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(sx, sy, 5, 0, Math.PI * 2);
      ctx.fillStyle = activePt.color || (dark ? '#6fc0a0' : '#2c5446');
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = bgCol;
      ctx.stroke();
    }

    ctx.restore();
    updateReadout(activePt);
  }

  function updateReadout(pt) {
    if (!pt) {
      pointReadout.hidden = true;
      return;
    }
    const kind = tr(pt.typeKey || 'pointTrace');
    let text = `${kind} (${GraphMath.formatNumber(pt.x, 3)}, ${GraphMath.formatNumber(pt.y, 3)})`;
    if (Number.isFinite(pt.slope)) {
      text += ` · ${tr('slope')}=${GraphMath.formatNumber(pt.slope, 3)}`;
    }
    pointReadout.textContent = text;
    pointReadout.title = tr('copyPoint');
    pointReadout.hidden = false;
  }

  // Integral calculations UI sync
  function refreshIntegralSelectors() {
    const explicits = state.entries
      .map((e, i) => ({ entry: e, comp: compiled[i] }))
      .filter(x => x.comp && x.comp.kind === 'explicit' && !x.comp.error);

    if (!explicits.length) {
      clearIntegral(false);
      calcEmptyMsg.hidden = false;
      calcResultsEl.hidden = true;
      calcFunc1El.replaceChildren();
      calcFunc2El.replaceChildren();
      calcFunc1El.disabled = true;
      calcFunc2El.disabled = true;
      return;
    }
    calcEmptyMsg.hidden = true;
    calcResultsEl.hidden = false;
    calcFunc1El.disabled = false;
    calcFunc2El.disabled = false;

    if (!explicits.some(x => x.entry.id === state.calc.f1)) {
      state.calc.f1 = explicits[0].entry.id;
    }
    if (state.calc.f2 && (!explicits.some(x => x.entry.id === state.calc.f2) || state.calc.f2 === state.calc.f1)) {
      state.calc.f2 = '';
    }

    const buildOpts = (select, includeNone) => {
      const cur = select === calcFunc1El ? state.calc.f1 : state.calc.f2;
      select.replaceChildren();
      if (includeNone) {
        const opt = new Option(tr('calcNone'), '');
        select.add(opt);
      }
      for (const x of explicits) {
        select.add(new Option(x.entry.text, x.entry.id));
      }
      select.value = cur;
    };
    buildOpts(calcFunc1El, false);
    buildOpts(calcFunc2El, true);
    calcEnabledEl.checked = state.calc.enabled;
    if (document.activeElement !== calcAEl) calcAEl.value = state.calc.a;
    if (document.activeElement !== calcBEl) calcBEl.value = state.calc.b;
    computeIntegralReadouts();
  }

  function clearIntegral(warn) {
    currentCalcValues = { signed: NaN, abs: NaN, arc: NaN };
    for (const node of [calcSignedVal, calcAbsVal, calcArcVal]) node.textContent = '—';
    for (const id of ['copySignedBtn','copyAbsBtn','copyArcBtn']) el(id).disabled = true;
    el('integralWarning').hidden = !warn;
  }

  function computeIntegralReadouts() {
    const { f1, f2 } = getIntegralFuncs();
    const isDeg = state.angleUnit === 'deg';
    const { a, b } = state.calc;
    if (!f1 || !Number.isFinite(a) || !Number.isFinite(b)) return clearIntegral(Boolean(f1));
    const diff = x => f1.evalAt(x, scope, isDeg) - (f2 ? f2.evalAt(x, scope, isDeg) : 0);
    const absDiff = x => Math.abs(diff(x));
    const area = GraphMath.integralResult(diff, a, b);
    if (!area.converged) return clearIntegral(true);
    const total = GraphMath.integralResult(absDiff, Math.min(a, b), Math.max(a, b));
    if (!total.converged) return clearIntegral(true);
    const signed = area.value, absArea = total.value;
    el('copySignedBtn').disabled = el('copyAbsBtn').disabled = false;
    let arc = NaN;
    if (!f2) {
      const arcFn = x => {
        const d = GraphMath.derivative(f1.evalAt, x, scope, isDeg, Math.abs(b - a) || 1);
        return Number.isFinite(d) ? Math.hypot(1, d) : NaN;
      };
      arc = GraphMath.integrate(arcFn, Math.min(a, b), Math.max(a, b));
      calcArcRow.hidden = false;
    } else {
      calcArcRow.hidden = true;
    }
    el('copyArcBtn').disabled = !Number.isFinite(arc);
    el('integralWarning').hidden = true;
    currentCalcValues = { signed, abs: absArea, arc };
    calcSignedVal.textContent = GraphMath.formatNumber(signed, 5);
    calcAbsVal.textContent = GraphMath.formatNumber(absArea, 5);
    calcArcVal.textContent = GraphMath.formatNumber(arc, 5);
  }

  // Auto-detect missing parameter letters & offer smooth sliders
  function ensureSliderForParam(paramName) {
    if (GraphMath.RESERVED_WORDS.has(paramName)) return;
    const exists = state.entries.some((e, i) => compiled[i]?.kind === 'slider' && compiled[i]?.name === paramName);
    if (!exists && state.entries.length < 24) {
      state.entries.push({
        id: newEntryId(),
        text: `${paramName} = 1`,
        visible: true,
        colorIdx: state.entries.length % CURVE_COLORS.length,
        min: -5,
        max: 5,
        step: 0.1
      });
    }
  }

  function renderExpressions() {
    const activeId = document.activeElement?.dataset?.entryId || '';
    const selStart = document.activeElement?.selectionStart ?? null;
    const selEnd = document.activeElement?.selectionEnd ?? null;

    exprListEl.replaceChildren();
    state.entries.forEach((entry, idx) => {
      const c = compiled[idx];
      const card = document.createElement('div');
      card.className = 'expr-card';
      if (c && c.error) card.classList.add('has-error');
      if (activeId === entry.id) card.classList.add('is-focused');

      const row = document.createElement('div');
      row.className = 'expr-main-row';

      // Visibility color swatch button
      const swatch = document.createElement('button');
      swatch.type = 'button';
      swatch.className = 'swatch-btn' + (entry.visible ? '' : ' is-hidden');
      swatch.setAttribute('aria-label', tr('toggleVisible'));
      swatch.setAttribute('aria-pressed', String(entry.visible));
      const dot = document.createElement('span');
      dot.className = 'swatch-dot';
      const col = curveColor(entry.colorIdx);
      dot.style.background = col;
      dot.style.borderColor = col;
      swatch.append(dot);
      swatch.onclick = () => {
        entry.visible = !entry.visible;
        swatch.classList.toggle('is-hidden', !entry.visible);
        swatch.setAttribute('aria-pressed', String(entry.visible));
        persistState();
        scheduleRender();
      };

      // Type badge
      const badge = document.createElement('span');
      badge.className = 'expr-badge';
      if (c?.kind === 'parametric') badge.textContent = tr('typeParametric');
      else if (c?.kind === 'polar') badge.textContent = tr('typePolar');
      else if (c?.kind === 'slider') badge.textContent = tr('typeSlider');
      else badge.textContent = tr('typeExplicit');

      // Equation input
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'expr-input';
      input.value = entry.text;
      input.placeholder = tr('exprPlaceholder');
      input.spellcheck = false;
      input.autocomplete = 'off';
      input.autocapitalize = 'off';
      input.dataset.entryId = entry.id;
      input.setAttribute('aria-label', tr('exprPlaceholder'));

      input.onfocus = () => {
        activeInputEl = input;
        card.classList.add('is-focused');
      };
      input.onblur = () => {
        card.classList.remove('is-focused');
        // Check if any missing parameter letter should auto-spawn a slider on blur
        const curComp = compiled[idx];
        if (curComp && !curComp.error && Array.isArray(curComp.params)) {
          let spawned = false;
          for (const p of curComp.params) {
            if (!state.entries.some((e2, j) => compiled[j]?.kind === 'slider' && compiled[j]?.name === p)) {
              ensureSliderForParam(p);
              spawned = true;
            }
          }
          if (spawned) {
            compileAll();
            renderExpressions();
            refreshIntegralSelectors();
            persistState();
            scheduleRender();
          }
        }
      };
      input.oninput = () => {
        dirtyFlag = true;
        entry.text = input.value;
        const prevKind = compiled[idx]?.kind;
        compileAll();
        const nextComp = compiled[idx];
        // Update error text and badge inline without losing caret focus
        const errNode = card.querySelector('.expr-error');
        if (nextComp?.error) {
          card.classList.add('has-error');
          if (errNode) errNode.textContent = tr(nextComp.error) + (nextComp.detail ? `: ${nextComp.detail}` : '');
          else {
            const eDiv = document.createElement('div');
            eDiv.className = 'expr-error';
            eDiv.textContent = tr(nextComp.error) + (nextComp.detail ? `: ${nextComp.detail}` : '');
            card.append(eDiv);
          }
        } else {
          card.classList.remove('has-error');
          if (errNode) errNode.remove();
        }
        if (prevKind !== nextComp?.kind) {
          renderExpressions();
        }
        refreshIntegralSelectors();
        persistState();
        scheduleRender();
      };

      // Delete button
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'expr-remove';
      remove.textContent = '×';
      remove.setAttribute('aria-label', tr('removeExpr'));
      remove.onclick = () => {
        const snapshot = clone(state);
        playingIds.delete(entry.id);
        state.entries = state.entries.filter(x => x.id !== entry.id);
        if (!state.entries.length) {
          state.entries.push({ id: newEntryId(), text: '', visible: true, colorIdx: 0 });
        }
        dirtyFlag = true;
        compileAll();
        renderExpressions();
        refreshIntegralSelectors();
        persistState();
        scheduleRender();
        const removed = clone(state);
        showToast(tr('clearConfirm'), {
          duration: 3800,
          undoLabel: tr('undo'),
          onUndo: () => {
            state = mergeChanges(removed, snapshot, state, () => false);
            compileAll();
            renderExpressions();
            refreshIntegralSelectors();
            persistState();
            scheduleRender();
            showToast(tr('restored'));
          }
        });
      };

      row.append(swatch, badge, input, remove);
      card.append(row);

      // Inline slider controls for parameter definitions like a = 1.8
      if (c && c.kind === 'slider' && !c.error && c.params.length === 0) {
        const val = scope[c.name];
        const min = Number.isFinite(entry.min) ? entry.min : -5;
        const max = Number.isFinite(entry.max) ? entry.max : 5;
        const step = Number.isFinite(entry.step) && entry.step > 0 ? entry.step : 0.05;
        entry.min = min; entry.max = max; entry.step = step;

        const box = document.createElement('div');
        box.className = 'slider-box';

        const sRow = document.createElement('div');
        sRow.className = 'slider-row';

        const playBtn = document.createElement('button');
        playBtn.type = 'button';
        playBtn.className = 'play-btn' + (playingIds.has(entry.id) ? ' is-playing' : '');
        playBtn.setAttribute('aria-label', playingIds.has(entry.id) ? tr('pauseSlider') : tr('playSlider'));
        playBtn.innerHTML = playingIds.has(entry.id)
          ? '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>'
          : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z" fill="currentColor"/></svg>';
        playBtn.onclick = () => togglePlay(entry.id);

        const range = document.createElement('input');
        range.type = 'range';
        range.className = 'slider-range';
        range.min = String(min);
        range.max = String(max);
        range.step = String(step);
        range.value = String(Number.isFinite(val) ? val : 0);
        range.dataset.sliderId = entry.id;
        range.setAttribute('aria-label', c.name);

        const valOut = document.createElement('span');
        valOut.className = 'slider-val';
        valOut.dataset.sliderVal = entry.id;
        valOut.textContent = `${c.name}=${GraphMath.formatNumber(val, 2)}`;

        range.oninput = () => {
          const n = Number(range.value);
          dirtyFlag = true;
          entry.text = `${c.name} = ${GraphMath.formatNumber(n, 4)}`;
          input.value = entry.text;
          compileAll();
          valOut.textContent = `${c.name}=${GraphMath.formatNumber(n, 2)}`;
          computeIntegralReadouts();
          persistState();
          scheduleRender();
        };

        sRow.append(playBtn, range, valOut);
        box.append(sRow);

        const bounds = document.createElement('div');
        bounds.className = 'meta-bounds';
        for (const [field, labelKey, cur] of [['min', 'minLabel', min], ['max', 'maxLabel', max], ['step', 'stepLabel', step]]) {
          const wrap = document.createElement('label');
          wrap.className = 'mini-field';
          const lbl = document.createElement('span');
          lbl.textContent = tr(labelKey);
          const numIn = document.createElement('input');
          numIn.type = 'number';
          numIn.step = 'any';
          numIn.value = String(cur);
          numIn.onchange = () => {
            const v = Number(numIn.value);
            if (!Number.isFinite(v)) return;
            if (field === 'step' && v <= 0) return;
            entry[field] = v;
            range[field] = String(v);
            persistState();
          };
          wrap.append(lbl, numIn);
          bounds.append(wrap);
        }
        box.append(bounds);
        card.append(box);
      }

      // Inline domain bounds for parametric or polar curves
      if (c && (c.kind === 'parametric' || c.kind === 'polar') && !c.error) {
        const defaultMax = c.kind === 'polar' && state.angleUnit === 'deg' ? 360 : Math.PI * 2;
        const tMin = Number.isFinite(entry.tMin) ? entry.tMin : 0;
        const tMax = Number.isFinite(entry.tMax) ? entry.tMax : Number(defaultMax.toFixed(4));
        const bounds = document.createElement('div');
        bounds.className = 'meta-bounds two-col';
        const sym = c.kind === 'polar' ? 'θ' : 't';
        for (const [field, lblText, cur] of [['tMin', `${sym} min`, tMin], ['tMax', `${sym} max`, tMax]]) {
          const wrap = document.createElement('label');
          wrap.className = 'mini-field';
          const lbl = document.createElement('span');
          lbl.textContent = lblText;
          const numIn = document.createElement('input');
          numIn.type = 'number';
          numIn.step = 'any';
          numIn.value = String(cur);
          numIn.onchange = () => {
            const v = Number(numIn.value);
            if (!Number.isFinite(v)) return;
            entry[field] = v;
            persistState();
            scheduleRender();
          };
          wrap.append(lbl, numIn);
          bounds.append(wrap);
        }
        card.append(bounds);
      }

      if (c && c.error) {
        const eDiv = document.createElement('div');
        eDiv.className = 'expr-error';
        eDiv.textContent = tr(c.error) + (c.detail ? `: ${c.detail}` : '');
        card.append(eDiv);
      }

      exprListEl.append(card);
    });

    if (activeId) {
      const restored = exprListEl.querySelector(`input[data-entry-id="${activeId}"]`);
      if (restored) {
        restored.focus({ preventScroll: true });
        if (selStart !== null && selEnd !== null) {
          try { restored.setSelectionRange(selStart, selEnd); } catch {}
        }
        activeInputEl = restored;
      }
    }
  }

  // Slider Animation Loop
  function togglePlay(id) {
    if (playingIds.has(id)) {
      playingIds.delete(id);
    } else {
      playingIds.add(id);
      if (!playDirs.has(id)) playDirs.set(id, 1);
    }
    renderExpressions();
    if (playingIds.size > 0 && !animRaf) {
      lastAnimTs = performance.now();
      animRaf = requestAnimationFrame(stepAnimation);
    } else if (playingIds.size === 0) {
      scheduleRender();
    }
  }

  function stepAnimation(ts) {
    if (!playingIds.size) { animRaf = 0; return; }
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastAnimTs) / 1000));
    lastAnimTs = ts;
    for (const id of playingIds) {
      const idx = state.entries.findIndex(e => e.id === id);
      const c = compiled[idx];
      const entry = state.entries[idx];
      if (!entry || !c || c.kind !== 'slider') { playingIds.delete(id); continue; }
      const min = Number.isFinite(entry.min) ? entry.min : -5;
      const max = Number.isFinite(entry.max) ? entry.max : 5;
      const span = Math.max(1e-3, max - min);
      const speed = span * 0.24; // full sweep in ~4s
      let dir = playDirs.get(id) || 1;
      let val = (Number.isFinite(scope[c.name]) ? scope[c.name] : min) + dir * speed * dt;
      if (val >= max) { val = max; dir = -1; }
      if (val <= min) { val = min; dir = 1; }
      playDirs.set(id, dir);
      entry.text = `${c.name} = ${GraphMath.formatNumber(val, 4)}`;
      const range = exprListEl.querySelector(`input[data-slider-id="${id}"]`);
      const out = exprListEl.querySelector(`span[data-slider-val="${id}"]`);
      const txt = exprListEl.querySelector(`input[data-entry-id="${id}"]`);
      if (range) range.value = String(val);
      if (out) out.textContent = `${c.name}=${GraphMath.formatNumber(val, 2)}`;
      if (txt && document.activeElement !== txt) txt.value = entry.text;
    }
    compileAll();
    computeIntegralReadouts();
    renderGraph();
    animRaf = requestAnimationFrame(stepAnimation);
  }

  // Presets UI
  function renderPresets() {
    presetListEl.replaceChildren();
    for (const p of PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-item';
      const title = document.createElement('strong');
      title.textContent = tr(p.titleKey);
      const desc = document.createElement('span');
      desc.textContent = tr(p.descKey);
      const code = document.createElement('code');
      code.textContent = p.formula;
      btn.append(title, desc, code);
      btn.onclick = () => {
        playingIds.clear();
        state = {
          schemaVersion: SCHEMA_VERSION,
          entries: clone(p.entries),
          view: clone(p.view),
          angleUnit: p.angleUnit,
          showGrid: state.showGrid,
          showSnap: state.showSnap,
          calc: clone(p.calc)
        };
        selectedPoint = null;
        dirtyFlag = true;
        compileAll();
        renderExpressions();
        refreshIntegralSelectors();
        syncCanvasToggles();
        persistState();
        scheduleRender();
        switchTab(p.id === 'area' ? 'calc' : 'expr');
      };
      presetListEl.append(btn);
    }
  }

  // Math Keypad
  const KEYPAD_KEYS = [
    { label: 'x', val: 'x' }, { label: 'y', val: 'y' }, { label: 't', val: 't' },
    { label: 'θ', val: 'θ' }, { label: 'π', val: 'π' }, { label: 'e', val: 'e' },
    { label: 'sin', val: 'sin(' }, { label: 'cos', val: 'cos(' }, { label: 'tan', val: 'tan(' },
    { label: '√', val: 'sqrt(' }, { label: 'ln', val: 'ln(' }, { label: 'abs', val: 'abs(' },
    { label: '^', val: '^' }, { label: '(', val: '(' }, { label: ')', val: ')' },
    { label: '=', val: ' = ' }, { label: ',', val: ', ' }, { label: '⌫', val: 'BS' }
  ];

  function buildKeypad() {
    mathKeypadEl.replaceChildren();
    for (const k of KEYPAD_KEYS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = k.label;
      b.onmousedown = e => e.preventDefault(); // preserve caret focus
      b.onclick = () => {
        let target = activeInputEl;
        if (!target || !target.isConnected) {
          target = exprListEl.querySelector('input.expr-input');
        }
        if (!target) return;
        const start = target.selectionStart ?? target.value.length;
        const end = target.selectionEnd ?? target.value.length;
        if (k.val === 'BS') {
          if (start !== end) {
            target.value = target.value.slice(0, start) + target.value.slice(end);
            target.setSelectionRange(start, start);
          } else if (start > 0) {
            target.value = target.value.slice(0, start - 1) + target.value.slice(end);
            target.setSelectionRange(start - 1, start - 1);
          }
        } else {
          target.value = target.value.slice(0, start) + k.val + target.value.slice(end);
          const pos = start + k.val.length;
          target.setSelectionRange(pos, pos);
        }
        target.focus({ preventScroll: true });
        target.dispatchEvent(new Event('input', { bubbles: true }));
      };
      mathKeypadEl.append(b);
    }
  }

  // Tabs
  function switchTab(name) {
    const tabs = [
      ['expr', el('tabExpr'), el('panelExpr')],
      ['calc', el('tabCalc'), el('panelCalc')],
      ['presets', el('tabPresets'), el('panelPresets')]
    ];
    for (const [id, btn, panel] of tabs) {
      const active = id === name;
      btn.setAttribute('aria-selected', String(active));
      panel.hidden = !active;
    }
    if (name === 'calc') refreshIntegralSelectors();
  }

  // Canvas Pointer Gestures (pan, multi-touch pinch zoom, draggable a/b handles, point inspection)
  const pointers = new Map();
  let dragMode = null; // 'pan' | 'boundA' | 'boundB' | 'pinch'
  let dragStart = null;
  let movedDist = 0;

  function canvasPoint(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function hitIntegralHandle(pt) {
    if (!state.calc.enabled || !Number.isFinite(currentCalcValues.signed)) return null;
    const { f1 } = getIntegralFuncs();
    if (!f1) return null;
    const oy = worldToScreenY(0);
    const axisY = Math.min(viewH - 22, Math.max(22, oy));
    const ax = worldToScreenX(state.calc.a);
    const bx = worldToScreenX(state.calc.b);
    if (Math.hypot(pt.x - ax, pt.y - axisY) <= 22) return 'boundA';
    if (Math.hypot(pt.x - bx, pt.y - axisY) <= 22) return 'boundB';
    return null;
  }

  function findNearestPoint(pt) {
    const thresh = 20;
    let best = null;
    let bestDist = thresh;
    for (const kp of keyPoints) {
      const d = Math.hypot(worldToScreenX(kp.x) - pt.x, worldToScreenY(kp.y) - pt.y);
      if (d < bestDist) {
        bestDist = d;
        best = kp;
      }
    }
    if (best) return best;

    // Otherwise snap to nearest visible explicit curve y(x)
    const wx = screenToWorldX(pt.x);
    const isDeg = state.angleUnit === 'deg';
    const xSpan = viewW / state.view.scale;
    for (let i = 0; i < state.entries.length; i++) {
      const entry = state.entries[i];
      const c = compiled[i];
      if (!entry.visible || !c || c.kind !== 'explicit' || c.error) continue;
      const wy = c.evalAt(wx, scope, isDeg);
      if (!Number.isFinite(wy)) continue;
      const d = Math.abs(worldToScreenY(wy) - pt.y);
      if (d < bestDist) {
        bestDist = d;
        const slope = GraphMath.derivative(c.evalAt, wx, scope, isDeg, xSpan);
        best = { x: wx, y: wy, slope, color: curveColor(entry.colorIdx), typeKey: 'pointTrace' };
      }
    }
    return best;
  }

  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    const pt = canvasPoint(e);
    pointers.set(e.pointerId, pt);
    movedDist = 0;

    if (pointers.size === 2) {
      const [p1, p2] = [...pointers.values()];
      dragMode = 'pinch';
      dragStart = {
        dist: Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y)),
        scale: state.view.scale,
        midX: (p1.x + p2.x) * 0.5,
        midY: (p1.y + p2.y) * 0.5,
        wx: screenToWorldX((p1.x + p2.x) * 0.5),
        wy: screenToWorldY((p1.y + p2.y) * 0.5)
      };
      canvas.classList.add('is-dragging');
      return;
    }

    const handle = hitIntegralHandle(pt);
    if (handle) {
      dragMode = handle;
      canvas.classList.add('is-handle');
      return;
    }

    dragMode = 'pan';
    dragStart = { x: pt.x, y: pt.y, cx: state.view.cx, cy: state.view.cy };
    canvas.classList.add('is-dragging');
  });

  canvas.addEventListener('pointermove', e => {
    const pt = canvasPoint(e);
    if (pointers.has(e.pointerId)) {
      const prev = pointers.get(e.pointerId);
      movedDist += Math.hypot(pt.x - prev.x, pt.y - prev.y);
      pointers.set(e.pointerId, pt);
    }

    if (dragMode === 'pinch' && pointers.size >= 2) {
      const [p1, p2] = [...pointers.values()];
      const dist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
      const newScale = Math.max(4, Math.min(2000, dragStart.scale * (dist / dragStart.dist)));
      const midX = (p1.x + p2.x) * 0.5;
      const midY = (p1.y + p2.y) * 0.5;
      state.view.scale = newScale;
      state.view.cx = dragStart.wx - (midX - viewW * 0.5) / newScale;
      state.view.cy = dragStart.wy + (midY - viewH * 0.5) / newScale;
      scheduleRender();
      return;
    }

    if (dragMode === 'boundA' || dragMode === 'boundB') {
      const val = Number(screenToWorldX(pt.x).toFixed(2));
      if (dragMode === 'boundA') {
        state.calc.a = val;
        calcAEl.value = String(val);
      } else {
        state.calc.b = val;
        calcBEl.value = String(val);
      }
      computeIntegralReadouts();
      persistState();
      scheduleRender();
      return;
    }

    if (dragMode === 'pan' && dragStart) {
      state.view.cx = dragStart.cx - (pt.x - dragStart.x) / state.view.scale;
      state.view.cy = dragStart.cy + (pt.y - dragStart.y) / state.view.scale;
      scheduleRender();
      return;
    }

    // Hover feedback on desktop pointer
    if (e.pointerType === 'mouse') {
      const handle = hitIntegralHandle(pt);
      canvas.classList.toggle('is-handle', Boolean(handle));
      if (!selectedPoint) {
        hoverPoint = findNearestPoint(pt);
        scheduleRender();
      }
    }
  });

  function finishPointer(e) {
    const pt = canvasPoint(e);
    pointers.delete(e.pointerId);
    if (pointers.size < 2 && dragMode === 'pinch') {
      dragMode = null;
    }
    if (dragMode && pointers.size === 0) {
      if (dragMode === 'pan' && movedDist < 7) {
        selectedPoint = findNearestPoint(pt);
        scheduleRender();
      }
      if (dragMode === 'pan' || dragMode === 'pinch') persistState();
      dragMode = null;
      canvas.classList.remove('is-dragging', 'is-handle');
    }
  }

  canvas.addEventListener('pointerup', finishPointer);
  canvas.addEventListener('pointercancel', finishPointer);
  canvas.addEventListener('pointerleave', () => {
    if (!dragMode && !selectedPoint) {
      hoverPoint = null;
      scheduleRender();
    }
  });

  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const pt = canvasPoint(e);
    const wx = screenToWorldX(pt.x);
    const wy = screenToWorldY(pt.y);
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    state.view.scale = Math.max(4, Math.min(2000, state.view.scale * factor));
    state.view.cx = wx - (pt.x - viewW * 0.5) / state.view.scale;
    state.view.cy = wy + (pt.y - viewH * 0.5) / state.view.scale;
    persistState();
    scheduleRender();
  }, { passive: false });

  function zoomCenter(factor) {
    state.view.scale = Math.max(4, Math.min(2000, state.view.scale * factor));
    persistState();
    scheduleRender();
  }

  // Export & Sharing
  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
      return true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.append(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        showToast(successMsg);
        return true;
      } catch {
        showToast(text, { duration: 4000 });
        return false;
      }
    }
  }

  async function shareGraph() {
    const compact = {
      e: state.entries.map(en => {
        const item = { id: en.id, t: en.text, v: en.visible ? 1 : 0, c: en.colorIdx };
        if (Number.isFinite(en.min)) item.min = en.min;
        if (Number.isFinite(en.max)) item.max = en.max;
        if (Number.isFinite(en.step)) item.step = en.step;
        if (Number.isFinite(en.tMin)) item.tMin = en.tMin;
        if (Number.isFinite(en.tMax)) item.tMax = en.tMax;
        return item;
      }),
      v: {
        cx: Number(state.view.cx.toFixed(3)),
        cy: Number(state.view.cy.toFixed(3)),
        scale: Number(state.view.scale.toFixed(2))
      },
      a: state.angleUnit === 'deg' ? 'd' : 'r',
      k: state.calc.enabled ? { on: 1, f1: state.calc.f1, f2: state.calc.f2, a: state.calc.a, b: state.calc.b } : { on: 0 }
    };
    const hash = GraphMath.encodeStateHash(compact);
    const shareUrl = location.protocol === 'file:'
      ? 'https://peterkuo.github.io/graph-calc/' + hash
      : location.origin + location.pathname + hash;

    const eqLines = state.entries.filter(e => e.text.trim() && e.visible).map(e => '• ' + e.text.trim());
    let summary = `${tr('shareSummaryTitle')}\n${eqLines.slice(0, 6).join('\n')}`;
    if (state.calc.enabled && Number.isFinite(currentCalcValues.signed)) {
      summary += `\n∫(${state.calc.a} → ${state.calc.b}) = ${GraphMath.formatNumber(currentCalcValues.signed, 4)}`;
    }
    const fullText = `${summary}\n${shareUrl}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: tr('shareSummaryTitle'), text: summary, url: shareUrl });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    await copyText(fullText, tr('shareDone'));
  }

  function exportPng() {
    try {
      const link = document.createElement('a');
      link.download = 'graph-calc.png';
      link.setAttribute('href', canvas.toDataURL('image/png'));
      link.click();
      showToast(tr('pngDone'));
    } catch {
      showToast(tr('fatalError'));
    }
  }

  function exportJson() {
    const payload = JSON.stringify({ ...state, exportedAt: new Date().toISOString(), app: 'graph-calc', release: typeof RELEASE === 'string' ? RELEASE : 'v001' }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = 'graph-calc-backup.json';
    link.setAttribute('href', url);
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(tr('backupDone'));
  }

  function importJsonFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = sanitizeState(JSON.parse(String(reader.result || '')));
        if (!parsed) throw Error('bad schema');
        playingIds.clear();
        state = parsed;
        selectedPoint = null;
        dirtyFlag = true;
        compileAll();
        renderExpressions();
        refreshIntegralSelectors();
        syncCanvasToggles();
        persistState();
        scheduleRender();
        showToast(tr('importDone'));
      } catch {
        showToast(tr('importFailed'));
      }
    };
    reader.onerror = () => showToast(tr('importFailed'));
    reader.readAsText(file);
  }

  function syncCanvasToggles() {
    el('angleBtn').textContent = state.angleUnit === 'deg' ? tr('deg') : tr('rad');
    el('gridBtn').classList.toggle('active', state.showGrid);
    el('gridBtn').setAttribute('aria-pressed', String(state.showGrid));
    el('snapBtn').classList.toggle('active', state.showSnap);
    el('snapBtn').setAttribute('aria-pressed', String(state.showSnap));
  }

  // Translation
  langSelect.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) {
    langSelect.add(new Option(text.name, code));
  }

  function translate() {
    const code = currentLang();
    const t = messages[code];
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    document.title = t.appName;
    el('appTitle').textContent = t.appName;
    langSelect.options[0].textContent = t.auto;
    langSelect.value = langChoice || 'auto';

    el('language').setAttribute('aria-label', t.language);
    el('themeSelect').setAttribute('aria-label', t.themeLabel);
    el('help').setAttribute('aria-label', t.help);
    el('close').setAttribute('aria-label', t.close);
    el('shareBtn').setAttribute('aria-label', t.share);
    el('keypadToggle').setAttribute('aria-label', t.keypadToggle);
    el('panelToggleBtn').setAttribute('aria-label', t.panelToggle);
    el('zoomInBtn').setAttribute('aria-label', t.zoomIn);
    el('zoomOutBtn').setAttribute('aria-label', t.zoomOut);
    el('resetViewBtn').setAttribute('aria-label', t.resetView);
    el('gridBtn').setAttribute('aria-label', t.gridToggle);
    el('snapBtn').setAttribute('aria-label', t.snapToggle);
    el('angleBtn').setAttribute('aria-label', t.angleToggle);
    el('calcSwapBtn').setAttribute('aria-label', t.swapBounds);
    el('calcSwapBtn').title = t.swapBounds;
    el('fullGraphBtn').setAttribute('aria-label', workspace.classList.contains('mobile-full-graph') ? t.exitFullGraph : t.fullGraph);

    for (const node of document.querySelectorAll('[data-text]')) {
      const k = node.dataset.text;
      if (t[k]) node.textContent = t[k];
    }

    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : 'v001';
      const params = new URLSearchParams({ app: 'graph-calc', v: ver, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    syncCanvasToggles();
    renderExpressions();
    refreshIntegralSelectors();
    renderPresets();
    updateReadout(selectedPoint || hoverPoint);
  }

  // Wire UI Events
  el('version').textContent = (typeof RELEASE === 'string' ? RELEASE : 'v001') + ' · Beta';

  langSelect.onchange = () => {
    langChoice = matchLanguage(langSelect.value);
    if (langChoice) safeSet(LANG_KEY, langChoice);
    else safeRemove(LANG_KEY);
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };

  themeSelect.onchange = () => {
    themeMode = themeSelect.value;
    safeSet(THEME_KEY, themeMode);
    applyTheme();
  };

  if (typeof matchMedia === 'function') {
    matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
      if (themeMode === 'auto') applyTheme();
    });
  }

  window.addEventListener('languagechange', () => { if (!langChoice) translate(); });
  window.addEventListener('hashchange', () => {
    const fromHash = GraphMath.decodeStateHash(location.hash);
    if (!fromHash) return;
    const parsed = sanitizeState(fromHash);
    if (!parsed) return;
    playingIds.clear();
    state = parsed;
    selectedPoint = null;
    if (location.protocol !== 'file:') {
      const clean = new URL(location.href);
      clean.hash = '';
      try { history.replaceState(history.state, '', clean.href); } catch {}
    }
    compileAll();
    renderExpressions();
    refreshIntegralSelectors();
    syncCanvasToggles();
    scheduleRender();
  });

  el('help').onclick = () => helpDialog.showModal();
  el('shareBtn').onclick = shareGraph;
  el('tabExpr').onclick = () => switchTab('expr');
  el('tabCalc').onclick = () => switchTab('calc');
  el('tabPresets').onclick = () => switchTab('presets');

  el('addExprBtn').onclick = () => {
    if (state.entries.length >= 30) return showToast(tr('addExpr') + ' ≤ 30');
    const usedColors = state.entries.map(e => e.colorIdx);
    let nextColor = state.entries.length % CURVE_COLORS.length;
    for (let c = 0; c < CURVE_COLORS.length; c++) {
      if (!usedColors.includes(c)) { nextColor = c; break; }
    }
    const id = newEntryId();
    state.entries.push({ id, text: '', visible: true, colorIdx: nextColor });
    dirtyFlag = true;
    compileAll();
    renderExpressions();
    persistState();
    const input = exprListEl.querySelector(`input[data-entry-id="${id}"]`);
    if (input) input.focus();
  };

  el('keypadToggle').onclick = () => {
    const open = mathKeypadEl.hidden;
    mathKeypadEl.hidden = !open;
    el('keypadToggle').setAttribute('aria-pressed', String(open));
  };

  el('clearAllBtn').onclick = () => {
    undoSnapshot = clone(state);
    playingIds.clear();
    selectedPoint = null;
    state.entries = [{ id: newEntryId(), text: '', visible: true, colorIdx: 0 }];
    state.calc.enabled = false;
    dirtyFlag = true;
    compileAll();
    renderExpressions();
    refreshIntegralSelectors();
    persistState();
    scheduleRender();
    const cleared = clone(state);
    showToast(tr('clearConfirm'), {
      duration: 4200,
      undoLabel: tr('undo'),
      onUndo: () => {
        if (!undoSnapshot) return;
        state = mergeChanges(cleared, undoSnapshot, state, () => false);
        undoSnapshot = null;
        compileAll();
        renderExpressions();
        refreshIntegralSelectors();
        persistState();
        scheduleRender();
        showToast(tr('restored'));
      }
    });
  };

  el('exportPngBtn').onclick = exportPng;
  el('exportPngHelpBtn').onclick = exportPng;
  el('exportJsonBtn').onclick = exportJson;
  el('importJsonBtn').onclick = () => el('importJsonInput').click();
  el('importJsonInput').onchange = e => {
    const file = e.target.files?.[0];
    importJsonFile(file);
    e.target.value = '';
  };

  // Integral bindings
  calcEnabledEl.onchange = () => {
    state.calc.enabled = calcEnabledEl.checked;
    persistState();
    scheduleRender();
  };
  calcFunc1El.onchange = () => {
    state.calc.f1 = calcFunc1El.value;
    if (state.calc.f2 === state.calc.f1) state.calc.f2 = '';
    refreshIntegralSelectors();
    persistState();
    scheduleRender();
  };
  calcFunc2El.onchange = () => {
    state.calc.f2 = calcFunc2El.value;
    computeIntegralReadouts();
    persistState();
    scheduleRender();
  };
  for (const [input,key] of [[calcAEl,'a'],[calcBEl,'b']]) {
    input.oninput = () => {
      state.calc[key] = readBound(input.value);
      computeIntegralReadouts();
      persistState();
      scheduleRender();
    };
  }
  el('calcSwapBtn').onclick = () => {
    const tmp = state.calc.a;
    state.calc.a = state.calc.b;
    state.calc.b = tmp;
    calcAEl.value = String(state.calc.a ?? '');
    calcBEl.value = String(state.calc.b ?? '');
    computeIntegralReadouts();
    persistState();
    scheduleRender();
  };
  el('copySignedBtn').onclick = () => copyText(calcSignedVal.textContent, tr('copied'));
  el('copyAbsBtn').onclick = () => copyText(calcAbsVal.textContent, tr('copied'));
  el('copyArcBtn').onclick = () => copyText(calcArcVal.textContent, tr('copied'));

  // Canvas floating controls
  el('panelToggleBtn').onclick = () => {
    workspace.classList.toggle('panel-collapsed');
    setTimeout(resizeCanvas, 20);
  };
  el('fullGraphBtn').onclick = () => {
    const expanded = workspace.classList.toggle('mobile-full-graph');
    el('fullGraphBtn').setAttribute('aria-label', expanded ? tr('exitFullGraph') : tr('fullGraph'));
    el('fullGraphBtn').classList.toggle('active', expanded);
    setTimeout(resizeCanvas, 20);
  };
  el('angleBtn').onclick = () => {
    state.angleUnit = state.angleUnit === 'rad' ? 'deg' : 'rad';
    syncCanvasToggles();
    compileAll();
    computeIntegralReadouts();
    persistState();
    scheduleRender();
  };
  el('gridBtn').onclick = () => {
    state.showGrid = !state.showGrid;
    syncCanvasToggles();
    persistState();
    scheduleRender();
  };
  el('snapBtn').onclick = () => {
    state.showSnap = !state.showSnap;
    selectedPoint = null;
    syncCanvasToggles();
    persistState();
    scheduleRender();
  };
  el('zoomInBtn').onclick = () => zoomCenter(1.3);
  el('zoomOutBtn').onclick = () => zoomCenter(1 / 1.3);
  el('resetViewBtn').onclick = () => {
    state.view = { cx: 0, cy: 0, scale: 52 };
    selectedPoint = null;
    persistState();
    scheduleRender();
  };

  pointReadout.onclick = () => {
    const pt = selectedPoint || hoverPoint;
    if (!pt) return;
    const coords = `(${GraphMath.formatNumber(pt.x, 4)}, ${GraphMath.formatNumber(pt.y, 4)})`;
    copyText(coords, tr('copied'));
  };

  // Global keyboard shortcuts (never hijack text inputs except Esc / Ctrl+S)
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (helpDialog.open) { helpDialog.close(); return; }
      if (selectedPoint) { selectedPoint = null; scheduleRender(); }
      return;
    }
    const tag = document.activeElement?.tagName;
    if (e.key === '?' && !e.ctrlKey && !e.metaKey && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
      e.preventDefault();
      if (!helpDialog.open) helpDialog.showModal();
    }
  });

  // Global error escape hatch
  function showFatalRescue() {
    showToast(tr('fatalError'), {
      duration: 10000,
      undoLabel: tr('resetApp'),
      onUndo: () => {
        playingIds.clear();
        state = createDefaultState();
        persistState();
        compileAll();
        renderExpressions();
        refreshIntegralSelectors();
        syncCanvasToggles();
        scheduleRender();
        showToast(tr('restored'));
      }
    });
  }
  window.addEventListener('error', showFatalRescue);
  window.addEventListener('unhandledrejection', showFatalRescue);

  // ResizeObserver for crisp layout transitions
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(resizeCanvas).observe(canvas.parentElement);
  } else {
    window.addEventListener('resize', resizeCanvas);
  }

  // Boot
  state = loadInitialState();
  compileAll();
  buildKeypad();
  applyTheme();
  translate();
  if (!sharedGraph) writeGraph = makeWriter(STORAGE_KEY, state, sanitizeState, applySavedGraph,
    createDefaultState, value => value.entries.length <= 30);
  resizeCanvas();
})();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
