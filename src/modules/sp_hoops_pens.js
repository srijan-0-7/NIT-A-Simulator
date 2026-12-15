// ---------- basketball shootout in the dome ----------
const HOOP={rc:[0,3.05,-5],r:.23,br:.12,board:-5.38};
function makeHoops(v,lv){
  const O=[v.cx,v.y,v.cz],spots=[-72,-36,0,36,72].map(a=>{const r=a*Math.PI/180;return[Math.sin(r)*4.9,HOOP.rc[2]+Math.cos(r)*4.9]});
  const me=mkPlayer(0xe8682a,0x1d2a44,'none',{num:1}),hand=ball(.12,0xd9631e,{seam:0x2a1a10});
  const racks=spots.map(([x,z])=>{const g=new THREE.Group();const b=MB();const d=Math.hypot(x,z-HOOP.rc[2]),ux=x/d*0,side=[-(z-HOOP.rc[2])/d,x/d];
    b.box(-.7,0,-.18,.7,.55,.18,0x2b2f36);g.add(b.mesh());g.position.set(O[0]+x+side[0]*1.1,O[1],O[2]+z+side[1]*1.1);g.rotation.y=Math.atan2(side[0],side[1])+Math.PI/2;
    g.userData.balls=[0,1,2,3,4].map(i=>{const m=ball(.12,i===4?0xf2f2f2:0xd9631e,{seam:i===4?0xd6312b:0x2a1a10});m.position.set(-.5+i*.25,.67,0);g.add(m);return m});scene.add(g);return g});
  const G={O,spots,me,hand,racks,si:0,bi:0,time:[70,60,55][lv],score:0,target:[10,14,16][lv],balls:[],holding:false,t0:0,readyAt:0,state:'count',p:0,p0:.68,zw:[.09,.07,.06][lv],made:0,shots:0,cam:null,
    objs:[me,hand,...racks],btns:[['hit','Shoot']]};
  const W=(x,y,z)=>[O[0]+x,O[1]+y,O[2]+z];
  const spotPos=()=>{const[x,z]=spots[Math.min(G.si,4)];return[x,z]};
  G.hud=()=>[`${G.score} pts  ·  ${Math.max(0,Math.ceil(G.time))} s`,`Rack ${Math.min(G.si+1,5)} of 5 · ball ${Math.min(G.bi+1,5)} · beat ${G.target} · ${['Easy','Normal','Hard'][lv]}`];
  G.start=()=>{flash('3',600);sfx('beep');setTimeout(()=>{if(game===G){flash('2',600);sfx('beep')}},800);setTimeout(()=>{if(game===G){flash('1',600);sfx('beep')}},1600);
    setTimeout(()=>{if(game===G){flash('Shoot!',700);sfx('horn');G.state='play'}},2400)};
  G.down=k=>{if(k!=='hit'||G.state!=='play'||G.si>4||G.t<G.readyAt||G.holding)return;G.holding=true;G.t0=G.t};
  G.up=k=>{if(k!=='hit'||!G.holding)return;G.holding=false;shoot()};
  function shoot(){const[x,z]=spotPos(),rc=HOOP.rc,dx=rc[0]-x,dz=rc[2]-z,d=Math.hypot(dx,dz),ux=dx/d,uz=dz/d;
    const H=[x+ux*.35,2.25,z+uz*.35],dd=Math.hypot(rc[0]-H[0],rc[2]-H[2])+.03,h=rc[1]+.02-H[1],th=.93,g=9.8;
    let vv=Math.sqrt(g*dd*dd/(2*Math.cos(th)**2*(dd*Math.tan(th)-h)));vv*=1+(G.p-G.p0)*[.11,.16,.19][lv];
    const ang=gauss()*[.008,.014,.017][lv],cx=Math.cos(ang),sx=Math.sin(ang),vx=ux*cx-uz*sx,vz=ux*sx+uz*cx;
    const money=G.bi===4;G.balls.push({p:H,v:[vx*vv*Math.cos(th),vv*Math.sin(th),vz*vv*Math.cos(th)],t:0,rim:false,scored:false,money,m:ball(.12,money?0xf2f2f2:0xd9631e,{seam:money?0xd6312b:0x2a1a10})});
    G.objs.push(G.balls[G.balls.length-1].m);G.shots++;G.throwAt=G.t;sfx('swish');
    G.racks[G.si].userData.balls[G.bi].visible=false;G.bi++;if(G.bi>4){G.bi=0;G.si++;}G.readyAt=G.t+.42;G.dirty=true}
  G.step=dt=>{
    if(G.t-(G.sbT||-1)>.25){G.sbT=G.t;const s=Math.max(0,Math.ceil(G.time));drawBoard(G.score,G.target,`0:${String(s).padStart(2,'0')}`,'3-POINT SHOOTOUT')}
    if(G.state==='play'){G.time-=dt;G.dirty=true;if(G.time<=0||G.si>4&&!G.balls.length){if(G.time<=0)G.time=0;G.state='done';G.doneAt=G.t+1.4;G.holding=false}}
    if(G.state==='done'&&G.t>G.doneAt){G.best=G.score;finish(G.score>=G.target,`${G.score} points`,G.score>=G.target?`You beat the target of ${G.target}. ${G.made} of ${G.shots} shots made.`:`The target was ${G.target}. ${G.made} of ${G.shots} shots made.`);return}
    if(G.holding){const ph=((G.t-G.t0)/[.78,.64,.56][lv])%2;G.p=ph<1?ph:2-ph}
    meter(G.state==='play'&&G.si<=4,G.holding?G.p:0,[G.p0-G.zw,G.p0+G.zw],'Power');
    // balls in flight
    for(const b of G.balls){const n=6,h=dt/n;b.t+=dt;
      for(let i=0;i<n;i++){const p=b.p,w=b.v,py=p[1];w[1]-=9.8*h;p[0]+=w[0]*h;p[1]+=w[1]*h;p[2]+=w[2]*h;
        for(let k=0;k<24;k++){const a=k/24*Math.PI*2,q=[HOOP.rc[0]+Math.cos(a)*HOOP.r,HOOP.rc[1],HOOP.rc[2]+Math.sin(a)*HOOP.r],d=[p[0]-q[0],p[1]-q[1],p[2]-q[2]],l=Math.hypot(...d);
          if(l<HOOP.br+.01&&l>1e-4){const nn=d.map(c=>c/l),vn=w[0]*nn[0]+w[1]*nn[1]+w[2]*nn[2];for(let j=0;j<3;j++)p[j]=q[j]+nn[j]*(HOOP.br+.011);if(vn<0){for(let j=0;j<3;j++)w[j]-=1.55*vn*nn[j];if(!b.rim)sfx('tick');b.rim=true}}}
        if(p[2]-HOOP.br<HOOP.board&&w[2]<0&&Math.abs(p[0])<.915&&p[1]>2.9&&p[1]<3.95&&p[2]>HOOP.board-.3){p[2]=HOOP.board+HOOP.br;w[2]=-w[2]*.6;sfx('thud')}
        if(p[1]<HOOP.br){p[1]=HOOP.br;if(w[1]<-1)sfx('thud');w[1]=-w[1]*.7;w[0]*=.9;w[2]*=.9}
        if(!b.scored&&py>=HOOP.rc[1]&&p[1]<HOOP.rc[1]&&w[1]<0&&Math.hypot(p[0]-HOOP.rc[0],p[2]-HOOP.rc[2])<HOOP.r-.02){b.scored=true;const pts=b.money?2:1;G.score+=pts;G.made++;G.dirty=true;
          flash((b.rim?'Bucket':'Swish')+(pts>1?' +2':''),700);sfx('win')}}
      b.m.position.set(...W(...b.p))}
    for(const b of G.balls.filter(b=>b.t>3.2)){scene.remove(b.m);disposeObj(b.m)}G.balls=G.balls.filter(b=>b.t<=3.2);
    // shooter, ball in hand, camera
    const[x,z]=spotPos(),rc=HOOP.rc,dx=rc[0]-x,dz=rc[2]-z,d=Math.hypot(dx,dz),ux=dx/d,uz=dz/d;
    G.mx=G.mx===undefined?x:G.mx+(x-G.mx)*Math.min(1,dt*6);G.mz=G.mz===undefined?z:G.mz+(z-G.mz)*Math.min(1,dt*6);
    me.position.set(...W(G.mx,0,G.mz));me.rotation.y=Math.atan2(-dx,-dz);
    const thrown=G.t-(G.throwAt||-9)<.35,armX=G.holding?2.7:thrown?3.1:(G.t>=G.readyAt&&G.si<=4?1.6:.3);
    me.userData.arm.rotation.x+=(armX-me.userData.arm.rotation.x)*Math.min(1,dt*14);me.userData.armL.rotation.x=me.userData.arm.rotation.x;
    me.position.y+=G.holding?Math.min(.25,(G.t-G.t0)*.6):0;
    hand.visible=G.t>=G.readyAt&&G.si<=4&&G.state!=='done';const hy=G.holding?2.25:1.25;hand.position.set(...W(G.mx+ux*.35,hy,G.mz+uz*.35));
    if(hand.visible&&G.bi===4)hand.children[0].material.color.setHex(0xf2f2f2);else hand.children[0].material.color.setHex(0xd9631e);
    const cp=[G.mx-ux*3.6+uz*.6,2.75,G.mz-uz*3.6-ux*.6];if(!G.cam)G.cam=cp.slice();for(let k=0;k<3;k++)G.cam[k]+=(cp[k]-G.cam[k])*Math.min(1,dt*4);
    camera.position.set(...W(...G.cam));camera.lookAt(...W(rc[0],rc[1]-.35,rc[2]));
  };
  G.end=()=>{for(const b of G.balls){scene.remove(b.m);disposeObj(b.m)}G.balls=[];drawBoard(0,0,'12:00')};
  return G}
