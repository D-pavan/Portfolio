// ---------- Light / dark theme ----------
const root = document.documentElement;
const themeToggle = document.getElementById('theme-toggle');

function setTheme(theme) {
  root.dataset.theme = theme;
  themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  try { localStorage.setItem('theme', theme); } catch (e) { /* storage is blocked */ }
}

setTheme(root.dataset.theme);
themeToggle.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));

// ---------- Mobile menu ----------
const nav = document.getElementById('nav');
const menuToggle = document.getElementById('menu-toggle');

function setMenu(open) {
  nav.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
}

menuToggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menuToggle.focus();
  }
});

// ---------- Copy email ----------
const copyBtn = document.getElementById('copy-email');
copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText('dussapavan200@gmail.com');
    copyBtn.textContent = 'Copied';
  } catch (e) {
    copyBtn.textContent = 'Copy failed';
  }
  setTimeout(() => { copyBtn.textContent = 'Copy email'; }, 2000);
});

// ---------- AI Assistant recreation ----------
// Plays the real workflow in four steps. Every step first sets its own starting
// state, so any step can be replayed on its own from the step buttons.
const app = document.getElementById('app');
const $ = (id) => document.getElementById(id);
const stepButtons = [...document.querySelectorAll('.replica-steps button')];
const pauseBtn = $('replica-pause');
const motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let runId = 0;
let userPaused = false;
let offscreen = true;
class Cancelled extends Error {}

function check(id) { if (id !== runId) throw new Cancelled(); }

async function wait(ms, id) {
  if (!motion) return check(id);
  let left = ms;
  while (left > 0) {
    await new Promise((resolve) => setTimeout(resolve, 50));
    check(id);
    if (!userPaused && !offscreen) left -= 50;
  }
}

const show = (el, on = true) => (typeof el === 'string' ? $(el) : el).classList.toggle('off', !on);
const all = (sel) => [...app.querySelectorAll(sel)];

function scene(name) {
  ['welcome', 'chat', 'review'].forEach((s) => show(s, s === name));
}

// Jump to a state with no fade, used when a step starts.
function instant(fn) {
  app.classList.add('instant');
  fn();
  app.getBoundingClientRect();
  app.classList.remove('instant');
}

function moveCursor(x, y) { $('cursor').style.transform = `translate(${x}px, ${y}px)`; }

async function click(id) {
  const shape = $('cursor-shape');
  shape.classList.add('press');
  await wait(140, id);
  shape.classList.remove('press');
}

function placeCaret() {
  const typed = $('typed');
  const width = typed.textContent ? typed.getComputedTextLength() : 0;
  $('caret').setAttribute('x', 442 + width + 1);
}

const PROMPT = 'Add a dark theme to my app';

function baseWelcome(text) {
  scene('welcome');
  $('title').textContent = 'New chat';
  show('sb-empty'); show('sb-chat', false);
  show('menu', false); show('tip', false);
  $('typed').textContent = text;
  show('ph', !text);
  placeCaret();
  setUsage(8.2);
}

// Overall usage card in the sidebar; it goes up when the agent finishes a run.
function setUsage(used) {
  $('usage-amount').textContent = `$${used.toFixed(2)} / $100`;
  $('usage-bar').setAttribute('width', (180 * used / 100).toFixed(1));
  $('usage-left').textContent = `${used.toFixed(1)}% used · $${(100 - used).toFixed(2)} left`;
}

function setSplit(on) {
  $('col').style.transform = on ? 'translateX(-170px)' : '';
  show('diff', on);
}

