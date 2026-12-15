
// ---------- Lockdown: bots ----------
// Bots see only what a player in their shoes would see (line of sight, vision radius), remember who
// they saw where, and argue from that memory in meetings. Impostor bots hunt isolated students,
// avoid witnesses, vent away and lie with plausible alibis.
const LK_BOT_NAMES=['Aarav','Riya','Kabir','Ananya','Ishaan','Meera','Arjun','Diya','Rohan','Sneha','Vihaan','Tanvi','Dev','Priya','Nikhil','Aisha','Kunal','Pooja','Sahil','Neha','Yash','Trisha','Manav','Ritika'];
const LK_TASK_TIME={wires:5,simon:7,debug:5,download:6,upload:6,fill:4,sort:5,dial:4,wipe:4,switches:4,keypad:5,swipe:3};
function lkBrain(p){return p.brain||(p.brain={pairs:{},mode:'idle',path:null,goal:null,timer:0,think:0,seen:{},sus:{},witness:null,react:0,fake:null,after:0,lines:[],voteAt:0,claim:null,trail:[]})}

function lkBots(g,dt){
 for(const p of g.players){if(!p.bot||p.left)continue;const b=lkBrain(p);
  if(g.phase==='meeting'){lkBotMeetingTick(g,p,b);continue}
  if(g.phase!=='play'){p.moving=false;continue}
  b.think-=dt;if(b.think<=0){b.think=.25+g.rnd()*.1;lkPerceive(g,p,b);if(p.role==='impostor')lkThinkImp(g,p,b);else lkThinkStudent(g,p,b)}
  lkFollow(g,p,b,dt);
 }
}
// remember everyone in view, catch freezes and vents that happen in front of us
function lkPerceive(g,p,b){if(!p.alive)return;
 const room=g.M.nameAt(p.x,p.y);
 if(!b.trail.length||b.trail[b.trail.length-1].room!==room){b.trail.push({room,t:g.t});if(b.trail.length>8)b.trail.shift()}
 const vis=[];for(const q of g.players){if(q===p||!q.alive||q.left||q.vent>=0)continue;
  if(lkSees(g,p,q.x,q.y)){const r=g.M.nameAt(q.x,q.y);b.seen[q.id]={t:g.t,x:q.x,y:q.y,room:r};vis.push(q)}}
 // who was together: being last seen alone with a victim is the strongest lead
 for(let i=0;i<vis.length;i++)for(let j=i+1;j<vis.length;j++)if(lkDist(vis[i],vis[j])<5){b.pairs[vis[i].id+'|'+vis[j].id]=g.t;b.pairs[vis[j].id+'|'+vis[i].id]=g.t}
 for(const e of g.history){if(e.at<g.t-.6||e.seen?.[p.id])continue;
  if(e.t==='kill'&&e.k!==p.id&&lkSees(g,p,e.x,e.y)){(e.seen||(e.seen={}))[p.id]=1;if(p.role!=='impostor'){b.witness={who:e.k,what:'freeze',victim:e.v,room:g.M.nameAt(e.x,e.y),t:g.t};b.sus[e.k]=100}}
  if(e.t==='vent'&&!e.hop&&e.id!==p.id&&lkSees(g,p,e.x,e.y)){(e.seen||(e.seen={}))[p.id]=1;if(p.role!=='impostor'){b.witness=b.witness||{who:e.id,what:'vent',room:g.M.nameAt(e.x,e.y),t:g.t};b.sus[e.id]=100}}}
}
function lkGo(g,p,b,x,y,mode){const path=lkPath(g,p.x,p.y,x,y);b.path=path;b.goal={x,y};b.mode=mode;return!!path}
function lkFollow(g,p,b,dt){
 if(!b.path||!b.path.length){p.moving=false;return}
 const w=b.path[0],dx=w.x-p.x,dy=w.y-p.y,d=Math.hypot(dx,dy),step=LK.SPEED*dt;
 if(d<.12){b.path.shift();if(!b.path.length)p.moving=false;return}
 const k=Math.min(1,step/d);
 if(!p.alive){p.x+=dx*k;p.y+=dy*k}else if(!lkMove(g,p,dx*k,dy*k)){b.stuck=(b.stuck||0)+dt;if(b.stuck>1){b.stuck=0;b.path=null;lkUnstick(g,p)}}else b.stuck=0;
 p.dir=Math.atan2(dy,dx);p.moving=true}
