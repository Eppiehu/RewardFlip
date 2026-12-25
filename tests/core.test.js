const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {advantages, compare, parseGroups} = require('../core.js');
const data = readFileSync(__dirname+'/../examples/demo.jsonl', 'utf8');
const groups = parseGroups(data);
test('sample standard deviation with epsilon outside the root', () => {
  assert.deepEqual(advantages([0,1,2]), [-1/1.0001,0,1/1.0001]);
  assert.deepEqual(advantages([0.1,0.1,0.1]), [0,0,0]);
});
test('same mean can hide a complete reversal', () => {
  assert.equal(groups[0].flips,4);
  assert.ok(groups[0].rows.every(r => r.a === -r.b));
});
test('an unchanged reward can change sign because the group changed', () => {
  const r = groups[1].rows[0];
  assert.equal(r.before,r.after);
  assert.ok(r.flip && r.a>0 && r.b<0);
});
test('losing and restoring signal are not strict flips', () => {
  assert.equal(groups[2].state,'Lost signal');
  assert.equal(groups[3].state,'New signal');
  assert.equal(groups[2].flips+groups[3].flips,0);
});
test('reject invalid rows without silently re-aligning', () => {
  const group = JSON.parse(data.split('\n')[0]);
  for (const after of [[0], [1,2,3,null], [1,2,3,Infinity]]) assert.throws(() => compare({...group,after}));
  assert.throws(() => parseGroups('\n{bad'), /Line 2/);
  assert.throws(() => parseGroups('   '), /No groups/);
});
