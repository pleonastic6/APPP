import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createRepository } from '../src/storage/repository.ts';
import { parsePlsXml } from '../src/parking/parsePls.ts';
import { readFileSync } from 'node:fs';

// Nur Testwerte, keine echten Parkhauskoordinaten oder -preise.
const metadata = [{id:'1',name:'Testgarage',address:'Teststraße',coordinate:[11,49],openingHours:'Testzeiten',priceText:"Testpreis '",sourceUrl:'https://example.invalid',coordinateSourceUrl:null,checkedAt:'2026-12-02'}];
function setup() {
  const sql = new DatabaseSync(':memory:');
  const db = {
    async execAsync(query) {sql.exec(query);},
    async runAsync(query, ...values) {return sql.prepare(query).run(...values);},
    async getAllAsync(query, ...values) {return sql.prepare(query).all(...values);},
    async withExclusiveTransactionAsync(task) {
      sql.exec('BEGIN');
      try {await task(db);sql.exec('COMMIT');} catch(e) {sql.exec('ROLLBACK');throw e;}
    },
  };
  return {repo:createRepository(db),sql};
}

test('SQLite speichert Metadaten einschließlich Preisen und Öffnungszeiten', async () => {
  const {repo,sql}=setup();
  try {await repo.initialize(metadata);assert.deepEqual(await repo.getMetadata(),metadata);} finally {sql.close();}
});

test('vollständiger XML-Snapshot überlebt einen neuen Repository-Zugriff auf dieselbe DB', async () => {
  const {repo,sql}=setup();
  try {
    await repo.initialize(metadata);
    assert.equal(await repo.getSnapshot(),null);
    const snapshot=parsePlsXml(readFileSync(new URL('./fixtures/pls-aufgabenblatt-2026-11-16.xml',import.meta.url),'utf8'));
    await repo.saveSnapshot(snapshot);
    assert.deepEqual(await repo.getSnapshot(),snapshot);
    assert.equal((await repo.getSnapshot()).carParks.length,9);
  } finally {sql.close();}
});

test('Favoriten sind dauerhaft und erneutes Metadaten-Seeding erhält sie', async () => {
  const {repo,sql}=setup();
  try {
    await repo.initialize(metadata);
    await repo.setFavorite('1',true);
    await repo.setFavorite('1',true);
    await repo.initialize(metadata);
    assert.deepEqual(await repo.getFavorites(),['1']);
    await repo.setFavorite('1',false);
    assert.deepEqual(await repo.getFavorites(),[]);
  } finally {sql.close();}
});

test('Einstellungen sind Opt-in für Ton und werden dauerhaft gespeichert', async () => {
  const {repo,sql}=setup();
  try {
    await repo.initialize(metadata);
    assert.equal((await repo.getSettings()).voiceEnabled,false);
    const settings={voiceEnabled:true,proximityEnabled:false,favoritesOnly:true};
    await repo.saveSettings(settings);
    assert.deepEqual(await repo.getSettings(),settings);
  } finally {sql.close();}
});
