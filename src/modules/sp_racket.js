const SP={
  bad:{L:6.7,W:2.59,net:1.524,netW:3.1,k:0.21,g:9.8,win:0.2,reach:1.15,first:11,cap:15,base:3.6,spd:5.4,xs:1,zs:1,smY:1.85,cy:[.3,2.4],czMin:.8,top:3,px:3.4,pzMax:7.6,srvY:1.05,srv:[1.3,2.9,3.1],cam:[.35,4.3,4.4,.15,.7,-1.8]},
  vb:{L:8,W:4,net:2.43,netW:4.6,k:0.038,g:9.8,win:0.22,reach:1.45,first:15,cap:21,base:5.4,spd:6.6,xs:1.5,zs:1.2,smY:2.35,cy:[.45,3.05],czMin:1,top:3.5,px:5.4,pzMax:10,srvY:1.5,srv:[1.6,8.7,6.4],cam:[.3,5.6,6.2,.12,1.2,-2.6]},
  tt:{L:1.37,W:0.7625,H:0.76,net:0.1525,netW:0.915,k:0.12,g:9.8,win:0.17,reach:0.62,first:11,cap:99,base:2.0,spd:3.8}};
function buildRacketHall(){
  const m=MB(),n=MB(),y=75;
  m.box(1046,y,267,1091,y+.01,346,0x8c5a34); // wooden sports floor
  for(const v of VENUES){
    if(v.k==='bad'){
      m.box(v.cx-3.7,y+.01,v.cz-7.4,v.cx+3.7,y+.02,v.cz+7.4,0x2d7a57);
      const ln=(x0,z0,x1,z1)=>m.box(v.cx+x0,y+.02,v.cz+z0,v.cx+x1,y+.03,v.cz+z1,0xf4f4ef),w=.04;
      for(const sx of[-3.05,-2.59,2.59,3.05])ln(sx-w/2,-6.7,sx+w/2,6.7);
      for(const sz of[-6.7,-5.94,-1.98,1.98,5.94,6.7])ln(-3.05,sz-w/2,3.05,sz+w/2);
      ln(-w/2,-6.7,w/2,-1.98);ln(-w/2,1.98,w/2,6.7);
      for(const sx of[-3.1,3.1])m.box(v.cx+sx-.04,y,v.cz-.04,v.cx+sx+.04,y+1.56,v.cz+.04,0xd8d8d8);
      m.box(v.cx-3.1,y+1.49,v.cz-.012,v.cx+3.1,y+1.55,v.cz+.012,0xffffff);
      n.box(v.cx-3.06,y+.79,v.cz-.004,v.cx+3.06,y+1.49,v.cz+.004,0x111418);
    }else if(v.k==='tt'){
      const s=SP.tt,H=y+s.H;
      m.box(v.cx-2.8,y+.01,v.cz-5.2,v.cx+2.8,y+.02,v.cz+5.2,0x8e2f2b);
      m.box(v.cx-s.W,H-.03,v.cz-s.L,v.cx+s.W,H,v.cz+s.L,0x1d4f8f);
      const ln=(x0,z0,x1,z1)=>m.box(v.cx+x0,H,v.cz+z0,v.cx+x1,H+.003,v.cz+z1,0xffffff);
      ln(-s.W,-s.L,-s.W+.02,s.L);ln(s.W-.02,-s.L,s.W,s.L);ln(-s.W,-s.L,s.W,-s.L+.02);ln(-s.W,s.L-.02,s.W,s.L);ln(-.0015,-s.L,.0015,s.L);
      for(const lx of[-.6,.6])for(const lz of[-1.1,1.1])m.box(v.cx+lx-.03,y,v.cz+lz-.03,v.cx+lx+.03,H-.03,v.cz+lz+.03,0x222222);
      for(const sx of[-.915,.915])m.box(v.cx+sx-.015,H,v.cz-.015,v.cx+sx+.015,H+.155,v.cz+.015,0x222222);
      m.box(v.cx-.915,H+.14,v.cz-.006,v.cx+.915,H+.155,v.cz+.006,0xffffff);
      n.box(v.cx-.915,H,v.cz-.003,v.cx+.915,H+.14,v.cz+.003,0x14181e);
    }
  }
  for(let z=272;z<=340;z+=8)for(const x of[1053,1068,1083])m.box(x-1.6,86.3,z-.3,x+1.6,86.5,z+.3,0xfff4d6);
  scene.add(m.mesh());const nm=n.mesh(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true,opacity:.55,depthWrite:false}));nm.renderOrder=2;scene.add(nm);
}
function mkShuttle(kind){const g=new THREE.Group();
  if(kind==='bad'){const c=new THREE.Mesh(new THREE.SphereGeometry(.03,10,8),new THREE.MeshBasicMaterial({color:0xf3eee0}));c.position.z=.02;
    const cg=new THREE.ConeGeometry(.045,.08,12,1,true);cg.rotateX(Math.PI/2);const k=new THREE.Mesh(cg,new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}));k.position.z=-.035;g.add(c,k);g.scale.setScalar(1.8)}
  else{g.add(new THREE.Mesh(new THREE.SphereGeometry(.022,12,10),new THREE.MeshBasicMaterial({color:0xff9a2e})));g.scale.setScalar(1.5)}
  scene.add(g);return g}
