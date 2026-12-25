// One JSON line is one complete generation group, not a batch of unrelated prompts.
function advantages(scores) {
  const n = scores.length;
  if (scores.every(r => r === scores[0])) return scores.map(() => 0);
  const mean = scores.reduce((a,b) => a+b, 0) / n;
  const centered = scores.map(r => r - mean);
  const sd = Math.sqrt(centered.reduce((s,d) => s + d*d, 0) / (n-1));
  if (!Number.isFinite(sd)) throw new Error('Rewards exceed numeric range');
  return centered.map(d => d / (sd + 1e-4));
}
function compare(group) {
  const {prompt, reference, completions, before, after} = group ?? {};
  if (typeof prompt !== 'string' || !prompt.trim()) throw new Error('Expected a prompt string');
  if (!Array.isArray(completions) || completions.length < 2 || completions.some(t => typeof t !== 'string'))
    throw new Error('Expected at least two completion strings');
  for (const scores of [before, after]) {
    if (!Array.isArray(scores) || scores.length !== completions.length || !scores.every(Number.isFinite))
      throw new Error('before and after must contain one finite number per completion');
  }
  const a = advantages(before), b = advantages(after);
  const rows = completions.map((text,i) => {
    const flip = (a[i] < 0 && b[i] > 0) || (a[i] > 0 && b[i] < 0);
    return {text, before:before[i], after:after[i], a:a[i], b:b[i], flip};
  });
  const flatBefore = a.every(v => v === 0), flatAfter = b.every(v => v === 0);
  const flips = rows.filter(r => r.flip).length;
  const state = flips ? `${flips} flipped` : flatAfter ? (flatBefore ? 'Flat' : 'Lost signal') : flatBefore ? 'New signal' : 'No flips';
  return {prompt, reference, rows, flips, flatBefore, flatAfter, state};
}
function parseGroups(text) {
  const groups = [];
  for (const [i,line] of text.split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    try { groups.push(compare(JSON.parse(line))); }
    catch (error) { throw new Error(`Line ${i+1}: ${error.message}`); }
  }
  if (!groups.length) throw new Error('No groups in file');
  return groups;
}
if (typeof module !== 'undefined') module.exports = {advantages, compare, parseGroups};
