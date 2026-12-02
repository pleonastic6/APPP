import test from 'node:test';
import assert from 'node:assert/strict';
import { getFreshness } from '../src/services/freshness.ts';
test('same-day cache, Berlin midnight, future tolerance, rollover and DST are conservative', () => {
  const cases = [
    ['02.12.2026 12:00:00','2026-12-02T11:05:01Z','same-day',true],
    ['01.12.2026 23:59:59','2026-12-01T23:00:00Z','expired',false],
    ['02.12.2026 12:01:00','2026-12-02T11:00:00Z','current',true],
    ['02.12.2026 12:01:01','2026-12-02T11:00:00Z','future',false],
    ['31.02.2026 12:00:00','2026-12-02T11:00:00Z','invalid',false],
    ['29.03.2026 02:30:00','2026-03-29T04:00:00Z','invalid',false],
    ['25.10.2026 02:30:00','2026-10-25T04:00:00Z','invalid',false],
    [null,'2026-12-02T11:00:00Z','invalid',false],
    ['02.12.2026 24:00:00','2026-12-02T11:00:00Z','invalid',false],
    ['02.12.2026 12:00:00','bad-date','invalid',false],
  ];
  for(const [stamp,now,kind,usable] of cases) {
    const result = check(stamp,now);
    assert.equal(result.kind,kind,`${stamp} / ${now}`); assert.equal(result.usable,usable);
    if(kind==='same-day') assert.match(result.label,/Historischer Cache.*Stand/);
  }
});
const check = (stamp, now) => getFreshness({sourceTimestamp:stamp,carParks:[]}, new Date(now));
test('Berlin winter and summer source instants are current through five minutes', () => {
  for (const [stamp, now, source] of [
    ['02.12.2026 12:00:00','2026-12-02T11:05:00Z','2026-12-02T11:00:00Z'],
    ['02.07.2026 12:00:00','2026-07-02T10:00:00Z','2026-07-02T10:00:00Z'],
  ]) {
    const result = check(stamp, now);
    assert.equal(result.kind,'current'); assert.equal(result.usable,true);
    assert.equal(result.sourceMs,Date.parse(source));
  }
});
