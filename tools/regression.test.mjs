import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const calc = createRequire(import.meta.url)('../math-engine.js');

test('integrals reject singularities on each side, including endpoints', () => {
  for (const f of [x => 1/x, x => 1/(x*x), x => 1/(x-0.31)]) {
    for (const [a,b] of [[-1,1],[1,-1],[0,1]]) {
      assert.equal(calc.integralResult(f,a,b).converged,false);
      assert.ok(Number.isNaN(calc.integrate(f,a,b)));
    }
  }
});
test('blank, infinite and undefined limits never become zero', () => {
  for (const x of [null,'',undefined,NaN,Infinity]) {
    assert.ok(Number.isNaN(calc.integrate(() => 2,1,x)));
    assert.ok(Number.isNaN(calc.integrate(() => 2,x,1)));
  }
  assert.equal(calc.integrate(() => 2,1,0),-2);
  assert.equal(calc.integrate(x => x*x,0,0),0);
});
test('signed area, reversed bounds, absolute area and continuous curves', () => {
  for (const [f,a,b,expected] of [[x=>x*x,-1,1,2/3],[x=>x*x,1,-1,-2/3],[Math.abs,-1,1,1],[Math.sin,0,Math.PI,2]]) {
    const r=calc.integralResult(f,a,b);
    assert.equal(r.converged,true);
    assert.ok(Math.abs(r.value-expected)<1e-7);
  }
});
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const merge=runInNewContext('('+source.slice(source.indexOf('function mergeChanges('),source.indexOf('  function chooseChange(')).trim()+')');
const draft=(x,y)=>({entries:[{id:'e1',text:x},{id:'e2',text:y}]});
test('two tabs edit different entries and accept both, either order', () => {
  const base=draft('a','b'), A=draft('x^3','b'), B=draft('a','x+3');
  for (const [first,last] of [[A,B],[B,A]]) {
    const r=merge(base,first,last,()=>assert.fail('no conflict expected'));
    assert.deepEqual(Array.from(r.entries,e=>e.text),['x^3','x+3']);
  }
});
test('conflicting text requires one explicit decision, unaffected rows survive', () => {
  for(const keep of [true,false]) {
    let count=0;
    const r=merge(draft('a','b'),draft('c','b'),draft('d','e'),field=>{
      count++;assert.equal(field,'.entries/e1.text');return keep;
    });
    assert.equal(count,1);assert.equal(r.entries[0].text,keep?'c':'d');assert.equal(r.entries[1].text,'e');
  }
});
test('undo a removal without erasing a newly added row in another tab', () => {
  const base=draft('a','b'), removed=draft('a','b'), latest=draft('a','b');
  removed.entries.pop();latest.entries[1]={id:'e3',text:'c'};
  const r=merge(removed,base,latest,()=>false);
  assert.deepEqual(Array.from(r.entries,e=>e.text).sort(),['a','b','c']);
});
