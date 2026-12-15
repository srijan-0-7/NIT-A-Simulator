// ---------- textures: original 16x16 pixel art drawn here, one layer per block per face (side, top, bottom) ----------
const TEX2=renderer.capabilities.isWebGL2;
function rng(seed){let h=seed|0;return()=>{h=(h+0x6D2B79F5)|0;let t=Math.imul(h^h>>>15,1|h);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}}
function strHash(s){let h=2166136261;for(const ch of s)h=Math.imul(h^ch.charCodeAt(0),16777619);return h}
const DIRT=[134,96,67],STONE=[125,125,125],GRASS=[92,140,58];
const PETAL={poppy:[200,40,40],red_tulip:[205,45,40],dandelion:[240,210,40],cornflower:[70,100,220],azure_bluet:[235,235,240],oxeye_daisy:[240,240,230],lily_of_the_valley:[245,245,240],orange_tulip:[235,130,40],flowering_azalea:[200,110,180]};
const ORE={coal_ore:[35,35,35],iron_ore:[216,175,147],copper_ore:[200,110,70],lapis_ore:[30,70,180],gold_ore:[250,210,50]};
function drawTex(data,off,name,shape,c,k){
  const R=rng(strHash(name)+k*977);
  const cl=v=>v<0?0:v>255?255:v;
  const P=(x,y,col,f=1,a=255)=>{const i=off+(y*16+x)*4;data[i]=cl(col[0]*f);data[i+1]=cl(col[1]*f);data[i+2]=cl(col[2]*f);data[i+3]=a};
  const fill=(col,lo,hi,a=255)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,col,lo+R()*(hi-lo),a)};
  const col=[c[0],c[1],c[2]];
  const stem=name.replace(/_(slab|stairs|wall|fence|pane|door|trapdoor|carpet|bed)$/,'');
  const wood=/^(oak|spruce|birch|dark_oak|jungle|acacia|mangrove|cherry|pale_oak)$|_planks$/.test(stem)||/^(chest|barrel|crafting_table|lectern)$/.test(name);
  const planks=(cc)=>{for(let y=0;y<16;y++){const b=y>>2,j=(b*7+3)%16,rf=.92+R()*.1;for(let x=0;x<16;x++){let f=rf*(.94+R()*.1);if(y%4===3)f=.68;else if(x===j)f=.72;P(x,y,cc,f)}}};
  const speck=(cc)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const r=R();P(x,y,cc,r<.12?.75:r>.9?1.12:.9+R()*.14)}};
  const border=(cc,f)=>{for(let i=0;i<16;i++){P(i,0,cc,f);P(i,15,cc,f*.92);P(0,i,cc,f);P(15,i,cc,f*.92)}};
  // plants are cut-outs; see-through pixels keep the plant colour so mipmaps do not darken edges
  if(shape===7||name==='vine'){
    fill(col,1,1,0);
    if(name==='vine'){for(let y=0;y<16;y++)for(let x=0;x<16;x++)if(R()<.45)P(x,y,col,.7+R()*.5);return}
    if(name==='sugar_cane'){for(const sx of[3,8,12])for(let y=0;y<16;y++){P(sx,y,col,y%5===0?.7:1.05);P(sx+1,y,col,y%5===0?.6:.9)}return}
    const pet=PETAL[name];
    if(!pet){for(let i=0;i<11;i++){let x=1+(R()*14|0);const h=5+(R()*10|0),lean=R()<.5?-1:1;for(let j=0;j<h;j++){if(j>h*.6&&R()<.4)x=Math.max(0,Math.min(15,x+lean));P(x,15-j,col,.75+R()*.45)}}return}
    const g=[70,120,45];for(let y=7;y<16;y++){P(7,y,g,.95);P(8,y,g,.8)}P(6,11,g);P(5,10,g,.9);P(9,12,g);P(10,11,g,.9);
    for(let y=2;y<8;y++)for(let x=4;x<12;x++){const d=Math.hypot(x-7.5,y-4.5);if(d<2.9)P(x,y,pet,.9+R()*.2)}
    if(/daisy|bluet/.test(name)){P(7,4,[240,200,40]);P(8,5,[240,200,40])}
    return;
  }
  if(name==='water'){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const w=Math.sin((x+y*2.3)*0.8+((y*7)%5))*0.5+.5;P(x,y,[45,95,200],.85+w*.25,175)}return}
  if(/glass/.test(name)){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const e=x===0||y===0||x===15||y===15;const st=(x-y===5||x-y===6||x-y===-7)&&x>2&&x<13;P(x,y,col,e?1.15:st?1.3:1,e?235:st?120:55)}return}
  if(name==='iron_bars'){fill(col,1,1,0);for(let y=0;y<16;y++)for(const x of[1,2,7,8,13,14])P(x,y,[160,162,158],x%2?1:.8);for(let x=0;x<16;x++){P(x,0,[150,150,150]);P(x,15,[130,130,130])}return}
  if(name==='ladder'){fill(col,1,1,0);for(let y=0;y<16;y++){P(2,y,col,.9);P(3,y,col,.75);P(12,y,col,.9);P(13,y,col,.75)}for(let x=4;x<12;x++)for(const y of[2,6,10,14])P(x,y,col,.95);return}
  if(name==='grass_block'){
    if(k===1){fill(GRASS,.82,1.12);return}
    speck(DIRT);if(k===2)return;
    for(let x=0;x<16;x++){const h=3+(R()<.5?1:0)+(R()<.25?1:0);for(let y=0;y<h;y++)P(x,y,GRASS,.85+R()*.25)}
    return;
  }
  if(name==='dirt_path'){if(k===1){fill(col,.88,1.08);return}speck(DIRT);for(let x=0;x<16;x++)P(x,0,col,.95);return}
  if(/^(dirt|mud|coarse_dirt|rooted_dirt)$/.test(name)){speck(col);return}
  if(/_log$|_wood$/.test(stem)){
    if(k){const inner=[col[0]*1.35+20,col[1]*1.3+15,col[2]*1.2+10];for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));const bark=d>6.5;P(x,y,bark?col:inner,bark?.8+R()*.2:(Math.floor(d)%2?.92:1.04))}return}
    for(let x=0;x<16;x++){const cf=.85+R()*.25,dk=R()<.25;for(let y=0;y<16;y++)P(x,y,col,dk?.65+R()*.1:cf*(.94+R()*.1))}
    return;
  }
  if(/leaves/.test(name)){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const r=R();P(x,y,col,r<.18?.55:r>.85?1.25:.8+R()*.3)}return}
  if(name==='bookshelf'&&k===0){planks([162,130,78]);const BK=[[150,40,40],[40,70,140],[50,110,60],[170,140,60],[110,60,120],[60,60,60]];for(const y0 of[1,9]){let x=1;while(x<15){const w=1+(R()*2|0),bc=BK[R()*BK.length|0],h=5+(R()*2|0);for(let i=0;i<w&&x<15;i++,x++)for(let y=y0+6-h;y<y0+6;y++)P(x,y,bc,.85+R()*.25)}}return}
  if(wood||name==='bookshelf'){planks(name==='bookshelf'?[162,130,78]:col);if(name==='crafting_table'&&k===1){for(let i=1;i<15;i++){P(i,1,[80,50,30]);P(i,14,[80,50,30]);P(1,i,[80,50,30]);P(14,i,[80,50,30])}}return}
  if(/brick/.test(stem)&&!/stone_brick|deepslate_brick|end_stone/.test(stem)){
    const mort=/nether/.test(stem)?[40,20,22]:[175,168,158];
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){const row=y>>2,xo=(x+(row%2?4:0))%8;if(y%4===3||xo===7)P(x,y,mort,.9+R()*.15);else P(x,y,col,.88+R()*.22)}
    return;
  }
  if(/stone_brick|deepslate_brick/.test(stem)){
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){const row=y>>3,xo=(x+(row?8:0))%16;if(y%8===7||xo===15)P(x,y,col,.62);else if(y%8===0||xo===0)P(x,y,col,1.1);else P(x,y,col,.9+R()*.16)}
    return;
  }
  if(stem==='cobblestone'||stem==='mossy_cobblestone'){
    const pts=[...Array(9)].map(()=>[R()*16,R()*16,.8+R()*.35]);
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){let a=99,b=99,f=1;for(const p of pts){let dx=Math.abs(x-p[0]),dy=Math.abs(y-p[1]);dx=Math.min(dx,16-dx);dy=Math.min(dy,16-dy);const d=Math.hypot(dx,dy);if(d<a){b=a;a=d;f=p[2]}else if(d<b)b=d}P(x,y,col,b-a<1.1?.55:f*(.93+R()*.1))}
    return;
  }
  if(ORE[name]){speck(STONE);const oc=ORE[name];for(let i=0;i<4;i++){const cx=2+R()*12|0,cy=2+R()*12|0;for(let j=0;j<4;j++)P(Math.min(15,cx+(R()*3|0)),Math.min(15,cy+(R()*3|0)),oc,.85+R()*.3)}return}
  if(/^(polished_|smooth_)/.test(stem)||/^quartz/.test(stem)){
    if(stem==='quartz_pillar'&&k===0){fill(col,.96,1.03);for(let y=0;y<16;y++){P(0,y,col,.85);P(15,y,col,.85);P(5,y,col,.93);P(10,y,col,.93)}return}
    fill(col,.95,1.04);border(col,stem==='smooth_stone'?.78:.88);return;
  }
  if(/sandstone/.test(stem)){if(k===1||stem==='smooth_sandstone'){fill(col,.94,1.06);return}for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,col,(y<4?1.06:y===11||y===12?.86:.97)+R()*.06);return}
  if(/concrete$/.test(stem)){fill(col,.975,1.02);return}
  if(/terracotta$/.test(stem)){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,col,R()<.08?.86:.94+R()*.08);return}
  if(/wool$/.test(stem)||/_(carpet|bed)$/.test(name)){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,col,((x+y)%4===0||(x-y+16)%4===0?.9:1)*(.93+R()*.1));return}
  if(/^(iron_block|gold_block|copper_block)$/.test(name)){fill(col,.97,1.03);border(col,.82);for(let i=2;i<7;i++)P(i,9-i,col,1.18);return}
  if(/cut_copper$/.test(stem)){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,col,(x%8===7||y%8===7)?.72:(x%8===0||y%8===0)?1.1:.95+R()*.08);return}
  if(name==='hay_block'){if(k){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,col,.85+R()*.3);return}for(let x=0;x<16;x++){const f=.8+R()*.35;for(let y=0;y<16;y++){const band=y===3||y===12;P(x,y,band?[150,40,30]:col,band?1:f*(.95+R()*.1))}}return}
  if(name==='sea_lantern'||name==='glowstone'){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const e=x%8===0||y%8===0;P(x,y,col,e?.8:(x===y||x===15-y)?1.25:1.05+R()*.1)}return}
  if(/^(furnace|smoker)$/.test(name)){speck(STONE);if(k===0)for(let y=9;y<14;y++)for(let x=4;x<12;x++)P(x,y,[30,28,26],y===13?1.8:1);if(k===1)border(STONE,.7);return}
  if(name==='lily_pad'){fill(col,1,1,0);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.hypot(x-7.5,y-7.5);if(d<7.2&&!(x>7&&Math.abs(y-7.5)<1.2))P(x,y,col,.85+R()*.3)}return}
  if(/^(stone|andesite|diorite|granite|deepslate|tuff|calcite)$/.test(stem)){speck(col);return}
  if(stem==='gravel'){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,col,R()<.3?.7:R()<.3?1.2:.95);return}
  if(/moss|prismarine/.test(stem)){fill(col,.8,1.15);return}
  fill(col,.9,1.1);
}
function buildAtlas(){
  const L=256*3,data=new Uint8Array(16*16*4*L);
  PAL.forEach(([name,s,c],id)=>{if(s)for(let k=0;k<3;k++)drawTex(data,(id*3+k)*1024,name,s,c,k)});
  data.fill(128,255*3*1024,256*3*1024);
  const t=new THREE.DataTexture2DArray(data,16,16,L);
  t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestMipmapLinearFilter;
  t.generateMipmaps=true;t.needsUpdate=true;
  return{t,data};
}
function swatch(id){ // a picture of a block's side texture, for the hotbar
  const cv=document.createElement('canvas');cv.width=cv.height=16;const x=cv.getContext('2d'),im=x.createImageData(16,16);
  im.data.set(atlasData.subarray(id*3*1024,id*3*1024+1024));x.putImageData(im,0,0);return cv.toDataURL();
}
let atlasData=null;
