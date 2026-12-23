// Calendar days are local strings. Only timestamps with an explicit offset represent instants.
const WorkModel = (() => {
  const isoDay = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
  function shift(d,n) { return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12); }
  function instant(value) {
    if (value?.toDate) value = value.toDate();
    if (value instanceof Date) return Number.isFinite(+value) ? value : null;
    return typeof value === 'string' && /T.*(Z|[+-]\d\d:?\d\d)$/i.test(value) && isFinite(Date.parse(value)) ? new Date(value) : null;
  }
  function deadline(day, time) {
    if (!/^\d{4}-\d\d-\d\d$/.test(day)) return instant(day);
    const date = new Date(day+'T12:00:00');
    if (isoDay(date) !== day) return null;
    if (!time || time[0]>23 || time[1]>59) return day;
    date.setHours(...time,0,0);
    return date;
  }
  // Airport: "21-Dec @ 22:00", "22/DEC @ 5:50 AM", "Dec 22". There is no year, so take the one nearest to the load's last email.
  const months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
  function airDay(text, near) {
    const t = String(text||''), m = /\b(\d{1,2})[-\s\/]*([a-z]{3})/i.exec(t), n = /\b([a-z]{3})[a-z]*\.?[-\s\/]*(\d{1,2})\b/i.exec(t);
    const hit = [m && [m[2],m[1]], n && [n[1],n[2]]].filter(Boolean).map(([mo,d])=>[months.indexOf(mo.toLowerCase()),+d]).find(([mo])=>mo>=0);
    if (!hit) return null;
    const days = [-1,0,1].map(y=>new Date(near.getFullYear()+y,hit[0],hit[1],12)).filter(d=>d.getDate()===hit[1]);
    return days.length ? isoDay(days.sort((a,b)=>Math.abs(a-near)-Math.abs(b-near))[0]) : null;
  }
  // An airport load is due the day it is ready: the day it was released, or until then the day the AIR FREIGHT list expects it.
  function readyDay(d) {
    const near = new Date(d.lastEmailAt||NaN), at = isFinite(near) ? near : new Date();
    return airDay(d.releaseDate,at) || airDay(d.tentativeReady,at);
  }
  const alerts = ['late','need','trl','check','old'];
  const levels = ['Urgent','High','Normal','Low'];
  function classify(item, now) {
    const today = isoDay(now), timed = item.due instanceof Date;
    const day = timed ? isoDay(item.due) : item.due;
    const end = timed ? +item.due : day ? +new Date(day+'T23:59:59.999') : Infinity;
    const open = !item.closed;
    const overdue = open && (timed ? end < +now : !!day && day < today);
    const dueToday = open && day === today;
    const blocked = open && !!item.blocker;
    const priority = item.priority || (overdue || item.alert === 'late' ? 'Urgent' : blocked || item.alert ? 'High' : 'Normal');
    const rank = overdue ? 0 : blocked ? 1 : dueToday ? 2 : day ? 3 : 4;
    return {...item, key:item.board+'/'+item.id, priority, day, end, overdue, dueToday, blocked, open, rank};
  }
  const longest = (a,b) => (b.sitting?.days||0)-(a.sitting?.days||0);     // trailers: the longest stay first
  const order = (a,b) => a.rank-b.rank || a.end-b.end || levels.indexOf(a.priority)-levels.indexOf(b.priority) || longest(a,b) || a.id.localeCompare(b.id) || a.key.localeCompare(b.key);
  function select(items, {board,owner,query='',metric,sort,reverse}={}, now=new Date()) {
    const term = query.trim().toLowerCase();
    const base = items.filter(i => (!board || board===i.board) && (!owner || owner===(i.owner||'Unassigned')) &&
      (!term || [i.id,i.title,i.project,i.owner||'Unassigned',i.extra].join(' ').toLowerCase().includes(term)))
      .map(i=>classify(i,now)).sort(order);
    const counts = {};
    for (const k of ['overdue','dueToday','blocked','open']) counts[k]=base.filter(i=>i[k]).length;
    const queue = base.filter(i=>metric==='action' ? i.alert : i[metric||'open']);
    // Needs action keeps the boards' order: late, needs a driver, trailers, check, did it arrive.
    if (metric==='action' && !sort) queue.sort((a,b)=>alerts.indexOf(a.alert)-alerts.indexOf(b.alert) || order(a,b));
    if (sort) queue.sort((a,b)=>{
      const diff = sort==='due' ? a.end-b.end || longest(a,b) : sort==='priority' ? levels.indexOf(a.priority)-levels.indexOf(b.priority)
        : String(a[sort]||'Unassigned').localeCompare(String(b[sort]||'Unassigned'));
      return (reverse ? -diff : diff) || order(a,b);
    });
    return {base,counts,queue};
  }
  // The email checks save some times as local time, without an offset.
  function local(value) {
    const m = /^(\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?)(\.\d+)?$/.exec(value||'');
    return m ? new Date(m[1]) : instant(value);
  }
  function adapt(board, d, {project, status, action, time, fields}) {
    const title = board==='trl' ? 'Trailer '+(d.trailer||d.unit||d.id) : board==='smp' ? d.deliverTo||d.title||d.so||d.id :
      [d.po && 'PO '+d.po, board==='air' ? d.vendor||d.pickupLocation : board==='rec' ? d.vendor : d.place].filter(Boolean).join(' · ') || d.awb || d.pl || d.id;
    // Pick ups and samples: only explicit appointments and delivery dates count, not ready times.
    const due = board==='air' ? readyDay(d) : board==='farm' ? deadline(d.pickupDate, /appoint|appt/i.test(d.readyNote) && time(d.readyNote))
      : board==='smp' ? deadline(d.dueDate,time(d.dueNote)) : null;
    const closed = ['Back','Picked up','At warehouse','Delivered','Cancelled','Past - no update','Dump or donate'].includes(status);
    const blocker = ['Check','Off list - check','Arrived - not ready','Not ready yet','Waiting for trailer'].includes(status) ?
      action?.t || (board==='rec' ? 'No trailer number yet' : 'Waiting for pickup readiness') : null;
    const completedAt = instant(({air:'Picked up',smp:'Delivered',trl:'Back',rec:'At warehouse'})[board]===status &&
      ({air:d.pickedUpAt,smp:d.deliveredAt,trl:d.backAt,rec:local(d.arrivedAt)})[board]);
    // When the message about it first came in. Only pick ups, samples and rejections start with one email.
    const came = local(({farm:d.announcedAt,smp:d.requestedAt,rec:d.rejectedAt})[board]);
    const history=[[board==='farm'?'First email':board==='rec'?'Rejected':'Requested',came||d.requestedAt],['Dispatch reply',d.replyAt],['Email received',d.lastEmailAt],
      ['Inventory check',d.sheetAt],['Edited',d.editedAt],[status,completedAt]]
      .map(([label,value])=>[label,instant(value)]).filter(([,at])=>at).sort((a,b)=>a[1]-b[1]);
    const updated=history.at(-1)?.[1];
    const details = fields.flatMap(([,group])=>group.map(([field,name])=>[name,d[field]]));
    details.push(['Dispatch reply',[d.replyBy,d.replyNote].filter(Boolean).join(' · ')],['Email updates',d.emailNotes],['Last email',d.lastEmailSubject],['Return evidence',d.proof]);
    // Trailers have no deadline. What counts is how long they have been at one place.
    const n = +d.days || 0, over = /^before/i.test(d.sinceText||'');
    const sitting = board==='trl' ? {days:n, text:n ? n+(over?'+':'')+(n===1 && !over?' day':' days') : '', since:d.sinceText||'', seen:/^[A-Z][a-z]{2} \d/.test(d.sheetAt||'')?d.sheetAt:'', place:d.location||''} : null;
    // Rejections: what comes back and where it stands, in two short lines.
    const brief = board==='rec' ? [[d.cases&&d.cases+' cases',d.product].filter(Boolean).join(' · '),
      [d.trailer?'Trailer '+d.trailer:'',d.dc?(d.trailer?'at ':'At Loblaws ')+d.dc:''].filter(Boolean).join(' '),d.srt] : null;
    return {board,id:d.id,project,sitting,unit:board==='rec'&&d.trailer||'',brief:brief&&brief.filter(Boolean),kind:board==='smp'?d.kind||'':'',title:String(title),status,owner:d.driverName?.trim()||null,
      closed,blocker,due,came,updated,history,completedAt,notes:d.notes,
      alert:action?.k,reason:action?.t,details:details.filter(([,v])=>v),extra:[d.srt,d.burnacPo,d.vendor,d.dc,d.trailer,d.awb,d.pl,d.so,d.location,d.product,d.items,d.pickupLocation].join(' ')};
  }
  // What the refresh button shows while the office PC checks the emails. asked = when it was clicked, status = what the PC last said.
  function mailCheck(asked, status, now=new Date()) {
    const at = instant(status?.at), fresh = at && Math.abs(now-at) < 150000;
    const running = status?.state==='running' && fresh, text = running ? 'Checking emails… '+status.step+' of '+status.of : '';
    if (!asked) return {busy:running, text};
    if (status?.askedAt>=asked && status.state==='done') return {finished:true, busy:false, text:'', warning:status.failed?.length ? 'Not checked: '+status.failed.join(', ') : ''};
    if (running) return {busy:true, text};
    // The PC looks every 10 seconds. After that the time without any sign of it counts.
    if (now-Math.max(new Date(asked),at||0) > 75000) return {finished:true, busy:false, text:'', warning:'Office PC did not answer'};
    return {busy:true, text:'Asking the office PC…'};
  }
  // A refresh replaces only the selected subscriptions, retaining their last successful reads.
  function connect(sources, subscribe, notify, timeout=15000) {
    return function reload(list) {
      if (list.some(b=>sources[b].active && sources[b].loading)) return;
      for (const b of list) {
        const prev=sources[b];
        prev.stop?.();clearTimeout(prev.timer);
        const s=sources[b]={active:true,items:prev.items,success:prev.success,loading:true};
        const update=(items,error,denied)=>{
          if (s!==sources[b]) return;
          const announce=s.loading || !!error || !!s.error;
          clearTimeout(s.timer);
          s.loading=false;s.error=error;
          if (denied) {s.items=null;s.success=null;}
          if (items) {s.items=items;s.success=new Date();}
          notify(announce);
        };
        const fail=e=>{
          const denied=['unauthenticated','permission-denied'].includes(e?.code);
          update(null,denied?'Access denied':'Refresh failed',denied);
        };
        s.timer=setTimeout(fail,timeout);
        try { s.stop=subscribe(b,items=>update(typeof items==='function'?items:()=>items),fail); }
        catch (e) { fail(e); }
      }
      notify(false);
    };
  }
  return {isoDay,shift,instant,deadline,classify,select,adapt,levels,connect, mailCheck};
})();
if (typeof module !== 'undefined') module.exports = WorkModel;
