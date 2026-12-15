// ---------- campus chat: one open channel for everyone on this server, in any mode ----------
// Explore, Survival, Creative, the sports and the title screen all see it. Once you join a room, Room, Nearby and
// Party ride along as extra channels in the same box (Tab switches). Enter opens it, Esc closes it, /name Foo renames you.
// It needs the Python server (/campus); on a static host it gives up quietly after a few tries.
const campusChat=(()=>{
 const box=document.createElement('div');box.id='cc';
 box.innerHTML='<div id="ccLog" role="log" aria-live="polite"></div><form id="ccBar" autocomplete="off"><select id="ccCh" aria-label="Channel"><option>Campus</option></select><input id="ccIn" maxlength="180" aria-label="Chat message" enterkeyhint="send"></form><button id="ccBtn" type="button" aria-label="Open chat">Chat</button>';
 document.body.appendChild(box);
 const log=$('ccLog'),bar=$('ccBar'),input=$('ccIn'),ch=$('ccCh');
 let ws=null,state='off',tries=0,online=0,open=false,wasLocked=false;
 function add(name,text,tag,sys){
  const d=document.createElement('div');if(sys)d.className='sys';
  if(tag){const i=document.createElement('i');i.textContent=tag;i.dataset.ch=tag;d.append(i)}
  if(name){const b=document.createElement('b');b.textContent=name;d.append(b,' ')}
  d.append(text);log.append(d);while(log.children.length>60)log.firstChild.remove();log.scrollTop=log.scrollHeight;
  setTimeout(()=>d.classList.add('old'),15000)}
 function hint(){input.placeholder=state==='on'?`Campus · ${online} online · Enter sends · Tab channel · Esc closes`:'Campus chat needs the game server'}
 function connect(){
  if(ws||!/^https?:$/.test(location.protocol))return;state='connecting';
  const s=ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/campus');
  s.onopen=()=>{state='on';tries=0;const n=(preference('nick')||'').trim();if(n)s.send(JSON.stringify({op:'name',name:n}));hint()};
  s.onmessage=e=>{let d;try{d=JSON.parse(e.data)}catch{return}
   if(d.t==='hist'){online=d.n;log.replaceChildren();for(const l of d.lines)add(l.name,l.text);for(const x of log.children)x.classList.add('old')}
   else if(d.t==='msg')add(d.name,d.text);
   else if(d.t==='online')online=d.n;
   else if(d.t==='name')add('','Your campus name is '+d.name,'',true);
   else if(d.t==='err')add('',d.text,'',true);
   hint()};
  // a server that dropped keeps being retried; a host with no /campus is left alone after three tries
  s.onclose=()=>{ws=null;const was=state;state='off';hint();if(was==='on'||++tries<3)setTimeout(connect,Math.min(60000,2000*2**tries))}}
 function channels(){
  const want=['Campus',...(myId?['Room','Nearby','Party']:[])];
  if([...ch.options].map(o=>o.value).join()!==want.join()){const v=ch.value;ch.replaceChildren(...want.map(w=>new Option(w)));ch.value=want.includes(v)?v:'Campus'}
  ch.hidden=want.length<2}
 const can=()=>ready&&!game&&!tour&&!lkClient.active&&!club.open&&!kp.opened()&&!(SV.on&&SV.ui())&&!document.body.classList.contains('clean');
 function show(){
  if(open||!can())return;open=true;document.body.classList.add('chatting');channels();hint();
  wasLocked=locked;if(locked)document.exitPointerLock();for(const k in keys)keys[k]=false;
  input.focus();log.scrollTop=log.scrollHeight;if(!ws)connect()}
 function hide(relock){
  if(!open)return;open=false;document.body.classList.remove('chatting');input.blur();
  if(relock&&wasLocked&&!isTouch&&started)canvas.requestPointerLock()}
 bar.onsubmit=e=>{e.preventDefault();const text=input.value.trim();input.value='';
  if(text.startsWith('/name ')){const n=text.slice(6).trim().slice(0,16);remember('nick',n);if($('nick'))$('nick').value=n;
   if(ws?.readyState===1)ws.send(JSON.stringify({op:'name',name:n}));else add('','Saved. It applies when campus chat connects.','',true)}
  else if(text){const c=ch.value;
   if(c==='Campus'){if(ws?.readyState===1)ws.send(JSON.stringify({op:'say',text}));else{add('','Campus chat is offline. It needs the game server.','',true);connect()}}
   else post('chat',{text,ch:c})}
  hide(true)};
 ch.onchange=()=>input.focus();
 input.addEventListener('blur',()=>setTimeout(()=>{if(open&&document.activeElement!==input&&document.activeElement!==ch)hide(false)},0));
 $('ccBtn').onclick=()=>open?hide(false):show();
 // capture phase, ahead of the survival layer: Enter opens; while typing no key reaches the game
 addEventListener('keydown',e=>{
  if(open){
   if(e.target!==input&&e.target!==ch)return;
   if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();hide(true);return}
   if(e.code==='Tab'){e.preventDefault();e.stopImmediatePropagation();if(ch.options.length>1)ch.selectedIndex=(ch.selectedIndex+1)%ch.options.length;input.focus();return}
   e.stopImmediatePropagation();return}
  if(e.code!=='Enter'&&e.code!=='NumpadEnter'||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
  const t=e.target.tagName;if(t==='INPUT'||t==='TEXTAREA'||t==='SELECT'||t==='BUTTON')return;
  if(!can())return;e.preventDefault();e.stopImmediatePropagation();show()},true);
 connect();
 return{get open(){return open},show,hide,room(d){add(d.name,d.text,d.ch)}};
})();
