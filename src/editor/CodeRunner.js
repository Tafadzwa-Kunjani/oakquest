/**
 * CodeRunner.js  — editor/CodeRunner.js
 * Pattern-based parser for OakQuest hero commands.
 * Pure function — no side effects, no imports.
 *
 * INPUT  : raw Java-like source string
 * OUTPUT : Action[]
 *
 * STABILIZATION CHANGES:
 *  - File was CodeRunner.js (capital C and R) — kept as-is
 *  - No logic changes; was already clean
 */

// ─── Strip comments ───────────────────────────────────────────────────────────
function stripComments(code) {
  return code
    .replace(/\/\/[^\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');
}

// ─── Extract main() body ──────────────────────────────────────────────────────
function extractMain(code) {
  const m = code.match(/public\s+static\s+void\s+main\s*\([^)]*\)\s*\{([\s\S]*)\}/);
  return m ? m[1] : code;
}

// ─── Condition parser ─────────────────────────────────────────────────────────
function parseCondition(src) {
  src = src.trim();
  const negated = src.startsWith('!');
  if (negated) src = src.slice(1).trim();
  if (src.startsWith('(') && src.endsWith(')')) src = src.slice(1, -1).trim();

  let cond = null;
  const m = src.match(/^hero\.(\w+)\(("([^"]*)")?\)$/);
  if (m) {
    const fn  = m[1];
    const arg = m[3] || null;
    if (fn === 'canMoveRight')  cond = { type: 'CAN_MOVE', dir: 'right' };
    else if (fn === 'canMoveLeft')   cond = { type: 'CAN_MOVE', dir: 'left' };
    else if (fn === 'canMoveUp')     cond = { type: 'CAN_MOVE', dir: 'up' };
    else if (fn === 'canMoveDown')   cond = { type: 'CAN_MOVE', dir: 'down' };
    else if (fn === 'enemyAhead')    cond = { type: 'ENEMY_AHEAD', dir: arg || 'right' };
    else if (fn === 'isDangerous')   cond = { type: 'IS_DANGEROUS', dir: arg || 'right' };
    else if (fn === 'onItem')        cond = { type: 'ON_ITEM', item: arg };
    else if (fn === 'hasKey')        cond = { type: 'HAS_KEY' };
    else cond = { type: 'UNKNOWN_COND', raw: src };
  } else {
    cond = { type: 'UNKNOWN_COND', raw: src };
  }

  return negated ? { type: 'NOT', condition: cond } : cond;
}

// ─── Statement parser ─────────────────────────────────────────────────────────
function parseStatement(stmt) {
  stmt = stmt.trim().replace(/;$/, '').trim();
  if (!stmt) return null;

  if (stmt === 'hero.moveRight()')  return { type: 'MOVE_RIGHT' };
  if (stmt === 'hero.moveLeft()')   return { type: 'MOVE_LEFT' };
  if (stmt === 'hero.moveUp()')     return { type: 'MOVE_UP' };
  if (stmt === 'hero.moveDown()')   return { type: 'MOVE_DOWN' };
  if (stmt === 'hero.collect()')    return { type: 'COLLECT' };

  let m;
  m = stmt.match(/^hero\.attack\("([^"]*)"\)$/);
  if (m) return { type: 'ATTACK', dir: m[1] };
  if (stmt === 'hero.attack()') return { type: 'ATTACK', dir: 'right' };

  m = stmt.match(/^hero\.say\("([^"]*)"\)$/);
  if (m) return { type: 'SAY', value: m[1] };

  m = stmt.match(/^System\.out\.println\("([^"]*)"\)$/);
  if (m) return { type: 'SAY', value: m[1] };

  return { type: 'UNKNOWN_STMT', raw: stmt };
}

// ─── Block extractor ──────────────────────────────────────────────────────────
function extractBlock(src, openBrace) {
  let depth = 1;
  let i = openBrace + 1;
  while (i < src.length && depth > 0) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') depth--;
    i++;
  }
  return src.slice(openBrace + 1, i - 1);
}

// ─── Recursive statement list parser ─────────────────────────────────────────
function parseStatements(src) {
  const actions = [];
  src = src.trim();

  let i = 0;
  while (i < src.length) {
    // Skip whitespace
    if (/\s/.test(src[i])) { i++; continue; }

    // for loop
    if (src.startsWith('for', i)) {
      const parenOpen  = src.indexOf('(', i);
      const parenClose = _matchParen(src, parenOpen);
      const header     = src.slice(parenOpen + 1, parenClose);
      const brace      = src.indexOf('{', parenClose);
      if (brace < 0) { i = parenClose + 1; continue; }
      const body = extractBlock(src, brace);

      const hm = header.match(/int\s+(\w+)\s*=\s*(\d+)\s*;\s*\1\s*([<>]=?)\s*(\d+)\s*;\s*\1\+\+/);
      if (hm) {
        actions.push({
          type: 'FOR',
          var:        hm[1],
          from:       parseInt(hm[2]),
          comparator: hm[3],
          to:         parseInt(hm[4]),
          body:       parseStatements(body),
        });
      }
      i = src.indexOf('}', brace) + 1;
      if (i === 0) break;
      continue;
    }

    // while loop
    if (src.startsWith('while', i)) {
      const parenOpen  = src.indexOf('(', i);
      const parenClose = _matchParen(src, parenOpen);
      const condSrc    = src.slice(parenOpen + 1, parenClose);
      const brace      = src.indexOf('{', parenClose);
      if (brace < 0) { i = parenClose + 1; continue; }
      const body = extractBlock(src, brace);

      actions.push({
        type:      'WHILE',
        condition: parseCondition(condSrc),
        body:      parseStatements(body),
      });
      i = src.indexOf('}', brace) + 1;
      if (i === 0) break;
      continue;
    }

    // if / else if / else
    if (src.startsWith('if', i) && !src.startsWith('ifdef', i)) {
      const parenOpen  = src.indexOf('(', i);
      const parenClose = _matchParen(src, parenOpen);
      const condSrc    = src.slice(parenOpen + 1, parenClose);
      const afterParen = src.slice(parenClose + 1).trimStart();
      let body = '';
      let afterBody = parenClose + 1;

      if (afterParen.startsWith('{')) {
        const brace = src.indexOf('{', parenClose);
        body = extractBlock(src, brace);
        afterBody = src.indexOf('}', brace) + 1;
      } else {
        // No-brace single-statement body
        const semi = src.indexOf(';', parenClose);
        body = src.slice(parenClose + 1, semi + 1);
        afterBody = semi + 1;
      }

      const ifAction = {
        type:      'IF',
        condition: parseCondition(condSrc),
        body:      parseStatements(body),
        elseBody:  [],
      };

      // Check for else
      const rest = src.slice(afterBody).trimStart();
      if (rest.startsWith('else')) {
        const elseIdx = src.indexOf('else', afterBody);
        const afterElse = src.slice(elseIdx + 4).trimStart();
        let elseBodyStr = '';
        let afterElseBody;
        if (afterElse.startsWith('if')) {
          // else if — recurse by treating as separate if
          const subSrc = src.slice(elseIdx + 4 + (src.slice(elseIdx+4).length - afterElse.length));
          elseBodyStr = afterElse;
          ifAction.elseBody = parseStatements(elseBodyStr);
          afterElseBody = src.length; // consumed
        } else if (afterElse.startsWith('{')) {
          const elseBrace = src.indexOf('{', elseIdx + 4);
          elseBodyStr = extractBlock(src, elseBrace);
          afterElseBody = src.indexOf('}', elseBrace) + 1;
          ifAction.elseBody = parseStatements(elseBodyStr);
        } else {
          const elseSemi = src.indexOf(';', elseIdx + 4);
          elseBodyStr = src.slice(elseIdx + 4, elseSemi + 1);
          afterElseBody = elseSemi + 1;
          ifAction.elseBody = parseStatements(elseBodyStr);
        }
        i = afterElseBody;
      } else {
        i = afterBody;
      }

      actions.push(ifAction);
      continue;
    }

    // Simple statement — find semicolon
    const semi = src.indexOf(';', i);
    if (semi < 0) break;
    const stmt = src.slice(i, semi);
    const action = parseStatement(stmt);
    if (action) actions.push(action);
    i = semi + 1;
  }

  return actions;
}

function _matchParen(src, open) {
  let depth = 1;
  let i = open + 1;
  while (i < src.length && depth > 0) {
    if (src[i] === '(') depth++;
    else if (src[i] === ')') depth--;
    i++;
  }
  return i - 1;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Parse Java-like source into Action[].
 * @param {string} code
 * @returns {Action[]}
 */
export function parse(code) {
  if (!code || !code.trim()) return [];
  let src = stripComments(code);
  src = extractMain(src);
  return parseStatements(src);
}
