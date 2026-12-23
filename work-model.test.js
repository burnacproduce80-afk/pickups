const {test} = require('node:test');
const assert = require('node:assert/strict');
const {select,adapt,deadline,isoDay,shift} = require('./work-model.js');
const sample = require('./sample.js');
const now = new Date(2026,2,8,12,15);
const records = sample.records(now);
const run = options => select(records,options,now);
const ids = result=>result.queue.map(i=>i.id);

test('overview totals, overlaps, order and undated work',()=>{
  assert.deepEqual(run().counts,{overdue:2,dueToday:3,blocked:2,open:7});
  assert.deepEqual(ids(run()),[101,102,103,105,104,106,107].map(n=>'W-'+n));
  assert.deepEqual(ids(run({metric:'closed'})),['W-108']);
  assert.deepEqual(ids(run({metric:'blocked'})),['W-101','W-103']);
  assert.deepEqual(run({metric:'overdue'}).counts, run().counts);
  assert.equal(run({metric:''}).queue.length,7);
});
test('owner, project, ID, title and search scope before metrics',()=>{
  assert.deepEqual(run({owner:'Ari'}).counts,{overdue:1,dueToday:2,blocked:2,open:4});
  assert.deepEqual(ids(run({board:'launch',owner:'Ari'})),['W-103','W-106']);
  assert.deepEqual(ids(run({query:'operations'})),['W-101','W-102','W-105']);
  assert.deepEqual(ids(run({query:'W-104'})),['W-104']);
  assert.deepEqual(ids(run({query:'archived'})),['W-107']);
  assert.deepEqual(ids(run({query:'lee'})),['W-102','W-105']);
  assert.equal(run({query:'nonexistent'}).counts.open,0);
  assert.equal(run({board:'reports',metric:'blocked'}).queue.length,0);
  assert.equal(run({board:'reports'}).queue.length,2);
});
test('earlier timed deadlines are overdue and due today, date-only deadlines last through midnight',()=>{
  const day=isoDay(now);
  const rows=[{id:'a',due:deadline(day,[9,0])},{id:'b',due:deadline(day)},
    {id:'c',due:deadline(day,[10,0]),closed:true}];
  assert.deepEqual(select(rows,{},now).counts,{overdue:1,dueToday:2,blocked:0,open:2});
  assert.equal(select(rows,{},new Date(day+'T23:59:59.999')).counts.overdue,1);
  assert.equal(select(rows,{},new Date(isoDay(shift(now,1))+'T00:00')).counts.overdue,2);
  assert.equal(deadline('2026-02-30'),null);
  assert.equal(deadline('2026-03-08T11:00:00'),null);
  assert.equal(+deadline('2026-03-08T10:00:00-04:00'),Date.UTC(2026,2,8,14));
});
test('live board dates, response alerts, closed states, missing values and document identity',()=>{
  const item=(board,d,status,action)=>adapt(board,{id:'A',...d},{project:board,status,action,fields:[],time:()=>[9,15]});
  const appt=item('farm',{pickupDate:isoDay(now),readyNote:'appt 9:15'},'Scheduled');
  assert.equal(appt.due.getHours(),9);
  assert.equal(item('farm',{pickupDate:isoDay(now),readyNote:'Ready 9:15'},'Scheduled').due,isoDay(now));
  const air=item('air',{},'Ready - not picked up',{k:'late',t:'Waiting'});
  assert.equal(air.due,null);
  const trl=item('trl',{},'Sitting');
  assert.equal(trl.owner,null);
  const smp=item('smp',{dueDate:isoDay(now)},'Check',{k:'check',t:'Check dispatch'});
  const result=select([appt,air,trl,smp],{},now);
  assert.deepEqual(result.counts,{overdue:2,dueToday:2,blocked:1,open:4});
  assert.equal(new Set(result.queue.map(i=>i.key)).size,4);
  assert.equal(item('smp',{deliveredAt:'Dec 12'},'Delivered').completedAt,null);
  assert.ok(item('smp',{deliveredAt:now.toISOString()},'Delivered').completedAt);
  assert.equal(item('trl',{backAt:now.toISOString()},'Cancelled').completedAt,null);
  assert.equal(item('farm',{},'At warehouse').closed,true);
  assert.equal(item('air',{},'Picked up').closed,true);
  assert.equal(item('farm',{},'Past - no update').closed,true);
});