function icBad(b,sp,s){let[x,y,z]=b.p,[vx,vy,vz]=b.v,t=0,c=null;const dt=1/120;
  while(t<5){const S=Math.hypot(vx,vy,vz),k=sp.k*S;vx-=k*vx*dt;vy-=(sp.g+k*vy)*dt;vz-=k*vz*dt;x+=vx*dt;y+=vy*dt;z+=vz*dt;t+=dt;
    if(!c&&s*z>sp.czMin&&y<=sp.cy[1]&&y>=sp.cy[0])c={x,y,z,t};
    if(y<=0){if(!c)c={x,y:sp.cy[0],z,t:t-.05};c.out=!(s*z>0&&Math.abs(x)<=sp.W+.02&&Math.abs(z)<=sp.L+.02);return c}}
  return c}
function icTT(b,sp,s){let[x,y,z]=b.p,[vx,vy,vz]=b.v,t=0,bn=0,py=y;const dt=1/240,H=sp.H,r=.02;
  while(t<3){const S=Math.hypot(vx,vy,vz),k=sp.k*S;vx-=k*vx*dt;vy-=(sp.g+k*vy)*dt;vz-=k*vz*dt;x+=vx*dt;y+=vy*dt;z+=vz*dt;t+=dt;
    if(y<=H+r&&vy<0&&py>H-.03&&Math.abs(x)<=sp.W&&Math.abs(z)<=sp.L){if(s*z<0||bn)return null;bn=1;y=H+r;vy=-vy*.88;vx*=.97;vz*=.97}
    if(bn&&(s*z>=sp.L+.1||(vy<0&&y<H+.16&&s*z>=sp.L-.8)))return{x,y,z,t};
    if(y<=0)return null;py=y}
  return null}
function setupServe(){const G=game,sp=G.sp,i=G.server,s=i?-1:1;
  G.srv=[[0,0],[0,0]];
  if(G.kind==='bad'){const sx=(G.score[i]%2===0?1:-1)*sp.srv[0]*s;G.srv[i]=[sx,s*sp.srv[1]];G.srv[1-i]=[-sx,-s*sp.srv[2]]}
  else{const sx=(Math.random()<.5?-1:1)*.3;G.srv[i]=[sx,s*(sp.L+.45)];G.srv[1-i]=[0,-s*(sp.L+.6)]}
  for(let k=0;k<2;k++){G.pl[k].x=G.srv[k][0];G.pl[k].z=G.srv[k][1]}
  G.state='serve';G.serveAt=G.t+1.3;G.ci=null;G.ai=null;G.hitter=null;G.recv=null;G.tc=null;hud()}