const steps = [
  async function typeRequest(id) {
    instant(() => { baseWelcome(''); moveCursor(980, 560); });
    await wait(700, id);
    show('ph', false);
    for (let i = 1; i <= PROMPT.length; i++) {
      $('typed').textContent = PROMPT.slice(0, i);
      placeCaret();
      await wait(60, id);
    }
    await wait(800, id);
  },

  async function chooseAgent(id) {
    instant(() => { baseWelcome(PROMPT); moveCursor(980, 560); });
    await wait(300, id);
    moveCursor(560, 386);
    await wait(950, id);
    await click(id);
    $('hl').style.transform = 'translateY(0)';
    show('menu'); show('tip');
    await wait(1300, id);
    for (const [row, y] of [[1, 258], [2, 320], [0, 196]]) {
      $('hl').style.transform = `translateY(${row * 62}px)`;
      show('tip', row === 0);
      moveCursor(640, y);
      await wait(900, id);
    }
    await click(id);
    show('menu', false); show('tip', false);
    await wait(600, id);
  },

  async function agentRuns(id) {
    instant(() => { baseWelcome(PROMPT); moveCursor(640, 196); });
    await wait(200, id);
    moveCursor(994, 380);
    await wait(950, id);
    await click(id);
    instant(() => {
      ['c-head', 'c-plan', 'c-tool1', 'c-done1', 'c-sub', 'c-subdone', 'c-dots'].forEach((el) => show(el, false));
      all('.c-subrow').forEach((el) => show(el, false));
      show('c-run1'); show('c-subrun');
      $('c-status').textContent = 'Thinking';
      $('c-verb1').textContent = 'Running';
      $('c-substatus').textContent = 'Running';
    });
    scene('chat');
    $('title').textContent = PROMPT;
    show('sb-empty', false); show('sb-chat'); show('sb-spin');
    moveCursor(1230, 760);
    await wait(600, id); show('c-head');
    await wait(700, id); show('c-plan');
    await wait(700, id); show('c-tool1');
    $('c-status').textContent = 'Using tools';
    await wait(1100, id);
    $('c-verb1').textContent = 'Ran'; show('c-run1', false); show('c-done1');
    await wait(500, id); show('c-sub');
    $('c-status').textContent = 'Delegating';
    for (const row of all('.c-subrow')) { await wait(800, id); show(row); }
    $('c-substatus').textContent = 'Done in 6s'; show('c-subrun', false); show('c-subdone');
    setUsage(8.46);
    $('c-status').textContent = 'Writing answer';
    await wait(400, id); show('c-dots');
    await wait(1800, id);
  },

  async function reviewChanges(id) {
    instant(() => {
      scene('review');
      $('title').textContent = PROMPT;
      show('sb-empty', false); show('sb-chat'); show('sb-spin', false);
      all('.r-line, .d-row').forEach((el) => show(el, false));
      ['r-worked', 'r-sugg', 'r-changes', 'r-ctx', 'file1-hl'].forEach((el) => show(el, false));
      setSplit(false);
      setUsage(8.46);
      $('apply-bg').setAttribute('fill', '#8b7cf6');
      moveCursor(1230, 760);
    });
    // The answer uses the full width first.
    for (const line of all('.r-line')) { await wait(400, id); show(line); }
    await wait(400, id); show('r-worked');
    await wait(500, id); show('r-sugg');
    await wait(600, id); show('r-changes');
    await wait(900, id);
    // Opening a changed file splits the view to show its diff.
    moveCursor(560, 468);
    await wait(950, id);
    show('file1-hl');
    await click(id);
    setSplit(true);
    moveCursor(390, 468);
    await wait(500, id);
    for (const row of all('.d-row')) { await wait(110, id); show(row); }
    await wait(700, id);
    moveCursor(745, 670);
    await wait(950, id);
    show('r-ctx');
    await wait(2000, id);
    show('r-ctx', false);
    moveCursor(615, 427);
    await wait(1000, id);
    await click(id);
    $('apply-bg').setAttribute('fill', '#6d5ce8');
    await wait(2600, id);
  },
];

function markStep(index) {
  stepButtons.forEach((btn, i) => {
    if (i === index) btn.setAttribute('aria-current', 'step');
    else btn.removeAttribute('aria-current');
  });
}

async function play(from) {
  const id = ++runId;
  try {
    for (let i = from; ; i = (i + 1) % steps.length) {
      markStep(i);
      await steps[i](id);
      if (!motion) {
        // Reduced motion: show the step's end state and stop there.
        show('r-ctx', false);
        return;
      }
    }
  } catch (err) {
    if (!(err instanceof Cancelled)) throw err;
  }
}

if (!motion) $('cursor').style.display = 'none';
stepButtons.forEach((btn, i) => btn.addEventListener('click', () => play(i)));
pauseBtn.hidden = !motion;
pauseBtn.addEventListener('click', () => {
  userPaused = !userPaused;
  pauseBtn.textContent = userPaused ? 'Play' : 'Pause';
  app.classList.toggle('paused', userPaused);
});

// Only play while the recreation is on screen.
new IntersectionObserver(([entry]) => { offscreen = !entry.isIntersecting; }, { threshold: 0.2 }).observe(app);
play(motion ? 0 : 3);