test('refresh deduplicates, retains stale data, retries one source, ignores old callbacks and drops denied rows',()=>{
  const sources={a:{},b:{}}, requests=[];
  const reload=require('./work-model').connect(sources,(board,ok,fail)=>{
    const r={board,ok,fail};
    requests.push(r);
    return ()=>r.stopped=true;
  },()=>{});
  reload(['a','b']); reload(['a','b']);
  assert.equal(requests.length,2);
  requests[0].ok(['first']); requests[1].fail({code:'unavailable'});
  assert.equal(sources.b.items,undefined);
  assert.equal(sources.b.error,'Refresh failed');
  reload(['b']);
  assert.ok(requests[1].stopped);
  assert.equal(requests[0].stopped,undefined);
  requests[2].ok([]);
  assert.deepEqual(sources.b.items(),[]);
  const date=sources.a.success;
  reload(['a']);
  assert.deepEqual(sources.a.items(),['first']);
  requests[0].ok(['ignore']);
  requests[3].fail({code:'unavailable'});
  assert.equal(sources.a.success,date);
  assert.deepEqual(sources.a.items(),['first']);
  reload(['a']); requests[4].fail({code:'permission-denied'});
  assert.equal(sources.a.items,null);
  assert.equal(sources.a.error,'Access denied');
  reload(['a']);requests[5].ok(['new']);
  assert.deepEqual(sources.a.items(),['new']);
  assert.equal(sources.a.error,undefined);
});
test('a silent source times out and then recovers',async()=>{
  const sources={a:{}};
  let reply;
  const reload=require('./work-model').connect(sources,(_,ok)=>{reply=ok},()=>{},5);
  reload(['a']);
  await new Promise(resolve=>setTimeout(resolve,15));
  assert.equal(sources.a.loading,false);
  assert.equal(sources.a.error,'Refresh failed');
  reply([]);
  assert.deepEqual(sources.a.items(),[]);
  assert.equal(sources.a.error,undefined);
});

test('dispatch demo matches the overview and links events to the right records',()=>{
  const {records,projects,events}=sample.sampleDispatch(now);
  const view=options=>select(records,options,now);
  assert.equal(Object.keys(projects).length,5);
  assert.equal(records.length,9);
  assert.deepEqual(view().counts,{overdue:2,dueToday:3,blocked:2,open:8});
  assert.deepEqual(view({owner:'Ari'}).counts,{overdue:1,dueToday:2,blocked:2,open:4});
  assert.deepEqual(view({board:'air'}).counts,{overdue:1,dueToday:1,blocked:1,open:2});
  assert.deepEqual(ids(view({metric:'closed'})),['48262']);
  assert.deepEqual(ids(view({metric:'blocked'})),['48312','48348']);
  assert.deepEqual(ids(view({query:'Milton'})),['48291']);
  assert.equal(events.length,2);
  assert.ok(events.every(e=>e.at>now && view().queue.some(i=>i.key===e.key && i.board===e.board)));
});

test('activity is chronological, omits uncertain dates and counts only recorded completions',()=>{
  const source={id:'D',editedAt:'2026-03-08T10:00:00',requestedAt:'2026-03-08T09:00:00Z',
    replyAt:{toDate:()=>new Date('2026-03-08T12:05:00Z')},lastEmailAt:'March 8',
    deliveredAt:'2026-03-08T07:45:00-04:00'};
  const item=status=>adapt('smp',source,{status,project:'Samples',fields:[],time:()=>null});
  const delivered=item('Delivered');
  assert.deepEqual(delivered.history.map(([name])=>name),['Requested','Delivered','Dispatch reply']);
  assert.equal(delivered.updated.toISOString(),'2026-03-08T12:05:00.000Z');
  assert.equal(delivered.completedAt.toISOString(),'2026-03-08T11:45:00.000Z');
  for(const status of ['Cancelled','Past - no update','Requested']) {
    assert.equal(item(status).completedAt,null);
    assert.equal(item(status).history.length,2);
  }
});

test('Needs action lists late loads first, then the boards\' order', () => {
  const base={board:'air',project:'Airport pickups',title:'Load',status:'Check',closed:false,due:null};
  const list=['old','trl','late','check','need'].map(alert=>({...base,id:alert,alert}));
  const {queue}=select(list,{metric:'action'},new Date(2026,11,22,9));
  assert.deepEqual(queue.map(i=>i.id),['late','need','trl','check','old']);
});

test('Trailers say how long they have been sitting, the longest first', () => {
  const now=new Date(2026,11,22,9);
  const trl=(id,d)=>adapt('trl',{id,trailer:id,location:'LCL',...d},{project:'Trailers',status:'Sitting',fields:[],time:()=>null});
  const list=[trl('A',{days:3,sinceText:'Dec 14 Night',sheetAt:'Dec 17 Night'}),trl('B',{days:34,sinceText:'before Nov 13',sheetAt:'Loblaws yard list'}),trl('C',{days:1}),trl('D',{})];
  assert.deepEqual(list.map(i=>i.sitting.text),['3 days','34+ days','1 day','']);
  assert.deepEqual(list.map(i=>i.sitting.seen),['Dec 17 Night','','','']);
  assert.deepEqual(select(list,{board:'trl'},now).queue.map(i=>i.id),['B','A','C','D']);
  assert.deepEqual(select(list,{board:'trl',sort:'due',reverse:true},now).queue.map(i=>i.id),['D','C','A','B']);
  assert.equal(adapt('air',{id:'X',days:3},{project:'Airport',status:'Check',fields:[],time:()=>null}).sitting,null);
});

