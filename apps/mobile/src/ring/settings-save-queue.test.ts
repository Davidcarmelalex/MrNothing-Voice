import { describe, expect, it } from 'vitest';

import {
  applyFields,
  createSaveQueue,
  formFromSettings,
  type RingSettingsForm,
  type SaveField,
  type SaveOutcome,
} from './settings';

const base: RingSettingsForm = formFromSettings({ dnd: false, quiet_hours: null });

function harness(fail: Set<number> = new Set()) {
  let server = base;
  const pendingLog: SaveField[][] = [];
  const settled: { outcome: SaveOutcome | undefined; fields: SaveField[] }[] = [];
  const gates: (() => void)[] = [];
  let calls = 0;
  const queue = createSaveQueue({
    run: async (form, fields) => {
      const call = (calls += 1);
      await new Promise<void>((resolve) => gates.push(resolve));
      if (fail.has(call)) return { ok: false, form: applyFields(form, fields, server), error: 'x' };
      server = form;
      return { ok: true, form };
    },
    onPending: (p) => pendingLog.push([...p]),
    onSettled: (outcome, fields) => settled.push({ outcome, fields: [...fields] }),
  });
  const release = async () => {
    gates.shift()?.();
    await new Promise((r) => setTimeout(r, 0));
  };
  return { queue, pendingLog, settled, release, server: () => server };
}

describe('createSaveQueue', () => {
  it('reports only the tapped field as pending', async () => {
    const h = harness();
    h.queue.enqueue({ ...base, dnd: true }, 'dnd');
    expect(h.pendingLog.at(-1)).toEqual(['dnd']);
    await h.release();
    expect(h.pendingLog.at(-1)).toEqual([]);
  });

  it('serializes two quick taps on different switches so both persist', async () => {
    const h = harness();
    h.queue.enqueue({ ...base, dnd: true }, 'dnd');
    h.queue.enqueue({ ...base, dnd: true, callTranscripts: true }, 'callTranscripts');
    expect(h.pendingLog.at(-1)).toEqual(['dnd', 'callTranscripts']);
    await h.release();
    await h.release();
    expect(h.server().dnd).toBe(true);
    expect(h.server().callTranscripts).toBe(true);
    expect(h.settled).toHaveLength(2);
  });

  it('reverts only the failed field, also in the waiting form', async () => {
    const h = harness(new Set([1]));
    h.queue.enqueue({ ...base, dnd: true }, 'dnd');
    h.queue.enqueue({ ...base, dnd: true, callTranscripts: true }, 'callTranscripts');
    await h.release();
    await h.release();
    expect(h.settled[0]?.outcome?.ok).toBe(false);
    expect(h.server().dnd).toBe(false);
    expect(h.server().callTranscripts).toBe(true);
  });
});

describe('applyFields', () => {
  it('copies only the named fields', () => {
    const next = applyFields({ ...base, dnd: true }, ['quietEnabled', 'times'], {
      ...base,
      quietEnabled: true,
      start: '21:00',
      end: '06:00',
      dnd: false,
    });
    expect(next).toMatchObject({ dnd: true, quietEnabled: true, start: '21:00', end: '06:00' });
  });
});
