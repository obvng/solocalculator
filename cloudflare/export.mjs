// Run with node --env-file=.solo-cloud/production.env cloudflare/export.mjs
import postgres from 'postgres';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const tables = ['owners','media','categories','tags','posts','post_revisions','post_categories','post_tags','page_seo','redirects','redirect_history','security_events','seo_audit_results','site_settings','upload_rate_limits','sessions'];
const json = new Set(['editor_document','seo','related_page_keys','related_post_ids','supporting_sections','open_graph','x_card','keywords','schema_config','faq_items','previous_value','organization','social_profiles','verification_tokens','robots_rules','issues']);
const db = new DatabaseSync(':memory:');
const migrations='cloudflare/migrations/';
for(const name of readdirSync(migrations).filter(n=>n.endsWith('.sql')).sort()) db.exec(readFileSync(migrations+name,'utf8'));
assert(process.env.DATABASE_URL);
const src=postgres(process.env.DATABASE_URL,{max:1,prepare:false,connect_timeout:10});
const encode=(k,v)=>{
  if(v===null)return 'NULL';
  if(json.has(k)) v=JSON.stringify(v);
  if(v instanceof Date)return String(v.valueOf());
  if(typeof v==='boolean')return v?'1':'0';
  assert(['string','number'].includes(typeof v));
  return "CAST(X'"+Buffer.from(String(v)).toString('hex')+"' AS TEXT)";
};
const statements=[];
try {
 await src.begin('isolation level repeatable read read only', async tx=>{
  for(const table of tables){
   const rows=await tx.unsafe('SELECT * FROM '+table);
   const cols=db.prepare('pragma table_info('+table+')').all().map(c=>c.name);
   for(const row of rows){
    assert(cols.every(k=>k in row), 'Missing production columns in '+table);
    const stmt='INSERT INTO '+table+' ('+cols.map(k=>'"'+k+'"').join(',')+') VALUES ('+cols.map(k=>encode(k,row[k])).join(',')+');';
    db.exec(stmt);
    statements.push(stmt);
   }
   assert.equal(db.prepare('SELECT count(*) AS n FROM '+table).get().n,rows.length);
   console.log(table,rows.length);
  }
 });
 assert.equal(db.prepare('SELECT count(*) AS n FROM owners').get().n,1);
 assert(db.prepare("select 1 from post_revisions where slug='how-is-age-calculated-in-years-months-and-days' and is_current=1").get(),'Missing live age article');
 assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);
 mkdirSync('.solo-cloud',{recursive:true,mode:0o700});
 writeFileSync('.solo-cloud/data.sql',statements.join('\n'),{mode:0o600,flag:'wx'});
 console.log('Verified rows',statements.length,'Largest SQL bytes',Math.max(...statements.map(s=>s.length)));
} finally {await src.end();db.close()}