const lkArrived=(p,b)=>!b.path||!b.path.length;
function lkNextItem(g,p){let best=null,bd=1e9;
 p.items.forEach((it,i)=>{const st=lkStation(g,it);if(!st)return;const d=Math.hypot(st.x-p.x,st.y-p.y)+g.rnd()*12;if(d<bd){bd=d;best=i}});return best}

function lkThinkStudent(g,p,b){const M=g.M;
 // a body in view: report it (after a human-like pause)
 if(p.alive){const body=g.bodies.find(o=>lkSees(g,p,o.x,o.y));
  if(body){if(!b.react){b.react=g.t+.5+g.rnd()*(1.4-g.cfg.botLevel*.4);
    // whoever is standing over the ice block when we walk in is the first suspect
    for(const q of g.players)if(q!==p&&q.alive&&q.vent<0&&lkDist(q,body)<2.6&&lkSees(g,p,q.x,q.y)){b.sus[q.id]=(b.sus[q.id]||0)+55;b.over={who:q.id,room:body.room}}}
   if(g.t>=b.react){if(lkDist(p,body)<=LK.REPORT-.3){b.react=0;b.found={victim:body.id,room:body.room,t:g.t};lkAct(g,p.id,{a:'report',body:body.id});return}
    if(b.mode!=='report')lkGo(g,p,b,body.x,body.y,'report')}
   return}
  b.react=0;
  // saw the impostor in the act, or sure from the evidence: run to the bell
  const sure=Object.values(b.sus).some(v=>v>=85);
  if((b.witness||sure&&g.rnd()<.4)&&g.emergencyCd<=0&&p.emergency>0&&!(g.sab&&g.sab.k==='meltdown')){
   if(Math.hypot(M.table.x-p.x,M.table.y-p.y)<=LK.TABLE-.3){lkAct(g,p.id,{a:'emergency'});return}
   if(b.mode!=='bell')lkGo(g,p,b,M.table.x,M.table.y+1.6,'bell');return}
  // sabotage response
  if(g.sab&&g.sab.k==='meltdown'){const cs=M.meltdown;let ci=0;
   const taken=cs.map(c=>g.players.some(q=>q!==p&&q.alive&&q.role==='student'&&q.brain&&q.brain.mode==='melt'&&q.brain.goal&&Math.hypot(q.brain.goal.x-c.x,q.brain.goal.y-c.y)<1));
   const dd=cs.map(c=>Math.hypot(c.x-p.x,c.y-p.y));ci=taken[0]&&!taken[1]?1:taken[1]&&!taken[0]?0:dd[0]<dd[1]?0:1;
   const c=cs[ci];if(Math.hypot(c.x-p.x,c.y-p.y)<LK.USE){p.hold=true;b.path=null;p.moving=false;b.mode='melt';b.goal={x:c.x,y:c.y};return}
   if(b.mode!=='melt'||!b.path)lkGo(g,p,b,c.x,c.y,'melt');return}
  p.hold=false;
  if(g.sab&&g.sab.k==='lights'&&Math.hypot(M.lights.x-p.x,M.lights.y-p.y)<30&&(b.mode==='lights'||g.rnd()<.25)){
   if(Math.hypot(M.lights.x-p.x,M.lights.y-p.y)<LK.USE){if(!b.fixAt)b.fixAt=g.t+2.5;if(g.t>=b.fixAt){b.fixAt=0;lkAct(g,p.id,{a:'fix'})}return}
   if(b.mode!=='lights')lkGo(g,p,b,M.lights.x,M.lights.y,'lights');return}
 }
 lkDoTasks(g,p,b,true)}

