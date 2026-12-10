import { handle } from './core.ts';
import { createHash } from 'node:crypto';

const sha = s => createHash('sha256').update(s).digest('hex');
const TOKENS = {rw: 'pd_' + 'a'.repeat(48), ro: 'pd_' + 'b'.repeat(48), gone: 'pd_' + 'c'.repeat(48), other: 'pd_' + 'd'.repeat(48)};
const T = {
  ai_tokens: [
    {id: 'k1', user_id: 'u1', name: 'codex', token_hash: sha(TOKENS.rw), can_write: true, revoked_at: null, last_used_at: null},
    {id: 'k2', user_id: 'u1', name: 'chatgpt', token_hash: sha(TOKENS.ro), can_write: false, revoked_at: null, last_used_at: null},
    {id: 'k3', user_id: 'u1', name: 'old', token_hash: sha(TOKENS.gone), can_write: true, revoked_at: '2026-10-01T00:00:00Z', last_used_at: null},
    {id: 'k4', user_id: 'u2', name: 'intruder', token_hash: sha(TOKENS.other), can_write: true, revoked_at: null, last_used_at: null}
  ],
  projects: [
    {id: 'p_dp', user_id: 'u1', name: 'Demand Plan', area: 'work', color: 'c2', archived: false},
    {id: 'p_sales', user_id: 'u1', name: 'Sales', area: 'work', color: 'c1', archived: false},
    {id: 'p_inv', user_id: 'u1', name: 'Investment', area: 'personal', color: 'c2', archived: false},
    {id: 'p_x', user_id: 'u2', name: 'SECRET OF USER 2', area: 'work', color: 'c1', archived: false}
  ],
  tasks: [
    {id: 't1', user_id: 'u1', title: 'Build the weekly report', area: 'work', project_id: 'p_sales', status: 'todo', priority: 0, due: '2026-11-13', pct: 10, notes: '', subtasks: [{t: 'Plan what is needed', done: false}, {t: 'Create a webapp', done: false}], log: [], focus_date: null, done_date: null, created_at: '2026-10-20T00:00:00Z'},
    {id: 't2', user_id: 'u1', title: 'Plan next quarter', area: 'work', project_id: 'p_dp', status: 'doing', priority: 2, due: '2026-11-03', pct: 0, notes: 'n', subtasks: [], log: [], focus_date: '2026-11-02', done_date: null, created_at: '2026-11-02T00:00:00Z'},
    {id: 't3', user_id: 'u1', title: 'Late thing', area: 'personal', project_id: null, status: 'blocked', priority: 1, due: '2026-10-30', pct: 0, notes: '', subtasks: [], log: [], focus_date: null, done_date: null, created_at: '2026-10-01T00:00:00Z'},
    {id: 'tx', user_id: 'u2', title: 'USER 2 PRIVATE TASK', area: 'work', project_id: 'p_x', status: 'todo', priority: 2, due: null, pct: 0, notes: '', subtasks: [], log: [], focus_date: null, done_date: null, created_at: '2026-10-01T00:00:00Z'}
  ],
  deleted_tasks: [],
  todos: [
    {id: 'd1', user_id: 'u1', text: 'Call my manager', day: '2026-11-02', done: false, done_at: null, created_at: '2026-11-01T01:00:00Z'},
    {id: 'd2', user_id: 'u1', text: 'Buy moisturizer', day: '2026-11-01', done: false, done_at: null, created_at: '2026-11-01T02:00:00Z'},
    {id: 'd3', user_id: 'u1', text: 'Book a haircut', day: '2026-11-05', done: false, done_at: null, created_at: '2026-11-01T03:00:00Z'},
    {id: 'd4', user_id: 'u1', text: 'Look into a standing desk', day: null, done: false, done_at: null, created_at: '2026-11-01T04:00:00Z'},
    {id: 'dx', user_id: 'u2', text: 'USER 2 PRIVATE TODO', day: '2026-11-02', done: false, done_at: null, created_at: '2026-11-01T05:00:00Z'}
  ],
  notes: [{id: 'n1', user_id: 'u1', body: 'call supplier about bags tmrw, and prep Q1 plan by 15 jan', status: 'inbox', items: [], created_at: '2026-11-01T01:00:00Z'}, {id: 'n2', user_id: 'u1', body: 'just a thought', status: 'note', items: [], created_at: '2026-11-01T02:00:00Z'}, {id: 'nx', user_id: 'u2', body: 'not mine', status: 'inbox', items: [], created_at: '2026-11-01T03:00:00Z'}],
  external_events: [], planner_blocks: [], deadline_moves: [{id: 'm1', user_id: 'u1', task_id: 't2', from_due: '2026-11-01', to_due: '2026-11-03', moved_at: '2026-11-01T03:00:00Z', moved_by: 'app'}],
  checkins: [{user_id: 'u1', date: '2026-11-02', body: 2, mind: 2, mode: 'relax', note: '', wrap: ''}, {user_id: 'u2', date: '2026-11-02', body: 5, mind: 5, mode: 'push', note: 'u2', wrap: ''}]
};
const OPS = [];
function from(t){
  let op = 'select', payload, fl = [], rng, ord;
  const api = {
    select(){ return api; }, delete(){ op = 'delete'; return api; }, insert(r){ op = 'insert'; payload = r; return api; }, update(r){ op = 'update'; payload = r; return api; },
    eq(k, v){ fl.push([k, v]); return api; }, order(k){ ord = k; return api; }, range(a, b){ rng = [a, b]; return api; },
    then(res, rej){ return Promise.resolve().then(run).then(res, rej); }
  };
  const match = r => fl.every(([k, v]) => r[k] === v);
  function run(){
    OPS.push(op + ':' + t);
    if(op === 'select'){ let o = T[t].filter(match); if(ord) o = o.slice().sort((a, b) => String(a[ord]).localeCompare(String(b[ord]))); if(rng) o = o.slice(rng[0], rng[1] + 1); return {data: JSON.parse(JSON.stringify(o)), error: null}; }
    if(op === 'insert'){ T[t].push(payload); return {error: null}; }
    if(op === 'delete'){ T[t] = T[t].filter(r => !match(r)); return {error: null}; }
    if(op === 'update'){ T[t].filter(match).forEach(r => Object.assign(r, payload)); return {error: null}; }
  }
  return api;
}
// planner_apply as the database runs it: check what the caller read, then change everything or nothing
const db = {from, rpc(name, a){ return Promise.resolve().then(() => {
  OPS.push('rpc:' + name);
  if(name !== 'planner_apply' || T.__noRpc) return {error: {message: 'Could not find the function public.' + name + ' in the schema cache'}};
  if(T.__rpcFail) return {error: {message: T.__rpcFail}};
  const cur = T.planner_blocks.filter(b => b.user_id === a.p_user && b.day === a.p_day);
  if(a.p_expected.length !== cur.length || !a.p_expected.every(e => cur.some(c => c.id === e.id && (e.updated_at == null || e.updated_at === c.updated_at)))) return {error: {message: 'planner_changed'}};
  let next = T.planner_blocks.filter(b => !(b.user_id === a.p_user && b.day === a.p_day && a.p_delete.includes(b.id)));
  for(const r of a.p_upsert){
    if(r.minutes < 5 || r.minutes > 720) return {error: {message: 'check constraint violated'}};
    const i = next.findIndex(b => b.id === r.id);
    if(i >= 0) next[i] = Object.assign({}, next[i], r, {updated_at: 'U' + OPS.length}); else next.push(Object.assign({updated_at: 'U' + OPS.length}, r, {user_id: a.p_user, day: a.p_day}));
  }
  T.planner_blocks = next; return {error: null};
}); }};
let NOW = new Date('2026-11-02T05:00:00Z');
const deps = {db, tz: 'Asia/Bangkok', now: () => NOW};

let n = 0, bad = 0;
const ok = (cond, msg, extra) => { n++; if(!cond){ bad++; console.log('FAIL:', msg, extra !== undefined ? JSON.stringify(extra).slice(0, 300) : ''); } };
async function post(body, token, via = 'header'){
  const url = 'https://x.test/functions/v1/mcp' + (via === 'query' ? '?key=' + token : '');
  const headers = {'content-type': 'application/json'}; if(token && via === 'header') headers.authorization = 'Bearer ' + token;
  const r = await handle(new Request(url, {method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body)}), deps);
  const txt = await r.text(); return {status: r.status, json: txt ? JSON.parse(txt) : null};
}
let id = 0;
const call = async (name, args, token = TOKENS.rw) => { const r = await post({jsonrpc: '2.0', id: ++id, method: 'tools/call', params: {name, arguments: args}}, token); return {status: r.status, err: r.json.result?.isError, data: (() => { try{ return JSON.parse(r.json.result.content[0].text); }catch{ return r.json.result?.content?.[0]?.text; } })(), raw: r.json}; };

