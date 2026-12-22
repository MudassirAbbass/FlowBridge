'use strict'
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const pct=n=>(100*n).toFixed(1)+'%'
function table(cols,rows){return '<div class="scroll"><table><thead><tr>'+cols.map(c=>'<th>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function stats(pairs){return '<div class="stats">'+pairs.map(([k,v])=>'<div><small>'+esc(k)+'</small><strong>'+esc(v)+'</strong></div>').join('')+'</div>'}
function bar(label,v,note){return '<div class="bar"><span>'+esc(label)+'</span><meter min="0" max="1" value="'+Math.max(0,Math.min(1,Number(v)||0))+'"></meter><b>'+esc(note)+'</b></div>'}
function download(name,data,mime='text/plain'){
 const a=document.createElement('a'),u=URL.createObjectURL(new Blob([data],{type:mime}))
 a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)
}
const err=e=>{$('#error').textContent=e?.message||String(e);$('#error').scrollIntoView({block:'nearest'})}
async function api(data,path='run',method='POST'){
 const r=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json','X-Session':$('meta[name=session]').content},body:JSON.stringify(data)})
 const body=await r.json()
 if(!r.ok)throw Error(body.error||'Request failed')
 return body
}
let result
function show(body){
 result=body;$('#error').textContent='';$('#export').hidden=false
 $('#output').innerHTML='';render(body)
 $('#output').classList.remove('reveal');void $('#output').offsetWidth;$('#output').classList.add('reveal')
}
async function submit(data){
 if(document.body.classList.contains('busy'))return
 $('#error').textContent='';document.body.classList.add('busy')
 try{show(await api(data))}catch(e){err(e)}finally{document.body.classList.remove('busy')}
}
function readFile(id,target){
 $(id).onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>4000000)throw Error('Choose a smaller file');$(target).value=await f.text();$(target).dispatchEvent(new Event('input'))}catch(error){err(error)}}
}
$('#export').onclick=()=>download(document.title.split(' ')[0]+'.json',JSON.stringify(result,null,2),'application/json')
$('#close').onclick=()=>$('#drawer').close()
async function historyList(){
 const items=await api(undefined,'history','GET')
 $('#jobs').innerHTML=items.map(row=>'<article><small>'+esc(new Date(row.stamp).toLocaleString())+'</small><p>'+esc(row.title)+'</p><div class="line"><button data-open="'+row.id+'">View</button><button class="quiet" data-del="'+row.id+'">Delete</button></div></article>').join('')||'<p>No saved work yet.</p>'
 all('[data-open]').forEach(b=>b.onclick=async()=>{show(await api(undefined,'history/'+b.dataset.open,'GET'));$('#drawer').close()})
 all('[data-del]').forEach(b=>b.onclick=async()=>{if(confirm('Delete this local result?')){await api(undefined,'history/'+b.dataset.del,'DELETE');await historyList()}})
}
$('#history').onclick=async()=>{await historyList();$('#drawer').showModal()}
window.addEventListener('unhandledrejection',e=>err(e.reason))
window.addEventListener('error',e=>err(e.message))
const sample={"profile":"Slides","action":"state"}
let key='',step=1,zoom=100,playing=false,events=[]
const liveCall=async d=>api({live:true,key,...d})
async function refresh(){show(await liveCall({action:'state'}))}
$('#connect').onclick=async()=>{key=(await liveCall({action:'pair',pin:$('#pin').value})).key;$('#pin').value='';await refresh()}
$('#stop').onclick=async()=>{try{if(key)await liveCall({action:'stop'})}finally{key='';submit(sample)}}
function render(r){
 $('#export').hidden=true
 $('#mode').textContent=key?'Connected · Windows · '+r.note:'Practice mode. Actions only affect the preview.'
 $('#output').innerHTML=(key?'<div class="line"><h2 class="grow">'+esc(r.profile)+'</h2><button id="refresh">Detect active app</button></div>':'<label>Practice deck<select id="switch">'+['Slides','Browser','Editor','Media'].map(s=>'<option '+(r.profile===s?'selected':'')+'>'+s+'</option>').join('')+'</select></label>')+'<div id="deck">'+r.deck.map((s,i)=>'<button data-i="'+i+'">'+esc(s)+'<small>'+esc(r.profile)+' · 0'+(i+1)+'</small></button>').join('')+'</div><div id="preview" aria-live="polite"></div>'
 if(key)$('#refresh').onclick=refresh
 else $('#switch').onchange=e=>submit({profile:e.target.value})
 const display=()=>$('#preview').textContent=key?r.note:r.profile==='Slides'?'Slide '+step+' of 12':r.profile==='Browser'?'Page '+step+' · Zoom '+zoom+'%':r.profile==='Media'?(playing?'Playing':'Paused')+' · '+step+' seconds · '+(events.at(-1)||'Ready'):events.slice(-4).join(' → ')||'Editor ready'
 display()
 all('#deck button').forEach((b,i)=>b.onclick=async()=>{
  if(key)return show(await liveCall({action:'key',profile:r.profile,index:i}))
  events.push(r.deck[i])
  if(r.profile==='Slides')step=Math.max(1,Math.min(12,[step-1,step+1,1,12][i]))
  if(r.profile==='Browser'){step=Math.max(1,step+[-1,1,0,0][i]);zoom=Math.max(25,zoom+[0,0,10,-10][i])}
  if(r.profile==='Media'){if(!i)playing=!playing;step=Math.max(0,step+[0,5,-5,0][i])}
  display()
 })
}
submit(sample)