GAMES.hoops={title:'Basketball shootout',verb:'the basketball shootout',make:makeHoops,btns:[['hit','Shoot']],exit:[0,6.5],
  desc:'Five racks of five balls round the arc, and the clock is running. Hold to rise into your jump, let go when the power bar is in the green band. The last ball of each rack is the money ball, worth 2.',
  keys:'Hold Space or the mouse button, let go in the green band · Esc: leave',touch:'Hold Shoot (or anywhere on the screen) and let go in the green band.'};

// ---------- penalty shootout at the stadium ----------
function makePens(v,lv){
  const O=[v.cx,v.y,v.cz],W=(x,y,z)=>[O[0]+x,O[1]+y,O[2]+z],GW=3.66,GH=2.44;
  const shooter=mkPlayer(0xe8682a,0x1d2a44,'none',{num:1,socks:0xe8682a}),cpuKick=mkPlayer(0x2a6fd6,0xffffff,'none',{num:1,socks:0x2a6fd6});
  const kCPU=mkPlayer(0x1f9e55,0x111111,'keeper',{gloves:0xf4f4f4}),kYou=mkPlayer(0x7b3fd0,0x111111,'keeper',{gloves:0x55e04a});
  const bl=ball(.11,0xffffff,{seam:0x222222}),ret=new THREE.Mesh(new THREE.RingGeometry(.22,.3,32),new THREE.MeshBasicMaterial({color:0xffd34d,transparent:true,opacity:.9,depthWrite:false,side:THREE.DoubleSide}));
  ret.renderOrder=6;scene.add(ret);
  const G={O,you:[],cpu:[],round:0,phase:'aim',aimP:[0,1.2],holding:false,p:0,t0:0,k:{x:0,y:1.05,tx:0,ty:1.05,spd:0,dive:false},cam:null,ball:{p:[0,.11,11],from:null,to:null,T:0,u:0},
    objs:[shooter,cpuKick,kCPU,kYou,bl,ret],btns:[['hit','Shoot']],noTapHit:false};
  const plane=new THREE.Plane(new THREE.Vector3(0,0,1),-O[2]);
  const decided=()=>{const n=Math.max(G.you.length,G.cpu.length),a=G.you.filter(x=>x).length,b=G.cpu.filter(x=>x).length;
    if(G.you.length<=5&&G.cpu.length<=5){const ra=5-G.you.length,rb=5-G.cpu.length;if(a>b+rb||b>a+ra)return true;if(G.you.length===5&&G.cpu.length===5)return a!==b;return false}
    return G.you.length===G.cpu.length&&a!==b};
  const dots=a=>a.map(x=>x?'●':'○').join('');
  G.hud=()=>{const a=G.you.filter(x=>x).length,b=G.cpu.filter(x=>x).length;return[`You ${a}  :  ${b} CPU`,`${G.you.length<5||G.cpu.length<5?'Round '+(Math.min(G.round,4)+1)+' of 5':'Sudden death'} · you ${dots(G.you)||'–'} · CPU ${dots(G.cpu)||'–'} · ${G.phase.startsWith('c')||G.phase==='run'?'you are in goal':'your kick'}`]};
  G.start=()=>{setAim();flash('Your kick',900)};
  function setAim(){G.phase='aim';G.ball.p=[0,.11,11];G.k={x:0,y:1.05,tx:0,ty:1.05,spd:0,dive:false};G.aimP=[(Math.random()-.5)*2,1.1];setButtons([['hit','Shoot']]);G.noTapHit=false;G.dirty=true}
  function setKeep(){G.phase='run';G.runT=G.t;G.ball.p=[0,.11,11];G.k={x:0,y:1.05,tx:0,ty:1.05,spd:0,dive:false};setButtons([]);G.noTapHit=true;G.dirty=true;flash('You are in goal: tap where to dive',1300)}
  G.aim=(nx,ny,click)=>{const p=aimRay(nx,ny,plane);if(!p)return;const lx=p.x-O[0],ly=p.y-O[1];
    if(G.phase==='aim'&&!click){G.aimP=[clamp(lx,-4.2,4.2),clamp(ly,.1,3.2)]}
    if(G.phase==='aim'&&click&&isTouch){G.aimP=[clamp(lx,-4.2,4.2),clamp(ly,.1,3.2)]}
    if((G.phase==='run'||G.phase==='cfly')&&click&&!G.k.dive){G.k.tx=clamp(lx,-4,4);G.k.ty=clamp(ly,.3,2.6);G.k.dive=true;G.k.spd=8.2}};
  G.down=k=>{if(k==='hit'&&G.phase==='aim'&&!G.holding){G.holding=true;G.t0=G.t}
    if((k==='left'||k==='right')&&(G.phase==='run'||G.phase==='cfly')&&!G.k.dive){G.k.tx=k==='left'?-2.6:2.6;G.k.ty=.9;G.k.dive=true;G.k.spd=8.2}};
  G.up=k=>{if(k==='hit'&&G.phase==='aim'&&G.holding){G.holding=false;kick()}};
  function launch(to,spd,arc){const from=G.ball.p.slice(),d=Math.hypot(to[0]-from[0],to[1]-from[1],to[2]-from[2]);G.ball.from=from;G.ball.to=to;G.ball.T=d/spd;G.ball.u=0;G.ball.arc=arc;sfx('kick')}
  function kick(){const p=G.p,sg=[.14,.22,.32][lv]*(1+3*Math.max(0,p-.8));let tx=G.aimP[0]+gauss()*sg,ty=G.aimP[1]+gauss()*sg*.7;if(p>.86)ty+=(p-.86)*11;if(p<.3)ty=Math.min(ty,.4);
    launch([tx,Math.max(.11,ty),0],11+19*p,.12+(1-p)*.5);G.phase='fly';G.power=p;
    G.kd={at:G.t+.12,right:Math.random()<[.3,.4,.5][lv],tx,ty}}
  function cpuKickNow(){const miss=Math.random()<[.14,.1,.06][lv],corner=Math.random()<.82;
    let tx=corner?(Math.random()<.5?-1:1)*(1.5+Math.random()*1.9):(Math.random()-.5)*1.2,ty=.25+Math.random()*1.9;
    if(miss){if(Math.random()<.5)tx=Math.sign(tx||1)*(GW+.3+Math.random()*.8);else ty=GH+.25+Math.random()*.8}
    launch([tx,ty,0],18+Math.random()*7+lv*1.5,.15);G.phase='cfly'}
  function result(scored,msg){const mine=G.phase==='fly';(mine?G.you:G.cpu).push(scored);G.phase=mine?'res':'cres';G.resAt=G.t+1.6;G.dirty=true;flash(msg,1300);sfx(scored===mine?'win':'lose')}
  G.step=dt=>{
    const b=G.ball,k=G.k;
    if(G.kd&&G.t>=G.kd.at){const d=G.kd;G.kd=null;if(d.right){k.tx=d.tx+gauss()*.5;k.ty=clamp(d.ty+gauss()*.4,.3,2.4)}else{k.tx=-Math.sign(d.tx||1)*(1+Math.random()*2.2);k.ty=.4+Math.random()*1.6}k.dive=true;k.spd=[5.4,6.4,7.4][lv]}
    if(G.phase==='aim'){if(keys.ArrowLeft||keys.KeyA)G.aimP[0]=clamp(G.aimP[0]-3*dt,-4.2,4.2);if(keys.ArrowRight||keys.KeyD)G.aimP[0]=clamp(G.aimP[0]+3*dt,-4.2,4.2);
      if(keys.ArrowUp||keys.KeyW)G.aimP[1]=clamp(G.aimP[1]+2*dt,.1,3.2);if(keys.ArrowDown||keys.KeyS)G.aimP[1]=clamp(G.aimP[1]-2*dt,.1,3.2);
      if(G.holding){const ph=((G.t-G.t0)/[.72,.58,.48][lv])%2;G.p=ph<1?ph:2-ph}}
    meter(G.phase==='aim',G.holding?G.p:0,[.55,.85],'Power');
    if(G.phase==='run'&&G.t-G.runT>1.25)cpuKickNow();
    if(b.from){b.u=Math.min(1,b.u+dt/b.T);const u=b.u;for(let j=0;j<3;j++)b.p[j]=b.from[j]+(b.to[j]-b.from[j])*u;b.p[1]+=4*b.arc*u*(1-u)}
    if(k.dive){const dx=k.tx-k.x,dy=k.ty-k.y,d=Math.hypot(dx,dy),st=Math.min(d,k.spd*dt);if(d>1e-3){k.x+=dx/d*st;k.y+=dy/d*st}}
    if((G.phase==='fly'||G.phase==='cfly')&&b.u>=1){const[x,y]=b.to,mine=G.phase==='fly';b.from=null;
      const post=Math.abs(Math.abs(x)-GW)<.14&&y<GH+.1||Math.abs(y-GH)<.12&&Math.abs(x)<GW+.1;
      if(post){result(false,'Off the woodwork!');sfx('thud')}
      else if(Math.abs(x)>GW-.11||y>GH-.11)result(false,y>GH-.11?'Over the bar!':'Wide!');
      else if(Math.hypot(x-k.x,y-k.y)<.72)result(false,mine?'Saved!':'What a save!');
      else result(true,mine?'Goal!':'CPU scores');
      b.after={v:[(x-b.p[0])*.1,0,G.cpu.length+G.you.length?-6:-6]}}
    if(b.after&&!b.from){b.p[2]=Math.max(-1.5,b.p[2]+b.after.v[2]*dt);b.p[1]=Math.max(.11,b.p[1]-3*dt)}
    if((G.phase==='res'||G.phase==='cres')&&G.t>G.resAt){b.after=null;
      if(decided()){const a=G.you.filter(x=>x).length,c=G.cpu.filter(x=>x).length;G.best=a;finish(a>c,a>c?`You win the shootout ${a}–${c}`:`CPU wins the shootout ${c}–${a}`);return}
      if(G.phase==='res')setKeep();else{G.round++;setAim();flash('Your kick',800)}}
    // figures
    const mine=G.phase==='aim'||G.phase==='fly'||G.phase==='res';
    shooter.visible=kCPU.visible=mine;cpuKick.visible=kYou.visible=!mine;
    const kp=mine?kCPU:kYou;kp.position.set(...W(k.x,Math.max(0,k.y-1.05),.35));kp.rotation.set(0,Math.PI,clamp(-(k.x)/2.6,-1.35,1.35));
    kp.userData.arm.rotation.x=kp.userData.armL.rotation.x=k.dive?3:1.2;
    if(mine){const runIn=G.phase==='aim'?0:Math.min(1,(G.t-(G.t0||0))*3);shooter.position.set(...W(-1.1,0,12.3-(G.phase==='aim'?0:1.1)));shooter.rotation.y=-.35}
    else{const u=G.phase==='run'?Math.min(1,(G.t-G.runT)/1.25):1;cpuKick.position.set(...W(-2.4+2*u,0,15-3.6*u));cpuKick.rotation.y=-.3}
    bl.position.set(...W(...b.p));
    ret.visible=G.phase==='aim';ret.position.set(...W(G.aimP[0],G.aimP[1],.05));
    const cp=mine?[0,1.75,16.2]:[0,1.85,-4.6],lk=mine?[0,1.1,0]:[0,.9,11];if(!G.cam||G.camMine!==mine){G.cam=cp.slice();G.camMine=mine}
    for(let j=0;j<3;j++)G.cam[j]+=(cp[j]-G.cam[j])*Math.min(1,dt*5);camera.position.set(...W(...G.cam));camera.lookAt(...W(...lk))};
  return G}
GAMES.pens={title:'Penalty shootout',verb:'the penalty shootout',make:makePens,btns:[['hit','Shoot']],exit:[0,14],
  desc:'Five kicks each, then sudden death. Aim with the mouse or your finger, hold Shoot and let go in the green band: too hard and it flies over. When the CPU shoots, tap the goal where you want to dive.',
  keys:'Mouse or arrow keys: aim · hold Space or click, let go in the green band · click the goal to dive · Esc: leave',touch:'Drag to aim, hold Shoot, let go in the green band. In goal, tap where to dive.'};