// protocol + auth
let r = await post({jsonrpc: '2.0', id: 1, method: 'initialize', params: {protocolVersion: '2025-03-26', capabilities: {}, clientInfo: {name: 't', version: '1'}}}, TOKENS.rw);
ok(r.status === 200 && r.json.result.protocolVersion === '2025-03-26' && r.json.result.serverInfo.name === 'progress-dashboard' && r.json.result.instructions.includes('restore_task'), 'initialize', r);
r = await post({jsonrpc: '2.0', method: 'notifications/initialized'}, TOKENS.rw); ok(r.status === 202, 'notification returns 202', r);
r = await post({jsonrpc: '2.0', id: 2, method: 'tools/list'}, TOKENS.rw);
const names = r.json.result.tools.map(t => t.name);
ok(names.length === 35 && ['delete_task', 'save_checkin', 'restore_task', 'list_todos', 'add_todo', 'update_todo', 'get_planner', 'set_planner', 'edit_planner_block', 'edit_subtask', 'gateway_info'].every(n => names.includes(n)), 'tool list has 35', names);
ok(r.json.result.tools.find(t => t.name === 'delete_task').annotations.destructiveHint === true && r.json.result.tools.find(t => t.name === 'update_task').annotations.destructiveHint === false, 'only delete_task is flagged destructive');
ok(r.json.result.tools.every(t => t.inputSchema.type === 'object' && t.annotations), 'schemas and annotations present');
ok(r.json.result.tools.find(t => t.name === 'list_tasks').annotations.readOnlyHint === true && r.json.result.tools.find(t => t.name === 'add_task').annotations.readOnlyHint === false, 'readOnlyHint set correctly');
r = await post({jsonrpc: '2.0', id: 3, method: 'tools/list'}, 'pd_wrong' + 'x'.repeat(40)); ok(r.status === 401, 'wrong token -> 401', r);
r = await post({jsonrpc: '2.0', id: 3, method: 'tools/list'}, TOKENS.gone); ok(r.status === 401, 'revoked token -> 401', r);
r = await post({jsonrpc: '2.0', id: 3, method: 'tools/list'}, undefined); ok(r.status === 401, 'no token -> 401', r);
r = await post({jsonrpc: '2.0', id: 3, method: 'tools/list'}, TOKENS.ro, 'query'); ok(r.status === 200, 'token via ?key= works (for ChatGPT)', r);
r = await post('{not json', TOKENS.rw); ok(r.status === 400 && r.json.error.code === -32700, 'bad json -> parse error', r);
r = await post({jsonrpc: '2.0', id: 9, method: 'nope'}, TOKENS.rw); ok(r.json.error.code === -32601, 'unknown method', r);
r = await post([{jsonrpc: '2.0', id: 1, method: 'ping'}, {jsonrpc: '2.0', id: 2, method: 'tools/list'}], TOKENS.rw); ok(Array.isArray(r.json) && r.json.length === 2, 'batch', r);
const get = await handle(new Request('https://x.test/', {method: 'GET'}), deps); ok(get.status === 405, 'GET -> 405');
ok(T.ai_tokens[0].last_used_at !== null, 'last_used_at recorded');

// reads + isolation
let c = await call('get_overview', {});
ok(c.data.today === '2026-11-02', 'today uses Asia/Bangkok date', c.data.today);
ok(c.data.counts.open === 3 && c.data.counts.overdue === 1 && c.data.counts.blocked === 1 && c.data.counts.in_todays_priority === 1, 'overview counts', c.data.counts);
ok(!JSON.stringify(c.data).includes('USER 2') && !JSON.stringify(c.data).includes('SECRET OF USER 2'), 'overview leaks nothing from user 2');
ok(c.data.latest_checkin.mode === 'relax', 'latest checkin is own', c.data.latest_checkin);
c = await call('list_tasks', {status: 'all', include_details: true});
ok(c.data.total_matching === 3 && !JSON.stringify(c.data).includes('USER 2'), 'list_tasks isolated to owner', c.data.total_matching);
ok(c.data.tasks[0].id === 't2' && c.data.tasks[0].priority === 'Urgent', 'sorted by priority first', c.data.tasks.map(t => t.id));
c = await call('list_tasks', {category: 'demand plan'}); ok(c.data.tasks.length === 1 && c.data.tasks[0].id === 't2', 'filter by category (case-insensitive)');
c = await call('list_tasks', {search: 'webapp'}); ok(c.data.tasks.length === 1 && c.data.tasks[0].id === 't1', 'search finds subtask text');
c = await call('list_tasks', {min_priority: 'High', area: 'Company'}); ok(c.data.tasks.length === 1 && c.data.tasks[0].id === 't2', 'min_priority + area');
c = await call('get_task', {id: 'tx'}); ok(c.err === true && /No task with id/.test(c.data), 'cannot read user 2 task by id', c.data);
c = await call('get_task', {id: 't1'}); ok(c.data.subtasks.length === 2 && c.data.category === 'Sales', 'get_task detail', c.data);
c = await call('list_categories', {}); ok(c.data.categories.length === 3 && !JSON.stringify(c.data).includes('SECRET'), 'categories isolated');
c = await call('get_readiness', {days: 7}); ok(c.data.checkins.length === 1 && c.data.checkins[0].mode === 'relax', 'readiness isolated', c.data);

// prioritisation (read-only)
c = await call('suggest_priorities', {count: 5}, TOKENS.ro);
ok(!c.err && c.data.full_ranking[0].id === 't2' && c.data.full_ranking[0].score === 93, 'suggest: Urgent+due tomorrow+doing+picked ranks first with score 93', c.data.full_ranking && c.data.full_ranking.map(x => [x.id, x.score]));
ok(c.data.full_ranking[0].reasons.includes('Urgent priority') && c.data.full_ranking[0].reasons.includes('Due tomorrow') && c.data.full_ranking[0].reasons.includes('Already in progress'), 'suggest: reasons are stated', c.data.full_ranking[0].reasons);
ok(c.data.suggested_todays_priority.map(x => x.id).join() === 't2,t1', 'suggest: blocked task excluded from the suggested list', c.data.suggested_todays_priority.map(x => x.id));
ok(c.data.blocked_needing_attention.length === 1 && c.data.blocked_needing_attention[0].id === 't3' && c.data.blocked_needing_attention[0].reasons.some(x => /Overdue by 3 days/.test(x)) && c.data.blocked_needing_attention[0].reasons.some(x => /Blocked/.test(x)), 'suggest: blocked + overdue surfaced with reasons', c.data.blocked_needing_attention);
ok(c.data.readiness_today && c.data.readiness_today.mode === 'relax' && /short list/.test(c.data.readiness_today.note), 'suggest: mentions the owner\'s mode as a note only');
ok(c.data.suggested_todays_priority.length === 2 && !JSON.stringify(c.data).includes('USER 2'), 'suggest: count is a hint (not padded) and nothing from user 2');
c = await call('suggest_priorities', {count: 1}); ok(c.data.suggested_todays_priority.length === 1, 'suggest: respects count');
c = await call('suggest_priorities', {category: 'Sales'}); ok(c.data.full_ranking.length === 1 && c.data.full_ranking[0].id === 't1', 'suggest: category filter');
const before = JSON.stringify(T.tasks); await call('suggest_priorities', {}); ok(JSON.stringify(T.tasks) === before, 'suggest changes nothing');

// set_task_priorities (validate first, then apply)
c = await call('set_task_priorities', {items: [{id: 't1', priority: 'High'}, {id: 'nope', priority: 'Urgent'}]});
ok(c.err && T.tasks.find(t => t.id === 't1').priority === 0, 'set_task_priorities: one bad id means nothing is changed', c.data);
c = await call('set_task_priorities', {items: [{id: 't1', priority: 'High'}, {id: 'tx', priority: 'Urgent'}]});
ok(c.err && T.tasks.find(t => t.id === 't1').priority === 0 && T.tasks.find(t => t.id === 'tx').priority === 2, 'set_task_priorities: cannot touch user 2 task, and nothing partial', c.data);
c = await call('set_task_priorities', {items: [{id: 't1', priority: 'bogus'}]}); ok(c.err && /priority must be/.test(c.data), 'set_task_priorities: bad level rejected');
c = await call('set_task_priorities', {items: [{id: 't1', priority: 'High'}, {id: 't2', priority: 'Urgent'}]});
ok(c.data.ok && c.data.changed === 1 && c.data.unchanged === 1 && c.data.details[0].from === 'Normal' && c.data.details[0].to === 'High' && T.tasks.find(t => t.id === 't1').priority === 1 && T.tasks.find(t => t.id === 't1').updated_by === 'codex', 'set_task_priorities: applies only real changes and records who', c.data);
c = await call('set_task_priorities', {items: []}); ok(c.err, 'set_task_priorities: empty list rejected');
c = await call('set_task_priorities', {items: Array.from({length: 51}, () => ({id: 't1', priority: 'High'}))}); ok(c.err, 'set_task_priorities: more than 50 rejected');
T.tasks.find(t => t.id === 't1').priority = 0; // restore for later checks

// set_todays_priority
c = await call('set_todays_priority', {ids: ['t1']});
ok(c.data.ok && T.tasks.find(t => t.id === 't1').focus_date === '2026-11-02' && T.tasks.find(t => t.id === 't2').focus_date === null && c.data.todays_priority.length === 1, 'set_todays_priority replace: new list set, old pick cleared', c.data);
c = await call('set_todays_priority', {ids: ['t2'], mode: 'add'}); ok(c.data.todays_priority.length === 2, 'set_todays_priority add keeps the others', c.data.todays_priority);
c = await call('set_todays_priority', {ids: ['t1'], mode: 'remove'}); ok(T.tasks.find(t => t.id === 't1').focus_date === null && c.data.todays_priority.length === 1, 'set_todays_priority remove');
c = await call('set_todays_priority', {ids: ['tx']}); ok(c.err && T.tasks.find(t => t.id === 'tx').focus_date === null, 'set_todays_priority: cannot pick user 2 task');
c = await call('set_todays_priority', {ids: ['t1', 'nope']}); ok(c.err && T.tasks.find(t => t.id === 't1').focus_date === null, 'set_todays_priority: unknown id means nothing changes');
c = await call('set_todays_priority', {ids: ['t1'], mode: 'wipe'}); ok(c.err, 'set_todays_priority: bad mode rejected');
c = await call('set_todays_priority', {ids: Array.from({length: 21}, (_, i) => 'x' + i)}); ok(c.err, 'set_todays_priority: more than 20 rejected');
T.tasks.push({id: 'tdone', user_id: 'u1', title: 'Finished', area: 'work', project_id: null, status: 'done', priority: 0, due: null, pct: 100, notes: '', subtasks: [], log: [], focus_date: null, done_date: '2026-11-01', created_at: '2026-10-01T00:00:00Z'});
c = await call('set_todays_priority', {ids: ['tdone']}); ok(c.err && /already done/.test(c.data), 'set_todays_priority: done task cannot be picked');
c = await call('set_todays_priority', {ids: ['t1']}, TOKENS.ro); ok(c.err && /read-only/.test(c.data), 'set_todays_priority blocked for read-only token');
c = await call('set_task_priorities', {items: [{id: 't1', priority: 'High'}]}, TOKENS.ro); ok(c.err && /read-only/.test(c.data), 'set_task_priorities blocked for read-only token');
T.tasks.splice(T.tasks.findIndex(t => t.id === 'tdone'), 1);
await call('set_todays_priority', {ids: ['t2'], mode: 'replace'}); // back to the starting state: only t2 picked

