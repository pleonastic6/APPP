import test from 'node:test';
import assert from 'node:assert/strict';
import { getParkDisplay } from '../src/ui/presentation.ts';
const park={id:'1',name:'Test',capacity:100,occupied:80,free:20,trend:0,status:'OK',closed:false,issues:[]};
test('Oberfläche zeigt eine gültige verfügbare Zahl als solche',()=>{
  assert.deepEqual(getParkDisplay(park,true),{value:'20',tone:'good',label:'20 freie Plätze gemeldet'});
});
test('ungültiger Tagesstand und unzuverlässige Angaben ergeben keine grünen Verfügbarkeiten',()=>{
  const unknown={value:'—',tone:'unknown',label:'Keine verlässliche Verfügbarkeit'};
  assert.deepEqual(getParkDisplay(park,false),unknown);
  assert.deepEqual(getParkDisplay(undefined,true),unknown);
  for(const changed of [{free:null},{closed:null},{status:'Fehler'},{issues:[{field:'occupied',code:'exceeds-capacity'}]}]){
    assert.deepEqual(getParkDisplay({...park,...changed},true),unknown);
  }
});
test('geschlossen und null freie Plätze werden nicht grün dargestellt',()=>{
  assert.deepEqual(getParkDisplay({...park,closed:true},true),{value:'×',tone:'bad',label:'Geschlossen gemeldet'});
  assert.deepEqual(getParkDisplay({...park,free:0},true),{value:'0',tone:'bad',label:'Keine freien Plätze gemeldet'});
});
