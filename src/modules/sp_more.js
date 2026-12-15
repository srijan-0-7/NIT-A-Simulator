// ---------- swimming: 50 m freestyle, tap left and right in rhythm ----------
function makeSwim(v,lv){
  const O=[v.cx,v.y,v.cz],W=(x,y,z)=>[O[0]+z,O[1]+y,O[2]+x],LEN=50,lanes=[-7.875,-5.625,-3.375,-1.125,1.125,3.375,5.625,7.875];
  const mine=3,sw=lanes.map((z,i)=>{const m=mkPlayer(i===mine?0xe8682a:[0x2a6fd6,0x1f9e55,0xd6312b,0,0x7b3fd0,0xf2b705,0x16a3b8,0xe05a9a][i],0x0d1b2a,'none',{cap:i===mine?0xe8682a:0xf2f2f2,skin:0xc98d66});
    m.rotation.order='YXZ';return{z,x:-LEN/2+.2,v:0,m,done:null,stroke:0,base:[3.9,4.5,5.0][lv]*(.95+Math.random()*.08)+(i===4||i===2?.12:0)}});
  sw[mine].base=0;
  const G={O,sw,mine,state:'count',last:null,lastT:0,beat:0,fin:[],objs:sw.map(s=>s.m),btns:[['left','Left'],['right','Right']],noTapHit:true,cam:null,splash:[]};
  G.hud=()=>{const me=sw[mine],d=Math.max(0,me.x+LEN/2),place=1+sw.filter(s=>s!==me&&(s.done||s.x)>(me.done?1e9:me.x)).length;
    return[me.done?`${me.done.toFixed(2)} s`:`${(G.state==='play'?G.t-G.t0:0).toFixed(1)} s · ${Math.min(50,d).toFixed(0)} m`,`Lane 4 · 50 m freestyle · ${['Easy','Normal','Hard'][lv]} · ${me.done?'finished':'place '+place}`]};
  G.start=()=>{flash('Take your marks',900);setTimeout(()=>{if(game===G){flash('Set',600)}},1100);setTimeout(()=>{if(game===G){flash('Go!',700);sfx('horn');G.state='play';G.t0=G.t}},1900+Math.random()*700)};
  G.down=k=>{if(k!=='left'&&k!=='right')return;const me=sw[mine];if(me.done)return;
    if(G.state==='count'){flash('False start! Wait for the horn',900);sfx('lose');me.v=0;return}
    if(G.state!=='play')return;const gap=G.t-G.lastT;
    if(k===G.last){me.v*=.72;flash('Alternate left and right',600);G.lastT=G.t;return}
    // the best rhythm is one stroke every 0.17 to 0.32 s; mashing faster than that loses grip
    const q=gap<.14?.3:gap<.17?.75:gap<.34?1:gap<.6?.8:.6;me.v=Math.min(6.2,me.v+.75*q);G.last=k;G.lastT=G.t;me.stroke++;sfx('splash')};
  G.step=dt=>{
    if(G.state==='done'){if(G.t>G.endAt){const me=sw[mine],place=1+sw.filter(s=>s!==me&&s.done&&s.done<me.done).length;G.best=me.done<90?+me.done.toFixed(2):null;
      finish(place===1,place===1?`Gold in ${me.done.toFixed(2)} s`:`${['','1st','2nd','3rd','4th','5th','6th','7th','8th'][place]} in ${me.done.toFixed(2)} s`,place===1?'Fastest in the pool.':place<=3?'On the podium. One more go for gold?':'Find the rhythm: steady left, right, left beats mashing.')}return}
    const tt=G.state==='play'?G.t-G.t0:0;
    for(const s of sw){const me=s===sw[mine];
      if(G.state==='play'&&!s.done){if(me)s.v=Math.max(0,s.v-dt*(.6+s.v*.5));else{const ramp=Math.min(1,tt/1.3);s.v=s.base*ramp*(1+.05*Math.sin(G.t*2.3+s.z))}
        s.x+=s.v*dt;s.stroke+=me?0:dt*s.v*.9;if(s.x>=LEN/2-.3){s.x=LEN/2-.3;s.done=tt;if(me){G.state='done';G.endAt=G.t+2.2;sfx('horn')}}}
      const ph=s.stroke*Math.PI,m=s.m;m.position.set(...W(s.x,.8,s.z));m.rotation.set(-Math.PI/2+.08,Math.PI,0);
      m.userData.arm.rotation.x=(ph%(2*Math.PI))+Math.PI;m.userData.armL.rotation.x=((ph+Math.PI)%(2*Math.PI))+Math.PI;m.userData.legs.rotation.x=Math.sin(G.t*14)*.12*(s.v>.3)}
    if(G.state==='play'&&sw.every(s=>s.done||s===sw[mine])&&!sw[mine].done&&tt>90){sw[mine].done=tt;G.state='done';G.endAt=G.t+1}
    G.dirty=true;const me=sw[mine];
    const cp=[me.x-4.5,4.6,me.z+7.5];if(!G.cam)G.cam=cp.slice();for(let k=0;k<3;k++)G.cam[k]+=(cp[k]-G.cam[k])*Math.min(1,dt*3);
    camera.position.set(...W(...G.cam));camera.lookAt(...W(me.x+5,.6,me.z-.5))};
  return G}
