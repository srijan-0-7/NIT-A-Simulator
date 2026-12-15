// ---------- user interface: HUD, inventory and block screens, menus, the frame loop, start-up and the SV API ----------
let hudDirty=true,CUR=null;
// items that have no use in this game yet are left out rather than shown
for(const n of['saddle','firework_rocket','writable_book','honeycomb','scute','amethyst_shard'])delete ITEMS[n];
shaped(['RR','RR'],{R:'rabbit_hide'},'leather',1);
for(let i=RECIPES.length-1;i>=0;i--)if(!ITEMS[RECIPES[i].out])RECIPES.splice(i,1);
const itemName=s=>!s?'':s.name||(s.pot&&POT[s.pot]?(s.id==='splash_potion'?'Splash ':'')+POT[s.pot].n+(s.lv>1?' II':''):null)||(ITEMS[s.id]?ITEMS[s.id].n:title(s.id));
const glint=s=>s&&(s.ench&&Object.keys(s.ench).length||s.id==='enchanted_golden_apple'||s.id==='experience_bottle');
// ---------- pixel icons for the HUD, painted from small templates ----------
function pix(rows,pal,scale=2){const c=document.createElement('canvas');c.width=rows[0].length*scale;c.height=rows.length*scale;const x=c.getContext('2d');
  rows.forEach((r,y)=>[...r].forEach((ch,i)=>{if(ch==='.')return;x.fillStyle=pal[ch];x.fillRect(i*scale,y*scale,scale,scale)}));return c.toDataURL()}
const HEART=['.kk...kk.','kRRk.kRRk','kRWRkRRRk','kRRRRRRRk','kRRRRRRRk','.kRRRRRk.','..kRRRk..','...kRk...','....k....'];
const FOODI=['.....kk..','....kBBk.','...kBBBBk','...kBBBBk','....kBBk.','...kWk.k.','..kWk....','.kWWk....','..kk.....'];
const ARMI=['.kk...kk.','kAAkkkAAk','kAAAAAAAk','.kAAAAAk.','.kAAAAAk.','.kAAAAAk.','.kAAAAAk.','.kkkkkkk.','.........'];
const BUBI=['...kkk...','..kBBBk..','.kBWBBBk.','.kBBBBBk.','.kBBBBBk.','..kBBBk..','...kkk...','.........','.........'];
const half=(rows,ch,to)=>rows.map(r=>[...r].map((c,i)=>i>=5&&c===ch||i>=5&&c==='W'?to:c).join(''));
const HI={};
function hudIcons(){const K='#1a0a0a',E='#3b1414';
  const mk=(n,rows,pal)=>HI[n]=pix(rows,pal);
  mk('h',HEART,{k:K,R:'#e3262b',W:'#ffb3b3'});mk('hh',half(HEART,'R','e'),{k:K,R:'#e3262b',W:'#ffb3b3',e:E});mk('he',HEART,{k:'#2a1a1a',R:E,W:E});
  mk('p',HEART,{k:K,R:'#7f9a2a',W:'#d8ec8a'});mk('ph',half(HEART,'R','e'),{k:K,R:'#7f9a2a',W:'#d8ec8a',e:E});
  mk('w',HEART,{k:'#000',R:'#38302b',W:'#7a6e66'});mk('wh',half(HEART,'R','e'),{k:'#000',R:'#38302b',W:'#7a6e66',e:E});
  mk('g',HEART,{k:'#3a2a00',R:'#f2c12e',W:'#fff3b0'});mk('gh',half(HEART,'R','e'),{k:'#3a2a00',R:'#f2c12e',W:'#fff3b0',e:'rgba(0,0,0,0)'});
  mk('f',FOODI,{k:'#2a1206',B:'#b5652e',W:'#efe3cf'});mk('fh',FOODI.map(r=>[...r].map((c,i)=>i<4&&(c==='B'||c==='W')?'e':c).join('')),{k:'#2a1206',B:'#b5652e',W:'#efe3cf',e:'#3a2614'});
  mk('fe',FOODI,{k:'#2a1a12',B:'#3a2614',W:'#3a2614'});mk('fg',FOODI,{k:'#14200a',B:'#6c8a35',W:'#c8d8a8'});mk('fgh',FOODI.map(r=>[...r].map((c,i)=>i<4&&(c==='B'||c==='W')?'e':c).join('')),{k:'#14200a',B:'#6c8a35',W:'#c8d8a8',e:'#3a2614'});
  mk('a',ARMI,{k:'#1d1d1d',A:'#d8d8d8'});mk('ah',half(ARMI,'A','e'),{k:'#1d1d1d',A:'#d8d8d8',e:'#3d3d3d'});mk('ae',ARMI,{k:'#2a2a2a',A:'#3d3d3d'});
  mk('b',BUBI,{k:'#0c2a5a',B:'#4a8ae0',W:'#e8f4ff'});mk('bp',BUBI,{k:'#0c2a5a',B:'rgba(74,138,224,.35)',W:'rgba(232,244,255,.4)'})}
// ---------- HUD ----------
function buildHud(){hudIcons();const row=(id,n)=>{$(id).innerHTML=Array.from({length:n},()=>'<i></i>').join('')};
  row('svHearts',10);row('svArmor',10);row('svFood',10);row('svAir',10);row('svAbs',10);
  $('svHot').innerHTML=Array.from({length:9},(_,i)=>`<div class="svSlot" data-h="${i}"></div>`).join('')}
const setI=(el,k)=>{const u=HI[k];if(el._k!==k){el._k=k;el.style.backgroundImage=u?`url(${u})`:'none'}};
function slotHTML(s){if(!s)return'';const it=ITEMS[s.id];let h=`<img src="${icon(s.id).url}" alt="">`;if(s.n>1)h+=`<b>${s.n}</b>`;
  if(it&&it.dur&&s.dmg>0){const f=1-s.dmg/it.dur;h+=`<u><s style="width:${Math.max(1,f*100)}%;background:hsl(${f*120},90%,48%)"></s></u>`}
  if(s.loaded)h+='<em>▸</em>';return h}
function fillSlot(el,s){const key=s?s.id+'|'+s.n+'|'+(s.dmg||0)+'|'+(s.loaded||0)+'|'+(glint(s)?1:0):'';if(el._s===key)return;el._s=key;el.innerHTML=slotHTML(s);el.classList.toggle('gl',!!glint(s))}
let nameT=0,lastSel=-1,lastHeldId=null;
function drawHud(){const cr=S.mode==='creative';document.body.classList.toggle('svCreative',cr);
  const hs=$('svHearts').children,po=lvl('poison')?'p':lvl('wither')?'w':'h';
  for(let i=0;i<10;i++){const v=P.hp-i*2;setI(hs[i],v>=2?po:v>=1?po+'h':'he')}
  $('svHearts').classList.toggle('low',P.hp<=4);$('svHearts').classList.toggle('blink',P.hurtT>0);
  const ab=$('svAbs').children;for(let i=0;i<10;i++){const v=P.absorb-i*2;setI(ab[i],v>=2?'g':v>=1?'gh':'');ab[i].hidden=v<=0}
  const fd=$('svFood').children,hu=lvl('hunger')?'fg':'f';for(let i=0;i<10;i++){const v=P.food-i*2;setI(fd[i],v>=2?hu:v>=1?hu+'h':'fe')}
  $('svFood').classList.toggle('shake',P.sat<=0&&P.food<=6);
  const[ap]=armorPts(),ar=$('svArmor').children;$('svArmor').hidden=ap<=0;for(let i=0;i<10;i++){const v=ap-i*2;setI(ar[i],v>=2?'a':v>=1?'ah':'ae')}
  const air=$('svAir').children,show=P.eyeWater||P.air<300;$('svAir').hidden=!show;if(show){const b=Math.ceil(Math.max(0,P.air)/30);for(let i=0;i<10;i++){setI(air[9-i],i<b?'b':i===b&&P.air>0?'bp':'');air[9-i].style.visibility=i<b||i===b&&P.air>0?'visible':'hidden'}}
  $('svXpFill').style.width=(P.xpP*100).toFixed(1)+'%';$('svLvl').textContent=P.xpL>0?P.xpL:'';
  const hot=$('svHot').children;for(let i=0;i<9;i++){fillSlot(hot[i],P.inv[i]);hot[i].classList.toggle('on',i===P.sel)}
  fillSlot($('svOff'),P.off);$('svOff').hidden=!P.off;
  const s=held();if(P.sel!==lastSel||(s&&s.id)!==lastHeldId){lastSel=P.sel;lastHeldId=s&&s.id;nameT=2.2;$('svItemName').textContent=s?itemName(s):''}
  // status effects
  const E=Object.entries(P.eff);$('svEffects').innerHTML=E.map(([e,o])=>{const t=Math.ceil(o.t/20),m=fl(t/60),sec=String(t%60).padStart(2,'0');
    return`<div style="--c:${EFFC[e]||'#888'}"><i></i><span>${EFF[e]||title(e)}${o.lv>1?' '+ROMAN[o.lv]||o.lv:''}</span><small>${t>3600?'**:**':m+':'+sec}</small></div>`}).join('');
  hudDirty=false}
