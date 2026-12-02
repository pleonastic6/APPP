import test from 'node:test';
import assert from 'node:assert/strict';
import {parseVoiceIntent,trendLabel,formatAnnouncement,answerVoiceQuery} from '../src/services/speech.ts';
import {getFreshness} from '../src/services/freshness.ts';
test('announcements speak validated raw counts, historical Stand and supplied price only',()=>{
 const text=formatAnnouncement(park,fresh,'2 Euro pro Stunde');
 assert.match(text,/Testgarage/); assert.match(text,/8 freie/); assert.match(text,/2 Euro pro Stunde/);
 assert.match(text,/Trendcode -1/);
 const historical={...fresh,kind:'same-day',label:'Historischer Cache · Stand 02.12.2026 12:00:00 (Europe/Berlin)'};
 assert.match(formatAnnouncement(park,historical,null),/Historischer Cache.*Stand/);
 assert.match(formatAnnouncement(park,historical,null),/8 freie/);
 assert.match(formatAnnouncement(park,fresh,null),/Preis unbekannt/);
});
test('unsafe freshness, errors, closed and unknown status never speak free counts',()=>{
 for(const kind of ['expired','invalid','future']) {
   const text=formatAnnouncement(park,{...fresh,kind,usable:false},null);
   assert.doesNotMatch(text,/8 freie/); assert.match(text,/nicht verlässlich/);
 }
 for(const change of [{closed:true},{closed:null},{status:null},{status:'ERROR'},{issues:[{field:'trend',code:'missing-or-invalid'}]},{free:null},{free:11},{free:-1},{free:NaN}]) {
   const text=formatAnnouncement({...park,...change},fresh,null);
   assert.doesNotMatch(text,/\d+ freie/); assert.match(text,/geschlossen|unbekannt|nicht verlässlich/);
 }
});
test('voice queries filter favorites and validated available/open; nearest cannot invent GPS',()=>{
 const bad={...park,id:'2',name:'Unsicher',status:null};
 assert.match(answerVoiceQuery('available',[park,bad],fresh,[]),/Testgarage.*8 freie/);
 assert.doesNotMatch(answerVoiceQuery('available',[park,bad],fresh,[]),/Unsicher/);
 assert.match(answerVoiceQuery('open',[park,bad],fresh,[]),/Testgarage/);
 assert.doesNotMatch(answerVoiceQuery('open',[park,bad],fresh,[]),/Unsicher/);
 assert.match(answerVoiceQuery('favorites',[park,bad],fresh,['2']),/Unsicher/);
 assert.doesNotMatch(answerVoiceQuery('favorites',[park,bad],fresh,['2']),/Testgarage/);
 assert.match(answerVoiceQuery('favorites',[park],fresh,[]),/Keine Favoriten/);
 assert.match(answerVoiceQuery('nearest',[park],fresh,[]),/Standort/);
 assert.match(answerVoiceQuery('unknown',[],fresh,[]),/nicht verstanden/);
 assert.match(answerVoiceQuery('available',[park],{...fresh,kind:'expired',usable:false},[]),/nicht verlässlich/);
 assert.match(answerVoiceQuery('available',[],fresh,[]),/Keine verlässlich/);
});
const park={id:'1',name:'Testgarage',capacity:10,occupied:2,free:8,trend:-1,status:'OK',closed:false,issues:[]};
const fresh=getFreshness({sourceTimestamp:'02.12.2026 12:00:00',carParks:[]},new Date('2026-12-02T11:00:00Z'));
test('German voice intent normalization is word-aware and unknown is neutral',()=>{
 for(const [text,intent] of [['Wo sind freie Plätze?','available'],['Was ist frei?','available'],['Welche Garage ist geöffnet?','open'],['Zeige meine FAVORITEN!','favorites'],['Welches Parkhaus ist am nächsten?','nearest'],['Parken in der Nähe','nearest'],['barrierefrei','unknown'],['Freiheit','unknown'],['Freitag','unknown'],['Wetter','unknown'],['nicht meine Favoriten','unknown'],['Favoriten oder nächste Garage','unknown']]) assert.equal(parseVoiceIntent(text),intent,text);
 assert.equal(trendLabel(-1),'Trendcode -1 (Bedeutung nicht bestätigt)');
 assert.equal(trendLabel(null),'Trend unbekannt');
 assert.equal(trendLabel(NaN),'Trend unbekannt');
});
