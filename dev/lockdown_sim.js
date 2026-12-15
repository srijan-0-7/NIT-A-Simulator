// Headless bot-only Lockdown matches: every match must end, nothing may throw, and win rates should be balanced.
// Usage: node dev/lockdown_sim.js [matches=200]
const LK=require('./lk_load.js')();
const N=+process.argv[2]||200,stats={};let fails=0;
for(let n=0;n<N;n++){
  const map=LK.LK_MAP_KEYS[n%LK.LK_MAP_KEYS.length],size=4+(n%7),imps=size>=7?2:1;
  const players=Array.from({length:size},(_,i)=>({id:'b'+i,name:LK.LK_BOT_NAMES[i],color:i%6,cap:i%4,bot:true}));
  const g=LK.lkCreateGame({map,seed:1000+n,players,impostors:imps,discuss:15,vote:20});
  let t=0,meetings=0,kills=0,ej=0,tasksDone=0;
  try{
    while(g.phase!=='over'&&t<1500){LK.lkStep(g,1/20);t+=1/20;for(const e of g.out){if(e.t==='meeting')meetings++;if(e.t==='kill')kills++;if(e.t==='eject'&&e.id)ej++;if(e.t==='task')tasksDone++}g.out=[]}
  }catch(e){fails++;console.log('THROW',map,n,e.stack);continue}
  const k=map+':'+(g.winner||'timeout');stats[k]=(stats[k]||0)+1;
  const s=stats['_'+map]||(stats['_'+map]={len:0,meet:0,kills:0,ej:0,n:0});s.len+=t;s.meet+=meetings;s.kills+=kills;s.ej+=ej;s.n++;
  if(!g.winner)console.log('TIMEOUT',map,n,'progress',g.progress.toFixed(2),'phase',g.phase,'alive',g.players.filter(p=>p.alive).length);
}
for(const m of LK.LK_MAP_KEYS){const s=stats['_'+m];console.log(m.padEnd(8),'students',stats[m+':student']||0,'impostors',stats[m+':impostor']||0,'timeouts',stats[m+':timeout']||0,
  '| avg',(s.len/s.n).toFixed(0)+'s','meetings',(s.meet/s.n).toFixed(1),'freezes',(s.kills/s.n).toFixed(1),'ejections',(s.ej/s.n).toFixed(1))}
console.log('throws',fails);process.exit(fails?1:0);
