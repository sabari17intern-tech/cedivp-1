import { describe, it, expect } from 'vitest';
import {
  EVALUATORS, isEvaluated, isFunded, displayIdea, appAttempts, filterByEvaluator, attemptSeries
} from './reportUtils.js';

const att = (scoreOutOf10, extra = {}) => ({ scoreOutOf10, date: '2026-12-01', ...extra });

describe('reportUtils', () => {
  it('lists the two evaluators', () => {
    expect(EVALUATORS.map(e => e.name)).toEqual(['Arun Kumar R', 'Sakthivel S']);
  });

  it('isEvaluated is false with no rounds and true with a scored attempt', () => {
    expect(isEvaluated({ rounds: {} })).toBe(false);
    expect(isEvaluated({})).toBe(false);
    expect(isEvaluated({ rounds: { r1: { attempts: [att(6)] } } })).toBe(true);
  });

  it('isEvaluated is false when a round has only a pending status and no score', () => {
    expect(isEvaluated({ rounds: { r1: { status: 'pending' } } })).toBe(false);
  });

  it('isFunded follows Voucher 1 or later, sanction letter or approved amount', () => {
    expect(isFunded({ stage: 'grant_phase1' })).toBe(true);
    expect(isFunded({ stage: 'approval' })).toBe(true);
    expect(isFunded({ stage: 'data_collection' })).toBe(false);
    expect(isFunded({ stage: 'data_collection', grant: { sanctionLetterNo: 'L/1' } })).toBe(true);
    expect(isFunded({ stage: 'registration', grant: { approvedAmount: 5 } })).toBe(true);
  });

  it('displayIdea hides the placeholder', () => {
    expect(displayIdea({ ideaName: 'Student Grant Proposal' })).toBe('');
    expect(displayIdea({ ideaName: '' })).toBe('');
    expect(displayIdea({ ideaName: 'Femora' })).toBe('Femora');
  });

  it('appAttempts fills a missing evaluator with the round default', () => {
    const a = { rounds: { r2: { attempts: [att(7)] } } };
    expect(appAttempts(a)).toEqual([{ round: 2, attemptNumber: 1, score: 7, by: 'Sakthivel S', date: '2026-12-01', outcome: '' }]);
  });

  it('filterByEvaluator keeps apps with an attempt by that person', () => {
    const a = { applicationId: 'A', rounds: { r1: { attempts: [att(5)] } } };
    const b = { applicationId: 'B', rounds: { r2: { attempts: [att(8)] } } };
    expect(filterByEvaluator([a, b], 'Arun Kumar R').map(x => x.applicationId)).toEqual(['A']);
    expect(filterByEvaluator([a, b], 'all').length).toBe(2);
  });

  it('attemptSeries averages per attempt and leaves gaps as null', () => {
    const a = { rounds: { r1: { attempts: [att(4), att(7)] } } };
    const b = { rounds: { r1: { attempts: [att(6)] } } };
    expect(attemptSeries([a, b])).toEqual({ attempts: [1, 2], r1: [5, 7], r2: [null, null] });
  });

  it('attemptSeries with no attempts is empty', () => {
    expect(attemptSeries([{ rounds: {} }])).toEqual({ attempts: [], r1: [], r2: [] });
  });

  it('a pending placeholder attempt with no marks is not an evaluation', () => {
    const a = { rounds: { r2: { status: 'pending', attempts: [{ attemptNumber: 1, marks: {}, total: 0, scoreOutOf10: 0, outcome: 'pending', by: 'Sakthivel S' }] } } };
    expect(isEvaluated(a)).toBe(false);
    expect(attemptSeries([a])).toEqual({ attempts: [], r1: [], r2: [] });
  });

  it('a decided attempt without marks counts as evaluated but not in the graph', () => {
    const a = { rounds: { r2: { status: 'selected', attempts: [{ by: 'Sakthivel S (Reviewer)', passed: true, attemptNumber: 1, date: '2026-11-04' }] } } };
    expect(isEvaluated(a)).toBe(true);
    expect(appAttempts(a)[0]).toMatchObject({ round: 2, score: null, by: 'Sakthivel S', outcome: 'passed' });
    expect(filterByEvaluator([a], 'Sakthivel S').length).toBe(1);
    expect(attemptSeries([a])).toEqual({ attempts: [], r1: [], r2: [] });
  });

  it('a real zero with marks entered still counts', () => {
    const a = { rounds: { r1: { attempts: [{ scoreOutOf10: 0, total: 0, marks: { p1a: 0 }, outcome: 'rejected' }] } } };
    expect(isEvaluated(a)).toBe(true);
  });

  it('attemptSeries for one evaluator only counts that evaluator', () => {
    const a = { rounds: { r1: { attempts: [att(4)] }, r2: { attempts: [att(9)] } } };
    expect(attemptSeries([a], 'Sakthivel S')).toEqual({ attempts: [1], r1: [null], r2: [9] });
  });
});