test('Pick ups and samples say when the message first came in', () => {
  const came=(board,d)=>adapt(board,{id:'A',...d},{project:board,status:'Scheduled',fields:[],time:()=>null}).came;
  assert.equal(+came('farm',{announcedAt:'2026-12-22T08:51:00',lastEmailAt:'2026-12-22T11:00:00'}),+new Date(2026,11,22,8,51));
  assert.equal(+came('smp',{requestedAt:'2026-12-21T14:11:36.9380000'}),+new Date(2026,11,21,14,11,36));
  for(const [board,d] of [['farm',{}],['smp',{requestedAt:''}],['air',{requestedAt:'2026-12-21T14:11:36'}]]) assert.ok(!came(board,d));
});

test('An airport load is due the day it is ready to pick up', () => {
  const due=d=>adapt('air',{id:'A',lastEmailAt:'2026-12-22T09:00:00',...d},{project:'Airport',status:'Check',fields:[],time:()=>[9,15]}).due;
  for(const [tentativeReady,releaseDate,day] of [
    ['21-Dec @ 22:00','','2026-12-21'], ['22/DEC @ 5:50 AM','','2026-12-22'], ['Dec 23 @ 10:00','','2026-12-23'],
    ['21-Dec @ 20:00','22-Dec','2026-12-22'], ['READY FOR PICKUP','18-Dec','2026-12-18'], ['DRIVER @ AIRPORT','11-Dec','2026-12-11'],
    ['02-Jan @ 07:00','','2027-01-02'], ['READY FOR PICKUP','',null], ['','',null], ['31-Feb @ 07:00','',null]
  ]) assert.equal(due({tentativeReady,releaseDate}),day,tentativeReady+' / '+releaseDate);
  assert.equal(due({tentativeReady:'30-Dec @ 07:00',lastEmailAt:'2027-01-02T09:00:00'}),'2026-12-30');
  const now=new Date(2026,11,22,23,30), load=(id,day)=>({board:'air',project:'Airport',id,title:id,due:day,closed:false});
  const {counts}=select([load('a','2026-12-22'),load('b','2026-12-21')],{},now);
  assert.equal(counts.dueToday,1);assert.equal(counts.overdue,1);
});

test('The refresh button follows the office PC', () => {
  const {mailCheck}=require('./work-model.js');
  const at=s=>new Date(Date.UTC(2026,11,22,20,0,s)), iso=s=>at(s).toISOString(), asked=iso(0);
  const say=(status,s,q=asked)=>{const r=mailCheck(q,status,at(s));return [r.busy,r.text,r.warning||'',!!r.finished].join('|');};
  assert.equal(say(null,5),'true|Asking the office PC…||false');
  assert.equal(say(null,80),'false||Office PC did not answer|true');
  assert.equal(say({state:'done',askedAt:iso(-300),at:iso(-200)},5),'true|Asking the office PC…||false');
  assert.equal(say({state:'running',askedAt:asked,at:iso(50),step:2,of:4},100),'true|Checking emails… 2 of 4||false');
  assert.equal(say({state:'running',askedAt:asked,at:iso(8),step:1,of:4},200),'false||Office PC did not answer|true');
  assert.equal(say({state:'done',askedAt:asked,at:iso(90),failed:[]},95),'false|||true');
  assert.equal(say({state:'done',askedAt:iso(3),at:iso(90),failed:['Samples']},95),'false||Not checked: Samples|true');
  // Somebody else asked: everyone sees it is being checked, and nothing once it is done or old.
  assert.equal(say({state:'running',askedAt:asked,at:iso(20),step:1,of:4},30,''),'true|Checking emails… 1 of 4||false');
  assert.equal(say({state:'done',askedAt:asked,at:iso(20)},30,''),'false|||false');
});

test('rejections from Loblaws: product, trailer and dates',()=>{
  const rec=(d,status,action)=>adapt('rec',{id:'rec1',po:'2000000001',vendor:'Sample Farms',cases:'60',product:'CARROTS',dc:'Ajax',rejectedAt:'2026-12-21T09:31:00',...d},{status,action,project:'Reclamation',fields:[],time:()=>null});
  const on=rec({trailer:'715',srt:'JB-SRT900001'},'Ready to pick up',{k:'need',t:'On trailer 715'});
  assert.equal(on.title,'PO 2000000001 · Sample Farms');
  assert.deepEqual(on.brief,['60 cases · CARROTS','Trailer 715 at Ajax','JB-SRT900001']);
  assert.equal(+on.came,+new Date(2026,11,21,9,31));
  assert.equal(on.blocker,null);
  assert.equal(rec({},'Waiting for trailer').blocker,'No trailer number yet');
  assert.deepEqual(rec({},'Waiting for trailer').brief,['60 cases · CARROTS','At Loblaws Ajax']);
  const back=rec({arrivedAt:'2026-12-22T06:00:00'},'At warehouse');
  assert.ok(back.closed);assert.equal(+back.completedAt,+new Date(2026,11,22,6));
  assert.ok(rec({},'Dump or donate').closed);
});