// ---------- screens ----------
let SL=[];  // slot objects of the open screen, indexed by data-k
const invSlot=i=>({get:()=>P.inv[i],set:v=>{P.inv[i]=v},sec:i<9?'hot':'main'});
const armSlot=i=>({get:()=>P.arm[i],set:v=>{P.arm[i]=v},sec:'arm',max:1,accept:s=>ITEMS[s.id]&&ITEMS[s.id].armor===i||i===0&&s.id==='carved_pumpkin',ph:['helmet','chestplate','leggings','boots'][i]});
const offSlot=()=>({get:()=>P.off,set:v=>{P.off=v},sec:'off',ph:'shield'});
const arrSlot=(a,i,o={})=>({get:()=>a[i],set:v=>{a[i]=v;S.dirty=true},sec:'box',...o});
function addSlots(list){const k0=SL.length;SL.push(...list);return list.map((_,i)=>k0+i)}
const gridHTML=(keys,cols,cls='')=>`<div class="svGrid ${cls}" style="grid-template-columns:repeat(${cols},var(--s))">${keys.map(k=>`<div class="svSlot${SL[k].out?' out':''}" data-k="${k}"></div>`).join('')}</div>`;
function playerArea(){const main=addSlots([...Array(27)].map((_,i)=>invSlot(9+i))),hot=addSlots([...Array(9)].map((_,i)=>invSlot(i)));S.ui.keys={...S.ui.keys,main,hot};
  return`<h4>Inventory</h4>${gridHTML(main,9)}<div class="gap"></div>${gridHTML(hot,9)}`}
// crafting grids, shared by the inventory (2x2) and the crafting table (3x3)
function craftArea(w){const grid=S.ui.grid=new Array(w*w).fill(null);const keys=addSlots(grid.map((_,i)=>arrSlot(grid,i,{sec:'grid'})));
  const out=addSlots([{out:true,get:()=>{const m=craftMatch(grid,w,w);return m?m.out:null},take:()=>{const m=craftMatch(grid,w,w);if(!m)return null;
    for(let i=0;i<grid.length;i++){const g=grid[i];if(!g)continue;g.n--;if(!g.n){const it=ITEMS[g.id];grid[i]=it&&it.kind==='bucket'&&g.id!=='bucket'?{id:'bucket',n:1}:g.id==='honey_bottle'?{id:'glass_bottle',n:1}:null}}
    emitGame('survival:craft',{id:m.out.id});addXp(0);return{...m.out}}}]);
  return`<div class="svCraft">${gridHTML(keys,w)}<span class="arrow">➜</span>${gridHTML(out,1,'big')}</div>`}
function bookHTML(w){return`<div class="svBook"><div class="bh"><input id="svBookQ" placeholder="Search recipes" autocomplete="off"><label><input type="checkbox" id="svBookC" checked> Craftable</label></div><div id="svBookL"></div></div>`}
// how many of each item the player has, to see which recipes are possible
function invCounts(){const c=new Map();for(const s of[...P.inv,...(S.ui&&S.ui.grid||[])])if(s)c.set(s,s.n);return c}
function recipeCells(r,w){if(r.p){if(r.p.length>w||r.p[0].length>w)return null;const cells=new Array(w*w).fill(null);r.p.forEach((row,y)=>[...row].forEach((ch,x)=>{if(ch!==' ')cells[y*w+x]=r.k[ch]}));return cells}
  if(r.ins.length>w*w)return null;const cells=new Array(w*w).fill(null);r.ins.forEach((g,i)=>cells[i]=g);return cells}
function canCraft(r,w){const cells=recipeCells(r,w);if(!cells)return false;const left=invCounts();
  for(const g of cells){if(!g)continue;let ok=false;for(const[s,n]of left)if(n>0&&ingOk(g,s)){left.set(s,n-1);ok=true;break}if(!ok)return false}return true}
function drawBook(){const L=$('svBookL');if(!L||!S.ui||!S.ui.grid)return;const w=S.ui.w,q=($('svBookQ').value||'').toLowerCase(),only=$('svBookC').checked,seen=new Set(),out=[];
  for(const r of RECIPES){if(seen.has(r.out)||!recipeCells(r,w))continue;if(q&&!ITEMS[r.out].n.toLowerCase().includes(q))continue;const ok=canCraft(r,w);if(only&&!ok)continue;seen.add(r.out);out.push([r,ok]);if(out.length>=120)break}
  S.ui.book=out;L.innerHTML=out.length?out.map(([r,ok],i)=>`<div class="svSlot${ok?'':' no'}" data-r="${i}" title="${esc(ITEMS[r.out].n)}"><img src="${icon(r.out).url}" alt="">${r.n>1?`<b>${r.n}</b>`:''}</div>`).join(''):'<p>Nothing you can make yet. Collect more materials, or untick Craftable to browse.</p>'}
function fillRecipe(r){const g=S.ui.grid,w=S.ui.w;for(let i=0;i<g.length;i++)if(g[i]){giveOrDrop(g[i]);g[i]=null}
  const cells=recipeCells(r,w);if(!canCraft(r,w)){note('Missing ingredients for '+ITEMS[r.out].n,1600);refresh();return}
  cells.forEach((ing,i)=>{if(!ing)return;for(let j=0;j<36;j++){const s=P.inv[j];if(s&&ingOk(ing,s)){g[i]={...s,n:1};s.n--;if(!s.n)P.inv[j]=null;break}}});snd('click');refresh()}
// character preview: a front view that shows the armour being worn
function drawDoll(){const c=$('svDoll');if(!c)return;const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.imageSmoothingEnabled=false;
  const r=(a,b,w,h,col)=>{x.fillStyle=col;x.fillRect(a*4,b*4,w*4,h*4)};const ac=i=>{const s=P.arm[i];if(!s)return null;const c2=ITEMS[s.id].col||[200,200,200];return`rgb(${c2})`};
  r(8,2,8,8,'#c98d66');r(9,5,2,1,'#fff');r(13,5,2,1,'#fff');r(10,5,1,1,'#3a6');r(14,5,1,1,'#3a6');r(8,2,8,2,'#3b2a1c');
  r(8,10,8,12,'#3a7ad8');r(4,10,4,12,'#3a7ad8');r(16,10,4,12,'#3a7ad8');r(4,19,4,3,'#c98d66');r(16,19,4,3,'#c98d66');r(8,22,4,12,'#384060');r(12,22,4,12,'#384060');r(8,32,4,2,'#333');r(12,32,4,2,'#333');
  if(ac(0)){r(7,1,10,4,ac(0));r(7,5,1,4,ac(0));r(16,5,1,4,ac(0))}if(ac(1)){r(7,10,10,11,ac(1));r(3,10,5,5,ac(1));r(16,10,5,5,ac(1))}
  if(ac(2)){r(7,21,10,4,ac(2));r(7,25,4,6,ac(2));r(13,25,4,6,ac(2))}if(ac(3)){r(7,30,4,4,ac(3));r(13,30,4,4,ac(3))}
  if(P.off){x.globalAlpha=.9;const im=icon(P.off.id).cv;x.drawImage(im,17*4,18*4,32,32);x.globalAlpha=1}}
