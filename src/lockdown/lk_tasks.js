
// ---------- Lockdown: task minigames ----------
// Each minigame draws into the task window and calls done() once solved. They are short (3-8 seconds),
// readable on a phone, and work with mouse, touch or keyboard.
const LK_GAMES={};
function lkEl(tag,cls,parent,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;if(parent)parent.appendChild(e);return e}
const lkR=(n)=>Math.floor(Math.random()*n);
const lkShuf=a=>{for(let i=a.length-1;i>0;i--){const j=lkR(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};

LK_GAMES.wires=(box,done)=>{const cols=['#ff5a4e','#43b3ff','#ffd23f','#b78aff'],right=lkShuf([0,1,2,3]);
 const cv=lkEl('canvas','lkg-cv',box);cv.width=420;cv.height=300;const x=cv.getContext('2d');const L=[],R=[],links={};let drag=null,mouse=null;
 for(let i=0;i<4;i++){L.push({x:40,y:50+i*66,c:i});R.push({x:380,y:50+right.indexOf(i)*66,c:i})}
 const pos=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*cv.width/r.width,y:(e.clientY-r.top)*cv.height/r.height}};
 const draw=()=>{x.fillStyle='#1b2028';x.fillRect(0,0,420,300);x.fillStyle='#2a313c';x.fillRect(0,0,70,300);x.fillRect(350,0,70,300);
  for(const s of[...L,...R]){x.fillStyle='#0d0f13';x.fillRect(s.x-16,s.y-14,32,28);x.fillStyle=cols[s.c];x.fillRect(s.x-12,s.y-10,24,20)}
  x.lineWidth=12;x.lineCap='round';for(const[i,j]of Object.entries(links)){x.strokeStyle=cols[i];x.beginPath();x.moveTo(L[i].x,L[i].y);x.lineTo(R[j].x,R[j].y);x.stroke()}
  if(drag!==null&&mouse){x.strokeStyle=cols[drag];x.beginPath();x.moveTo(L[drag].x,L[drag].y);x.lineTo(mouse.x,mouse.y);x.stroke()}};
 cv.onpointerdown=e=>{const p=pos(e);const i=L.findIndex(s=>Math.hypot(s.x-p.x,s.y-p.y)<30);if(i>=0){drag=i;delete links[i];cv.setPointerCapture(e.pointerId)}draw()};
 cv.onpointermove=e=>{mouse=pos(e);if(drag!==null)draw()};
 cv.onpointerup=e=>{const p=pos(e);if(drag!==null){const j=R.findIndex(s=>Math.hypot(s.x-p.x,s.y-p.y)<36);if(j>=0&&R[j].c===drag){links[drag]=j;lkSnd('click')}else if(j>=0)lkSnd('bad')}
  drag=null;draw();if(Object.keys(links).length===4)setTimeout(done,250)};
 lkEl('p','lkg-hint',box,'Drag each port on the left to the matching colour.');draw()};

LK_GAMES.simon=(box,done)=>{const grid=lkEl('div','lkg-pads',box),pads=[];const seq=[],len=4;let input=[],busy=true;
 for(let i=0;i<9;i++){const b=lkEl('button','lkg-pad',grid);b.onclick=()=>press(i);pads.push(b)}
 const info=lkEl('p','lkg-hint',box,'Watch the lights, then repeat them.');
 const flash=(i,ms=320)=>{pads[i].classList.add('on');lkSnd('blip',i);setTimeout(()=>pads[i].classList.remove('on'),ms)};
 const play=()=>{busy=true;input=[];seq.forEach((v,k)=>setTimeout(()=>flash(v),500+k*520));setTimeout(()=>busy=false,500+seq.length*520)};
 const round=()=>{seq.push(lkR(9));info.textContent=`Stage ${seq.length} of ${len}`;play()};
 function press(i){if(busy)return;flash(i,160);input.push(i);const k=input.length-1;
  if(input[k]!==seq[k]){lkSnd('bad');info.textContent='Wrong, watch again';setTimeout(play,600);return}
  if(input.length===seq.length){if(seq.length>=len){busy=true;setTimeout(done,300)}else setTimeout(round,500)}}
 round()};

LK_GAMES.debug=(box,done,t)=>{const bugs=[
  [['for (let i = 0; i < n; i++) {','  total += marks[i];','}','return total / n;'],-1,'average'],
  [['int fact(int n) {','  if (n == 0) return 1;','  return n * fact(n);','}'],2],
  [['def is_even(x):','    return x % 2 == 1'],1],
  [['while (lo <= hi) {','  mid = (lo + hi) / 2;','  if (a[mid] < key) lo = mid;','  else hi = mid - 1;','}'],2],
  [['users = []','for u in rows:','    users.append(u)','print(len(user))'],3],
  [['if (password = "admin") {','  grant();','}'],0]].filter(b=>b[1]>=0);
 const [lines,bad]=bugs[lkR(bugs.length)];
 lkEl('p','lkg-hint',box,'One line breaks the build. Tap it.');const pre=lkEl('div','lkg-code',box);
 lines.forEach((l,i)=>{const b=lkEl('button','lkg-line',pre);b.textContent=(i+1)+'  '+l;b.onclick=()=>{if(i===bad){b.classList.add('ok');lkSnd('click');setTimeout(done,350)}else{b.classList.add('no');lkSnd('bad');setTimeout(()=>b.classList.remove('no'),400)}}})};

