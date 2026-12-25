const $ = id => document.getElementById(id);
const node = (className, text='', tag='div') => {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  return el;
};
const demos = [
  ['01  Fraction parser', 'Same mean reward. Every sign flipped.', 'A reads the reference as its denominator. B reads it as a fraction. Both reward exactly two answers.', 'A mean reward chart cannot tell you which answers the policy is being encouraged to repeat.'],
  ['02  Format bonus', 'The right answer still scores 1. Now it loses.', 'B adds a 1.5-point format bonus. Three wrong answers follow the format, raising the group mean above 1.', 'The first reward did not change. Its advantage did, because GRPO compares each completion to its peers.'],
  ['03  Lost signal', 'Higher reward. No group contrast.', 'B ignores case and final punctuation. Now every answer earns full credit.', 'This may be the correct scoring rule. The group no longer distinguishes completions under the reward objective.'],
  ['04  New signal', 'A flat group becomes informative.', 'B compares numeric values, not strings. Two equivalent decimals now earn credit.', 'A zero-to-positive change is not counted as a sign flip.']
];
function bar(v, scale, label) {
  const line = node('bar '+(v<0?'neg':v>0?'pos':''));
  line.dataset.label = label;
  const track = node('track'), fill = node('','','b');
  fill.style.width = 50*Math.abs(v)/scale+'%';
  fill.style[v<0?'right':'left'] = '50%';
  track.append(fill);
  const value = v!==0 && Math.abs(v)<0.0005 ? v.toExponential(1) : v.toFixed(3);
  line.append(track,node('',(v>0?'+':'')+value,'output'));
  return line;
}
function render(group) {
  $('prompt').textContent = group.prompt;
  $('reference').textContent = group.reference == null ? '' : `Reference: ${group.reference}`;
  const {rows,flips,state} = group;
  const mean = key => (rows.reduce((s,r)=>s+r[key],0)/rows.length).toFixed(3);
  $('summary').textContent = `Mean reward ${mean('before')} → ${mean('after')}   ·   ${flips} / ${rows.length} sign flips${flips ? '' : '   ·   ' + state}`;
  const scale = rows.reduce((m,r)=>Math.max(m,Math.abs(r.a),Math.abs(r.b)),1);
  $('rows').replaceChildren();
  for (const r of rows) {
    const row = node('row');
    const score = node('mono',`${r.before} → ${r.after}`);
    score.dataset.label = 'Reward A → B';
    const change = r.flip ? 'Flipped' : r.a===r.b ? 'Same' : r.b===0 ? 'To zero' : r.a===0 ? 'From zero' : 'Rescaled';
    row.append(node('text',r.text),score,bar(r.a,scale,'Advantage A'),bar(r.b,scale,'Advantage B'),node('badge'+(r.flip?' flip':''),change));
    $('rows').append(row);
  }
}
function demo(index=0) {
  const groups = parseGroups($('example').textContent);
  $('mode').textContent = 'GRPO / SYNTHETIC DEMO';
  $('error').textContent = '';
  [, $('headline').textContent, $('sub').textContent, $('note').textContent] = demos[index];
  $('tabs').replaceChildren(...demos.map(([label],i)=>{
    const b = node(i===index?'active':'',label,'button');
    b.onclick = () => demo(i);
    return b;
  }));
  render(groups[index]);
}
function report(groups) {
  const sum = fn => groups.reduce((s,g)=>s+fn(g),0);
  const flips = sum(g=>g.flips), n = sum(g=>g.rows.length);
  $('mode').textContent = 'GRPO / LOCAL FILE';
  $('headline').textContent = `${flips} of ${n} advantages flipped sign.`;
  $('sub').textContent = `${groups.length} groups · ${sum(g=>Number(!g.flatBefore && g.flatAfter))} lost signal · ${sum(g=>Number(g.flatBefore && !g.flatAfter))} gained signal`;
  $('note').textContent = 'Positive and negative advantages show relative reward within this group, not the full optimizer update.';
  const prev=node('','← Previous','button'), next=node('','Next →','button'), pos=node('');
  let i = Math.max(0,groups.findIndex(g=>g.flips));
  const refresh=()=>{
    prev.disabled = i===0; next.disabled = i===groups.length-1;
    pos.textContent = `Group ${i+1} / ${groups.length}`;
    render(groups[i]);
  };
  prev.onclick=()=>{ i--;refresh(); }; next.onclick=()=>{ i++;refresh(); };
  $('tabs').replaceChildren(prev,pos,next);
  refresh();
}
$('reset').onclick = () => demo();
$('file').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  try {
    if (file.size > 10*1024*1024) throw new Error('File exceeds 10 MiB');
    const groups = parseGroups(await file.text());
    $('error').textContent = '';
    report(groups);
  } catch (e) { $('error').textContent = 'Could not load file. '+e.message; }
};
demo();
