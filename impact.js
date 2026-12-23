function impact(){
 const works=r.rows
 const ranked=(k,min=0)=>works.filter(x=>x.direct>=min&&Number.isFinite(x[k])).sort((a,b)=>b[k]-a[k])
 function bars(id,list,k){
 const max=list[0]?.[k]||1
 $(id).innerHTML=list.map(x=>'<div class="barrow"><a href="'+'https://openalex.org/'+encodeURIComponent(x.id.split('/').pop())+'" target="_blank" rel="noopener">'+esc(x.title)+' ('+fmtYear(x.publication_year)+')</a><b>'+fmt(x[k])+(k==='second'?'':'×')+'</b><i style="width:'+100*x[k]/max+'%"></i>'+(k==='fwci'?'<small>'+x.coverage+' of '+x.direct+' citing works with FWCI</small>':'')+'</div>').join('')||'<p>No qualifying publications.</p>'
 }
 function fmtYear(y){return Number(y)||'—'}
 bars('topsecond',ranked('second',1).slice(0,10),'second')
 let min=+threshold.value
 bars('normalized',ranked('fwci',min).slice(0,7),'fwci')
 bars('amplified',ranked('amp',min).slice(0,5),'amp')
 let list=ranked('direct',1),maxX=Math.max(...list.map(x=>x.direct),1),maxY=Math.max(...list.map(x=>x.second),1)
 let svg='<svg viewBox="0 0 510 315" style="width:100%;height:auto" role="img" aria-label="Direct versus second-order citations">'
 for(let i=0;i<5;i++){
 let y=265-i*60,x=70+i*103
 svg+='<path d="M70 '+y+'H482" stroke="#dce4ef"/><text x="62" y="'+(y+4)+'" text-anchor="end">'+fmt(Math.round(i*maxY/4))+'</text><text x="'+x+'" y="285" text-anchor="middle">'+fmt(Math.round(i*maxX/4))+'</text>'
 }
 svg+='<text x="70" y="13">Second-order citations</text><text x="275" y="309" text-anchor="middle">Direct citations</text>'
 for(let [i,x] of list.entries())svg+='<circle tabindex="0" data-i="'+i+'" cx="'+(70+412*x.direct/maxX)+'" cy="'+(265-240*x.second/maxY)+'" r="5" fill="'+(x.direct>=min?'#465bd3':'#94a6bf')+'" opacity=".75"><title>'+esc(x.title)+'</title></circle>'
 scatter.innerHTML=svg+'</svg>'
 inspectPoint.textContent=list.length?'Select a point for its citation counts. Blue marks works meeting the direct citation threshold.':'No cited works.'
 scatter.onpointerover=scatter.onfocusin=scatter.onclick=e=>{let x=list[e.target.dataset.i];if(x)inspectPoint.textContent=x.title+' · '+fmt(x.direct)+' direct · '+fmt(x.second)+' second-order · '+fmt(x.amp)+'× amplification'}
}
threshold.onchange=impact