function lkDoTasks(g,p,b,real){
 if(b.mode==='task'){if(g.t>=b.timer){const it=p.items[b.item];
   if(real&&it)lkAct(g,p.id,{a:'task',item:b.item});else if(!real){b.fake=null}b.mode='idle'}return}
 if(b.mode==='walk'&&!lkArrived(p,b))return;
 if(b.mode==='walk'&&lkArrived(p,b)){const st=real?lkStation(g,p.items[b.item]||{steps:[],step:0}):b.fake;
  if(st&&Math.hypot(st.x-p.x,st.y-p.y)<LK.USE+.5){b.mode='task';b.timer=g.t+(LK_TASK_TIME[st.type]||4)*(.8+g.rnd()*.6);p.moving=false;p.dir=Math.atan2(st.y-p.y,st.x-p.x);return}
  b.mode='idle'}
 if(b.mode!=='idle'&&b.mode!=='report'&&b.mode!=='bell'&&b.mode!=='lights'&&b.mode!=='melt'&&b.mode!=='wander')return;
 if(b.mode==='wander'&&!lkArrived(p,b))return;
 if(real){const i=lkNextItem(g,p);
  if(i!==null){const st=lkStation(g,p.items[i]);b.item=i;if(lkGo(g,p,b,st.x,st.y,'walk'))return}}
 else{const st=g.M.tasks[Math.floor(g.rnd()*g.M.tasks.length)];b.fake=st;if(lkGo(g,p,b,st.x,st.y,'walk'))return}
 // nothing left: wander between rooms
 const r=g.M.rooms[Math.floor(g.rnd()*g.M.rooms.length)];lkGo(g,p,b,r.cx,r.cy,'wander');
}

function lkThinkImp(g,p,b){const M=g.M;
 if(!p.alive){p.moving=false;b.path=null;
  if(!g.sab&&g.sabCd<=0&&g.rnd()<.02)lkAct(g,p.id,{a:'sab',k:g.rnd()<.7?'lights':'meltdown'});return}
 // escaping through the ducts after a freeze
 if(p.vent>=0){if(g.t>=b.after){const v=M.vents[p.vent];
   if(!b.hopped&&v.links.length){b.hopped=1;lkAct(g,p.id,{a:'vent',v:v.links[Math.floor(g.rnd()*v.links.length)]});b.after=g.t+1+g.rnd()*1.5;return}
   const near=g.players.some(q=>q!==p&&q.alive&&q.role==='student'&&lkDist(q,p)<LK.SEE+1);
   if(!near||g.t>b.after+4){lkAct(g,p.id,{a:'unvent'});b.hopped=0;b.mode='idle'}}return}
 const students=g.players.filter(q=>q.alive&&!q.left&&q.role==='student');
 const visible=students.filter(q=>lkSees(g,p,q.x,q.y));
 // the impostor can only rule out witnesses it can see itself; someone out of view may still be watching
 const witnesses=(tg)=>g.players.filter(q=>q!==p&&q!==tg&&q.alive&&!q.left&&q.role==='student'&&lkSees(g,p,q.x,q.y)&&(lkSees(g,q,p.x,p.y)||lkSees(g,q,tg.x,tg.y))).length;
 // sabotage: split the group, sometimes go for the critical one
 if(g.sabCd<=0&&!g.sab&&g.t>25&&g.rnd()<.03){const k=g.rnd();lkAct(g,p.id,{a:'sab',k:k<.55?'lights':k<.8||students.length<3?'lights':'meltdown'})}
 if(g.doorCd<=0&&g.rnd()<.012){const lone=visible.find(q=>witnesses(q)===0),r=lone&&M.roomAt(lone.x,lone.y);if(r&&M.roomAt(p.x,p.y)===r)lkAct(g,p.id,{a:'sab',k:'doors',room:r.name})}
 if(p.killCd<=0){
  const aggr=.35+g.cfg.botLevel*.25;
  const sloppy=g.rnd()<.3-g.cfg.botLevel*.1;
  const prey=visible.filter(q=>sloppy||witnesses(q)===0).sort((a,c)=>lkDist(a,p)-lkDist(c,p))[0];
  if(prey){if(lkDist(prey,p)<=LK.KILL-.1){if(g.rnd()<aggr){lkAct(g,p.id,{a:'kill',target:prey.id});b.killed=g.t;
     // get away: duct if one is close, else walk to another room
     const v=M.vents.filter(v=>Math.hypot(v.x-p.x,v.y-p.y)<9).sort((a,c)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(c.x-p.x,c.y-p.y))[0];
     if(v&&g.rnd()<.75){lkGo(g,p,b,v.x,v.y,'tovent');b.vent=v.i}else{const r=M.rooms[Math.floor(g.rnd()*M.rooms.length)];lkGo(g,p,b,r.cx,r.cy,'flee')}
     b.selfReport=g.rnd()<.12}}
   else if(b.mode!=='hunt'||g.t>b.retarget){lkGo(g,p,b,prey.x,prey.y,'hunt');b.retarget=g.t+1.2}
   return}}
 if(b.mode==='tovent'){if(lkArrived(p,b)){const v=M.vents[b.vent];if(v&&Math.hypot(v.x-p.x,v.y-p.y)<=LK.VENT&&!g.players.some(q=>q!==p&&q.alive&&q.role==='student'&&lkSees(g,q,p.x,p.y))){lkAct(g,p.id,{a:'vent',v:v.i});b.after=g.t+.8+g.rnd();b.hopped=0}b.mode='idle'}return}
 if(b.mode==='flee'){if(lkArrived(p,b))b.mode='idle';return}
 if(b.selfReport&&b.killed&&g.t-b.killed>2.5&&g.t-b.killed<6){const body=g.bodies.find(o=>lkDist(o,p)<LK.REPORT-.3&&lkSight(g,p.x,p.y,o.x,o.y));if(body){b.selfReport=0;lkAct(g,p.id,{a:'report',body:body.id});return}}
 if(p.killCd<=4&&b.mode!=='hunt'&&g.rnd()<.08){
  // drift toward the last place a lone student was seen
  const lone=Object.entries(b.seen).filter(([id,s])=>g.t-s.t<20&&lkP(g,id)?.alive&&lkP(g,id)?.role==='student').sort((a,c)=>c[1].t-a[1].t)[0];
  if(lone){lkGo(g,p,b,lone[1].x,lone[1].y,'hunt');b.retarget=g.t+3;return}}
 if(b.mode==='hunt'){if(lkArrived(p,b)||g.t>b.retarget)b.mode='idle';else return}
 lkDoTasks(g,p,b,false);
}