// hardening
for(const bad of ['pd_' + 'A'.repeat(48), 'pd_' + 'a'.repeat(47), 'pd_' + 'a'.repeat(49), 'x' + 'a'.repeat(50), 'pd_' + 'g'.repeat(48), "pd_' or 1=1 --" + 'a'.repeat(40)]){
  r = await post({jsonrpc: '2.0', id: 1, method: 'ping'}, bad); ok(r.status === 401, 'malformed token rejected before the database: ' + bad.slice(0, 18), r.status);
}
r = await post({jsonrpc: '2.0', id: 1, method: 'tools/call', params: {name: 'add_task', arguments: {title: 'x'.repeat(150000)}}}, TOKENS.rw); ok(r.status === 413, 'oversized request -> 413', r.status);
r = await post(Array.from({length: 21}, (_, i) => ({jsonrpc: '2.0', id: i + 1, method: 'ping'})), TOKENS.rw); ok(r.status === 400, 'batch over 20 rejected', r.status);
c = await call('add_task', {title: 'many', category: 'Demand Plan', due: 'today', subtasks: Array.from({length: 101}, (_, i) => 's' + i)}); ok(c.err && /At most 100/.test(c.data), 'subtask cap enforced');
c = await call('add_task', {title: 'x'.repeat(301), category: 'Demand Plan', due: 'today'}); ok(c.err && /too long/.test(c.data), 'title length cap');
c = await call('log_progress', {id: 't2', text: 'y'.repeat(2001)}); ok(c.err && /too long/.test(c.data), 'log length cap');
c = await call('nope_tool', {}); ok(c.raw.error && c.raw.error.code === -32602, 'unknown tool is a protocol error');
{ // database failures must not leak internal details to the AI
  const failing = {from: t => { const real = from(t); const o = Object.create(real); o.insert = () => ({then: (res) => res({error: {message: 'SECRET internal detail: relation "tasks" violates something'}})}); return o; }};
  const rr = await handle(new Request('https://x.test/', {method: 'POST', headers: {'content-type': 'application/json', authorization: 'Bearer ' + TOKENS.rw}, body: JSON.stringify({jsonrpc: '2.0', id: 5, method: 'tools/call', params: {name: 'add_task', arguments: {title: 'will fail', category: 'Demand Plan', due: 'today'}}})}), {db: failing, tz: 'Asia/Bangkok', now: deps.now});
  const txt = await rr.text(); ok(!txt.includes('SECRET') && /Something went wrong/.test(txt), 'database errors are not leaked to the AI', txt.slice(0, 200));
}

// writes
c = await call('add_task', {title: 'Send Q4 forecast', category: 'Demand Plan', priority: 'High', due: 'tomorrow', subtasks: ['Draft', 'Review'], add_to_todays_priority: true});
const added = T.tasks.find(t => t.title === 'Send Q4 forecast');
ok(c.data.ok && added && added.user_id === 'u1' && added.project_id === 'p_dp' && added.area === 'work' && added.priority === 1 && added.due === '2026-11-03' && added.focus_date === '2026-11-02' && added.updated_by === 'codex' && added.subtasks.length === 2 && added.status === 'todo', 'add_task row', added);
c = await call('add_task', {title: 'x', category: 'Nope', due: 'today'}); ok(c.err && /No category named/.test(c.data) && /Demand Plan/.test(c.data), 'unknown category explains options', c.data);
c = await call('add_task', {title: 'Buy gift', category: 'Investment', due: '2026-12-01'}); ok(c.data.ok && T.tasks.at(-1).area === 'personal' && T.tasks.at(-1).project_id === 'p_inv', 'personal task under its category');
c = await call('add_task', {title: 'No deadline', category: 'Demand Plan'}); ok(c.err && /deadline/.test(c.data), 'add_task without a deadline is refused', c.data);
c = await call('add_task', {title: 'No category', due: 'today'}); ok(c.err && /category/.test(c.data), 'add_task without a category is refused', c.data);
c = await call('update_task', {id: 't2', status: 'Awaiting Approval'}); ok(c.data.ok && T.tasks.find(t => t.id === 't2').status === 'awaiting', 'status Awaiting Approval is accepted and stored as awaiting', c.data);
c = await call('suggest_priorities', {}); ok(!c.data.suggested_todays_priority.some(x => x.id === 't2') && c.data.awaiting_approval.some(x => x.id === 't2'), 'awaiting tasks are not suggested for today and are listed separately', c.data);
T.tasks.find(t => t.id === 't2').status = 'todo';
c = await call('update_task', {id: 't2', due: ''}); ok(c.err && /deadline/.test(c.data) && T.tasks.find(t => t.id === 't2').due === '2026-11-03', 'a deadline cannot be cleared', c.data);
c = await call('add_task', {title: 'bad date', category: 'Demand Plan', due: '12/01/2026'}); ok(c.err && /YYYY-MM-DD/.test(c.data), 'bad date rejected');
c = await call('add_task', {title: '   ', category: 'Demand Plan', due: 'today'}); ok(c.err, 'empty title rejected');
c = await call('update_task', {id: 't1', status: 'doing', priority: 'Urgent', due: '2026-11-20', category: 'Investment'});
const t1 = T.tasks.find(t => t.id === 't1');
ok(c.data.ok && t1.status === 'doing' && t1.priority === 2 && t1.due === '2026-11-20' && t1.project_id === 'p_inv' && t1.area === 'personal' && t1.updated_by === 'codex' && t1.touch_date === '2026-11-02', 'update_task fields, new deadline, moves category/area', t1);
c = await call('update_task', {id: 't1'}); ok(c.err && /Nothing to change/.test(c.data), 'empty update rejected');
c = await call('update_task', {id: 'tx', title: 'hacked'}); ok(c.err && T.tasks.find(t => t.id === 'tx').title === 'USER 2 PRIVATE TASK', 'cannot modify user 2 task', c.data);
c = await call('complete_task', {id: 't3'}); const t3 = T.tasks.find(t => t.id === 't3'); ok(c.data.task.status === 'done' && t3.pct === 100 && t3.done_date === '2026-11-02', 'complete_task', t3);
c = await call('update_task', {id: 't3', status: 'todo'}); ok(t3.done_date === null && t3.status === 'todo', 'reopen clears done_date', t3);
c = await call('add_subtask', {id: 't2', text: 'Check capacity'}); ok(T.tasks.find(t => t.id === 't2').subtasks.length === 1, 'add_subtask');
c = await call('set_subtask_done', {id: 't2', index: 0}); ok(c.data.task.progress_pct === 100 && c.data.task.subtasks[0].done, 'set_subtask_done drives progress', c.data);
c = await call('set_subtask_done', {id: 't2', index: 5}); ok(c.err && /out of range/.test(c.data), 'subtask index range check');
c = await call('log_progress', {id: 't2', text: 'Supplier confirmed.'}); const lg = T.tasks.find(t => t.id === 't2').log; ok(lg.length === 1 && lg[0].d === '2026-11-02' && lg[0].by === 'codex', 'log_progress', lg);
c = await call('add_category', {name: 'AI Project', area: 'Company'}); ok(c.data.ok && T.projects.find(p => p.name === 'AI Project').user_id === 'u1', 'add_category');
c = await call('add_category', {name: 'ai project', area: 'Company'}); ok(c.err && /already exists/.test(c.data), 'duplicate category rejected');

// read-only token
for(const [name, args] of [['add_task', {title: 'nope'}], ['update_task', {id: 't1', title: 'nope'}], ['complete_task', {id: 't1'}], ['add_subtask', {id: 't1', text: 'n'}], ['set_subtask_done', {id: 't1', index: 0}], ['log_progress', {id: 't1', text: 'n'}], ['add_category', {name: 'n', area: 'Company'}], ['save_checkin', {body: 3, mind: 3, mode: 'standard'}], ['delete_task', {id: 't1'}], ['restore_task', {id: 't1'}], ['add_todo', {text: 'n'}], ['update_todo', {id: 'd1', done: true}]]){
  c = await call(name, args, TOKENS.ro); ok(c.err && /read-only/.test(c.data), 'read-only token blocked on ' + name, c.data);
}
ok(!T.tasks.some(t => t.title === 'nope'), 'nothing written by read-only token');
c = await call('get_overview', {}, TOKENS.ro); ok(c.data.counts, 'read-only token can read');
c = await call('list_tasks', {}, TOKENS.other); ok(c.data.total_matching === 1 && c.data.tasks[0].title === 'USER 2 PRIVATE TASK', "other user's token sees only their own data", c.data);