// ---------- block screens ----------
const SCREENS={
  inv(){const u=S.ui;u.title='Inventory';u.w=2;const arm=addSlots([0,1,2,3].map(armSlot)),off=addSlots([offSlot()]);u.keys={arm,off:off};
    return`<div class="svTop"><div>${gridHTML(arm,1)}</div><canvas id="svDoll" width="96" height="140"></canvas><div class="col"><div class="svHead">Crafting</div>${craftArea(2)}<div class="offw">${gridHTML(off,1)}<small>Off hand</small></div></div></div>${playerArea()}`},
  craft(){S.ui.title='Crafting';S.ui.w=3;S.ui.book=1;return`${craftArea(3)}${playerArea()}`},
  chest(o){const u=S.ui;let e;if(o.pk==='ender'){e=BE.get('ender');if(!e){e={type:'chest',slots:new Array(27).fill(null)};BE.set('ender',e)}}else e=BE.get(o.pk);
    let slots=e.slots.map((_,i)=>arrSlot(e.slots,i));if(o.other!=null){const e2=BE.get(o.other);const a=o.other<o.pk?e2:e,b=o.other<o.pk?e:e2;slots=[...a.slots.map((_,i)=>arrSlot(a.slots,i)),...b.slots.map((_,i)=>arrSlot(b.slots,i))]}
    u.title=o.title||'Chest';const keys=addSlots(slots);u.keys={box:keys};const cols=o.size===5?5:o.size===9?3:9;
    u.onClose=()=>{if(o.pk!=='ender'){const[x,y,z]=UK(o.pk);if(defAt(x,y,z).power==='chest'){setSt(x,y,z,{open:0});redstoneUpdate(x,y,z)}rsAround(x,y,z)}snd('chestClose',0,player.p)};
    return`${gridHTML(keys,cols,cols===3?'c3':'')}${playerArea()}`},
  furnace(o){const u=S.ui,e=BE.get(o.pk);u.title=B[nameAt(...UK(o.pk))]?.n||'Furnace';u.e=e;
    const[i,f,out]=addSlots([arrSlot(e.slots,0,{ph:'item'}),arrSlot(e.slots,1,{ph:'fuel',accept:s=>fuelOf(s)>0}),arrSlot(e.slots,2,{accept:()=>false,onTake:()=>{const xp=e.xp||0;if(xp>0){const n=fl(xp)+(rand()<xp%1?1:0);if(n)addXp(n);e.xp=0}}})]);
    u.special=s=>smeltFor(s,o.kind)?[i]:fuelOf(s)?[f]:null;u.keys={box:[i,f,out]};
    u.update=()=>{$('svFlame').style.setProperty('--p',e.burnMax?Math.max(0,e.burn/e.burnMax):0);$('svProg').style.setProperty('--p',(e.cook||0)/200)};
    return`<div class="svFurn"><div>${gridHTML([i],1)}<div id="svFlame" class="flame"></div>${gridHTML([f],1)}</div><div id="svProg" class="prog"></div>${gridHTML([out],1,'big')}</div>${playerArea()}`},
  brew(o){const u=S.ui,e=BE.get(o.pk);u.title='Brewing Stand';u.e=e;const k=addSlots([0,1,2].map(i=>arrSlot(e.slots,i,{ph:'bottle',accept:s=>s.id==='potion'||s.id==='splash_potion'||s.id==='glass_bottle',max:1})).concat([arrSlot(e.slots,3,{ph:'item',accept:isBrewIngredient}),arrSlot(e.slots,4,{ph:'blaze',accept:s=>s.id==='blaze_powder'})]));
    u.special=s=>isBrewIngredient(s)?[k[3]]:s.id==='blaze_powder'?[k[4]]:/potion/.test(s.id)?k.slice(0,3):null;u.keys={box:k};
    u.update=()=>{$('svProg').style.setProperty('--p',e.t?1-e.t/e.tMax:0);$('svFuel').textContent=e.fuel?`Blaze fuel: ${e.fuel} brews`:'No blaze powder: brewing takes three times as long'};
    return`<div class="svBrew">${gridHTML([k[3]],1)}${gridHTML([k[4]],1)}<div id="svProg" class="prog down"></div>${gridHTML(k.slice(0,3),3)}<small id="svFuel"></small></div>${playerArea()}`},
  anvil(o){const u=S.ui,slots=u.box=[null,null];u.title='Repair & Name';u.rename=null;
    const k=addSlots([arrSlot(slots,0,{sec:'grid'}),arrSlot(slots,1,{sec:'grid'})]);
    const out=addSlots([{out:true,get:()=>{const r=anvilResult(slots[0],slots[1],u.rename);if(!r)return null;const{cost,use,...s}=r;return s},take:()=>{const r=anvilResult(slots[0],slots[1],u.rename);if(!r)return null;
      if(r.cost>=40&&S.mode!=='creative'){note('Too expensive!');return null}if(S.mode!=='creative'&&P.xpL<r.cost){note(`You need ${r.cost} levels`);return null}if(S.mode!=='creative')spendLevels(r.cost);
      slots[0]=null;if(slots[1]){slots[1].n-=r.use||0;if(slots[1].n<=0)slots[1]=null}snd('anvil',0,player.p);
      if(o.pk!=null&&S.mode!=='creative'&&rand()<.12){const[x,y,z]=UK(o.pk),n=nameAt(x,y,z),next={anvil:'chipped_anvil',chipped_anvil:'damaged_anvil'}[n];if(next)setBlock(x,y,z,next);else{setBlock(x,y,z,0);note('The anvil broke');setTimeout(()=>closeUI(),0)}}
      const{cost,use,...s}=r;return s}}]);
    u.keys={box:k};u.update=()=>{const r=anvilResult(slots[0],slots[1],u.rename);const el=$('svCost');el.textContent=r?(r.cost>=40?'Too expensive!':`Enchantment cost: ${r.cost}`):'';el.classList.toggle('bad',!!r&&(r.cost>=40||P.xpL<r.cost)&&S.mode!=='creative');
      const inp=$('svName');if(document.activeElement!==inp)inp.value=u.rename??(slots[0]?itemName(slots[0]):'');inp.disabled=!slots[0]};
    return`<input id="svName" maxlength="30" placeholder="Name" autocomplete="off"><div class="svCraft">${gridHTML(k,2)}<span class="arrow">➜</span>${gridHTML(out,1,'big')}</div><div id="svCost"></div>${playerArea()}`},
  enchant(o){const u=S.ui,slots=u.box=[null,null];u.title='Enchant';
    const k=addSlots([arrSlot(slots,0,{sec:'grid',max:1,ph:'item'}),arrSlot(slots,1,{sec:'grid',ph:'lapis',accept:s=>s.id==='lapis_lazuli'})]);
    u.special=s=>s.id==='lapis_lazuli'?[k[1]]:ITEMS[s.id]&&ITEMS[s.id].ench?[k[0]]:null;u.keys={box:k};
    let shelves=0;for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){if(Math.max(Math.abs(dx),Math.abs(dz))!==2)continue;for(const dy of[0,1])if(nameAt(o.x+dx,o.y+dy,o.z+dz)==='bookshelf'&&getB(o.x+Math.sign(dx),o.y+dy,o.z+Math.sign(dz))===0)shelves++}u.shelves=shelves;
    u.update=()=>{const s=slots[0],offers=s?enchantOffers(s,shelves,P.eseed||(P.eseed=ri(1,1e9))):null;u.offers=offers;
      $('svOffers').innerHTML=[0,1,2].map(i=>{const of=offers&&offers[i];if(!of||!of.list.length)return'<button disabled></button>';const lap=(slots[1]&&slots[1].n)||0,ok=S.mode==='creative'||P.xpL>=of.cost&&lap>=of.lapis;
        const[e,l]=of.list[0];return`<button data-o="${i}" ${ok?'':'class="no"'}><b>${of.cost}</b><span>${ENCH_N(e)} ${ROMAN[l]}…</span><small>${of.lapis} lapis, ${of.lapis} level${of.lapis>1?'s':''}</small></button>`}).join('');
      $('svShelves').textContent=`${shelves} bookshelves nearby (15 gives the strongest offers)`};
    return`<div class="svEnch"><div>${gridHTML(k,2)}</div><div id="svOffers"></div></div><small id="svShelves"></small>${playerArea()}`},
  grind(){const u=S.ui,slots=u.box=[null,null];u.title='Repair & Disenchant';const k=addSlots([arrSlot(slots,0,{sec:'grid',max:1}),arrSlot(slots,1,{sec:'grid',max:1})]);
    const res=()=>{const[a,b]=slots;if(!a&&!b)return null;if(a&&b){if(a.id!==b.id||!ITEMS[a.id].dur)return null;const D=ITEMS[a.id].dur,left=Math.min(D,(D-(a.dmg||0))+(D-(b.dmg||0))+fl(D*.05));return{s:{id:a.id,n:1,dmg:D-left},xp:xpOf(a)+xpOf(b)}}
      const s=a||b;if(!s.ench&&s.id!=='enchanted_book')return null;return{s:s.id==='enchanted_book'?{id:'book',n:1}:{...s,ench:undefined,rep:0},xp:xpOf(s)}};
    const xpOf=s=>Object.values(s.ench||{}).reduce((t,l)=>t+l*3,0);
    const out=addSlots([{out:true,get:()=>{const r=res();return r&&r.s},take:()=>{const r=res();if(!r)return null;slots[0]=slots[1]=null;if(r.xp)spawnXp(player.p.x,player.p.y+1,player.p.z,r.xp);snd('anvil');return r.s}}]);
    u.keys={box:k};return`<div class="svCraft">${gridHTML(k,1)}<span class="arrow">➜</span>${gridHTML(out,1,'big')}</div>${playerArea()}`},
  cut(){const u=S.ui,slots=u.box=[null];u.title='Stonecutter';u.pick=-1;const k=addSlots([arrSlot(slots,0,{sec:'grid'})]);
    const opts=()=>slots[0]?CUTS.filter(c=>c[0]===slots[0].id):[];
    const out=addSlots([{out:true,get:()=>{const o2=opts()[u.pick];return o2?{id:o2[1],n:o2[2]}:null},take:()=>{const o2=opts()[u.pick];if(!o2||!slots[0])return null;slots[0].n--;if(!slots[0].n){slots[0]=null;u.pick=-1}snd('craft');return{id:o2[1],n:o2[2]}}}]);
    u.keys={box:k};u.update=()=>{const os=opts();if(u.pick>=os.length)u.pick=-1;$('svCuts').innerHTML=os.length?os.map((c,i)=>`<div class="svSlot${i===u.pick?' on':''}" data-c="${i}" title="${esc(ITEMS[c[1]].n)}"><img src="${icon(c[1]).url}" alt="">${c[2]>1?'<b>'+c[2]+'</b>':''}</div>`).join(''):'<p>Put stone, bricks or similar in the slot.</p>'};
    return`<div class="svCraft">${gridHTML(k,1)}<div id="svCuts"></div>${gridHTML(out,1,'big')}</div>${playerArea()}`},
  smith(){const u=S.ui,slots=u.box=[null,null];u.title='Upgrade Gear';const k=addSlots([arrSlot(slots,0,{sec:'grid',max:1,ph:'item'}),arrSlot(slots,1,{sec:'grid',ph:'ingot',accept:s=>s.id==='netherite_ingot'})]);
    const res=()=>{const[a,b]=slots;if(!a||!b||!/^diamond_/.test(a.id))return null;const id='netherite_'+a.id.slice(8);return ITEMS[id]?{...a,id}:null};
    const out=addSlots([{out:true,get:res,take:()=>{const r=res();if(!r)return null;slots[0]=null;slots[1].n--;if(!slots[1].n)slots[1]=null;snd('anvil');return r}}]);
    u.keys={box:k};return`<p class="hint">Diamond gear plus a netherite ingot makes netherite gear, keeping its enchantments.</p><div class="svCraft">${gridHTML(k,2)}<span class="arrow">➜</span>${gridHTML(out,1,'big')}</div>${playerArea()}`},
  creative(o){const u=S.ui;u.title='Creative';u.tab=o.tab||u.tab||'building';const hot=addSlots([...Array(9)].map((_,i)=>invSlot(i)));u.keys={hot,main:[]};
    const trash=addSlots([{get:()=>null,set:()=>{},trash:true,sec:'trash'}]);
    return`<div class="svTabs">${CTABS.map(([k,n])=>`<button data-tab="${k}" class="${k===u.tab?'on':''}">${n}</button>`).join('')}</div>
      <input id="svSearch" placeholder="Search items" autocomplete="off" ${u.tab==='search'?'':'hidden'}><div id="svPal"></div><div class="svHotRow">${gridHTML(hot,9)}<div class="trash">${gridHTML(trash,1)}<small>Delete</small></div></div>`},
  sign(o){const u=S.ui;u.title='Edit sign';const s=STATE.get(o.pk)||{};u.yaw=s.yaw??player.yaw;
    return`<div class="svSign">${[0,1,2,3].map(i=>`<input data-l="${i}" maxlength="15" value="${esc((s.text||[])[i]||'')}" autocomplete="off">`).join('')}</div><button id="svSignDone">Done</button>`}};
