
// ---------- home screen: block logo, pixel icons, button textures and the rotating landmark backdrop ----------
const home=(()=>{
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 // Pixel icons: one letter per pixel, '.' is empty. An outline is added around every icon.
 const PAL={a:'#f2c94c',A:'#b8862b',c:'#e2b33c',n:'#203a6e',w:'#f4f4f0',s:'#b8c2cc',h:'#7a4b25',r:'#c8372d',y:'#ffd23f',o:'#ff8c2a',p:'#d4577f',d:'#30302e',t:'#ead9a6',g:'#4eae3b',G:'#2f7d2a',u:'#4aa3df',B:'#b07a3e',D:'#6e4a22',l:'#d2ff52'};
 function svg(rows){
  const h=rows.length+2,w=rows[0].length+2,at=(x,y)=>y>=1&&y<=rows.length&&x>=1&&x<=rows[0].length&&rows[y-1][x-1]!=='.';
  let out='';
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(at(x,y))out+=`<rect x="${x}" y="${y}" width="1" height="1" fill="${PAL[rows[y-1][x-1]]}"/>`;
   else if(at(x-1,y)||at(x+1,y)||at(x,y-1)||at(x,y+1))out+=`<rect x="${x}" y="${y}" width="1" height="1" fill="#141414"/>`;
  }
  return`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${out}</svg>`)}")`;
 }
 const arrow=[];for(let y=0;y<9;y++){let r='';for(let x=0;x<9;x++)r+=(y<2&&x>=3)||(x>=7&&y<=5)?'a':(x+y>=7&&x+y<=9&&x<8&&y>0)?'A':'.';arrow.push(r)}
 function racket(){const R=[];for(let y=0;y<13;y++){let r='';for(let x=0;x<13;x++){const d=Math.hypot(x-8.5,y-4.5),h=Math.abs(x+y-13)<=.5;
   r+=d<=2.3?((x+y)%2?'s':'d'):d<=3.4?'w':h&&x<=5&&x>=1?(x<=3?'r':'h'):'.'}R.push(r)}return R}
 const ICONS={
  go:arrow,
  socialStart:racket(),
  go2:['...cccc...','.cyyyyyyc.','.yyyyyyyy.','cyyyydyyyc','cyyyydyyyc','cyyyyddyyc','cyyyyyyyyc','.yyyyyyyy.','.cyyyyyyc.','...cccc...'],
  quickPlay:['..wwww..','.wrwwrw.','wrwwwwrw','wrwwwwrw','wrwwwwrw','wrwwwwrw','.wrwwrw.','..wwww..'],
  quickMap:['tttttttttt','tggtttuutt','tgggtuuutt','ttggttuttt','ttrtttgggt','trrrttggtt','tttttttttt'],
  quickPlaces:['BBBBBBBB..','BDDDDDDBB.','BBBBBBBBBB','BDDDDDDBB.','BBBBBBBB..','...hh.....','...hh.....','..hhhh....'],
  kpGo:['....y....','...ggg...','..ggrgg..','.ggggggg.','...ggg...','..ggggu..','.gyggggg.','gggggGrgg','....h....','....h....'],
  svSurvival:['..sssss...','.s.....s..','.....hs...','....h..s..','...h......','..h.......','.h........','h.........'],
  svCreative:['gggggggg','gGgggGgg','GGgGGGgG','BDBBDBBB','BBBDBBDB','DBBBBDBB','BBDBBBBD','BBBBDBBB'],
  svNew:['r.....r','.r...r.','..r.r..','...r...','..r.r..','.r...r.','r.....r'],
 };
 for(const[id,rows]of Object.entries(ICONS))$(id).style.setProperty('--ic',svg(rows));
 // Blocky surfaces for the buttons, drawn as 16x16 pixel noise.
 function tex(cols,edge){const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');
  for(let i=0;i<16;i++)for(let j=0;j<16;j++){x.fillStyle=cols[rnd()*cols.length|0];x.fillRect(i,j,1,1)}
  if(edge){x.fillStyle=edge;for(let i=0;i<16;i++)if(rnd()<.5)x.fillRect(i,15,1,1)}
  return`url(${c.toDataURL()})`}
 const root=document.documentElement.style;
 root.setProperty('--stone',tex(['#727272','#6d6d6d','#767676','#707070','#7a7a7a','#6a6a6a']));
 root.setProperty('--stoneHi',tex(['#868ca6','#8188a2','#8b91ab','#858ba5','#9096af','#7e859f']));
 root.setProperty('--grass',tex(['#74992c','#6f9429','#799e30','#72972b','#7ea333','#6b9026']));
 root.setProperty('--grassHi',tex(['#86ad37','#81a834','#8bb23b','#84ab36','#90b73e','#7da331']));

 // ---- the AFTER / HOURS logo, drawn in blocks ----
 const GLYPH={
  A:['.#####.','#######','##...##','#######','##...##','##...##','##...##'],
  F:['#######','#######','##.....','#####..','##.....','##.....','##.....'],
  T:['#######','#######','..###..','..###..','..###..','..###..','..###..'],
  E:['#######','#######','##.....','#####..','##.....','#######','#######'],
  R:['######.','#######','##...##','######.','##.##..','##..##.','##...##'],
  H:['##...##','##...##','##...##','#######','##...##','##...##','##...##'],
  O:['.#####.','#######','##...##','##...##','##...##','#######','.#####.'],
  U:['##...##','##...##','##...##','##...##','##...##','#######','.#####.'],
  S:['.######','#######','##.....','.#####.','.....##','#######','######.'],
 };
 function drawLogo(){
  const cv=$('logo'),C=24,O=C*.42,DX=C*.28,DY=C*.8,M=O+C*.6,GAP=.7,PITCH=7+GAP,LINE=8.5;
  const words=[
   {w:'AFTER',face:['#f4f3ef','#d6d4cf','#a9a7a2'],side:'#55534f',crack:'#6d6a66'},
   {w:'HOURS',face:['#f2ff6e','#c6f22c','#79bf17'],side:'#3a6510',crack:'#5f9a14',glow:'#c8ff3a'}];
  const width=5*7+4*GAP;cv.width=Math.round(width*C+M+C*2);cv.height=Math.round((LINE+7)*C+M+C*2);
  const x=cv.getContext('2d');seed=29;
  words.forEach((W,li)=>{
   const cells=[],key=new Set();
   [...W.w].forEach((ch,k)=>GLYPH[ch].forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='#'){const a=M+(k*PITCH+i)*C,b=M+(li*LINE+j)*C;cells.push([a,b,k]);key.add(k+':'+i+':'+j)}})));
   const top=M+li*LINE*C,face=new Path2D();for(const[a,b]of cells)face.rect(a,b,C+.6,C+.6);
   // outline around face and extrusion
   x.fillStyle='#0b0b0b';for(const[a,b]of cells)x.fillRect(a-O,b-O,C+2*O+DX,C+2*O+DY);
   // extrusion: darker slab below and to the right
   const sg=x.createLinearGradient(0,top,0,top+7*C+DY);sg.addColorStop(0,W.side);sg.addColorStop(1,'#151514');
   x.fillStyle=sg;for(const[a,b]of cells)x.fillRect(a+DX,b+DY,C,C);
   if(W.glow){x.save();x.shadowColor=W.glow;x.shadowBlur=C*2.2;x.globalAlpha=.55;x.fillStyle=W.glow;x.fill(face);x.restore()}
   const g=x.createLinearGradient(0,top,0,top+7*C);g.addColorStop(0,W.face[0]);g.addColorStop(.5,W.face[1]);g.addColorStop(1,W.face[2]);
   x.fillStyle=g;x.fill(face);
   x.save();x.clip(face);
   // soft block shading: each cell slightly lighter or darker, like weathered stone
   for(let k=0;k<5;k++)for(let j=0;j<7;j+=2)for(let i=0;i<7;i+=2){const r=rnd();x.fillStyle=r<.5?`rgba(255,255,255,${r*.1})`:`rgba(0,0,0,${(r-.5)*.09})`;x.fillRect(M+(k*PITCH+i)*C,top+j*C,C*2,C*2)}
   // a few chiselled cracks per letter: a jagged dark line with a light lower edge, sometimes branching
   const crack=(px,py,ang,len,lw)=>{const pts=[[px,py]];for(let t=0;t<len;t++){ang+=(rnd()-.5)*1.1;if(rnd()<.3)ang=Math.round(ang/(Math.PI/2))*(Math.PI/2);px+=Math.cos(ang)*C*.55;py+=Math.sin(ang)*C*.55;pts.push([px,py])}
    for(const[col,off,w]of[[W.crack,0,lw],['rgba(255,255,255,.3)',lw*.9,lw*.55]]){x.strokeStyle=col;x.lineWidth=w;x.beginPath();pts.forEach(([u,v],i)=>i?x.lineTo(u+off*.3,v+off):x.moveTo(u+off*.3,v+off));x.stroke()}return pts};
   for(let k=0;k<5;k++){const n=1+(rnd()<.6);for(let c=0;c<n;c++){const pts=crack(M+(k*PITCH+.8+rnd()*5.4)*C,top+(.4+rnd()*1.2+c*3)*C,Math.PI/2+(rnd()-.5)*1.6,4+(rnd()*4|0),C*.12);
    if(rnd()<.6){const q=pts[1+(rnd()*(pts.length-2)|0)];crack(q[0],q[1],(rnd()<.5?0:Math.PI)+(rnd()-.5),2+(rnd()*2|0),C*.09)}}}
   // bevel: bright top edges, dark bottom edges
   for(const[a,b,k]of cells){const i=Math.round((a-M)/C-k*PITCH),j=Math.round((b-top)/C);
    if(!key.has(k+':'+i+':'+(j-1))){x.fillStyle='rgba(255,255,255,.5)';x.fillRect(a,b,C+.6,C*.16)}
    if(!key.has(k+':'+(i-1)+':'+j)){x.fillStyle='rgba(255,255,255,.25)';x.fillRect(a,b,C*.12,C)}
    if(!key.has(k+':'+i+':'+(j+1))){x.fillStyle='rgba(0,0,0,.28)';x.fillRect(a,b+C*.84,C,C*.16)}}
   x.restore();
  });
 }
 (document.fonts&&document.fonts.ready||Promise.resolve()).then(drawLogo);

 // ---- rotating backdrop: the camera drifts past campus landmarks until the player starts ----
 // Eye-level paths, checked against the voxel data so the camera never clips a wall or a tree.
 const spots=[
 {"t":"Knowledge Park","s":"The Christmas tree, the fountain and the Administrative Block","a":[594.4,80.4,1172.1],"b":[584.9,79.6,1171.8],"l":[580,84,1210]},
 {"t":"Central Library","s":"Golden Jubilee Knowledge Centre","a":[867.5,78.4,1276.0],"b":[876.5,77.6,1273.0],"l":[872,84,1240]},
 {"t":"RNT Hostel and Dining Hall","s":"Where the whole campus eats","a":[903.3,83.4,795.1],"b":[912.1,82.6,798.6],"l":[926,86,775]},
 {"t":"ABV Sports Complex","s":"The indoor stadium dome","a":[1118,99,438],"b":[1142,97,432],"l":[1131,86,360]},
 {"t":"CSE Department","s":"Next door to the Library","a":[789.1,83.4,1291.7],"b":[798.4,82.6,1293.6],"l":[808,80,1268]},
 {"t":"Main Gate","s":"Gate No. 1, Jirania","a":[651.5,68.4,1670.0],"b":[660.5,67.6,1667.0],"l":[656,76,1640]}
 ];
 const st={on:false,i:-1,ph:'',t:0,save:null,mark:null,pins:new Set(),cover:false,pre:false},D=18,shot=$('homeShot');
 function put(p,s){player.p.set(...p);const[y,pi]=aim(p,s.l);player.yaw=y;player.pitch=pi;player.v.set(0,0,0);st.mark=[player.p.x,player.p.y,player.p.z,player.yaw,player.pitch]}
 // Share of the chunks around the camera that are meshed and in the scene. Anything further out sits in the fog.
 function covered(){const px=player.p.x-X0,pz=player.p.z-Z0,r=Math.min(R,176);let need=0,have=0;
  for(let cz=Math.floor((pz-r)/32);cz<=Math.floor((pz+r)/32);cz++)for(let cx=Math.floor((px-r)/32);cx<=Math.floor((px+r)/32);cx++){
   if(cx<0||cz<0||cx>=NC||cz>=NZ||Math.hypot(cx*32+16-px,cz*32+16-pz)>r)continue;need++;if(chunks.has(cx+','+cz))have++}
  return need?have/need:1}
 const settled=()=>covered()>=.985&&!meshQueue.length;
 // Terrain tiles for the next place are fetched during the current shot and kept from being unloaded.
 function tilesAround(p){const r=Math.min(R,176)+32,out=[];
  for(let tz=Math.floor((p[2]-Z0-r)/T);tz<=Math.floor((p[2]-Z0+r)/T);tz++)for(let tx=Math.floor((p[0]-X0-r)/T);tx<=Math.floor((p[0]-X0+r)/T);tx++)
   if(tx>=0&&tz>=0&&tx<W.nt&&tz<W.nt)out.push(tx+','+tz);return out}
 function pin(keys){for(const k of keys){if(!pinned.has(k)){pinned.add(k);st.pins.add(k)}loadTile(k).catch(()=>{})}}
 function unpin(keep=[]){const k2=new Set(keep);for(const k of st.pins)if(!k2.has(k)){pinned.delete(k);st.pins.delete(k)}}
 // A still of the current frame covers the 3D view while the camera moves and the next place meshes,
 // then dissolves into the live view: no black frames, no loading text.
 function draw(){try{if(typeof composer!=='undefined'&&composer&&festive&&useGlow())composer.render();else renderer.render(scene,camera)}catch(e){renderer.render(scene,camera)}}
 function cover(){const src=renderer.domElement;shot.width=src.width;shot.height=src.height;draw();shot.getContext('2d').drawImage(src,0,0);
  shot.style.transition='none';shot.style.transform='none';shot.style.opacity='1';void shot.offsetWidth;
  if(!reduceMotion){shot.style.transition='transform 9s linear';shot.style.transform='scale(1.035)'}st.cover=true}
 function uncover(ms){shot.style.transition=`opacity ${ms}ms ease-in-out,transform 9s linear`;shot.style.opacity='0';st.cover=false;
  setTimeout(()=>{if(!st.cover){shot.width=shot.height=1}},ms+60)}
 function go(i){cover();st.i=i;st.t=0;st.ph='load';st.pre=false;const s=spots[i];put(s.a,s);unpin(tilesAround(s.a).concat(tilesAround([st.save[0].x,0,st.save[0].z])))}
 function step(dt){
  if(!ready||!spots.length||tour||game)return false;
  if(!st.on){st.on=true;st.save=[player.p.clone(),player.yaw,player.pitch];pin(tilesAround([player.p.x,0,player.p.z]));pin(tilesAround(spots[0].a));go(0);return true}
  st.t+=dt;const s=spots[st.i],k=reduceMotion?.5:ease(Math.min(1,st.t/D));put(s.a.map((v,i)=>v+(s.b[i]-v)*k),s);
  if(st.ph==='load'){if(st.t>.4&&settled()||st.t>10){st.ph='show';uncover(1600)}}
  else{if(!st.pre&&st.t>3){st.pre=true;pin(tilesAround(spots[(st.i+1)%spots.length].a))}if(st.t>=D)go((st.i+1)%spots.length)}
  return true;
 }
 // Leaving the home screen puts the player back where the game spawned them, unless whatever closed it
 // (a game, the tree, a shared link) has already moved them. The view dissolves into the game the same way.
 function leave(){
  if(!st.on)return;st.on=false;st.i=-1;cover();
  const m=st.mark,p=player.p;
  if(!m||p.x===m[0]&&p.y===m[1]&&p.z===m[2]&&player.yaw===m[3]&&player.pitch===m[4]){p.copy(st.save[0]);player.yaw=st.save[1];player.pitch=st.save[2];player.v.set(0,0,0)}
  unpin();const t0=performance.now();
  (function wait(){if(!st.cover)return;if(settled()&&terrainReady(1)||performance.now()-t0>9000)uncover(900);else requestAnimationFrame(wait)})();
 }
 const covering=()=>st.cover;
 return{step,leave,covering};
})();
