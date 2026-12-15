// Loads the pure Lockdown modules (maps, simulation, bots) into one Node context for tests.
const fs=require('fs'),vm=require('vm'),path=require('path');
module.exports=function load(){
  const ctx={console,Math,Date,performance:{now:()=>Date.now()}};vm.createContext(ctx);
  const dir=path.join(__dirname,'..','src','lockdown');
  const src=['lk_maps.js','lk_sim.js','lk_bots.js'].filter(f=>fs.existsSync(path.join(dir,f))).map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n');
  vm.runInContext(src+'\n;this.LKX={LK_MAPS,LK_MAP_KEYS,lkBuildMap,lkFlood,'+(src.includes('function lkCreateGame')?'lkCreateGame,lkStep,lkAct,lkView,lkDrain,lkLeave,LK_BOT_NAMES,':'')+'}',ctx);
  return ctx.LKX;
};
