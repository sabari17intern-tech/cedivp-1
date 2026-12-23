import { describe, it, expect } from 'vitest';
import { reviewerActivityHtml } from './reviewerPdf.js';

const app = (id, name, attempts, extra = {}) => ({
  applicationId: id, applicantName: name, stage: 'ced_evaluation', ideaName: 'Student Grant Proposal',
  rounds: { r1: { attempts } }, ...extra
});

describe('reviewer activity PDF', () => {
  const rows = [
    { app: app('GRT-1', 'Asha <K>', [
      { attemptNumber: 1, scoreOutOf10: 4, outcome: 'pending', date: '2026-12-01', by: 'Arun Kumar R', remarks: 'Needs a clearer market' },
      { attemptNumber: 2, scoreOutOf10: 7, outcome: 'selected', date: '2026-12-10', by: 'Arun Kumar R', remarks: '' }
    ]), roundKey: 'r1', roundLabel: 'Round 1', outcome: 'selected' },
    { app: app('GRT-2', 'Ravi', [{ attemptNumber: 1, scoreOutOf10: 3, outcome: 'rejected', date: '2026-12-02', by: 'Arun Kumar R' }]), roundKey: 'r1', roundLabel: 'Round 1', outcome: 'rejected' }
  ];
  const html = reviewerActivityHtml('Arun Kumar R', rows, { filterLabel: 'All outcomes' });

  it('names the reviewer and the filter', () => {
    expect(html).toContain('Arun Kumar R');
    expect(html).toContain('All outcomes');
  });

  it('lists every attempt with its marks, outcome and remarks', () => {
    expect(html).toContain('A1: 4/10');
    expect(html).toContain('A2: 7/10');
    expect(html).toContain('Needs a clearer market');
    expect(html).toContain('GRT-2');
  });

  it('shows summary counts', () => {
    expect(html).toMatch(/<b>2<\/b>\s*Startups/);
    expect(html).toMatch(/<b>1<\/b>\s*Selected/);
    expect(html).toMatch(/<b>1<\/b>\s*Rejected/);
    const re = reviewerActivityHtml('X', [{ ...rows[0], outcome: 'reattempt' }]);
    expect(re).toMatch(/<b>1<\/b>\s*Pending \/ re-attempt/);
  });

  it('escapes names and never prints the placeholder idea or money', () => {
    expect(html).toContain('Asha &lt;K&gt;');
    expect(html).not.toContain('<K>');
    expect(html).not.toMatch(/Student Grant Proposal|₹|sanction/i);
  });

  it('handles an empty list', () => {
    expect(reviewerActivityHtml('Sakthivel S', [])).toContain('No evaluations');
  });
});

import { evalMonths, filterRowsByMonth, monthLabel } from './reviewerPdf.js';

describe('reviewer activity by month', () => {
  const mk = (id, dates) => ({
    app: { applicationId: id, applicantName: id, stage: 'ced_evaluation', rounds: { r1: { attempts: dates.map((d, i) => ({ attemptNumber: i + 1, scoreOutOf10: 5 + i, date: d, outcome: 'pending' })) } } },
    roundKey: 'r1', roundLabel: 'Round 1', outcome: 'pending'
  });
  const rows = [mk('A', ['2026-10-05', '2026-12-01']), mk('B', ['2026-12-20']), mk('C', ['']), mk('D', ['2026-11-30T10:00:00Z'])];

  it('lists the months that have evaluations, newest first', () => {
    expect(evalMonths(rows)).toEqual(['2026-12', '2026-11', '2026-10']);
  });

  it('keeps startups with any attempt in that month', () => {
    expect(filterRowsByMonth(rows, '2026-12').map(r => r.app.applicationId)).toEqual(['A', 'B']);
    expect(filterRowsByMonth(rows, '2026-10').map(r => r.app.applicationId)).toEqual(['A']);
    expect(filterRowsByMonth(rows, 'all')).toHaveLength(4);
  });

  it('monthLabel reads well', () => {
    expect(monthLabel('2026-12')).toBe('December 2026');
    expect(monthLabel('all')).toBe('All months');
  });

  it('the PDF for a month shows only that month\'s attempts', () => {
    const html = reviewerActivityHtml('Arun Kumar R', filterRowsByMonth(rows, '2026-12'), { month: '2026-12' });
    expect(html).toContain('December 2026');
    expect(html).toContain('A2: 6/10');
    expect(html).not.toContain('A1: 5/10 · pending · 05 Oct 2026');
  });
});