// check-in by AI
c = await call('save_checkin', {body: 4, mind: 3, mode: 'Standard', note: 'Slept well'});
let ci = T.checkins.find(x => x.user_id === 'u1' && x.date === '2026-11-02');
ok(c.data.created === false && ci.body === 4 && ci.mind === 3 && ci.mode === 'standard' && ci.updated_by === 'codex', 'save_checkin updates today (existing row)', ci);
T.checkins = T.checkins.filter(x => !(x.user_id === 'u1' && x.date === '2026-11-02'));
c = await call('save_checkin', {body: 2, mind: 4, mode: 'maintain'});
ci = T.checkins.find(x => x.user_id === 'u1' && x.date === '2026-11-02');
ok(c.data.created === true && ci.body === 2 && ci.mode === 'maintain' && ci.note === '' && ci.updated_by === 'codex' && ci.checked_at, 'save_checkin creates today', ci);
c = await call('save_checkin', {closing_note: 'Done what mattered'}); ok(c.data.ok && T.checkins.find(x => x.user_id === 'u1' && x.date === '2026-11-02').wrap === 'Done what mattered' && T.checkins.find(x => x.user_id === 'u1' && x.date === '2026-11-02').body === 2, 'closing note keeps the rest');
c = await call('save_checkin', {date: '2026-11-01', body: 3}); ok(c.err && /needs body, mind and mode/.test(c.data), 'new check-in needs all three');
c = await call('save_checkin', {body: 6, mind: 3, mode: 'push', date: '2026-11-01'}); ok(c.err && /1 to 5/.test(c.data), 'score range');
c = await call('save_checkin', {body: 3, mind: 3, mode: 'turbo', date: '2026-11-01'}); ok(c.err && /mode must be/.test(c.data), 'mode validated');
c = await call('save_checkin', {body: 3, mind: 3, mode: 'push', date: '2026-11-09'}); ok(c.err && /within the last 30/.test(c.data), 'future date rejected');
c = await call('get_readiness', {}); ok(c.data.checkins.length === 1 && c.data.checkins[0].mode === 'maintain', 'get_readiness sees the AI-saved check-in');
ok(T.checkins.find(x => x.user_id === 'u2').note === 'u2', "other user's check-in untouched");

// delete + restore
c = await call('delete_task', {id: 't3'});
ok(c.data.ok && !T.tasks.some(t => t.id === 't3') && T.deleted_tasks.length === 1 && T.deleted_tasks[0].data.title === 'Late thing' && T.deleted_tasks[0].deleted_by === 'codex', 'delete_task removes and keeps a copy', T.deleted_tasks);
c = await call('delete_task', {id: 'tx'}); ok(c.err && T.tasks.some(t => t.id === 'tx'), 'cannot delete user 2 task');
c = await call('list_deleted_tasks', {}); ok(c.data.deleted.length === 1 && c.data.deleted[0].id === 't3', 'list_deleted_tasks');
c = await call('restore_task', {id: 't3'}); ok(c.data.ok && T.tasks.some(t => t.id === 't3' && t.title === 'Late thing' && t.user_id === 'u1') && T.deleted_tasks.length === 0, 'restore_task brings it back');
c = await call('restore_task', {id: 't3'}); ok(c.err, 'restore with nothing deleted is an error');
c = await call('list_deleted_tasks', {}, TOKENS.ro); ok(c.data.deleted.length === 0, 'read-only token can list trash');

{ // a database fault while checking the token is a 500, not a misleading 401
  const broken = {from: () => { const o = {select: () => o, eq: () => o, then: (res) => res({data: null, error: {message: 'SECRET db detail'}})}; return o; }};
  const rr = await handle(new Request('https://x.test/', {method: 'POST', headers: {'content-type': 'application/json', authorization: 'Bearer ' + TOKENS.rw}, body: '{}'}), {db: broken, tz: 'Asia/Bangkok', now: deps.now});
  const txt = await rr.text(); ok(rr.status === 500 && !txt.includes('SECRET'), 'db fault while checking token -> 500 without details', rr.status);
}

{ // other ways a client may present the token, and a flexible preflight
  const viaBare = await handle(new Request('https://x.test/', {method: 'POST', headers: {'content-type': 'application/json', authorization: TOKENS.rw}, body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'ping'})}), deps);
  ok(viaBare.status === 200, 'bare token in Authorization works');
  const viaKey = await handle(new Request('https://x.test/', {method: 'POST', headers: {'content-type': 'application/json', 'x-api-key': TOKENS.rw}, body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'ping'})}), deps);
  ok(viaKey.status === 200, 'x-api-key works');
  const pf = await handle(new Request('https://x.test/', {method: 'OPTIONS', headers: {'access-control-request-headers': 'authorization, accept, x-anything'}}), deps);
  ok(pf.status === 204 && pf.headers.get('access-control-allow-headers') === 'authorization, accept, x-anything', 'preflight echoes requested headers');
}

// to-do list
c = await call('list_todos', {});
ok(c.data.today.length === 2 && c.data.today[0].text === 'Buy moisturizer' && c.data.today[0].carried_over_from === '2026-11-01' && c.data.coming_up.length === 1 && c.data.someday.length === 1 && c.data.done_today.length === 0, 'list_todos groups today, coming up and someday', c.data);
ok(!JSON.stringify(c.data).includes('USER 2'), "list_todos never shows another user's items");
c = await call('add_todo', {text: 'Pick up the dry cleaning'}); const nt = T.todos.find(x => x.text === 'Pick up the dry cleaning');
ok(c.data.ok && nt && nt.user_id === 'u1' && nt.day === '2026-11-02' && nt.done === false && nt.updated_by === 'codex', 'add_todo defaults to today', nt);
c = await call('add_todo', {text: 'Tomorrow thing', day: 'tomorrow'}); ok(T.todos.find(x => x.text === 'Tomorrow thing').day === '2026-11-03', 'add_todo tomorrow');
c = await call('add_todo', {text: 'Whenever thing', day: 'someday'}); ok(T.todos.find(x => x.text === 'Whenever thing').day === null, 'add_todo someday has no day');
c = await call('add_todo', {text: '   '}); ok(c.err, 'empty to-do rejected');
c = await call('add_todo', {text: 'y'.repeat(301)}); ok(c.err && /too long/.test(c.data), 'to-do length cap');
c = await call('add_todo', {text: 'bad day', day: '12/01/2026'}); ok(c.err && /YYYY-MM-DD/.test(c.data), 'bad day rejected');
c = await call('update_todo', {id: 'd1', done: true}); const d1 = T.todos.find(x => x.id === 'd1');
ok(c.data.ok && d1.done === true && d1.done_at === '2026-11-02T05:00:00.000Z' && d1.updated_by === 'codex', 'update_todo ticks off', d1);
c = await call('list_todos', {}); ok(c.data.done_today.length === 1 && c.data.done_today[0].id === 'd1' && c.data.today.every(x => x.id !== 'd1'), 'done item moves to done_today');
c = await call('update_todo', {id: 'd1', done: false}); ok(T.todos.find(x => x.id === 'd1').done === false && T.todos.find(x => x.id === 'd1').done_at === null, 'update_todo reopens');
c = await call('update_todo', {id: 'd3', day: 'today', text: 'Book a haircut this week'}); ok(T.todos.find(x => x.id === 'd3').day === '2026-11-02' && T.todos.find(x => x.id === 'd3').text === 'Book a haircut this week', 'update_todo edits text and day');
c = await call('update_todo', {id: 'dx', done: true}); ok(c.err && T.todos.find(x => x.id === 'dx').done === false, 'cannot change user 2 to-do');
c = await call('update_todo', {id: 'd3'}); ok(c.err && /Nothing to change/.test(c.data), 'empty to-do update rejected');
c = await call('list_todos', {}, TOKENS.ro); ok(c.data.today && !c.err, 'read-only token can list to-dos');
{ // table not created yet
  const noTable = {from: t => { if(t !== 'todos') return from(t); const o = {select: () => o, eq: () => o, order: () => o, range: () => o, then: res => res({data: null, error: {message: 'relation "public.todos" does not exist'}})}; return o; }};
  const rr = await handle(new Request('https://x.test/', {method: 'POST', headers: {'content-type': 'application/json', authorization: 'Bearer ' + TOKENS.rw}, body: JSON.stringify({jsonrpc: '2.0', id: 7, method: 'tools/call', params: {name: 'list_todos', arguments: {}}})}), {db: noTable, tz: 'Asia/Bangkok', now: deps.now});
  const txt = await rr.text(); ok(/not set up in the database yet/.test(txt) && !/relation/.test(txt.replace('not set up', '')), 'missing to-do table gives a plain message', txt.slice(0, 200));
}

// ---- calendar, deadlines, planner ----
c = await call('sync_calendar_events', {from: '2026-11-02', to: '2026-11-08', events: [
  {id: 'g1', title: 'Factory meeting', date: '2026-11-03', start_time: '9:00', end_time: '10:30', calendar: 'Work'},
  {id: 'g2', title: 'Holiday', date: '2026-11-05', end_date: '2026-11-06', all_day: true}]});