function lkProgress(box,done,label,secs){const bar=lkEl('div','lkg-bar',box),fill=lkEl('div','',bar),txt=lkEl('p','lkg-hint',box,label);
 const btn=lkEl('button','lkg-go',box,'Start');let t0=0,raf=0;
 btn.onclick=()=>{btn.disabled=true;t0=performance.now();const f=()=>{const k=Math.min(1,(performance.now()-t0)/(secs*1000));fill.style.width=(k*100)+'%';txt.textContent=`${label} · ${Math.round(k*100)}%`;
  if(k>=1){setTimeout(done,250);return}raf=requestAnimationFrame(f)};f()};
 return()=>cancelAnimationFrame(raf)}
LK_GAMES.download=(box,done)=>lkProgress(box,done,'Downloading',4.5);
LK_GAMES.upload=(box,done)=>lkProgress(box,done,'Uploading',4.5);

LK_GAMES.fill=(box,done)=>{const wrap=lkEl('div','lkg-tankwrap',box),tank=lkEl('div','lkg-tank',wrap),water=lkEl('div','lkg-water',tank),band=lkEl('div','lkg-band',tank);
 const lo=55+lkR(20),hi=lo+14;band.style.bottom=lo+'%';band.style.height=(hi-lo)+'%';let lvl=0,hold=false,raf;
 const btn=lkEl('button','lkg-go',box,'Hold to fill');const info=lkEl('p','lkg-hint',box,'Release inside the marked band.');
 const tick=()=>{if(hold){lvl=Math.min(100,lvl+.9);water.style.height=lvl+'%'}raf=requestAnimationFrame(tick)};tick();
 const up=()=>{if(!hold)return;hold=false;if(lvl>=lo&&lvl<=hi){cancelAnimationFrame(raf);lkSnd('click');setTimeout(done,250)}else{lkSnd('bad');info.textContent=lvl>hi?'Overflowed. Try again.':'Not enough. Keep going.';if(lvl>hi){lvl=0;water.style.height='0%'}}};
 btn.onpointerdown=e=>{hold=true;btn.setPointerCapture(e.pointerId)};btn.onpointerup=up;btn.onpointercancel=up;
 return()=>cancelAnimationFrame(raf)};

LK_GAMES.sort=(box,done)=>{const n=6,vals=lkShuf([...Array(n)].map((_,i)=>i+1)),row=lkEl('div','lkg-row',box);let next=1;
 lkEl('p','lkg-hint',box,'Tap the files from 1 to 6.');
 vals.forEach(v=>{const b=lkEl('button','lkg-file',row,String(v));b.onclick=()=>{if(v===next){b.classList.add('ok');b.disabled=true;next++;lkSnd('click');if(next>n)setTimeout(done,250)}else{lkSnd('bad');b.classList.add('no');setTimeout(()=>b.classList.remove('no'),300)}}})};

LK_GAMES.dial=(box,done)=>{const cv=lkEl('canvas','lkg-cv',box);cv.width=300;cv.height=300;const x=cv.getContext('2d');
 const target=lkR(360);let ang=(target+120+lkR(120))%360,drag=false,ok=false;
 const draw=()=>{x.fillStyle='#1b2028';x.fillRect(0,0,300,300);x.strokeStyle='#3b4452';x.lineWidth=18;x.beginPath();x.arc(150,150,110,0,7);x.stroke();
  const tr=target*Math.PI/180;x.strokeStyle='#ffd23f';x.lineWidth=18;x.beginPath();x.arc(150,150,110,tr-.12,tr+.12);x.stroke();
  const a=ang*Math.PI/180;x.fillStyle='#d9dde3';x.beginPath();x.arc(150,150,80,0,7);x.fill();x.strokeStyle='#14171a';x.lineWidth=10;x.beginPath();x.moveTo(150,150);x.lineTo(150+Math.cos(a)*100,150+Math.sin(a)*100);x.stroke()};
 const set=e=>{const r=cv.getBoundingClientRect();ang=(Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)*180/Math.PI+360)%360;draw()};
 cv.onpointerdown=e=>{drag=true;cv.setPointerCapture(e.pointerId);set(e)};cv.onpointermove=e=>{if(drag)set(e)};
 cv.onpointerup=()=>{drag=false;const d=Math.abs(((ang-target+540)%360)-180);if(d<8&&!ok){ok=true;lkSnd('click');setTimeout(done,250)}};
 lkEl('p','lkg-hint',box,'Turn the dial to the yellow mark.');draw()};