function aimIn(){let a=0;if(keys.KeyA||keys.ArrowLeft)a-=1;if(keys.KeyD||keys.ArrowRight)a+=1;if(Math.abs(joy.x)>.3)a=Math.sign(joy.x);return a}
function shot(i,kind,q,err,isServe){
  const G=game,sp=G.sp,s=i?-1:1,o=G.pl[1-i],p=G.b.p,bad=G.kind==='bad';
  const L=[p[0],Math.max(p[1],bad?sp.cy[0]:sp.H+.03),p[2]];G.b.p=L;
  let ax;if(isServe&&bad)ax=null;else if(i===0){const a=aimIn();ax=a!==0?a:(o.x>0?-1:1)*(.4+Math.random()*.6)}else ax=(G.pl[0].x>0?-1:1)*(.35+Math.random()*.65);
  if(i===0&&q<.3&&ax!==null)ax+=(Math.random()-.5)*1.2;
  const E=T=>err?(Math.random()<.5?[T[0],-s*(sp.L+.35+Math.random()*(bad?.9:.4))]:[Math.sign(T[0]||1)*(sp.W+(bad?.35:.12)+Math.random()*(bad?.5:.2)),T[1]]):T;
  let v=null,smash=false,r,T;
  if(bad){const X=sp.xs,Z=sp.zs,tx=x=>Math.max(-2.45*X,Math.min(2.45*X,x)),ok=r=>r.r.netY!==null&&r.r.netY>sp.net+.07;
    if(isServe){const dx=-G.srv[i][0]*.95;
      if(kind==='drop'){T=[dx,-s*2.4*Z];for(let th=.35;th<1.25&&!v;th+=.12){r=solve(L,T,sp,0,'ang',th);if(ok(r))v=r.v}}
      if(!v){T=[dx,-s*5.6*Z];v=solve(L,T,sp,0,'ang',1.0).v}}
    else{
      if(kind==='hit'&&L[1]>=sp.smY&&q>=.55){T=E([tx(ax*1.9*X),-s*(2.4+Math.random()*2.6)*Z]);r=solve(L,T,sp,0,'spd',19+9*q);if(ok(r)){v=r.v;smash=true}}
      if(!v&&kind==='drop'){T=E([tx(ax*1.6*X),-s*(1.1+(1-q)*.9)*Z]);for(let th=.25;th<1.25&&!v;th+=.15){r=solve(L,T,sp,0,'ang',th);if(ok(r))v=r.v}}
      if(!v){T=E([tx(ax*1.9*X),-s*(q<.3?3.6:5.1+q*1.3)*Z]);v=solve(L,T,sp,0,'ang',q<.3?1.05:.9).v}}}
  else{const H=sp.H,tx=x=>Math.max(-.66,Math.min(.66,x)),ok=r=>r.r.netY!==null&&r.r.netY>H+sp.net+.025,yE=H+.02;
    if(isServe){T=[(Math.random()-.5)*.8,-s*(kind==='drop'?.65:.95)];for(let s0=kind==='drop'?4:5.8;s0>2&&!v;s0*=.88){r=solve(L,T,sp,yE,'spd',s0);if(ok(r))v=r.v}}
    else{
      if(kind==='hit'&&L[1]>H+.22&&q>=.6){T=E([tx(ax*.6),-s*(.85+Math.random()*.35)]);r=solve(L,T,sp,yE,'spd',10.5+3*q);if(ok(r)){v=r.v;smash=true}}
      if(!v&&kind==='drop'){T=E([tx(ax*.45),-s*.62]);for(let th=.2;th<1.15&&!v;th+=.15){r=solve(L,T,sp,yE,'ang',th);if(ok(r))v=r.v}}
      if(!v){T=E([tx(ax*.6),-s*(.7+.5*q)]);for(let s0=6.8+1.8*q;s0>2.5&&!v;s0*=.85){r=solve(L,T,sp,yE,'spd',s0);if(ok(r))v=r.v}}}
    if(!v)v=solve(L,T,sp,yE,'ang',.6).v}
  G.b.v=v;G.state='play';G.hitter=i;G.recv=1-i;G.bounces=[0,0];G.lastSmash=smash;G.sw[i]=G.t;G.hitT=G.t;G.cool=0;
  sfx(G.kind==='tt'?'tt':smash?'smash':G.vb?'thud':'hit');if(smash)flash(G.vb?(i===0?'Spike!':'CPU spike!'):(i===0?'Smash!':'CPU smash!'),800);
  plan()}
