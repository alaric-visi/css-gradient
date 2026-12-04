import { describe, expect, it } from 'vitest';
import { createDefaultState } from './model';
import { COALESCE_MS, createHistory, HISTORY_LIMIT, historyReducer } from './history';

const start = () => createHistory(createDefaultState());

describe('historyReducer', () => {
  it('undoes and redoes', () => {
    let h = start();
    h = historyReducer(h, { type: 'apply', action: { type: 'setStyle', style: 'radial' }, at: 0 });
    h = historyReducer(h, { type: 'apply', action: { type: 'setStyle', style: 'conic' }, at: 10 });
    expect(h.present.style).toBe('conic');
    h = historyReducer(h, { type: 'undo' });
    expect(h.present.style).toBe('radial');
    h = historyReducer(h, { type: 'undo' });
    expect(h.present.style).toBe('linear');
    expect(historyReducer(h, { type: 'undo' })).toBe(h);
    h = historyReducer(h, { type: 'redo' });
    expect(h.present.style).toBe('radial');
  });

  it('clears redo after a new change', () => {
    let h = start();
    h = historyReducer(h, { type: 'apply', action: { type: 'setStyle', style: 'radial' }, at: 0 });
    h = historyReducer(h, { type: 'undo' });
    h = historyReducer(h, { type: 'apply', action: { type: 'setFormat', format: 'rgba' }, at: 5 });
    expect(h.future).toHaveLength(0);
  });

  it('merges rapid edits to the same stop into one step', () => {
    let h = start();
    const id = h.present.stops[0].id;
    for (let i = 0; i < 10; i++) {
      const colour = `#0000${(i * 10).toString(16).padStart(2, '0')}`;
      h = historyReducer(h, {
        type: 'apply',
        action: { type: 'setStopColour', id, colour },
        at: i * 50,
      });
    }
    expect(h.past).toHaveLength(1);
    h = historyReducer(h, {
      type: 'apply',
      action: { type: 'setStopColour', id, colour: '#FFFFFF' },
      at: 450 + COALESCE_MS + 1,
    });
    expect(h.past).toHaveLength(2);
  });

  it('ignores no-op actions and caps history', () => {
    let h = start();
    expect(
      historyReducer(h, { type: 'apply', action: { type: 'setStyle', style: 'linear' }, at: 0 }),
    ).toBe(h);
    for (let i = 0; i < HISTORY_LIMIT + 20; i++) {
      h = historyReducer(h, { type: 'apply', action: { type: 'randomiseAll' }, at: i });
    }
    expect(h.past).toHaveLength(HISTORY_LIMIT);
  });
});
