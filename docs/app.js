'use strict';
const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog');
const pages=['Overview','Shipments','Insights','Crop data'], stages=['Harvested','Packed','In transit','Delivered'];
const crops={Rice:1378.25,Wheat:1132.92,Maize:376.65,Tur:34.17,Gram:110.39,Groundnut:101.8,Soybean:130.62,Mustard:132.59,Sugarcane:4531.58};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt=n=>n.toLocaleString('en-IN'), date=t=>new Date(t).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'});
function seed(){
 return Array.from({length:20},(_,i)=>{
 const stage=stages[i%4],created=Date.now()-(i+1)*86400000;
 return {id:'demo'+(1020-i),farmer:['S. Kumar','A. Reddy','M. Patel','P. Rao','N. Devi'][i%5],product:['Rice','Maize','Wheat'][i%3],location:['Guntur','Vijayawada','Indore','Kurnool','Nellore'][i%5],quantity:i===3?1840:320+i*12,stage,history:stages.slice(0,i%4+1).map((stage,j)=>({stage,at:new Date(created+j*3600000).toISOString()}))}
 })
}
let rows=JSON.parse(localStorage.getItem('fc-demo-v1')||'null')??seed(),session=null,page=0,timer;
function note(msg){let out=modal.open?$('#feedback'):$('[role=status]');out.textContent=msg;if(!modal.open){clearTimeout(timer);timer=setTimeout(()=>out.textContent='',5000)}}
async function api(path,method='GET',body){
 const res=await fetch(endpoint+path,{method,headers:{apikey:key,'Content-Type':'application/json',...(session?{Authorization:'Bearer '+session.access_token}:{})},body:JSON.stringify(body)});
 const data=await res.text(), obj=data?JSON.parse(data):null;
 if(!res.ok)throw Error(obj?.msg||obj?.message||'Request failed. Sign in again.');
 return obj
}
async function readAll(){
 const all=[];
 for(;;){const chunk=await api('/rest/v1/shipments?select=*&order=created_at.desc,id.desc&limit=500&offset='+all.length);if(!chunk.length)return all;all.push(...chunk)}
}
function local(){session=null;rows=JSON.parse(localStorage.getItem('fc-demo-v1'))??seed();modal.close();render(0)}
async function save(id,values){
 if(session){
 await api('/rest/v1/shipments'+(id?'?id=eq.'+encodeURIComponent(id):''),!values?'DELETE':id?'PATCH':'POST',values);
 rows=await readAll()
 }else{
 const next=structuredClone(rows);let r=next.find(x=>x.id===id);
 if(!values)next.splice(next.indexOf(r),1);
 else{
 if(!r){r={id:crypto.randomUUID(),history:[]};next.unshift(r)}
 if(r.stage!==values.stage)r.history.push({stage:values.stage,at:new Date().toISOString()});
 Object.assign(r,values)
 }
 localStorage.setItem('fc-demo-v1',JSON.stringify(next));rows=next
 }
 modal.close();render(page);note(values?'Shipment saved':'Shipment deleted')
}
function median(a){a.sort((a,b)=>a-b);return (a[Math.floor(a.length/2)]+a[Math.floor((a.length-1)/2)])/2}
function alerts(){
 const groups=new Map(),out=new Map();
 for(const r of rows){const k=r.product.toLowerCase();if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
 for(const group of groups.values()){
 const m=median(group.map(x=>x.quantity)),mad=median(group.map(x=>Math.abs(x.quantity-m)));
 for(const r of group){
 const score=mad?0.67449*Math.abs(r.quantity-m)/mad:0;
 if(group.length>=5&&mad&&score>3.5)out.set(r.id,'Crop median '+fmt(m)+' kg · score '+score.toFixed(1));
 else if((group.length<5||!mad)&&r.quantity>1000)out.set(r.id,'Fallback · over 1,000 kg')
 }}
 return out
}
const icons=['M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5M12 12v10','M2 17V5h12v12H8m6-9h4l4 5v4h-2M4 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0m12 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0','M4 21h16l-3-13H7ZM9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0','M12 3L2 21h20ZM12 10v4m0 3v1'];
const btn=(label,action,cls='')=>'<button type="button" class="'+cls+'" data-act="'+action+'">'+label+'</button>';
const options=(a,v)=>a.map(x=>'<option '+(x===v?'selected':'')+'>'+esc(x)+'</option>').join('');
function render(p){
 page=p;
 $('nav').innerHTML=pages.map((x,i)=>btn(x,i,i===p?'active':'')).join('');
 $('#account').textContent=session?'My account':endpoint?'Sign in':'Demo mode';
 const flags=alerts(),sum=rows.reduce((a,r)=>a+r.quantity,0);
 const stats=[['Shipments',rows.length],['In transit',rows.filter(r=>r.stage===stages[2]).length],['Total weight',fmt(sum)+' kg'],['Needs review',flags.size]];
 const add=btn('＋ Add shipment','new','primary');
 main.innerHTML=(p===0?'<section class="hero"><div><span class="tag">FarmChainX &nbsp; / &nbsp; '+(session?'Private workspace':'Demo workspace')+'</span><h1>Supply overview</h1><p>Track produce from harvest to delivery.</p><div class="actions">'+add+btn('View insights ↗',2)+'</div></div><img src="farm.webp" alt="Miniature farm with a tractor and crop fields"></section>':'<div class="line"><h1>'+pages[p]+'</h1>'+(p===1?add:'')+'</div>')+
 (p===0||p===2?'<div class="grid">'+stats.map(([k,v],i)=>'<article><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="'+icons[i]+'"/></svg><small>'+k+'</small><b>'+v+'</b></article>').join('')+'</div>':'')+
 (p===3?'<section class="panel"><h2>India · 2023–24 production</h2><p>Final estimates for selected crops in lakh metric tonnes. Mustard includes rapeseed. These figures are separate from your shipment records.</p>'+bars(Object.entries(crops))+'<a href="https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=2058534" target="_blank" rel="noopener">Source · Department of Agriculture and Farmers’ Welfare ↗</a></section>':
 (p===2?'<section class="panel"><h2>Weight by stage · kg</h2>'+bars(stages.map(s=>[s,rows.reduce((n,r)=>n+(r.stage===s?r.quantity:0),0)]))+'</section>':'')+
 '<section class="panel"><div class="line"><h2>'+['Recent shipments','Shipment log','Unusual quantities'][p]+'</h2>'+(p===0?btn('View all →',1):btn('↓ Export CSV','csv'))+'</div>'+
 (p===1?'<br><div class="actions"><input type="search" id="search" placeholder="Search crop, farmer, location or ID" aria-label="Search shipments"><select aria-label="Stage" id="stage">'+options(['All stages',...stages])+'</select></div>':p===2?'<p>Review absolute modified Z-scores above 3.5 within each crop. With fewer than five shipments or zero median absolute deviation, the fallback flags weights above 1,000 kg.</p>':'')+'<div class="scroll"></div></section>')+
 '<footer>'+(session?'Private Supabase workspace · '+esc(session.user.email):'Demo records are fictional. Changes stay in this browser. Use sample data only.')+'</footer>';
 if(p===1){$('#search').oninput=table;$('#stage').onchange=table}
 if(p!==3)table()
}
function filtered(){
 if(page===0)return rows.slice(0,5);
 if(page===2){const a=alerts();return rows.filter(r=>a.has(r.id))}
 const q=$('#search').value.trim().toLowerCase(),s=$('#stage');
 return rows.filter(r=>(!s.selectedIndex||s.value===r.stage)&&[r.id,r.farmer,r.product,r.location].some(v=>v.toLowerCase().includes(q)))
}
function table(){
 const a=alerts(),list=filtered();
 $('.scroll').innerHTML=list.length?'<table><thead><tr>'+['Crop','Farmer','Location','Weight','Stage',page===2?'Reason':'ID','Details'].map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+list.map(r=>'<tr><td><b>'+esc(r.product)+'</b>'+(a.has(r.id)?' <span title="Review weight">⚠</span>':'')+'</td><td>'+esc(r.farmer)+'</td><td>'+esc(r.location)+'</td><td>'+fmt(r.quantity)+' kg</td><td><span class="pill s'+stages.indexOf(r.stage)+'">'+esc(r.stage)+'</span></td><td><small>'+esc(page===2?a.get(r.id):r.id.slice(0,8))+'</small></td><td>'+btn('Open','open'+rows.indexOf(r))+'</td></tr>').join('')+'</tbody></table>':'<p>No matching shipments.</p>'
}
function csv(){
 const fields=['id','farmer','product','location','quantity','stage'],a=alerts();
 const data=[fields.concat('review'),...filtered().map(r=>fields.map(k=>r[k]).concat(a.get(r.id)||''))];
 const file=data.map(row=>row.map(v=>'"'+String(v).replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob(['\ufeff',file],{type:'text/csv'}));link.download='farmchainx.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
function popup(title,body,submit){
 modal.innerHTML='<div class="line"><h2>'+title+'</h2>'+btn('Close','close')+'</div><form>'+body+'</form><div id="feedback" class="danger" role="alert"></div>';
 modal.showModal();
 $('form').onsubmit=async e=>{
 e.preventDefault();const form=e.target,d=Object.fromEntries(new FormData(form));
 form.querySelectorAll('button').forEach(x=>x.disabled=true);
 try{await submit(d,e.submitter.value)}catch(err){note(err.message)}
 finally{form.querySelectorAll('button').forEach(x=>x.disabled=false)}
 }
}
function edit(r={}){
 const fields=['farmer','product','location'].map(k=>'<label>'+({farmer:'Farmer name',product:'Crop',location:'Location'})[k]+'<input required maxlength="80" name="'+k+'" value="'+esc(r[k]||'')+'"></label>').join('');
 popup(r.id?'Edit shipment':'Add shipment',fields+'<label>Weight (kg)<input required name="quantity" type="number" min="1" max="10000000" value="'+(r.quantity||'')+'"></label><label>Stage<select name="stage">'+options(stages,r.stage)+'</select></label><button class="primary">Save shipment</button>',d=>{
 for(const k of Object.keys(d)){d[k]=d[k].trim();if(!d[k])throw Error('Complete all fields')}
 d.quantity=Number(d.quantity);return save(r.id,d)
 })
}
function details(i){
 const r=rows[i];
 popup(esc(r.product)+' · '+fmt(r.quantity)+' kg','<p>'+esc(r.farmer)+' · '+esc(r.location)+'<br><small>'+esc(r.id)+'</small></p><b>Stage history</b>'+r.history.map(h=>'<p>'+esc(h.stage)+'<br><small>'+date(h.at)+'</small></p>').join('')+'<div class="actions">'+btn('Edit','edit'+i,'primary')+btn('Delete','delete'+i,'danger')+'</div>')
}
$('#account').onclick=()=>{
 if(session)return popup('My account','<p>'+esc(session.user.email)+'</p><button>Sign out</button>',async()=>{try{await api('/auth/v1/logout','POST')}finally{local()}});
 if(!endpoint)return popup('Demo workspace','<p>Try the tracker with fictional shipments. Data is stored on this device. Cloud accounts require a configured Supabase project.</p><button>Reset demo data</button>',()=>{if(confirm('Replace local changes with sample records?')){localStorage.removeItem('fc-demo-v1');local()}});
 popup('Private workspace','<label>Email<input name="email" type="email" required></label><label>Password<input name="password" type="password" minlength="10" required></label><button value="login" class="primary">Sign in</button> <button value="signup">Create account</button><p>Demo records stay separate. Refreshing signs you out locally.</p>',async(d,v)=>{
 const result=await api('/auth/v1/'+(v==='signup'?'signup':'token?grant_type=password'),'POST',d);
 if(!result.access_token)return note('Check your email for a confirmation link, then sign in.');
 session=result;
 try{rows=await readAll()}catch(e){session=null;throw e}
 modal.close();render(0);
 const current=session;setTimeout(()=>{if(current===session){local();note('Session expired. Sign in again.')}},result.expires_in*1000)
 })
};
document.addEventListener('click',e=>{
 const a=e.target.dataset.act;if(!a)return;
 if(pages[a])render(+a);
 else if(a==='close')modal.close();
 else if(a==='new')edit();
 else if(a==='csv')csv();
 else if(a.startsWith('open'))details(+a.slice(4));
 else if(a.startsWith('edit'))edit(rows[+a.slice(4)]);
 else if(a.startsWith('delete')){const id=rows[+a.slice(6)].id;popup('Delete shipment?','<p>The stage history will also be removed.</p><button class="danger">Confirm deletion</button>',()=>save(id))}
});
render(0);
function bars(entries){
 const max=Math.max(1,...entries.map(([,n])=>n));
 return entries.map(([label,n])=>'<div class="line"><span>'+esc(label)+'</span><b>'+fmt(n)+'</b></div><progress aria-label="'+esc(label)+'" max="'+max+'" value="'+n+'"></progress>').join('')
}