const ENCH_N=e=>title(e).replace(' Of ',' of ');
// creative tabs
const CTABS=[['building','Building'],['natural','Natural'],['functional','Functional'],['redstone','Redstone'],['tools','Tools'],['combat','Combat'],['food','Food'],['materials','Ingredients'],['brewing','Brewing'],['spawn','Spawn eggs'],['search','Search'],['inventory','Inventory']];
let CLIST=null;
function creativeList(){if(CLIST)return CLIST;CLIST={};for(const[k]of CTABS)CLIST[k]=[];
  for(const it of Object.values(ITEMS)){if(it.name==='potion'||it.name==='splash_potion'||it.name==='enchanted_book')continue;const c=it.mob?'spawn':CLIST[it.cat]?it.cat:'materials';CLIST[c].push({id:it.name,n:it.stack})}
  for(const p of Object.keys(POT))for(const id of['potion','splash_potion']){CLIST.brewing.push({id,n:1,pot:p});if(POT[p].d)CLIST.brewing.push({id,n:1,pot:p,long:1})}
  for(const[e,E]of Object.entries(ENCH))CLIST.combat.push({id:'enchanted_book',n:1,ench:{[e]:E.max}});
  CLIST.search=Object.values(CLIST).flat();return CLIST}
function drawPalette(){const el=$('svPal');if(!el)return;const u=S.ui;let list=creativeList()[u.tab]||[];
  if(u.tab==='search'){const q=($('svSearch').value||'').toLowerCase();list=q?list.filter(s=>itemName(s).toLowerCase().includes(q)):list}
  u.pal=list.slice(0,600);el.innerHTML=u.pal.map((s,i)=>`<div class="svSlot${glint(s)?' gl':''}" data-p="${i}"><img src="${icon(s.id).url}" alt="" loading="lazy"></div>`).join('')}
// ---------- opening, drawing and closing screens ----------
function openUI(kind,o={}){if(P.dead)return;if(S.ui)closeUI(true);if(kind==='inv'&&S.mode==='creative')kind='creative';
  if(kind==='creative'&&o.tab==='inventory')kind='inv';
  SL=[];S.ui={kind,...o,keys:{}};const html=SCREENS[kind](o);const el=$('svScreen');
  el.className='svPanel show k-'+kind;el.innerHTML=`<div class="svWin"><header><h3>${esc(S.ui.title)}</h3><button class="x" aria-label="Close">×</button></header>${S.ui.book===1?bookHTML(S.ui.w):''}<div class="svBody">${html}</div></div>`;
  if(S.mode==='creative'&&kind==='inv')el.querySelector('header').insertAdjacentHTML('afterend','<div class="svTabs">'+CTABS.map(([k,n])=>`<button data-tab="${k}" class="${k==='inventory'?'on':''}">${n}</button>`).join('')+'</div>');
  if(S.ui.book===1){$('svBookQ').oninput=drawBook;$('svBookC').onchange=drawBook}
  if(kind==='creative'){const s=$('svSearch');s.oninput=drawPalette;drawPalette();if(S.ui.tab==='search')setTimeout(()=>s.focus(),0)}
  if(kind==='anvil')$('svName').oninput=e=>{S.ui.rename=e.target.value;refresh()};
  if(kind==='sign'){setTimeout(()=>el.querySelector('input').focus(),0);$('svSignDone').onclick=()=>closeUI()}
  if(document.pointerLockElement)document.exitPointerLock();refresh();hudDirty=true}
function refresh(){if(!S.ui)return;const el=$('svScreen');
  for(const d of el.querySelectorAll('.svSlot[data-k]')){const sl=SL[+d.dataset.k];if(!sl)continue;fillSlot(d,sl.get());d.classList.toggle('ph',!sl.get()&&!!sl.ph);if(sl.ph)d.dataset.ph=sl.ph}
  if(S.ui.update)S.ui.update();if(S.ui.book===1)drawBook();if(S.ui.kind==='inv')drawDoll();drawCursor()}
function drawCursor(){const c=$('svCursor');c.innerHTML=slotHTML(CUR);c.classList.toggle('gl',!!glint(CUR));c.hidden=!CUR}
function closeUI(force){if(!S.ui)return;const u=S.ui;
  if(u.kind==='sign'){const lines=[...$('svScreen').querySelectorAll('input[data-l]')].map(i=>i.value.slice(0,15));const s={...(STATE.get(u.pk)||{}),text:lines,yaw:u.yaw};if(defAt(...UK(u.pk)).sign){STATE.set(u.pk,s);S.dirty=true;signMesh(u.pk)}}
  for(const arr of[u.grid,u.box])if(arr)for(let i=0;i<arr.length;i++)if(arr[i]){giveOrDrop(arr[i]);arr[i]=null}
  if(CUR){giveOrDrop(CUR);CUR=null}
  if(u.onClose)u.onClose();S.ui=null;SL=[];$('svScreen').className='svPanel';$('svScreen').innerHTML='';$('svTip').hidden=true;drawCursor();hudDirty=true;S.dirty=true;
  if(!force&&!P.dead&&!S.paused)lockMouse()}
// ---------- slot mechanics ----------
const maxOf=(sl,s)=>Math.min(sl.max||64,MAXSTACK(s));
const okIn=(sl,s)=>!sl.out&&!sl.trash&&(!sl.accept||sl.accept(s));
function clickSlot(k,btn,shift){const sl=SL[k];if(!sl)return;
  if(sl.trash){if(shift&&S.mode==='creative'){P.inv.fill(null)}else CUR=null;changed();return}
  if(sl.out){takeOutput(sl,shift);return}
  const s=sl.get();
  if(shift){if(s)quickMove(k);changed(sl);return}
  if(btn===0){
    if(!CUR){if(s){CUR=s;sl.set(null);sl.onTake&&sl.onTake()}}
    else if(!s){if(okIn(sl,CUR)){const m=Math.min(CUR.n,maxOf(sl,CUR));sl.set({...CUR,n:m});CUR.n-=m;if(!CUR.n)CUR=null}}
    else if(same(s,CUR)&&okIn(sl,CUR)){const m=Math.max(0,Math.min(CUR.n,maxOf(sl,s)-s.n));s.n+=m;CUR.n-=m;if(!CUR.n)CUR=null}
    else if(okIn(sl,CUR)&&CUR.n<=maxOf(sl,CUR)){sl.set(CUR);CUR=s;sl.onTake&&sl.onTake()}}
  else if(btn===2){
    if(!CUR){if(s){const h=Math.ceil(s.n/2);CUR={...s,n:h};s.n-=h;if(!s.n)sl.set(null);sl.onTake&&sl.onTake()}}
    else if(!s){if(okIn(sl,CUR)){sl.set({...CUR,n:1});CUR.n--;if(!CUR.n)CUR=null}}
    else if(same(s,CUR)&&okIn(sl,CUR)){if(s.n<maxOf(sl,s)){s.n++;CUR.n--;if(!CUR.n)CUR=null}}
    else if(okIn(sl,CUR)&&CUR.n<=maxOf(sl,CUR)){sl.set(CUR);CUR=s}}
  changed(sl)}
function changed(){S.dirty=true;hudDirty=true;snd('click');if(S.ui&&S.ui.pk!=null&&typeof S.ui.pk==='number'){const[x,y,z]=UK(S.ui.pk);rsAround(x,y,z)}refresh()}
function takeOutput(sl,shift){let n=0;
  do{const r=sl.get();if(!r)break;
    if(shift){const fits=(()=>{let room=0;for(const s of P.inv)room+=!s?MAXSTACK(r):same(s,r)?MAXSTACK(r)-s.n:0;return room>=r.n})();if(!fits)break;const got=sl.take();if(!got)break;addItem(got)}
    else{if(CUR&&!(same(CUR,r)&&CUR.n+r.n<=MAXSTACK(r)))break;const got=sl.take();if(!got)break;if(CUR)CUR.n+=got.n;else CUR=got}
    n++}while(shift&&n<64);
  if(n){snd('craft');P.exh+=0;S.dirty=true}refresh();hudDirty=true}
function route(sl){const u=S.ui,K=u.keys;
  if(['box','grid','arm','off'].includes(sl.sec))return[...(K.main||[]),...(K.hot||[])].reverse().reverse();
  const s=sl.get();if(u.special){const t=u.special(s);if(t)return t}
  if(K.box&&K.box.length&&u.kind!=='inv')return K.box;
  const it=ITEMS[s.id];if(K.arm&&it&&it.armor!=null&&!P.arm[it.armor])return[K.arm[it.armor]];
  if(K.off&&s.id==='shield'&&!P.off)return K.off;
  return sl.sec==='hot'?K.main:K.hot}