ok(c.data.ok && c.data.added === 2 && T.external_events.length === 2 && T.external_events[0].start_time === '09:00', 'sync adds appointments', c.data);
c = await call('sync_calendar_events', {from: '2026-11-02', to: '2026-11-08', events: [{id: 'g1', title: 'Factory meeting (moved)', date: '2026-11-03', start_time: '13:00', end_time: '14:00'}]});
ok(c.data.updated === 1 && c.data.removed === 0 && c.data.not_removed.length === 1 && c.data.not_removed[0].title === 'Holiday' && T.external_events.length === 2 && /complete: true/.test(c.data.note), 'sync without complete: true removes nothing and says what it kept', c.data);
c = await call('sync_calendar_events', {from: '2026-11-02', to: '2026-11-08', complete: true, events: [{id: 'g1', title: 'Factory meeting (moved)', date: '2026-11-03', start_time: '13:00', end_time: '14:00'}]});
ok(c.data.updated === 1 && c.data.removed === 1 && T.external_events.length === 1 && T.external_events[0].title === 'Factory meeting (moved)', 'sync with complete: true updates by id and removes vanished ones', c.data);
c = await call('sync_calendar_events', {from: '2026-11-02', to: '2026-11-08', complete: true, events: []}); ok(c.err && /allow_empty/.test(c.data) && T.external_events.length === 1, 'an empty complete list is refused (usually a failed read)', c.data);
c = await call('sync_calendar_events', {from: '2026-11-02', to: '2026-11-08', events: [{id: 'g1', title: 'x', date: '2026-11-03', start_time: '25:00'}]}); ok(c.err && /HH:MM/.test(c.data), 'bad time rejected');
c = await call('sync_calendar_events', {from: '2026-11-02', to: '2026-11-08', events: [{id: 'g9', title: 'Far away', date: '2026-12-25', start_time: '09:00'}]}); ok(c.err && /outside the window/.test(c.data) && T.external_events.length === 1, 'an event outside the window is refused');
c = await call('sync_calendar_events', {from: '2026-11-02', to: '2026-11-08', events: []}, TOKENS.ro); ok(c.err && /read-only/.test(c.data), 'read-only token cannot sync');
c = await call('list_calendar_events', {from: '2026-11-02', to: '2026-11-08'}, TOKENS.ro); ok(c.data.count === 1 && c.data.events[0].start_time === '13:00', 'list appointments');
c = await call('update_task', {id: 't1', deadline_type: 'others'}); ok(c.data.ok && T.tasks.find(t => t.id === 't1').deadline_kind === 'others' && c.data.task.deadline_type === 'others', 'deadline_type can be set to others', c.data);
c = await call('update_task', {id: 't1', deadline_type: 'whoever'}); ok(c.err && /own or others/.test(c.data), 'bad deadline_type rejected');
{ // a deadline set by others is not moved without the owner's go-ahead; the original stays on record
  const t = T.tasks.find(x => x.id === 't1'); t.original_due = '2026-11-13';
  c = await call('update_task', {id: 't1', due: '2026-11-30'});
  ok(c.data.ok === false && c.data.saved === false && c.data.reason === 'deadline_set_by_others' && c.data.deadline.original === '2026-11-13' && c.data.deadline.would_become === '2026-11-30' && t.due === '2026-11-20', 'others deadline: move refused until the owner agrees, original date shown', c.data);
  c = await call('update_task', {id: 't1', due: '2026-11-30', priority: 'High'}); ok(c.data.ok === false && t.priority === 2, 'others deadline: nothing else in the same call is saved either');
  c = await call('update_task', {id: 't1', due: '2026-11-20'}); ok(c.data.ok === true, 'others deadline: the same date is not a move');
  c = await call('update_task', {id: 't1', due: '2026-11-30', confirm_deadline_move: true}); ok(c.data.ok && t.due === '2026-11-30' && c.data.task.deadline_moved.original === '2026-11-13' && c.data.task.deadline_moved.now === '2026-11-30', 'others deadline: moves after confirm_deadline_move, shows was/now', c.data);
  c = await call('update_task', {id: 't2', due: '2026-11-04'}); ok(c.data.ok, 'an own deadline moves freely');
  t.due = '2026-11-20';
}
c = await call('deadline_load', {from: '2026-11-02', to: '2026-11-06'}, TOKENS.ro); ok(c.data.days.length === 5 && c.data.days[1].busy_minutes === 60 && c.data.days.every(d => typeof d.tasks_due === 'number'), 'deadline_load covers the range with busy minutes', c.data.days);
c = await call('deadline_history', {days: 365}, TOKENS.ro); ok(c.data.moves.length === 1 && c.data.moves[0].title && c.data.times_moved_per_task[0].times_moved === 1, 'deadline_history lists moves', c.data);

// ---- planner: read, propose (preview), save, read back ----
const plannerOps = () => OPS.filter(o => /planner_blocks|rpc/.test(o));
c = await call('get_planner', {day: '2026-11-03'}, TOKENS.ro);
ok(c.data.blocks.length === 0 && typeof c.data.version === 'string' && c.data.appointments.length === 1 && c.data.can_plan === true, 'get_planner: empty day, version, appointments', c.data);
const v0 = c.data.version;
let mark = OPS.length;
c = await call('set_planner', {day: '2026-11-03', preview: true, blocks: [{task_id: 't1', start_time: '09:00', minutes: 60}, {task_id: 't1', subtask_index: 1, start_time: '13:00', minutes: 30}]});
ok(c.data.ok && c.data.preview && c.data.saved === false && c.data.conflicts.length === 1 && c.data.conflicts[0].appointment === 'Factory meeting (moved)' && c.data.conflicts[0].appointment_time === '13:00-14:00' && T.planner_blocks.length === 0 && !OPS.slice(mark).some(o => /planner_blocks|rpc/.test(o) && !/^select/.test(o)), 'preview reports the overlap BEFORE anything is saved, writes nothing', c.data);
c = await call('set_planner', {day: '2026-11-03', blocks: [{task_id: 't1', start_time: '09:00', minutes: 60}, {task_id: 't1', subtask_index: 1, start_time: '13:00', minutes: 30}]});
ok(c.data.ok === false && c.data.reason === 'overlaps_appointment' && c.data.conflicts.length === 1 && T.planner_blocks.length === 0, 'an overlap is not saved until the owner accepts it', c.data);
c = await call('set_planner', {day: '2026-11-03', blocks: [{task_id: 't1', start_time: '09:00', minutes: 60}, {task_id: 't1', subtask_index: 1, start_time: '15:00', minutes: 30}]});
ok(c.data.ok && c.data.saved && c.data.blocks === 2 && c.data.planned_minutes === 90 && T.planner_blocks.length === 2 && c.data.warnings.length === 0 && c.data.blocks_now.length === 2 && c.data.blocks_now[0].end_time === '10:00' && c.data.blocks_now[0].by === 'codex', 'set_planner writes blocks that avoid the 13:00 meeting and reads them back', c.data);
const day3 = () => T.planner_blocks.filter(b => b.day === '2026-11-03');
ok(plannerOps().filter(o => !/^select/.test(o)).join() === 'rpc:planner_apply', 'the day is written by one planner_apply call, never row by row', plannerOps());
T.planner_blocks.forEach(b => { b.updated_at = 'U0'; });
c = await call('get_planner', {day: '2026-11-03'}); const v1 = c.data.version; ok(v1 !== v0 && c.data.planned_minutes === 90 && c.data.blocks.length === 2, 'get_planner: version changes with the plan', c.data);
const before3 = JSON.stringify(day3());
c = await call('set_planner', {day: '2026-11-03', blocks: [{task_id: 't1', start_time: '10:00', minutes: 60}]}); ok(c.data.ok === false && c.data.reason === 'needs_base_version' && JSON.stringify(day3()) === before3, 'a day that has blocks cannot be replaced without base_version', c.data);
c = await call('set_planner', {day: '2026-11-03', base_version: 'stale', blocks: [{task_id: 't1', start_time: '10:00', minutes: 60}]}); ok(c.data.ok === false && c.data.reason === 'planner_changed' && JSON.stringify(day3()) === before3, 'a stale base_version saves nothing', c.data);
c = await call('set_planner', {day: '2026-11-03', base_version: v1, blocks: [{task_id: 't1', start_time: '13:00', minutes: 60}]}); ok(c.data.ok === false && c.data.reason === 'overlaps_appointment' && JSON.stringify(day3()) === before3, 'replacing a day: the overlap is refused and the old plan survives', c.data);
{ // all or nothing: the database fails halfway, or the day changed between read and write
  T.__rpcFail = 'boom internal detail'; c = await call('set_planner', {day: '2026-11-03', base_version: v1, blocks: [{task_id: 't1', start_time: '10:00', minutes: 60}]});
  ok(c.err && !/boom/.test(c.data) && JSON.stringify(day3()) === before3, 'a database failure leaves the old plan exactly as it was, without leaking details', c.data);
  T.__rpcFail = 'planner_changed'; c = await call('set_planner', {day: '2026-11-03', base_version: v1, blocks: [{task_id: 't1', start_time: '10:00', minutes: 60}]});
  ok(c.data.ok === false && c.data.reason === 'planner_changed' && JSON.stringify(day3()) === before3, 'a change between read and write is detected by the database', c.data);
  T.__rpcFail = null; T.__noRpc = true; c = await call('set_planner', {day: '2026-11-03', base_version: v1, blocks: [{task_id: 't1', start_time: '10:00', minutes: 60}]});
  ok(c.err && /planner_safety\.sql/.test(c.data) && JSON.stringify(day3()) === before3, 'update not run yet: plain message, nothing changed, no row-by-row fallback', c.data);
  T.__noRpc = false;
}
c = await call('set_planner', {day: '2026-11-03', base_version: v1, blocks: [{task_id: 't1', start_time: '13:00', minutes: 60}], accept_overlaps: true});
ok(c.data.ok && c.data.saved && c.data.warnings.length === 1 && /Factory meeting/.test(c.data.warnings[0]) && day3().length === 1, 'set_planner replaces the day; an overlap the owner accepted is saved with a warning', c.data);
{ // a block that stands for the meeting is the same time, not extra
  const ev = T.external_events[0].id; c = await call('get_planner', {day: '2026-11-03'});
  c = await call('set_planner', {day: '2026-11-03', base_version: c.data.version, blocks: [{task_id: 't1', start_time: '13:00', minutes: 60, event_id: ev}, {task_id: 't2', start_time: '09:00', minutes: 45}]});
  ok(c.data.ok && c.data.saved && c.data.conflicts.length === 0 && c.data.planned_minutes === 45 && c.data.linked_to_appointments_minutes === 60 && day3().find(b => b.event_id === ev), 'a block linked to its appointment is no overlap and not counted as extra time', c.data);
  c = await call('get_planner', {day: '2026-11-03'}); ok(c.data.conflicts.length === 0 && c.data.planned_minutes === 45 && c.data.blocks.some(b => b.linked_appointment_id === ev), 'get_planner agrees: no conflict, 45 min planned', c.data);
  c = await call('set_planner', {day: '2026-11-03', base_version: c.data.version, blocks: [{task_id: 't1', start_time: '16:00', minutes: 30, event_id: ev}]}); ok(c.err && /not during it/.test(c.data), 'a link to an appointment the block is not during is refused', c.data);
}
c = await call('set_planner', {day: '2026-11-03', blocks: [{task_id: 't1', start_time: '10:00', minutes: 60}, {task_id: 't2', start_time: '10:30', minutes: 30}], base_version: (await call('get_planner', {day: '2026-11-03'})).data.version}); ok(c.err && /overlap/.test(c.data), 'overlapping blocks rejected');
c = await call('set_planner', {day: '2026-10-01', blocks: []}); ok(c.err && /today or within/.test(c.data), 'cannot plan the past');
c = await call('set_planner', {day: '2026-11-17', blocks: []}); ok(c.err && /today or within the next 14 days/.test(c.data), 'cannot plan more than 14 days ahead');
c = await call('set_planner', {day: '2026-11-17', blocks: [{task_id: 't2', start_time: '09:00', minutes: 30}]}, TOKENS.rw); ok(c.err, '15 days ahead is refused even with a task');
c = await call('set_planner', {day: '2026-11-16', blocks: [{task_id: 't2', start_time: '09:00', minutes: 30}]}); ok(c.data.ok && c.data.saved, 'exactly 14 days ahead is allowed', c.data);
c = await call('set_planner', {day: '2026-11-05', blocks: [{task_id: 'tx', start_time: '10:00', minutes: 30}]}); ok(c.err, 'cannot plan user 2 task');
c = await call('set_planner', {day: '2026-11-05', blocks: [{task_id: 't2', start_time: '23:30', minutes: 60}]}); ok(c.err && /past midnight/.test(c.data), 'a block cannot run past midnight');
c = await call('set_planner', {day: '2026-11-03', blocks: []}, TOKENS.ro); ok(c.err && /read-only/.test(c.data), 'read-only token cannot set planner');

