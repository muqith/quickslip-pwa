/* Tillfy Restaurant: order sync between devices. Load AFTER shawarma.js. Needs sync.sql run once. */
(function(){
var U=SUPA_URL,K=SUPA_KEY,ls=localStorage,snap={},dirty={},sj={},busy=0,needR=0,state='',tm=0,
    cur=ls.getItem('qs_cur')||'1970-01-01T00:00:00Z';
try{dirty=JSON.parse(ls.getItem('qs_dirty')||'{}');}catch(e){}
function rid(){return acct&&acct.rid;}
function pin(){return acct&&acct.role==='cashier'?ls.getItem('qs_pin'):null;}
function js(t){return JSON.stringify(t,function(k,v){return k==='u'?undefined:v;});}
function live(t){return t.status==='open'||Date.now()-(t.paid||t.start||0)<6048e5;}
function lids(t){(t.lines||[]).forEach(function(l,i){if(!l.lid)l.lid=t.id+'_'+i+'_'+l.mid;});}
function pd(){try{ls.setItem('qs_dirty',JSON.stringify(dirty));}catch(e){}}
function clone(x){return JSON.parse(JSON.stringify(x));}
function stamp(){S.tabs.forEach(function(t){if(!live(t))return;lids(t);var j=js(t);if(snap[t.id]!==j){t.u=Date.now();snap[t.id]=j;dirty[t.id]=1;}});pd();}

function merge(a,b){
  var nb=(b.u||0)>(a.u||0),B=nb?b:a,O=nb?a:b,m=clone(B),om={},have={};
  (O.lines||[]).forEach(function(l){om[l.lid]=l;});
  m.lines.forEach(function(l){have[l.lid]=1;var o=om[l.lid];if(o){if(o.ktchn)l.ktchn=true;if(o.rdy)l.rdy=true;if(o.sentAt&&(!l.sentAt||o.sentAt<l.sentAt))l.sentAt=o.sentAt;}});
  (O.lines||[]).forEach(function(l){if(!have[l.lid]&&(l.at||0)>(B.u||0))m.lines.push(clone(l));});
  var rk={open:0,paid:1,'void':2};
  if((rk[O.status]||0)>(rk[m.status]||0)){m.status=O.status;m.paid=O.paid;m.method=O.method;m.tendered=O.tendered;}
  m.servedAt=Math.max(B.servedAt||0,O.servedAt||0);m.lastSent=Math.max(B.lastSent||0,O.lastSent||0);
  var ra=Math.max(B.readyAt||0,O.readyAt||0);if(ra)m.readyAt=ra;
  m.served=(m.servedAt||m.lastSent)?m.servedAt>m.lastSent:!!(B.served||O.served);
  m.u=Math.max(a.u||0,b.u||0);return m;}

var _sv=save;
S.tabs.forEach(function(t){lids(t);if(!t.u){t.u=t.paid||t.start||1;if(live(t))dirty[t.id]=1;}snap[t.id]=js(t);});
_sv();pd();
save=function(){stamp();_sv();clearTimeout(tm);tm=setTimeout(tick,400);};

function refresh(){var rt=ls.getItem('qs_rt');if(!rt)return Promise.resolve(false);
  return fetch(U+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:K,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:rt})})
  .then(function(r){return r.json();}).then(function(d){if(!d.access_token)return false;acct.token=d.access_token;if(d.refresh_token)ls.setItem('qs_rt',d.refresh_token);try{ls.setItem('qs_acct',JSON.stringify(acct));}catch(e){}return true;}).catch(function(){return false;});}
function rpc(fn,args,again){var tk=acct&&acct.token;
  return fetch(U+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:K,Authorization:'Bearer '+(tk||K),'Content-Type':'application/json'},body:JSON.stringify(args)})
  .then(function(r){
    if(r.status===401&&tk&&!again)return refresh().then(function(ok){if(ok)return rpc(fn,args,1);throw new Error('401');});
    if(!r.ok)throw new Error(String(r.status));
    return r.text().then(function(x){try{return JSON.parse(x);}catch(e){return null;}});});}

