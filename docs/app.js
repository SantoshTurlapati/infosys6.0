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
async function api(path,method='GET',body,bearer=session?.access_token){
 const res=await fetch(endpoint+path,{method,headers:{apikey:key,'Content-Type':'application/json',...(bearer?{Authorization:'Bearer '+bearer}:{})},body:JSON.stringify(body)});
 const data=await res.text(), obj=data?JSON.parse(data):null;
 if(!res.ok)throw Error(obj?.error_description||obj?.msg||obj?.message||'Request failed. Sign in again.');
 return obj
}
async function readAll(){
 const all=[];
 for(;;){const chunk=await api('/rest/v1/shipments?select=*&order=created_at.desc,id.desc&limit=500&offset='+all.length);if(!chunk.length)return all;all.push(...chunk)}
}
async function save(id,values){
 if(session){
 const owner=session;
 await api('/rest/v1/shipments'+(id?'?id=eq.'+encodeURIComponent(id):''),!values?'DELETE':id?'PATCH':'POST',values);
 if(session!==owner)return;
 const updated=await readAll();if(session!==owner)return;rows=updated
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
 if(!session)main.insertAdjacentHTML('afterbegin','<div class="line" style="margin-bottom:15px"><small>Demo · Sample data only · Saved on this device</small><div class="actions">'+btn('Reset demo','reset')+btn('Exit demo','home')+'</div></div>');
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
 modal.showModal();modal.onclose=()=>{if(!modal.open)modal.replaceChildren()};
 $('form').onsubmit=async e=>{
 e.preventDefault();const form=e.target,d=Object.fromEntries(new FormData(form));
 form.querySelectorAll('button').forEach(x=>x.disabled=true);
 busy=true;modal.oncancel=ev=>ev.preventDefault();try{await submit(d,e.submitter?.value)}catch(err){note(err.message)}
 finally{busy=false;modal.oncancel=null;form.querySelectorAll('button').forEach(x=>x.disabled=false)}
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
const cacheKey='farmchainx.private.v1',demoKey='farmchainx.demo';
let expiryTimer, busy=false;
function home(){
 modal.close();sessionStorage.removeItem(demoKey);
 $('nav').innerHTML=btn('Home','home','active')+btn('How it works','guide')+btn('Try demo','demo');
 $('#account').textContent=endpoint?'Sign in':'Demo mode';
 main.innerHTML='<section class="hero" style="padding-block:44px"><div><span class="tag">Agricultural supply tracking</span><h1>From harvest<br>to delivery.</h1><p>Follow each shipment, review its history and spot unusual weights.</p><div class="actions">'+(endpoint?btn('Create account','signup','primary')+btn('Sign in','login'):btn('Explore demo','demo','primary'))+'</div></div><img src="farm.webp" alt="Miniature farm with a tractor and crop fields"></section><section id="guide" class="panel"><h2>How it works</h2><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr));gap:22px;margin-top:20px">'+[
 ['01 · Record a harvest','Enter the farmer, crop, location and weight in kilograms.'],
 ['02 · Track the shipment','Update its stage as it is packed, transported and delivered.'],
 ['03 · Review results','Check flagged weights, filter shipments and export your records.']
 ].map(([h,p])=>'<div><b>'+h+'</b><p>'+p+'</p></div>').join('')+'</div><small>Try demo uses fictional records saved only in this browser. Sign in to work with private shipments.</small></section>';
 window.scrollTo(0,0)
}
function reset(){
 clearTimeout(expiryTimer);session=null;sessionStorage.removeItem(cacheKey);
 rows=JSON.parse(localStorage.getItem('fc-demo-v1'))??seed();home()
}
function demo(){sessionStorage.setItem(demoKey,'1');modal.close();render(0)}
function scheduleExpiry(){
 clearTimeout(expiryTimer);
 expiryTimer=setTimeout(()=>{reset();note('Session expired. Please sign in again.')},Math.max(0,session.until-Date.now()))
}
async function enter(token,until){
 if(!token||!Number.isFinite(until)||until<=Date.now())throw Error('Session expired. Please sign in again.');
 const current={access_token:token,until};
 session=current;
 try{
 current.user=await api('/auth/v1/user');
 const records=await readAll();
 if(Date.now()>=until)throw Error('Session expired. Please sign in again.');
 sessionStorage.setItem(cacheKey,JSON.stringify({token,until}));
 sessionStorage.removeItem(demoKey);rows=records;scheduleExpiry();modal.close();render(0)
 }catch(err){session=null;sessionStorage.removeItem(cacheKey);throw err}
}
const emailField='<label>Email<input required autocomplete="email" name="email" type="email"></label>';
const passwords='<label>Password · 10 characters minimum<input required minlength="10" name="password" autocomplete="new-password" type="password"></label><label>Confirm password<input required name="confirm" autocomplete="new-password" type="password"></label>';
function auth(mode){
 const signup=mode==='signup',forgot=mode==='forgot';
 const title=signup?'Create account':forgot?'Reset password':'Sign in';
 popup(title,emailField+(forgot?'':signup?passwords:'<label>Password<input required name="password" autocomplete="current-password" type="password"></label>')+'<div class="actions"><button class="primary">'+(forgot?'Send reset link':title)+'</button>'+btn(signup||forgot?'Back to sign in':'Create account',signup||forgot?'login':'signup')+'</div>'+(signup||forgot?'':'<p>'+btn('Forgot password?','forgot')+'</p>')+'<small>Demo shipments stay separate from your private account.</small>',async d=>{
 if(signup&&d.password!==d.confirm)throw Error('Passwords do not match.');
 delete d.confirm;
 const result=await api('/auth/v1/'+(forgot?'recover':signup?'signup':'token?grant_type=password'),'POST',d);
 if(forgot||!result?.access_token)return popup('Check your email','<p>'+(forgot?'If the account exists, follow the password reset link.':'Follow the confirmation link to activate your account. If already registered, sign in.')+'</p>'+btn('Back to sign in','login'));
 await enter(result.access_token,Date.now()+result.expires_in*1000)
 })
}
$('#account').onclick=()=>{
 if(busy)return;
 if(session)return popup('My account','<p>'+esc(session.user.email)+'</p><button class="primary">Sign out</button>',async()=>{try{await api('/auth/v1/logout?scope=local','POST')}finally{reset()}});
 if(endpoint)auth('login');else demo()
};
async function start(){
 const params=new URLSearchParams(location.hash.slice(1)),token=params.get('access_token');
 if(token||params.has('error'))history.replaceState(null,'',location.pathname+location.search);
 if(params.has('error')){reset();note('This link is invalid or expired. Request a new link.');return}
 if(token&&params.get('type')==='recovery'){
 reset();return popup('Choose a new password',passwords+'<button class="primary">Update password</button>',async d=>{
 if(d.password!==d.confirm)throw Error('Passwords do not match.');
 await api('/auth/v1/user','PUT',{password:d.password},token);
 modal.close();auth('login');note('Password updated. Sign in with your new password.')
 })
 }
 busy=true;
 try{
 const saved=JSON.parse(sessionStorage.getItem(cacheKey)||'null');
 if(endpoint&&(token||saved)){
 main.textContent='Loading your shipments…';
 await enter(token||saved.token,token?Date.now()+Number(params.get('expires_in'))*1000:saved.until)
 }else if(sessionStorage.getItem(demoKey))demo();else home()
 }catch(err){reset();note(err.message)}finally{busy=false}
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
document.addEventListener('click',e=>{
 const a=e.target.dataset.act;if(!a)return;
 if(busy)return;
 if(a==='home')home();
 else if(a==='demo')demo();
 else if(a==='guide')$('#guide').scrollIntoView({behavior:'smooth'});
 else if(['login','signup','forgot'].includes(a))auth(a);
 else if(a==='reset'&&confirm('Replace your local changes with the original sample shipments?')){localStorage.removeItem('fc-demo-v1');reset();demo()}
 else if(pages[a])render(+a);
 else if(a==='close')modal.close();
 else if(a==='new')edit();
 else if(a==='csv')csv();
 else if(a.startsWith('open'))details(+a.slice(4));
 else if(a.startsWith('edit'))edit(rows[+a.slice(4)]);
 else if(a.startsWith('delete')){const id=rows[+a.slice(6)].id;popup('Delete shipment?','<p>The stage history will also be removed.</p><button class="danger">Confirm deletion</button>',()=>save(id))}
});
start();
function bars(entries){
 const max=Math.max(1,...entries.map(([,n])=>n));
 return entries.map(([label,n])=>'<div class="line"><span>'+esc(label)+'</span><b>'+fmt(n)+'</b></div><progress aria-label="'+esc(label)+'" max="'+max+'" value="'+n+'"></progress>').join('')
}