// ---- planner: the owner's own blocks, and one block at a time ----
T.planner_blocks.push({id: 'ob1', user_id: 'u1', day: '2026-11-04', task_id: 't2', subtask_index: null, label: 'Plan next quarter', start_time: '09:00:00', minutes: 60, updated_by: 'app', updated_at: 'W1'});
c = await call('get_planner', {day: '2026-11-04'}); const v4 = c.data.version; ok(c.data.blocks[0].by === 'app' && c.data.blocks[0].id === 'ob1', 'get_planner shows who placed each block', c.data.blocks);
c = await call('set_planner', {day: '2026-11-04', base_version: v4, blocks: [{task_id: 't1', start_time: '14:00', minutes: 30}]});
ok(c.data.ok === false && c.data.reason === 'would_remove_owner_blocks' && c.data.owner_blocks[0].id === 'ob1' && T.planner_blocks.some(b => b.id === 'ob1'), 'set_planner never drops a block the owner placed by accident', c.data);
c = await call('set_planner', {day: '2026-11-04', base_version: v4, preview: true, blocks: [{task_id: 't1', start_time: '14:00', minutes: 30}]}); ok(c.data.preview && c.data.would_remove_owner_blocks.length === 1, 'preview names the owner block that would go');
c = await call('set_planner', {day: '2026-11-04', base_version: v4, blocks: [{task_id: 't2', start_time: '09:00', minutes: 60}, {task_id: 't1', start_time: '14:00', minutes: 30}]});
ok(c.data.ok && c.data.saved && c.data.unchanged === 1 && c.data.new === 1 && T.planner_blocks.find(b => b.id === 'ob1').updated_by === 'app' && T.planner_blocks.filter(b => b.day === '2026-11-04').length === 2, 'repeating the owner block keeps it untouched (same id, still the owner\'s)', c.data);
c = await call('get_planner', {day: '2026-11-04'});
c = await call('set_planner', {day: '2026-11-04', base_version: c.data.version, remove_block_ids: ['ob1'], blocks: [{task_id: 't1', start_time: '14:00', minutes: 30}]}); ok(c.data.ok && c.data.saved && !T.planner_blocks.some(b => b.id === 'ob1') && c.data.removed.length === 1, 'the owner block goes only when its id is listed', c.data);
c = await call('set_planner', {day: '2026-11-04', base_version: 'x', remove_block_ids: ['nope'], blocks: []}); ok(c.err || c.data.reason === 'planner_changed', 'unknown remove id or stale version is refused');
{ // one block at a time
  T.planner_blocks.push({id: 'ob2', user_id: 'u1', day: '2026-11-06', task_id: 't2', subtask_index: null, label: 'Plan next quarter', start_time: '09:00:00', minutes: 60, updated_by: 'app', updated_at: 'W2'});
  const snap = () => JSON.stringify(T.planner_blocks.filter(b => b.day === '2026-11-06'));
  c = await call('edit_planner_block', {day: '2026-11-06', action: 'add', task_id: 't1', start_time: '11:00', minutes: 45, preview: true}); ok(c.data.preview && c.data.saved === false && snap().includes('ob2') && T.planner_blocks.filter(b => b.day === '2026-11-06').length === 1, 'edit_planner_block preview changes nothing');
  c = await call('edit_planner_block', {day: '2026-11-06', action: 'add', task_id: 't1', start_time: '11:00', minutes: 45});
  const ob2 = () => T.planner_blocks.find(b => b.id === 'ob2');
  ok(c.data.ok && c.data.saved && c.data.blocks_now.length === 2 && ob2().start_time === '09:00:00' && ob2().updated_by === 'app' && c.data.version, 'add one block: the owner\'s block is not touched', c.data);
  const mine = T.planner_blocks.find(b => b.day === '2026-11-06' && b.id !== 'ob2').id;
  c = await call('edit_planner_block', {day: '2026-11-06', action: 'move', block_id: mine, start_time: '13:00'}); ok(c.data.ok && T.planner_blocks.find(b => b.id === mine).start_time === '13:00' && ob2().start_time === '09:00:00', 'move one block, the other stays', c.data);
  c = await call('edit_planner_block', {day: '2026-11-06', action: 'move', block_id: mine, start_time: '09:30'}); ok(c.err && /overlaps the block/.test(c.data) && T.planner_blocks.find(b => b.id === mine).start_time === '13:00', 'moving onto another block is refused');
  c = await call('edit_planner_block', {day: '2026-11-06', action: 'move', block_id: 'ob2', start_time: '10:00', expected_updated_at: 'OLD'}); ok(c.data.ok === false && c.data.reason === 'block_changed' && ob2().start_time === '09:00:00', 'moving a block the owner just changed is refused', c.data);
  c = await call('edit_planner_block', {day: '2026-11-06', action: 'move', block_id: 'ob2', start_time: '10:00', expected_updated_at: 'W2'}); ok(c.data.ok && ob2().start_time === '10:00', 'move with the right expected_updated_at works', c.data);
  c = await call('edit_planner_block', {day: '2026-11-06', action: 'remove', block_id: mine}); ok(c.data.ok && !T.planner_blocks.some(b => b.id === mine) && ob2(), 'remove one block, the other stays', c.data);
  c = await call('edit_planner_block', {day: '2026-11-06', action: 'remove', block_id: 'nope'}); ok(c.err && /No block/.test(c.data), 'unknown block id');
  c = await call('edit_planner_block', {day: '2026-11-03', action: 'remove', block_id: T.planner_blocks.find(b => b.day === '2026-11-03' && b.event_id).id}); ok(c.data.ok, 'remove the block that stood for the meeting');
  c = await call('edit_planner_block', {day: '2026-11-03', action: 'add', task_id: 't2', start_time: '13:30', minutes: 20}); ok(c.data.ok === false && c.data.reason === 'overlaps_appointment', 'single add: overlap with an appointment needs the owner\'s OK', c.data);
  c = await call('edit_planner_block', {day: '2026-11-03', action: 'add', task_id: 't2', start_time: '13:30', minutes: 20, accept_overlaps: true}); ok(c.data.ok && c.data.saved && c.data.warnings.length === 1, 'single add: saved once the owner accepted the overlap', c.data);
  c = await call('edit_planner_block', {day: '2026-11-03', action: 'add', task_id: 't2', start_time: '13:40', minutes: 10, accept_overlaps: true}); ok(c.err && /overlaps the block/.test(c.data), 'single add: blocks may not overlap each other');
  c = await call('edit_planner_block', {day: '2026-11-06', action: 'add', task_id: 't1', start_time: '12:00', minutes: 30}, TOKENS.ro); ok(c.err && /read-only/.test(c.data), 'read-only token cannot edit a block');
  c = await call('edit_planner_block', {day: '2026-10-01', action: 'add', task_id: 't1', start_time: '12:00', minutes: 30}); ok(c.err && /today or within/.test(c.data), 'single add: past days are history');
}

// ---- appointments across midnight, and Asia/Bangkok day edges ----
c = await call('sync_calendar_events', {from: '2026-11-02', to: '2026-11-08', complete: true, events: [
  {id: 'g1', title: 'Factory meeting (moved)', date: '2026-11-03', start_time: '13:00', end_time: '14:00'},
  {id: 'g3', title: 'Night shift handover', date: '2026-11-03', start_time: '22:00', end_time: '02:00'},
  {id: 'g4', title: 'Overnight trip', date: '2026-11-07', end_date: '2026-11-08', start_time: '20:00', end_time: '08:00'}]});