function quickMove(k){const sl=SL[k],s=sl.get();if(!s)return;const T=route(sl)||[];
  for(const t of T){const d=SL[t];if(!d||d===sl)continue;const v=d.get();if(v&&same(v,s)&&okIn(d,s)){const m=Math.min(s.n,maxOf(d,v)-v.n);if(m>0){v.n+=m;s.n-=m}}if(!s.n)break}
  if(s.n)for(const t of T){const d=SL[t];if(!d||d===sl||d.get()||!okIn(d,s))continue;const m=Math.min(s.n,maxOf(d,s));d.set({...s,n:m});s.n-=m;if(!s.n)break}
  if(!s.n)sl.set(null);sl.onTake&&sl.onTake()}
// drag a held stack across slots to share it out
let drag=null,lastClick={k:-1,t:0};
function slotDown(e){const el=e.target.closest('.svSlot');if(!el)return;e.preventDefault();const btn=e.button;
  if(el.dataset.r!=null){fillRecipe(S.ui.book[+el.dataset.r][0]);return}
  if(el.dataset.c!=null){S.ui.pick=+el.dataset.c;refresh();snd('click');return}
  if(el.dataset.p!=null){const t=S.ui.pal[+el.dataset.p];if(CUR){CUR=null}else if(e.shiftKey){const i=P.inv.findIndex((x,j)=>j<9&&!x);P.inv[i>=0?i:P.sel]={...t,n:ITEMS[t.id].stack}}else CUR={...t,n:btn===2?1:ITEMS[t.id].stack};changed();return}
  const k=+el.dataset.k;if(isNaN(k))return;
  // double click gathers matching items onto the cursor
  if(btn===0&&CUR&&lastClick.k===k&&performance.now()-lastClick.t<300&&!e.shiftKey){for(const sl of SL){if(sl.out||sl.trash)continue;const v=sl.get();if(v&&same(v,CUR)&&CUR.n<MAXSTACK(CUR)){const m=Math.min(v.n,MAXSTACK(CUR)-CUR.n);CUR.n+=m;v.n-=m;if(!v.n)sl.set(null)}}lastClick.k=-1;changed();return}
  lastClick={k,t:performance.now()};
  if(CUR&&!e.shiftKey&&!SL[k].out&&!SL[k].trash){drag={btn,keys:[k],n:CUR.n};el.classList.add('dr');return}
  clickSlot(k,btn,e.shiftKey)}
function slotOver(e){const el=e.target.closest('.svSlot');showTip(el);if(!drag||!el||el.dataset.k==null)return;const k=+el.dataset.k;if(drag.keys.includes(k)||SL[k].out||SL[k].trash)return;
  const v=SL[k].get();if(v&&!same(v,CUR))return;drag.keys.push(k);el.classList.add('dr')}
function slotUp(e){if(!drag)return;const d=drag;drag=null;for(const el of $('svScreen').querySelectorAll('.dr'))el.classList.remove('dr');
  if(d.keys.length===1){clickSlot(d.keys[0],d.btn,false);return}
  const tot=CUR?CUR.n:0;if(!tot)return;const each=d.btn===2?1:Math.max(1,fl(tot/d.keys.length));
  for(const k of d.keys){if(!CUR)break;const sl=SL[k];if(!okIn(sl,CUR))continue;const v=sl.get();const room=v?maxOf(sl,v)-v.n:maxOf(sl,CUR),m=Math.min(each,room,CUR.n);if(m<=0)continue;
    if(v)v.n+=m;else sl.set({...CUR,n:m});CUR.n-=m;if(!CUR.n)CUR=null}changed()}
function showTip(el){const t=$('svTip');if(!el){t.hidden=true;return}let s=null;
  if(el.dataset.k!=null){const sl=SL[+el.dataset.k];s=sl&&sl.get()}else if(el.dataset.p!=null)s=S.ui.pal[+el.dataset.p];else if(el.dataset.r!=null)s={id:S.ui.book[+el.dataset.r][0].out,n:1};else if(el.dataset.c!=null){const c=CUTS.filter(c=>c[0]===S.ui.box[0]?.id)[+el.dataset.c];s=c&&{id:c[1],n:c[2]}}
  else if(el.dataset.h!=null)s=P.inv[+el.dataset.h];
  if(!s){t.hidden=true;return}t.innerHTML=tipHTML(s);t.hidden=false;const r=el.getBoundingClientRect();t.style.left=Math.min(innerWidth-t.offsetWidth-6,r.right+6)+'px';t.style.top=Math.max(4,r.top-6)+'px'}
function tipHTML(s){const it=ITEMS[s.id]||{};let h=`<b class="${glint(s)?'en':''}${s.name?' it':''}">${esc(itemName(s))}</b>`;
  for(const[e,l]of Object.entries(s.ench||{}))h+=`<span class="ench">${ENCH_N(e)}${ENCH[e]&&ENCH[e].max>1?' '+ROMAN[l]:''}</span>`;
  if(s.pot&&POT[s.pot]&&POT[s.pot].e){const p=POT[s.pot],d=(p.d||0)*(s.long?8/3:s.lv>1?.5:1);h+=`<span class="eff">${EFF[p.e]||title(p.e)}${s.lv>1?' II':''}${d?` (${fl(d/60)}:${String(fl(d%60)).padStart(2,'0')})`:''}</span>`}
  if(it.food)h+=`<span>Restores ${it.food/2} hunger, ${it.sat} saturation</span>`;
  if(it.dmg&&it.tool!=='hoe')h+=`<span class="g">${it.dmg} attack damage, ${it.aspd||4} attack speed</span>`;
  if(it.armor!=null)h+=`<span class="g">+${it.def} armour${it.tough?`, +${it.tough} toughness`:''}</span>`;
  if(it.dur)h+=`<span class="d">Durability ${it.dur-(s.dmg||0)} / ${it.dur}</span>`;
  const use=it.use==='bow'?'Hold right click to draw, release to shoot (needs arrows)':it.use==='fish'?'Right click water to cast, again to reel in':it.use==='bucket'?(it.fluid?'Right click to pour':it.milk?'Hold right click to drink: clears effects':'Right click water or lava to fill'):
    it.use==='shield'?'Hold right click to block':it.use==='throw'?'Right click to throw':it.mob?'Right click a block to spawn':it.plant?'Right click farmland or soil to plant':it.use==='map'?'Right click to open the campus map':
    it.food?'Hold right click to eat':it.block?'Right click to place':s.id==='bone_meal'?'Right click crops or saplings to grow them':s.id==='name_tag'?(s.name?'Right click a mob to name it':'Rename it on an anvil first'):it.use==='lead'?'Right click an animal to lead it':it.kind==='compass'?'Points to your spawn point while held':it.kind==='clock'?'Shows the time of day while held':'';
  if(use)h+=`<span class="u">${use}</span>`;
  if(fuelOf(s))h+=`<span class="u">Furnace fuel: smelts ${+(fuelOf(s)/10).toFixed(1)} items</span>`;
  return h}
// ---------- pause menu, settings, game rules and death ----------
function pause(v){if(!S.on||!S.ready)return;if(v&&(S.ui||P.dead))return;S.paused=v;$('svPause').classList.toggle('show',v);
  if(v){pauseMain();if(document.pointerLockElement)document.exitPointerLock();saveWorld(true)}else{lockMouse()}}
function pauseMain(){$('svPauseBody').innerHTML=`<h2>Game paused</h2><button data-a="resume" class="primary">Back to game</button>
  <button data-a="settings">Settings</button><button data-a="controls">Controls</button><button data-a="rules">Game rules</button>
  <button data-a="mode">${S.mode==='creative'?'Switch to Survival':'Switch to Creative'}</button>
  <button data-a="quit">Save and quit to title</button><p class="hint">Your world saves automatically in this browser. Day ${W2.day+1}, ${clockText()}.</p>`}
const RD=[['sens','Mouse sensitivity',.2,3,.05],['fov','Field of view',50,110,1],['master','Master volume',0,1,.05],['effects','Sound effects',0,1,.05],['ambient','Rain and ambience',0,1,.05],['spawnRate','Mob spawn rate',0,2,.25]];
function settingsPage(){$('svPauseBody').innerHTML=`<h2>Settings</h2><div class="svForm">${RD.map(([k,n,a,b,s])=>`<label>${n}<input type="range" min="${a}" max="${b}" step="${s}" data-s="${k}" value="${SETTINGS[k]}"><output>${fmtSet(k)}</output></label>`).join('')}
  <label>View distance<select data-sel="dist">${[...$('dist').options].map(o=>`<option value="${o.value}" ${o.selected?'selected':''}>${o.text}</option>`).join('')}</select></label>
  <label>Graphics<select data-sel="quality">${[...$('quality').options].map(o=>`<option value="${o.value}" ${o.selected?'selected':''}>${o.text}</option>`).join('')}</select></label>
  ${[['autoJump','Auto-jump up single blocks'],['bob','View bobbing'],['invertY','Invert mouse'],['coords','Show coordinates'],['creativeSpawns','Mobs spawn in Creative']].map(([k,n])=>`<label class="ck"><input type="checkbox" data-c="${k}" ${SETTINGS[k]?'checked':''}> ${n}</label>`).join('')}
  </div><button data-a="fullscreen">${document.fullscreenElement?'Leave full screen':'Full screen'}</button><button data-a="back" class="primary">Done</button>`}
