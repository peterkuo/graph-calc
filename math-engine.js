'use strict';

// Safe recursive-descent math expression parser and numerical analysis engine.
// Zero eval / new Function calls so it runs cleanly under strict CSP and offline.

const GraphMath = (() => {
  const CONSTANTS = Object.freeze({
    pi: Math.PI,
    'π': Math.PI,
    tau: Math.PI * 2,
    'τ': Math.PI * 2,
    e: Math.E,
    phi: (1 + Math.sqrt(5)) / 2
  });

  const DEG = Math.PI / 180;
  const RAD = 180 / Math.PI;

  const RESERVED_WORDS = new Set([
    'x', 'y', 'r', 't', 'theta', 'θ',
    ...Object.keys(CONSTANTS)
  ]);

  const FUNCTIONS = Object.freeze({
    sin:   { arity: 1, trig: 'in' },
    cos:   { arity: 1, trig: 'in' },
    tan:   { arity: 1, trig: 'in' },
    csc:   { arity: 1, trig: 'in' },
    sec:   { arity: 1, trig: 'in' },
    cot:   { arity: 1, trig: 'in' },
    asin:  { arity: 1, trig: 'out' },
    arcsin:{ arity: 1, trig: 'out' },
    acos:  { arity: 1, trig: 'out' },
    arccos:{ arity: 1, trig: 'out' },
    atan:  { arity: 1, trig: 'out' },
    arctan:{ arity: 1, trig: 'out' },
    atan2: { arity: 2, trig: 'out' },
    sinh:  { arity: 1 },
    cosh:  { arity: 1 },
    tanh:  { arity: 1 },
    asinh: { arity: 1 },
    acosh: { arity: 1 },
    atanh: { arity: 1 },
    ln:    { arity: 1 },
    log:   { arity: 1 },
    log2:  { arity: 1 },
    exp:   { arity: 1 },
    sqrt:  { arity: 1 },
    cbrt:  { arity: 1 },
    abs:   { arity: 1 },
    floor: { arity: 1 },
    ceil:  { arity: 1 },
    round: { arity: 1 },
    sign:  { arity: 1 },
    sgn:   { arity: 1 },
    mod:   { arity: 2 },
    min:   { arity: -1 },
    max:   { arity: -1 },
    pow:   { arity: 2 },
    hypot: { arity: -1 }
  });

  function callFn(name, args, isDeg) {
    const a = args[0];
    const b = args[1];
    switch (name) {
      case 'sin': return Math.sin(isDeg ? a * DEG : a);
      case 'cos': return Math.cos(isDeg ? a * DEG : a);
      case 'tan': {
        const ang = isDeg ? a * DEG : a;
        const c = Math.cos(ang);
        if (Math.abs(c) < 1e-12) return NaN;
        return Math.sin(ang) / c;
      }
      case 'csc': {
        const s = Math.sin(isDeg ? a * DEG : a);
        return Math.abs(s) < 1e-12 ? NaN : 1 / s;
      }
      case 'sec': {
        const c = Math.cos(isDeg ? a * DEG : a);
        return Math.abs(c) < 1e-12 ? NaN : 1 / c;
      }
      case 'cot': {
        const ang = isDeg ? a * DEG : a;
        const s = Math.sin(ang);
        return Math.abs(s) < 1e-12 ? NaN : Math.cos(ang) / s;
      }
      case 'asin': case 'arcsin': return isDeg ? Math.asin(a) * RAD : Math.asin(a);
      case 'acos': case 'arccos': return isDeg ? Math.acos(a) * RAD : Math.acos(a);
      case 'atan': case 'arctan': return isDeg ? Math.atan(a) * RAD : Math.atan(a);
      case 'atan2': return isDeg ? Math.atan2(a, b) * RAD : Math.atan2(a, b);
      case 'sinh': return Math.sinh(a);
      case 'cosh': return Math.cosh(a);
      case 'tanh': return Math.tanh(a);
      case 'asinh': return Math.asinh(a);
      case 'acosh': return Math.acosh(a);
      case 'atanh': return Math.atanh(a);
      case 'ln': return Math.log(a);
      case 'log': return Math.log10(a);
      case 'log2': return Math.log2(a);
      case 'exp': return Math.exp(a);
      case 'sqrt': return Math.sqrt(a);
      case 'cbrt': return Math.cbrt(a);
      case 'abs': return Math.abs(a);
      case 'floor': return Math.floor(a);
      case 'ceil': return Math.ceil(a);
      case 'round': return Math.round(a);
      case 'sign': case 'sgn': return Math.sign(a);
      case 'mod': return b === 0 ? NaN : ((a % b) + b) % b;
      case 'min': return Math.min(...args);
      case 'max': return Math.max(...args);
      case 'pow': return Math.pow(a, b);
      case 'hypot': return Math.hypot(...args);
      default: return NaN;
    }
  }

  function normalizeInput(raw) {
    return String(raw ?? '')
      .replace(/[\u2212\u2013\u2014]/g, '-')
      .replace(/[\u00d7\u00b7\u22c5]/g, '*')
      .replace(/\u00f7/g, '/')
      .replace(/\u00b2/g, '^2')
      .replace(/\u00b3/g, '^3')
      .replace(/\u221a/g, 'sqrt')
      .replace(/\u2264/g, '<=')
      .replace(/\u2265/g, '>=')
      .replace(/[\uff08]/g, '(')
      .replace(/[\uff09]/g, ')')
      .replace(/[\uff0c]/g, ',')
      .replace(/[\uff1d]/g, '=')
      .replace(/[\uff0b]/g, '+')
      .replace(/[\uff0d]/g, '-')
      .trim();
  }

  function tokenize(expr) {
    const tokens = [];
    let i = 0;
    const n = expr.length;
    while (i < n) {
      const ch = expr[i];
      if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') { i++; continue; }
      if ((ch >= '0' && ch <= '9') || (ch === '.' && i + 1 < n && expr[i + 1] >= '0' && expr[i + 1] <= '9')) {
        let start = i;
        while (i < n && expr[i] >= '0' && expr[i] <= '9') i++;
        if (i < n && expr[i] === '.') {
          i++;
          while (i < n && expr[i] >= '0' && expr[i] <= '9') i++;
        }
        if (i < n && (expr[i] === 'e' || expr[i] === 'E') &&
            ((expr[i + 1] >= '0' && expr[i + 1] <= '9') ||
             ((expr[i + 1] === '+' || expr[i + 1] === '-') && expr[i + 2] >= '0' && expr[i + 2] <= '9'))) {
          i++;
          if (expr[i] === '+' || expr[i] === '-') i++;
          while (i < n && expr[i] >= '0' && expr[i] <= '9') i++;
        }
        const value = Number(expr.slice(start, i));
        if (!Number.isFinite(value)) return { error: 'errInvalidNum', detail: expr.slice(start, i) };
        tokens.push({ type: 'num', value });
        continue;
      }
      if (ch === 'π' || ch === 'τ' || ch === 'θ') {
        tokens.push({ type: 'id', value: ch === 'θ' ? 'theta' : ch });
        i++;
        continue;
      }
      if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_') {
        let start = i;
        while (i < n && ((expr[i] >= 'a' && expr[i] <= 'z') || (expr[i] >= 'A' && expr[i] <= 'Z') ||
               (expr[i] >= '0' && expr[i] <= '9') || expr[i] === '_')) i++;
        const raw = expr.slice(start, i);
        const low = raw.toLowerCase();
        // Keep known functions/constants/theta intact; split glued single-letter vars like "ax" or "bx"
        if (Object.hasOwn(FUNCTIONS, low) || Object.hasOwn(CONSTANTS, low) || low === 'theta') {
          tokens.push({ type: 'id', value: low });
        } else if (raw.length > 1) {
          // Check if it ends with a known function like "ax" vs "asin" (already caught above)
          let pos = 0;
          while (pos < raw.length) {
            const rest = raw.slice(pos).toLowerCase();
            const fnMatch = Object.keys(FUNCTIONS).find(k => k.length > 1 && rest.startsWith(k) && (pos + k.length === raw.length));
            if (fnMatch) {
              tokens.push({ type: 'id', value: fnMatch });
              pos += fnMatch.length;
            } else {
              const chLow = raw[pos].toLowerCase();
              tokens.push({ type: 'id', value: chLow });
              pos++;
            }
          }
        } else {
          tokens.push({ type: 'id', value: low });
        }
        continue;
      }
      if ('+-*/^(),|'.includes(ch)) {
        tokens.push({ type: 'op', value: ch });
        i++;
        continue;
      }
      return { error: 'errUnexpectedChar', detail: ch };
    }
    return { tokens: insertImplicitMul(tokens) };
  }

  function isFnToken(tok) {
    return tok && tok.type === 'id' && Object.hasOwn(FUNCTIONS, tok.value);
  }

  function endsAtom(tok) {
    if (!tok) return false;
    if (tok.type === 'num') return true;
    if (tok.type === 'id') return !Object.hasOwn(FUNCTIONS, tok.value);
    return tok.type === 'op' && tok.value === ')';
  }

  function startsAtom(tok) {
    if (!tok) return false;
    if (tok.type === 'num' || tok.type === 'id') return true;
    return tok.type === 'op' && tok.value === '(';
  }

  function insertImplicitMul(raw) {
    const out = [];
    for (let i = 0; i < raw.length; i++) {
      const prev = out[out.length - 1];
      const cur = raw[i];
      if (prev && endsAtom(prev) && startsAtom(cur)) {
        out.push({ type: 'op', value: '*' });
      }
      // Handle absolute value bars |...| only cleanly via toggle flag in parser instead of guessing
      out.push(cur);
    }
    return out;
  }

  function parseExpression(raw) {
    const expr = normalizeInput(raw);
    if (!expr) return { error: 'errEmpty' };
    if (expr.includes('|')) {
      // Rewrite balanced simple |...| pairs to abs(...)
      let rewritten = '';
      let open = false;
      for (let i = 0; i < expr.length; i++) {
        if (expr[i] === '|') {
          rewritten += open ? ')' : 'abs(';
          open = !open;
        } else {
          rewritten += expr[i];
        }
      }
      if (open) return { error: 'errParen' };
      return parseExpression(rewritten);
    }
    const lex = tokenize(expr);
    if (lex.error) return lex;
    const tokens = lex.tokens;
    if (!tokens.length) return { error: 'errEmpty' };

    let pos = 0;
    const vars = new Set();
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseAdd() {
      let node = parseMul();
      while (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseMul();
        node = { type: 'bin', op, left: node, right };
      }
      return node;
    }

    function parseMul() {
      let node = parseUnary();
      while (peek()?.type === 'op' && (peek().value === '*' || peek().value === '/')) {
        const op = consume().value;
        const right = parseUnary();
        node = { type: 'bin', op, left: node, right };
      }
      return node;
    }

    function parseUnary() {
      if (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const arg = parseUnary();
        return op === '-' ? { type: 'neg', arg } : arg;
      }
      return parsePower();
    }

    function parsePower() {
      let base = parsePrimary();
      if (peek()?.type === 'op' && peek().value === '^') {
        consume();
        const exp = parseUnary();
        return { type: 'bin', op: '^', left: base, right: exp };
      }
      return base;
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw { error: 'errSyntax' };
      if (tok.type === 'num') {
        consume();
        return { type: 'num', value: tok.value };
      }
      if (tok.type === 'op' && tok.value === '(') {
        consume();
        const inner = parseAdd();
        if (!(peek()?.type === 'op' && peek().value === ')')) throw { error: 'errParen' };
        consume();
        return inner;
      }
      if (tok.type === 'id') {
        consume();
        if (Object.hasOwn(FUNCTIONS, tok.value)) {
          const spec = FUNCTIONS[tok.value];
          let args = [];
          if (peek()?.type === 'op' && peek().value === '(') {
            consume();
            if (!(peek()?.type === 'op' && peek().value === ')')) {
              args.push(parseAdd());
              while (peek()?.type === 'op' && peek().value === ',') {
                consume();
                args.push(parseAdd());
              }
            }
            if (!(peek()?.type === 'op' && peek().value === ')')) throw { error: 'errParen' };
            consume();
          } else if (spec.arity === 1 && (peek()?.type === 'num' || peek()?.type === 'id')) {
            // Allow shorthand like "sin x" or "sqrt 2"
            args.push(parsePrimary());
          } else {
            throw { error: 'errFnArgs', detail: tok.value };
          }
          if (spec.arity >= 0 && args.length !== spec.arity) {
            throw { error: 'errFnArgs', detail: tok.value };
          }
          if (spec.arity === -1 && args.length === 0) {
            throw { error: 'errFnArgs', detail: tok.value };
          }
          return { type: 'call', name: tok.value, args };
        }
        if (Object.hasOwn(CONSTANTS, tok.value)) {
          return { type: 'num', value: CONSTANTS[tok.value] };
        }
        vars.add(tok.value);
        return { type: 'var', name: tok.value };
      }
      throw { error: 'errSyntax', detail: tok.value };
    }

    try {
      const ast = parseAdd();
      if (pos < tokens.length) throw { error: 'errSyntax', detail: tokens[pos].value };
      return { ast, vars: [...vars], normalized: expr };
    } catch (err) {
      return err && err.error ? err : { error: 'errSyntax' };
    }
  }

  function evalAST(node, scope, isDeg) {
    switch (node.type) {
      case 'num': return node.value;
      case 'var': return Object.hasOwn(scope, node.name) ? scope[node.name] : NaN;
      case 'neg': return -evalAST(node.arg, scope, isDeg);
      case 'bin': {
        const l = evalAST(node.left, scope, isDeg);
        const r = evalAST(node.right, scope, isDeg);
        switch (node.op) {
          case '+': return l + r;
          case '-': return l - r;
          case '*': return l * r;
          case '/': return r === 0 ? NaN : l / r;
          case '^': return Math.pow(l, r);
        }
      }
      case 'call': {
        const vals = new Array(node.args.length);
        for (let i = 0; i < node.args.length; i++) vals[i] = evalAST(node.args[i], scope, isDeg);
        return callFn(node.name, vals, isDeg);
      }
    }
    return NaN;
  }

  // Split a top-level comma (not inside parentheses) for parametric expressions (x(t), y(t)).
  function splitTopLevelComma(str) {
    let depth = 0;
    const parts = [];
    let start = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === '(') depth++;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if (ch === ',' && depth === 0) {
        parts.push(str.slice(start, i).trim());
        start = i + 1;
      }
    }
    parts.push(str.slice(start).trim());
    return parts;
  }

  function compileEntry(rawInput) {
    const cleaned = normalizeInput(rawInput);
    if (!cleaned) return { kind: 'empty', error: null, params: [] };

    // 1. Check parametric form: (x(t), y(t)) or x(t), y(t)
    let paraCandidate = cleaned;
    if (paraCandidate.startsWith('(') && paraCandidate.endsWith(')')) {
      let depth = 0;
      let wrapsWhole = true;
      for (let i = 0; i < paraCandidate.length - 1; i++) {
        if (paraCandidate[i] === '(') depth++;
        else if (paraCandidate[i] === ')') {
          depth--;
          if (depth === 0) { wrapsWhole = false; break; }
        }
      }
      if (wrapsWhole) paraCandidate = paraCandidate.slice(1, -1).trim();
    }
    const commaParts = splitTopLevelComma(paraCandidate);
    if (commaParts.length === 2 && !cleaned.includes('=')) {
      const px = parseExpression(commaParts[0]);
      const py = parseExpression(commaParts[1]);
      if (px.error) return { kind: 'parametric', error: px.error, detail: px.detail, params: [] };
      if (py.error) return { kind: 'parametric', error: py.error, detail: py.detail, params: [] };
      const allVars = [...new Set([...px.vars, ...py.vars])];
      const params = allVars.filter(v => !['t', 'theta', 'x', 'y', 'r'].includes(v));
      return {
        kind: 'parametric',
        error: null,
        params,
        evalPair(t, scope, isDeg) {
          scope.t = t;
          scope.theta = t;
          return [evalAST(px.ast, scope, isDeg), evalAST(py.ast, scope, isDeg)];
        }
      };
    }

    // 2. Assignment forms: y = ..., f(x) = ..., r = ..., or slider a = 1.5
    const eqIdx = cleaned.indexOf('=');
    if (eqIdx !== -1 && cleaned.indexOf('=', eqIdx + 1) === -1) {
      const lhs = cleaned.slice(0, eqIdx).trim().toLowerCase();
      const rhs = cleaned.slice(eqIdx + 1).trim();
      if (!rhs) return { kind: 'explicit', error: 'errSyntax', params: [] };

      if (lhs === 'r' || lhs === 'r(theta)' || lhs === 'r(θ)' || lhs === 'r(t)') {
        const pr = parseExpression(rhs);
        if (pr.error) return { kind: 'polar', error: pr.error, detail: pr.detail, params: [] };
        const params = pr.vars.filter(v => !['theta', 't', 'x', 'y', 'r'].includes(v));
        return {
          kind: 'polar',
          error: null,
          params,
          evalAt(theta, scope, isDeg) {
            scope.theta = theta;
            scope.t = theta;
            return evalAST(pr.ast, scope, isDeg);
          }
        };
      }

      if (lhs === 'y' || /^[a-z]\(x\)$/.test(lhs)) {
        const py = parseExpression(rhs);
        if (py.error) return { kind: 'explicit', error: py.error, detail: py.detail, params: [] };
        const params = py.vars.filter(v => v !== 'x');
        return {
          kind: 'explicit',
          error: null,
          params,
          label: lhs === 'y' ? 'y' : lhs,
          evalAt(x, scope, isDeg) {
            scope.x = x;
            return evalAST(py.ast, scope, isDeg);
          }
        };
      }

      if (/^[a-z]$/.test(lhs) && !RESERVED_WORDS.has(lhs)) {
        const pv = parseExpression(rhs);
        if (pv.error) return { kind: 'slider', error: pv.error, detail: pv.detail, name: lhs, params: [] };
        const deps = pv.vars.filter(v => v !== lhs);
        if (pv.vars.includes(lhs)) return { kind: 'slider', error: 'errSelfRef', name: lhs, params: [] };
        return {
          kind: 'slider',
          error: null,
          name: lhs,
          params: deps,
          evalValue(scope, isDeg) {
            return evalAST(pv.ast, scope, isDeg);
          }
        };
      }

      return { kind: 'explicit', error: 'errLHS', detail: lhs, params: [] };
    }

    if (eqIdx !== -1) {
      return { kind: 'explicit', error: 'errSyntax', params: [] };
    }

    // 3. Bare expression: check if theta appears without x -> treat as polar convenience?
    // Keep predictable: bare expressions default to explicit y = f(x) unless only theta is present
    const parsed = parseExpression(cleaned);
    if (parsed.error) return { kind: 'explicit', error: parsed.error, detail: parsed.detail, params: [] };
    if (parsed.vars.includes('theta') && !parsed.vars.includes('x')) {
      const params = parsed.vars.filter(v => !['theta', 't', 'x', 'y', 'r'].includes(v));
      return {
        kind: 'polar',
        error: null,
        params,
        evalAt(theta, scope, isDeg) {
          scope.theta = theta;
          scope.t = theta;
          return evalAST(parsed.ast, scope, isDeg);
        }
      };
    }
    const params = parsed.vars.filter(v => v !== 'x');
    return {
      kind: 'explicit',
      error: null,
      params,
      label: 'y',
      evalAt(x, scope, isDeg) {
        scope.x = x;
        return evalAST(parsed.ast, scope, isDeg);
      }
    };
  }

  // Numerical derivative using central difference with Richardson extrapolation.
  function derivative(evalFn, x, scope, isDeg, span = 1) {
    const h = Math.max(1e-6, Math.min(1e-3, Math.abs(span) * 1e-4));
    const fm2 = evalFn(x - 2 * h, scope, isDeg);
    const fm1 = evalFn(x - h, scope, isDeg);
    const fp1 = evalFn(x + h, scope, isDeg);
    const fp2 = evalFn(x + 2 * h, scope, isDeg);
    if ([fm2, fm1, fp1, fp2].every(Number.isFinite)) {
      return (fm2 - 8 * fm1 + 8 * fp1 - fp2) / (12 * h);
    }
    if (Number.isFinite(fm1) && Number.isFinite(fp1)) {
      return (fp1 - fm1) / (2 * h);
    }
    return NaN;
  }

  // Robust bisection root finder on bracket [a, b] where f(a)*f(b) <= 0.
  function bisect(f, a, b, fa, fb, maxIter = 52) {
    if (!Number.isFinite(fa) || !Number.isFinite(fb)) return null;
    if (Math.abs(fa) < 1e-11) return a;
    if (Math.abs(fb) < 1e-11) return b;
    let lo = a, hi = b, flo = fa, fhi = fb;
    if (flo * fhi > 0) return null;
    for (let i = 0; i < maxIter; i++) {
      const mid = (lo + hi) * 0.5;
      const fm = f(mid);
      if (!Number.isFinite(fm)) return null;
      if (Math.abs(fm) < 1e-11 || Math.abs(hi - lo) < 1e-10) {
        // Reject jump discontinuities (poles like 1/x or tan(x))
        if (Math.abs(fm) > 1e-3) return null;
        return mid;
      }
      if ((flo < 0 && fm < 0) || (flo > 0 && fm > 0)) {
        lo = mid; flo = fm;
      } else {
        hi = mid; fhi = fm;
      }
    }
    const mid = (lo + hi) * 0.5;
    const fm = f(mid);
    return Number.isFinite(fm) && Math.abs(fm) < 1e-3 ? mid : null;
  }

  function dedupePoints(points, xTol, yTol) {
    const out = [];
    for (const p of points) {
      if (!out.some(q => Math.abs(q.x - p.x) < xTol && Math.abs(q.y - p.y) < yTol)) {
        out.push(p);
      }
    }
    return out;
  }

  function findRoots(evalFn, xMin, xMax, scope, isDeg, samples = 360) {
    if (!(xMax > xMin)) return [];
    const f = x => evalFn(x, scope, isDeg);
    const step = (xMax - xMin) / samples;
    const pts = [];
    let px = xMin;
    let py = f(px);
    for (let i = 1; i <= samples; i++) {
      const x = xMin + step * i;
      const y = f(x);
      if (Number.isFinite(py) && Number.isFinite(y)) {
        if (py === 0) {
          pts.push({ x: px, y: 0, kind: 'root' });
        } else if ((py < 0 && y > 0) || (py > 0 && y < 0)) {
          const rx = bisect(f, px, x, py, y);
          if (rx !== null) {
            const ry = f(rx);
            if (Number.isFinite(ry) && Math.abs(ry) < 1e-3) {
              pts.push({ x: rx, y: 0, kind: 'root' });
            }
          }
        }
      }
      px = x; py = y;
    }
    return dedupePoints(pts, (xMax - xMin) * 1e-4, 1e-4).slice(0, 40);
  }

  function findExtrema(evalFn, xMin, xMax, ySpan, scope, isDeg, samples = 240) {
    if (!(xMax > xMin)) return [];
    const df = x => derivative(evalFn, x, scope, isDeg, xMax - xMin);
    const step = (xMax - xMin) / samples;
    const pts = [];
    let px = xMin;
    let pd = df(px);
    for (let i = 1; i <= samples; i++) {
      const x = xMin + step * i;
      const d = df(x);
      if (Number.isFinite(pd) && Number.isFinite(d) && ((pd < 0 && d > 0) || (pd > 0 && d < 0))) {
        const rx = bisect(df, px, x, pd, d, 40);
        if (rx !== null) {
          const y = evalFn(rx, scope, isDeg);
          const dLeft = df(rx - step * 0.05);
          const dRight = df(rx + step * 0.05);
          if (Number.isFinite(y) && Number.isFinite(dLeft) && Number.isFinite(dRight) &&
              Math.sign(dLeft) !== Math.sign(dRight) &&
              Math.abs(y - evalFn(rx + step * 0.25, scope, isDeg)) < ySpan * 2) {
            pts.push({ x: rx, y, kind: 'extrema' });
          }
        }
      }
      px = x; pd = d;
    }
    return dedupePoints(pts, (xMax - xMin) * 1e-3, ySpan * 1e-3).slice(0, 24);
  }

  function findIntersections(evalA, evalB, xMin, xMax, yMin, yMax, scope, isDeg, samples = 360) {
    if (!(xMax > xMin)) return [];
    const diff = x => evalA(x, scope, isDeg) - evalB(x, scope, isDeg);
    const step = (xMax - xMin) / samples;
    const pts = [];
    const ySpan = Math.max(1e-6, yMax - yMin);
    let px = xMin;
    let pd = diff(px);
    for (let i = 1; i <= samples; i++) {
      const x = xMin + step * i;
      const d = diff(x);
      if (Number.isFinite(pd) && Number.isFinite(d)) {
        if (Math.abs(pd) < 1e-10) {
          const y = evalA(px, scope, isDeg);
          if (Number.isFinite(y) && y >= yMin - ySpan * 0.2 && y <= yMax + ySpan * 0.2) {
            pts.push({ x: px, y, kind: 'intersection' });
          }
        } else if ((pd < 0 && d > 0) || (pd > 0 && d < 0)) {
          const rx = bisect(diff, px, x, pd, d);
          if (rx !== null) {
            const ya = evalA(rx, scope, isDeg);
            const yb = evalB(rx, scope, isDeg);
            if (Number.isFinite(ya) && Number.isFinite(yb) &&
                Math.abs(ya - yb) < Math.max(1e-3, ySpan * 1e-4) &&
                ya >= yMin - ySpan * 0.2 && ya <= yMax + ySpan * 0.2) {
              pts.push({ x: rx, y: (ya + yb) * 0.5, kind: 'intersection' });
            }
          }
        }
      }
      px = x; pd = d;
    }
    return dedupePoints(pts, (xMax - xMin) * 1e-3, ySpan * 1e-3).slice(0, 30);
  }

  // Adaptive Simpson quadrature with depth limit for fast, accurate definite integrals.
  function simpson(f, a, b) {
    const m = (a + b) * 0.5;
    const fa = f(a), fm = f(m), fb = f(b);
    if (!Number.isFinite(fa) || !Number.isFinite(fm) || !Number.isFinite(fb)) return NaN;
    return ((b - a) / 6) * (fa + 4 * fm + fb);
  }

  function adaptiveSimpson(f, a, b, eps, whole, depth) {
    const m = (a + b) * 0.5;
    const left = simpson(f, a, m);
    const right = simpson(f, m, b);
    if (!Number.isFinite(left) || !Number.isFinite(right)) return NaN;
    const delta = left + right - whole;
    if (Math.abs(delta) <= 15 * eps) {
      return left + right + delta / 15;
    }
    if (depth <= 0 || m === a || m === b) return NaN;
    return (
      adaptiveSimpson(f, a, m, eps * 0.5, left, depth - 1) +
      adaptiveSimpson(f, m, b, eps * 0.5, right, depth - 1)
    );
  }

  function integralResult(f, a, b) {
    const unresolved = { converged: false, value: NaN };
    if (!Number.isFinite(a) || !Number.isFinite(b)) return unresolved;
    if (a === b) return Number.isFinite(f(a)) ? { converged: true, value: 0 } : unresolved;
    const lo = Math.min(a, b), hi = Math.max(a, b);
    if (!Number.isFinite(hi - lo)) return unresolved;
    // Each segment must converge independently. Never average across a pole
    // or silently replace a non-finite endpoint by nearby finite samples.
    const bounds = lo < 0 && hi > 0 ? [lo, 0, hi] : [lo, hi];
    let budget = 50000;
    const sample = x => --budget < 0 ? NaN : f(x);
    let total = 0;
    for (let side = 1; side < bounds.length; side++) {
      const start = bounds[side - 1], end = bounds[side];
      let left = start;
      for (let i = 1; i <= 16; i++) {
        const right = i === 16 ? end : start + (end - start) * (i / 16);
        const whole = simpson(sample, left, right);
        if (!Number.isFinite(whole)) return unresolved;
        const part = adaptiveSimpson(sample, left, right, 1e-8, whole, 24);
        if (!Number.isFinite(part)) return unresolved;
        total += part;
        left = right;
      }
    }
    return Number.isFinite(total) ? { converged: true, value: a > b ? -total : total } : unresolved;
  }

  function integrate(f, a, b) {
    return integralResult(f, a, b).value;
  }

  function formatNumber(n, maxDecimals = 4) {
    if (!Number.isFinite(n)) return '—';
    const clean = Math.abs(n) < 1e-10 ? 0 : n;
    if (Math.abs(clean) >= 1e7 || (clean !== 0 && Math.abs(clean) < 1e-4)) {
      return clean.toExponential(3).replace(/\.?0+e/, 'e');
    }
    return Number(clean.toFixed(maxDecimals)).toString();
  }

  // Safe URL hash encoding (compact JSON -> base64url, no external data).
  function encodeStateHash(payload) {
    try {
      const json = JSON.stringify(payload);
      const bytes = new TextEncoder().encode(json);
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      return '#g=' + b64;
    } catch {
      return '';
    }
  }

  function decodeStateHash(hashStr) {
    try {
      if (!hashStr || !hashStr.includes('g=')) return null;
      const m = hashStr.match(/(?:^#|&)g=([A-Za-z0-9_-]+)/);
      if (!m || m[1].length > 16000) return null;
      const b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
      const pad = b64 + '==='.slice((b64.length + 3) % 4);
      const bin = atob(pad);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const data = JSON.parse(new TextDecoder().decode(bytes));
      if (!data || typeof data !== 'object' || !Array.isArray(data.e)) return null;
      return data;
    } catch {
      return null;
    }
  }

  return Object.freeze({
    normalizeInput,
    compileEntry,
    derivative,
    findRoots,
    findExtrema,
    findIntersections,
    integrate, integralResult,
    formatNumber,
    encodeStateHash,
    decodeStateHash,
    RESERVED_WORDS
  });
})();

if (typeof module !== 'undefined') module.exports = GraphMath;
