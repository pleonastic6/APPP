import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import ts from 'typescript';
import { getFreshness } from '../src/services/freshness.ts';

const require = createRequire(new URL('../src/app/useParkingApp.ts', import.meta.url));
const source = ts.transpileModule(fs.readFileSync(new URL('../src/app/useParkingApp.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const deferred = () => { let resolve, reject; const promise = new Promise((a,b) => {resolve=a;reject=b;}); return {promise,resolve,reject}; };
const snapshot = () => ({sourceTimestamp:'02.12.2026 23:59:00',carParks:[{id:'1',name:'Testgarage',capacity:10,occupied:2,free:8,trend:0,status:'OK',closed:false,issues:[]}]});

// Run the actual transpiled hook; only React scheduling and native/IO boundaries
// are mocked. Effects, refs, dependency arrays and cleanup remain exercised.
async function harness() {
  const slots=[], pending=[], events={}, timers=new Set(), spoken=[], stops=[];
  let cursor=0, dirty=false, app, clock=Date.parse('2026-12-02T22:59:00Z'), appListener;
  let queuedStops=false, permission=Promise.resolve({granted:true}), starts=0, recognitionStops=0;
  let refreshResult={mode:'online',snapshot:snapshot(),error:null};
  const depsChanged=(old,next)=>!old||!next||old.length!==next.length||next.some((v,i)=>!Object.is(v,old[i]));
  const react={
    useState(initial){const i=cursor++; if(!slots[i])slots[i]={value:typeof initial==='function'?initial():initial};return [slots[i].value,value=>{slots[i].value=typeof value==='function'?value(slots[i].value):value;dirty=true;}];},
    useRef(value){const i=cursor++;return slots[i]??(slots[i]={current:value});},
    useMemo(fn,deps){const i=cursor++;if(!slots[i]||depsChanged(slots[i].deps,deps))slots[i]={value:fn(),deps};return slots[i].value;},
    useCallback(fn,deps){return react.useMemo(()=>fn,deps);},
    useEffect(fn,deps){const i=cursor++;if(!slots[i]||depsChanged(slots[i].deps,deps)){const previous=slots[i];slots[i]={deps,cleanup:previous?.cleanup};pending.push(()=>{previous?.cleanup?.();slots[i].cleanup=fn();});}},
  };
  const AppState={currentState:'active',addEventListener(_name,fn){appListener=fn;return {remove(){appListener=null;}};}};
  const speech={stop(){if(!queuedStops)return Promise.resolve();const d=deferred();stops.push(d);return d.promise;},speak(text,options){spoken.push({text,options});}};
  const recognition={isRecognitionAvailable:()=>true,getPermissionsAsync:async()=>({granted:false}),requestPermissionsAsync:()=>permission,start(){starts++;},stop(){recognitionStops++;},abort(){}};
  const storage={initialize:async()=>{},getMetadata:async()=>[],getFavorites:async()=>[],getSettings:async()=>({voiceEnabled:true,proximityEnabled:true,favoritesOnly:false}),getSnapshot:async()=>snapshot(),saveSettings:async()=>{}};
  class Clock extends Date { constructor(...args){super(...(args.length?args:[clock]));} static now(){return clock;} }
  const mocks={react,'react-native':{AppState,Platform:{OS:'android'},ToastAndroid:{show(){},LONG:1}},'expo-sqlite':{openDatabaseAsync:async()=>({})},'expo-location':{},'expo-speech':speech,'expo-speech-recognition':{ExpoSpeechRecognitionModule:recognition,useSpeechRecognitionEvent:(name,fn)=>{events[name]=fn;}},'../data/parkingMetadata.json':[], '../storage/repository.ts':{createRepository:()=>storage},'./refresh.ts':{createRefreshCoordinator:()=>({refresh:async()=>refreshResult})},'../services/freshness.ts':{getFreshness:(s,now=new Clock())=>getFreshness(s,now)}};
  const module={exports:{}};
  vm.runInNewContext(source,{module,exports:module.exports,require:name=>mocks[name]??require(name),Date:Clock,AbortController,setInterval:fn=>{timers.add(fn);return fn;},clearInterval:fn=>timers.delete(fn)});
  const render=()=>{cursor=0;dirty=false;app=module.exports.useParkingApp();while(pending.length)pending.shift()();};
  async function flush(){for(let i=0;i<20;i++){await Promise.resolve();if(dirty)render();}}
  render();await flush();
  return {get app(){return app;},recognition,spoken,stops,events,flush,get starts(){return starts;},get recognitionStops(){return recognitionStops;},queueStops(){queuedStops=true;},setPermission(value){permission=value;},async background(){AppState.currentState='background';appListener?.('background');await flush();},async foreground(){AppState.currentState='active';appListener?.('active');await flush();},async tick(ms){clock+=ms;for(const fn of [...timers])fn();await flush();},async refresh(result){refreshResult=result;await app.refresh();await flush();},unmount(){for(const slot of slots)slot?.cleanup?.();},};
}

for(const action of ['background','unmount','voice-off']) test(`TTS cancellation: ${action} invalidates pending output`,async()=>{
    const h=await harness();h.queueStops();h.app.report('obsolete',true);
    if(action==='background'){await h.background();await h.foreground();}
    if(action==='unmount')h.unmount();
    let update;
    if(action==='voice-off'){update=h.app.updateSettings({voiceEnabled:false});h.app.report('also obsolete',true);}
    h.stops[0].resolve();await h.flush();
    if(action==='voice-off'){
      // Permission to speak is revoked before the asynchronous stop/save finishes.
      for(const stop of h.stops.slice(1))stop.resolve();await update;await h.flush();
    }
    assert.deepEqual(h.spoken.map(s=>s.text),[],action);
    if(action!=='unmount')h.unmount();
});

test('data answer expires at Berlin midnight instead of retaining current free counts',async()=>{
  const h=await harness();h.app.handleVoice('freie Plätze');await h.flush();
  assert.match(h.app.notice,/Aktuell.*8 freie/s);
  await h.tick(1000);assert.match(h.app.notice,/8 freie/,'ordinary second ticks retain the answer');
  await h.tick(60000);
  assert.equal(h.app.freshness.kind,'expired');assert.equal(h.app.notice,'');h.unmount();
});

test('online-to-cache fallback invalidates data answers even within the same freshness kind',async()=>{
  const h=await harness();const old={...snapshot(),sourceTimestamp:'02.12.2026 23:50:00'};
  await h.refresh({mode:'online',snapshot:old,error:null});
  h.app.handleVoice('freie Plätze');await h.flush();assert.match(h.app.notice,/8 freie/);
  await h.refresh({mode:'cached',snapshot:old,error:'offline'});
  assert.equal(h.app.freshness.kind,'same-day');assert.equal(h.app.notice,'');
  h.app.report('Datenbankfehler');await h.flush();
  await h.refresh({mode:'online',snapshot:snapshot(),error:null});
  assert.equal(h.app.notice,'Datenbankfehler','operational notices survive data changes');h.unmount();
});

test('App report(text,true) is data-derived and invalidates on snapshot replacement',async()=>{
  const h=await harness();h.queueStops();
  h.app.report('Aktuell 8 freie Plätze aus Ansage/Proximity',true);await h.flush();
  await h.refresh({mode:'online',snapshot:{...snapshot(),carParks:[{...snapshot().carParks[0],free:3,occupied:7}]},error:null});
  assert.equal(h.app.notice,'');h.stops[0].resolve();await h.flush();
  assert.deepEqual(h.spoken,[],'invalidated answer cannot start speaking');h.unmount();
});

test('listen synchronously serializes permission and stop awaits; active press still stops',async()=>{
  const h=await harness();const permission=deferred();h.setPermission(permission.promise);h.queueStops();
  const first=h.app.listen(),second=h.app.listen();permission.resolve({granted:true});await h.flush();
  for(const stop of h.stops)stop.resolve();await Promise.all([first,second]);await h.flush();
  assert.equal(h.starts,1);assert.equal(h.app.listening,true);
  await h.app.listen();assert.equal(h.recognitionStops,1);
  h.events.end();await h.flush();assert.equal(h.app.listening,false);
  h.unmount();
});

for(const stage of ['permission','speech-stop']) for(const action of ['background','unmount']) test(`listen pending ${stage}: ${action} invalidates the start`,async()=>{
  const h=await harness();const permission=deferred();
  if(stage==='permission')h.setPermission(permission.promise);else h.queueStops();
  const pending=h.app.listen();await h.flush();
  if(action==='background'){await h.background();await h.foreground();}else h.unmount();
  if(stage==='permission')permission.resolve({granted:true});else h.stops[0].resolve();
  await pending;await h.flush();assert.equal(h.starts,0);
  if(action==='background'){
    h.setPermission(Promise.resolve({granted:true}));const retry=h.app.listen();await h.flush();
    for(const stop of h.stops)stop.resolve();await retry;await h.flush();assert.equal(h.starts,1,'fresh session is allowed');h.unmount();
  }
});

test('listen releases its session after a native stop failure',async()=>{
  const h=await harness();await h.app.listen();await h.flush();
  h.recognition.stop=()=>{throw new Error('native stop failed');};
  await assert.doesNotReject(()=>h.app.listen());await h.flush();
  assert.equal(h.app.listening,false);assert.match(h.app.notice,/native stop failed/);
  await h.app.listen();await h.flush();assert.equal(h.starts,2);h.unmount();
});

test('rejected speech stops are contained in reports, background, cleanup and disable',async()=>{
  for(const action of ['report','background','unmount','voice-off']) {
    const h=await harness();h.queueStops();let update;
    if(action==='report')h.app.report('data answer',true);
    if(action==='background')await h.background();
    if(action==='unmount')h.unmount();
    if(action==='voice-off')update=h.app.updateSettings({voiceEnabled:false});
    for(const stop of h.stops)stop.reject(new Error('TTS unavailable'));
    await update;await h.flush();assert.deepEqual(h.spoken,[]);
    if(action==='report'){
      assert.match(h.app.notice,/Sprachausgabe nicht verfügbar/);
      await h.tick(61000);assert.match(h.app.notice,/Sprachausgabe nicht verfügbar/,'TTS error is operational, not stale data');
    }
    if(action==='voice-off')assert.equal(h.app.settings.voiceEnabled,false);
    if(action!=='unmount'){h.unmount();for(const stop of h.stops)stop.resolve();}
  }
});

test('listen releases failed permission, rejected TTS stop and native error/end sessions',async()=>{
  const h=await harness();h.setPermission(Promise.resolve({granted:false}));
  await h.app.listen();await h.flush();assert.match(h.app.notice,/Mikrofonberechtigung verweigert/);
  h.setPermission(Promise.resolve({granted:true}));h.queueStops();
  let retry=h.app.listen();await h.flush();h.stops[0].reject(new Error('stop rejected'));await retry;await h.flush();
  assert.match(h.app.notice,/stop rejected/);assert.equal(h.app.listening,false);
  for(const event of ['error','end']){
    retry=h.app.listen();await h.flush();h.stops.at(-1).resolve();await retry;await h.flush();
    assert.equal(h.app.listening,true);h.events[event]({message:'recognizer error'});await h.flush();assert.equal(h.app.listening,false);
  }
  retry=h.app.listen();await h.flush();h.stops.at(-1).resolve();await retry;await h.flush();assert.equal(h.starts,3);h.unmount();
});

test('an obsolete rejected permission cannot release a newer recognition session',async()=>{
  const h=await harness();const permission=deferred();h.setPermission(permission.promise);
  const old=h.app.listen();await h.flush();await h.background();await h.foreground();
  h.setPermission(Promise.resolve({granted:true}));await h.app.listen();await h.flush();assert.equal(h.starts,1);
  permission.reject(new Error('old permission rejected'));await old;await h.flush();
  assert.equal(h.app.listening,true);await h.app.listen();assert.equal(h.recognitionStops,1);h.unmount();
});

test('TTS replacement: reverse stop completion cannot speak the older report',async()=>{
  const h=await harness();h.queueStops();
  h.app.report('older',true);h.app.report('newer',true);
  h.stops[1].resolve();await h.flush();h.stops[0].resolve();await h.flush();
  assert.deepEqual(h.spoken.map(s=>s.text),['newer']);h.unmount();
});

test('already granted microphone permission must not reopen an Android permission activity and cancel every start',async()=>{
  const h=await harness();let requests=0;
  h.recognition.getPermissionsAsync=async()=>({granted:true});
  h.recognition.requestPermissionsAsync=async()=>{
    requests++;await h.background();await h.foreground();return {granted:true};
  };
  await h.app.listen();await h.flush();
  assert.equal(requests,0,'a granted permission is queried without launching another activity');
  assert.equal(h.starts,1,'recognition starts after an already granted permission');h.unmount();
});