const fmtSet=k=>k==='fov'?SETTINGS.fov+'°':k==='sens'?Math.round(SETTINGS.sens*100)+'%':k==='spawnRate'?(SETTINGS.spawnRate?Math.round(SETTINGS.spawnRate*100)+'%':'Off'):Math.round(SETTINGS[k]*100)+'%';
const keyName=c=>c?c.replace(/^Key/,'').replace(/^Digit/,'').replace('Left',' (left)').replace('Right',' (right)'):'—';
function controlsPage(){$('svPauseBody').innerHTML=`<h2>Controls</h2><p class="hint">Click a control, then press the key you want. Mouse: left click mines and attacks, right click uses and places, middle click picks a block, the wheel or 1 to 9 choose a hotbar slot.</p>
  <div class="svBinds">${Object.keys(DEFAULT_BINDS).map(a=>`<span>${BIND_NAMES[a]}</span><button data-bind="${a}">${keyName(SETTINGS.binds[a])}</button>`).join('')}</div><button data-a="resetkeys">Reset keys</button><button data-a="back" class="primary">Done</button>`}
function rulesPage(){const R2=RULES;$('svPauseBody').innerHTML=`<h2>Game rules</h2><div class="svForm">
  <label>Difficulty<select data-rule="difficulty">${['Peaceful','Easy','Normal','Hard'].map((n,i)=>`<option value="${i}" ${R2.difficulty===i?'selected':''}>${n}</option>`).join('')}</select></label>
  <label>Protected campus<select data-rule="protect"><option value="off" ${R2.protect==='off'?'selected':''}>Nothing protected</option><option value="landmarks" ${R2.protect==='landmarks'?'selected':''}>Sports venues and landmarks</option><option value="buildings" ${R2.protect==='buildings'?'selected':''}>All campus buildings</option></select></label>
  ${[['keepInventory','Keep inventory after death'],['mobGriefing','Creepers damage blocks'],['doDaylightCycle','Day and night advance'],['doWeatherCycle','Weather changes'],['doFireTick','Fire spreads'],['naturalRegeneration','Health regenerates when fed']].map(([k,n])=>`<label class="ck"><input type="checkbox" data-rule="${k}" ${R2[k]?'checked':''}> ${n}</label>`).join('')}
  </div><button data-a="back" class="primary">Done</button>`}
let binding=null;
function pauseClick(e){const b=e.target.closest('button');if(!b)return;audioInit();snd('click');
  if(b.dataset.bind){binding=b.dataset.bind;b.textContent='Press a key…';return}
  switch(b.dataset.a){case'resume':pause(false);break;case'settings':settingsPage();break;case'controls':controlsPage();break;case'rules':rulesPage();break;case'back':saveSettings();pauseMain();break;
    case'mode':switchMode(S.mode==='creative'?'survival':'creative');break;case'quit':quitToTitle();break;
    case'resetkeys':SETTINGS.binds={...DEFAULT_BINDS};saveSettings();controlsPage();break;
    case'fullscreen':if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{});setTimeout(settingsPage,300);break}}
function pauseInput(e){const t=e.target;
  if(t.dataset.s){SETTINGS[t.dataset.s]=+t.value;t.nextElementSibling.textContent=fmtSet(t.dataset.s);audioLevels();saveSettings()}
  if(t.dataset.c){SETTINGS[t.dataset.c]=t.checked;saveSettings()}
  if(t.dataset.sel){const s=$(t.dataset.sel);s.value=t.value;s.dispatchEvent(new Event('change'))}
  if(t.dataset.rule){const k=t.dataset.rule;RULES[k]=t.type==='checkbox'?t.checked:k==='difficulty'?+t.value:t.value;S.dirty=true}}
function showDeath(){$('svDeathMsg').textContent='You '+P.deathMsg;$('svDeathScore').textContent=`Score: ${P.xpT}`;$('svDeath').classList.add('show');if(document.pointerLockElement)document.exitPointerLock()}
function hideDeath(){$('svDeath').classList.remove('show')}
async function switchMode(m){await saveWorld(true);const old=S.mode;S.mode=m;let o=null;try{o=await dbGet('player:'+m)}catch(e){}
  const pos=player.p.clone(),yaw=player.yaw,pitch=player.pitch;if(o){loadPlayer(o)}else resetPlayer();player.p.copy(pos);player.yaw=yaw;player.pitch=pitch;P.dead=false;P.flying=false;
  chat(m==='creative'?'Creative mode: unlimited blocks (E), instant breaking, double-tap Space to fly':'Survival mode');S.dirty=true;hudDirty=true;pause(false)}
async function quitToTitle(){$('svPauseBody').innerHTML='<h2>Saving…</h2>';await saveWorld(true);location.hash='';location.reload()}
// ---------- weather and screen effects ----------
const RN=700,rainPos=new Float32Array(RN*6),rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));
const rainMesh=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0x9fb6d8,transparent:true,opacity:.5,fog:true}));rainMesh.frustumCulled=false;rainMesh.visible=false;
const rainY=new Float32Array(RN);
function weatherFx(dt){const on=W2.rain>.05&&S.on;rainMesh.visible=on;const c=camera.position;
  if(on){for(let i=0;i<RN;i++){let j=i*6;rainY[i]-=dt*22;if(rainY[i]<c.y-12||rainPos[j]===0){const x=c.x+(rand()-.5)*36,z=c.z+(rand()-.5)*36;rainPos[j]=x;rainPos[j+2]=z;rainPos[j+3]=x;rainPos[j+5]=z;
        rainY[i]=c.y+6+rand()*14;let top=Y0+H-1;for(let y=fl(c.y)+20;y>Y0;y--){const id=getB(x,y,z);if(id&&(OPQ[id]||FLUID[id]||SOLIDT[id])){top=y;break}}rainPos[j+1]=top;/* floor stored in y slot until drawn */rainPos[j+4]=top}
      const floor=rainPos[j+4];if(rainY[i]<floor+1||rand()>W2.rain){rainPos[j+1]=rainPos[j+4]=-999;if(rainY[i]<floor+1)rainY[i]=c.y-20;continue}rainPos[j+1]=rainY[i];rainPos[j+4]=rainY[i]-.6}
    rainGeo.attributes.position.needsUpdate=true}
  const under=skyOpen(player.p.x,player.p.y+1.7,player.p.z);loopGain('rain',W2.rain*(under?.35:.12),['highpass',1400]);loopGain('water',P.eyeWater?.35:0,['lowpass',380]);
  // looking out from under water or lava
  if(P.eyeWater){const r=(P.arm[0]&&P.arm[0].ench&&P.arm[0].ench.respiration)||0,wb=lvl('water_breathing')||lvl('night_vision')?1:0;U.fogn.value=0;U.fogf.value=14+r*8+wb*18;U.fogc.value.setRGB(.06,.18,.4);renderer.setClearColor(U.fogc.value);
    if(rand()<dt*6)particles(c.x+(rand()-.5)*3,c.y-1+rand(),c.z+(rand()-.5)*3,[190,215,255],1,.05,{up:1.2,v:.2,life:1.5})}
  else if(FLUID[getB(c.x,c.y,c.z)]===2){U.fogn.value=0;U.fogf.value=lvl('fire_resistance')?6:1.5;U.fogc.value.setRGB(.8,.3,.05);renderer.setClearColor(U.fogc.value)}
  if(lvl('night_vision')){const a=U.ambCol.value;a.setRGB(Math.max(a.r,.6),Math.max(a.g,.6),Math.max(a.b,.65));U.blk.value=Math.max(U.blk.value,.8)}
  document.body.classList.toggle('svUnder',P.eyeWater);document.body.classList.toggle('svBurn',P.fire>0&&S.mode!=='creative'&&!lvl('fire_resistance'))}
// ---------- signs: the text floats on a board above the post ----------
const SIGNM=new Map();
function signMesh(pk){const old=SIGNM.get(pk);if(old){freeObj(old);SIGNM.delete(pk)}const s=STATE.get(pk);if(!s||!s.text||!s.text.some(t=>t))return;const[x,y,z]=UK(pk);
  const m=textPlane(s.text.map(t=>t||' '),{w:1,h:.56,bg:'#b08d57',fg:'#1b140c',font:'700 44px Archivo, sans-serif',px:256});m.position.set(x+.5,y+.85,z+.5);m.rotation.y=(s.yaw||0);
  if(m.material){m.material.side=THREE.DoubleSide}ENTROOT.add(m);SIGNM.set(pk,m)}