LK_GAMES.wipe=(box,done)=>{const cv=lkEl('canvas','lkg-cv',box);cv.width=420;cv.height=260;const x=cv.getContext('2d');
 x.fillStyle='#f4f4ef';x.fillRect(0,0,420,260);const dirt=document.createElement('canvas');dirt.width=42;dirt.height=26;const d=dirt.getContext('2d');
 for(let i=0;i<42;i++)for(let j=0;j<26;j++)if(Math.random()<.55){d.fillStyle=['#7d8794','#5b6573','#9aa3ad'][lkR(3)];d.fillRect(i,j,1,1)}
 const draw=()=>{x.fillStyle='#f4f4ef';x.fillRect(0,0,420,260);x.imageSmoothingEnabled=false;x.drawImage(dirt,0,0,420,260)};
 let down=false,done1=false;
 const rub=e=>{const r=cv.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*42,py=(e.clientY-r.top)/r.height*26;d.clearRect(px-2.5,py-2.5,5,5);draw();
  const data=d.getImageData(0,0,42,26).data;let left=0;for(let i=3;i<data.length;i+=4)if(data[i])left++;if(left<40&&!done1){done1=true;lkSnd('click');setTimeout(done,250)}};
 cv.onpointerdown=e=>{down=true;cv.setPointerCapture(e.pointerId);rub(e)};cv.onpointermove=e=>{if(down)rub(e)};cv.onpointerup=()=>down=false;
 lkEl('p','lkg-hint',box,'Scrub until it is clean.');draw()};

LK_GAMES.switches=(box,done)=>{const n=6,want=[...Array(n)].map(()=>Math.random()<.5),have=want.map(v=>Math.random()<.5?v:!v);if(have.every((v,i)=>v===want[i]))have[0]=!have[0];
 const top=lkEl('div','lkg-row',box),row=lkEl('div','lkg-row',box);lkEl('p','lkg-hint',box,'Flip the switches to match the lights.');
 want.forEach(v=>lkEl('span','lkg-led'+(v?' on':''),top));
 have.forEach((v,i)=>{const b=lkEl('button','lkg-sw'+(v?' on':''),row);b.onclick=()=>{have[i]=!have[i];b.classList.toggle('on',have[i]);lkSnd('click');if(have.every((v,k)=>v===want[k]))setTimeout(done,300)}})};

LK_GAMES.keypad=(box,done)=>{const code=[...Array(5)].map(()=>lkR(10)).join('');const show=lkEl('div','lkg-code-show',box,code);const inp=lkEl('div','lkg-entry',box,'');
 const pad=lkEl('div','lkg-keys',box);let entry='';lkEl('p','lkg-hint',box,'Memorise the code, then type it.');setTimeout(()=>{show.textContent='• • • • •'},1800);
 const press=k=>{if(k==='C'){entry='';inp.textContent='';return}entry+=k;inp.textContent=entry;lkSnd('blip',+k%9);
  if(entry.length===5){if(entry===code){setTimeout(done,250)}else{lkSnd('bad');show.textContent=code;setTimeout(()=>{show.textContent='• • • • •'},1500);entry='';setTimeout(()=>inp.textContent='',300)}}};
 for(const k of['1','2','3','4','5','6','7','8','9','C','0']){const b=lkEl('button','',pad,k);b.onclick=()=>press(k)}
 const kd=e=>{if(/^\d$/.test(e.key))press(e.key);if(e.key==='Backspace')press('C')};addEventListener('keydown',kd);return()=>removeEventListener('keydown',kd)};

LK_GAMES.swipe=(box,done)=>{const track=lkEl('div','lkg-track',box),card=lkEl('div','lkg-card',track,'ID');const info=lkEl('p','lkg-hint',box,'Swipe the card across. Not too fast, not too slow.');
 let start=0,x0=0,drag=false;
 card.onpointerdown=e=>{drag=true;start=performance.now();x0=e.clientX;card.setPointerCapture(e.pointerId);card.style.transition='none'};
 card.onpointermove=e=>{if(!drag)return;const w=track.clientWidth-card.clientWidth;card.style.transform=`translateX(${Math.max(0,Math.min(w,e.clientX-x0))}px)`};
 card.onpointerup=e=>{if(!drag)return;drag=false;const w=track.clientWidth-card.clientWidth,dx=e.clientX-x0,ms=performance.now()-start;
  card.style.transition='transform .25s';card.style.transform='';
  if(dx<w*.92){info.textContent='Swipe all the way across.';lkSnd('bad');return}
  if(ms<350){info.textContent='Too fast. Try again.';lkSnd('bad');return}if(ms>1300){info.textContent='Too slow. Try again.';lkSnd('bad');return}
  info.textContent='Accepted';lkSnd('click');setTimeout(done,300)}};

// sabotage repairs
LK_GAMES.lights=(box,done)=>LK_GAMES.switches(box,done);