ok(c.data.ok && c.data.total_in_window === 3, 'sync accepts appointments that end after midnight', c.data);
c = await call('get_planner', {day: '2026-11-04'}); ok(c.data.appointments.some(e => e.title === 'Night shift handover' && e.busy_on_this_day === '00:00-02:00'), 'get_planner: the night appointment also shows on the next day', c.data.appointments);
c = await call('get_planner', {day: '2026-11-03'}); ok(c.data.appointments.find(e => e.title === 'Night shift handover').busy_on_this_day === '22:00-24:00', 'get_planner: and until midnight on its own day');
c = await call('deadline_load', {from: '2026-11-03', to: '2026-11-04'}); ok(c.data.days[0].busy_minutes === 60 + 120 && c.data.days[1].busy_minutes === 120, 'deadline_load counts a night appointment on both days (not negative)', c.data.days.map(d => d.busy_minutes));
c = await call('edit_planner_block', {day: '2026-11-04', action: 'add', task_id: 't2', start_time: '01:00', minutes: 30}); ok(c.data.ok === false && c.data.conflicts[0].appointment === 'Night shift handover', 'a block at 01:00 clashes with last night\'s appointment', c.data);
c = await call('edit_planner_block', {day: '2026-11-04', action: 'add', task_id: 't2', start_time: '02:00', minutes: 30}); ok(c.data.ok && c.data.saved, 'a block right after it is fine', c.data);
c = await call('deadline_load', {from: '2026-11-07', to: '2026-11-08'}); ok(c.data.days[0].busy_minutes === 240 && c.data.days[1].busy_minutes === 480, 'a trip over two days: evening of the first, morning of the second', c.data.days.map(d => d.busy_minutes));
c = await call('list_calendar_events', {from: '2026-11-04', to: '2026-11-04'}); ok(c.data.count === 1 && c.data.events[0].title === 'Night shift handover', 'list_calendar_events finds an appointment that began the day before', c.data);
c = await call('sync_calendar_events', {from: '2026-11-02', to: '2026-11-08', complete: true, events: [{id: 'g1', title: 'Factory meeting (moved)', date: '2026-11-03', start_time: '13:00', end_time: '14:00'}]}); ok(c.data.removed === 2, 'sync cleans up with complete: true', c.data);
T.external_events.forEach(e => { e.end_day = e.end_day || null; });
{ // Bangkok is UTC+7: at 17:30 UTC it is already tomorrow there
  NOW = new Date('2026-11-02T17:30:00Z');
  c = await call('get_overview', {}); ok(c.data.today === '2026-11-03', 'at 17:30 UTC it is already 3 November in Bangkok', c.data.today);
  c = await call('get_planner', {}); ok(c.data.day === '2026-11-03', 'get_planner defaults to the Bangkok day');
  c = await call('set_planner', {day: '2026-11-02', blocks: []}); ok(c.err && /today or within/.test(c.data), 'the UTC date is already history in Bangkok');
  c = await call('edit_planner_block', {day: 'today', action: 'add', task_id: 't2', start_time: '19:00', minutes: 30}); ok(c.data.ok && T.planner_blocks.some(b => b.day === '2026-11-03' && b.start_time === '19:00'), '"today" is the Bangkok day');
  c = await call('set_planner', {day: '2026-11-17', blocks: [{task_id: 't2', start_time: '09:00', minutes: 30}]}); ok(c.data.ok, 'the 14-day horizon counts from the Bangkok day', c.data);
  T.todos.push({id: 'dz', user_id: 'u1', text: 'Done after midnight in Bangkok', day: '2026-11-03', done: true, done_at: '2026-11-02T18:30:00.000Z', created_at: '2026-11-01T01:00:00Z'});
  c = await call('list_todos', {}); ok(c.data.done_today.some(x => x.id === 'dz'), 'a to-do ticked at 01:30 Bangkok counts as done today (Bangkok day, not UTC)', c.data.done_today);
  NOW = new Date('2026-11-02T05:00:00Z');
  T.todos.splice(T.todos.findIndex(x => x.id === 'dz'), 1);
  T.planner_blocks = T.planner_blocks.filter(b => b.day !== '2026-11-03' || b.updated_by !== 'codex');
}

// ---- history: closed now is not the same as finished on the planned day ----
T.tasks.push({id: 'th', user_id: 'u1', title: 'Closed on Friday', area: 'work', project_id: null, status: 'done', priority: 0, due: null, pct: 100, notes: '', subtasks: [], log: [], focus_date: null, done_date: '2026-11-01', created_at: '2026-10-01T00:00:00Z'},
  {id: 'ts', user_id: 'u1', title: 'Has subtasks', area: 'work', project_id: null, status: 'doing', priority: 0, due: null, pct: 0, notes: '', subtasks: [{t: 'Alpha', done: true}, {t: 'Beta', done: false}], log: [], focus_date: null, done_date: null, created_at: '2026-10-01T00:00:00Z'});
T.planner_blocks = [
  {id: 'h1', user_id: 'u1', day: '2026-10-29', task_id: 'th', subtask_index: null, label: 'Closed on Friday', start_time: '09:00:00', minutes: 60},
  {id: 'h2', user_id: 'u1', day: '2026-11-01', task_id: 'th', subtask_index: null, label: 'Closed on Friday', start_time: '09:00:00', minutes: 60},
  {id: 'h3', user_id: 'u1', day: '2026-11-01', task_id: 'ts', subtask_index: 0, label: 'Alpha', start_time: '10:00:00', minutes: 30},
  {id: 'h4', user_id: 'u1', day: '2026-11-01', task_id: 'ts', subtask_index: 1, label: 'Beta', start_time: '11:00:00', minutes: 30},
  {id: 'h5', user_id: 'u1', day: '2026-10-31', task_id: 't2', subtask_index: null, label: 'Update', start_time: '09:00:00', minutes: 60},
  {id: 'h6', user_id: 'u1', day: '2026-11-01', task_id: 't2', subtask_index: null, label: 'Update', start_time: '09:00:00', minutes: 60},
  {id: 'h7', user_id: 'u1', day: '2026-11-02', task_id: 't2', subtask_index: null, label: 'Update', start_time: '09:00:00', minutes: 60}];
c = await call('planner_history', {days: 7}, TOKENS.ro);
const hb = id => c.data.days.flatMap(d => d.blocks).find(b => b.id === id);
ok(hb('h1').outcome === 'closed later, on 2026-11-01' && hb('h1').task_closed_now === true && hb('h1').finished_by_planned_day === false, 'a task closed after the planned day is closed now but NOT finished on the planned day', hb('h1'));
ok(hb('h2').outcome === 'closed on the planned day' && hb('h2').finished_by_planned_day === true, 'closed on the planned day', hb('h2'));
ok(hb('h3').subtask_done_now === true && hb('h3').finished_by_planned_day === null && /not recorded/.test(hb('h3').outcome), 'a subtask has no completion date, so it is not guessed', hb('h3'));
ok(hb('h4').outcome === 'not done' && hb('h5').outcome === 'still open' && !JSON.stringify(c.data).includes('"outcome":"done"'), 'open work reads as not done', [hb('h4'), hb('h5')]);
ok(c.data.stuck_tasks.some(s => s.task_id === 't2' && s.days_in_a_row === 3), 'planner_history still finds a task planned 3 days in a row but not done', c.data.stuck_tasks);
ok(c.data.days.length === 4 && c.data.days[0].date === '2026-11-02', 'history days are newest first', c.data.days.map(d => d.date));