function aiKind(ci){const G=game,r=Math.random(),lv=G.lv;
  if(G.kind==='bad')return ci.y>=G.sp.smY+.1&&r<[.25,.4,.55][lv]?'hit':(Math.random()<.6?'hit':'drop');
  return ci.y>G.sp.H+.3&&r<[.2,.35,.5][lv]?'hit':(Math.random()<.78?'hit':'drop')}
function plan(){const G=game,s=G.recv?-1:1;G.ci=G.kind==='bad'?icBad(G.b,G.sp,s):icTT(G.b,G.sp,s);G.tc=G.ci?G.t+G.ci.t:null;G.ai=null;
  if(G.recv===1&&G.ci){const lv=G.lv,w=G.sp.win,j=gauss()*w*[.75,.45,.28][lv],leave=G.ci.out&&Math.random()<[.5,.75,.9][lv];
    const kind=aiKind(G.ci);let q=1-Math.min(1,Math.abs(j)/w);if(G.kind==='bad'&&kind==='hit'&&G.ci.y>=G.sp.smY+.1&&Math.random()<[.25,.4,.55][lv])q=Math.max(q,.7);
    G.ai={react:G.t+(G.kind==='tt'?[.16,.1,.06]:[.32,.22,.13])[lv],hitAt:G.tc+j,go:!leave&&Math.abs(j)<w,q,err:Math.random()<[.16,.09,.05][lv],done:false,kind}}}
function canHit(i){const G=game,sp=G.sp,P=G.pl[i],s=i?-1:1,b=G.b.p;
  if(G.tc===null||Math.abs(G.t-G.tc)>sp.win+.02)return false;
  if(G.kind==='tt'&&G.bounces[i]<1)return false;
  const dx=b[0]-(P.x+s*.32),dz=b[2]-(P.z-s*.12);
  return Math.hypot(dx,G.kind==='tt'?Math.max(0,Math.abs(dz)-.5):dz)<sp.reach&&b[1]>(G.kind==='bad'?.12:sp.H-.25)&&b[1]<(G.kind==='bad'?sp.top:sp.H+1.1)}
function pressR(kind){const G=game;if(!G)return;
  if(G.state==='serve'){if(G.server===0)shot(0,kind,1,false,true);return}
  if(G.state!=='play'||G.t<G.cool)return;
  if(G.recv===0&&G.ci&&canHit(0))shot(0,kind,1-Math.min(1,Math.abs(G.t-G.tc)/G.sp.win),false,false);
  else{G.sw[0]=G.t;G.cool=G.t+.3}}
function pointTo(i,reason){const G=game;if(G.state!=='play')return;G.state='point';G.score[i]++;G.rallyWinner=i;G.nextAt=G.t+1.7;G.ci=null;G.ai=null;G.tc=null;
  flash((i===0?'Your point':'CPU point')+(reason?' · '+reason:''));sfx(i===0?'win':'lose');hud()}
function nextRally(){const G=game,[a,b]=G.score,sp=G.sp,m=Math.max(a,b);
  if((m>=sp.first&&Math.abs(a-b)>=2)||m>=sp.cap){finish(a>b,a>b?`You win ${a}–${b}`:`CPU wins ${b}–${a}`);return}
  if(G.kind==='bad')G.server=G.rallyWinner;else{const tot=a+b;G.server=((a>=10&&b>=10)?tot:Math.floor(tot/2))%2===0?G.first:1-G.first}
  setupServe()}
