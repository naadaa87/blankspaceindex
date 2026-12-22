// Isolated D1 stub. No real database, email service or customer data.
import assert from 'node:assert/strict';
import {onRequestPost, onRequestGet} from '../functions/api/check.js';
let row, saves=0;
const env={DB:{batch:async()=>[],prepare(sql) {
  return {bind(...args) {this.args=args;return this;}, first:async()=>row,async run() {
    if (sql.startsWith('INSERT')) {
      saves++;
      const [code,created_at,payload,,,expires_at]=this.args;
      row={code,created_at,payload,expires_at};
    }
  }};
}}};
const url='https://example.org/api/check';
const post=(result,agree='yes')=>onRequestPost({env,request:new Request(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({result,agree})})});
const get=()=>onRequestGet({env,request:new Request(url+'?code='+row.code)});
const common={floor:'up',size:'l'};
const answers={...common,period:'m6',inquiry:'some',visit:'no_deal',cut:'multi'};
const result={situation:'vacant',answers,asOf:'2026-12-23',counts:{inquiry:10,visit:7,negotiation:0,contract:0}};
for (const bad of [null,{},'free text',{...result,answers:{}},{...result,counts:{inquiry:2}},{...result,counts:{inquiry:5,visit:6}},{...result,counts:{visit:-1}}]) {
  assert.equal((await post(bad)).status,422);
}
assert.equal((await post(result,'no')).status,422);
assert.equal(saves,0);
assert.equal((await post({...result,addr:'hidden',answers:{...answers,addr:'hidden'}})).status,200);
assert.deepEqual(JSON.parse(row.payload),result);
row.payload=JSON.stringify({...result,address:'hidden'});
assert.deepEqual((await (await get()).json()).result,result);
row.expires_at='2000-01-01';
assert.equal((await get()).status,410);
for(const [situation,additional] of Object.entries({
  leased:{renew:'in6',feel:'high',free:'no',issue:'often'},
  startup:{biz:'food',stage:'sign',history:'new',permit:'part'},
  trade:{dir:'buy',stage:'nego',occupy:'vacant',plan:'keep'}
})) {
  const data={situation,answers:{...common,...additional}};
  assert.equal((await post(data)).status,200);
  assert.deepEqual((await (await get()).json()).result.answers,data.answers);
}
console.log('Free result • 4 paths, agreement, field filtering, count ranges and expiry OK');
