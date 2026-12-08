import { describe, expect, it } from 'vitest';
import {
  parseFilterState,
  serializeFilterState,
} from '../../src/lib/url-state';

describe('URL state', () => {
  it('round-trips shareable filters', () => {
    const state = parseFilterState(
      '?q=rust&firstTime=1&year=2026&technology=Rust&sort=projects',
    );
    expect(state.query).toBe('rust');
    expect(state.firstTime).toBe(true);
    expect(state.years).toEqual([2026]);
    expect(parseFilterState(serializeFilterState(state))).toEqual(state);
  });

  it('recovers from malformed and outdated values', () => {
    const state = parseFilterState(
      '?filters=%7Bnot-json%7D&year=hello&year=1890&sort=unknown',
    );
    expect(state.years).toEqual([]);
    expect(state.sort).toBe('recent');
  });

  it('preserves exact tag punctuation and repeated filters', () => {
    const state = parseFilterState(
      '?year=2026,2025&technology=C%2B%2B&technology=c%2B%2B&topic=AI%2C',
    );
    expect(state.years).toEqual([2026, 2025]);
    expect(state.technologies).toEqual(['C++', 'c++']);
    expect(state.topics).toEqual(['AI,']);
    expect(parseFilterState(serializeFilterState(state))).toEqual(state);
  });
});