function checkSigns(){for(const[pk,m]of SIGNM){const[x,y,z]=UK(pk);if(loaded(x,z)&&!defAt(x,y,z).sign){freeObj(m);SIGNM.delete(pk)}}}
// ---------- a body for the third-person camera ----------
let BODY=null;
function stepBody(){if(!P.third||P.dead){if(BODY)BODY.visible=false;return}if(!BODY){BODY=mkPlayer(0x3a7ad8,0x384060,'',{});ENTROOT.add(BODY)}BODY.visible=true;BODY.position.set(player.p.x,player.p.y,player.p.z);BODY.rotation.y=player.yaw+Math.PI}
// ---------- the frame ----------
let saveT=0,gcT=0,fpsN=0,fpsT=0,fps=0,toolT=0;
function frame(dt){if(!S.ready){camera.position.copy(player.p);return}dt=Math.min(dt,.05);
  fpsN++;fpsT+=dt;if(fpsT>=1){fps=fpsN;fpsN=0;fpsT=0}
  if(!S.paused){
    if(!P.dead)playerPhysics(dt);else camSync(dt);
    S.acc+=dt;let n=0;while(S.acc>=DT&&n<4){S.acc-=DT;n++;S.t+=DT;worldTick();
      if(S.mode==='survival'&&RULES.difficulty>0&&!P.dead)P.exh+=.003;   // a slow baseline, so hunger also falls while exploring
      statTick();blockEntityTick();pollTick();if(S.tick%20===0)spawnTick();if(S.tick%40===0)checkSigns()}
    if(n===4)S.acc=0;
    pathBudget=1200;stepEntities(dt);stepMining(dt);stepUse(dt)}
  updateTarget();stepHand(dt);stepBody();stepParticles(dt);applySky();weatherFx(dt);
  const k=skyLight()/15;entLight.setRGB(.28+.72*k,.3+.7*k,.36+.64*k);
  flushTables();flushRemesh();
  if(hudDirty||S.tick%5===0)drawHud();nameT-=dt;$('svItemName').style.opacity=cl(nameT,0,1);
  toolT-=dt;if(toolT<=0){toolT=.1;drawStatusLine()}
  document.body.classList.toggle('svClick',!locked&&!isTouch&&!S.ui&&!S.paused&&!P.dead&&!panelOpen());
  saveT+=dt;if(saveT>15){saveT=0;saveWorld()}gcT+=dt;if(gcT>60){gcT=0;gcSlots()}}
const clockText=()=>{const h=(fl(W2.time/1000)+6)%24,m=fl(W2.time%1000*.06);return`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`};
const FACING=['north','west','south','east'];
function drawStatusLine(){const p=player.p,t=tgt;
  // the block or creature under the crosshair
  let tn='';if(tgtE)tn=tgtE.name||MOBS[tgtE.type].n+(tgtE.tame?' (tame)':'')+` · ${Math.ceil(tgtE.hp)}/${tgtE.maxHp}`;else if(t){const n=nameAt(t.x,t.y,t.z),d=B[n];tn=d?d.n:title(n);const s=st(t.x,t.y,t.z);if(d&&d.sign&&s&&s.text)tn+=': '+s.text.filter(Boolean).join(' ');if(d&&d.crop)tn+=d.ripe?' (ripe)':' (growing)';
    const zone=protectedAt(t.x,t.y,t.z,true);if(zone)tn+=' · protected';else if(S.mode==='survival'&&d){const bt=breakTime(d,held());if(bt===Infinity)tn+=' · unbreakable';else if(!canHarvest(d,held()&&ITEMS[held().id]))tn+=' · needs a better tool'}}
  $('svTarget').textContent=tn;
  // compass and clock in either hand
  const ids=[held()&&held().id,P.off&&P.off.id];let tool='';
  if(ids.includes('compass')&&W2.spawn){const a=Math.atan2(-(W2.spawn[0]-p.x),-(W2.spawn[2]-p.z))-player.yaw;tool+=`<span class="cmp" style="transform:rotate(${-a}rad)">▲</span> ${fl(Math.hypot(W2.spawn[0]-p.x,W2.spawn[2]-p.z))} m to spawn `}
  if(ids.includes('clock'))tool+=`<span>${Math.sin(W2.time/24000*Math.PI*2)>-.05?'☀':'☾'} ${clockText()}</span>`;
  $('svTool').innerHTML=tool;
  const dbg=$('svDebug');dbg.hidden=!S.debug&&!SETTINGS.coords;
  if(S.debug){const f=FACING[((Math.round(player.yaw/(Math.PI/2))%4)+4)%4],lx=fl(p.x),ly=fl(p.y),lz=fl(p.z);
    dbg.textContent=`NIT Agartala survival · ${fps} fps\nXYZ ${p.x.toFixed(2)} / ${p.y.toFixed(2)} / ${p.z.toFixed(2)}\nBlock ${lx} ${ly} ${lz} · facing ${f}\nLight: sky ${skyOpen(lx,ly+1,lz)?skyLight():0}, block ${lightNear(lx,ly+1,lz,14)}\nDay ${W2.day+1} ${clockText()} · ${W2.weather}\nEntities ${ENTS.length} · mobs ${ENTS.filter(e=>e.kind==='mob').length}\nTarget ${t?`${t.x} ${t.y} ${t.z} ${nameAt(t.x,t.y,t.z)}`:'-'}\nFree block slots ${FREE.length} / ${SLOT1-SLOT0+1}`}
  else if(SETTINGS.coords)dbg.textContent=`${fl(p.x)} ${fl(p.y)} ${fl(p.z)} · Day ${W2.day+1} ${clockText()}`;
  $('svCool').style.setProperty('--p',cl((S.t-P.lastAtk)*(heldDef()&&heldDef().aspd||4),0,1));$('svCool').hidden=cl((S.t-P.lastAtk)*(heldDef()&&heldDef().aspd||4),0,1)>=1||S.mode==='creative'}
// ---------- furnaces and brewing stands run while their chunk is loaded ----------
function blockEntityTick(){for(const[pk,e]of BE){if(typeof pk!=='number')continue;
    if(e.type==='furnace'){const[x,y,z]=UK(pk);if(!loaded(x,z))continue;const d=defAt(x,y,z),kind=d.use;if(!/^(furnace|blast|smoker)$/.test(kind||''))continue;const sp=kind==='furnace'?1:2;
      const r=smeltFor(e.slots[0],kind),o=e.slots[2],outOk=r&&(!o||o.id===r.o&&o.n<MAXSTACK(o));let ch=false;
      if(e.burn>0)e.burn-=sp;
      if(!(e.burn>0)&&outOk&&fuelOf(e.slots[1])){const f=fuelOf(e.slots[1]);e.burn=e.burnMax=f*20;const fs=e.slots[1];fs.n--;if(!fs.n)e.slots[1]=fs.id==='lava_bucket'?{id:'bucket',n:1}:null;ch=true}
      if(e.burn>0&&outOk){e.cook=(e.cook||0)+sp;if(e.cook>=200){e.cook=0;e.slots[0].n--;if(!e.slots[0].n)e.slots[0]=null;if(o)o.n++;else e.slots[2]={id:r.o,n:1};e.xp=(e.xp||0)+r.xp;ch=true;rsAround(x,y,z)}}
      else if(e.cook)e.cook=r?Math.max(0,e.cook-2*sp):0;
      if(e.burn>0&&S.tick%30===0){particles(x+.5,y+1.05,z+.5,[90,90,90],1,.2,{up:1,v:.2});if(S.tick%120===0)snd('furnace',0,{x:x+.5,y,z:z+.5})}
      if(ch)S.dirty=true;if(S.ui&&S.ui.pk===pk&&(ch||S.tick%4===0))refresh()}
    else if(e.type==='brew'){const[x,y,z]=UK(pk);if(!loaded(x,z))continue;
      if(!e.fuel&&e.slots[4]&&e.slots[4].id==='blaze_powder'){e.slots[4].n--;if(!e.slots[4].n)e.slots[4]=null;e.fuel=20}
      const ing=e.slots[3],can=ing&&[0,1,2].some(i=>brewResult(e.slots[i],ing));
      if(can){if(!e.t){e.tMax=e.t=e.fuel?400:1200;if(e.fuel)e.fuel--}e.t--;if(e.t<=0){for(const i of[0,1,2]){const r=brewResult(e.slots[i],ing);if(r)e.slots[i]=r}ing.n--;if(!ing.n)e.slots[3]=null;e.t=0;snd('brew',0,{x,y,z});S.dirty=true}}
      else e.t=0;if(S.ui&&S.ui.pk===pk&&S.tick%4===0)refresh()}}}
// ---------- input (capture phase, active only in Survival and Creative) ----------
const inUI=()=>!!(S.ui||S.paused||P.dead);
addEventListener('keydown',e=>{if(!S.on||!S.ready)return;if(club.open)return;
  if(binding){e.preventDefault();e.stopImmediatePropagation();if(e.code!=='Escape')SETTINGS.binds[binding]=e.code;binding=null;saveSettings();controlsPage();return}
  const tag=e.target.tagName;if(tag==='INPUT'||tag==='SELECT'||tag==='TEXTAREA'){if(e.code==='Escape'||e.code==='Enter'&&S.ui&&S.ui.kind==='sign'){e.preventDefault();closeUI()}e.stopImmediatePropagation();return}
  e.stopImmediatePropagation();audioInit();
  if($('mapbox').classList.contains('show')){if(['Escape','KeyM',SETTINGS.binds.inventory].includes(e.code)){closePanels();lockMouse()}return}
  if(P.dead)return;
  if(S.paused){if(e.code==='Escape')pause(false);return}
  if(S.ui){if(e.code==='Escape'||e.code===SETTINGS.binds.inventory)closeUI();
    else if(/^Digit[1-9]$/.test(e.code)){const el=document.querySelector('.svSlot[data-k]:hover');if(el){const sl=SL[+el.dataset.k],i=+e.code[5]-1;if(sl&&!sl.out){const a=sl.get(),b=P.inv[i];if(!b||okIn(sl,b)){sl.set(b);P.inv[i]=a;changed()}}}}
    else if(e.code===SETTINGS.binds.drop){const el=document.querySelector('.svSlot[data-k]:hover');if(el){const sl=SL[+el.dataset.k],s=sl&&sl.get();if(s&&!sl.out){const n=e.ctrlKey?s.n:1;dropStack({...s,n});s.n-=n;if(!s.n)sl.set(null);changed()}}}
    return}
  K[e.code]=true;
  const b=SETTINGS.binds;
  if(e.code===b.inventory){openUI('inv');return}
  if(e.code===b.drop){const s=held();if(s){const n=e.ctrlKey?s.n:1;dropStack({...s,n});s.n-=n;if(!s.n)P.inv[P.sel]=null;hudDirty=true;P.swing=.2}return}
  if(e.code===b.swap){const a=P.inv[P.sel];P.inv[P.sel]=P.off;P.off=a;hudDirty=true;return}
  if(e.code===b.debug){S.debug=!S.debug;e.preventDefault();return}
  if(e.code===b.perspective){P.third=!P.third;e.preventDefault();return}
  if(e.code==='F1'){document.body.classList.toggle('clean');e.preventDefault();return}
  if(/^Digit[1-9]$/.test(e.code)){P.sel=+e.code[5]-1;hudDirty=true;return}
  if(e.code==='Escape'){pause(true);return}
  if(['Space','ControlLeft','KeyW','KeyS','KeyD','KeyA','Tab','F3','F5'].includes(e.code))e.preventDefault()},true);
