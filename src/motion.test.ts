import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDrip } from './motion';

describe('useDrip', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('reveals one item per interval', () => {
    const { result } = renderHook(() => useDrip(3, 100, false));
    expect(result.current).toBe(0);
    act(() => vi.advanceTimersByTime(100));
    expect(result.current).toBe(1);
    act(() => vi.advanceTimersByTime(250));
    expect(result.current).toBe(3);
    act(() => vi.advanceTimersByTime(500));
    expect(result.current).toBe(3);
  });

  it('shows everything at once when motion is reduced', () => {
    const { result } = renderHook(() => useDrip(5, 100, true));
    expect(result.current).toBe(5);
  });

  it('starts over when the list empties', () => {
    const { result, rerender } = renderHook(({ total }) => useDrip(total, 100, false), {
      initialProps: { total: 2 },
    });
    act(() => vi.advanceTimersByTime(300));
    expect(result.current).toBe(2);
    rerender({ total: 0 });
    rerender({ total: 4 });
    expect(result.current).toBe(0);
    act(() => vi.advanceTimersByTime(100));
    expect(result.current).toBe(1);
  });
});
