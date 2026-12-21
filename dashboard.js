function mountDashboard(host, config) {
  const {projects, demo, user, subscribe, events=[]} = config;
  const {isoDay, shift, select, levels} = WorkModel;
  const root = host.attachShadow({mode:'open'});
  const $ = id=>root.getElementById(id);
  const esc = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths = {
    overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
    calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2 M8 3v4m8-4v4M3 10h18M8 14h2m4 0h2m-8 3h2',
    clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
    blocked:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M6 6l12 12',
    open:'m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
    refresh:'M20 10a8 8 0 0 0-14-3L3 10m0-6v6h6m-5 4a8 8 0 0 0 14 3l3-3m-6 0h6v6',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
    close:'M6 6l12 12M6 18 18 6', check:'m5 12 4 4L19 6',right:'m9 6 6 6-6 6',down:'m6 9 6 6 6-6',
    panel:'M3 4h18v16H3zM9 4v16', menu:'M3 6h18M3 12h18M3 18h18',
    density:'M3 5h18M3 10h18M3 15h18M3 20h18',save:'M6 3h12v18l-6-4-6 4z',
    exit:'M10 3H4v18h6m-1-9h12m-5-5 5 5-5 5',source:'M14 3h7v7M21 3 10 14M10 5H4v15h15v-6',
    ops:'m3 7 9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7 4.8l9 5',
    launch:'M8 16 4 15l-2-4 5-1q5-8 15-8 0 10-8 15l-1 5-4-2zM7 10l7 7M3 18l-1 4 4-1M17 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
    reports:'M5 2h10l4 4v16H5zM14 2v5h5M9 17v-3m3 3V9m3 8v-5',
    farm:'M2 5h12v12H8m-4 0H2zM14 9h5l3 4v4h-2m-4 0h-2M8 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    air:'m3 12 2-2 6 1 7-7q4-3 3 2l-7 8 1 6-2 2-4-7z',
    trl:'M2 5h18v11H2zM5 16v4m-2 0h4m13-6h2m-5 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    action:'M12 3 2 21h20zM12 9v5m0 3v.3',queue:'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
    activity:'M2 12h5l3-8 4 16 3-8h5',sort:'m8 4-4 4m4-4v16m8-16v16m0 0 4-4'
  };
  paths.smp=paths.ops;
  const icon = name=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`;
  const boards=Object.keys(projects);
  const tag = b=>`<span class="tile b${boards.indexOf(b)}">${icon(b)}</span>`;
  const metrics={overdue:'Overdue',dueToday:'Due today',blocked:'Blocked',open:'Open work'};
  const names={overview:'Overview',mine:'My work',health:demo?'Projects':'Boards',agenda:'Schedule',action:'Needs action',closed:'Closed',...projects};
  const prefKey='nrv.dashboard.v1.'+(demo?'sample':config.role);
  let prefs={};
  try { prefs=JSON.parse(localStorage.getItem(prefKey))||{}; } catch {}
  function persist() {
    try { localStorage.setItem(prefKey,JSON.stringify(prefs)); }
    catch { $('announce').textContent='Preferences available for this session only.'; }
  }
  const state={board:'',owner:'',query:'',metric:'',sort:'',reverse:false,range:7,page:0};
  const sources=Object.fromEntries(boards.map(b=>[b,{loading:true}]));
  let data, now, current, activeKey, navTarget='', savedScroll=0, trigger;
  const byKey=(container,key)=>[...container.querySelectorAll('button[data-key]')].find(b=>b.dataset.key===key);
  function restoreFocus() {
    const button=trigger?.isConnected?trigger:byKey($('queue'),activeKey);
    (button||$('find')).focus({preventScroll:true});
  }
  const label = (name,i)=>`<button data-nav="${name}" aria-label="${names[name]}" title="${names[name]}">
    ${i==='stack'?'<span class="stack"><i></i><i></i><i></i></span>':icon(i)}<span>${names[name]}</span>
    ${boards.includes(name)?`<small id="count-${name}"></small>`:''}</button>`;
  const toggle=(id,name,i)=>`<button id="${id}" title="${name}" aria-label="${name}">${icon(i)}<span>${name}</span></button>`;
  const only=(id,name,i)=>`<button id="${id}" aria-label="${name}" title="${name}">${icon(i)}</button>`;
  // Static contour lines keep the metrics distinct without implying a time series.
  function contours(i) {
    return `<svg class="contours" aria-hidden="true" viewBox="0 0 190 110" preserveAspectRatio="none">
      ${Array.from({length:23},(_,j)=>`<path d="M-6 ${87+j*2} C60 ${110-j*2}, 68 ${28+i*10+j*4}, 122 ${49+i*8+j*3} S174 ${34+j*4}, 201 ${8+i*7+j*2.9}"/>`).join('')}
    </svg>`;
  }
  root.innerHTML=`<link rel="stylesheet" href="dashboard.css">
    <div id="app">
      <aside id="sidebar">
        <div class="brand"><svg viewBox="0 0 36 36" aria-hidden="true"><path fill="#9d91ff" d="M2 30 9 6h7L9 30z"/><path fill="#7763ee" d="M9 6h8l10 24h-8z"/><path fill="#c3bdff" d="M20 30 27 6h7l-7 24z"/></svg><strong>NRV Dash</strong>${only('collapse','Collapse navigation','panel')}</div>
        <nav aria-label="Workspace">
          ${label('overview','overview')}${demo?label('mine','user'):label('action','action')}
          ${label('health','stack')}${label('agenda','calendar')}${label('closed','check')}
          <h3>${demo?'Projects':'Boards'}</h3>${boards.map(b=>label(b,b)).join('')}
          <h3>Views</h3>
          ${toggle('save','Save filters','save')}${toggle('restore','Saved view','overview')}
        </nav>
        <div class="bottom">
          ${toggle('density','Compact rows','density')}
          ${!demo?toggle('boards','Dispatch boards','source'):''}
          <div class="profile"><b>${demo?'A':config.role==='admin'?'A':'T'}</b><span>${demo?'Ari':config.role==='admin'?'Admin':'Team'}<small>${demo?'Sample workspace':'NRV Dispatch'}</small></span>
          ${!demo?only('logout','Sign out','exit'):''}</div>
        </div>
      </aside>
      <dialog id="sheet" aria-label="Navigation"></dialog>
      <main>
        <header id="bar">
          ${only('menu','Open navigation','menu')}<h1 id="title">Overview</h1>
          ${demo?'<span class="sample">Sample data</span>':''}
          <label class="search">${icon('search')}<input type="search" id="find" aria-label="Search work" autocomplete="off" placeholder="Search work…"><kbd>Ctrl K</kbd></label>
          <label class="scope">${icon('user')}<select id="scope" aria-label="Filter by ${demo?'owner':'driver'}"></select>${icon('down')}</label>
          <span id="sync"></span>${toggle('refresh','Refresh','refresh')}
        </header>
        <div class="content">
          <div id="errors"></div><div role="status" class="sr" id="announce"></div>
          <div id="metrics">${Object.entries(metrics).map(([k,name],i)=>`<button class="metric ${k}" data-metric="${k}" aria-pressed="false">
            ${contours(i)}<span>${icon(['clock','calendar','blocked','open'][i])}${name}</span><strong id="n-${k}"></strong><i>${icon('check')}</i>
          </button>`).join('')}</div>
          <div class="grid">
            <section id="queue" aria-label="Priority queue"></section>
            <div class="side"><section id="agenda" tabindex="-1"></section><section id="blocks"></section></div>
            <section id="health" tabindex="-1"></section><section id="activity"></section>
            <section id="chart"></section>
          </div>
        </div>
      </main>
      <dialog id="detail" aria-labelledby="item-title">
        <div class="dh"><span>Work details</span>${only('dismiss','Close details','close')}</div><div id="record"></div>
      </dialog>
    </div>`;
  const rail=matchMedia('(min-width:720px) and (max-width:1199px)');
  const phone=matchMedia('(max-width:719px)');
  function layout() {
    const collapsed= !phone.matches && (rail.matches ? !prefs.expandRail : !!prefs.collapsed);
    $('app').classList.toggle('rail',collapsed);
    $('app').classList.toggle('compact',!!prefs.dense);
    $('density').setAttribute('aria-pressed',!!prefs.dense);
    $('restore').hidden=!prefs.view;
    $('collapse').title=phone.matches?'Close navigation':collapsed?'Expand navigation':'Collapse navigation';
    $('collapse').setAttribute('aria-label',$('collapse').title);
    $('collapse').innerHTML=icon(phone.matches?'close':'panel');
    $('collapse').setAttribute('aria-expanded',!collapsed);
  }
  function parkNav() { $('app').prepend($('sidebar'));layout(); }
  $('sheet').onclose=parkNav;
  phone.onchange=()=>{ $('sheet').close();layout(); };
  rail.onchange=layout;
  layout();
  const localTime=d=>d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
  const shortDay=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric'});
  function dueText(i) {
    if (!i.day) return 'No date';
    const day=i.day===isoDay(now)?'Today':i.day===isoDay(shift(now,-1))?'Yesterday':i.day===isoDay(shift(now,1))?'Tomorrow':shortDay(new Date(i.end));
    return day+(i.due instanceof Date?' · '+localTime(i.due):'');
  }
  const avatar=name=>`<span aria-hidden="true" class="avatar a${name?name.charCodeAt(0)%3:3}">${esc(name?name.split(/\s+/).slice(0,2).map(s=>s[0]).join(''):'–')}</span>`;
  const badge=i=>`<span class="badge ${i.blocked?'warning':i.status==='Cancelled' || i.status==='Past - no update'?'':i.closed?'good':['In progress','Driver assigned','Driver dispatched','Out for delivery','Released'].includes(i.status)?'blue':''}">${esc(i.status)}</span>`;
  const priority=i=>`<span class="priority p${levels.indexOf(i.priority)}"><i></i>${i.priority}</span>`;
  const openBtn=(i,html)=>`<button data-key="${esc(i.key)}">${html}</button>`;
  const noData=text=>`<p class="empty">${text}</p>`;
  function row(i) {
    return `<tr data-row="${esc(i.key)}">
      <td>${openBtn(i,`${tag(i.board)}<span class="item"><b title="${esc(i.title)}">${esc(i.title)}</b><small>${esc(i.project)}${!demo && i.reason?' · '+esc(i.reason):''}</small></span>`)}</td>
      <td><span class="owner">${avatar(i.owner)}${esc(i.owner||'Unassigned')}</span></td>
      <td>${badge(i)}</td><td class="${i.overdue?'late':''}">${i.overdue?'<span class="sr">Overdue </span>':''}${dueText(i)}</td>
      <td>${priority(i)}</td>
    </tr>`;
  }
  const cols={title:'Work item',owner:demo?'Owner':'Driver',status:'Status',due:'Due',priority:'Priority'};
  function renderQueue(pending,missing) {
    const n=data.queue.length, pageSize=prefs.dense?10:7;
    state.page=Math.min(state.page,Math.max(0,Math.ceil(n/pageSize)-1));
    const start=state.page*pageSize;
    const chips={board:projects[state.board],owner:state.owner,metric:metrics[state.metric]||names[state.metric],query:state.query,sort:cols[state.sort]};
    const filters=Object.entries(chips).filter(([,v])=>v);
    const headings=Object.entries(cols).map(([k,title])=>{
      const selected=k===state.sort;
      return `<th scope="col" aria-sort="${selected?state.reverse?'descending':'ascending':'none'}"><button data-sort="${k}">${title}${selected?(state.reverse?' ↓':' ↑'):k==='title'?icon('sort'):''}</button></th>`;
    }).join('');
    $('queue').innerHTML=`<div class="heading"><h2>${icon('queue')}Priority queue <em>${pending?'…':missing?'—':n}</em></h2>
      ${filters.length?'<button data-clear>Clear all</button>':'<small>Priority order</small>'}</div>
      ${filters.length?`<div class="chips">${filters.map(([k,v])=>`<button data-remove="${k}" aria-label="Remove ${esc(v)}"><span>${esc(v)}</span>${icon('close')}</button>`).join('')}</div>`:''}
      ${pending?'<div class="skeleton"></div>':n?`<table aria-label="Work queue"><thead><tr>${headings}</tr></thead><tbody>${data.queue.slice(start,start+pageSize).map(row).join('')}</tbody></table>
        <footer><small>Showing ${start+1}–${Math.min(n,start+pageSize)} of ${n}</small>
        ${n>pageSize?`<button id="prev" aria-label="Previous page" ${!start?'disabled':''}>←</button><button id="next" aria-label="Next page" ${start+pageSize>=n?'disabled':''}>→</button>`:''}
        <button id="closed">${state.metric==='closed'?'View open work':'View closed'}${icon('right')}</button></footer>`:
      noData(missing?'Records unavailable':filters.length?'No matching work<br><button data-clear>Reset filters</button>':'No open work')}`;
  }
  function renderSide(fallback) {
    const {base}=data;
    const upcoming=base.filter(i=>i.open && i.day && !i.overdue).map(i=>({...i,at:new Date(i.end)}));
    const schedule=events.filter(e=>+e.at>=+now && base.some(i=>i.key===e.key));
    const agenda=[...schedule,...upcoming].sort((a,b)=>a.at-b.at);
    const blocked=base.filter(i=>i.blocked);
    const more=navTarget==='agenda';
    $('agenda').innerHTML=`<div class="heading"><h2>${icon('calendar')}${demo?'Schedule':'Upcoming deadlines'}</h2><small>${shortDay(now)}</small></div>
      ${fallback || (agenda.length?`<div class="timeline">${agenda.slice(0,more?agenda.length:3).map((i,j)=>{
        const today=isoDay(i.at)===isoDay(now);
        const time=i.day && typeof i.due==='string' ? (today?'Today':shortDay(i.at)) : (today?'':shortDay(i.at)+' ')+localTime(i.at);
        return openBtn(i,`<time>${esc(time)}</time><i></i><span><b>${esc(i.title)}</b><small>${esc(i.project)}${i.day?' · Deadline':''}</small></span>${j===0?'<em>Next</em>':''}`);
      }).join('')}</div>${agenda.length>3?`<button id="all-agenda">${more?'Show less':'Full schedule'}${icon('right')}</button>`:''}`:noData('No upcoming deadlines'))}`;
    $('blocks').innerHTML=`<div class="heading"><h2>${icon('blocked')}Blocked <em>${fallback?'—':blocked.length}</em></h2>
      ${blocked.length?'<button data-filter="blocked">View all '+icon('right')+'</button>':''}</div>
      ${fallback || blocked.slice(0,3).map(i=>openBtn(i,`<span class="item"><b>${esc(i.title)}</b><small>${esc(i.blocker)} · ${esc(i.owner||'Unassigned')}</small></span>${icon('right')}`)).join('') || noData('No blockers')}`;
    const recent=base.filter(i=>i.updated).sort((a,b)=>b.updated-a.updated).slice(0,5);
    $('activity').hidden=!recent.length;
    $('activity').innerHTML=`<div class="heading"><h2>${icon('activity')}Recent activity</h2></div>`+
      recent.map(i=>openBtn(i,`${tag(i.board)}<span class="item"><b>${esc(i.title)}</b><small>${esc(i.status)} · ${shortDay(i.updated)} · ${localTime(i.updated)}</small></span>`)).join('');
    $('health').innerHTML=`<div class="heading"><h2>${icon('open')}${demo?'Project':'Board'} health</h2></div>`+
      boards.filter(b=>!state.board||state.board===b).map(b=>{
        const list=base.filter(i=>i.board===b);
        const unavailable=!sources[b].items;
        return `<button data-board="${b}">${tag(b)}<b>${projects[b]}</b>${unavailable?'<small>Unavailable</small>':`<span>${list.filter(i=>i.open).length} open</span><span class="warning">${list.filter(i=>i.blocked).length} blocked</span>`}${icon('right')}</button>`;
      }).join('');
    renderChart();
  }
  function renderChart() {
    const done=data.base.filter(i=>i.completedAt && i.completedAt<=now);
    $('chart').hidden=!done.length;
    if (!done.length) { $('chart').replaceChildren();return; }
    const range=state.range;
    const days=Array.from({length:range},(_,n)=>shift(now,1-range+n));
    const counts=days.map(day=>done.filter(i=>isoDay(i.completedAt)===isoDay(day)).length);
    const max=Math.max(1,...counts);
    if (!$('bars')) $('chart').innerHTML=`<div class="heading"><h2>Recorded completions</h2><div id="ranges">${[7,30,90].map(n=>`<button data-days="${n}" aria-label="${n} days">${n}d</button>`).join('')}</div></div><div id="bars"></div><div id="axis"></div>`;
    $('ranges').style.setProperty('--idx',[7,30,90].indexOf(range));
    for (const b of $('ranges').children) b.setAttribute('aria-pressed',+b.dataset.days===range);
    $('bars').innerHTML=days.map((day,n)=>`<span title="${shortDay(day)} · ${counts[n]}" style="height:${counts[n]*100/max}%"><span class="sr">${shortDay(day)} · ${counts[n]} completed</span></span>`).join('');
    $('axis').innerHTML=`<small>${shortDay(days[0])}</small><small>${counts.reduce((a,b)=>a+b,0)} recorded in ${range} days</small><small>Today</small>`;
  }
  function details(i) {
    current=i;
    if (!i) { $('record').innerHTML='<h2 id="item-title">Record no longer available</h2>';return; }
    const fields=[[demo?'Project':'Board',esc(i.project)],['Status',badge(i)],[demo?'Owner':'Driver',esc(i.owner||'Unassigned')],
      ['Priority',priority(i)],['Due',i.due instanceof Date?i.due.toLocaleString():i.due||'No date'],
      ['Blocker',esc(i.blocker||'None')],['Notes',esc(i.notes||'—')],['Last update',i.updated?.toLocaleString()||'Unavailable']];
    if (i.reason) fields.push(['Needs action',esc(i.reason)]);
    for (const [k,v] of i.details||[]) fields.push([esc(k),esc(v)]);
    $('record').innerHTML=`<small>${esc(i.id)}</small><h2 id="item-title">${esc(i.title)}</h2>
      <dl>${fields.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
      ${!demo?'<button id="source">Open in source '+icon('source')+'</button>':''}`;
  }
  function render() {
    now=new Date();
    const focus=root.activeElement, container=focus?.closest('section');
    const identity=focus?.outerHTML;
    const all=boards.flatMap(b=>sources[b].items?.()||[]);
    const selected=state.board?[state.board]:boards;
    const included=selected.map(b=>sources[b]);
    const available=included.some(s=>s.items);
    const loading=boards.some(b=>sources[b].loading);
    const pending=included.some(s=>s.loading&&!s.items) && !available;
    const incomplete=included.some(s=>!s.items);
    const failed=boards.filter(b=>sources[b].error);
    if (!demo && state.owner && failed.some(b=>!sources[b].items) && !all.some(i=>(i.owner||'Unassigned')===state.owner)) state.owner='';
    const owners=[...new Set([...all.map(i=>i.owner||'Unassigned'),state.owner].filter(Boolean))].sort();
    const options='<option value="">All '+(demo?'owners':'drivers')+'</option>'+owners.map(o=>`<option>${esc(o)}</option>`).join('');
    if ($('scope').innerHTML!==options) $('scope').innerHTML=options;
    $('scope').value=state.owner;
    data=select(all,state,now);
    $('refresh').disabled=loading;
    $('refresh').classList.toggle('busy',loading);
    const last=boards.map(b=>sources[b].success).filter(Boolean).sort((a,b)=>a-b)[0];
    $('sync').textContent=loading?'Refreshing…':failed.length?last?'Stale data':'Unavailable':last?'Updated '+localTime(last):'Connecting…';
    $('sync').title=boards.map(b=>projects[b]+' · '+(sources[b].success?.toLocaleString()||'Unavailable')).join('\n');
    $('sync').className=failed.length?'warning':'';
    $('errors').innerHTML=failed.map(b=>`<div>${projects[b]} · ${sources[b].error}${sources[b].items?' · Showing last result':''}<button data-retry="${b}" ${loading?'disabled':''}>Retry</button></div>`).join('')+
      (incomplete && available?'<div>Partial results · Totals unavailable until all selected sources load.</div>':'');
    const nav=navTarget || state.board || (['closed','action'].includes(state.metric)?state.metric:demo && state.owner===user?'mine':'overview');
    $('title').textContent=names[nav];$('title').title=names[nav];
    for (const b of root.querySelectorAll('[data-nav]')) b.setAttribute('aria-current',b.dataset.nav===nav?'page':'false');
    for (const b of boards) $('count-'+b).textContent=sources[b].items?all.filter(i=>i.board===b&&!i.closed).length:'–';
    for (const k in metrics) {
      const num=$('n-'+k);
      num.textContent=incomplete?pending?'':'Unavailable':data.counts[k];
      num.className=incomplete?pending?'loading':'unavailable':'';
      num.parentNode.setAttribute('aria-pressed',state.metric===k);
    }
    renderQueue(pending,!available);
    renderSide(pending?'<div class="skeleton short"></div>':!available?noData('Unavailable'):'');
    if ($('detail').open) details(data.base.find(i=>i.key===activeKey));
    if (focus && !focus.isConnected) {
      const next=[...(container||root).querySelectorAll('button')].find(b=>b.outerHTML===identity);
      (next||($('detail').open?$('dismiss'):$('find'))).focus({preventScroll:true});
    }
  }
  const reload=WorkModel.connect(sources, subscribe, announce=>{
    render();
    if (announce && boards.every(k=>!sources[k].loading))
      $('announce').textContent=boards.some(k=>sources[k].error)?'Some sources failed. Retry available.':'Updated at '+localTime(new Date());
  });
  function change(patch,target='') {
    navTarget=target;
    Object.assign(state,{page:0},patch);
    $('find').value=state.query;
    render();
  }
  const reset={board:'',owner:'',query:'',metric:'',sort:'',reverse:false};
  function navigate(n) {
    $('sheet').close();
    if (n==='agenda'||n==='health') {
      change({},n);
      $(n).focus({preventScroll:true});$(n).scrollIntoView({block:'start'});
    } else {
      change({...reset,board:boards.includes(n)?n:'',owner:n==='mine'?user:'',metric:['closed','action'].includes(n)?n:''});
      window.scrollTo(0,0);
    }
  }
  function open(key) {
    const i=data.base.find(r=>r.key===key);
    if (!i) return;
    trigger=root.activeElement?.dataset.key===key?root.activeElement:byKey($('queue'),key);
    activeKey=key;
    details(i);
    $('detail').showModal();$('detail').scrollTop=0;
  }
  $('detail').onclose=()=>{ if (!host.hidden) restoreFocus(); };
  function leave(item) {
    savedScroll=scrollY;
    $('detail').close();$('sheet').close();
    config.openSource(item);
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button,[data-row]');
    if (!b) {
      const dlg=e.target;
      if (dlg.matches('dialog') && (e.clientX<dlg.getBoundingClientRect().left||e.clientX>dlg.getBoundingClientRect().right)) dlg.close();
      return;
    }
    const {nav,key,row,metric,filter,remove,sort,board,days,retry}=b.dataset;
    if (nav) return navigate(nav);
    if (key||row) return open(key||row);
    if (metric||filter) {
      change({metric:metric===state.metric?'':metric||filter,sort:''});
      if (filter) $('queue').scrollIntoView({block:'start'});
      return;
    }
    if (b.hasAttribute('data-clear')) { change(reset);$('find').focus();return; }
    if (remove) { change({[remove]:''});return; }
    if (sort) {
      change({sort,reverse:state.sort===sort&&!state.reverse});
      root.querySelector('[data-sort="'+sort+'"]').focus({preventScroll:true});return;
    }
    if (board) { change({board});window.scrollTo(0,0);return; }
    if (days) { state.range=+days;renderChart();return; }
    if (retry) return reload([retry]);
    switch(b.id) {
      case 'refresh': reload(boards);break;
      case 'dismiss': $('detail').close();break;
      case 'source': leave(current);break;
      case 'boards': leave();break;
      case 'logout': config.signOut();break;
      case 'closed': change({metric:state.metric==='closed'?'':'closed'});break;
      case 'all-agenda': change({},navTarget==='agenda'?'':'agenda');$('agenda').focus();break;
      case 'prev':case 'next':
        state.page+=b.id==='next'?1:-1;render();
        root.querySelector('tbody button')?.focus({preventScroll:true});$('queue').scrollIntoView({block:'nearest'});break;
      case 'density': prefs.dense=!prefs.dense;persist();layout();render();break;
      case 'menu': $('sheet').append($('sidebar'));$('sheet').showModal();break;
      case 'collapse':
        if (phone.matches) { $('sheet').close();break; }
        if (rail.matches) prefs.expandRail=!prefs.expandRail;
        else prefs.collapsed=!prefs.collapsed;
        persist();layout();break;
      case 'save':
        // Never persist free text, record identifiers or live driver names.
        prefs.view={board:state.board,metric:state.metric,sort:state.sort,reverse:state.reverse,owner:demo?state.owner:''};
        persist();layout();
        $('save').querySelector('span').textContent='View saved';
        $('announce').textContent='Saved view. Search and live driver names stay private.';
        setTimeout(()=>$('save').querySelector('span').textContent='Save filters',1800);break;
      case 'restore': $('sheet').close();change({...reset,...prefs.view});window.scrollTo(0,0);break;
    }
  });
  $('scope').onchange=e=>change({owner:e.target.value});
  $('find').oninput=e=>change({query:e.target.value});
  const isVisible=()=>!host.hidden && !document.querySelector('dialog[open]');
  document.addEventListener('keydown',e=>{
    if (!isVisible() || root.querySelector('dialog[open]')) return;
    if ((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k') {
      e.preventDefault();$('find').focus();$('find').select();return;
    }
    const results=[...root.querySelectorAll('tbody button')];
    const idx=results.indexOf(root.activeElement);
    if (root.activeElement!==$('find') && idx===-1) return;
    if (e.key==='Escape') { change({query:''});$('find').focus(); }
    if (idx<0 && e.key==='Enter' && results.length) results[0].click();
    if (['ArrowUp','ArrowDown'].includes(e.key)) {
      e.preventDefault();const n=e.key==='ArrowDown'?Math.min(idx+1,results.length-1):idx-1;
      (results[n]||$('find')).focus();
    }
  });
  const pointers=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  let frame;
  $('metrics').onpointermove=e=>{
    const card=e.target.closest('button');
    if (!pointers.matches||!card) return;
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      const rect=card.getBoundingClientRect();
      card.style.setProperty('--x',e.clientX-rect.left+'px');
      card.style.setProperty('--y',e.clientY-rect.top+'px');
    });
  };
  const resume=()=>{if(!document.hidden && !host.hidden) render();};
  document.addEventListener('visibilitychange',resume);
  window.addEventListener('pageshow',resume);
  window.addEventListener('focus',resume);
  setInterval(resume,30000);
  reload(boards);
  return {show() {
    host.hidden=false;render();window.scrollTo(0,savedScroll);
    restoreFocus();
  }};
}