addEventListener('keyup',e=>{if(!S.on)return;K[e.code]=false;if(e.code==='ControlLeft'||e.code===SETTINGS.binds.sprint);e.stopImmediatePropagation()},true);
addEventListener('blur',()=>{for(const k in K)K[k]=false;lmb=rmb=false});
addEventListener('wheel',e=>{if(!S.on||!S.ready||inUI()||e.target!==canvas)return;e.preventDefault();e.stopImmediatePropagation();P.sel=(P.sel+(e.deltaY>0?1:-1)+9)%9;hudDirty=true},{passive:false,capture:true});
addEventListener('mouseup',e=>{if(!S.on||!S.ready)return;if(S.ui)slotUp(e);else mouse(e,false)});
// ---------- start-up ----------
function fillVoid(buf){for(let c=0,n=buf.length/H;c<n;c++){const b=c*H;if(buf[b+10]===0||buf[b+1]===0)continue;for(let y=2;y<=9;y++)if(buf[b+y]===0)buf[b+y]=255}}
function prepTile(k,buf){fillVoid(buf);patchTile(k,buf)}
function findSpawn(){const kp=W.places.find(q=>q[0]==='Knowledge Park')||[0,571,76,1215];
  for(let r=18;r<90;r+=3)for(let a=0;a<24;a++){const x=fl(kp[1]+Math.cos(a/24*6.283)*r),z=fl(kp[3]+Math.sin(a/24*6.283)*r);if(!loaded(x,z))continue;const g=groundAt(x,z);if(g==null)continue;
    if(protectedAt(x,g,z,false)||FLUID[getB(x,g-1,z)]||FLUID[getB(x,g,z)]||SOLIDT[getB(x,g,z)]||SOLIDT[getB(x,g+1,z)]||!skyOpen(x,g+1,z))continue;return[x,g,z]}
  return[kp[1],groundAt(kp[1],kp[3])??kp[2],kp[3]]}
async function start(mode){if(S.on)return;audioInit();S.on=true;S.mode=mode;document.body.classList.add('sv');showIntro(false);$('svLoading').classList.add('show');
  try{
  initIds();buildZones();buildHud();let had=false;
  try{had=await loadWorld()}catch(e){console.warn(e);chat('Saving is unavailable in this browser window, so progress will not be kept.')}
  if(!had){W2.seed=ri(1,1e9);W2.created=Date.now();W2.time=1000}
  pushTables();flushTables();
  for(const[k,buf]of tiles){prepTile(k,buf);if(worker)worker.postMessage({type:'tile',k,buf});else local.addTile(k,buf)}
  const kp=W.places.find(q=>q[0]==='Knowledge Park')||[0,571,76,1215];await loadTile(tileKey(kp[1],kp[3]));
  if(!W2.spawn)W2.spawn=findSpawn();
  let o=null;try{o=await dbGet('player:'+mode)}catch(e){}
  started=true;player.fly=false;closePanels();
  if(!(o&&loadPlayer(o))){resetPlayer();player.p.set(W2.spawn[0]+.5,W2.spawn[1]+.05,W2.spawn[2]+.5);player.v.set(0,0,0);player.yaw=Math.atan2(-(kp[1]-W2.spawn[0]),-(kp[3]-W2.spawn[2]));player.pitch=-.1}
  // every chunk is rebuilt with survival lighting, nearest first so the ground under the player appears first
  {const px=player.p.x,pz=player.p.z,d=k=>{const[cx,cz]=k.split(',').map(Number);return Math.hypot(X0+cx*32+16-px,Z0+cz*32+16-pz)};
    for(const key of[...chunks.keys()].sort((a,b)=>d(a)-d(b)))DIRTYC.add(key);flushRemesh()}
  if(!camera.parent)scene.add(camera);camera.add(hand);scene.add(ENTROOT,pts,crack,outline,ghost,rainMesh);
  loadEnts(S.savedEnts);S.savedEnts=null;
  for(const[pk,s]of STATE)if(s&&s.text&&typeof pk==='number')signMesh(pk);
  S.ready=true;hudDirty=true;$('svLoading').classList.remove('show');
  if(P.dead)showDeath();else lockMouse();
  chat(mode==='creative'?'Creative: E opens every block and item, double-tap Space to fly, blocks break instantly.':had?'Welcome back. Your world was restored.':'Survival: hold left click on a tree to collect wood. E opens your inventory and crafting.');
  emitGame('survival:start',{mode})}
  catch(err){console.error(err);$('svLoading').textContent='Could not start: '+err.message}}
// ---------- the API the base page calls (see build/survival.py) ----------
async function ready(){const sv=$('svSurvival'),cr=$('svCreative');if(!sv)return;sv.disabled=cr.disabled=false;
  sv.onclick=()=>start('survival');cr.onclick=()=>start('creative');
  try{const m=await dbGet('meta');if(m){sv.textContent='Survival · continue';const nw=$('svNew');nw.hidden=false;nw.onclick=async()=>{if(!confirm('Delete the saved survival world and start again? This cannot be undone.'))return;await dbClear();nw.hidden=true;sv.textContent='Survival'}}}catch(e){}}
Object.assign(API,{ready,ui:()=>S.on&&inUI(),frame,pause,mouse,sens:()=>SETTINGS.sens,invertY:()=>SETTINGS.invertY,canTeleport:()=>S.mode==='creative',
  patchTile:(k,buf)=>prepTile(k,buf),meshed,draw:()=>{},start});
// SV.debug (test access to the internals) is added only by the development server: see dev/serve.py --debug
// the screen, pause and death menus listen once
{const sc=$('svScreen');sc.addEventListener('mousedown',e=>{if(e.target.closest('.x')){closeUI();return}const tb=e.target.closest('[data-tab]');if(tb){const t=tb.dataset.tab;if(t==='inventory'){openUI('inv',{tab:'inventory'})}else openUI('creative',{tab:t});return}
    const of=e.target.closest('[data-o]');if(of){const i=+of.dataset.o,u=S.ui,offer=u.offers&&u.offers[i],it=u.box[0];if(!offer||!it)return;const lap=u.box[1]&&u.box[1].n||0;
      if(S.mode!=='creative'&&(P.xpL<offer.cost||lap<offer.lapis)){note('You need more levels or lapis lazuli');return}
      if(S.mode!=='creative'){spendLevels(offer.lapis);u.box[1].n-=offer.lapis;if(!u.box[1].n)u.box[1]=null}
      const ench={};for(const[e2,l]of offer.list)ench[e2]=l;u.box[0]={...it,id:it.id==='book'?'enchanted_book':it.id,ench};P.eseed=ri(1,1e9);snd('enchant',0,player.p);emitGame('survival:enchant',{id:it.id});refresh();return}
    if(e.target.closest('.svSlot'))slotDown(e);else if(CUR&&!e.target.closest('.svWin')){const n=e.button===2?1:CUR.n;dropStack({...CUR,n});CUR.n-=n;if(!CUR.n)CUR=null;refresh()}});
  sc.addEventListener('mouseover',slotOver);sc.addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('mousemove',e=>{if(!S.ui)return;const c=$('svCursor');c.style.left=e.clientX+'px';c.style.top=e.clientY+'px'});
  $('svHot').addEventListener('mouseover',e=>showTip(e.target.closest('.svSlot')));$('svHot').addEventListener('mouseout',()=>$('svTip').hidden=true);
  $('svPause').addEventListener('click',pauseClick);$('svPause').addEventListener('input',pauseInput);$('svPause').addEventListener('change',pauseInput);
  $('svRespawn').onclick=()=>{respawn();emitGame('survival:respawn',{})};$('svDeathQuit').onclick=quitToTitle;
  $('svClickMsg').onclick=()=>lockMouse();
  // touch buttons: hold to mine, tap to use or place, open the inventory
  const tb=(id,down,up)=>{const b=$(id);b.addEventListener('touchstart',e=>{e.preventDefault();down()},{passive:false});b.addEventListener('touchend',e=>{e.preventDefault();up&&up()})};
  tb('svTMine',()=>{if(tgtE)attack(tgtE);lmb=true},()=>{lmb=false});tb('svTUse',()=>{rmb=true;rightClick()},()=>{rmb=false;if(P.using)stopUse(true)});tb('svTInv',()=>S.ui?closeUI():openUI('inv'));
  addEventListener('pagehide',()=>{if(S.on&&S.ready)saveWorld(true)});document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.on&&S.ready)saveWorld(true)})}
