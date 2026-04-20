/**
 * eventBus.js  — core/eventBus.js
 * Minimal publish/subscribe bus.
 * No changes required for stabilization — this file was already clean.
 */

var _listeners = {};

export function on(event, handler) {
  if (!_listeners[event]) _listeners[event] = [];
  _listeners[event].push(handler);
}

export function off(event, handler) {
  if (!_listeners[event]) return;
  _listeners[event] = _listeners[event].filter(h => h !== handler);
}

export function emit(event, data) {
  if (!_listeners[event]) return;
  _listeners[event].slice().forEach(h => h(data));
}

export function clear() {
  _listeners = {};
}

export const EVENTS = {
  // Navigation
  SCREEN_CHANGE:        'SCREEN_CHANGE',

  // Code execution
  CODE_RUN:             'CODE_RUN',
  CODE_STOP:            'CODE_STOP',
  CODE_LOG:             'CODE_LOG',

  // Hero actions
  HERO_DIED:            'HERO_DIED',     // { message: string }

  // Level events
  LEVEL_STARTED:        'LEVEL_STARTED', // { wi, li, levelData, worldData }
  LEVEL_WIN:            'LEVEL_WIN',     // { xp, gold, isLastLevel, title }
  GOAL_REACHED:         'GOAL_REACHED',

  // UI sync
  STATS_UPDATED:        'STATS_UPDATED', // { hp, maxHp, coins, keys, xp, gold }
  DIALOGUE:             'DIALOGUE',      // { lines: [{ face, who, text }] }
  LANG_CHANGED:         'LANG_CHANGED',

  // Reserved — not yet emitted
  LEVEL_LOSE:           'LEVEL_LOSE',
  LEVEL_RESET:          'LEVEL_RESET',
  NEXT_LEVEL:           'NEXT_LEVEL',
  GOTO_MAP:             'GOTO_MAP',
};