function ballStep(h){const G=game,sp=G.sp,b=G.b,p=b.p,v=b.v,rules=G.state==='play';
  const S=Math.hypot(v[0],v[1],v[2]),k=sp.k*S;v[0]-=k*v[0]*h;v[1]-=(sp.g+k*v[1])*h;v[2]-=k*v[2]*h;
  const pz=p[2],py=p[1];p[0]+=v[0]*h;p[1]+=v[1]*h;p[2]+=v[2]*h;
  if(G.kind==='bad'){
    if(rules&&(pz>0)!==(p[2]>0)&&p[1]<sp.net&&Math.abs(p[0])<sp.netW){p[2]=pz>0?.05:-.05;b.v=[0,-1,0];pointTo(1-G.hitter,'Net');return}
    if(p[1]<=0){p[1]=0;b.v=[0,0,0];if(!rules)return;const side=p[2]>0?0:1;
      if(side===G.hitter)pointTo(1-G.hitter,'Short');
      else{const inn=Math.abs(p[0])<=sp.W+.02&&Math.abs(p[2])<=sp.L+.02;pointTo(inn?G.hitter:1-G.hitter,inn?(G.lastSmash?'Smash winner':'In'):'Out')}}
    return}
  const H=sp.H,r=.02;
  if(rules&&(pz>0)!==(p[2]>0)&&p[1]<H+sp.net&&p[1]>H-.05&&Math.abs(p[0])<sp.netW){p[2]=pz>0?.03:-.03;b.v=[v[0]*.2,0,-v[2]*.12];pointTo(1-G.hitter,'Net');return}
  if(p[1]<=H+r&&v[1]<0&&py>H-.03&&Math.abs(p[0])<=sp.W&&Math.abs(p[2])<=sp.L){p[1]=H+r;v[1]=-v[1]*.88;v[0]*=.97;v[2]*=.97;sfx('tick');
    if(rules){const side=p[2]>0?0:1;if(side===G.hitter)pointTo(1-G.hitter,'Own side');else if(++G.bounces[side]>=2)pointTo(G.hitter,'Winner')}}
  if(p[1]<=r){p[1]=r;v[1]=-v[1]*.45;v[0]*=.8;v[2]*=.8;
    if(rules){const rs=1-G.hitter;pointTo(G.bounces[rs]>=1?G.hitter:1-G.hitter,G.bounces[rs]>=1?'Winner':'Missed the table')}}}
function movePlayers(dt){const G=game,sp=G.sp;
  for(let i=0;i<2;i++){const P=G.pl[i],s=i?-1:1;let tx,tz;
    if(G.state==='serve'){tx=G.srv[i][0];tz=G.srv[i][1]}
    else if(G.state==='play'&&G.recv===i&&G.ci&&(i===0||(G.ai&&G.t>=G.ai.react))){tx=G.ci.x-s*.32;tz=G.ci.z+s*.12}
    else{tx=0;tz=s*sp.base}
    let mx=0,mz=0;
    if(i===0&&G.state==='play'){if(keys.KeyA||keys.ArrowLeft)mx-=1;if(keys.KeyD||keys.ArrowRight)mx+=1;if(keys.KeyW||keys.ArrowUp)mz-=1;if(keys.KeyS||keys.ArrowDown)mz+=1}
    const spd=i===0?sp.spd:sp.spd*(G.kind==='tt'?[.85,.97,1.1]:[.72,.86,1])[G.lv];
    if(mx||mz){const l=Math.hypot(mx,mz);P.x+=mx/l*spd*dt;P.z+=mz/l*spd*dt}
    else{const dx=tx-P.x,dz=tz-P.z,d=Math.hypot(dx,dz),st=Math.min(d,spd*dt);if(d>1e-3){P.x+=dx/d*st;P.z+=dz/d*st}}
    if(G.kind==='bad'){P.x=Math.max(-sp.px,Math.min(sp.px,P.x));P.z=s*Math.max(.45,Math.min(sp.pzMax,s*P.z))}
    else{P.x=Math.max(-1.7,Math.min(1.7,P.x));P.z=s*Math.max(sp.L+.28,Math.min(sp.L+2.6,s*P.z))}}}
