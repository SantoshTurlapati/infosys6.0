import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
await db.exec(`create role anon;create role authenticated;create schema auth;
create table auth.users(id uuid primary key);
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid')::uuid $$;
grant usage on schema auth to authenticated;`)
await db.exec(readFileSync(new URL('schema.sql',import.meta.url),'utf8'))
await db.exec("set role authenticated; set test.uid='00000000-0000-0000-0000-000000000001'; insert into shipments(farmer,product,location,quantity,stage) values('A','Rice','AP',50,'Packed');update shipments set stage='Delivered'")
assert.equal((await db.query('select history from shipments')).rows[0].history.length,2)
await assert.rejects(db.exec('update shipments set quantity=-1'))
await assert.rejects(db.exec("update shipments set history='[]'"))
await db.exec("set test.uid='00000000-0000-0000-0000-000000000002';delete from shipments")
assert.equal((await db.query('select * from shipments')).rows.length,0)
await db.exec("reset role;set role anon")
await assert.rejects(db.query('select * from shipments'))
await db.exec('reset role')
assert.equal((await db.query('select * from shipments')).rows.length,1)
console.log('PASS')
await db.close()
