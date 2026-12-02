import test from 'node:test';
import assert from 'node:assert/strict';
import {distanceMeters,nearestPark,createProximityTracker} from '../src/services/geo.ts';
test('proximity enters once, applies hysteresis, delays reentry until cooldown and resets',()=>{
 const t=createProximityTracker({enterMeters:100,exitMeters:150,cooldownMs:1000});
 const near=[0,0], p={id:'a',coordinate:near}; const parks=[p,p];
 assert.deepEqual(t.update(near,parks,0),['a']);
 assert.deepEqual(t.update([0.0011,0],parks,10),[]);
 assert.deepEqual(t.update(near,parks,20),[]);
 assert.deepEqual(t.update([0.002,0],parks,30),[]);
 assert.deepEqual(t.update(near,parks,40),[]);
 assert.deepEqual(t.update(near,parks,1000),['a']);
 assert.deepEqual(t.update(near,parks,2000),[]);
 t.reset(); assert.deepEqual(t.update(near,parks,0),['a']);
});
test('invalid fixes and clocks do not rearm; malformed thresholds reject',()=>{
 const t=createProximityTracker();
 assert.deepEqual(t.update(origin,[park],10),['a']);
 assert.deepEqual(t.update([NaN,0],[park],20),[]);
 assert.deepEqual(t.update([0,0],[park],NaN),[]);
 assert.deepEqual(t.update([0,0],[park],9),[]);
 assert.deepEqual(t.update(origin,[park],30),[]);
 for(const options of [{enterMeters:-1},{enterMeters:200,exitMeters:100},{cooldownMs:NaN},{cooldownMs:-1}]) assert.throws(()=>createProximityTracker(options),RangeError);
});
const origin=[11.86,49.44];
const park={id:'a',coordinate:origin};
test('haversine uses longitude first and nearest returns original park, ignoring bad GPS',()=>{
 assert.equal(distanceMeters(origin,origin),0);
 assert.ok(Math.abs(distanceMeters([0,0],[1,0])-111195)<2);
 assert.ok(Math.abs(distanceMeters([0,60],[1,60])-55597)<3);
 assert.equal(distanceMeters([181,0],origin),Infinity);
 assert.equal(nearestPark(origin,[{id:'bad',coordinate:[NaN,2]},park]),park);
 assert.equal(nearestPark([NaN,0],[park]),null);
 assert.equal(nearestPark(origin,[]),null);
});