// ---- subtasks: closing a task, editing subtasks, blocks keep pointing at the right one ----
c = await call('get_task', {id: 'ts'}); ok(c.data.subtasks_open === 1, 'get_task shows how many subtasks are open', c.data);
c = await call('complete_task', {id: 'ts'}); ok(c.data.ok && /1 subtask is still open: Beta/.test(c.data.warning) && c.data.task.subtasks_open === 1 && /still open/.test(c.data.task.note), 'closing a task says its subtasks are still open', c.data);
c = await call('list_tasks', {status: 'done', search: 'subtasks'}); ok(c.data.tasks[0].subtasks_open === 1 && c.data.tasks[0].progress_pct === 100 && /still open/.test(c.data.tasks[0].note), 'list_tasks tells a closed task apart from finished subtasks', c.data.tasks[0]);
c = await call('update_task', {id: 'ts', status: 'doing'}); ok(c.data.ok && !c.data.warning, 'reopening gives no warning');
{
  const tsk = T.tasks.find(x => x.id === 'ts'); tsk.subtasks = [{t: 'Alpha', done: false}, {t: 'Beta', done: false}, {t: 'Gamma', done: false}];
  T.planner_blocks = [
    {id: 's1', user_id: 'u1', day: '2026-11-03', task_id: 'ts', subtask_index: 1, label: 'Beta', start_time: '09:00:00', minutes: 30, updated_by: 'app'},
    {id: 's2', user_id: 'u1', day: '2026-11-04', task_id: 'ts', subtask_index: 2, label: 'Gamma', start_time: '09:00:00', minutes: 30, updated_by: 'app'},
    {id: 's3', user_id: 'u1', day: '2026-10-30', task_id: 'ts', subtask_index: 0, label: 'Alpha', start_time: '09:00:00', minutes: 30, updated_by: 'app'}];
  const idxOf = id => T.planner_blocks.find(b => b.id === id).subtask_index;
  c = await call('edit_subtask', {id: 'ts', index: 1, action: 'rename', text: 'Beta v2'}); ok(c.data.ok && tsk.subtasks[1].t === 'Beta v2' && T.planner_blocks.find(b => b.id === 's1').label === 'Beta v2' && c.data.planner_blocks_updated === 1, 'rename: the block follows', c.data);
  c = await call('edit_subtask', {id: 'ts', index: 2, action: 'move', to_index: 0}); ok(c.data.ok && tsk.subtasks.map(x => x.t).join() === 'Gamma,Alpha,Beta v2' && idxOf('s2') === 0 && idxOf('s3') === 1 && idxOf('s1') === 2, 'reorder: every block now points at the same subtask as before', [tsk.subtasks.map(x => x.t), idxOf('s1'), idxOf('s2'), idxOf('s3')]);
  c = await call('edit_subtask', {id: 'ts', index: 0, action: 'delete'}); ok(c.data.ok === false && c.data.reason === 'planned_blocks' && tsk.subtasks.length === 3, 'delete is refused while a planned block still points at the subtask', c.data);
  c = await call('edit_subtask', {id: 'ts', index: 1, action: 'delete'}); ok(c.data.ok && tsk.subtasks.map(x => x.t).join() === 'Gamma,Beta v2' && idxOf('s3') === -1 && idxOf('s1') === 1 && idxOf('s2') === 0, 'delete: later blocks shift down, the past block is marked as a deleted subtask', [tsk.subtasks.map(x => x.t), idxOf('s1'), idxOf('s2'), idxOf('s3')]);
  c = await call('planner_history', {days: 7}); ok(hb2(c.data, 's3').subtask_removed === true && /deleted afterwards/.test(hb2(c.data, 's3').outcome), 'history says the subtask was deleted instead of guessing', hb2(c.data, 's3'));
  // the web page can delete or reorder subtasks too and does not know about blocks: the label finds the right one again
  tsk.subtasks = [{t: 'Beta v2', done: false}, {t: 'Gamma', done: false}];
  c = await call('get_planner', {day: '2026-11-03'}); ok(c.data.blocks[0].subtask_index === 0 && !c.data.blocks[0].subtask_stale, 'a block still finds its subtask after the web page reordered the list', c.data.blocks);
  tsk.subtasks = [{t: 'Something else', done: false}, {t: 'Gamma', done: false}];
  c = await call('get_planner', {day: '2026-11-03'}); ok(c.data.blocks[0].subtask_stale === true, 'if the subtask is gone the block is flagged stale, not silently re-pointed', c.data.blocks);
  c = await call('edit_subtask', {id: 'ts', index: 9, action: 'rename', text: 'x'}); ok(c.err && /out of range/.test(c.data), 'edit_subtask: index range');
  c = await call('edit_subtask', {id: 'ts', index: 0, action: 'rename', text: 'x'}, TOKENS.ro); ok(c.err && /read-only/.test(c.data), 'edit_subtask: read-only token blocked');
}
function hb2(d, id){ return d.days.flatMap(x => x.blocks).find(b => b.id === id); }

// ---- who am I talking to ----
c = await call('gateway_info', {}, TOKENS.ro);
ok(c.data.tool_count === 35 && c.data.tools.length === 35 && c.data.token.can_write === false && c.data.timezone === 'Asia/Bangkok' && c.data.tools.find(t => t.name === 'set_planner').usable_with_this_token === false && c.data.tools.find(t => t.name === 'get_planner').usable_with_this_token === true && c.data.build, 'gateway_info lists every tool and what this token may do', c.data);
r = await post({jsonrpc: '2.0', id: 2, method: 'tools/list'}, TOKENS.ro);
ok(['get_planner', 'set_planner', 'planner_history', 'list_calendar_events', 'sync_calendar_events', 'deadline_load', 'deadline_history', 'list_notes', 'add_note', 'propose_note_items', 'add_todo', 'update_todo'].every(n => r.json.result.tools.some(t => t.name === n)), 'tools/list offers the planner, calendar, notes and to-do tools');
ok(r.json.result.tools.find(t => t.name === 'update_task').description.includes('awaiting') && r.json.result.tools.find(t => t.name === 'update_task').inputSchema.properties.deadline_type && r.json.result.tools.find(t => t.name === 'update_task').inputSchema.properties.confirm_deadline_move, 'update_task is described with awaiting, deadline_type and the others-deadline rule');
r = await post({jsonrpc: '2.0', id: 1, method: 'initialize', params: {protocolVersion: '2025-03-26'}}, TOKENS.ro);
ok(r.json.result.serverInfo.version === c.data.build && /preview/.test(r.json.result.instructions) && /base_version/.test(r.json.result.instructions), 'initialize carries the build and the planner flow');
{ const noTable = {from: t => { if(t !== 'planner_blocks') return from(t); const o = {select: () => o, eq: () => o, order: () => o, range: () => o, then: res => res({data: null, error: {message: 'relation "public.planner_blocks" does not exist'}})}; return o; }};
  const rr = await handle(new Request('https://x.test/', {method: 'POST', headers: {'content-type': 'application/json', authorization: 'Bearer ' + TOKENS.rw}, body: JSON.stringify({jsonrpc: '2.0', id: 9, method: 'tools/call', params: {name: 'get_planner', arguments: {}}})}), {db: noTable, tz: 'Asia/Bangkok', now: deps.now});
  const txt = await rr.text(); ok(/calendar_planner\.sql/.test(txt) && !/does not exist/.test(txt), 'missing planner table gives a plain message', txt.slice(0, 200)); }

// ---- Today's Priority: picked or planned today, plus second picks ----
{
  const keep = JSON.stringify([T.tasks, T.planner_blocks]);
  T.planner_blocks = []; T.tasks.forEach(t => { t.focus_date = null; t.second_date = null; });
  const row = i => T.tasks.find(t => t.id === i);
  c = await call('set_todays_priority', {ids: ['t2'], mode: 'add', second_pick: true});
  ok(c.data.ok && row('t2').second_date === '2026-11-02' && c.data.todays_priority[0].second_pick === true, 'second pick is saved and shown', c.data);
  c = await call('get_planner', {});
  ok(c.data.second_picks.some(x => x.id === 't2') && c.data.todays_priority_waiting_for_a_time.length === 0, 'get_planner today lists second picks apart', c.data);
  c = await call('edit_planner_block', {day: '2026-11-02', action: 'add', task_id: 't1', start_time: '20:00', minutes: 30, accept_overlaps: true});
  ok(c.data.ok && row('t1').focus_date === '2026-11-02' && c.data.added_to_todays_priority.length === 1, 'planning today puts the task on the list', c.data);
  const bid = T.planner_blocks[0].id;
  c = await call('set_todays_priority', {ids: ['t1'], mode: 'remove'});
  ok(c.data.still_listed_because_planned?.[0].id === 't1' && c.data.todays_priority.some(x => x.id === 't1'), 'a planned task stays listed', c.data);
  c = await call('set_todays_priority', {ids: ['t1'], mode: 'add', second_pick: true});
  ok(c.err && /already have a time/.test(c.data), 'a timed task cannot be a second pick', c.data);
  c = await call('edit_planner_block', {day: '2026-11-02', action: 'remove', block_id: bid});
  ok(c.data.ok && row('t1').focus_date === '2026-11-02', 'removing the block keeps the task on the list', c.data);
  c = await call('set_planner', {day: '2026-11-02', preview: true, blocks: [{task_id: 't3', start_time: '21:00', minutes: 30}]});
  ok(c.data.would_add_to_todays_priority.length === 1 && !row('t3').focus_date, 'preview names who would be added and changes nothing', c.data);
  [T.tasks, T.planner_blocks] = JSON.parse(keep);
}

// ---- smart notes ----
c = await call('list_notes', {}, TOKENS.ro); ok(c.data.count === 1 && c.data.notes[0].id === 'n1', 'inbox lists only the owner waiting notes', c.data);
c = await call('propose_note_items', {note_id: 'n1', items: [{kind: 'todo', title: 'Call supplier about bags', day: 'tomorrow', why: 'said tmrw'}, {kind: 'task', title: 'Prepare Q1 plan', area: 'work', category: 'Sales', due: '2026-01-15', priority: 'High', deadline_type: 'others'}]});
ok(c.data.ok && c.data.proposed === 2 && T.notes[0].status === 'proposed' && T.notes[0].items[0].state === 'pending' && T.notes[0].items[0].day === '2026-11-03' && T.notes[0].items[1].priority === 1 && T.notes[0].items[1].deadline_type === 'others', 'proposals are stored as pending', c.data);
ok(T.tasks.every(t => t.title !== 'Prepare Q1 plan') && T.todos.every(t => t.text !== 'Call supplier about bags'), 'proposing creates nothing');
c = await call('propose_note_items', {note_id: 'n2', items: []}); ok(c.err && /plain note/.test(c.data), 'plain notes are left alone');
c = await call('propose_note_items', {note_id: 'nx', items: []}); ok(c.err, 'cannot touch user 2 note');
c = await call('propose_note_items', {note_id: 'n1', items: [{kind: 'event', title: 'x'}]}); ok(c.err && /task or todo/.test(c.data), 'bad kind rejected');
c = await call('propose_note_items', {note_id: 'n1', items: []}, TOKENS.ro); ok(c.err && /read-only/.test(c.data), 'read-only token cannot propose');
c = await call('add_note', {body: 'remember the audit', sort: false}); ok(c.data.ok && T.notes.some(n => n.body === 'remember the audit' && n.status === 'note'), 'add_note saves a plain note', c.data);
c = await call('add_note', {body: 'x'.repeat(20001)}); ok(c.err, 'huge note rejected');

console.log(bad ? `\n${bad} of ${n} checks FAILED` : `\nALL ${n} CHECKS PASSED`);
process.exit(bad ? 1 : 0);
