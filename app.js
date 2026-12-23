const $=s=>document.getElementById(s),fmt=n=>n==null?'—':n.toLocaleString('en-US',{maximumFractionDigits:2}),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let data,r,worker,sort='pr',dir=-1,controller,selected,points=[],pairs=[],topWorks=[]
function storeGraph(value){return new Promise((ok,bad)=>{let o=indexedDB.open('atlas',1);o.onupgradeneeded=()=>o.result.createObjectStore('graphs');o.onerror=bad;o.onsuccess=()=>{let s=o.result.transaction('graphs','readwrite').objectStore('graphs'),q=value?s.put(value,'last'):s.get('last');q.onsuccess=()=>ok(q.result);q.onerror=bad}})}
function load(g){
 if(!g?.targets?.length||!g.nodes?.length||!g.nodes.every(n=>Array.isArray(n[4])&&n[3]>=n[4].length))throw Error('Invalid graph')
 data=g;selected=null;lookup.close();$('search').value='';$('author').textContent=g.name;meta.textContent=g.date+' · OpenAlex · '+fmt(g.nodes.length)+' graph nodes';run()
}
function run(){
 worker?.terminate();worker=new Worker('worker.js');$('status').textContent='Computing rankings…'
 worker.onerror=()=>{$('status').textContent='Unable to compute this graph.'}
 worker.onmessage=e=>{r=e.data;$('status').textContent=''
 topWorks=[...r.rows].sort((a,b)=>b.direct-a.direct).slice(0,24)
 let ids=new Map(topWorks.map((x,i)=>[x.id,i])),m=topWorks.map(()=>topWorks.map(()=>0))
 for(let a of data.nodes){let list=a[4].filter(x=>ids.has(x)).map(x=>ids.get(x));for(let i of list)for(let j of list)if(i!==j)m[i][j]++}
 pairs=m.flatMap((a,i)=>a.map((w,j)=>[i,j,w]).filter(x=>x[2]).sort((a,b)=>b[2]-a[2]).slice(0,3))
 table();draw()}
 worker.postMessage([data,+alpha.value/100])
}
function table(){
 if(level===1)impact()
 let fields={title:'Title',publication_year:'Year',direct:'Direct',second:'2nd gen.',h:'SP h',amp:'Amplification',fwci:'FWCI',coverage:'Coverage',pr:'PageRank'}
 let links=r.rows.reduce((s,x)=>s+x.direct,0)
 let metrics=[
 [['Publications',r.rows.length],['Direct citations',links],['Distinct citing works',r.unique],['h-index',r.rows.map(x=>x.direct).sort((a,b)=>b-a).filter((x,i)=>x>i).length]],
 [['Distinct citing works',r.unique],['Second-order citations',r.total],['Mean citations per citing work',r.unique?r.total/r.unique:null],['h-index of citing works',r.portfolioH]],
 [['Graph nodes',data.nodes.length],['Internal links',r.links],['Damping',+alpha.value/100],['Highest scaled score',Math.max(...r.rows.map(x=>x[mode.value]))]]
 ][level]
 stats.innerHTML=metrics.map(([l,x])=>'<div><small>'+l+'</small><b>'+fmt(x)+'</b></div>').join('')
 fields=Object.fromEntries(['title publication_year direct','title publication_year direct second h amp fwci coverage','title publication_year direct second pr'][level].split(' ').map(k=>[k,fields[k]]))
 let list=r.rows.filter(x=>String(x.title).toLowerCase().includes($('search').value.toLowerCase()))
 let get=(x,k)=>k==='pr'?x[mode.value]:x[k]
 list.sort((a,b)=>get(a,sort)==null?1:get(b,sort)==null?-1:dir*(sort==='title'?String(a.title).localeCompare(b.title):get(a,sort)-get(b,sort)))
 detail.textContent=list.length+(level===1?' works · Select a title for its citation history. Coverage counts citing works with FWCI.':' works · Select a title to explore it above. ↗ opens OpenAlex.')
 head.innerHTML='<tr>'+Object.entries(fields).map(([k,l])=>'<th data-k="'+k+'">'+l+(k===sort?(dir<0?' ↓':' ↑'):'')+'</th>').join('')+'</tr>'
 rows.innerHTML=list.map(x=>'<tr><td><a href="https://openalex.org/'+encodeURIComponent(x.id.split('/').pop())+'" target="_blank" rel="noopener">↗</a> <a href="#chart" data-index="'+r.rows.indexOf(x)+'">'+esc(x.title)+'</a></td>'+Object.keys(fields).slice(1).map(k=>'<td>'+fmt(get(x,k))+'</td>').join('')+'</tr>').join('')
}
head.onclick=e=>{let k=e.target.dataset.k;if(k){dir=k===sort?-dir:-1;sort=k;table()}}
rows.onclick=e=>{if(e.target.dataset.index!=null){let chosen=r.rows[e.target.dataset.index];if(level===1)tabs[0].click();selected=chosen;draw()}}
$('search').oninput=mode.onchange=()=>r&&(table(),draw())
alpha.oninput=()=>val.value=(alpha.value/100).toFixed(2);alpha.onchange=()=>data&&run()
function canvas(c){let w=c.clientWidth;c.width=w*2;c.height=460;let ctx=c.getContext('2d');ctx.scale(2,2);ctx.font='11px '+getComputedStyle(c).fontFamily;return [ctx,w]}
function draw(){
 if(!r)return
 let [c,w]=canvas(chart)
 if(level){
 let field=level===1?'second':mode.value
 let list=selected?[selected]:[...r.rows].sort((a,b)=>b[field]-a[field]).slice(0,7)
 histlabel.textContent=selected?selected.title+' · Click chart to reset':'Highest ranked publications · lifetime'
 let max=Math.max(...list.map(x=>x[field]),1e-10)
 chart.title=''
 list.forEach((x,i)=>{let y=12+i*32;c.fillStyle='#233756';let title=String(x.title);while(title.length&&c.measureText(title).width>w-70)title=title.slice(0,-1);c.fillText(title+(title===x.title?'':'…'),0,y);c.textAlign='right';c.fillText(fmt(x[field]),w,y);c.textAlign='left';c.fillStyle=level===1?'#159d91':'#5263d9';c.fillRect(0,y+6,(w-2)*x[field]/max,7)})
 }else{
 let end=+data.date.slice(0,4),start=Math.min(end,...r.rows.flatMap(x=>(x.counts_by_year||[]).map(y=>y.year))),n=Math.min(+period.value||Infinity,end-start+1),a=Array(n).fill(0)
 for(let x of selected?[selected]:r.rows)for(let y of x.counts_by_year||[])if(y.year<=end&&y.year>end-n)a[n-1+y.year-end]+=y.cited_by_count
 histlabel.textContent=selected?selected.title+' · Click chart to reset':'Annual citations across all works'
 histlabel.textContent+=' · '+(end-n+1)+'–'+end
 chart.onmousemove=e=>{let i=Math.floor(e.offsetX/step);chart.title=level?'':(end-n+i+1)+' · '+fmt(a[i])+' citations'}
 let step=w/n;c.textAlign='center'
 a.forEach((v,i)=>{let x=(i+.5)*step,h=162*v/Math.max(1,...a);c.fillStyle=i===n-1?'#18a590':'#5263d9';c.beginPath();c.roundRect(x-step*.32,194-h,.64*step,h,4);c.fill();c.fillStyle='#455472';if(step>=29||i%2===0)c.fillText(fmt(v),x,185-h,Math.max(26,step-1));c.fillText(String(end-n+i+1).slice(step<37?2:0),x,214)})
 }
 let [g,b]=canvas(graph)
 points=topWorks.map((x,i)=>{let t=i*2.4,s=Math.sqrt(i/24);return [b/2+(b*.45)*s*Math.cos(t),116+103*s*Math.sin(t),5+14*Math.sqrt(x.direct/Math.max(1,topWorks[0].direct))]})
 for(let [i,j,v] of pairs){g.strokeStyle='#b8c5e1';g.lineWidth=Math.min(4,.6+Math.log(v));g.beginPath();g.moveTo(...points[i].slice(0,2));g.lineTo(...points[j].slice(0,2));g.stroke()}
 points.forEach(([x,y,z],i)=>{g.fillStyle=selected===topWorks[i]?'#ff8b38':i%3?'#5565d9':'#159d91';g.beginPath();g.arc(x,y,z,0,7);g.fill();g.strokeStyle='white';g.lineWidth=1;g.stroke();if(z>10){g.fillStyle='white';g.textAlign='center';g.fillText(i+1,x,y+4)}})
}
graph.onmousemove=graph.onclick=e=>{let i=points.findIndex(([x,y,z])=>Math.hypot(e.offsetX-x,e.offsetY-y)<=z+3);hint.textContent=topWorks[i]?.title||'Links show shared citing papers.';if(e.type==='click'){selected=topWorks[i];draw()}}
chart.onclick=()=>{selected=null;draw()};period.onchange=window.onresize=draw
function save(s,name){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
json.onclick=()=>data&&save(JSON.stringify(data),'higher-order-bibliometry.json')
csv.onclick=()=>{if(!r)return;let keys=['id','title','doi','publication_year','direct','second','h','amp','fwci','coverage','local','leak','weighted','damping'];save([keys.join(','),...r.rows.map(x=>keys.map(k=>'"'+String(k==='damping'?val.value:x[k]??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(','))].join('\n'),'higher-order-bibliometry.csv')}
async function action(fn){controller?.abort();controller=new AbortController();let sig=controller.signal;choices.replaceChildren();progress.textContent='Loading…';try{await fn(sig);if(!sig.aborted)progress.textContent=''}catch(e){if(!sig.aborted)progress.textContent=e.message||'Unable to open graph'}}
$('stop').onclick=()=>{controller?.abort();progress.textContent='Cancelled'};lookup.onclose=()=>{controller?.abort();keybox.value='';choices.replaceChildren();progress.textContent=''}
file.onchange=()=>action(async()=>load(JSON.parse(await file.files[0].text())))
$('cache').onclick=()=>action(async()=>load(await storeGraph()||(()=>{throw Error('No saved graph yet')})()))
async function fetchExample(){
 const response=await fetch('example.json.gz');
 if(!response.ok)throw Error('Example data unavailable');
 const bytes=new Uint8Array(await response.arrayBuffer());
 if(bytes[0]!==31||bytes[1]!==139)return JSON.parse(new TextDecoder().decode(bytes));
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 return JSON.parse(await new Response(stream).text())
}
example.onclick=()=>action(async()=>load(await fetchExample()))
async function api(path,params,signal){
 let url=new URL('https://api.openalex.org/'+path);url.search=new URLSearchParams(params);if(keybox.value.trim())url.searchParams.set('api_key',keybox.value.trim())
 for(let i=0;i<5;i++){signal.throwIfAborted();let resp=await fetch(url,{signal,referrerPolicy:'no-referrer'});if(resp.ok)return resp.json();if(resp.status!==429&&resp.status<500)throw Error('OpenAlex returned '+resp.status+'. Check your query and API key.');await new Promise(ok=>setTimeout(ok,1000*2**i))}
 throw Error('OpenAlex busy or quota exhausted. Try again later.')
}
async function collect(filter,label,signal,targets=false){
 let out=[],cursor='*',page=1
 while(true){
 progress.textContent=label+' · '+fmt(out.length)+' retrieved'
 let keyed=!!keybox.value.trim(),p={filter,per_page:100,select:'id,cited_by_count,fwci,referenced_works'+(targets?',title,publication_year,counts_by_year,doi':''),...(keyed?{cursor}:{page})}
 let j=await api('works',p,signal);out.push(...j.results)
 if(out.length>=j.meta.count||!j.results.length)break
 if(!keyed&&page===100)throw Error('This query exceeds 10,000 results. Enter a free OpenAlex key.')
 cursor=j.meta.next_cursor;if(keyed&&!cursor)break;page++;await new Promise(ok=>setTimeout(ok,130))
 }
 return out
}
async function analyze(filter,name,sig){
 let t=await collect(filter,'Publications',sig,true);if(!t.length)throw Error('No matching works.')
 let map=new Map(t.map(x=>[x.id,x])),groups=[],batch=[],sum=0
 for(let x of t){if(!x.cited_by_count)continue;if(batch.length&&(sum+x.cited_by_count>8500||batch.length>=50)){groups.push(batch);batch=[];sum=0}batch.push(x.id.split('/').pop());sum+=x.cited_by_count}
 if(batch.length)groups.push(batch)
 for(let [i,g] of groups.entries())for(let x of await collect('cites:'+g.join('|'),'Citing works '+(i+1)+'/'+groups.length,sig))map.set(x.id,x)
 let nodes=Array.from(map.values(),x=>{let refs=new Set(x.referenced_works||[]);refs.delete(x.id);return [x.id,x.cited_by_count,x.fwci,refs.size,[...refs].filter(k=>map.has(k))]})
 let g={name,date:new Date().toISOString().slice(0,10),targets:t.map(({referenced_works,...x})=>x),nodes};sig.throwIfAborted();load(g);storeGraph(g).catch(()=>alert('Local cache unavailable. Use Save graph.'))
}
form.onsubmit=e=>{e.preventDefault();action(async sig=>{
 let q=query.value.trim().replace(/^https?:\/\/(orcid.org|doi.org)\//i,'')
 if(/^10\.\d+\//.test(q))return analyze('doi:'+q,q,sig)
 if(/^\d{4}-/.test(q)){return analyze('author.orcid:'+q,q,sig)}
 let j=await api('authors',{search:q,per_page:15},sig);if(!j.results.length)throw Error('No author found')
 for(let a of j.results){let b=document.createElement('button');b.textContent=[a.display_name,a.last_known_institutions?.[0]?.display_name,a.works_count+' works'].filter(Boolean).join(' · ');b.onclick=()=>action(s=>analyze('author.id:'+a.id.split('/').pop(),a.display_name,s));choices.append(b)}
})}
let level=0
const tabs=[...document.querySelectorAll('.tabs button')]
tabs.forEach((b,i)=>b.onclick=()=>{
 level=i;sort=['direct','second','pr'][i];dir=-1;selected=null
 tabs.forEach((x,j)=>x.setAttribute('aria-pressed',j===i))
 firstPanel.hidden=morePanels.hidden=i!==1
 document.querySelector('.charts').hidden=i===1
 scrolltable.className=i===1?'limit':''
 pubtitle.textContent=i===1?'2. Detailed bibliometric ranking':'Publications'
 mode.hidden=alpha.parentElement.hidden=i!==2;period.hidden=i!==0
 intro.textContent=['How often do other papers cite your work?','How often are the papers that cite you cited in turn? Each citing work counts once in the portfolio total.','How does influence flow through this local citation network? A score of 1 is the graph average.'][i]
 chartTitle.textContent=['Citation history','Second-order citations','Scaled PageRank'][i]
 if(r){table();draw()}
})
tabs[0].click()
example.click()

document.fonts.load('11px "Latin Modern Roman"').then(draw, console.error)