GAMES.swim={title:'50 m freestyle',verb:'the 50 m freestyle',make:makeSwim,btns:[['left','Left'],['right','Right']],exit:[14,0],
  desc:'Eight lanes, one length. Wait for the horn, then stroke left, right, left, right. Rhythm beats mashing: a steady quick beat is fastest, and the same arm twice in a row costs you.',
  keys:'A / D, the arrow keys, or J / K: left and right strokes · Esc: leave',touch:'Tap Left and Right in turn.'};

// ---------- gym: bench press timing and a treadmill sprint ----------
function makeBench(v,lv){
  const O=[v.cx,v.y,v.cz],W=(x,y,z)=>[O[0]+x,O[1]+y,O[2]+z],me=mkPlayer(0xe8682a,0x1d2a44,'none',{num:1}),bar=MB();
  bar.box(-1.1,-.015,-.015,1.1,.015,.015,0x9aa3ad);for(const sx of[-1,1]){bar.box(sx*.78,-.22,-.22,sx*.86,.22,.22,0x1c1f24);bar.box(sx*.7,-.17,-.17,sx*.77,.17,.17,0x2b2f36)}
  const bm=bar.mesh();scene.add(bm);
  const G={O,me,bm,kg:40,rep:0,state:'play',ph:0,phase:'down',zone:[.62,.82],objs:[me,bm],btns:[['hit','Press']],lift:0,fails:0,cam:null};
  const speed=()=>.9+G.kg/60;
  G.hud=()=>[`${G.kg} kg`,`Rep ${G.rep} of 3 at this weight · strikes ${G.fails} of 2 · ${['Easy','Normal','Hard'][lv]}`];
  G.start=()=>flash('Press in the green',900);
  G.down=k=>{if(k!=='hit'||G.phase!=='down')return;const p=G.ph,z=G.zone;
    if(p>=z[0]&&p<=z[1]){G.rep++;sfx('win');G.phase='up';G.lift=0;if(G.rep>=3){G.rep=0;G.kg+=lv===2?15:10;flash(`${G.kg} kg next`,900);G.shrink=true}else flash('Good rep',500)}
    else{G.fails++;sfx('lose');flash(G.fails>=2?'Failed':'Missed the window',700);G.phase='up';G.lift=0;if(G.fails>=2){G.best=G.kg-(G.rep?0:(lv===2?15:10));G.state='end';G.endAt=G.t+1.2}}
    G.dirty=true};
  G.step=dt=>{
    if(G.state==='end'){if(G.t>G.endAt){const best=Math.max(40,G.kg-(lv===2?15:10));G.best=best;finish(best>=[70,90,115][lv],`Max: ${best} kg`,best>=[70,90,115][lv]?'Strong. That beats the target for this level.':`The target for this level is ${[70,90,115][lv]} kg.`)}return}
    if(G.phase==='down'){G.ph+=dt*speed()*.55;if(G.ph>1){G.ph=0}}
    else{G.lift+=dt*1.6;if(G.lift>1){G.phase='down';G.ph=0;if(G.shrink){G.shrink=false;const w=Math.max(.06,(.2-G.kg/900)*[1.3,1,.8][lv]);const c=.35+Math.random()*.5;G.zone=[c-w/2,c+w/2]}}}
    meter(G.state==='play',G.phase==='down'?G.ph:1,G.zone,'Timing');
    const sv=G.phase==='down'?.98-.62*Math.sin(G.ph*Math.PI):.36+.62*Math.min(1,G.lift),th=Math.asin(sv);
    me.position.set(...W(0,.5,-.32));me.rotation.set(Math.PI/2,0,0);me.userData.arm.rotation.x=me.userData.armL.rotation.x=th;
    bm.position.set(...W(0,.5+.58*sv+.02,1.06-.58*Math.cos(th)));
    camera.position.set(...W(2.2,1.9,2.4));camera.lookAt(...W(0,.75,.7))};
  return G}
