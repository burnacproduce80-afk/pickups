function mountDashboard(host, config) {
  const {projects, demo, user, subscribe, events=[]} = config;
  const {isoDay, shift, select, levels} = WorkModel;
  const root = host.attachShadow({mode:'open'});
  const $ = id=>root.getElementById(id);
  const esc = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths = {
    moon:'M21 13a9 9 0 1 1-10-10 7 7 0 0 0 10 10Z',
    ring:'M10 3a9 9 0 1 0 11 11H10z M14 2v8h8a9 9 0 0 0-8-8Z',
    expand:'M3 9V4h5m8 0h5v5m0 6v5h-5M8 20H3v-5',
    shrink:'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6',
    pin:'m14 3 7 7-4 1-4 5-1 4-8-8 4-1 5-4zM8 16l-5 5',
    bell:'M5 16h14l-1.5-3V9a5.5 5.5 0 0 0-11 0v4zM10 20q2 2 4 0M12 2v1',
    sliders:'M4 7h5m4 0h7M4 17h9m4 0h3M9 4v6h4V4zM13 14v6h4v-6z',
    drag:'M9 5h.4m5.6 0h.4M9 12h.4m5.6 0h.4M9 19h.4m5.6 0h.4',
    minus:'M5 12h14',plus:'M5 12h14M12 5v14',
    up:'m6 15 6-6 6 6',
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
  const freight=boards.includes('air');
  const metrics={overdue:'Overdue',dueToday:'Due today',blocked:'On hold',open:'Open work'};
  const names={overview:'Overview',mine:'My work',health:'Workload',agenda:'Coming up',action:'Needs action',closed:'Closed',...projects,...(freight?{air:'Airport'}:{})};
  let picking=0, redraw; // a status menu in use
  const prefKey='nrv.dashboard.v1.'+(demo?freight?'dispatch-demo':'sample':config.role);
  let prefs={};
  try { prefs=JSON.parse(localStorage.getItem(prefKey))||{}; } catch {}
  function persist() {
    try { localStorage.setItem(prefKey,JSON.stringify(prefs)); }
    catch { $('announce').textContent='Preferences available for this session only.'; }
  }
  if (config.dark!=null) prefs.dark=config.dark;
  // Dispatch opens on what needs doing.
  const state={board:'',owner:'',query:'',metric:freight?'action':'',sort:'',reverse:false,range:7,page:0};
  const sources=Object.fromEntries(boards.map(b=>[b,{loading:true}]));
  let data, now, current, activeKey, navTarget='', savedScroll=0, trigger;
  let universe=[], expanded='', focused='', returnY=0, monitorKeys=[], editLayout=false;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const byKey=(container,key)=>[...container.querySelectorAll('button[data-key]')].find(b=>b.dataset.key===key);
  function restoreFocus() {
    const button=trigger?.isConnected?trigger:byKey($('queue'),activeKey);
    (button||$('find')).focus({preventScroll:true});
  }
  const label = (name,i)=>`<button data-nav="${name}" aria-label="${names[name]}" data-peek-board="${boards.includes(name)?name:''}">
    ${icon(i)}<span>${names[name]}</span>
    ${boards.includes(name)||name==='action'?`<small id="count-${name}"></small>`:''}</button>`;
  const toggle=(id,name,i)=>`<button id="${id}" title="${name}" aria-label="${name}">${icon(i)}<span>${name}</span></button>`;
  const only=(id,name,i)=>`<button id="${id}" aria-label="${name}" title="${name}">${icon(i)}</button>`;
  // Three translucent faces per icon. Only the decorative artwork tilts.
  function crystal(k,index) {
    const [base,light,shade]=[
      ['#ff5849','#ffddd1','#b6133a'], ['#ff8128','#fff6c6','#c63b05'],
      ['#ffc032','#fff9d9','#cc5701'], ['#9470fb','#fbeaff','#59349d']
    ][index];
    const paint=name=>`url(#${k}-${name})`;
    const body=[
      '<circle cx="65" cy="55" r="37"/>',
      '<rect x="27" y="24" width="76" height="66" rx="14"/>',
      '<path d="M51 17 Q47 17 44 20L30 34Q27 37 27 41V69Q27 73 30 76L44 90Q47 93 51 93H79Q83 93 86 90L100 76Q103 73 103 69V41Q103 37 100 34L86 20Q83 17 79 17Z"/>',
      '<path d="M18 55 Q13 52 18 49 L61 29 Q65 27 69 29 L112 48 Q118 51 112 54 L69 75 Q65 77 61 75Z"/>'
    ][index];
    const marks=[
      '<g stroke-width="2.3">'+Array.from({length:12},(_,i)=>`<path transform="rotate(${i*30} 65 55)" d="M65 26v${i%3?2:4}"/>`).join('')+
        '</g><path d="M65 36v19l14 9"/><circle cx="65" cy="55" r="2" fill="white"/>',
      '<path d="M29 43h72" stroke-width="2"/><path d="M46 16v15m38-15v15" stroke-width="6"/>'+
        [0,1,2,3,4,5].map(n=>`<rect x="${43+(n%3)*18}" y="${54+Math.floor(n/3)*15}" width="8" height="7" rx="2" stroke="none" fill="white" opacity="${n===3?.55:.92}"/>`).join(''),
      '<path d="M65 35v23m0 12v1" stroke-width="8"/>',''
    ][index];
    const layer=(y,opacity)=>`<g transform="translate(0 ${y})" opacity="${opacity}">
      <g transform="translate(4 6)" fill="${paint('side')}" stroke="${base}" stroke-width="1.6">${body}</g>
      <g stroke="${paint('edge')}" fill="${paint('face')}" stroke-width="2">${body}</g>
      <g transform="translate(4 3) scale(.94)" fill="none" stroke="white" stroke-opacity=".28" stroke-width="1">${body}</g>
      <g stroke="#fff" stroke-width="5" opacity=".92" fill="none">${marks}</g>
    </g>`;
    return `<svg class="crystal" viewBox="0 0 136 118" aria-hidden="true" stroke="none">
      <defs>
       <linearGradient id="${k}-face" x2=".75" y2="1"><stop stop-color="${light}"/><stop offset=".21" stop-color="${base}"/><stop offset=".56" stop-color="${shade}" stop-opacity=".7"/><stop offset=".91" stop-color="${base}" stop-opacity=".92"/><stop offset="1" stop-color="${light}"/></linearGradient>
       <linearGradient id="${k}-edge" x2=".7" y2=".9"><stop stop-color="#fff"/><stop offset=".38" stop-color="${light}"/><stop offset=".72" stop-color="${base}"/><stop offset="1" stop-color="#fff"/></linearGradient>
       <linearGradient id="${k}-side" x2=".9" y2=".45"><stop stop-color="${base}"/><stop offset=".6" stop-color="${shade}"/><stop offset=".95" stop-color="${base}"/><stop offset="1" stop-color="${light}"/></linearGradient>
      </defs>
      <g transform="${index===3?'rotate(-5 65 55)':'rotate(-12 65 55) translate(6 0) skewX(-6)'}">
       ${index===3?layer(25,.48)+layer(7,.76)+layer(-11,.94):layer(0,1)}
      </g>
    </svg>`;
  }
  root.innerHTML=`<link rel="stylesheet" href="dashboard.css">
    <div id="app">
      <aside id="sidebar">
        <div class="brand"><svg viewBox="0 0 36 36" aria-hidden="true"><path fill="#ff9d4f" d="M2 30 9 6h7L9 30z"/><path fill="#ff5d4c" d="M9 6h8l10 24h-8z"/><path fill="#ffe38d" d="M20 30 27 6h7l-7 24z"/></svg><strong>NRV Dash</strong>${only('collapse','Collapse navigation','panel')}</div>
        <nav aria-label="Workspace">
          ${label('overview','overview')}
          <h3>${freight?'Dispatch':'Projects'}</h3>
          ${freight?label('action','action'):''}${boards.map(b=>label(b,b)).join('')}
          <h3>Views</h3>
          ${demo?label('mine','user'):''}${label('closed','check')}
          ${toggle('save','Save filters','save')}${toggle('restore','Saved view','overview')}
        </nav>
        <div class="bottom">
          <small id="mobile-sync"></small>
          ${toggle('theme','Dark mode','moon')}
          ${toggle('arrange','Edit layout','sliders')}
          ${toggle('density','Compact rows','density')}
          ${!demo?toggle('boards','Open dispatch','source'):''}
          <div class="profile"><b>${demo?'A':config.role==='admin'?'A':'T'}</b><span>${demo?'Ari':config.role==='admin'?'Admin':'Team'}<small>${demo?'Sample workspace':'NRV Dispatch'}</small></span>
          ${!demo?only('logout','Sign out','exit'):''}</div>
        </div>
      </aside>
      <dialog id="sheet" aria-label="Navigation"></dialog>
      <main>
        <header id="bar">
          ${only('menu','Open navigation','menu')}<div class="page-name"><h1 id="title">Overview</h1><small id="date-line"></small></div>
          ${demo?'<button class="sample" id="sample" title="Switch sample workspace">Sample data '+icon('down')+'</button>':''}
          <div class="search" id="search-box"><label for="find" aria-label="Search work">${icon('search')}</label><input type="search" id="find" aria-label="Search work" autocomplete="off" placeholder="${freight?'Search PO, driver, location…':'Search work…'}">
            <span id="matches" role="status" aria-live="polite" aria-atomic="true"></span>
            <button id="clear-search" aria-label="Clear search" title="Clear search" hidden>${icon('close')}</button>
            <button id="quick" title="Command palette (Ctrl K)" aria-label="Open command palette"><kbd>Ctrl K</kbd></button></div>
          <label class="scope">${icon('user')}<select id="scope" aria-label="Filter by ${freight?'driver':'owner'}"></select>${icon('down')}</label>
          <span id="sync"></span><button id="alerts" aria-label="View alerts" title="View alerts">${icon('bell')}<i></i></button>
          ${only('refresh','Reload the board. This does not check for new emails.','refresh')}
        </header>
        <div class="content">
          <div id="errors"></div><div role="status" class="sr" id="announce"></div>
          <div id="metrics">${Object.entries(metrics).map(([k,name],i)=>`<button class="metric ${k}" data-metric="${k}" aria-pressed="false">
            <svg class="ribbons" aria-hidden="true" viewBox="0 0 300 150" preserveAspectRatio="none">
              <path d="M-10 148 Q68 116 135 128 T310 46 V160H-10Z" fill="#fff" fill-opacity=".28"/>
              <path d="M-10 166 C95 110 201 170 310 79 V165H-10Z" fill="#fff" fill-opacity=".28"/>
              ${Array.from({length:9},(_,j)=>`<path d="M80 ${149+j*3} C170 ${106+j*3} 205 ${140+j*3} 311 ${8+j*6}" fill="none" stroke="#fff" stroke-width=".85" opacity=".43"/>`).join('')}
            </svg>${crystal(k,i)}<span>${name}</span><strong id="n-${k}"></strong><small aria-hidden="true" id="sub-${k}"></small><i>${icon('check')}</i>
          </button>`).join('')}</div>
          <div id="layout-tools" hidden>
            <b>Panel layout</b>
            <label>Main column <input type="range" id="split" min="55" max="72" value="66"></label>
            <button id="default-layout">Reset</button><button id="done-layout">Done</button>
          </div>
          <div class="grid" id="panels">
            <div class="lane" id="primary"><section id="queue" aria-label="Priority queue"></section>
              <section id="health" tabindex="-1"></section><section id="chart"></section></div>
            <div class="lane" id="secondary"><section id="agenda" tabindex="-1"></section>
              <section id="blocks"></section><section id="activity"></section></div>
          </div>
        </div>
      </main>
      <div id="peek" role="tooltip" hidden></div>
      <div id="monitor" role="region" aria-label="Pinned records" hidden>
        <div id="handle">${icon('drag')}<b>Pinned</b>
          ${only('dock','Reset position','panel')}${only('minimize','Minimize panel','minus')}${only('unpin','Clear pins','close')}</div>
        <div id="compare"></div>
      </div>
      <dialog id="palette" aria-labelledby="palette-title">
        <div class="dh"><h2 id="palette-title"></h2>${only('cancel','Close','close')}</div>
        <input type="search" id="lookup" placeholder="Search records or jump to a view…" aria-label="Search records and views" autocomplete="off">
        <div id="choices"></div>
      </dialog>
      <dialog id="detail" aria-labelledby="item-title">
        <div class="dh"><span>${freight?'Dispatch':'Work'} details</span><button id="pin-current">${icon('pin')}Pin</button>${only('dismiss','Close details','close')}</div><div id="record"></div>
      </dialog>
    </div>`;
  $('refresh').setAttribute('aria-describedby','sync');
  const rail=matchMedia('(min-width:720px) and (max-width:1199px)');
  const phone=matchMedia('(max-width:719px)');
  function layout() {
    $('app').classList.toggle('day',!prefs.dark);
    $('theme').setAttribute('aria-pressed',!!prefs.dark);
    $('find').placeholder=phone.matches?'Search…':freight?'Search dispatch…':'Search work…';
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
    if (i.sitting) return i.sitting.text?(i.closed?'Sat ':'Sitting ')+i.sitting.text:'Days not known';
    if (!i.day) return 'No date';
    const day=i.day===isoDay(now)?'Today':i.day===isoDay(shift(now,-1))?'Yesterday':i.day===isoDay(shift(now,1))?'Tomorrow':shortDay(new Date(i.end));
    return day+(i.due instanceof Date?' · '+localTime(i.due):'');
  }
  const avatar=name=>`<span aria-hidden="true" class="avatar a${name?name.charCodeAt(0)%3:3}">${esc(name?name.split(/\s+/).slice(0,2).map(s=>s[0]).join(''):'–')}</span>`;
  const badge=i=>`<span class="badge ${i.blocked?'warning':i.status==='Ready - not picked up'?'hot':i.status==='Cancelled' || i.status==='Past - no update'?'':i.closed?'good':['In progress','Driver assigned','Driver dispatched','Out for delivery','Released'].includes(i.status)?'dispatched':''}">${esc(i.status)}</span>`;
  // The status itself is a menu: every status of that board, with the ones that finish a load grouped.
  const statusPick=i=>{
    if (!i.statuses || !config.setStatus) return badge(i);
    const group=(done,name)=>`<optgroup label="${name}">${i.statuses.filter(s=>!!s[2]===done).map(([value,text])=>
      `<option value="${esc(value)}" ${value===i.status?'selected':''}>${esc(text)}</option>`).join('')}</optgroup>`;
    return `<span class="status-pick" title="Change status">${badge(i)}${icon('down')}<select data-set="${esc(i.key)}" aria-label="Status of ${esc(i.title)}">${group(false,'Open')}${group(true,'Finished')}</select></span>`;
  };
  const priority=i=>`<span class="priority p${levels.indexOf(i.priority)}"><i></i>${i.priority}</span>`;
  const steps=i=>(i.steps||[]).map(([q,name,main])=>`<button class="step${main?' main':''}" data-act="${q}" data-for="${esc(i.key)}" aria-label="${esc(name+', '+i.title)}">${esc(name)}</button>`).join('');
  const openBtn=(i,html)=>`<button data-key="${esc(i.key)}">${html}</button>`;
  const noData=text=>`<p class="empty">${text}</p>`;
  const note=i=>i.blocker||i.reason||i.notes||'No notes yet';
  function history(i) {
    const timeline=i.history?.length?i.history:i.updated?[[i.status,i.updated]]:[];
    return `${timeline.length?`<h3>Activity</h3><ol class="trail">${timeline.map(([event,time])=>
      `<li><b>${esc(event)}</b><time>${esc(shortDay(time))} · ${esc(localTime(time))}</time></li>`).join('')}</ol>`:''}
      ${i.details?.length?`<details id="extra"><summary>Record details (${i.details.length})</summary>
        <dl>${i.details.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></details>`:''}`;
  }
  function row(i,n) {
    const key=esc(i.key), shown=expanded===i.key, pinned=monitorKeys.includes(i.key);
    const owner=esc(i.owner||'Unassigned');
    const po=freight && i.title.match(/^(PO .+?) · (.+)$/);
    const name=po?po[2]:i.title;
    const caption=(po?po[1]+' · ':'')+(freight?names[i.board]:i.project)+(i.sitting?.place?' · '+i.sitting.place:'');
    const pinLabel=(pinned?'Unpin ':'Pin ')+esc(i.title);
    return `<tr data-row="${key}">
      <td><div class="item-line">
        <button data-more="${key}" aria-expanded="${shown}" aria-controls="inline-${n}" aria-label="Quick details for ${esc(i.title)}">${icon('right')}</button>
        <button class="pin-shortcut" data-pin="${key}" aria-pressed="${pinned}" aria-label="${pinLabel}" title="${pinLabel}">${tag(i.board)}${icon('pin')}</button>
        <button data-key="${key}" aria-label="${esc(i.title+' '+i.project)}" ${state.metric==='action'&&i.reason?`aria-describedby="reason-${n}"`:''}><span class="item"><b>${esc(name)}</b><small>${esc(caption)}</small>${i.came?`<small class="came">Came in ${esc(shortDay(i.came))}, ${esc(localTime(i.came))}</small>`:''}
          ${state.metric==='action'&&i.reason?`<small class="reason" id="reason-${n}">${esc(i.reason)}</small>`:''}</span></button>
      </div></td>
      <td><button class="owner" data-owner="${owner}" aria-label="Filter by ${owner}">${avatar(i.owner)}${owner}</button></td>
      <td>${statusPick(i)}</td><td class="${i.overdue?'late':''}">${i.overdue?'<span class="sr">Overdue </span>':''}${dueText(i)}${i.sitting?.since?`<small class="since">since ${esc(i.sitting.since)}${i.sitting.seen&&!i.closed?`<br>last seen ${esc(i.sitting.seen)}`:''}</small>`:''}</td>
      <td class="${state.metric==='action'?'steps':''}">${state.metric==='action'?steps(i):priority(i)}</td>
    </tr>
    <tr class="inline" id="inline-${n}" ${shown?'':'hidden'}><td colspan="5">
      <div class="quick-info"><b>${esc(i.title)}</b><p>${esc(note(i))}</p>
        <div>${priority(i)}<small>${i.updated?'Updated '+shortDay(i.updated)+' · '+localTime(i.updated):'Update unavailable'}</small></div>
        ${state.metric!=='action'&&i.steps?.length?`<div class="steps">${steps(i)}</div>`:''}
        <div><button data-pin="${key}" aria-pressed="${pinned}">${icon('pin')}${pinned?'Unpin':'Pin to compare'}</button>
        ${openBtn(i,'Full details '+icon('right'))}</div></div></td></tr>`;
  }

  const cols={title:freight?'Dispatch item':'Work item',owner:freight?'Driver':'Owner',status:'Status',due:'Due',priority:'Priority'};
  function renderQueue(pending,missing) {
    const n=data.queue.length, pageSize=prefs.dense?10:7;
    state.page=Math.min(state.page,Math.max(0,Math.ceil(n/pageSize)-1));
    const start=state.page*pageSize;
    const chips={board:projects[state.board],owner:state.owner,metric:metrics[state.metric]||names[state.metric],query:state.query,sort:cols[state.sort]};
    const filters=Object.entries(chips).filter(([k,v])=>v && !(k==='metric' && ['action','closed'].includes(state.metric)));
    const headings=Object.entries(cols).map(([k,title])=>{
      if (k==='due' && state.board==='trl') title='Sitting for';
      if (k==='priority' && state.metric==='action') return '<th scope="col">Next step</th>';
      const selected=k===state.sort;
      return `<th scope="col" aria-sort="${selected?state.reverse?'descending':'ascending':'none'}"><button data-sort="${k}">${title}${selected?(state.reverse?' ↓':' ↑'):k==='title'?icon('sort'):''}</button></th>`;
    }).join('');
    const queueTitle=state.metric==='closed'?'Closed work':state.metric==='action'?'Needs action':'Priority queue';
    $('queue').setAttribute('aria-label',queueTitle);
    $('queue').innerHTML=`<div class="heading"><h2>${icon('queue')}${queueTitle} <em>${pending?'…':missing?'—':n}</em></h2>
      <div class="segment" role="group" aria-label="Work status"><i class="lens"></i>
        <button data-status="open" aria-pressed="${!state.metric||state.metric==='open'}">Open</button>
        <button data-status="closed" aria-pressed="${state.metric==='closed'}">Closed</button>
      </div></div>
      ${filters.length?`<div class="chips">${filters.map(([k,v])=>`<button data-remove="${k}" aria-label="Remove ${esc(v)}"><span>${esc(v)}</span>${icon('close')}</button>`).join('')}<button data-clear>Clear all</button></div>`:''}
      ${pending?'<div class="skeleton"></div>':n?`<table aria-label="Work queue" class="${state.metric==='action'?'act':''}"><thead><tr>${headings}</tr></thead><tbody>${data.queue.slice(start,start+pageSize).map(row).join('')}</tbody></table>
        <footer><small>Showing ${start+1}–${Math.min(n,start+pageSize)} of ${n}</small>
        ${n>pageSize?`<button id="prev" aria-label="Previous page" ${!start?'disabled':''}>←</button><button id="next" aria-label="Next page" ${start+pageSize>=n?'disabled':''}>→</button>`:''}
        <button id="closed">${state.metric==='closed'?'View open work':'View closed'}${icon('right')}</button></footer>`:
      noData(missing?'Records unavailable':filters.length?'No matching work<br><button data-clear>Reset filters</button>':'No open work')}`;
  }
  let agendaOpen=false;
  function renderSide(fallback) {
    const {base}=data;
    const upcoming=base.filter(i=>i.open && i.day && !i.overdue).map(i=>({...i,at:new Date(i.end)}));
    const schedule=events.filter(e=>+e.at>=+now && base.some(i=>i.key===e.key));
    const agenda=[...schedule,...upcoming].sort((a,b)=>a.at-b.at);
    const blocked=base.filter(i=>i.blocked);
    const more=agendaOpen||navTarget==='agenda'||focused==='agenda';
    $('agenda').innerHTML=`<div class="heading"><h2>${icon('calendar')}${demo?'Coming up':'Deadlines'}</h2><small>${shortDay(now)}</small></div>
      ${fallback || (agenda.length?`<div class="timeline">${agenda.slice(0,more?agenda.length:3).map((i,j)=>{
        const today=isoDay(i.at)===isoDay(now);
        const time=i.day && typeof i.due==='string' ? (today?'Today':shortDay(i.at)) : (today?'':shortDay(i.at)+' ')+localTime(i.at);
        return openBtn(i,`<time>${esc(time)}</time><i></i><span><b>${esc(i.title)}</b><small>${esc(i.project)}${i.day?' · Deadline':''}</small></span>${j===0?'<em>Next</em>':''}`);
      }).join('')}</div>${agenda.length>3 && focused!=='agenda'?`<button id="all-agenda">${more?'Show less':'Show all'}${icon('right')}</button>`:''}`:noData('No upcoming deadlines'))}`;
    $('blocks').innerHTML=`<div class="heading"><h2>${icon('blocked')}On hold <em>${fallback?'—':blocked.length}</em></h2>
      ${blocked.length?'<button data-filter="blocked">View all '+icon('right')+'</button>':''}</div>
      ${fallback || blocked.slice(0,focused==='blocks'?blocked.length:3).map(i=>openBtn(i,`<span class="item"><b>${esc(i.title)}</b><small>${esc(i.blocker)} · ${esc(i.owner||'Unassigned')}</small></span>${icon('right')}`)).join('') || noData('Nothing on hold')}`;
    const recent=base.filter(i=>i.updated).sort((a,b)=>b.updated-a.updated).slice(0,focused==='activity'?undefined:5);
    $('activity').hidden=!recent.length;
    $('activity').innerHTML=`<div class="heading"><h2>${icon('activity')}Recent activity</h2></div>`+
      recent.map(i=>openBtn(i,`${tag(i.board)}<span class="item"><b>${esc(i.title)}</b><small>${esc(i.status)} · ${shortDay(i.updated)} · ${localTime(i.updated)}</small></span>`)).join('');
    renderWorkload(fallback);
    renderChart();
  }

  // The ring and legend use the same filtered, open records as the KPI.
  function renderWorkload(fallback) {
    const panel=$('health');
    const title=`<div class="heading"><h2>${icon('ring')}Open by ${freight?'type':'project'}</h2></div>`;
    const missing=boards.some(b=>(!state.board||state.board===b)&&!sources[b].items);
    if (missing) {
      panel.onpointerover=panel.onpointerleave=panel.onfocusin=panel.onfocusout=panel.onclick=null;
      panel.innerHTML=title+(fallback||noData('Totals unavailable'));
      return;
    }
    const groups=boards.filter(b=>!state.board||state.board===b).map(b=>{
      const list=data.base.filter(i=>i.board===b && i.open);
      return {b,count:list.length,blocked:list.filter(i=>i.blocked).length};
    });
    const total=data.counts.open;
    let used=0;
    const sectors=groups.map(({b,count})=>{
      if (!count) return '';
      const length=count/total*100, gap=length===100?0:Math.min(1.1,length*.14);
      const start=used;
      used+=length;
      return `<circle class="part b${boards.indexOf(b)}" data-sector="${b}" pathLength="100" cx="60" cy="60" r="49" stroke-dasharray="${length-gap} ${100-length+gap}" stroke-dashoffset="${-start-gap/2}"/>`;
    }).join('');
    const legend=groups.map(({b,count,blocked})=>`<button data-board="${b}" class="series b${boards.indexOf(b)}" aria-label="${esc(projects[b])}, ${count} open, ${blocked} on hold">
      <i></i><span>${esc(names[b])}</span>${focused==='health'?`<small>${blocked} on hold</small>`:''}<b>${count}</b></button>`).join('');
    const signature=JSON.stringify([groups,focused==='health',freight]);
    if(panel.dataset.signature===signature && panel.querySelector('.mix')) return;
    panel.dataset.signature=signature;
    panel.innerHTML=title+`<div class="mix">
      <div class="wheel" aria-hidden="true"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="49"/>${sectors}</svg>
        <div><b class="${total>999?'long-total':''}">${total}</b><small>Open</small></div></div><div class="legend">${legend}</div></div>`;
    if (!reduced.matches && !state.query) {
      for (const part of panel.querySelectorAll('.part')) {
        part.animate?.([{strokeDasharray:'0 100'},{strokeDasharray:part.getAttribute('stroke-dasharray')}],
          {duration:560,easing:'cubic-bezier(.22,.8,.25,1)'});
      }
    }
    const pick=b=>{
      const active=groups.find(g=>g.b===b);
      for(const node of panel.querySelectorAll('[data-sector],.series')){
        const match=(node.dataset.sector||node.dataset.board)===b;
        node.classList.toggle('highlight',match);
        node.classList.toggle('dim',!!active&&!match&&node.matches('.part'));
      }
      panel.querySelector('.wheel b').textContent=active?active.count:total;
      panel.querySelector('.wheel small').textContent=active && total?Math.round(100*active.count/total)+'%':'Open';
    };
    const groupOf=target=>target?.closest?.('[data-sector],[data-board]')?.dataset;
    const over=e=>{const g=groupOf(e.target);pick(g?.sector||g?.board);};
    panel.onpointerover=panel.onfocusin=over;
    panel.onpointerleave=panel.onfocusout=()=>pick();
    panel.onclick=e=>{
      const b=e.target.dataset.sector;
      if(b)panel.querySelector('[data-board="'+b+'"]').click();
    };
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
    const bars=$('bars');
    const signature=isoDay(now)+':'+counts.join(',');
    if (bars.dataset.signature===signature) return;
    bars.dataset.signature=signature;
    bars.innerHTML=days.map((day,n)=>`<span class="bar"><i style="height:${counts[n]*100/max}%"></i><span class="sr">${shortDay(day)} · ${counts[n]} completed</span></span>`).join('');
    if (!reduced.matches && !state.query) {
      bars.querySelectorAll('i').forEach((bar,i)=>bar.animate?.(
        [{transform:'scaleY(0)'},{transform:'scaleY(1)'}],
        {duration:430,delay:200*i/range,easing:'cubic-bezier(.2,.8,.25,1)',fill:'backwards'}));
    }
    const axis=$('axis'), total=counts.reduce((a,b)=>a+b,0);
    const display=n=>{
      const i=Math.min(range-1,Math.max(0,n)), diff=i?counts[i]-counts[i-1]:0;
      bars.setAttribute('aria-valuenow',i+1);
      bars.setAttribute('aria-valuetext',shortDay(days[i])+' · '+counts[i]+' completed');
      for(const bar of bars.children) bar.classList.toggle('reading',bar===bars.children[n]);
      axis.innerHTML=`<small>${shortDay(days[0])}</small><small>${n<0?total+' recorded in '+range+' days':shortDay(days[i])+' · '+counts[i]+' completed'+(i?' ('+(diff>0?'+':'')+diff+' vs previous day)':'')}</small><small>Today</small>`;
    };
    bars.tabIndex=0;
    bars.setAttribute('role','slider');bars.setAttribute('aria-label','Inspect daily completions');
    bars.setAttribute('aria-valuemin',1);bars.setAttribute('aria-valuemax',range);
    bars.onpointermove=bars.onpointerdown=e=>{
      const r=bars.getBoundingClientRect();
      display(Math.min(range-1,Math.max(0,Math.floor((e.clientX-r.left)*range/r.width))));
    };
    bars.onpointerleave=e=>{if(e.pointerType!=='touch') display(-1);};
    bars.onblur=()=>display(-1);
    bars.onfocus=()=>display(+bars.getAttribute('aria-valuenow')-1);
    bars.onkeydown=e=>{
      const i=+bars.getAttribute('aria-valuenow')-1;
      const n={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:range-1}[e.key];
      if(n!=null){ e.preventDefault();display(Math.max(0,Math.min(range-1,n))); }
    };
    display(root.activeElement===bars?+bars.getAttribute('aria-valuenow')-1:-1);
  }

  function details(i) {
    const expandedDetails=current?.key===i?.key && $('extra')?.open;
    current=i;
    $('pin-current').hidden=!i;
    $('pin-current').innerHTML=icon('pin')+(monitorKeys.includes(i?.key)?'Unpin':'Pin');
    if (!i) { $('record').innerHTML='<h2 id="item-title">Record no longer available</h2>';return; }
    const fields=[[freight?'Type':'Project',esc(i.project)],['Status',statusPick(i)],[freight?'Driver':'Owner',esc(i.owner||'Unassigned')],
      ['Priority',priority(i)],i.sitting?['Sitting for',esc([i.sitting.text||'Days not known',i.sitting.place&&'at '+i.sitting.place,i.sitting.since&&'since '+i.sitting.since,i.sitting.seen&&'last seen '+i.sitting.seen].filter(Boolean).join(', '))]:
      ['Due',i.due instanceof Date?i.due.toLocaleString():i.due||'No date'],
      ...(i.came?[['Came in',esc(shortDay(i.came)+', '+localTime(i.came))]]:[]),['Hold reason',esc(i.blocker||'None')],['Notes',esc(i.notes||'—')],['Last update',i.updated?.toLocaleString()||'Unavailable']];
    if (i.reason && i.reason!==i.blocker) {
      if (i.reason===i.notes) fields.find(([name])=>name==='Notes')[0]='Needs action';
      else fields.push(['Needs action',esc(i.reason)]);
    }

    $('record').innerHTML=`<small>${esc(i.id)}</small><h2 id="item-title">${esc(i.title)}</h2>
      <dl>${fields.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
      ${i.steps?.length?`<div class="steps">${steps(i)}</div>`:''}
      ${history(i)}
      ${!demo?'<button id="source">Open in source '+icon('source')+'</button>':''}`;
    if (expandedDetails && $('extra')) $('extra').open=true;
  }
  // Keep the true value available throughout the short visual transition.
  const rolls=new WeakMap();
  function showCount(node,label,value) {
    const old=node.textContent;
    if(old===value) return;
    cancelAnimationFrame(rolls.get(node));
    delete node.dataset.roll;
    node.textContent=value;
    node.parentNode.setAttribute('aria-label',label+' '+value);
    const start=Number(old)||0, end=Number(value);
    if (!value || !Number.isFinite(end) || reduced.matches || state.query || document.hidden) return;
    const time=performance.now();
    function step(now) {
      const t=Math.min(1,Math.max(0,(now-time)/420));
      if(t===1 || reduced.matches) {delete node.dataset.roll;return;}
      node.dataset.roll=Math.round(end+(start-end)*(1-t)**3);
      rolls.set(node,requestAnimationFrame(step));
    }
    step(time);
  }

  // Redrawing would close a status menu someone is choosing from, so wait for it.
  function render() {
    clearTimeout(redraw);
    if (root.activeElement?.dataset.set && Date.now()-picking<15000) {redraw=setTimeout(render,1000);return;}
    now=new Date();
    const focus=root.activeElement;
    const scope=focus?.closest('section,dialog,#monitor')||root;
    const anchor=focus?.closest('[data-row],tr.inline');
    const identity=focus?.outerHTML;
    const all=boards.flatMap(b=>sources[b].items?.()||[]);
    universe=select(all,{},now).base;
    const selected=state.board?[state.board]:boards;
    const included=selected.map(b=>sources[b]);
    const available=included.some(s=>s.items);
    const loading=boards.some(b=>sources[b].loading);
    const pending=included.some(s=>s.loading&&!s.items) && !available;
    const incomplete=included.some(s=>!s.items);
    const failed=boards.filter(b=>sources[b].error);
    if (!demo && state.owner && failed.some(b=>!sources[b].items) && !all.some(i=>(i.owner||'Unassigned')===state.owner)) state.owner='';
    const owners=[...new Set([...all.map(i=>i.owner||'Unassigned'),state.owner].filter(Boolean))].sort();
    const options='<option value="">All '+(freight?'drivers':'owners')+'</option>'+owners.map(o=>`<option>${esc(o)}</option>`).join('');
    if ($('scope').innerHTML!==options) $('scope').innerHTML=options;
    $('scope').value=state.owner;
    data=select(all,state,now);
    $('refresh').disabled=loading;
    $('refresh').classList.toggle('busy',loading);
    const last=boards.map(b=>sources[b].success).filter(Boolean).sort((a,b)=>a-b)[0];
    const mail=config.emailCheck?.(), mailOld=mail && now-mail>90*60000;
    $('sync').textContent=loading?'Reloading…':failed.length?last?'Stale data':'Unavailable':mail?'Emails checked '+(isoDay(mail)===isoDay(now)?'':shortDay(mail)+' ')+localTime(mail):last?'Loaded '+localTime(last):'Connecting…';
    $('sync').title=(mailOld?'The office PC has not checked emails for over 90 minutes.\n':'')+'Board loaded:\n'+boards.map(b=>projects[b]+' · '+(sources[b].success?.toLocaleString()||'Unavailable')).join('\n');
    $('sync').className=failed.length||mailOld?'warning':'';
    $('mobile-sync').textContent=$('sync').textContent;
    $('errors').innerHTML=failed.map(b=>`<div>${projects[b]} · ${sources[b].error}${sources[b].items?' · Showing last result':''}<button data-retry="${b}" ${loading?'disabled':''}>Retry</button></div>`).join('')+
      (incomplete && available?'<div>Partial results · Totals unavailable until all selected sources load.</div>':'');
    const nav=navTarget || state.board || (['closed','action'].includes(state.metric)?state.metric:demo && state.owner===user?'mine':'overview');
    $('title').textContent=names[nav];$('title').title=names[nav];
    for (const b of root.querySelectorAll('[data-nav]')) b.setAttribute('aria-current',b.dataset.nav===nav?'page':'false');
    for (const b of boards) $('count-'+b).textContent=sources[b].items?all.filter(i=>i.board===b&&!i.closed).length:'–';
    if ($('count-action')) $('count-action').textContent=boards.every(b=>sources[b].items)?universe.filter(i=>i.alert).length:'–';
    $('date-line').textContent=now.toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'});
    const open=data.base.filter(i=>i.open);
    const unassigned=open.filter(i=>!i.owner).length;
    const waiting=open.filter(i=>i.blocked && i.overdue).length;
    const assigned=open.filter(i=>i.dueToday&&i.owner).length;
    const summaries={
      overdue:data.counts.overdue?(waiting?waiting+' on hold':'Past deadline'):'All caught up',
      dueToday:data.counts.dueToday?assigned+' assigned':'None due today',
      blocked:data.counts.blocked?(waiting?waiting+' overdue':'Needs review'):'Nothing on hold',
      open:open.length?(unassigned?unassigned+' unassigned':'All assigned'):'Queue clear'
    };
    for (const k in metrics) {
      $('sub-'+k).textContent=incomplete?'':summaries[k];
      const num=$('n-'+k);
      showCount(num,metrics[k],incomplete?pending?'':'Unavailable':String(data.counts[k]));
      num.className=incomplete?pending?'loading':'unavailable':'';
      num.parentNode.setAttribute('aria-pressed',state.metric===k);
    }
    renderQueue(pending,!available);
    const typed=state.query.length>0;
    const count=state.query.trim() && !incomplete ? data.queue.length : null;
    const matchText=count===null?'':count+' '+(count===1?'match':'matches');
    const box=$('search-box');
    box.classList.toggle('filled',typed);
    box.classList.toggle('no-match',count===0);
    $('clear-search').hidden=!typed;
    if ($('matches').textContent!==matchText) $('matches').textContent=matchText;
    renderSide(pending?'<div class="skeleton short"></div>':!available?noData('Unavailable'):'');
    updatePanels();
    updateMonitor();
    if ($('detail').open) details(universe.find(i=>i.key===activeKey));
    if ($('palette').open) fillPalette();
    if (previewTarget && !previewTarget.isConnected) hidePreview();
    else if (previewTarget) showPreview(previewTarget);
    if (focus && !focus.isConnected) {
      const candidates=[...scope.querySelectorAll('button:not(:disabled),summary,[data-set]')];
      const same=candidates.find(b=>b.outerHTML===identity && b.closest('[data-row]')?.dataset.row===focus.closest('[data-row]')?.dataset.row) || candidates.find(b=>{
        if (focus.id) return b.id===focus.id;
        if (anchor && !b.closest(anchor.matches('tr.inline')?'tr.inline':'[data-row]')) return false;
        return ['set','act','key','pin','more','sort','status','enlarge'].some(k=>focus.dataset[k] && b.dataset[k]===focus.dataset[k]);
      });
      const fallback=$('detail').open?$('dismiss'):$('palette').open?$('cancel'):$('find');
      (same?.getClientRects().length?same:fallback).focus({preventScroll:true});
    }
  }
  const reload=WorkModel.connect(sources, subscribe, announce=>{
    render();
    if (announce && boards.every(k=>!sources[k].loading))
      $('announce').textContent=boards.some(k=>sources[k].error)?'Some sources failed. Retry available.':'Updated at '+localTime(new Date());
  });
  function change(patch,target='') {
    hidePreview();
    if (focused && focused!=='queue') focused='';
    navTarget=target;
    Object.assign(state,{page:0},patch);
    $('find').value=state.query;
    render();
    if (!('query' in patch && Object.keys(patch).length===1) && !reduced.matches) {
      const rows=$('queue').querySelectorAll('tr[data-row]');
      rows.forEach((row,n)=>row.animate?.([{opacity:.38,transform:'translateY(5px)'},{opacity:1,transform:'none'}],
        {delay:n*22,duration:200,fill:'backwards',easing:'ease-out'}));
    }
  }
  const reset={board:'',owner:'',query:'',metric:'',sort:'',reverse:false};
  function navigate(n) {
    focused='';agendaOpen=false;
    $('sheet').close();
    if (n==='agenda') {
      change({},n);
      $(n).focus({preventScroll:true});$(n).scrollIntoView({block:'start'});
    } else {
      change({...reset,board:boards.includes(n)?n:'',owner:n==='mine'?user:'',metric:['closed','action'].includes(n)?n:''});
      animate($('panels'),[{opacity:.35,transform:'translateY(10px)'},{opacity:1,transform:'none'}],300);
      window.scrollTo(0,0);
    }
  }
  function open(key) {
    hidePreview();
    const i=universe.find(r=>r.key===key);
    if (!i) return;
    trigger=root.activeElement?.dataset.key===key?root.activeElement:byKey($('queue'),key);
    activeKey=key;
    details(i);
    $('detail').showModal();$('detail').scrollTop=0;
  }
  $('detail').onclose=()=>{
    if ($('detail').open) return;
    $('record').replaceChildren();
    current=null;
    if (!host.hidden) restoreFocus();
  };
  $('palette').onclose=()=>{if (!$('palette').open) $('choices').replaceChildren();};
  function leave(item) {
    savedScroll=scrollY;
    $('detail').close();$('sheet').close();
    config.openSource(item);
  }
  root.addEventListener('click',e=>{
    if (e.target.closest('.status-pick')) {hidePreview();return;} // the status menu, not the row behind it
    const b=e.target.closest('button,[data-row]');
    if (b) hidePreview();
    if (b && handleControl(b)) return;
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
      if (filter || phone.matches && state.metric) $('queue').scrollIntoView({block:'start'});
      return;
    }
    if (b.hasAttribute('data-clear')) { change(reset);$('find').focus();return; }
    if (remove) { change({[remove]:''});return; }
    if (sort) {
      change({sort,reverse:state.sort===sort&&!state.reverse});
      root.querySelector('[data-sort="'+sort+'"]').focus({preventScroll:true});return;
    }
    if (board) {
      change({board:board===state.board?'':board,metric:''});
      $('queue').scrollIntoView({block:'start'});
      $('queue').querySelector('[data-status]')?.focus({preventScroll:true});
      return;
    }
    if (days) { state.range=+days;renderChart();return; }
    if (retry) return reload([retry]);
    switch(b.id) {
      case 'refresh': reload(boards);break;
      case 'dismiss': $('detail').close();break;
      case 'source': leave(current);break;
      case 'boards': leave();break;
      case 'logout': config.signOut();break;
      case 'closed': change({metric:state.metric==='closed'?'':'closed'});break;
      case 'all-agenda': agendaOpen=!(agendaOpen||navTarget==='agenda');navTarget='';render();$('agenda').focus({preventScroll:true});break;
      case 'prev':case 'next':
        state.page+=b.id==='next'?1:-1;render();
        root.querySelector('tbody tr[data-row] button[data-key]')?.focus({preventScroll:true});$('queue').scrollIntoView({block:'nearest'});break;
      case 'theme':
        prefs.dark=!prefs.dark;persist();layout();config.onTheme?.(prefs.dark);
        animate($('app'),[{opacity:.75},{opacity:1}],190);
        break;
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
  for (const type of ['pointerdown','keydown']) root.addEventListener(type,e=>{ if (e.target.dataset?.set) picking=Date.now(); });
  // An arrow key on a closed menu would save the next status at once. Open the menu instead.
  root.addEventListener('keydown',e=>{
    const s=e.target;
    if (!s.dataset?.set || !s.showPicker || !CSS.supports('selector(:open)') || s.matches(':open')) return;
    if (!/^(Arrow|Page|Home$|End$)/.test(e.key)) return;
    e.preventDefault();s.showPicker();
  });
  root.addEventListener('focusout',e=>{ if (e.target.dataset?.set) picking=0; });
  root.addEventListener('change',e=>{
    const key=e.target.dataset?.set;
    if (!key) return;
    picking=0;
    const item=universe.find(i=>i.key===key), value=e.target.value;
    if ($('detail').open) $('detail').close();
    if (item) config.setStatus(item,value);
    render();
  });
  $('find').oninput=e=>change({query:e.target.value});
  const isVisible=()=>!host.hidden && !document.querySelector('dialog[open]');
  document.addEventListener('keydown',e=>{
    if (!isVisible() || root.querySelector('dialog[open]')) return;
    if ((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k') {
      e.preventDefault();palette('command');return;
    }
    if (e.key==='Escape' && previewTarget) {hidePreview();return;}
    if (e.key==='Escape' && focused) {focusPanel(focused);return;}
    const results=[...root.querySelectorAll('tbody tr[data-row] button[data-key]')].filter(b=>b.getClientRects().length);
    const idx=results.indexOf(root.activeElement);
    if (root.activeElement!==$('find') && idx===-1) return;
    if (e.key==='Escape') { change({query:''});$('find').focus(); }
    if (idx<0 && e.key==='Enter' && results.length) results[0].click();
    if (['ArrowUp','ArrowDown'].includes(e.key)) {
      e.preventDefault();const n=e.key==='ArrowDown'?Math.min(idx+1,results.length-1):idx-1;
      (results[n]||$('find')).focus();
    }
  });
  const fine=matchMedia('(hover:hover) and (pointer:fine)');
  const animate=(el,frames,duration=280)=>{
    if (!reduced.matches) el?.animate?.(frames,{duration,easing:'cubic-bezier(.22,.8,.25,1)'});
  };

  // Keep the row still while inspecting it. Never make hover a required step.
  let previewTarget, previewTimer, hideTimer, frame;
  const peek=$('peek');
  const triggers='.metric,[data-peek-board]:not([data-peek-board=""]),[data-row] [data-key],[data-row] .owner,[data-row] .badge,[data-board]';
  function hidePreview() {
    clearTimeout(previewTimer); clearTimeout(hideTimer);
    if (previewTarget) {
      const reason=previewTarget.querySelector('.reason');
      if (reason) previewTarget.setAttribute('aria-describedby',reason.id);
      else previewTarget.removeAttribute('aria-describedby');
    }
    previewTarget=null;
    peek.hidden=true;peek.replaceChildren();
  }
  function showPreview(el) {
    if (!el.isConnected || root.querySelector('dialog[open]') || editLayout || host.hidden) return hidePreview();
    const key=el.closest('[data-row]')?.dataset.row;
    const item=universe.find(i=>i.key===key);
    const {metric,owner,peekBoard,board}=el.dataset, b=board||peekBoard;
    let list,heading;
    if (owner) {
      list=universe.filter(i=>i.open && (i.owner||'Unassigned')===owner);
      heading=owner+' · '+list.length+' open';
    } else if (metric) {
      list=data.base.filter(i=>i[metric]);
      heading=metrics[metric];
    } else if (b) {
      list=(board?data.base:universe).filter(i=>i.board===b && i.open);
      heading=projects[b];
    } else if (!item) return hidePreview();
    previewTarget=el;
    el.setAttribute('aria-describedby','peek');
    peek.innerHTML=list?`<b>${esc(heading)}</b>${list.slice(0,3).map(i=>`<div>${tag(i.board)}<span class="item"><b>${esc(i.title)}</b><small>${esc(i.status)} · ${dueText(i)}</small></span></div>`).join('')||'<p>No matching records</p>'}
      ${list.length>3?`<small>+${list.length-3} more</small>`:''}`:
      `<small>${esc(item.project)} · ${esc(item.id)}</small><strong>${esc(item.title)}</strong>
        <div>${badge(item)}${priority(item)}</div><p>${esc(note(item))}</p>
        <small>${esc(item.owner||'Unassigned')} · ${dueText(item)}</small>`;
    peek.hidden=false;
    const r=el.getBoundingClientRect(), w=peek.offsetWidth,h=peek.offsetHeight;
    let x=r.left+(r.width-w)/2, y=r.bottom+5;
    if (el.closest('#sidebar')) {x=r.right+5;y=r.top;}
    else if (y+h>innerHeight-8) y=r.top-h-5;
    peek.style.left=Math.max(8,Math.min(x,innerWidth-w-8))+'px';
    peek.style.top=Math.max(8,Math.min(y,innerHeight-h-8))+'px';
  }
  function preview(e) {
    if (phone.matches || e.target.closest('.legend') || !fine.matches || e.pointerType==='touch' || peek.contains(e.target)) return;
    const el=e.target.closest(triggers);
    if(el===previewTarget && el) {clearTimeout(hideTimer);return;}
    if(!el || (e.relatedTarget instanceof Node && el.contains(e.relatedTarget))) return;
    hidePreview();
    previewTimer=setTimeout(()=>showPreview(el),e.type==='focusin'?460:340);
  }
  for(const type of ['pointerover','focusin']) root.addEventListener(type,preview);
  for(const type of ['pointerout','focusout']) root.addEventListener(type,e=>{
    const el=e.target.closest(triggers);
    if(!el || (e.relatedTarget instanceof Node && el.contains(e.relatedTarget))) return;
    clearTimeout(previewTimer);
    if(el===previewTarget) hideTimer=setTimeout(hidePreview,170);
  });
  peek.onpointerenter=()=>clearTimeout(hideTimer);
  peek.onpointerleave=hidePreview;
  root.addEventListener('pointerdown',hidePreview);
  window.addEventListener('scroll',hidePreview,{passive:true});
  window.addEventListener('blur',hidePreview);
  const glowTargets='.metric,section,.search,#refresh,#sidebar nav button';
  root.addEventListener('pointermove',e=>{
    if(!fine.matches||reduced.matches||e.pointerType==='touch') return;
    const el=e.target.closest(glowTargets);
    if(!el) return;
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      const setLight=(node,rect,x,y)=>{
        node.style.setProperty('--x',x+'px');
        node.style.setProperty('--y',y+'px');
        node.style.setProperty('--rx',Math.max(-3,Math.min(3,3-6*y/rect.height))+'deg');
        node.style.setProperty('--ry',Math.max(-3,Math.min(3,6*x/rect.width-3))+'deg');
      };
      for(const node of el.matches('.metric')?$('metrics').children:[el]){
        const r=node.getBoundingClientRect();
        setLight(node,r,e.clientX-r.left,e.clientY-r.top);
      }
    });
  },{passive:true});

  // Two pinned records stay in memory and follow the authorized snapshots, even across filters.
  const monitor=$('monitor');
  function updateMonitor() {
    const list=monitorKeys.map(key=>universe.find(i=>i.key===key)).filter(Boolean);
    monitorKeys=list.map(i=>i.key);
    monitor.hidden=!list.length;
    if (monitor.hidden) { $('compare').replaceChildren();return; }
    monitor.classList.toggle('pair',list.length===2);
    $('handle').querySelector('b').textContent=list.length===2?'Compare records':'Pinned record';
    const html=list.map(i=>`<article>
      <div>${tag(i.board)}<small>${esc(i.id)}</small><button data-pin="${esc(i.key)}" aria-label="Unpin ${esc(i.title)}">${icon('pin')}</button></div>
      ${openBtn(i,esc(i.title))}<div>${badge(i)}${priority(i)}</div>
      <small>${esc(i.owner||'Unassigned')} · ${dueText(i)}</small>
      <p>${esc(note(i))}</p>
    </article>`).join('');
    if ($('compare').innerHTML!==html) $('compare').innerHTML=html;
    if (monitor.style.left) positionMonitor(monitor.offsetLeft,monitor.offsetTop);
  }
  function positionMonitor(x,y) {
    monitor.style.left=Math.max(0,Math.min(x,innerWidth-monitor.offsetWidth))+'px';
    monitor.style.top=Math.max(0,Math.min(y,innerHeight-monitor.offsetHeight))+'px';
    monitor.style.right=monitor.style.bottom='auto';
  }
  function minimize(mini) {
    monitor.classList.toggle('mini',mini);
    $('minimize').innerHTML=icon(mini?'plus':'minus');
    $('minimize').setAttribute('aria-label',$('minimize').title=mini?'Expand panel':'Minimize panel');
    updateMonitor();
  }
  function pin(key) {
    const removing=monitorKeys.includes(key);
    if(removing) monitorKeys=monitorKeys.filter(k=>k!==key);
    else monitorKeys=[...monitorKeys.slice(-1),key];
    monitor.removeAttribute('style');
    minimize(false);render();
    $('announce').textContent=removing?'Record unpinned':monitorKeys.length===2?'Comparing the last two pinned records':'Record pinned';
    if ($('detail').open) $('detail').close();
  }
  let drag;
  $('handle').onpointerdown=e=>{
    if(e.target.closest('button')||e.button!==0) return;
    drag={x:e.clientX-monitor.offsetLeft,y:e.clientY-monitor.offsetTop};
    $('handle').setPointerCapture(e.pointerId);
  };
  $('handle').onpointermove=e=>{if(drag) positionMonitor(e.clientX-drag.x,e.clientY-drag.y);};
  $('handle').onlostpointercapture=()=>drag=null;
  window.addEventListener('resize',()=>{hidePreview();monitor.removeAttribute('style');});

  // Commands and alert previews operate on authorized records only.
  let paletteMode;
  function palette(mode) {
    hidePreview();paletteMode=mode;
    $('palette-title').textContent={command:'Quick search',alerts:'Needs attention',sample:'Sample workspace'}[mode];
    $('lookup').hidden=mode!=='command';$('lookup').value='';
    fillPalette();$('palette').showModal();
    (mode==='command'?$('lookup'):$('cancel')).focus();
  }
  const alerts=()=>data.base.filter(i=>i.open&&(i.overdue||i.blocked||i.alert));
  function fillPalette() {
    const mode=paletteMode, query=$('lookup').value.toLowerCase().trim();
    if(mode==='sample') {
      $('choices').innerHTML=`<button data-example="dispatch">${icon('farm')}Dispatch ${freight?icon('check'):''}</button>
        <button data-example="tasks">${icon('queue')}Task examples ${!freight?icon('check'):''}</button>`;
      return;
    }
    const list=mode==='alerts'?alerts():universe.filter(i=>[i.title,i.id,i.owner,i.project,i.extra].join(' ').toLowerCase().includes(query));
    const nav=mode==='command'?['overview',...(freight?['action']:[]),...boards,'closed','agenda'].filter(n=>names[n].toLowerCase().includes(query))
      .map(n=>`<button data-go="${n}">${icon(n==='agenda'?'calendar':n==='closed'?'check':n)}${names[n]}</button>`).join(''):'';
    $('choices').innerHTML=(nav+list.slice(0,mode==='alerts'?list.length:20).map(i=>
      openBtn(i,`${tag(i.board)}<span class="item"><b>${esc(i.title)}</b><small>${esc(mode==='alerts'?i.reason||i.blocker||'Overdue':i.project)} · ${dueText(i)}</small></span>${badge(i)}`)).join(''))||
      noData(mode==='alerts'?'No alerts in this view':'No matching records or views');
  }
  $('lookup').oninput=fillPalette;
  $('palette').onkeydown=e=>{
    const choices=[$('lookup'),...$('choices').querySelectorAll('button')].filter(b=>!b.hidden);
    const pos=choices.indexOf(root.activeElement);
    if(e.key==='Enter' && root.activeElement===$('lookup')) {e.preventDefault();choices[1]?.click();}
    if (e.key==='ArrowDown'||e.key==='ArrowUp') {
      e.preventDefault();
      choices[Math.max(0,Math.min(choices.length-1,pos+(e.key==='ArrowDown'?1:-1)))]?.focus();
    }
  };

  // Layout preferences contain only known widget names and a column width.
  const initial=[['queue','chart'],['health','blocks','agenda','activity']];
  const containers=[$('primary'),$('secondary')];
  function setupLayout() {
    const order=prefs.order;
    const valid=Array.isArray(order) && order.length===2 && order.every(a=>Array.isArray(a)&&a.length)
      && order.flat().sort().join(',')===initial.flat().sort().join(',');
    (valid?order:initial).forEach((ids,n)=>ids.forEach(id=>containers[n].append($(id))));
    $('split').value=prefs.split||66;
    $('panels').style.setProperty('--ratio',$('split').value+'%');
  }
  function saveOrder() {
    prefs.order=containers.map(c=>[...c.children].map(s=>s.id));
    persist();
  }
  $('split').oninput=()=>{
    prefs.split=+$('split').value;
    $('panels').style.setProperty('--ratio',prefs.split+'%');persist();
  };
  function edit(on) {
    $('sheet').close();editLayout=on;focused='';
    $('layout-tools').hidden=!on;
    $('arrange').setAttribute('aria-pressed',on);
    $('app').classList.toggle('editing',on);
    render();
    if(on) {
      $('layout-tools').scrollIntoView({block:'start'});
      $('default-layout').focus({preventScroll:true});
    } else $('arrange').focus({preventScroll:true});
  }
  function movePanel(section,direction) {
    const lane=section.parentElement;
    if (direction==='across') {
      if(lane.children.length>1) containers.find(c=>c!==lane).prepend(section);
    } else {
      const list=[...lane.children].filter(s=>!s.hidden);
      const target=list[list.indexOf(section)+(direction==='up'?-1:1)];
      if(target) target[direction==='up'?'before':'after'](section);
    }
    saveOrder();updatePanels();section.querySelector('.arranger button:not(:disabled)')?.focus();
  }
  let moving;
  $('panels').ondragstart=e=>{
    if(!editLayout||!e.target.closest('.arranger')) return;
    moving=e.target.closest('section');e.dataTransfer.setData('text/plain',moving.id);
  };
  $('panels').ondragover=e=>{
    if (!moving) return;
    e.preventDefault();
    const target=e.target.closest('section');
    for(const s of root.querySelectorAll('section')) s.classList.toggle('drop',s===target && s!==moving);
  };
  $('panels').ondrop=e=>{
    e.preventDefault();
    const target=e.target.closest('section');
    if(!moving||!target||target===moving) return;
    const same=moving.parentNode===target.parentNode;
    if (!same && moving.parentNode.children.length===1) return;
    if(same && moving.compareDocumentPosition(target)&Node.DOCUMENT_POSITION_FOLLOWING) target.after(moving);
    else target.before(moving);
    saveOrder();updatePanels();
  };
  $('panels').ondragend=()=>{
    moving=null;
    for(const s of root.querySelectorAll('.drop')) s.classList.remove('drop');
  };
  function focusPanel(id) {
    const close=focused===id;
    if(!close) returnY=scrollY;
    focused=close?'':id;
    render();
    if(close) window.scrollTo(0,returnY);
    else $(id).scrollIntoView({block:'start'});
    $(id).querySelector('[data-enlarge]')?.focus({preventScroll:true});
  }
  let wide=false, lastFocus='';
  function updatePanels() {
    if(focused && $(focused).hidden) focused='';
    const grow=!editLayout && !focused && !!(state.board||metrics[state.metric]||state.metric==='action');
    const panels=$('panels');
    const changing=wide!==grow || lastFocus!==focused;
    const movingPanel=$(focused||lastFocus||'queue');
    const before=changing && !reduced.matches && movingPanel.getBoundingClientRect();
    panels.classList.toggle('custom',editLayout||!!prefs.order);
    panels.classList.toggle('wide',grow);
    panels.classList.toggle('maxed',!!focused);
    wide=grow;lastFocus=focused;
    $('alerts').classList.toggle('lit',!!alerts().length);
    $('alerts').setAttribute('aria-label',`View alerts (${alerts().length})`);
    for(const s of panels.querySelectorAll('section')) {
      s.classList.toggle('max-panel',s.id===focused);
      s.querySelector('.arranger')?.remove();
      const head=s.querySelector('.heading');
      if(!head) continue;
      head.querySelector('[data-enlarge]')?.remove();
      if(editLayout) {
        const list=[...s.parentNode.children].filter(c=>!c.hidden);
        s.insertAdjacentHTML('afterbegin',`<div class="arranger" draggable="true">${icon('drag')}<b>${esc(head.querySelector('h2').firstChild?.textContent||'Move panel')}</b>
          <button data-move="up" aria-label="Move up" ${list[0]===s?'disabled':''}>${icon('up')}</button>
          <button data-move="down" aria-label="Move down" ${list.at(-1)===s?'disabled':''}>${icon('down')}</button>
          <button data-move="across" ${s.parentNode.children.length===1?'disabled':''}>Switch column</button></div>`);
      } else {
        const title=focused===s.id?'Restore layout':'Expand '+s.querySelector('h2').textContent;
        head.insertAdjacentHTML('beforeend',`<button data-enlarge="${s.id}" aria-label="${esc(title)}" title="${esc(title)}">${icon(focused===s.id?'shrink':'expand')}</button>`);
      }
    }
    if (before) {
      const after=movingPanel.getBoundingClientRect();
      const inset=Math.max(0,after.width-before.width);
      const dx=Math.max(0,Math.min(inset,before.left-after.left));
      animate(movingPanel,[
        {opacity:.68,clipPath:`inset(0 ${inset-dx}px 0 ${dx}px round 18px)`,transform:'translateY(6px)'},
        {opacity:1,clipPath:'inset(0 0 0 0 round 18px)',transform:'none'}
      ],305);
    }
    const lens=$('queue').querySelector('.segment');
    if (lens) {
      lens.dataset.current=state.metric;
      lens.classList.toggle('closed',state.metric==='closed');
      lens.querySelector('.lens').hidden=!!state.metric&&!['open','closed'].includes(state.metric);
    }
  }
  function handleControl(b) {
    const d=b.dataset;
    if(b.closest('#choices')) {
      $('palette').close();
      if(d.example) location.search=d.example==='tasks'?'?sample=tasks':'';
      if(d.go) navigate(d.go);
      if(d.key) open(d.key);
      return true;
    }
    if(d.act) {
      const item=universe.find(i=>i.key===d.for);
      if($('detail').open) $('detail').close();
      if(item) config.act(item,d.act);
      return true;
    }
    if(d.owner) {change({owner:state.owner===d.owner?'':d.owner});return true;}
    if(d.pin) {pin(d.pin);return true;}
    if(d.more) {
      const show=expanded!==d.more;
      expanded=show?d.more:'';
      for(const btn of $('queue').querySelectorAll('[data-more]')) {
        const active=btn.dataset.more===expanded;
        btn.setAttribute('aria-expanded',active);
        const inline=$(btn.getAttribute('aria-controls'));
        inline.hidden=!active;
        if(active) animate(inline.querySelector('div'),[{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],185);
      }
      return true;
    }
    if (d.status) {
      const metric=d.status==='closed'?'closed':'';
      const from=state.metric==='closed';
      change({metric});
      const next=$('queue').querySelector('.segment');
      if(from!==!!metric) animate(next.querySelector('.lens'),
        [{transform:from?'translateX(100%)':'none'},{transform:metric?'translateX(100%)':'none'}],195);
      next.querySelector('[aria-pressed=true]').focus({preventScroll:true});return true;
    }
    if(d.enlarge) {focusPanel(d.enlarge);return true;}
    if(d.move) {movePanel(b.closest('section'),d.move);return true;}
    switch(b.id) {
      case 'clear-search': change({query:''});$('find').focus({preventScroll:true});break;
      case 'quick':palette('command');break;
      case 'alerts':palette('alerts');break;
      case 'sample':palette('sample');break;
      case 'cancel':$('palette').close();break;
      case 'arrange':edit(!editLayout);break;
      case 'default-layout':delete prefs.order;delete prefs.split;persist();setupLayout();updatePanels();break;
      case 'done-layout':edit(false);break;
      case 'pin-current':if(current) pin(current.key);break;
      case 'unpin':monitorKeys=[];render();break;
      case 'minimize':minimize(!monitor.classList.contains('mini'));break;
      case 'dock':monitor.removeAttribute('style');break;
      default:return false;
    }
    return true;
  }

  // Use the pointer position for click feedback without moving the hit target.
  root.addEventListener('pointerdown',e=>{
    const b=e.target.closest('.metric,#refresh,[data-nav],.segment button');
    if(!b || reduced.matches || b.disabled) return;
    const r=b.getBoundingClientRect(),ink=document.createElement('i');
    ink.className='ripple';ink.setAttribute('aria-hidden','true');
    ink.style.left=e.clientX-r.left+'px';ink.style.top=e.clientY-r.top+'px';
    b.append(ink);
    setTimeout(()=>ink.remove(),480);
  });
  const resume=()=>{if(!document.hidden && !host.hidden && !editLayout) render();};
  document.addEventListener('visibilitychange',resume);
  window.addEventListener('pageshow',resume);
  setInterval(resume,30000);
  setupLayout();
  reload(boards);
  return {update() {if (!host.hidden) render();},
    setDark(dark) {if (!!prefs.dark===dark) return;prefs.dark=dark;persist();layout();},
    show() {
    host.hidden=false;render();window.scrollTo(0,savedScroll);
    restoreFocus();
  }};
}
