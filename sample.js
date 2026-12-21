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