function pull(){
  return rpc('pp_orders_pull',{p_rid:rid(),p_pin:pin(),p_since:cur}).then(function(rows){
    rows=rows||[];if(!rows.length)return;var changed=0,loud=0;
    rows.forEach(function(r){var d=r.data;if(!d||!d.id)return;lids(d);
      var i=-1;S.tabs.forEach(function(t,k){if(t.id===d.id)i=k;});
      var before=i<0?'none':QS.stage(S.tabs[i]),m=i<0?d:merge(S.tabs[i],d);
      if(i>=0&&js(m)===js(S.tabs[i])){snap[d.id]=js(m);return;}
      if(i<0)S.tabs.push(m);else S.tabs[i]=m;
      snap[d.id]=js(m);changed++;
      if(js(m)!==js(d)){dirty[d.id]=1;}
      var after=QS.stage(m);
      if((after==='ready'&&before!=='ready')||(after==='preparing'&&before!=='preparing'&&view.name==='kitchen'))loud=1;});
    cur=rows[rows.length-1].updated_at;ls.setItem('qs_cur',cur);
    if(changed){_sv();pd();needR=1;if(loud)QS.beep();}});}
function push(){
  var ids=Object.keys(dirty),rows=[];sj={};
  ids.forEach(function(i){var t=tabById(i);if(t){rows.push(t);sj[i]=snap[i];}else delete dirty[i];});
  if(!rows.length)return Promise.resolve();
  return rpc('pp_orders_push',{p_rid:rid(),p_pin:pin(),p_rows:rows}).then(function(){
    Object.keys(sj).forEach(function(i){if(snap[i]===sj[i])delete dirty[i];});pd();});}

function badge(){var b=document.getElementById('qsb');
  if(!b){b=document.createElement('div');b.id='qsb';b.style.cssText='position:fixed;left:10px;bottom:60px;z-index:60;font:700 11px system-ui;padding:3px 9px;border-radius:12px;background:#fff;border:1px solid #d0d8ee';document.body.appendChild(b);}
  var on=S.kit&&rid(),M={ok:['● Synced','#1a9e5f'],off:['● Offline, will retry','#d98a00'],login:['● Sign out and in again to sync','#d03a3a'],sql:['● Run sync.sql in Supabase','#d03a3a']}[state||'off'];
  b.style.display=on?'':'none';b.textContent=M[0];b.style.color=M[1];}
function rr(){var v=view.name,ae=(document.activeElement||{}).tagName||'';
  if(needR&&!view.newBill&&!/INPUT|TEXTAREA|SELECT/.test(ae)&&/^(orders|kitchen|home|bill)$/.test(v)){needR=0;render();}}
function tick(){
  if(busy||!S.kit||!rid()){badge();return;}
  if(!navigator.onLine){state='off';badge();return;}
  if(acct.role==='cashier'&&!pin()){state='login';badge();return;}
  busy=1;
  pull().then(push).then(function(){state='ok';},function(e){var c=e&&e.message;state=(c==='401'||c==='400'||c==='403')?'login':c==='404'?'sql':'off';}).then(function(){busy=0;badge();rr();});}

var _f=window.fetch;window.fetch=function(u){var p=_f.apply(this,arguments);
  try{if(String(u).indexOf('grant_type=password')>-1)p.then(function(r){return r.clone().json();}).then(function(d){if(d&&d.refresh_token)ls.setItem('qs_rt',d.refresh_token);}).catch(function(){});}catch(e){}return p;};
document.addEventListener('click',function(e){var el=e.target;
  while(el&&el!==document.body&&!(el.getAttribute&&el.getAttribute('data-act')))el=el.parentNode;
  if(el&&el.getAttribute&&el.getAttribute('data-act')==='doCashierLogin'){var pdot=document.getElementById('pin-dots');if(pdot)ls.setItem('qs_pin',pdot.getAttribute('data-pin')||'');}},true);
window.addEventListener('online',tick);document.addEventListener('visibilitychange',tick);
QS.merge=merge;
setInterval(function(){tick();rr();},3000);setTimeout(tick,500);
})();
