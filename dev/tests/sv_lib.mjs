// Shared helpers for the survival browser tests (used with dev/cdp.mjs and the --debug server).
// X(t, src) evaluates src inside the survival closure (SV.debug.ev), so tests can reach lmb, tgt, P, SL and so on.
export const X = (t, src) => t.ev(`(async()=>{const r=await nitaDbg.SV.debug.ev(${JSON.stringify('(async()=>{' + src + '})()')});return r===undefined?null:JSON.parse(JSON.stringify(r))})()`);

export async function startWorld(t, mode = 'survival', fresh = true) {
  await t.wait("document.getElementById('svSurvival') && !document.getElementById('svSurvival').disabled", 120000);
  if (fresh) await t.ev("new Promise(r=>{const q=indexedDB.deleteDatabase('nita-survival');q.onsuccess=q.onerror=()=>r(1)})");
  await t.ev(`document.getElementById('${mode === 'creative' ? 'svCreative' : 'svSurvival'}').click()`);
  await t.wait('nitaDbg.SV.debug.S.ready', 60000);
  await t.ev("nitaDbg.ev('locked=true')");   // headless Chrome has no pointer lock; the game only reads this flag
  await installHelpers(t);
  await t.wait("nitaDbg.SV.debug.P.ground", 60000).catch(() => { });
}

export async function installHelpers(t) {
  await X(t, `window.QA={
    aim(x,y,z,fx=.5,fy=.5,fz=.5){const p=player.p,e=P.sneak?1.27:1.62,dx=x+fx-p.x,dy=y+fy-(p.y+e),dz=z+fz-p.z;player.yaw=Math.atan2(-dx,-dz);player.pitch=Math.atan2(dy,Math.hypot(dx,dz));camSync(0);updateTarget();return tgt&&[tgt.x,tgt.y,tgt.z]},
    find(re,r=24,o={}){const p=player.p,R=new RegExp(re);let best=null,bd=1e9;
      for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++)for(let dy=-6;dy<=12;dy++){const x=fl(p.x)+dx,y=fl(p.y)+dy,z=fl(p.z)+dz;if(!loaded(x,z))continue;
        const n=nameAt(x,y,z);if(!R.test(n))continue;if(protectedAt(x,y,z,true))continue;if(o.top&&getB(x,y+1,z)!==0)continue;
        const d=Math.hypot(dx,dy,dz);if(d<bd&&QA.standNear(x,y,z)){bd=d;best=[x,y,z]}}return best},
    standNear(x,y,z){let best=null,bd=1e9;for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++)for(let dy=-2;dy<=1;dy++){const a=x+dx,b=y+dy,c=z+dz;
        if(Math.abs(dx)+Math.abs(dz)<1)continue;if(SOLIDT[getB(a,b,c)]||SOLIDT[getB(a,b+1,c)]||FLUID[getB(a,b,c)]||!SOLIDT[getB(a,b-1,c)])continue;
        const d=Math.hypot(a+.5-x-.5,b+1.62-y-.5,c+.5-z-.5);if(d>1.4&&d<3.6&&d<bd){bd=d;best=[a,b,c]}}return best},
    goTo(x,y,z){const s=QA.standNear(x,y,z);if(!s)return false;player.p.set(s[0]+.5,s[1]+.01,s[2]+.5);player.v.set(0,0,0);P.fall=0;camSync(0);return s},
    slotEl(pred){for(const d of document.querySelectorAll('#svScreen .svSlot[data-k]')){const sl=SL[+d.dataset.k];if(sl&&pred(sl,sl.get()))return d}return null},
    click(el,btn=0,shift=false){const o={bubbles:true,button:btn,shiftKey:shift,clientX:10,clientY:10};el.dispatchEvent(new MouseEvent('mousedown',o));dispatchEvent(new MouseEvent('mouseup',o))},
    run(sec,each){for(let i=0;i<sec*20;i++){if(each)each();frame(.05)}return S.t},
    toItems(){const it=ENTS.find(e=>e.kind==='item'&&!e.dead);if(!it)return false;player.p.set(it.p.x,it.p.y+.05,it.p.z);player.v.set(0,0,0);return true},
    // a flat stone platform high above the campus (floor y 116), with an optional 5x5, 3-deep pool in the middle
    arena(pool){const cx=fl(player.p.x),cz=fl(player.p.z),y=116;for(let dx=-12;dx<=12;dx++)for(let dz=-12;dz<=12;dz++){setBlock(cx+dx,y,cz+dz,'stone',{quiet:true});for(let yy=y+1;yy<=y+6;yy++)setBlock(cx+dx,yy,cz+dz,0,{quiet:true})}
      if(pool)for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++)for(let yy=y+1;yy<=y+3;yy++)setBlock(cx+dx,yy,cz+dz,Math.max(Math.abs(dx),Math.abs(dz))===3?'stone':'water',{quiet:true});
      player.p.set(cx+.5+(pool?6:0),y+1.02,cz+.5);player.v.set(0,0,0);P.fall=0;return[cx,y,cz]},
    key(code,down=true){dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))},
  };return 1`);
}