// ---------- meetings ----------
const LK_SUS=/\b(sus|sussy|saw|seen|vote|impostor|imposter|kill|killed|froze|freeze|frozen|vent|vented|venting|duct|lying|liar|weird|following)\b/i;
const LK_HARD=/\b(saw|watched|froze|freeze|vent|vented|duct|kill|killed|right next|with)\b/i;
const LK_CLEAR=/\b(clear|safe|with me|trust|innocent|not)\b/i;
function lkSay(g,p,text,delay){lkBrain(p).lines.push({at:g.t+delay,text})}
const lkPick=(g,a)=>a[Math.floor(g.rnd()*a.length)];
function lkBotsMeeting(g){const m=g.meeting,M=g.M,body=m.body?lkP(g,m.body):null,caller=lkP(g,m.caller);
 for(const p of g.players){if(!p.bot||!p.alive||p.left)continue;const b=lkBrain(p);b.lines=[];b.path=null;b.mode='idle';p.hold=false;b.react=0;if(!body){b.withVictim=null;b.over=null}
  b.voteAt=m.talkEnd+1.5+g.rnd()*Math.max(2,g.cfg.vote*.45);b.voted=false;
  const here=b.trail.length?b.trail[b.trail.length-1].room:M.nameAt(p.x,p.y);
  const task=p.items.map(it=>lkStation(g,it)).find(Boolean)||M.tasks[0];
  let d=1.2+g.rnd()*3;
  if(p.role==='student'){
   // suspicion from what this bot saw
   if(body){const vr=m.bodyRoom;b.withVictim=null;
     // the most recent person seen next to the victim is the lead; others seen with them earlier count less
     let last=0;for(const q of g.players){const t=b.pairs[body.id+'|'+q.id];if(t&&q.alive&&q.id!==p.id&&t>last){last=t;b.withVictim=q.id}}
     if(last&&g.t-last>40)b.withVictim=null;
     for(const[id,s]of Object.entries(b.seen)){const q=lkP(g,id);if(!q||!q.alive||id===p.id)continue;
     const together=b.pairs[body.id+'|'+id];
     if(id===b.withVictim)b.sus[id]=(b.sus[id]||0)+(g.t-last<10?45:30);
     else if(together&&g.t-together<30&&last-together<8)b.sus[id]=(b.sus[id]||0)+20;
     else if(s.room===vr&&g.t-s.t<30)b.sus[id]=(b.sus[id]||0)+18+(g.t-s.t<12?10:0);
     // seen elsewhere moments ago, far from the body: likely clear
     else if(g.t-s.t<5&&Math.hypot(s.x-body.x,s.y-body.y)>18)b.sus[id]=(b.sus[id]||0)-25}}
   if(p.id===m.caller){
    if(b.witness){const w=lkP(g,b.witness.who);lkSay(g,p,b.witness.what==='freeze'?lkPick(g,[`It's ${w.name}. I watched them freeze ${lkP(g,b.witness.victim)?.name||'someone'} in ${b.witness.room}.`,`${w.name} froze ${lkP(g,b.witness.victim)?.name||'someone'} right in front of me in ${b.witness.room}!`]):lkPick(g,[`${w.name} came out of a duct in ${b.witness.room}. Vote ${w.name}.`,`I saw ${w.name} vent in ${b.witness.room}!`]),d)}
    else if(body)lkSay(g,p,lkPick(g,[`${body.name} is frozen in ${m.bodyRoom}.`,`Found ${body.name} in ${m.bodyRoom}. Who was around there?`,`Body in ${m.bodyRoom}. I was just passing through.`]),d);
    else lkSay(g,p,'Called it to check in. Where is everyone?',d);d+=3}
   else if(b.witness){const w=lkP(g,b.witness.who);lkSay(g,p,`It's ${w.name}, I saw them ${b.witness.what==='freeze'?'freeze someone':'use a duct'} in ${b.witness.room}.`,d);d+=3}
   if(g.rnd()<.75){lkSay(g,p,lkPick(g,[`I was in ${here}.`,`${here}, doing "${task.title.toLowerCase()}".`,`I was doing tasks in ${here}.`,`Been in ${here} for a bit.`]),d);d+=2.5}
   const top=Object.entries(b.sus).filter(([id])=>lkP(g,id)?.alive&&id!==p.id).sort((a,c)=>c[1]-a[1])[0];
   if(b.over&&!b.witness&&lkP(g,b.over.who)?.alive){const q=lkP(g,b.over.who);lkSay(g,p,lkPick(g,[`${q.name} was standing right over the body when I got there.`,`When I walked into ${b.over.room}, ${q.name} was next to the ice block.`]),d);d+=3}
   else if(b.withVictim&&!b.witness&&body&&lkP(g,b.withVictim)){const q=lkP(g,b.withVictim);lkSay(g,p,lkPick(g,[`${q.name} was with ${body.name} in ${b.seen[q.id]?.room||m.bodyRoom} right before.`,`Last time I saw ${body.name}, ${q.name} was right next to them.`]),d);d+=3}
   else if(top&&top[1]>=30&&!b.witness&&g.rnd()<.8){const q=lkP(g,top[0]);lkSay(g,p,lkPick(g,[`${q.name} was near ${m.bodyRoom||'there'} just before.`,`I saw ${q.name} around ${b.seen[q.id]?.room||'there'}. Kinda sus.`,`Where was ${q.name}?`]),d);d+=3}
   else if(!top&&g.rnd()<.5)lkSay(g,p,lkPick(g,['No info from me. Skip?','I didn\'t see anything.','Skip unless someone saw something.']),d+2);
  }else{
   // impostor: a believable alibi, and push a scapegoat
   const alibi=b.trail.length>1?b.trail[b.trail.length-2].room:here;b.claim=alibi;
   const mates=new Set(g.players.filter(q=>q.role==='impostor').map(q=>q.id));
   const goats=g.players.filter(q=>q.alive&&!mates.has(q.id)&&q.id!==p.id);
   b.goat=(goats.find(q=>q.id===m.caller&&g.rnd()<.3)||lkPick(g,goats))?.id;
   if(p.id===m.caller&&body)lkSay(g,p,lkPick(g,[`${body.name} is in ${m.bodyRoom}. I just walked in.`,`Found ${body.name} frozen in ${m.bodyRoom}!`]),d),d+=3;
   lkSay(g,p,lkPick(g,[`I was in ${alibi}.`,`${alibi}, doing "${lkPick(g,M.tasks).title.toLowerCase()}".`,`I was with the group near ${alibi}.`]),d+1.5);
   if(b.goat&&g.rnd()<.45+g.cfg.botLevel*.15){const q=lkP(g,b.goat);lkSay(g,p,lkPick(g,[`${q.name} was acting weird near ${m.bodyRoom||'the corridor'}.`,`I saw ${q.name} going that way.`,`${q.name} has been quiet. Sus.`]),d+5+g.rnd()*4)}
  }
 }
 // the caller's suspicion is shared by everyone a little
 lkReadChat(g);
}
// read what was said (humans and bots) for names plus suspicion or clearing words
function lkReadChat(g){const m=g.meeting;if(!m)return;
 for(const c of m.chat){if(c.read)continue;c.read=1;const speaker=lkP(g,c.id);
  for(const q of g.players){if(q.id===c.id||!c.text.toLowerCase().includes(q.name.toLowerCase()))continue;
   const clear=LK_CLEAR.test(c.text)&&!LK_SUS.test(c.text),sus=LK_SUS.test(c.text);
   for(const p of g.players){if(!p.bot||!p.alive||p.id===q.id)continue;const b=lkBrain(p);
    const trust=(b.sus[c.id]||0)>=60?.2:1;
    if(p.role==='impostor'){if(sus&&q.role!=='impostor')b.sus[q.id]=(b.sus[q.id]||0)+25;continue}
    b.sus[q.id]=(b.sus[q.id]||0)+(clear?-12:sus?(LK_HARD.test(c.text)?16:6):2)*trust;
    // being accused: defend
    if(sus&&q===p&&!b.defended){b.defended=1;lkSay(g,p,lkPick(g,[`Not me! I was in ${b.trail.length?b.trail[b.trail.length-1].room:'the corridor'}.`,`I've been doing tasks the whole time.`,`Why me? ${speaker?.name||'You'} is deflecting.`]),1+g.rnd()*2);if(speaker)b.sus[speaker.id]=(b.sus[speaker.id]||0)+12}}}}}