GAMES.bench={title:'Bench press',verb:'the bench press',make:makeBench,btns:[['hit','Press']],exit:[0,3],
  desc:'Three clean reps and the plates go up. Press when the marker is in the green band, and the band gets smaller as the weight climbs. Two misses and that is your max.',
  keys:'Space or click: press in the green band · Esc: leave',touch:'Tap Press in the green band.'};
function makeTread(v,lv){
  const O=[v.cx,v.y,v.cz],W=(x,y,z)=>[O[0]+x,O[1]+y,O[2]+z],me=mkPlayer(0xe8682a,0x1d2a44,'none',{num:1});
  const G={O,me,spd:0,dist:0,state:'count',last:null,objs:[me],btns:[['left','Left'],['right','Right']],noTapHit:true,limit:[30,25,22][lv],target:[100,140,175][lv],cam:null,stride:0};
  G.hud=()=>[`${G.dist.toFixed(0)} m · ${(G.spd*3.6).toFixed(0)} km/h`,`${Math.max(0,G.state==='play'?G.limit-(G.t-G.t0):G.limit).toFixed(1)} s left · beat ${G.target} m · ${['Easy','Normal','Hard'][lv]}`];
  G.start=()=>{flash('Ready',700);setTimeout(()=>{if(game===G){flash('Run!',600);sfx('horn');G.state='play';G.t0=G.t}},1200)};
  G.down=k=>{if(k!=='left'&&k!=='right'||G.state!=='play')return;if(k===G.last){G.spd*=.85;return}G.last=k;G.spd=Math.min(9.5,G.spd+.55);G.stride++;sfx('tick')};
  G.step=dt=>{if(G.state==='play'){G.spd=Math.max(0,G.spd-dt*(.9+G.spd*.45));G.dist+=G.spd*dt;G.dirty=true;
      if(G.t-G.t0>=G.limit){G.state='over0';G.best=Math.round(G.dist);finish(G.dist>=G.target,`${G.dist.toFixed(0)} m`,G.dist>=G.target?`You beat ${G.target} m.`:`The target was ${G.target} m. Alternate keys as fast as you can.`)}}
    const ph=G.stride*Math.PI;me.position.set(...W(0,.25+Math.abs(Math.sin(ph))*.05*Math.min(1,G.spd),0));me.rotation.set(-.14*Math.min(1,G.spd/5),0,0);
    me.userData.arm.rotation.x=Math.sin(ph)*.9*Math.min(1,G.spd/3);me.userData.armL.rotation.x=-me.userData.arm.rotation.x;me.userData.legs.rotation.x=Math.sin(ph)*.35*Math.min(1,G.spd/3);
    camera.position.set(...W(2.7,1.9,1.2));camera.lookAt(...W(0,1.05,-.1))};
  return G}
GAMES.tread={title:'Treadmill sprint',verb:'the treadmill sprint',make:makeTread,btns:[['left','Left'],['right','Right']],exit:[0,3],
  desc:'Sprint for distance against the clock. Alternate left and right as fast as you can; the same foot twice slows you down.',
  keys:'A / D or the arrow keys: left and right feet · Esc: leave',touch:'Tap Left and Right in turn as fast as you can.'};

