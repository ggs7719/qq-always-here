import { describe, it, expect } from 'vitest';
import { getTimeState } from '../src/time.js';

function makeDate(hour, minute = 0) {
  return new Date(2026, 11, 14, hour, minute, 0);
}

describe('getTimeState', () => {
  it('treats 06:59 as night sleep and 07:00 as awake', () => {
    expect(getTimeState(makeDate(6, 59)).period).toBe('night');
    expect(getTimeState(makeDate(7, 0)).period).toBe('awake');
  });

  it('treats 14:00–14:59 as nap and 15:00 as awake', () => {
    expect(getTimeState(makeDate(13, 59)).period).toBe('awake');
    expect(getTimeState(makeDate(14, 0)).period).toBe('nap');
    expect(getTimeState(makeDate(14, 59)).period).toBe('nap');
    expect(getTimeState(makeDate(15, 0)).period).toBe('awake');
  });

  it('treats 22:00 onward as night sleep', () => {
    expect(getTimeState(makeDate(21, 59)).period).toBe('awake');
    expect(getTimeState(makeDate(22, 0)).period).toBe('night');
    expect(getTimeState(makeDate(23, 30)).period).toBe('night');
    expect(getTimeState(makeDate(2, 0)).period).toBe('night');
  });

  it('supports manual preview overrides', () => {
    expect(getTimeState(makeDate(10, 0), 'nap').period).toBe('nap');
    expect(getTimeState(makeDate(10, 0), 'night').period).toBe('night');
    expect(getTimeState(makeDate(23, 0), 'day').period).toBe('awake');
  });
});