function stepR(dt){const G=game,sp=G.sp,v=G.v,Y=v.y;
  if(G.state!=='over')movePlayers(dt);
  if(G.state==='serve'){const P=G.pl[G.server],s=G.server?-1:1;G.b.p=[P.x+s*.32,G.kind==='bad'?sp.srvY:sp.H+.22,P.z-s*.12];G.b.v=[0,0,0];
    if(G.server===1&&G.t>G.serveAt)shot(1,Math.random()<(G.kind==='tt'?.15:.3)?'drop':'hit',1,false,true)}
  else if(G.state==='play'||G.state==='point'){const n=Math.ceil(dt/.004),h=dt/n;for(let i=0;i<n;i++)ballStep(h);
    if(G.state==='play'&&G.t-G.hitT>7)pointTo(1-G.hitter,'');
    if(G.state==='point'&&G.t>G.nextAt)nextRally()}
  if(G.state==='play'&&G.recv===1&&G.ai&&!G.ai.done&&G.t>=G.ai.hitAt){G.ai.done=true;if(G.ai.go&&canHit(1))shot(1,G.ai.kind,G.ai.q,G.ai.err,false);else G.sw[1]=G.t}
  // visuals
  for(let i=0;i<2;i++){const P=G.pl[i],m=P.m,arm=m.userData.arm,ph=(G.t-G.sw[i])/.24;m.position.set(v.cx+P.x,Y,v.cz+P.z);m.rotation.y=i?Math.PI:0;
    const wind=(G.state==='play'&&G.recv===i&&G.tc!==null&&G.tc-G.t<.45&&G.tc-G.t>-.25)||(G.state==='serve'&&G.server===i);
    if(G.kind==='bad'){arm.rotation.y=0;arm.rotation.x=ph>=0&&ph<1?3.5-2.7*ph:ph>=1&&ph<2?.8+.5*(ph-1):wind?3.4:1.3}
    else{arm.rotation.x=1.15;arm.rotation.y=ph>=0&&ph<1?-1+1.9*ph:ph>=1&&ph<2?.9-.9*(ph-1):wind?-1:0}}
  const b=G.b.p,bm=G.bm;bm.position.set(v.cx+b[0],Y+b[1],v.cz+b[2]);
  if(G.kind==='bad'){const w=G.b.v;if(Math.hypot(w[0],w[1],w[2])>.5)bm.lookAt(bm.position.x+w[0],bm.position.y+w[1],bm.position.z+w[2])}
  const onT=G.kind==='tt'&&Math.abs(b[0])<=sp.W&&Math.abs(b[2])<=sp.L&&b[1]>=sp.H-.01;const gl=G.vb?.075:.03;G.sh.position.set(v.cx+b[0],Y+(onT?sp.H+.005:gl),v.cz+b[2]);
  const Hm=G.pl[0];G.ring.position.set(v.cx+Hm.x+.32,Y+gl,v.cz+Hm.z-.12);
  let col=0x8a8f98;if(G.state==='play'&&G.recv===0&&G.tc!==null){const d=G.tc-G.t;if(Math.abs(d)<=sp.win&&(G.kind==='bad'||G.bounces[0]>=1))col=0x3ddc84;else if(d>0&&d<.55)col=0xffc93c}
  else if(G.state==='serve'&&G.server===0)col=0x3ddc84;G.ring.material.color.setHex(col);
  G.mark.visible=G.state==='play'&&G.recv===0&&!!G.ci;if(G.mark.visible)G.mark.position.set(v.cx+G.ci.x,Y+gl,v.cz+G.ci.z);
  const c=sp.cam,cp=G.kind==='bad'?[Hm.x*c[0],c[1],sp.L+c[2]]:[Hm.x*.5-.7,sp.H+2.15,sp.L+3.2],lk=G.kind==='bad'?[Hm.x*c[3],c[4],c[5]]:[Hm.x*.1,sp.H-.1,-.9];
  if(!G.cam)G.cam=cp.slice();for(let k=0;k<3;k++)G.cam[k]+=(cp[k]-G.cam[k])*Math.min(1,dt*3);
  camera.position.set(v.cx+G.cam[0],Y+G.cam[1],v.cz+G.cam[2]);camera.lookAt(v.cx+lk[0],Y+lk[1],v.cz+lk[2]);
}
function makeRacket(v,lv){const vb=v.k==='volley',sp=SP[vb?'vb':v.k],first=Math.random()<.5?0:1,tt=v.k==='tt';
  const G={kind:vb?'bad':v.k,vb,sp,lv,t:0,score:[0,0],first,server:first,rallyWinner:first,state:'serve',sw:[-9,-9],cool:0,bounces:[0,0],hitT:0,cam:null,
    pl:[{x:0,z:sp.base,m:mkPlayer(0xe8682a,0x1d2a44,vb?'none':v.k,{ghost:tt,num:vb})},{x:0,z:-sp.base,m:mkPlayer(0x2a6fd6,0x202020,vb?'none':v.k,{num:vb})}],b:{p:[0,1,0],v:[0,0,0]},bm:vb?ball(.105,0xf4f1e6,{seam:0x2f6fd0}):mkShuttle(v.k),
    sh:flat(new THREE.CircleGeometry(tt?.03:.09,16),0x000000,.35),ring:flat(new THREE.RingGeometry(tt?.2:vb?.6:.42,tt?.25:vb?.74:.52,32),0x8a8f98,.9),
    mark:flat(new THREE.RingGeometry(tt?.06:.16,tt?.09:.22,24),0xffffff,.6)};
  G.objs=[G.pl[0].m,G.pl[1].m,G.bm,G.sh,G.ring,G.mark];
  G.step=stepR;G.down=k=>{if(k==='hit'||k==='drop')pressR(k)};
  G.hud=()=>[`You ${G.score[0]}  :  ${G.score[1]} CPU`,`${G.v.n} · first to ${sp.first} · ${['Easy','Normal','Hard'][G.lv]} · ${G.server===0?'your':'CPU'} serve`];
  G.start=()=>{setupServe();flash(G.server===0?'You serve first':'CPU serves first')};
  return G}
