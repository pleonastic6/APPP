import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchSnapshot,SNAPSHOT_URL} from '../src/services/fetchSnapshot.ts';
test('rejects HTTP errors, wrong content, oversize bodies and malformed XML without fixtures',async()=>{
 for(const r of [response(xml,{status:503}),response(xml,{headers:{'content-type':'text/html'}}),response(xml,{headers:{'content-type':'application/xml','content-length':'262145'}}),response('x'.repeat(262145)),response('<Daten>')]) {
   await assert.rejects(fetchSnapshot({fetcher:async()=>r}));
 }
 const chunks = new ReadableStream({start(c){c.enqueue(new Uint8Array(262145));c.close();}});
 await assert.rejects(fetchSnapshot({fetcher:async()=>response(chunks)}),/groß/);
});
test('timeouts and aborts settle even for a noncooperative fetcher or body',async()=>{
 const never=()=>new Promise(()=>{});
 await assert.rejects(fetchSnapshot({fetcher:never,timeoutMs:10}),/Zeit/);
 const slowBody = new ReadableStream({start(){}});
 await assert.rejects(fetchSnapshot({fetcher:async()=>response(slowBody),timeoutMs:10}),/Zeit/);
 const c=new AbortController(); c.abort(); let calls=0;
 await assert.rejects(fetchSnapshot({signal:c.signal,fetcher:async()=>{calls++;return response();}}),/Abgebrochen/);
 assert.equal(calls,0);
 const later=new AbortController(); const pending=fetchSnapshot({fetcher:never,signal:later.signal});later.abort();
 await assert.rejects(pending,/Abgebrochen/);
 await assert.rejects(fetchSnapshot({timeoutMs:0}),/timeoutMs/);
});
test('rejects redirects and cancels its request signal after errors; RN text fallback is bounded',async()=>{
 let requestSignal;
 await assert.rejects(fetchSnapshot({fetcher:async(_url,init)=>{
   requestSignal=init.signal;
   return {ok:true,status:200,redirected:true,url:'https://example.com/feed.xml'};
 }}),/Weiterleitung/);
 assert.equal(requestSignal.aborted,true);
 const native=(text)=>({ok:true,status:200,redirected:false,url:SNAPSHOT_URL,headers:new Headers({'content-type':'text/xml'}),body:null,text:async()=>text});
 assert.equal((await fetchSnapshot({fetcher:async()=>native(xml)})).carParks[0].free,8);
 await assert.rejects(fetchSnapshot({fetcher:async()=>native('ü'.repeat(140000))}),/groß/);
});
test('timeout cancels a streaming response even when injected fetch ignores abort',async()=>{
 let canceled=false;
 const body=new ReadableStream({cancel(){canceled=true;}});
 await assert.rejects(fetchSnapshot({fetcher:async()=>response(body),timeoutMs:10}),/Zeit/);
 assert.equal(canceled,true);
});
const xml = '<Daten><Zeitstempel>02.12.2026 12:00:00</Zeitstempel><Parkhaus><ID>1</ID><Name>Test</Name><Gesamt>10</Gesamt><Aktuell>2</Aktuell><Frei>8</Frei><Trend>-1</Trend><Status>OK</Status><Geschlossen>0</Geschlossen></Parkhaus></Daten>';
const response = (body=xml, init={}) => new Response(body,{headers:{'content-type':'application/xml'},...init});
test('fetches exact HTTPS endpoint and parses source values',async()=>{
 let called;
 const result=await fetchSnapshot({fetcher:async(url,init)=>{called=[url,init];return response();}});
 assert.equal(result.carParks[0]?.free,8);
 assert.equal(called[0],SNAPSHOT_URL); assert.equal(called[1].redirect,'error');
});
