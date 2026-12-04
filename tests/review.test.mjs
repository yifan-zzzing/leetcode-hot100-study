import assert from 'node:assert/strict';
import ts from 'typescript';
import fs from 'node:fs';
const code=ts.transpileModule(fs.readFileSync('lib/review.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {shuffled,reconcileRound,resetRound,markRound}=await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
const ids=[1,49,128,283];
for(let k=0;k<100;k++){
 const result=shuffled(ids);
 assert.deepEqual([...result].sort((a,b)=>a-b),[1,49,128,283]);
 assert.notDeepEqual(result,ids);
}
assert.deepEqual(shuffled([]),[]);assert.deepEqual(shuffled([1]),[1]);
assert.notDeepEqual(shuffled(ids,()=>.999),ids);
let round=reconcileRound({order:[],checked:[],generation:0},ids);
const original=[...round.order];
round=markRound(round,49,true);
assert.deepEqual(round.order,original);assert.deepEqual(round.checked,[49]);
assert.deepEqual(markRound(round,49,true).checked,[49]);
assert.deepEqual(reconcileRound(round,ids),round); // navigation preserves the round
assert.deepEqual(markRound(round,49,false).checked,[]);
assert.deepEqual(markRound(round,999,true),round);
const updated=reconcileRound(round,[1,49,283,42]);
assert.deepEqual(updated.order.slice(0,-1),original.filter(id=>id!==128));
assert.equal(updated.order.at(-1),42);
assert.deepEqual(updated.checked,[49]);
assert.deepEqual(reconcileRound(updated,[1]).checked,[]);
const reset=resetRound(round);
assert.deepEqual(reset.checked,[]);assert.equal(reset.generation,1);assert.notDeepEqual(reset.order,round.order);
assert.deepEqual(round.checked,[49]); // reset doesn't mutate prior state
assert.deepEqual(ids,[1,49,128,283]);
console.log('Review shuffle, round reset, membership changes and completion isolation passed.');
