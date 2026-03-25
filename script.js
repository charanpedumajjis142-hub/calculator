// ── State ──
let current    = '0';
let expression = '';
let lastOp     = null;
let justEvaled = false;
let activeOp   = null;
const history  = [];
 
// ── DOM refs ──
const resultEl    = document.getElementById('result');
const expressionEl= document.getElementById('expression');
const historyList = document.getElementById('historyList');
const display     = document.querySelector('.display');
 
// ── Render ──
function render() {
  resultEl.textContent    = current;
  expressionEl.textContent = expression;
  // Highlight active operator button
  document.querySelectorAll('.btn.operator').forEach(b => b.classList.remove('active-op'));
  if (activeOp) {
    document.querySelectorAll('.btn.operator').forEach(b => {
      if (b.dataset.action === activeOp) b.classList.add('active-op');
    });
  }
}
 
function popAnim() {
  resultEl.classList.remove('pop');
  void resultEl.offsetWidth; // reflow
  resultEl.classList.add('pop');
  setTimeout(() => resultEl.classList.remove('pop'), 200);
}
 
function flashError(msg = 'Error') {
  current = msg;
  render();
  display.classList.add('error');
  setTimeout(() => display.classList.remove('error'), 400);
}
 
// ── History ──
function addHistory(expr, res) {
  history.unshift({ expr, res });
  if (history.length > 20) history.pop();
  renderHistory();
}
function renderHistory() {
  historyList.innerHTML = '';
  history.forEach(h => {
    const li = document.createElement('li');
    li.innerHTML = `<span>${h.expr}</span><span class="h-result">= ${h.res}</span>`;
    historyList.appendChild(li);
  });
}
document.getElementById('clearHistory').addEventListener('click', () => {
  history.length = 0;
  renderHistory();
});
 
// ── Core logic ──
function inputNumber(val) {
  if (justEvaled) {
    current    = val === '.' ? '0.' : val;
    expression = '';
    justEvaled = false;
    activeOp   = null;
  } else {
    if (val === '.' && current.includes('.')) return;
    if (current === '0' && val !== '.') {
      current = val;
    } else {
      if (current.length >= 16) return;
      current += val;
    }
  }
  render();
}
 
function inputOperator(op) {
  justEvaled = false;
  // If there's a pending expression, evaluate first
  if (expression && !expression.endsWith(' ')) {
    calculate(false);
    expression = `${current} ${op} `;
  } else {
    expression = `${current} ${op} `;
  }
  activeOp = op;
  lastOp   = op;
  justEvaled = false;
  current  = '0';
  render();
}
 
function calculate(finalise = true) {
  if (!expression) return;
  const parts = expression.trim().split(' ');
  if (parts.length < 2) return;
 
  const a  = parseFloat(parts[0]);
  const op = parts[1];
  const b  = parseFloat(current);
 
  if (isNaN(a) || isNaN(b)) { flashError(); return; }
 
  let result;
  switch (op) {
    case '+': result = a + b; break;
    case '-': result = a - b; break;
    case '*': result = a * b; break;
    case '/':
      if (b === 0) { flashError('÷ 0'); return; }
      result = a / b; break;
    default: return;
  }
 
  result = parseFloat(result.toPrecision(12));
 
  if (finalise) {
    const expr = `${expression}${current}`;
    addHistory(expr, result);
    expression = `${expr} =`;
    popAnim();
    activeOp   = null;
    justEvaled = true;
  }
  current = String(result);
  render();
}
 
// ── Scientific ──
function scientific(action) {
  const n = parseFloat(current);
  if (isNaN(n)) { flashError(); return; }
 
  let result, label;
  const toRad = x => x * Math.PI / 180;
 
  switch (action) {
    case 'sin':    result = Math.sin(toRad(n));       label = `sin(${n})`; break;
    case 'cos':    result = Math.cos(toRad(n));       label = `cos(${n})`; break;
    case 'tan':    result = Math.tan(toRad(n));       label = `tan(${n})`; break;
    case 'log':
      if (n <= 0) { flashError('log(≤0)'); return; }
      result = Math.log10(n); label = `log(${n})`; break;
    case 'ln':
      if (n <= 0) { flashError('ln(≤0)'); return; }
      result = Math.log(n); label = `ln(${n})`; break;
    case 'sqrt':
      if (n < 0) { flashError('√(−)'); return; }
      result = Math.sqrt(n); label = `√${n}`; break;
    case 'square': result = n * n;                    label = `${n}²`; break;
    case 'pi':     current = String(Math.PI); expression = 'π'; render(); return;
    case 'e':      current = String(Math.E);  expression = 'e'; render(); return;
    case 'percent':result = n / 100;                  label = `${n}%`; break;
    default: return;
  }
 
  result = parseFloat(result.toPrecision(12));
  addHistory(label, result);
  expression = `${label} =`;
  current    = String(result);
  justEvaled = true;
  activeOp   = null;
  popAnim();
  render();
}
 
// ── Utility ──
function clear() {
  current    = '0';
  expression = '';
  lastOp     = null;
  activeOp   = null;
  justEvaled = false;
  render();
}
 
function backspace() {
  if (justEvaled) return;
  if (current.length <= 1 || (current.length === 2 && current[0] === '-')) {
    current = '0';
  } else {
    current = current.slice(0, -1);
  }
  render();
}
 
function toggleSign() {
  if (current === '0') return;
  current = current[0] === '-' ? current.slice(1) : '-' + current;
  render();
}
 
// ── Button events ──
document.querySelectorAll('.btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const { action, value } = btn.dataset;
    if (value !== undefined) { inputNumber(value); return; }
    switch (action) {
      case '+': case '-': case '*': case '/': inputOperator(action); break;
      case '=':        calculate(); break;
      case 'clear':    clear(); break;
      case 'backspace':backspace(); break;
      case 'toggleSign': toggleSign(); break;
      default:         scientific(action);
    }
  });
});
 
// ── Keyboard ──
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  const key = e.key;
  if ('0123456789.'.includes(key)) { inputNumber(key); return; }
  if (['+','-','*','/'].includes(key)) { inputOperator(key); return; }
  if (key === 'Enter' || key === '=') { calculate(); return; }
  if (key === 'Backspace') { backspace(); return; }
  if (key === 'Escape' || key === 'c' || key === 'C') { clear(); return; }
  if (key === '%') { scientific('percent'); return; }
});
 
// ── Init ──
render();