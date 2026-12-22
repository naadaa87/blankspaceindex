/* node tools/test-smfi.js — no external services or fixtures required. */
const assert = require('node:assert/strict');
const D = require('../public/assets/js/smfi-data.js');
const E = require('../public/assets/js/smfi-engine.js');
const answers = Object.fromEntries(D.QUESTIONS.map(q => [q.id, 4]));
const gates = Object.fromEntries(D.GATES.map(g => [g.id, g.risk === 'yes' ? 'no' : 'yes']));
const basic = { area: 60, floor: 2, rent: 300, maintenance: 30, use: 'ok' };
const run = (b = {}, g = {}, a = {}) => E.evaluate({
  basic: { ...basic, ...b }, gates: { ...gates, ...g }, answers: { ...answers, ...a }
});
const standard = run(), party = standard.ranking.find(m => m.id === 'P01');
assert.equal(E.sqm(18.15, 'py'), 60);
assert.deepEqual(run({area:18.15,areaUnit:'py'}), standard);
assert.equal(standard.confidence.index, 50);
assert.equal(standard.base, 75);
assert.equal(party.S, 75.7);
assert.equal(party.E, 77.9);
assert.equal(party.scenario.revenue, 744);
assert.equal(party.scenario.profit, 75.3);
assert.equal(party.scenario.beUnits, 54);
assert.equal(party.scenario.beRate, 48.2);
assert.equal(party.scenario.target, 58);
assert.equal(party.alt.S, 65.3);
assert.equal(party.alt.scenario.profit, -92.7);
assert.equal(party.finalBand.name, '경제성 재검토');
assert.equal(standard.limit, 'economy');
assert.deepEqual(standard.deferred.map(d => d.id), ['P04','P12','P13']);
assert.equal(run({stay:true,roof:true,offer:500,sublet:true}).ranking.length, 14);
assert.equal(run({offer:500}).ranking.some(m => m.id==='P13'), false);
const offer = run({offer:500,sublet:true}).ranking.find(m => m.id==='P13');
assert.equal(offer.scenario.revenue, 500);
assert.equal(offer.scenario.profit, 128.5);
assert.equal(offer.scenario.beUnits, null);
assert.equal(E.trial(D.MODELS[12], {...basic, offer:500, sublet:true}, {rent:450}).profit, -21.5);
assert.equal(E.coreFloor({A1:39.9,A2:40,A3:40,A4:40}).triggered, true);
assert.equal(E.coreFloor({A1:40,A2:40,A3:40,A4:40}).triggered, false);
assert.equal(run({rent:100}, {}, {Q01:1,Q02:1}).limit, 'floor');
assert.equal(E.band(49.9).id, 'unfit');
assert.equal(E.band(50).id, 'hold');
assert.equal(E.band(65).id, 'cond');
assert.equal(E.band(80).id, 'fit');
assert.equal(E.modelFit(D.MODELS[11],standard.areaScores),75);
const unknown = run({}, Object.fromEntries(D.GATES.map(g => [g.id,'unknown'])));
assert.equal(unknown.confidence.index,44);
assert.equal(run({}, {G11:'no'}).limit, 'blocked');
assert.equal(run({}, {G11:'unknown'}).limit, 'need-doc');
for (const r of [
  unknown,run({use:'change'}),run({use:'unknown'}),run({rent:0}),
  run({area:0}),run({areaUnit:'unknown'}),run({rent:NaN}),run({maintenance:NaN}),run({months:0}),run({other:-1}),run({floor:0}),run({}, {}, {Q02:undefined}),
  run({}, {G11:'no'}),run({}, {G1:'yes'}),run({}, {G2:'no'}),run({}, {G3:'no'}),
  ...D.GATES.map(g => run({}, {[g.id]:'unknown'}))
]) {
  assert.equal(r.ranking.length, 0);
  assert.equal(r.scenario, null);
  assert.equal(r.overall, null);
  assert.equal(r.hybrid.length, 0);
}
assert.equal(run({rent:0, other:100}).scenario.fixed,130);
assert.equal(run({}, {G5:'yes',G12:'no'}).gates.penalty,6);
assert.equal(E.trial(D.MODELS[0],basic,{units:113}),null);
assert.equal(E.trial(D.MODELS[0],basic,{months:0}),null);
assert.equal(E.scenarios(D.MODELS[12],basic),null);
assert.equal(E.economyScore(D.MODELS[12],basic),null);
const fixture = {...D.MODELS[0],unitPrice:120000,margin:0.75,capex:2000,minArea:60,maxUnits:100};
const fixtureInput = {...basic,rent:320,maintenance:15,other:140,months:24};
const t = E.trial(fixture,fixtureInput,{units:60});
assert.equal(t.profit,65);
assert.equal(t.fixed,475);
assert.equal(t.beUnits,53);
assert.equal(t.target,63);
assert.equal(t.shortfall,440);
assert.equal(t.payback,30.8);
assert.equal(t.rentLimit,301.6);
assert.equal(E.trial(fixture,fixtureInput,{units:63}).shortfall,0);
const cap = E.trial(fixture,fixtureInput,{units:100,rent:746});
assert.equal(cap.beUnits,101);
assert.equal(cap.capacityFail,true);
assert.equal(cap.payback,null);
assert.equal(E.trial(D.MODELS[0],basic,{rent:285}).profit,90.3);

// Old study's 400 synthetic spaces, checked under the current eligibility rules.
const v = [5,4,4,3,3,4,4,3,3,3,4,4,3,3,3,4,4,4,3,5];
let checked = 0, held = 0, ties = 0;
for (const a of [answers,Object.fromEntries(D.QUESTIONS.map((q,i) => [q.id,v[i]]))])
for (const area of [30,60,100,150,300])
for (const floor of [-1,1,2,3,4])
for (const rent of [100,200,300,400,500,600,800,1000]) {
  const r = run({area,floor,rent},{},a);
  checked++;
  if (r.tied.length>1) ties++;
  if (r.ranking[0].economicHold) held++;
  assert.equal(r.ranking.length, 11);
  for (const m of r.ranking) {
    for (const x of [m,m.alt]) {
      const s=x.scenario;
      assert.ok(x.S >= 0 && x.S <= 100);
      assert.equal(x.econ.revenue,s.rows[1].revenue);
      assert.equal(s.profit,s.rows[1].profit);
      assert.ok(Number.isFinite(s.profit));
      if (s.profit <= 0 || s.capacityFail || s.shortfall > 0) {
        assert.equal(m.finalBand.name, '경제성 재검토');
      }
      if (s.capacityFail || s.profit <= 0) assert.equal(s.payback,null);
    }
  }
}
assert.equal(checked,400);
assert.ok(ties>0);
console.log('SMFI ' + E.revision + ' OK · ' + checked + ' synthetic cases, ' + ties + ' A ties, ' + held + ' first A candidates on economic hold');
