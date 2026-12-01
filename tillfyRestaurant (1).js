/* Tillfy Restaurant: Takeaway + Dine-in order flow. Works when Kitchen Mode is ticked in Settings. */
(function(){
var NAVY='#1a2347',OR='#e8830a',BL='#2a5aa8',bf='all';
function isTake(t){return t&&t.type==='takeaway';}
function nextNo(){var d=new Date().toDateString(),m=100;S.tabs.forEach(function(t){if(isTake(t)&&t.num>m&&new Date(t.start).toDateString()===d)m=t.num;});return m+1;}
function peekNo(){return nextNo();}
function stage(t){if(t.status==='void')return 'void';var s=0,p=0;t.lines.forEach(function(l){if(l.ktchn){s++;if(!l.rdy)p++;}});return !s?'taking':p?'preparing':t.served?'served':'ready';}
function since(t){var m=0;t.lines.forEach(function(l){if(l.ktchn&&!l.rdy){var s=l.sentAt||t.start;if(!m||s<m)m=s;}});return m;}
function cnt(t){return t.lines.reduce(function(a,l){return a+(l.qty||0);},0);}
function fmt(ms){var s=Math.max(0,Math.floor(ms/1000)),m=Math.floor(s/60);s%=60;return (m<10?'0':'')+m+':'+(s<10?'0':'')+s;}
function col(ms){var m=ms/60000;return m<10?'#1a9e5f':m<15?'#d98a00':'#d03a3a';}
function tmr(s,fs){var ms=Date.now()-s;return '<span class="tmr" data-s="'+s+'" style="background:'+col(ms)+';color:#fff;border-radius:8px;padding:3px 9px;font-size:'+(fs||13)+'px;font-weight:900">'+fmt(ms)+'</span>';}
function badge(t){var k=isTake(t);return '<span style="background:'+(k?OR:BL)+';color:#fff;border-radius:6px;padding:3px 8px;font-size:10px;font-weight:900;letter-spacing:.8px">'+(k?'TAKEAWAY':'DINE-IN')+'</span>';}
function pill(t,nb){var s=stage(t),k=isTake(t),L={taking:['Taking order','#d98a00'],preparing:['Preparing',BL],ready:['Ready','#1a9e5f'],served:[k?'Collected':'Served','#6b7599'],'void':['Void','#d03a3a']}[s];
  return (nb?'':badge(t)+' ')+'<span style="background:'+L[1]+'1f;color:'+L[1]+';border:1px solid '+L[1]+';border-radius:6px;padding:3px 8px;font-size:12px;font-weight:700">'+L[0]+'</span>';}
function beep(){try{var C=window.AudioContext||window.webkitAudioContext;if(!C)return;var c=beep.c||(beep.c=new C());if(c.state==='suspended')c.resume();[[880,0],[1175,.22]].forEach(function(p){var o=c.createOscillator(),g=c.createGain();o.frequency.value=p[0];g.gain.value=.18;o.connect(g);g.connect(c.destination);o.start(c.currentTime+p[1]);o.stop(c.currentTime+p[1]+.18);});}catch(e){}}
function sec(t,n){return '<div style="font-size:11px;font-weight:800;letter-spacing:1.5px;color:var(--mute);text-transform:uppercase;margin:6px 0 10px">'+t+' ('+n+')</div>';}
function row(t,paid){var k=isTake(t),nm=String(t.name||''),av=k?nm:((nm.match(/\d+/)||[nm.charAt(0)])[0]);
  return '<div data-act="openTab" data-id="'+t.id+'" style="background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:11px 14px;cursor:pointer;display:flex;align-items:center;gap:12px"><div style="min-width:40px;height:40px;border-radius:10px;background:'+(k?OR:BL)+';color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:13px;padding:0 6px">'+esc(av)+'</div><div style="flex:1;min-width:0"><div style="font-weight:900;text-transform:uppercase;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(nm)+'</div><div style="font-size:11px;color:var(--mute);margin-top:3px">'+(paid?tstr(t.paid||t.start)+(t.method?' · '+esc(t.method):''):pill(t,1))+'</div></div><div style="font-weight:900;color:var(--g)">'+money(tabTotal(t))+'</div></div>';}
function readyCard(t){var k=isTake(t);
  return '<div class="pulse" data-act="openTab" data-id="'+t.id+'" style="background:#e8faf1;border:2.5px solid #27c17a;border-radius:14px;padding:14px;cursor:pointer;display:flex;flex-direction:column;gap:8px"><div style="display:flex;justify-content:space-between;align-items:center">'+badge(t)+'<span style="font-size:11px;font-weight:900;color:#1a9e5f;letter-spacing:1px">READY</span></div><div style="font-size:36px;font-weight:900;line-height:1;text-transform:uppercase">'+esc(t.name)+'</div>'+(t.note?'<div style="font-size:14px;font-weight:700">🏷 '+esc(t.note)+'</div>':'')+'<div style="font-size:12px;color:var(--mute)">'+cnt(t)+' item'+(cnt(t)===1?'':'s')+'</div><button class="btn g big full" data-act="serve" data-id="'+t.id+'" style="font-size:16px">✓ '+(k?'COLLECTED':'SERVED')+'</button></div>';}
function prepCard(t){var k=isTake(t);
  return '<div data-act="openTab" data-id="'+t.id+'" style="background:var(--bg);border:1.5px solid var(--line);border-left:6px solid '+(k?OR:BL)+';border-radius:12px;padding:12px;cursor:pointer"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px">'+badge(t)+tmr(since(t))+'</div><div style="font-size:26px;font-weight:900;margin-top:8px;text-transform:uppercase">'+esc(t.name)+'</div>'+(t.note?'<div style="font-size:12px;font-weight:700;margin-top:2px">🏷 '+esc(t.note)+'</div>':'')+'<div style="font-size:12px;color:var(--mute);margin-top:4px">'+cnt(t)+' item'+(cnt(t)===1?'':'s')+'</div></div>';}
function board(){
  var now=Date.now(),R=[],P=[],O=[],D=[],rev=0;
  S.tabs.forEach(function(t){if(t.status==='void')return;var s=stage(t);
    if(s==='ready')R.push(t);else if(s==='preparing')P.push(t);else if(t.status==='open')O.push(t);
    if(t.status==='paid'&&sameDay(t.paid||t.start,now)){D.push(t);rev+=tabTotal(t);}});
  var old=0;P.forEach(function(t){var w=since(t);if(w&&(!old||w<old))old=w;});
  var c={all:R.length+P.length+O.length,take:0,tbl:0};R.concat(P,O).forEach(function(t){c[isTake(t)?'take':'tbl']++;});
  function f(t){return bf==='all'||(bf==='take'?isTake(t):!isTake(t));}
  R=R.filter(f).sort(function(a,b){return (a.readyAt||a.start)-(b.readyAt||b.start);});
  P=P.filter(f).sort(function(a,b){return since(a)-since(b);});
  O=O.filter(f).sort(function(a,b){return a.start-b.start;});
  D=D.filter(f).sort(function(a,b){return b.paid-a.paid;}).slice(0,30);
  var tile=function(l,v){return '<div style="background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px"><div style="font-size:10px;font-weight:700;letter-spacing:1px;color:var(--mute);text-transform:uppercase;margin-bottom:4px">'+l+'</div>'+v+'</div>';};
  var h='<div class="ordwrap" style="display:flex;flex-direction:column;height:100%;overflow:hidden"><div style="flex-shrink:0;padding-bottom:10px"><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">'
   +tile('Preparing','<div style="font-size:22px;font-weight:900">'+P.length+'</div>')
   +tile('Oldest wait',old?'<span class="tmr" data-t="1" data-s="'+old+'" style="font-size:22px;font-weight:900;color:'+col(now-old)+'">'+fmt(now-old)+'</span>':'<div style="font-size:22px;font-weight:900;color:var(--mute)">—</div>')
   +tile('Today','<div style="font-size:18px;font-weight:900;color:var(--g)">'+money(rev)+'</div>')+'</div>'
   +'<div style="display:flex;gap:8px;margin-top:10px">'+[['all','All',c.all],['take','Takeaway',c.take],['tbl','Dine-in',c.tbl]].map(function(x){return '<button class="chip'+(bf===x[0]?' on':'')+'" data-act="bfil" data-v="'+x[0]+'">'+x[1]+' ('+x[2]+')</button>';}).join('')+'</div></div>'
   +'<div style="flex:1;overflow-y:auto;min-height:0;padding-bottom:90px">';
  if(R.length)h+=sec('Ready',R.length)+'<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px;margin-bottom:16px">'+R.map(readyCard).join('')+'</div>';
  if(P.length)h+=sec('Preparing',P.length)+'<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-bottom:16px">'+P.map(prepCard).join('')+'</div>';
  if(O.length)h+=sec('Open bills',O.length)+'<div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px">'+O.map(function(t){return row(t,0);}).join('')+'</div>';
  if(D.length)h+=sec('Paid today',D.length)+'<div style="display:flex;flex-direction:column;gap:8px">'+D.map(function(t){return row(t,1);}).join('')+'</div>';
  if(!R.length&&!P.length&&!O.length&&!D.length)h+='<div style="text-align:center;padding:60px 20px;color:var(--mute)"><div style="font-size:50px">🧾</div><div style="font-size:16px;font-weight:700;color:var(--ink);margin-top:8px">No orders yet</div><div style="font-size:13px;margin-top:4px">Tap <b>+ New Order</b> to start.</div></div>';
  h+='</div><div style="position:fixed;bottom:72px;right:20px;z-index:50"><button data-act="newTab" style="background:linear-gradient(135deg,#1a2347,#2a3a6e);color:#fff;border:none;border-radius:50px;padding:14px 24px;font-size:15px;font-weight:800;box-shadow:0 4px 20px rgba(26,35,71,.4);cursor:pointer">+ New Order</button></div></div>';
  return h;}
function choice(){
  var tl=function(act,bg,fg,bd,t1,t2,x){return '<div data-act="'+act+'" style="background:'+bg+';color:'+fg+';border:2.5px solid '+bd+';border-radius:18px;padding:26px 20px;cursor:pointer;text-align:center;min-height:170px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px"><div style="font-size:28px;font-weight:900;letter-spacing:1px">'+t1+'</div><div style="font-size:13px;opacity:.8">'+t2+'</div>'+x+'</div>';};
  return '<div style="position:fixed;inset:0;z-index:999;display:flex;flex-direction:column;background:var(--bg)"><div style="background:'+NAVY+';padding:14px 20px;display:flex;align-items:center;gap:12px"><button data-act="closeNewBill" style="background:rgba(255,255,255,.12);border:none;width:36px;height:36px;border-radius:10px;color:#fff;font-size:18px;cursor:pointer">←</button><div style="font-size:17px;font-weight:900;color:#fff">New Order</div></div><div style="flex:1;overflow-y:auto;padding:20px;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;align-content:center">'
   +tl('newTake',NAVY,'#fff',NAVY,'TAKEAWAY','Pay first · goes to kitchen','<div style="margin-top:6px;background:#27c17a;border-radius:8px;padding:4px 12px;font-size:13px;font-weight:900">Next #'+peekNo()+'</div>')
   +tl('nbType','#fff',NAVY,NAVY,'TABLE','Dine-in · pay at the end','')
     .replace('data-act="nbType"','data-act="nbType" data-v="table"')+'</div></div>';}
function kitchen(){
  if(!S.kit)return '<div class="ordwrap"><div class="alert">Tick Kitchen Mode in Settings to use the kitchen screen.</div></div>';
  var P=S.tabs.filter(function(t){return stage(t)==='preparing';}).sort(function(a,b){return since(a)-since(b);});
  var h='<div class="ordwrap"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px"><h1 style="margin:0">Kitchen</h1><div style="font-size:13px;font-weight:800;color:var(--mute)">'+P.length+' to make</div></div>';
  if(!P.length)return h+'<div style="text-align:center;padding:60px 0;color:var(--mute);font-size:15px">No orders waiting.</div></div>';
  h+='<div class="kt-grid" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr))">';
  P.forEach(function(t){var e=isTake(t)?OR:BL,add=t.lines.some(function(l){return l.ktchn&&l.rdy;});
    h+='<div class="kt-card" style="cursor:default;border-left:8px solid '+e+'"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div style="font-size:30px;font-weight:900;line-height:1;text-transform:uppercase">'+esc(t.name)+'</div>'+tmr(since(t),16)+'</div><div style="margin:8px 0">'+badge(t)+(add?' <span style="background:#d03a3a;color:#fff;border-radius:6px;padding:3px 8px;font-size:10px;font-weight:900">ADD-ON</span>':'')+'</div>';
    t.lines.filter(function(l){return l.ktchn&&!l.rdy;}).forEach(function(l){h+='<div style="display:flex;gap:10px;align-items:baseline;padding:6px 0;border-top:1px solid var(--line)"><span style="font-size:24px;font-weight:900;color:'+e+';min-width:40px">'+l.qty+'×</span><span style="font-size:18px;font-weight:800">'+esc(l.name)+'</span></div>';});
    h+='<button class="btn g big full" data-act="markReady" data-id="'+t.id+'" style="margin-top:12px;font-size:18px;padding:18px">✓ READY</button></div>';});
  return h+'</div></div>';}

var _nbo=vNewBillOverlay;vNewBillOverlay=function(){return (S.kit&&!view.nbType)?choice():_nbo();};
var _vo=vOrders;vOrders=function(){return (S.kit&&!view.newBill)?board():_vo();};
vKitchen=kitchen;
var _sp=stagePill;stagePill=function(t){return S.kit?pill(t):_sp(t);};
var _vb=vBill;vBill=function(){var h=_vb(),t=tabById(view.id);
  if(S.kit&&t&&isTake(t)){h=h.replace(/<button class="btn sec" style="flex:1;font-size:12px" data-act="sendKitchen">Send Kitchen<\/button>/,'').replace('<div class="mcat-row">','<input maxlength="40" value="'+esc(t.note||'')+'" placeholder="Customer note (e.g. red cap), optional" oninput="var b=tabById(view.id);if(b){b.note=this.value;save();}" style="margin-bottom:10px"><div class="mcat-row">');}
  return h;};
var _vs=vSlip;vSlip=function(){var h=_vs(),t=tabById(view.id);
  if(S.kit&&t&&isTake(t))h=h.replace('<div class="receipt">','<div class="receipt"><div style="text-align:center"><div style="font-size:11px;font-weight:700;letter-spacing:1px">TAKEAWAY ORDER</div><div style="font-size:42px;font-weight:900;line-height:1.1">'+esc(t.name)+'</div>'+(t.note?'<div>'+esc(t.note)+'</div>':'')+'</div>');
  return h;};
addToTab=function(tab,item){var l=null,i;
  for(i=0;i<tab.lines.length;i++)if(tab.lines[i].mid===item.id&&!(S.kit&&tab.lines[i].ktchn))l=tab.lines[i];
  if(!l){l={lid:uid(),mid:item.id,name:item.name,price:item.price,cost:item.cost==null?null:item.cost,qty:0,at:Date.now()};tab.lines.push(l);}
  l.qty++;if(!S.kit){tab.ready=false;tab.served=false;}
  var p=potFor(item);if(p)p.ev.push({k:'s',p:l.price,t:Date.now(),tab:tab.id,mid:item.id,i:eaid()});return p;};

document.addEventListener('click',function(e){
  if(!S.kit)return;
  var el=e.target,a;
  while(el&&el!==document.body){a=el.getAttribute&&el.getAttribute('data-act');if(a)break;el=el.parentNode;}
  if(!a)return;
  var id=el.getAttribute('data-id'),v=el.getAttribute('data-v'),t=tabById(id||view.id),stop=function(){e.stopPropagation();};
  if(a==='newTake'){stop();var n=nextNo(),nt={id:uid(),name:'#'+n,label:'#'+n,num:n,type:'takeaway',note:'',start:Date.now(),status:'open',lines:[],cust:null};S.tabs.push(nt);save();billCat='All';view.newBill=false;go('bill',nt.id);}
  else if(a==='nbType'){stop();view.nbType=v;render();}
  else if(a==='bfil'){stop();bf=v;render();}
  else if(a==='serve'&&t){stop();t.served=true;t.servedAt=Date.now();save();toast((isTake(t)?'Collected: ':'Served: ')+t.name);render();}
  else if(a==='markReady'&&t){stop();t.lines.forEach(function(l){if(l.ktchn)l.rdy=true;});t.readyAt=Date.now();save();beep();toast('Ready: '+t.name+' ✓');render();}
  else if(a==='sendKitchen'&&t){stop();var u=t.lines.filter(function(l){return !l.ktchn;});if(!u.length){toast('Nothing new to send.');return;}var n2=Date.now();u.forEach(function(l){l.ktchn=true;l.rdy=false;l.sentAt=n2;});t.served=false;t.lastSent=n2;save();toast('Sent to kitchen 🔥');go('orders');}
  else if(a==='payBill'&&t&&(!t.lines.length||tabTotal(t)<=0)){stop();toast('Add items before paying.');}
  else if(a==='confirmPay'&&t){var tot=tabTotal(t);
    if(!t.lines.length||tot<=0){stop();toast('Add items before paying.');return;}
    if((num(payAmt)||tot)<tot-0.001){stop();toast('Amount is less than the total.');return;}
    if(isTake(t)){var n3=Date.now();t.lines.forEach(function(l){if(!l.ktchn){l.ktchn=true;l.rdy=false;l.sentAt=n3;}});t.served=false;t.lastSent=n3;}}
  else if(a==='goOrders'&&view.name==='bill'&&t&&isTake(t)&&t.status==='open'&&!t.lines.length){t.status='void';save();}
},true);

function mk(id,ref,cls,html){if(document.getElementById(id))return;var r=document.getElementById(ref);if(!r)return;var d=document.createElement('div');d.id=id;if(cls)d.className=cls;d.setAttribute('onclick',"go('kitchen')");d.innerHTML=html;r.parentNode.insertBefore(d,r);}
var ic='<svg viewBox="0 0 24 24"><path d="M6 14a4 4 0 010-8 5 5 0 019.6-1A4.5 4.5 0 0118 14v6H6z"/><line x1="6" y1="17" x2="18" y2="17"/></svg>';
function nav(){
  var k=!!S.kit,v=view.name,ok=k&&acct&&(acct.uid||acct.rid);
  mk('n-kitchen','n-custs','',ic+'Kitchen');mk('sbn-kitchen','sbn-custs','sb-link',ic+'<span>Kitchen</span>');
  [['n-kitchen','on',''],['sbn-kitchen','sb-link on','sb-link']].forEach(function(x){var el=document.getElementById(x[0]);if(el){el.style.display=ok?'':'none';el.className=v==='kitchen'?x[1]:x[2];}});
  if(v==='kitchen')['n-orders','sbn-orders'].forEach(function(i){var el=document.getElementById(i);if(el)el.className=i==='n-orders'?'':'sb-link';});
  var s=document.querySelector('#sbn-orders span');if(s)s.textContent=k?'Orders':'Bills';
  var tt=document.getElementById('sb-topbar-title');if(tt&&v==='kitchen')tt.textContent='Kitchen';else if(tt&&k&&tt.textContent==='Bills')tt.textContent='Orders';
  var b=document.getElementById('sb-topbar-btn');if(b)b.textContent=k?'+ New Order':'+ New Bill';
  var o=document.querySelector('#dLinks [data-go="orders"]');if(k&&o&&!document.querySelector('#dLinks [data-go="kitchen"]'))o.insertAdjacentHTML('afterend','<div data-go="kitchen"'+(v==='kitchen'?' class="on"':'')+'>Kitchen</div>');}
var _r=render;render=function(){_r();try{nav();}catch(x){}};

S.tabs.forEach(function(t){(t.lines||[]).forEach(function(l){if(l.ktchn){if(!l.sentAt)l.sentAt=t.start||0;if(t.ready&&l.rdy===undefined)l.rdy=true;}});});
var st=document.createElement('style');st.textContent='@keyframes pg{0%,100%{box-shadow:0 0 0 0 rgba(39,193,122,.6)}50%{box-shadow:0 0 0 10px rgba(39,193,122,0)}}.pulse{animation:pg 1.4s infinite}';document.head.appendChild(st);
setInterval(function(){var n=Date.now();[].forEach.call(document.querySelectorAll('.tmr'),function(e){var m=n-(+e.getAttribute('data-s')),c=col(m);e.textContent=fmt(m);if(e.getAttribute('data-t'))e.style.color=c;else e.style.background=c;});},1000);
window.QS={stage:stage,beep:beep};
})();
