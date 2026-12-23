const sampleData = (() => {
  const {isoDay,shift} = typeof module === 'undefined' ? WorkModel : require('./work-model.js');
  const projects = {ops:'Operations',launch:'Launch',reports:'Reporting'};
  function records(now) {
    const day = n=>isoDay(shift(now,n));
    return [
      [101,'Resolve missing shipment details','ops','Ari','Blocked','Urgent',-1,'Awaiting carrier reply'],
      [102,'Review supplier changes','ops','Lee','In progress','High',-1],
      [103,'Confirm release checklist','launch','Ari','Blocked','High',0,'Awaiting sign-off'],
      [104,'Prepare weekly summary','reports','Ari','In progress','Normal',0],
      [105,'Check inventory exceptions','ops','Lee','To do','High',0],
      [106,'Update rollout notes','launch','Ari','To do','Normal',1],
      [107,'Organize archived reports','reports',null,'To do','Low',null],
      [108,'Publish status update','reports','Ari','Done','Normal',-1]
    ].map(([id,title,board,owner,status,priority,n,blocker],i)=>{
      const updated = new Date(Math.max(+new Date(day(0)+'T00:00'), +now-((i+1)%8*18+6)*60000));
      return {id:'W-'+id,board,project:projects[board],title,owner,status,priority,due:n===null?null:day(n),
        blocker,closed:status==='Done',updated,completedAt:status==='Done'?updated:null};
    });
  }
  function events(now) {
    return [['Operations check-in','ops',101,30],['Launch review','launch',103,150]].map(([title,board,id,mins])=>{
      const at = new Date(+now+mins*60000);
      at.setMinutes(Math.floor(at.getMinutes()/15)*15,0,0);
      return {title,board,project:projects[board],key:board+'/W-'+id,at};
    });
  }
  return {projects,records,events};
})();
if (typeof module !== 'undefined') module.exports = sampleData;

// Fictional dispatch records. This demo never subscribes to Firebase.
function sampleDispatch(now) {
  const {isoDay,shift}=typeof module==='undefined'?WorkModel:require('./work-model.js');
  const projects={air:'Airport pickups',farm:'NRV pick ups',smp:'Samples',trl:'Trailers',rec:'Reclamation'};
  const day=n=>isoDay(shift(now,n));
  const ago=minutes=>new Date(now-minutes*60000);
  const rows=[
    ['48312','air','PO 48312 · Menzies','Ari','Not ready yet',-1,'Waiting for the cargo release','Dispatch requested an updated release time.',8,'KA 14','YYZ → Zenway'],
    ['48291','farm','PO 48291 · Greenfield','Lee','Scheduled',-1,'','The loading dock is ready. Confirm arrival with dispatch.',24,'TR 07','Milton → Burnac'],
    ['48348','smp','Riverside Market','Ari','Check',0,'Receiving window unconfirmed','The receiver requested a later drop-off.',12,'VN 03','Zenway → Riverside'],
    ['48305','air','PO 48305 · Swissport','Maya','Driver dispatched',0,'','Driver is heading to the cargo terminal.',36,'TR 12','YYZ → Burnac'],
    ['48359','farm','PO 48359 · North Grove','Ari','Driver assigned',0,'','Check in at the west gate for dock 4.',62,'KA 14','Burlington → Zenway'],
    ['48374','smp','Harbour Foods','Ari','Requested',1,'','Two sample cases for the purchasing team.',22,'','Burnac → Harbour'],
    ['T-806','trl','Trailer 806 · LCL',null,'Sitting',null,'','Waiting for a driver to bring the trailer back.',94,'','LCL → Zenway'],
    ['2000048401','rec','PO 2000048401 · Sample Farms',null,'Ready to pick up',null,'','On trailer 806 at Ajax, no driver',42,'','Loblaws Ajax → Zenway'],
    ['48262','air','PO 48262 · Cargojet','Ari','Picked up',-1,'','Collected from the cargo terminal.',3,'KA 14','Hamilton → Zenway']
  ];
  const records=rows.map(([id,board,title,owner,status,n,blocker,notes,minutes,truck,route],index)=>{
    const closed=status==='Picked up';
    const updated=closed?new Date(Math.max(+new Date(day(0)+'T00:00'),+ago(minutes))):ago(minutes);
    const alert=blocker?'check':[1,6].includes(index)?'need':null;
    const steps=closed||!alert&&status!=='Driver dispatched'&&status!=='Driver assigned'?[]:
      board==='trl'?[['asked','Asked LCL',true],['assign','Assign driver'],['back','Back']]:
      [['assign',owner?'Change driver':'Assign driver',!owner],['picked',board==='smp'?'Out for delivery':'Picked up'],...(alert?[['arrived',board==='smp'?'Delivered':'Arrived']]:[])];
    const sitting=board==='trl'?{days:4,text:'4 days',since:'Dec 18 Day',seen:'Dec 22 Day',place:'LCL Ajax'}:null;
    const came=['farm','smp'].includes(board)?new Date(now-(minutes+95)*60000):null;
    return {id,board,title,owner,sitting,came,steps,status,due:n===null?null:day(n),project:projects[board],blocker,notes,updated,
      alert,closed,completedAt:closed?updated:null,extra:[truck,route].join(' '),reason:blocker||(alert?notes:''),
      details:[['Route',route],['Truck',truck||'Unassigned']],
      history:[['Booked',ago(minutes+145)],['Dispatch update',ago(minutes+45)],[status,updated]]};
  });
  const events=[['Terminal check-in',3,25],['Dock 4 appointment',4,105]].map(([title,n,mins])=>{
    const {board,id}=records[n], at=new Date(+now+mins*60000);
    at.setMinutes(Math.floor(at.getMinutes()/5)*5,0,0);
    return {key:board+'/'+id,title,board,project:projects[board],at};
  });
  return {projects,records,events};
}
if (typeof module!=='undefined') module.exports.sampleDispatch=sampleDispatch;
