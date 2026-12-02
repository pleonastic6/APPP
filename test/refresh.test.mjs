import test from 'node:test';
import assert from 'node:assert/strict';
import { createRefreshCoordinator } from '../src/app/refresh.ts';
const snapshot={sourceTimestamp:'02.12.2026 12:00:00',carParks:[]};
const now=()=>new Date('2026-12-02T11:01:00Z');
test('vollständiger Refresh speichert den gültigen Abruf und liefert Online-Zustand',async()=>{
  let saved=null;
  const repo={getSnapshot:async()=>null,saveSnapshot:async(value)=>{saved=value;}};
  const coordinator=createRefreshCoordinator(repo,{download:async()=>snapshot,now});
  const state=await coordinator.refresh();
  assert.equal(state.mode,'online');assert.deepEqual(saved,snapshot);assert.deepEqual(state.snapshot,snapshot);
});
test('Netzfehler liefert den gespeicherten Stand ohne ihn zu überschreiben',async()=>{
  let writes=0;
  const coordinator=createRefreshCoordinator({getSnapshot:async()=>snapshot,saveSnapshot:async()=>{writes++;}},{download:async()=>{throw new Error('offline');},now});
  const state=await coordinator.refresh();
  assert.equal(state.mode,'cached');assert.equal(state.snapshot,snapshot);assert.match(state.error,/offline/);assert.equal(writes,0);
});
test('ungültige, gestrige oder rückläufige Abrufe ersetzen keinen gültigen Cache',async()=>{
  for(const stamp of [null,'01.12.2026 12:00:00','02.12.2026 11:58:00','02.12.2026 14:00:00']) {
    let writes=0;
    const coordinator=createRefreshCoordinator({getSnapshot:async()=>snapshot,saveSnapshot:async()=>{writes++;}},{download:async()=>({...snapshot,sourceTimestamp:stamp}),now});
    const state=await coordinator.refresh();
    assert.equal(state.mode,'cached',stamp);assert.equal(state.snapshot,snapshot);assert.equal(writes,0);
  }
});
test('gleichzeitige Refreshes teilen einen Abruf und ein Fehlversuch gibt die Sperre frei',async()=>{
  let calls=0;let release;
  const gate=new Promise(resolve=>{release=resolve;});
  const c=createRefreshCoordinator({getSnapshot:async()=>null,saveSnapshot:async()=>{}},{now,download:async()=>{calls++;await gate;if(calls===1)throw new Error('offline');return snapshot;}});
  const first=c.refresh();const parallel=c.refresh();
  release();
  await Promise.all([first,parallel]);assert.equal(calls,1);
  assert.equal((await c.refresh()).mode,'online');assert.equal(calls,2);
});
