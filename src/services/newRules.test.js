import { describe, it, expect, vi, afterEach } from 'vitest';
import { scoredAttempts, hasAttemptGraph, attemptTimeline, isFunded, attemptSeries } from './reportUtils.js';
import { timelineChartSvg } from './chartSvg.js';
import { mergeAllExact, pickMainApp } from './mergeService.js';
import { uploadPpt, listPpts, isPptFile, pptFolderName } from './driveService.js';

const att = (scoreOutOf10, extra = {}) => ({ scoreOutOf10, date: '2026-12-01', ...extra });
const one = { applicationId: 'A1', rounds: { r1: { attempts: [att(6)] } } };
const two = { applicationId: 'A2', rounds: { r1: { attempts: [att(6)] }, r2: { attempts: [att(8)] } } };

describe('graph rule', () => {
  it('counts only attempts that have marks', () => {
    const decidedOnly = { rounds: { r1: { attempts: [att(6)] }, r2: { attempts: [{ passed: true }] } } };
    expect(scoredAttempts(decidedOnly)).toHaveLength(1);
  });

  it('hasAttemptGraph needs 2 or more marks across rounds', () => {
    expect(hasAttemptGraph(one)).toBe(false);
    expect(hasAttemptGraph(two)).toBe(true);
    expect(hasAttemptGraph({ rounds: { r1: { attempts: [att(5), att(7)] } } })).toBe(true);
    expect(hasAttemptGraph({})).toBe(false);
  });

  it('attemptTimeline lists Round 1 before Round 2 with short labels', () => {
    expect(attemptTimeline(two)).toEqual([
      { label: 'R1 · A1', round: 1, score: 6 },
      { label: 'R2 · A1', round: 2, score: 8 }
    ]);
  });

  it('attemptSeries can be fed only graph-worthy startups', () => {
    const s = attemptSeries([one, two].filter(hasAttemptGraph));
    expect(s).toEqual({ attempts: [1], r1: [6], r2: [8] });
  });

  it('timelineChartSvg draws one point per attempt and a message when empty', () => {
    const svg = timelineChartSvg(attemptTimeline(two));
    expect(svg).toContain('R1 · A1');
    expect(svg).toContain('R2 · A1');
    expect((svg.match(/<circle/g) || []).length).toBe(2);
    expect(timelineChartSvg([])).toContain('No marks yet');
  });
});

describe('funding without approval letter', () => {
  it('grant.approved marks a startup funded', () => {
    expect(isFunded({ stage: 'ced_evaluation', grant: { approved: true } })).toBe(true);
    expect(isFunded({ stage: 'ced_evaluation', grant: { approved: false } })).toBe(false);
  });
});

describe('merge all exact duplicates', () => {
  const db = () => ({
    members: [], users: [],
    applications: [
      { applicationId: 'G1', applicantName: 'Kowsik K', phone: '8015267695', stage: 'registration', rounds: {} },
      { applicationId: 'G2', applicantName: 'Kowsik K', phone: '8015267695', stage: 'ced_evaluation', rounds: { r1: { attempts: [att(6)] } } },
      { applicationId: 'G3', applicantName: 'Other', phone: '9000000000', stage: 'registration', rounds: {} }
    ]
  });

  it('pickMainApp keeps the record with the most progress', () => {
    expect(pickMainApp(db().applications.slice(0, 2)).applicationId).toBe('G2');
  });

  it('merges only strong groups and reports what it did', () => {
    const groups = [
      { strength: 'strong', ids: ['G1', 'G2'] },
      { strength: 'check', ids: ['G2', 'G3'] }
    ];
    const out = mergeAllExact(db(), groups, 'Admin');
    expect(out.merged).toEqual([{ mainId: 'G2', otherIds: ['G1'] }]);
    const ids = out.db.applications.map(a => a.applicationId);
    expect(ids).toContain('G2');
    expect(ids).toContain('G3');
    expect(ids).not.toContain('G1');
  });

  it('returns the kept records and the removed ids for saving', () => {
    const out = mergeAllExact(db(), [{ strength: 'strong', ids: ['G1', 'G2'] }]);
    expect(out.mainApps.map(a => a.applicationId)).toEqual(['G2']);
    expect(out.deletedIds).toEqual(['G1']);
    expect(Array.isArray(out.syncMembers)).toBe(true);
    expect(Array.isArray(out.syncUsers)).toBe(true);
  });

  it('skips a group whose records were already merged by an earlier group', () => {
    const groups = [{ strength: 'strong', ids: ['G1', 'G2'] }, { strength: 'strong', ids: ['G1', 'G2'] }];
    expect(mergeAllExact(db(), groups).merged).toHaveLength(1);
  });
});

describe('PPT on Drive', () => {
  afterEach(() => vi.unstubAllGlobals());
  const URL_OK = 'https://script.google.com/macros/s/AKfy-abc_1/exec';

  it('accepts ppt, pptx and pdf up to 25 MB only', () => {
    expect(isPptFile({ name: 'deck.pptx', size: 1000 })).toBe(true);
    expect(isPptFile({ name: 'deck.PPT', size: 1000 })).toBe(true);
    expect(isPptFile({ name: 'deck.pdf', size: 1000 })).toBe(true);
    expect(isPptFile({ name: 'photo.jpg', size: 1000 })).toBe(false);
    expect(isPptFile({ name: 'big.pptx', size: 26 * 1024 * 1024 })).toBe(false);
  });

  it('pptFolderName is the Grant ID without unsafe characters', () => {
    expect(pptFolderName('GRT-2026-27-2484')).toBe('GRT-2026-27-2484');
    expect(pptFolderName('a/b\\c')).toBe('a_b_c');
  });

  it('uploadPpt posts the file under the grant folder', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ json: async () => ({ ok: true, url: 'https://drive/x', id: 'x' }) });
    vi.stubGlobal('fetch', fetchMock);
    const out = await uploadPpt(URL_OK, 'GRT-1', { name: 'deck.pptx', mimeType: 'application/x', base64: 'QQ==' });
    expect(out.url).toBe('https://drive/x');
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body).toMatchObject({ action: 'upload', folder: 'GRT-1', name: 'deck.pptx', base64: 'QQ==' });
  });

  it('listPpts reads the files of one grant folder, newest first', async () => {
    const files = [
      { name: 'old.pptx', url: 'u1', updated: '2026-12-01T00:00:00Z' },
      { name: 'new.pptx', url: 'u2', updated: '2026-12-20T00:00:00Z' }
    ];
    const fetchMock = vi.fn().mockResolvedValue({ json: async () => ({ ok: true, files }) });
    vi.stubGlobal('fetch', fetchMock);
    const out = await listPpts(URL_OK, 'GRT-1');
    expect(fetchMock.mock.calls[0][0]).toBe(`${URL_OK}?action=list&folder=GRT-1`);
    expect(out.map(f => f.name)).toEqual(['new.pptx', 'old.pptx']);
  });

  it('listPpts without a Drive link throws a clear error', async () => {
    await expect(listPpts('', 'GRT-1')).rejects.toThrow(/Drive/);
  });
});
