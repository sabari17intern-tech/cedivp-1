import { describe, it, expect } from 'vitest';
import { attemptsChartSvg } from './chartSvg.js';

describe('attemptsChartSvg', () => {
  it('draws axis labels for each attempt and both round legends', () => {
    const svg = attemptsChartSvg({ attempts: [1, 2], r1: [5, 7], r2: [null, 8] });
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('Attempt 1');
    expect(svg).toContain('Attempt 2');
    expect(svg).toContain('Round 1');
    expect(svg).toContain('Round 2');
    expect(svg).toContain('Marks (out of 10)');
  });

  it('shows an empty message when there are no attempts', () => {
    expect(attemptsChartSvg({ attempts: [], r1: [], r2: [] })).toContain('No attempts yet');
  });

  it('prints each value as a label', () => {
    const svg = attemptsChartSvg({ attempts: [1], r1: [6.5], r2: [null] });
    expect(svg).toContain('>6.5<');
  });
});
