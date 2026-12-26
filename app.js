const $=s=>document.querySelector(s)
const icons={bookmark:'M6 4Q6 3 7 3H17Q18 3 18 4V21L12 17L6 21Z',info:'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M12 11v5m0-9v.4',swap:'M3 8h18l-4-4M21 16H3l4 4',calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18',clock:'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M12 7v5l3 2',search:'M17 10a7 7 0 1 0-14 0 7 7 0 0 0 14 0M15 15l6 6',filter:'M3 8h5m4 0h9M3 16h9m4 0h5M8 6v4h4V6zM12 14v4h4v-4z',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',arrow:'M3 12h18m-6-6 6 6-6 6'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'
document.querySelectorAll('i').forEach(i=>i.innerHTML=icon(i.dataset.i))
const from=$('#from'),to=$('#to'),date=$('#date'),time=$('#time'),board=$('#board'),dialog=$('dialog'),filter=$('#changes')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const get=async url=>{const response=await fetch(url);if(!response.ok)throw Error();return response.json()}
const meta=await get('./data/manifest.json').catch(()=>{$('#error').textContent='Station data unavailable. Reload to try again.';throw Error()})
const {names,start,end,slugs={}}=meta
let worker, outstanding
function runPlanner(params){
 if(!worker){
  worker=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})
  worker.onmessage=({data})=>{
   if(outstanding?.id!==data.id)return
   if(data.error)outstanding.reject()
   else outstanding.resolve(data.paths)
   outstanding=null
  }
  worker.onerror=()=>{
   outstanding?.reject()
   outstanding=null
   worker.terminate()
   worker=null
  }
 }
 outstanding?.reject()
 return new Promise((resolve,reject)=>{
  outstanding={id:request,resolve,reject}
  worker.postMessage({id:request,query:params.toString(),meta})
 })
}
const now=new Date()
const today=now.toLocaleDateString('sv-SE',{timeZone:'Europe/London'})
const londonTime=d=>d.toLocaleTimeString('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
time.value=londonTime(now)
date.min=start;date.max=end;date.value=today<start?start:today>end?end:today
const pretty=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',weekday:'short'})
function update(){
 $('#dateText').textContent=date.value?pretty(date.value):'Choose date'
}
date.oninput=update
update()
function normaliseTime(){
 const digits=time.value.replace(':','').padStart(4,'0')
 time.value=digits.slice(0,2)+':'+digits.slice(2)
}
// WebKit can collapse a focus selection after click. Select again after
// that click, unless the user has already started editing.
let firstTap=false, selectionTimer
time.onfocus=()=>{
 firstTap=true
 time.select()
}
time.onclick=()=>{
 if(!firstTap)return
 firstTap=false
 selectionTimer=setTimeout(()=>{selectionTimer=null;time.select()},0)
}
time.onblur=()=>clearTimeout(selectionTimer)
time.onbeforeinput=event=>{
 if(firstTap||selectionTimer){
  clearTimeout(selectionTimer)
  selectionTimer=null
  firstTap=false
  if(event.inputType.startsWith('insert'))time.select()
 }
}
time.oninput=()=>{
 if(time.validity.valid && time.value.replace(':','').length===4)search()
}
time.onchange=()=>{
 if(!time.validity.valid)return
 const short=time.value.replace(':','').length===3
 normaliseTime()
 if(short)search()
}
$('#pickTime').onclick=()=>{
 const initial=time.validity.valid?time.value:londonTime(new Date())
 const digits=initial.replace(':','').padStart(4,'0')
 show('Depart after',`
  <div class="timeOptions">
   <label>Hour<select id="hour"></select></label>
   <label>Minute<select id="minute"></select></label>
   <button id="now" type="button">Now</button>
   <button id="applyTime" class="primary" type="button">Apply</button>
  </div>`)
 for(const [id,count,current] of [['hour',24,digits.slice(0,2)],['minute',60,digits.slice(2)]]){
  const select=$('#'+id)
  for(let i=0;i<count;i++)select.add(new Option(pad(i),pad(i)))
  select.value=current
 }
 function apply(value){
  dialog.close()
  time.value=value
  search()
 }
 $('#applyTime').onclick=()=>apply($('#hour').value+':'+$('#minute').value)
 $('#now').onclick=()=>apply(londonTime(new Date()))
}
const codes=Object.keys(names).sort((a,b)=>names[a].localeCompare(names[b]))
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
const match=s=>codes.find(c=>c===s.trim().toUpperCase())||codes.find(c=>norm(names[c])===norm(s))
for(const input of [from,to]){
 const menu=input.nextElementSibling
 function suggest(query){
  const q=norm(query)
  const hits=q?codes.filter(c=>norm(names[c]).includes(q)||c.toLowerCase()===q)
    .sort((a,b)=>score(b)-score(a)).slice(0,9):['PET','BFR','LBG','VIC','MAN','EDB']
  function score(c){return c.toLowerCase()===q?3:norm(names[c])===q?2:norm(names[c]).startsWith(q)?1:0}
  menu.replaceChildren()
  for(const c of hits){
   const btn=document.createElement('button');btn.type='button'
   btn.innerHTML=esc(names[c])+'<small>'+esc(c)+'</small>'
   btn.onmousedown=e=>e.preventDefault()
   btn.onclick=()=>{input.value=names[c];menu.hidden=true}
   menu.append(btn)
  }
  if(!hits.length)menu.textContent='No matching station'
  menu.hidden=false
 }
 input.onfocus=()=>{input.select();suggest('')}
 input.oninput=()=>suggest(input.value)
 input.onclick=()=>{if(menu.hidden)suggest('')}
 input.parentNode.onfocusout=e=>{if(!input.parentNode.contains(e.relatedTarget))menu.hidden=true}
 input.parentNode.onkeydown=e=>{
  if(e.key==='Escape')menu.hidden=true
  if(e.key==='ArrowDown'){e.preventDefault();(e.target===input?menu.firstElementChild:e.target.nextElementSibling)?.focus()}
  if(e.key==='ArrowUp'){e.preventDefault();(e.target.previousElementSibling||input).focus()}
  if(e.key==='Enter'&&e.target===input&&!match(input.value)&&menu.firstElementChild){e.preventDefault();menu.firstElementChild.click()}
 }
}
$('#swap').onclick=()=>{[from.value,to.value]=[to.value,from.value]}
let saved=JSON.parse(localStorage.railtable||'[]'),route,day,paths=[],pos=0,request=0
function show(title,content){
 $('article').innerHTML='<h2>'+title+'</h2>'+content;dialog.showModal()
}
$('#close').onclick=()=>dialog.close()
$('#about').onclick=()=>show('About Railtable','<p>Read each journey down one column. A dash means no change there. Select a time for train details. Times are local to the UK. +1 means the next day.</p><p>Great Britain rail schedules from '+pretty(start)+' '+start.slice(0,4)+' to '+pretty(end)+' '+end.slice(0,4)+'. No live updates, bus replacements or transfers between stations. Connections use published station minimums where available, otherwise five minutes. Check ticket validity separately.</p><p>Data via <a href="https://planarnetwork.github.io/gb-transit/">GB Transit</a>, Rail Delivery Group, National Rail Enquiries and Department for Transport (OGL v3.0).</p>')
function mark(){
 const active=saved.includes(route)
 $('#save').classList.toggle('active',active)
 $('#save').setAttribute('aria-label',active?'Remove saved route':'Save route')
}
$('#save').onclick=()=>{
 saved=saved.includes(route)?saved.filter(r=>r!==route):[...saved,route]
 localStorage.railtable=JSON.stringify(saved);mark()
}
function fill(r){const [a,b]=r.split('/');from.value=names[a];to.value=names[b]}
const validRoute=r=>{
 const codes=r.split('/')
 return codes.length===2&&codes[0]!==codes[1]&&codes.every(c=>Object.hasOwn(names,c))
}
let morning=localStorage.railtableCommute||''
if(!validRoute(morning))morning=''
const evening=()=>morning.split('/').reverse().join('/')
const commuteAt=d=>londonTime(d)<'12:00'?morning:evening()
const onCommute=r=>morning&&(r===morning||r===evening())
function openCommute(){
 const current=new Date()
 const ukDay=current.toLocaleDateString('sv-SE',{timeZone:'Europe/London'})
 date.value=ukDay<start?start:ukDay>end?end:ukDay
 update()
 time.value=londonTime(current)
 fill(commuteAt(current))
 dialog.close()
 search()
}
$('#saved').onclick=()=>{
 show('Saved routes',saved.length?'':'<p>Use the bookmark beside a route to save it here.</p>')
 const action=(label,click)=>{
  const button=document.createElement('button')
  button.textContent=label
  button.onclick=click
  $('article').append(button)
 }
 $('article').insertAdjacentHTML('beforeend','<h3>Daily commute</h3><p>Opens in reverse from noon UK time. Other routes stay as selected.</p>')
 const label=r=>r.replace('/',' → ')
 if(morning){
  action('AM '+label(morning)+' · PM '+label(evening()),openCommute)
  action('Remove commute',()=>{
   localStorage.removeItem('railtableCommute')
   morning=''
   dialog.close()
  })
 }
 if(route&&route!==morning)action((morning?'Replace':'Set')+' AM journey: '+label(route),()=>{
  localStorage.railtableCommute=morning=route
  openCommute()
 })
 if(saved.length)$('article').insertAdjacentHTML('beforeend','<h3>Bookmarks</h3>')
 for(const r of saved){
  const btn=document.createElement('button')
  btn.textContent=r.split('/').map(c=>names[c]).join(' → ')
  btn.onclick=()=>{fill(r);dialog.close();search()}
  $('article').append(btn)
 }
}
const pad=n=>String(n).padStart(2,'0')
const clock=n=>pad(Math.floor(n/60)%24)+':'+pad(n%60)+(n>=1440?'<sup>+'+Math.floor(n/1440)+'</sup>':'')
const duration=n=>(n>=60?Math.floor(n/60)+'h ':'')+n%60+' min'
// Keep one set of rules per station pair. Store changes in canonical direction.
const rules=JSON.parse(localStorage.railtableRules||'{"BFR/PET":["change:HNH","change:SRT"]}')
const pair=()=>route.split('/').sort().join('/')
const hidden=()=>rules[pair()]||[]
const orient=stops=>route===pair()?stops:[...stops].reverse()
let preview=false,query
const manage=$('#manage')
function describe(rule){
 const [type,list]=rule.split(':')
 if(type==='change')return 'Change at '+names[list]
 return list?'Via '+orient(list.split(',')).map(c=>names[c]).join(' → '):'Direct trains'
}
function action(label,fn){
 const button=document.createElement('button')
 button.textContent=label
 button.onclick=fn
 $('article').append(button)
 return button
}
function toggle(rule){
 const current=hidden()
 rules[pair()]=current.includes(rule)?current.filter(r=>r!==rule):[...current,rule]
 localStorage.railtableRules=JSON.stringify(rules)
 preview=false
 dialog.close()
 refresh()
}
manage.onclick=()=>{
 show('Hidden routes','<p>'+esc(route.split('/').map(c=>names[c]).join(' ↔ '))+'</p><small>Preferences apply in both directions on this device. Select a departure to hide a route, or use Hide beside a change.</small>')
 for(const rule of hidden()){
  const btn=action(describe(rule),()=>toggle(rule))
  const restore=document.createElement('span')
  restore.textContent='Restore'
  btn.append(restore)
 }
 if(hidden().length)action(preview?'Apply saved preferences':'Show all for this search',()=>{
  preview=!preview
  dialog.close()
  refresh()
 }).className='preview'
}
function routeActions(path){
 const stops=path.slice(0,-1).map(leg=>leg[2])
 const key='route:'+orient(stops).join(',')
 action((hidden().includes(key)?'Restore route · ':'Hide route · ')+describe(key),()=>toggle(key))
 for(const c of stops){
  const rule='change:'+c
  action((hidden().includes(rule)?'Restore changes at ':'Hide all changes at ')+names[c],()=>toggle(rule))
 }
}
function platform(value){
 const label=value?'Platform '+esc(value):'Platform unavailable'
 return '<span class="platform" title="'+label+'" aria-label="'+label+'">'+'Plat '+(value?esc(value):'—')+'</span>'
}
function stopDetails(code,minutes,number){
 return '<div class="stop">'+clock(minutes)+' '+esc(names[code])+'<small>'+(number?'Platform '+esc(number):'Platform unavailable')+'</small></div>'
}
function details(path){
 const legs=path.map(([a,d,b,t,line,head,depart,arrive],i)=>{
  const link=slugs[a]?'<a target="_blank" rel="noopener noreferrer" href="https://www.nationalrail.co.uk/live-trains/departures/'+encodeURIComponent(slugs[a])+'/">Live departures from '+esc(names[a])+' ↗</a>':''
  return (i?'<small>Change at '+esc(names[a])+' · '+duration(d-path[i-1][3])+'</small>':'')+
   '<section class="leg">'+stopDetails(a,d,depart)+'<small>'+esc(line)+' towards '+esc(head)+'</small>'+stopDetails(b,t,arrive)+link+'</section>'
 })
 show(duration(path.at(-1)[3]-path[0][1]),legs.join('')+'<small>Scheduled platforms can change. Check the station displays.</small>')
 routeActions(path)
}
function render(){
 const view=paths.slice(pos,pos+7)
 $('#earlier').disabled=!pos;$('#later').disabled=pos+7>=paths.length
 $('#pager span').textContent=pretty(day)+' · '+day.slice(0,4)
 board.scrollLeft=0
 if(!view.length){
  board.innerHTML='<div class="notice">'+(paths.length?'No later departures. Choose Earlier to see previous trains.':hidden().length&&!preview?'No matching trains. Open Hidden to show all routes.':'No matching trains. Try another date or allow more changes.')+'</div>'
  return
 }
 const [a,b]=route.split('/')
 const rows=[]
 // Merge transfer sequences while preserving the order within every column.
 view.forEach((path,col)=>{
  let cursor=0
  path.slice(0,-1).forEach((leg,i)=>{
   let j=rows.findIndex((r,k)=>k>=cursor&&r.code===leg[2])
   if(j<0){j=rows.length;rows.push({code:leg[2],cells:[]})}
   rows[j].cells[col]=clock(path[i+1][1])+platform(path[i+1][6])
   cursor=j+1
  })
 })
 function row(c,label,cls,cell){
  return '<tr><th class="route '+cls+'">'+esc(names[c])+'<em>'+esc(c)+'</em><small>'+label+'</small></th>'+
   view.map((p,i)=>'<td class="'+cls+'">'+cell(p,i)+'</td>').join('')+'</tr>'
 }
 board.innerHTML='<table aria-label="Train journeys"><tbody>'+
 row(a,'Depart','start',p=>clock(p[0][1])+platform(p[0][6]))+
 rows.map(r=>row(r.code,'Change <button class="hide" data-code="'+esc(r.code)+'" aria-label="Hide changes at '+esc(names[r.code])+'">Hide</button>','change',(_,i)=>r.cells[i]||'<span class="dash">—</span>')).join('')+
 row(b,'Arrive','end',p=>clock(p.at(-1)[3]))+
 '<tr><th><i>'+icon('clock')+'</i>Duration</th>'+view.map(p=>'<td>'+duration(p.at(-1)[3]-p[0][1])+'</td>').join('')+'</tr></tbody></table>'
 board.querySelectorAll('.hide').forEach(btn=>{
  const rule='change:'+btn.dataset.code
  if(hidden().includes(rule)){
   btn.textContent='Restore'
   btn.setAttribute('aria-label','Restore changes at '+names[btn.dataset.code])
  }
  btn.onclick=()=>toggle(rule)
 })
 board.querySelectorAll('td').forEach(td=>{
  const i=td.cellIndex
  td.onclick=()=>details(view[i-1])
  if(td.className==='start'){
   td.tabIndex=0;td.setAttribute('role','button')
   td.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();td.click()}}
  }
  td.onmouseenter=td.onmouseleave=e=>board.querySelectorAll('td:nth-child('+(i+1)+')').forEach(t=>t.classList.toggle('hover',e.type==='mouseenter'))
 })
}
$('#earlier').onclick=()=>{pos=Math.max(0,pos-7);anchor=paths[pos][0][1];render()}
$('#later').onclick=()=>{pos+=7;anchor=paths[pos][0][1];render()}
async function search(){
 const a=match(from.value),b=match(to.value)
 $('#error').textContent=!a||!b?'Choose a station name or three-letter station code.':a===b?'Choose two different stations.':''
 if($('#error').textContent||!$('form').reportValidity())return
 normaliseTime()
 route=a+'/'+b;day=date.value;fill(route);mark()
 try{localStorage.railtableLastRoute=route}catch{}
 const [h,m]=time.value.split(':').map(Number)
 $('#results').hidden=false;$('#pager').style.display='none'
 $('.toolbar h2').innerHTML=esc(names[a])+icon('arrow')+esc(names[b])
 query={from:a,to:b,date:day,changes:filter.value}
 preview=false
 anchor=h*60+m
 refresh()
}
let anchor
async function refresh(){
 const id=++request
 const count=hidden().length
 manage.textContent=preview?'Showing all':count?'Hidden ('+count+')':'Hidden routes'
 manage.classList.toggle('showing',preview)
 $('#pager').style.display='none'
 board.innerHTML='<div class="notice">Finding trains…</div>'
 const params=new URLSearchParams(query)
 if(!preview)for(const rule of hidden()){
  const [type,list]=rule.split(':')
  if(type==='change')params.append('avoid',list)
  else params.append('exclude',list?orient(list.split(',')).join(','):'direct')
 }
 try{
  const data=await runPlanner(params)
  if(id!==request)return
  paths=data;pos=paths.filter(p=>p[0][1]<anchor).length
  render();$('#pager').style.display='flex'
 }catch{if(request===id)board.innerHTML='<div class="notice">Couldn’t load trains. Search again to retry.</div>'}
}
$('form').onsubmit=e=>{e.preventDefault();search()}
filter.onchange=search
const lastRoute=localStorage.railtableLastRoute||''
fill(onCommute(lastRoute)?commuteAt(now):validRoute(lastRoute)?lastRoute:'PET/BFR')
search()
const period=d=>d.toLocaleDateString('sv-SE',{timeZone:'Europe/London'})+(londonTime(d)<'12:00'?'AM':'PM')
let lastPeriod=period(now)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)return
 const current=period(new Date())
 if(current!==lastPeriod&&onCommute(route)&&!dialog.open&&match(from.value)+'/'+match(to.value)===route)openCommute()
 lastPeriod=current
})

const offline=$('#offline')
if('serviceWorker' in navigator){
 const status=()=>{offline.textContent='Available offline · Updated '+pretty(meta.updated)+' · Timetable ends '+pretty(end)+' '+end.slice(0,4)}
 const returning=Boolean(navigator.serviceWorker.controller)
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
  if(!returning)return status()
  offline.textContent='Railtable has been updated. '
  const reload=document.createElement('button')
  reload.textContent='Reload now'
  reload.onclick=()=>location.reload()
  offline.append(reload)
 })
 if(returning)status()
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{
  if(!returning)offline.textContent='Offline storage unavailable.'
 })
}
if(today>end)$('#error').textContent='This timetable has expired. Reconnect to download an update.'
