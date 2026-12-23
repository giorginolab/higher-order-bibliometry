function compute({nodes,targets},d){
 const N=nodes.length,ix=new Map(nodes.map((a,i)=>[a[0],i])),edges=nodes.map(a=>a[4].map(x=>ix.get(x))),incoming=nodes.map(()=>[])
 edges.forEach((es,i)=>es.forEach(j=>incoming[j].push(i)))
 function rank(mode){
 let v=Float64Array.from(nodes,(a,i)=>mode===2?1+Math.max(0,a[1]-incoming[i].length):1),sum=v.reduce((x,y)=>x+y)
 v=v.map(x=>x/sum)
 let p=v
 for(let t=0;t<5000;t++){
 let q=new Float64Array(N),rest=1,err=0
 for(let i=0;i<N;i++)if(edges[i].length){
 let w=d*p[i]/(mode?nodes[i][3]:edges[i].length)
 rest-=w*edges[i].length
 for(let j of edges[i])q[j]+=w
 }
 for(let i=0;i<N;i++){q[i]+=rest*v[i];err+=Math.abs(q[i]-p[i])}
 p=q;if(err<1e-11)return p
 }throw Error('Convergence failed')
 }
 let scores=[0,1,2].map(rank),seen=new Set()
 const rows=targets.map(a=>{
 let i=ix.get(a.id),list=incoming[i];list.forEach(j=>seen.add(j))
 let c=list.map(j=>nodes[j][1]).sort((a,b)=>b-a),f=list.map(j=>nodes[j][2]).filter(Number.isFinite),s=c.reduce((x,y)=>x+y,0)
 return {...a,direct:c.length,second:s,h:c.filter((x,k)=>x>k).length,amp:c.length?s/c.length:null,fwci:f.length?f.reduce((x,y)=>x+y)/f.length:null,coverage:f.length,local:N*scores[0][i],leak:N*scores[1][i],weighted:N*scores[2][i]}
 })
 const counts=[...seen].map(j=>nodes[j][1]).sort((a,b)=>b-a);return {portfolioH:counts.filter((x,i)=>x>i).length,rows,unique:seen.size,total:[...seen].reduce((s,j)=>s+nodes[j][1],0),links:incoming.reduce((s,l)=>s+l.length,0)}
}
onmessage=e=>postMessage(compute(...e.data))