// ---------- cricket: bat through two overs and chase the target ----------
function makeCricket(v,lv){
  const O=[v.cx,v.y,v.cz],W=(x,y,z)=>[O[0]+x,O[1]+y,O[2]+z],L=20.12;
  const bat=mkPlayer(0xf4f4f4,0xf4f4f4,'bat',{cap:0x1d3a8a,socks:0xf4f4f4}),bowler=mkPlayer(0x1d3a8a,0x1d3a8a,'none',{cap:0x1d3a8a}),bl=ball(.036,0xb3261e,{seam:0xf1e3c4});
  const fielders=[[-14,-6],[16,-2],[-24,10],[22,14],[4,-22],[-6,28],[30,-14],[-30,-12],[10,34]].map(([x,z])=>{const m=mkPlayer(0x1d3a8a,0x1d3a8a,'none',{cap:0x1d3a8a});m.position.set(...W(x,0,z-8));m.rotation.y=Math.atan2(x,z-8);return m});
  const target=[18,24,30][lv],WIN=[.12,.095,.075][lv],PACE=[19,22,25.5][lv];
  // phases: gap (result on screen) -> runup (bowler runs in, the meter shows the window) -> ball (delivery) -> fly (after a hit) -> gap
  const G={O,bat,bowler,bl,state:'play',phase:'gap',balls:0,runs:0,wk:0,target,objs:[bat,bowler,bl,...fielders],btns:[['hit','Swing']],ball:null,nextAt:0,cam:null,swingT:-9};
  G.hud=()=>[`${G.runs}/${G.wk}`,`Over ${Math.floor(G.balls/6)}.${G.balls%6} of 2 · need ${Math.max(0,G.target-G.runs)} from ${12-G.balls} · ${['Easy','Normal','Hard'][lv]}`];
  G.start=()=>{G.nextAt=G.t+1.8;flash(`Chase ${target} in 2 overs`,1500)};
  const win=b=>WIN*(b.yorker?.75:1);
  G.down=k=>{if(k!=='hit'||G.phase!=='ball'&&G.phase!=='runup')return;if(G.t-G.swingT<.45)return;G.swingT=G.t;sfx('swish');const b=G.ball;if(!b||G.phase!=='ball'||b.hit)return;
    const dt=G.t-b.arrive,w=win(b);
    if(Math.abs(dt)<=w*1.5){const q=1-Math.min(1,Math.abs(dt)/(w*1.5));b.hit=true;sfx('bat');
      // early pulls it to the leg side, late steers it to the off side
      const dir=clamp(-dt/(w*1.5),-1,1)*1.1+gauss()*.1,loft=q>.8&&Math.random()<.85,pow=10+q*26+(loft?8:0);
      b.out={dir,loft,q};b.fly={p:b.p.slice(),v:[Math.sin(dir)*pow,loft?pow*.55:1.2+q*1.8,Math.cos(dir)*pow],t:0};G.phase='fly';
      flash(q>.72?'Perfect timing!':dt<0?'Early':'Late',600)}};
  function prepare(){const pace=PACE*(.94+Math.random()*.12),yorker=Math.random()<[.08,.14,.2][lv],line=(Math.random()-.5)*.5,bounce=yorker?.8:3.5+Math.random()*3;
    G.ball={p:[line,2.1,-L/2],T:L/pace*1.05,line,yorker,bounce,hit:false,fly:null};G.phase='runup';G.runT=G.t;G.dirty=true;if(yorker&&lv<2)flash('Yorker coming!',900)}
  function release(){const b=G.ball;G.bowlT=G.t;b.arrive=G.t+b.T;G.phase='ball'}
  function outcome(r,msg){G.balls++;G.dirty=true;
    if(r<0){G.wk++;flash(msg||'Out!',1500);sfx('lose')}else{G.runs+=r;flash(msg||(r?`${r} run${r>1?'s':''}`:'Dot ball'),r>=4?1500:1000);if(r>=4)sfx('win')}
    G.phase='gap';G.nextAt=G.t+(r>=4||r<0?2.8:2.2)}
  G.step=dt=>{
    if(G.state!=='play')return;
    const b=G.ball;
    if(G.phase==='gap'&&G.t>G.nextAt-.3&&(G.runs>=G.target||G.wk>=3||G.balls>=12)){G.state='done';G.best=G.runs;const won=G.runs>=G.target,m=G.target-1-G.runs;
      finish(won,won?`Won with ${12-G.balls} ball${12-G.balls===1?'':'s'} to spare`:m===0?'Scores level: a tie':`Lost by ${m} run${m===1?'':'s'}`,`You made ${G.runs}/${G.wk} chasing ${G.target}.`);return}
    if(G.phase==='gap'&&G.t>G.nextAt)prepare();
    if(G.phase==='runup'&&G.t-G.runT>1.5)release();
    if(G.phase==='ball'){const u=(G.t-G.bowlT)/b.T;
      // from the hand at z = -L/2 to the batter at z ~ L/2 - 1.2, pitching b.bounce m before the crease
      const zEnd=L/2-1.2,zB=zEnd-b.bounce,z=-L/2+(zEnd+L/2)*u;b.p[2]=z;b.p[0]=b.line*u;
      if(z<zB){const k=(z+L/2)/(zB+L/2);b.p[1]=2.1*(1-k)+.04*k-.4*k*(1-k)}else{const k=(z-zB)/(zEnd-zB+1e-6);b.p[1]=.04+(.75-.04)*Math.sin(Math.min(1,k)*Math.PI/2)}
      if(G.t>b.arrive+win(b)*1.5+.05){const bowled=Math.abs(b.line)<.2&&Math.random()<(b.yorker?.75:.4);outcome(bowled?-1:0,bowled?'Bowled!':b.yorker?'Beaten by the yorker':'Beaten')}}
    else if(G.phase==='fly'){const f=b.fly;f.t+=dt;f.v[1]-=9.8*dt;for(let j=0;j<3;j++)f.p[j]+=f.v[j]*dt;if(f.p[1]<.04){f.p[1]=.04;f.v[1]*=-.35;f.v[0]*=.7;f.v[2]*=.7}b.p=f.p;
      if(f.t>(b.out.loft?2:1.3)){const o=b.out;
        if(o.loft&&Math.random()<[.1,.18,.26][lv]*(1-o.q*.6))outcome(-1,'Caught!');
        else if(o.loft&&o.q>.9)outcome(6,'SIX!');else if(o.q>.72)outcome(4,'FOUR!');else if(o.q>.45)outcome(2);else if(o.q>.2)outcome(1);else outcome(0)}}
    // timing meter: the marker climbs as the ball comes in, swing when it is in the green band
    if(b&&(G.phase==='runup'||G.phase==='ball')){const S=b.T+.35,w=win(b),u=G.phase==='ball'?(G.t-G.bowlT)/S:0;meter(true,u,[(b.T-w)/S,(b.T+w)/S])}else meter(false);
    // figures
    bat.position.set(...W(.35,0,L/2-.9));bat.rotation.y=Math.PI*1.5;
    const sw=(G.t-G.swingT)/.35;bat.userData.arm.rotation.order='YXZ';bat.userData.arm.rotation.set(sw>=0&&sw<1?2.4-3*sw:2.4,0,sw>=0&&sw<1?-.6+sw:-.6);bat.userData.armL.rotation.x=1.2;
    const ru=G.phase==='runup'?Math.min(1,(G.t-G.runT)/1.5):G.phase==='ball'?1:0;bowler.position.set(...W(-.3,0,-L/2-7.5+6.8*ru));
    bowler.userData.arm.rotation.x=G.phase==='ball'&&G.t-G.bowlT<.25?Math.PI*2*(G.t-G.bowlT)/.25:G.phase==='runup'&&ru>.85?Math.PI*.8:0;
    bowler.userData.legs.rotation.x=G.phase==='runup'?Math.sin(G.t*14)*.5:0;
    bl.visible=!!b&&(G.phase==='ball'||G.phase==='fly'||G.phase==='gap'&&G.t<G.nextAt-.8);
    if(b){if(G.phase==='runup'){const hp=bowler.position;bl.position.set(hp.x+.3,hp.y+1.3,hp.z)}else bl.position.set(...W(...b.p))}
    const flying=G.phase==='fly'||G.phase==='gap'&&b&&b.fly&&G.t<G.nextAt-1,cp=flying?[0,6+b.p[1]*.3,L/2+8]:[1.2,1.9,L/2+3.4],lk=flying?[b.p[0]*.6,1,b.p[2]*.6]:[0,.9,-L/4];
    if(!G.cam)G.cam=cp.slice();for(let k=0;k<3;k++)G.cam[k]+=(cp[k]-G.cam[k])*Math.min(1,dt*(flying?2:4));
    if(!G.lk)G.lk=lk.slice();for(let k=0;k<3;k++)G.lk[k]+=(lk[k]-G.lk[k])*Math.min(1,dt*3);
    camera.position.set(...W(...G.cam));camera.lookAt(...W(...G.lk))};
  return G}
GAMES.cricket={title:'Cricket: chase the target',verb:'cricket',make:makeCricket,btns:[['hit','Swing']],exit:[3,0],
  desc:'Two overs, three wickets. Watch the meter: the marker climbs as the ball comes in, so swing when it is in the green band. Dead centre goes for four or six, early pulls it to the leg side, late steers it to the off side. Lofted shots can be caught, and yorkers give you a smaller window.',
  keys:'Space or click: swing when the marker is in the green band · Esc: leave',touch:'Tap anywhere to swing when the marker is in the green band.'};