GAMES.bad={title:'Badminton',verb:'badminton',make:makeRacket,btns:[['hit','Hit'],['drop','Drop']],exit:[4.6,0],
  desc:'Your player runs to the shuttle for you. Hit when the ring at your feet turns green: a well-timed hit on a high shuttle becomes a smash. Drop plays it short over the net. Rally points, first to 11, win by 2.',
  keys:'Space or click: hit when the ring turns green · Shift or right click: drop · A / D: aim · Esc: leave',touch:'Tap Hit or Drop when the ring turns green.'};
GAMES.tt={title:'Table tennis',verb:'table tennis',make:makeRacket,btns:[['hit','Hit'],['drop','Push']],exit:[2.7,0],
  desc:'Your player moves to the ball for you. Let it bounce on your side, then hit when the ring turns green: well timed on a high ball is a smash. Push plays it short. First to 11, win by 2.',
  keys:'Space or click: hit when the ring turns green · Shift or right click: push · A / D: aim · Esc: leave',touch:'Tap Hit or Push when the ring turns green.'};
GAMES.volley={title:'Volleyball',verb:'volleyball',make:makeRacket,btns:[['hit','Hit'],['drop','Tip']],exit:[6,0],
  desc:'One on one, beach style: your player runs under the ball for you. Hit when the ring turns green, and a well-timed hit on a high ball becomes a spike. Tip drops it just over the net. Rally points, first to 15, win by 2.',
  keys:'Space or click: hit when the ring turns green · Shift or right click: tip · A / D: aim · Esc: leave',touch:'Tap Hit or Tip when the ring turns green.'};