function lkBotMeetingTick(g,p,b){const m=g.meeting;p.moving=false;b.path=null;
 if(!p.alive)return;
 while(b.lines.length&&b.lines[0].at<=g.t){const l=b.lines.shift();if(m.stage!=='reveal')lkAct(g,p.id,{a:'chat',text:l.text})}
 b.lines.sort((a,c)=>a.at-c.at);
 lkReadChat(g);
 if(m.stage==='vote'&&!b.voted&&g.t>=b.voteAt){b.voted=true;
  const alive=g.players.filter(q=>q.alive&&!q.left);
  let target='skip';
  if(p.role==='student'){const ranked=Object.entries(b.sus).filter(([id])=>lkP(g,id)?.alive&&id!==p.id).sort((a,c)=>c[1]-a[1]);
   const thr=48-g.cfg.botLevel*8+g.rnd()*14,margin=ranked[0]&&ranked[0][1]-(ranked[1]?ranked[1][1]:0);if(ranked[0]&&ranked[0][1]>=thr&&(margin>=15||ranked[0][1]>=95))target=ranked[0][0];
   else{// follow a clear majority forming
    const tally={};for(const v of Object.values(m.votes))if(v!=='skip')tally[v]=(tally[v]||0)+1;
    const lead=Object.entries(tally).sort((a,c)=>c[1]-a[1])[0];if(lead&&lead[1]>=Math.ceil(alive.length/2)&&(b.sus[lead[0]]||0)>=25&&lead[0]!==p.id)target=lead[0]}}
  else{const mates=new Set(g.players.filter(q=>q.role==='impostor').map(q=>q.id));
   const tally={};for(const v of Object.values(m.votes))if(v!=='skip')tally[v]=(tally[v]||0)+1;
   // only pile on once students have started a wagon; otherwise vote alone or skip
   const fromStudents={};for(const[v,tg]of Object.entries(m.votes))if(tg!=='skip'&&!mates.has(v))fromStudents[tg]=(fromStudents[tg]||0)+1;
   const lead=Object.entries(fromStudents).filter(([id])=>!mates.has(id)).sort((a,c)=>c[1]-a[1])[0];
   const ranked=Object.entries(b.sus).filter(([id])=>!mates.has(id)&&lkP(g,id)?.alive&&id!==p.id).sort((a,c)=>c[1]-a[1]);
   if(lead&&lead[1]>=1&&g.rnd()<.8)target=lead[0];else if(b.goat&&lkP(g,b.goat)?.alive&&g.rnd()<.3)target=b.goat}
  lkAct(g,p.id,{a:'vote',target})}
}
