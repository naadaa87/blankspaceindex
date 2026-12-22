/* node tools/test-rent-gate.js · node 내장 도구만 사용 */
const assert = require('node:assert/strict');
const rent = require('../public/assets/js/rent-check');
const gate = require('../public/assets/js/gate-check');
const calc = data => rent.calculate({...rent.base,...data});
const check = data => gate.evaluate({...gate.base,...data});
const near = (actual,expected) => assert.ok(Math.abs(actual-expected)<0.00001, actual + ' ≠ ' + expected);
const ref = calc({});
assert.equal(ref.enr,3325000);
assert.equal(Math.round(ref.enr/52),63942);
assert.equal(ref.total,3475000);
assert.equal(ref.cash*ref.T,76800000);
assert.equal(calc({premium:2400}).total,4475000);
assert.equal(calc({premium:2400}).enr,ref.enr);
const negotiation=calc({deposit:0,rent:300,free:2,term:24,cut:10});
near(negotiation.enr,2750000);
near(negotiation.target,2475000);
near(negotiation.alternatives.rent,2700000);
near(negotiation.alternatives.extra,2.2);
near(negotiation.alternatives.support,6600000);
for (const data of [{free:25},{term:0},{term:1.5},{area:0},{fee:-1},{premium:-1},{rate:NaN},{rate:101},{cut:51},{deposit:Infinity}]) {
  assert.ok(calc(data).error);
}
for (const data of [{rent:0},{free:24},{deposit:5000000},{cut:0}]) assert.equal(calc(data).alternatives,null);
let offers=0;
for (const term of [1,12,24,36,120]) for (const free of [0,0.5,1,2,8,12,24,35]) for (const cut of [0.5,5,10,50]) for (const rate of [0,3,8]) {
  const r = calc({term,free,cut,rate});
  const a = r.alternatives;
  if (!a) continue;
  offers++;
  near(a.rent*(term-free)/term+r.dep,r.target);
  near(r.R*(term-free-a.extra)/term+r.dep,r.target);
  near(r.enr-a.support/term,r.target);
  assert.ok(a.rent>=0 && a.extra+free<=term);
}
for (const area of [NaN,0,-1,Infinity]) assert.ok(check({area}).error);
const first = check({floor:'f1'});
assert.match(first.g[5].note,/지상 1층/);
assert.doesNotMatch(first.g[5].note,/2층 이상/);
assert.match(first.g[5].ask,/주 출입구/);
assert.equal(first.g[5].st,'neutral');
assert.equal(check({illegal:'yes'}).g[2].st,'warn');
assert.equal(check({illegal:'no'}).g[2].st,'ok');
assert.equal(check({useFrom:'nbh',useTo:'amuse'}).g[4].st,'warn');
assert.equal(check({useFrom:'unknown',useTo:'same'}).g[4].st,'neutral');
assert.equal(check({prev:'office'}).g[3].st,'warn');
assert.equal(check({school:'yes'}).g[6].st,'warn');
let gates=0;
for (const biz of ['food','cafe','shop','office','academy','beauty','other']) {
  for (const floor of ['b1','f1','up']) for (const area of [65.99,66,99.99,100,101]) {
    for (const door of ['yes','no','unknown']) for (const duplex of ['yes','no','unknown']) {
      const {g, food}=check({biz,floor,area,door,duplex});
      gates++;
      assert.equal(g.length,8);
      assert.ok(g.every(x=>x.n && x.doc && x.who && x.ask && ['neutral','warn'].includes(x.st)));
      const threshold=floor==='b1'?66:100;
      if (food && area>=threshold && (duplex==='yes'|| (door==='no' && duplex==='no'))) assert.equal(g[5].st,'warn');
      if (floor==='f1') assert.doesNotMatch(g[5].note,/2층 이상/);
      if (food && area<threshold) assert.match(g[5].note,/미만/);
    }
  }
}
const sample = require('./pages/samples-rent')({path:'/samples/rent/'}).body;
assert.match(sample,/63,942원/);
assert.match(sample,/73,600,000원/);
assert.equal(3066667*24-8,3200000*23);
assert.doesNotMatch(sample,/onclick=/);
assert.match(sample,/data-bsi-print/);
console.log('SRVI',offers,'scenarios × 3 alternatives, SCPI',gates,'input combinations, SRVI sample OK');
