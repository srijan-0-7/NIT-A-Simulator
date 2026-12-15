// ---------- registry: blocks, items, tools, armour, food, enchantments (all data-driven) ----------
// A block definition (B[name]) holds behaviour. Where the block sits in the voxel world is a runtime id (0..254):
// the campus palette provides 221 ids, and ids 221..254 are handed out on demand to block+shape pairs the campus
// does not contain (see rid()). Ids are reference counted through the edit log and recycled when unused.
const B={},ITEMS={},TOOLS={pickaxe:1,axe:1,shovel:1,hoe:1,sword:1,shears:1};
const title=s=>s.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
const COLORS=['white','orange','magenta','light_blue','yellow','lime','pink','gray','light_gray','cyan','purple','blue','brown','green','red','black'];
const CRGB={white:[233,236,236],orange:[240,118,19],magenta:[189,68,179],light_blue:[58,175,217],yellow:[248,197,39],lime:[112,185,25],pink:[237,141,172],gray:[62,68,71],
  light_gray:[142,142,134],cyan:[21,137,145],purple:[121,42,172],blue:[53,57,157],brown:[114,71,40],green:[84,109,27],red:[160,39,34],black:[20,21,25]};
// material classes give sensible defaults; a block overrides what differs
const MATS={
  stone:{hard:1.5,tool:'pickaxe',tier:0,snd:'stone',blast:6},  rock:{hard:2,tool:'pickaxe',tier:0,snd:'stone',blast:6},
  dirt:{hard:.5,tool:'shovel',snd:'dirt'},  sand:{hard:.5,tool:'shovel',snd:'sand'},  gravel:{hard:.6,tool:'shovel',snd:'gravel'},
  wood:{hard:2,tool:'axe',snd:'wood',flam:20,blast:3},  leaves:{hard:.2,tool:'hoe',snd:'grass',flam:60,trans:0},
  plant:{hard:0,snd:'plant',shape:7,solid:false,repl:false,flam:60,support:'soil'},  wool:{hard:.8,tool:'shears',snd:'wool',flam:30},
  glass:{hard:.3,snd:'glass',drop:null},  metal:{hard:5,tool:'pickaxe',tier:1,snd:'metal',blast:6},  ore:{hard:3,tool:'pickaxe',tier:0,snd:'stone',blast:3},
  snow:{hard:.2,tool:'shovel',snd:'snow'},  ice:{hard:.5,tool:'pickaxe',snd:'glass',slip:.98,drop:null},  misc:{hard:1,snd:'stone'},
};
function block(name,o={}){const m=MATS[o.m||'misc'];const d={name,id:name,m:o.m||'misc',hard:1,blast:null,tool:null,tier:-1,snd:'stone',shape:1,solid:true,repl:false,
    lum:0,flam:0,slip:.6,spd:1,cat:'building',drop:undefined,xp:null,stack:64,...m,...o};
  if(d.blast==null)d.blast=d.hard;if(d.drop===undefined)d.drop=name;if(d.solid&&(d.shape===7||d.shape===18))d.solid=false;
  d.n=o.n||title(name);B[name]=d;if(!o.noItem)item(name,{n:d.n,block:name,cat:d.cat,stack:d.stack});return d}
function item(name,o={}){const d={name,n:o.n||title(name),stack:64,cat:'materials',...o};ITEMS[name]=d;return d}
const isTool=it=>it&&it.tool;

// ---------- natural ----------
block('grass_block',{m:'dirt',hard:.6,drop:'dirt',snd:'grass',cat:'natural',tick:'grass'});
block('dirt',{m:'dirt',cat:'natural',tick:'dirt'});block('coarse_dirt',{m:'dirt',cat:'natural',col:[119,85,59]});block('rooted_dirt',{m:'dirt',cat:'natural',col:[144,103,76]});
block('podzol',{m:'dirt',drop:'dirt',cat:'natural',col:[91,63,24]});block('mycelium',{m:'dirt',hard:.6,drop:'dirt',cat:'natural',col:[111,98,101]});
block('dirt_path',{m:'dirt',hard:.65,drop:'dirt',shape:20,cat:'natural'});
block('farmland',{m:'dirt',hard:.6,drop:'dirt',shape:20,cat:'natural',tick:'farmland',col:[90,60,40],noItem:true});
block('mud',{m:'dirt',cat:'natural',spd:.9});block('clay',{m:'dirt',hard:.6,drop:['clay_ball',4],cat:'natural',col:[160,166,179]});
block('moss_block',{m:'dirt',hard:.1,tool:'hoe',snd:'grass',cat:'natural'});
block('stone',{m:'stone',drop:'cobblestone',cat:'natural'});block('cobblestone',{m:'rock',cat:'building'});block('mossy_cobblestone',{m:'rock',cat:'building',col:[110,118,94]});
block('deepslate',{m:'stone',hard:3,drop:'cobbled_deepslate',cat:'natural',col:[80,80,82]});block('cobbled_deepslate',{m:'stone',hard:3.5,cat:'building',col:[77,77,80]});
for(const r of['granite','diorite','andesite'])block(r,{m:'stone',cat:'natural'});
block('calcite',{m:'stone',hard:.75,cat:'natural',col:[223,224,220]});block('tuff',{m:'stone',cat:'natural',col:[108,109,102]});
block('sand',{m:'sand',fall:1,cat:'natural',col:[219,207,163]});block('red_sand',{m:'sand',fall:1,cat:'natural',col:[190,102,33]});
block('gravel',{m:'gravel',fall:1,drop:[['flint',1,1,.1],['gravel',1,1,.9,'flint']],cat:'natural'});
block('snow_block',{m:'snow',drop:['snowball',4],cat:'natural',col:[249,254,254]});
block('snow',{m:'snow',hard:.1,shape:5,drop:'snowball',repl:true,cat:'natural',col:[249,254,254],n:'Snow Layer'});
block('ice',{m:'ice',melt:1,trans:1,cat:'natural',col:[145,183,253]});block('packed_ice',{m:'ice',cat:'natural',col:[141,180,250]});block('blue_ice',{m:'ice',hard:2.8,slip:.989,cat:'natural',col:[116,167,253]});
block('bedrock',{hard:-1,blast:3600000,cat:'natural',drop:null,col:[85,85,85]});
block('obsidian',{m:'stone',hard:50,blast:1200,tier:3,cat:'natural',col:[21,18,30]});block('crying_obsidian',{m:'stone',hard:50,blast:1200,tier:3,lum:10,cat:'natural',col:[40,10,70]});
block('cobweb',{hard:4,tool:'sword',shape:7,solid:false,drop:'string',web:1,cat:'natural',col:[228,233,234],snd:'wool'});
block('sponge',{hard:.6,tool:'hoe',snd:'grass',cat:'natural',col:[195,192,74]});
block('bone_block',{m:'stone',hard:2,cat:'natural',col:[229,225,207]});
block('amethyst_block',{m:'stone',cat:'natural',col:[133,97,191],snd:'glass'});
block('dripstone_block',{m:'stone',cat:'natural',col:[134,107,92]});
block('hay_block',{hard:.5,tool:'hoe',snd:'grass',soft:.2,cat:'building',flam:60});

// ores: tier = harvest tier needed (0 wood/gold, 1 stone, 2 iron, 3 diamond); fort = fortune applies
const ORES=[['coal',0,['coal',1],[0,2],[35,35,35]],['iron',1,['raw_iron',1],null,[216,175,147]],['copper',1,['raw_copper',2,5],null,[200,110,70]],
  ['gold',2,['raw_gold',1],null,[250,210,50]],['redstone',2,['redstone',4,5],[1,5],[200,20,20]],['lapis',1,['lapis_lazuli',4,9],[2,5],[30,70,180]],
  ['diamond',2,['diamond',1],[3,7],[90,225,220]],['emerald',2,['emerald',1],[3,7],[40,200,90]]];
for(const[o,t,dr,xp,c]of ORES){ORE[o+'_ore']=c;block(o+'_ore',{m:'ore',tier:t,drop:[[dr[0],dr[1],dr[2]||dr[1],1]],fort:1,xp,cat:'natural'});
  ORE['deepslate_'+o+'_ore']=c;block('deepslate_'+o+'_ore',{m:'ore',hard:4.5,tier:t,drop:[[dr[0],dr[1],dr[2]||dr[1],1]],fort:1,xp,cat:'natural'})}
ORE.nether_quartz_ore=[235,228,218];ORE.nether_gold_ore=[250,210,50];
block('nether_quartz_ore',{m:'ore',drop:[['quartz',1,1,1]],fort:1,xp:[2,5],cat:'nether'});
block('nether_gold_ore',{m:'ore',drop:[['gold_nugget',2,6,1]],fort:1,xp:[0,1],cat:'nether'});
block('ancient_debris',{m:'ore',hard:30,blast:1200,tier:3,cat:'nether',col:[95,64,56]});
for(const r of['iron','gold','copper'])block('raw_'+r+'_block',{m:'metal',tier:1,cat:'building',col:r==='iron'?[166,135,107]:r==='gold'?[221,169,46]:[154,105,79]});

// ---------- wood: every species gets the full set ----------
const WOODS={oak:[162,130,78,109,85,50],spruce:[114,84,48,58,37,16],birch:[192,175,121,216,215,210],jungle:[160,115,80,85,67,25],acacia:[168,90,50,103,96,86],
  dark_oak:[66,43,20,60,46,26],mangrove:[117,54,48,83,66,41],cherry:[226,178,172,54,33,44],bamboo:[193,173,80,180,160,60],crimson:[101,48,70,92,25,29],warped:[43,104,99,58,58,77]};
const LEAF={oak:[62,112,44],spruce:[56,89,56],birch:[96,140,62],jungle:[62,112,44],acacia:[78,120,40],dark_oak:[62,112,44],mangrove:[62,112,44],cherry:[228,170,200]};
for(const[w,c]of Object.entries(WOODS)){
  const nether=w==='crimson'||w==='warped',pl=[c[0],c[1],c[2]],lg=[c[3],c[4],c[5]],o={m:'wood',cat:'wood',col:pl,flam:nether?0:20};
  const stem=nether?'_stem':w==='bamboo'?'_block':'_log';
  block(w+stem,{...o,col:lg,fuel:15});block('stripped_'+w+stem,{...o,col:pl.map(v=>v*.9|0),fuel:15});
  if(w!=='bamboo'){block(w+(nether?'_hyphae':'_wood'),{...o,col:lg});}
  block(w+'_planks',{...o,fuel:15});
  block(w+'_slab',{...o,shape:2,slab:1,fuel:7.5});block(w+'_stairs',{...o,stairs:1,fuel:15});
  block(w+'_fence',{...o,shape:8,fence:'fence',fuel:15});block(w+'_fence_gate',{...o,shape:9,gate:1,fuel:15});
  block(w+'_door',{...o,hard:3,shape:14,door:1,cat:'redstone',stack:64});block(w+'_trapdoor',{...o,hard:3,shape:5,trapdoor:1,cat:'redstone'});
  block(w+'_button',{...o,hard:.5,shape:26,solid:false,button:30,cat:'redstone'});block(w+'_pressure_plate',{...o,hard:.5,shape:25,solid:false,plate:'all',cat:'redstone'});
  block(w+'_sign',{...o,hard:1,shape:31,solid:false,sign:1,stack:16,cat:'functional'});
  if(LEAF[w]){block(w+'_leaves',{m:'leaves',cat:'natural',col:LEAF[w],leaf:w,tick:'leaves'});
    block(w+'_sapling',{m:'plant',cat:'natural',col:LEAF[w].map(v=>v*.8|0),sapling:w,tick:'sapling'})}
}
block('flowering_azalea_leaves',{m:'leaves',cat:'natural',leaf:'oak'});block('azalea_leaves',{m:'leaves',cat:'natural',leaf:'oak',col:[96,120,44]});
block('bamboo',{m:'plant',shape:31,solid:true,hard:1,tool:'axe',cat:'natural',col:[93,144,19],support:'soil',grow:'tall',fuel:2.5});
block('sugar_cane',{m:'plant',support:'cane',grow:'tall',cat:'natural'});
block('cactus',{m:'plant',hard:.4,shape:21,solid:true,support:'sand',grow:'tall',hurt:1,cat:'natural',col:[88,142,46],flam:0});
block('vine',{m:'plant',shape:14,climb:1,support:'wall',cat:'natural',tool:'shears',drop:null,col:[70,120,40]});
block('ladder',{m:'wood',hard:.4,shape:14,solid:false,climb:1,support:'wall',cat:'functional',col:[124,96,54],fuel:15});
block('scaffolding',{hard:0,shape:13,solid:false,climb:1,cat:'functional',col:[170,140,80],snd:'wood',fuel:2.5});
for(const f of['short_grass','fern'])block(f,{m:'plant',repl:true,drop:[['wheat_seeds',1,1,.125]],shearDrop:1,cat:'natural'});
block('tall_grass',{m:'plant',repl:true,drop:[['wheat_seeds',1,1,.125]],cat:'natural'});block('dead_bush',{m:'plant',repl:true,drop:[['stick',0,2,1]],support:'sand',cat:'natural',col:[148,108,60]});
const FLOWERS={dandelion:'yellow',poppy:'red',blue_orchid:'light_blue',allium:'magenta',azure_bluet:'light_gray',red_tulip:'red',orange_tulip:'orange',white_tulip:'light_gray',
  pink_tulip:'pink',oxeye_daisy:'light_gray',cornflower:'blue',lily_of_the_valley:'white',wither_rose:'black',sunflower:'yellow',lilac:'magenta',rose_bush:'red',peony:'pink'};
for(const[f,dye]of Object.entries(FLOWERS)){block(f,{m:'plant',cat:'natural',dye,col:CRGB[dye]});if(!PETAL[f])PETAL[f]=CRGB[dye]}
for(const f of['wildflowers','firefly_bush','bush','flowering_azalea','azalea'])block(f,{m:'plant',cat:'natural',lum:f==='firefly_bush'?2:0});
block('brown_mushroom',{m:'plant',support:'any',cat:'natural',col:[154,117,92],lum:1,tick:'mushroom'});block('red_mushroom',{m:'plant',support:'any',cat:'natural',col:[226,18,18],tick:'mushroom'});
block('sweet_berry_bush',{m:'plant',cat:'natural',col:[40,90,40],tick:'berry',hurtSlow:1,drop:[['sweet_berries',1,2,1]],noItem:true});
block('lily_pad',{m:'plant',shape:4,solid:true,support:'water',cat:'natural'});
block('pumpkin',{hard:1,tool:'axe',snd:'wood',cat:'natural',col:[198,118,24]});block('carved_pumpkin',{hard:1,tool:'axe',snd:'wood',cat:'natural',col:[198,118,24]});
block('jack_o_lantern',{hard:1,tool:'axe',snd:'wood',lum:15,cat:'natural',col:[220,150,30]});
block('melon',{hard:1,tool:'axe',snd:'wood',drop:[['melon_slice',3,7,1]],fort:1,cat:'natural',col:[110,145,30]});
// crops: young stages share one block (stage kept in the block-state map), the ripe stage is its own block
const CROPS={wheat:{seed:'wheat_seeds',ripe:[['wheat',1,1,1],['wheat_seeds',0,3,1]],col:[100,160,40],rcol:[200,170,60]},
  carrots:{seed:'carrot',ripe:[['carrot',2,5,1]],col:[80,150,40],rcol:[230,130,30]},potatoes:{seed:'potato',ripe:[['potato',2,5,1],['poisonous_potato',1,1,.02]],col:[80,150,40],rcol:[200,170,90]},
  beetroots:{seed:'beetroot_seeds',ripe:[['beetroot',1,1,1],['beetroot_seeds',1,3,1]],col:[80,150,40],rcol:[160,40,50]}};
for(const[c,o]of Object.entries(CROPS)){block(c,{m:'plant',support:'farmland',crop:c,tick:'crop',drop:[[o.seed,1,1,1]],col:o.col,noItem:true,flam:0});
  block(c+'_ripe',{m:'plant',support:'farmland',crop:c,ripe:1,drop:o.ripe,col:o.rcol,noItem:true,n:title(c)+' (ripe)',flam:0})}
block('melon_stem',{m:'plant',support:'farmland',tick:'stem',fruit:'melon',drop:[['melon_seeds',1,1,1]],noItem:true,col:[120,150,40]});
block('pumpkin_stem',{m:'plant',support:'farmland',tick:'stem',fruit:'pumpkin',drop:[['pumpkin_seeds',1,1,1]],noItem:true,col:[120,150,40]});

// ---------- liquids, fire ----------
block('water',{hard:-2,shape:18,solid:false,repl:true,fluid:1,drop:null,noItem:true,cat:'natural'});
block('flowing_water',{hard:-2,shape:18,solid:false,repl:true,fluid:1,flow:1,drop:null,noItem:true,col:[50,100,200]});
block('lava',{hard:-2,shape:1,solid:false,repl:true,fluid:2,lum:15,drop:null,noItem:true,cat:'natural'});
block('flowing_lava',{hard:-2,shape:1,solid:false,repl:true,fluid:2,flow:1,lum:15,drop:null,noItem:true,col:[230,110,20]});
block('fire',{hard:0,shape:7,solid:false,repl:true,lum:15,drop:null,noItem:true,fire:1,tick:'fire',col:[240,150,30]});
block('soul_fire',{hard:0,shape:7,solid:false,repl:true,lum:10,drop:null,noItem:true,fire:1,col:[60,200,220]});

// ---------- building ----------
const HARDB={};for(const[n,c,h]of[['stone_bricks'],['mossy_stone_bricks',[110,118,94]],['cracked_stone_bricks',[118,117,118]],['chiseled_stone_bricks',[119,118,119]],['smooth_stone'],
  ['bricks',null,2],['mud_bricks',[137,103,79]],['sandstone',null,.8],['red_sandstone',[186,99,29],.8],['smooth_sandstone'],['cut_sandstone',[217,206,159],.8],
  ['polished_granite'],['polished_diorite'],['polished_andesite'],['polished_deepslate',null,3.5],['deepslate_bricks',[70,70,71],3.5],['deepslate_tiles',[54,54,55],3.5],
  ['quartz_block',[235,229,222],.8],['smooth_quartz',null,2],['quartz_pillar',null,.8],['chiseled_quartz_block',[231,226,218],.8],['quartz_bricks',[234,229,221],.8],
  ['prismarine'],['prismarine_bricks',[99,171,158]],['dark_prismarine',[51,91,75]],['purpur_block',[169,125,169]],['purpur_pillar',[171,129,171]],['end_stone',[219,222,158],3],['end_stone_bricks',[218,224,162],3],
  ['nether_bricks',[44,21,26],2],['red_nether_bricks',[69,7,9],2],['netherrack',[97,38,38],.4],['basalt',[73,72,77],1.25],['polished_basalt',[99,98,100],1.25],['smooth_basalt',[72,72,78],1.25],
  ['blackstone',[42,35,40]],['polished_blackstone',[53,48,56],2],['polished_blackstone_bricks',[48,42,49]],['gilded_blackstone',[55,42,38]],['terracotta',null,1.25],
  ['packed_mud',[142,106,79],1]]){
  const cat=/nether|basalt|blackstone/.test(n)?'nether':/end_stone|purpur/.test(n)?'end':'building';
  block(n,{m:'stone',hard:h==null?1.5:h,...(c?{col:c}:{}),cat,...(n==='netherrack'?{burn:1}:{})})}
for(const n of['stone_brick','brick','cobblestone','sandstone','quartz','polished_andesite','polished_diorite','polished_granite','polished_deepslate','deepslate_brick','prismarine','purpur','nether_brick','red_nether_brick','blackstone','polished_blackstone','end_stone_brick','smooth_stone','smooth_quartz','mud_brick','granite','andesite','diorite','stone']){
  const base=n==='quartz'?'quartz_block':n==='purpur'?'purpur_block':n.endsWith('brick')?n+'s':n;
  block(n+'_slab',{m:'stone',shape:2,slab:1,cat:'building',col:B[base]&&B[base].col});
  block(n+'_stairs',{m:'stone',stairs:1,cat:'building',col:B[base]&&B[base].col});
  if(!/quartz|purpur|smooth|polished_(andesite|diorite|granite)$/.test(n))block(n+'_wall',{m:'stone',shape:8,fence:'wall',cat:'building',col:B[base]&&B[base].col})}
block('andesite_wall',{m:'stone',shape:8,fence:'wall',cat:'building'});block('stone_brick_wall',{m:'stone',shape:8,fence:'wall',cat:'building'});block('red_nether_brick_wall',{m:'stone',shape:8,fence:'wall',cat:'nether'});
block('glass',{m:'glass',cat:'building',col:[175,213,219]});block('tinted_glass',{m:'glass',drop:'tinted_glass',cat:'building'});
block('glass_pane',{m:'glass',shape:8,fence:'pane',cat:'building'});block('iron_bars',{m:'metal',tier:-1,shape:8,fence:'pane',cat:'building'});
for(const c of COLORS){
  block(c+'_wool',{m:'wool',cat:'colored',col:CRGB[c],dyeC:c});block(c+'_carpet',{m:'wool',hard:.1,shape:4,cat:'colored',col:CRGB[c]});
  block(c+'_concrete',{m:'stone',hard:1.8,cat:'colored',col:CRGB[c].map(v=>v*.88|0)});
  block(c+'_concrete_powder',{m:'sand',fall:1,powder:c+'_concrete',cat:'colored',col:CRGB[c].map(v=>Math.min(255,v*.95+20|0))});
  block(c+'_terracotta',{m:'stone',hard:1.25,cat:'colored',col:CRGB[c].map((v,i)=>v*.55+[60,40,30][i]|0)});
  block(c+'_glazed_terracotta',{m:'stone',hard:1.4,cat:'colored',col:CRGB[c],glazed:1});
  block(c+'_stained_glass',{m:'glass',cat:'colored',col:CRGB[c]});block(c+'_stained_glass_pane',{m:'glass',shape:8,fence:'pane',cat:'colored',col:CRGB[c]});
  block(c+'_bed',{hard:.2,snd:'wool',shape:33,bed:1,stack:1,cat:'functional',col:CRGB[c],drop:c+'_bed'});
}
for(const[n,c,t]of[['iron_block',[220,220,220],1],['gold_block',[246,208,61],2],['diamond_block',[98,237,228],2],['emerald_block',[42,203,88],2],['lapis_block',[31,67,140],1],
  ['redstone_block',[175,24,5],0],['coal_block',[16,15,15],0],['copper_block',[192,107,79],1],['netherite_block',[66,61,63],3]]){
  block(n,{m:'metal',tier:t,col:c,cat:'building',...(n==='netherite_block'?{hard:50,blast:1200}:{}),...(n==='redstone_block'?{power:15,cat:'redstone'}:{}),...(n==='coal_block'?{fuel:800}:{})})}
for(const s of['','exposed_','weathered_','oxidized_'])for(const v of['cut_copper','copper_block']){if(!s&&v==='copper_block')continue;block(s+v,{m:'metal',tier:1,cat:'building'})}
block('glowstone',{m:'glass',lum:15,drop:[['glowstone_dust',2,4,1]],fort:1,cat:'building',col:[250,215,120]});
block('sea_lantern',{m:'glass',lum:15,drop:[['prismarine_crystals',2,3,1]],cat:'building'});
block('shroomlight',{hard:1,tool:'hoe',lum:15,snd:'wood',cat:'nether',col:[240,146,70]});
block('magma_block',{m:'stone',hard:.5,lum:3,hot:1,cat:'nether',col:[142,63,31]});
block('soul_sand',{m:'sand',spd:.4,cat:'nether',col:[81,62,50]});block('soul_soil',{m:'sand',cat:'nether',col:[75,57,46]});
block('end_rod',{hard:0,shape:31,solid:false,lum:14,cat:'end',col:[240,235,230]});
block('chorus_plant',{hard:.4,tool:'axe',shape:8,cat:'end',col:[93,57,93],drop:[['chorus_fruit',0,1,1]]});block('chorus_flower',{hard:.4,tool:'axe',cat:'end',col:[151,120,151]});
block('slime_block',{hard:0,snd:'slime',bounce:1,trans:1,cat:'redstone',col:[112,192,92]});block('honey_block',{hard:0,snd:'slime',spd:.4,trans:1,cat:'redstone',col:[251,185,52]});
block('bookshelf',{m:'wood',hard:1.5,drop:[['book',3,3,1]],cat:'building'});block('chiseled_bookshelf',{m:'wood',hard:1.5,cat:'building',col:[162,130,78]});
block('lantern',{m:'metal',hard:3.5,tier:0,shape:13,solid:true,lum:15,cat:'functional'});block('soul_lantern',{m:'metal',hard:3.5,tier:0,shape:13,lum:10,cat:'functional',col:[70,110,120]});
block('torch',{hard:0,shape:19,solid:false,lum:14,support:'floor',snd:'wood',cat:'functional',col:[255,200,80]});
block('soul_torch',{hard:0,shape:19,solid:false,lum:10,support:'floor',snd:'wood',cat:'functional',col:[90,220,230]});
block('chain',{m:'metal',shape:31,cat:'building',col:[60,64,74]});
block('flower_pot',{hard:0,shape:13,cat:'functional'});block('decorated_pot',{hard:0,shape:13,cat:'functional'});
block('cake',{hard:.5,shape:24,snd:'wool',cake:1,stack:1,cat:'food',drop:null});
// decorative furniture that ships with the campus palette
for(const n of['potted_cactus','potted_oak_sapling','potted_red_tulip','potted_fern','potted_bamboo','potted_azalea_bush'])block(n,{hard:0,shape:13,drop:[['flower_pot',1,1,1]],cat:'functional',noItem:true});
block('daylight_detector',{m:'wood',hard:.2,shape:5,daylight:1,cat:'redstone'});block('lightning_rod',{m:'metal',hard:3,tier:0,shape:31,cat:'redstone'});
block('cauldron',{m:'metal',hard:2,tier:0,cat:'functional',cauldron:1});block('water_cauldron',{m:'metal',hard:2,tier:0,drop:'cauldron',cauldron:2,cat:'functional',noItem:true});

// ---------- functional ----------
const UIB={crafting_table:'craft',furnace:'furnace',blast_furnace:'blast',smoker:'smoker',chest:'chest',trapped_chest:'chest',barrel:'chest',ender_chest:null,
  anvil:'anvil',chipped_anvil:'anvil',damaged_anvil:'anvil',enchanting_table:'enchant',brewing_stand:'brew',grindstone:'grind',stonecutter:'cut',smithing_table:'smith',
  loom:null,cartography_table:null,fletching_table:null,composter:'compost',lectern:null,bell:'bell',beacon:null,respawn_anchor:null,jukebox:null,note_block:'note',
  dispenser:'disp',dropper:'disp',hopper:'hopper',shulker_box:'chest'};
for(const[n,u]of Object.entries(UIB)){
  const wood=/crafting|chest|barrel|loom|cartography|fletching|composter|lectern|smithing|note_block|jukebox/.test(n);
  block(n,{m:wood?'wood':'stone',hard:/anvil/.test(n)?5:n==='enchanting_table'?5:n==='beacon'?3:n==='respawn_anchor'?50:wood?2.5:3.5,tier:/anvil|enchanting|respawn/.test(n)?(n==='respawn_anchor'?3:0):wood?-1:0,
    use:u,cat:/dispenser|dropper|hopper|note_block/.test(n)?'redstone':'functional',shape:n==='enchanting_table'?32:n==='brewing_stand'?13:1,
    fall:/anvil/.test(n)?1:0,lum:n==='beacon'?15:0,...(n==='trapped_chest'?{power:'chest'}:{}),...(wood&&n!=='crafting_table'?{fuel:15}:{}),stack:n==='shulker_box'?1:64,
    ...(u===null?{deco:1}:{})})}
block('ender_chest',{m:'stone',hard:22.5,blast:600,deco:1,lum:7,cat:'functional',col:[40,50,50]});
block('lectern',{m:'wood',hard:2.5,deco:1,cat:'functional'});
block('tnt',{hard:0,snd:'grass',tnt:1,flam:100,cat:'redstone',col:[200,50,40]});

// ---------- redstone ----------
block('redstone_wire',{hard:0,shape:4,solid:false,wire:1,drop:'redstone',noItem:true,col:[110,10,10],n:'Redstone Dust'});
block('redstone_wire_on',{hard:0,shape:4,solid:false,wire:1,drop:'redstone',noItem:true,col:[250,40,20],lum:1,n:'Redstone Dust'});
block('redstone_torch',{hard:0,shape:19,solid:false,lum:7,support:'floor',rtorch:1,power:15,cat:'redstone',col:[230,40,20]});
block('redstone_torch_off',{hard:0,shape:19,solid:false,support:'floor',rtorch:1,drop:'redstone_torch',noItem:true,col:[90,30,20],n:'Redstone Torch'});
block('lever',{hard:.5,shape:26,solid:false,lever:1,support:'any',cat:'redstone',col:[110,110,110]});
block('lever_on',{hard:.5,shape:26,solid:false,lever:1,power:15,support:'any',drop:'lever',noItem:true,col:[150,120,90],n:'Lever'});
block('stone_button',{m:'stone',hard:.5,shape:26,solid:false,button:20,cat:'redstone'});block('polished_blackstone_button',{m:'stone',hard:.5,shape:26,solid:false,button:20,cat:'redstone',col:[53,48,56]});
block('stone_pressure_plate',{m:'stone',hard:.5,shape:25,solid:false,plate:'mob',cat:'redstone'});
block('light_weighted_pressure_plate',{m:'metal',hard:.5,shape:25,solid:false,plate:'all',cat:'redstone',col:[246,208,61]});block('heavy_weighted_pressure_plate',{m:'metal',hard:.5,shape:25,solid:false,plate:'all',cat:'redstone',col:[220,220,220]});
block('repeater',{hard:0,shape:5,repeater:1,cat:'redstone',col:[160,160,160]});block('repeater_on',{hard:0,shape:5,repeater:1,drop:'repeater',noItem:true,col:[200,120,110],n:'Repeater'});
block('comparator',{hard:0,shape:5,comparator:1,cat:'redstone',col:[170,165,160]});block('comparator_on',{hard:0,shape:5,comparator:1,drop:'comparator',noItem:true,col:[210,140,130],n:'Comparator'});
block('redstone_lamp',{hard:.3,snd:'glass',lamp:1,cat:'redstone',col:[120,70,40]});block('redstone_lamp_on',{hard:.3,snd:'glass',lamp:1,lum:15,drop:'redstone_lamp',noItem:true,col:[240,190,110],n:'Redstone Lamp'});
block('piston',{m:'stone',piston:1,cat:'redstone',col:[150,140,120]});block('sticky_piston',{m:'stone',piston:2,cat:'redstone',col:[130,150,110]});
block('piston_head',{m:'stone',shape:5,piston:3,drop:null,noItem:true,col:[170,150,110]});
block('observer',{m:'stone',hard:3,observer:1,cat:'redstone',col:[100,100,100]});block('target',{hard:.5,tool:'hoe',snd:'grass',cat:'redstone',col:[230,200,190]});
block('iron_door',{m:'metal',hard:5,tier:0,shape:14,door:2,cat:'redstone',col:[202,202,202]});block('iron_trapdoor',{m:'metal',hard:5,tier:0,shape:5,trapdoor:2,cat:'redstone'});
block('rail',{m:'metal',hard:.7,tier:-1,shape:4,solid:false,cat:'redstone',col:[130,120,100],deco:1});

// ---------- items ----------
const TIERS={wooden:{t:0,sp:2,dur:59,dm:0,mat:'#planks',col:[150,116,65],en:15},stone:{t:1,sp:4,dur:131,dm:1,mat:'#stone_crafting',col:[130,130,130],en:5},
  iron:{t:2,sp:6,dur:250,dm:2,mat:'iron_ingot',col:[216,216,216],en:14},golden:{t:0,sp:12,dur:32,dm:0,mat:'gold_ingot',col:[250,220,70],en:22},
  diamond:{t:3,sp:8,dur:1561,dm:3,mat:'diamond',col:[90,230,220],en:10},netherite:{t:4,sp:9,dur:2031,dm:4,mat:'netherite_ingot',col:[80,72,75],en:15}};
const TOOLDMG={sword:[4,5,6,4,7,8],pickaxe:[2,3,4,2,5,6],axe:[7,9,9,7,9,10],shovel:[2.5,3.5,4.5,2.5,5.5,6.5],hoe:[1,1,1,1,1,1]};
const TOOLSPD={sword:[1.6,1.6,1.6,1.6,1.6,1.6],pickaxe:[1.2,1.2,1.2,1.2,1.2,1.2],axe:[.8,.8,.9,1,1,1],shovel:[1,1,1,1,1,1],hoe:[1,2,3,1,4,4]};
Object.entries(TIERS).forEach(([tn,T],i)=>{for(const tool of['sword','pickaxe','axe','shovel','hoe'])
  item(tn+'_'+tool,{tool,tier:T.t,speed:T.sp,dur:T.dur,dmg:TOOLDMG[tool][i],aspd:TOOLSPD[tool][i],stack:1,cat:tool==='sword'||tool==='axe'?'combat':'tools',col:T.col,repair:T.mat,ench:T.en,kind:tool,mat:tn,fuel:tn==='wooden'?10:0})});
item('shears',{tool:'shears',speed:1,dur:238,stack:1,cat:'tools',kind:'shears',repair:'iron_ingot'});
item('flint_and_steel',{dur:64,stack:1,cat:'tools',use:'ignite',kind:'flint_and_steel'});
item('fishing_rod',{dur:64,stack:1,cat:'tools',use:'fish',kind:'fishing_rod',ench:1,fuel:15});
item('bow',{dur:384,stack:1,cat:'combat',use:'bow',kind:'bow',ench:1,fuel:15});item('crossbow',{dur:465,stack:1,cat:'combat',use:'crossbow',kind:'crossbow',ench:1});
item('shield',{dur:336,stack:1,cat:'combat',use:'shield',kind:'shield',repair:'#planks'});item('trident',{dur:250,stack:1,cat:'combat',use:'trident',kind:'trident',dmg:9,aspd:1.1,ench:1});
item('bucket',{stack:16,cat:'tools',use:'bucket',kind:'bucket'});item('water_bucket',{stack:1,cat:'tools',use:'bucket',fluid:'water',kind:'bucket',col:[50,100,220]});
item('lava_bucket',{stack:1,cat:'tools',use:'bucket',fluid:'lava',kind:'bucket',fuel:1000,col:[230,110,20]});item('milk_bucket',{stack:1,cat:'food',use:'drink',kind:'bucket',col:[245,245,245],milk:1});
item('compass',{cat:'tools',stack:64,kind:'compass',hud:'compass'});item('clock',{cat:'tools',stack:64,kind:'clock',hud:'clock'});
item('map',{n:'Campus Map',cat:'tools',stack:64,use:'map',kind:'map'});
item('name_tag',{cat:'tools',stack:64,kind:'name_tag',use:'nametag'});item('lead',{cat:'tools',kind:'lead',use:'lead'});
item('saddle',{cat:'tools',stack:1,kind:'saddle'});
item('arrow',{cat:'combat',kind:'arrow'});item('spectral_arrow',{cat:'combat',kind:'arrow',col:[240,220,90]});
item('snowball',{stack:16,cat:'combat',use:'throw',kind:'snowball'});item('egg',{stack:16,cat:'materials',use:'throw',kind:'egg'});
item('ender_pearl',{stack:16,cat:'misc',use:'throw',kind:'pearl'});item('experience_bottle',{cat:'misc',use:'throw',kind:'xpbottle'});
item('bone_meal',{cat:'materials',use:'bonemeal',kind:'dye',col:[240,240,230]});
// armour: points per slot (head, chest, legs, feet) and durability multiplier
const ARMOR={leather:{p:[1,3,2,1],d:5,tough:0,col:[160,100,60],en:15,mat:'leather'},chainmail:{p:[2,5,4,1],d:15,tough:0,col:[150,150,155],en:12,mat:'iron_ingot'},
  iron:{p:[2,6,5,2],d:15,tough:0,col:[216,216,216],en:9,mat:'iron_ingot'},golden:{p:[2,5,3,1],d:7,tough:0,col:[250,220,70],en:25,mat:'gold_ingot'},
  diamond:{p:[3,8,6,3],d:33,tough:2,col:[90,230,220],en:10,mat:'diamond'},netherite:{p:[3,8,6,3],d:37,tough:3,kb:.1,col:[80,72,75],en:15,mat:'netherite_ingot'}};
const ASLOT=['helmet','chestplate','leggings','boots'],ABASE=[11,16,15,13];
for(const[m,A]of Object.entries(ARMOR))ASLOT.forEach((s,i)=>item(m+'_'+s,{armor:i,def:A.p[i],tough:A.tough,kbr:A.kb||0,dur:ABASE[i]*A.d,stack:1,cat:'combat',col:A.col,ench:A.en,repair:A.mat,kind:s,mat:m}));
item('turtle_helmet',{armor:0,def:2,dur:275,stack:1,cat:'combat',col:[70,150,60],kind:'helmet',ench:9,respire:1});
// food: [hunger, saturation, eating seconds, effects [[name,seconds,level,chance]], leftover]
const FOOD={apple:[4,2.4],baked_potato:[5,6],beetroot:[1,1.2],beetroot_soup:[6,7.2,1.6,null,'bowl'],bread:[5,6],carrot:[3,3.6],cooked_beef:[8,12.8],cooked_chicken:[6,7.2],
  cooked_cod:[5,6],cooked_mutton:[6,9.6],cooked_porkchop:[8,12.8],cooked_rabbit:[5,6],cooked_salmon:[6,9.6],cookie:[2,.4],dried_kelp:[1,.6,.8],
  golden_apple:[4,9.6,1.6,[['regeneration',5,2,1],['absorption',120,1,1]]],enchanted_golden_apple:[4,9.6,1.6,[['regeneration',20,2,1],['absorption',120,4,1],['resistance',300,1,1],['fire_resistance',300,1,1]]],
  golden_carrot:[6,14.4],melon_slice:[2,1.2],mushroom_stew:[6,7.2,1.6,null,'bowl'],poisonous_potato:[2,1.2,1.6,[['poison',5,1,.6]]],potato:[1,.6],pumpkin_pie:[8,4.8],
  rabbit_stew:[10,12,1.6,null,'bowl'],beef:[3,1.8],chicken:[2,1.2,1.6,[['hunger',30,1,.3]]],cod:[2,.4],mutton:[2,1.2],porkchop:[3,1.8],rabbit:[3,1.8],salmon:[2,.4],
  rotten_flesh:[4,.8,1.6,[['hunger',30,1,.8]]],spider_eye:[2,3.2,1.6,[['poison',5,1,1]]],sweet_berries:[2,.4],tropical_fish:[1,.2],
  pufferfish:[1,.2,1.6,[['poison',60,2,1],['hunger',15,3,1],['nausea',15,1,1]]],honey_bottle:[6,1.2,2,null,'glass_bottle'],chorus_fruit:[4,2.4]};
for(const[f,v]of Object.entries(FOOD))item(f,{food:v[0],sat:v[1],eat:v[2]||1.6,eff:v[3]||null,left:v[4]||null,cat:'food',stack:/soup|stew/.test(f)?1:64,always:/golden_apple|chorus|honey/.test(f),kind:'food',
  ...(f==='sweet_berries'?{plant:'sweet_berry_bush'}:{}),...(f==='carrot'?{plant:'carrots'}:{}),...(f==='potato'?{plant:'potatoes'}:{})});
for(const s of['wheat_seeds','beetroot_seeds','melon_seeds','pumpkin_seeds'])item(s,{cat:'materials',plant:s==='wheat_seeds'?'wheat':s==='beetroot_seeds'?'beetroots':s.replace('_seeds','_stem'),kind:'seeds'});
for(const m of['stick','coal','charcoal','raw_iron','raw_gold','raw_copper','iron_ingot','gold_ingot','copper_ingot','iron_nugget','gold_nugget','diamond','emerald','lapis_lazuli','redstone',
  'quartz','netherite_scrap','netherite_ingot','flint','feather','leather','rabbit_hide','string','bone','gunpowder','slime_ball','wheat','sugar','paper','book','glass_bottle','bowl',
  'clay_ball','brick','nether_brick','glowstone_dust','blaze_rod','blaze_powder','nether_wart','fermented_spider_eye','glistering_melon_slice','magma_cream','rabbit_foot',
  'ghast_tear','phantom_membrane','prismarine_shard','prismarine_crystals','ink_sac','cocoa_beans','amethyst_shard','honeycomb','enchanted_book','writable_book','firework_rocket','scute'])
  item(m,{cat:'materials',kind:m,...(m==='coal'||m==='charcoal'?{fuel:80}:{}),...(m==='stick'?{fuel:5}:{}),...(m==='blaze_rod'?{fuel:120}:{}),...(m==='enchanted_book'||m==='book'?{stack:m==='book'?64:1,ench:1}:{}),
    ...(m==='redstone'?{place:'redstone_wire'}:{}),...(m==='nether_wart'?{brew:1}:{})});
for(const c of COLORS)item(c+'_dye',{cat:'materials',kind:'dye',col:CRGB[c],dye:c});
item('potion',{stack:1,cat:'brewing',kind:'potion',use:'drink'});item('splash_potion',{stack:1,cat:'brewing',kind:'potion',use:'throw'});
// spawn eggs (Creative): one per mob, filled in by sv_mobs.js
// enchantments: id, max level, applies-to kinds, rarity weight; conflicts listed by group
const ENCH={
  protection:{max:4,on:'armor',w:10,g:'prot'},fire_protection:{max:4,on:'armor',w:5,g:'prot'},blast_protection:{max:4,on:'armor',w:2,g:'prot'},projectile_protection:{max:4,on:'armor',w:5,g:'prot'},
  feather_falling:{max:4,on:'boots',w:5},respiration:{max:3,on:'helmet',w:2},aqua_affinity:{max:1,on:'helmet',w:2},thorns:{max:3,on:'armor',w:1},
  sharpness:{max:5,on:'melee',w:10,g:'dmg'},smite:{max:5,on:'melee',w:5,g:'dmg'},bane_of_arthropods:{max:5,on:'melee',w:5,g:'dmg'},knockback:{max:2,on:'sword',w:5},fire_aspect:{max:2,on:'sword',w:2},looting:{max:3,on:'sword',w:2},
  efficiency:{max:5,on:'digger',w:10},silk_touch:{max:1,on:'digger',w:1,g:'drops'},fortune:{max:3,on:'digger',w:2,g:'drops'},
  power:{max:5,on:'bow',w:10},punch:{max:2,on:'bow',w:2},flame:{max:1,on:'bow',w:2},infinity:{max:1,on:'bow',w:1,g:'inf'},
  quick_charge:{max:3,on:'crossbow',w:5},loyalty:{max:3,on:'trident',w:5},impaling:{max:5,on:'trident',w:2},lure:{max:3,on:'fishing_rod',w:2},luck_of_the_sea:{max:3,on:'fishing_rod',w:2},
  unbreaking:{max:3,on:'durable',w:5},mending:{max:1,on:'durable',w:2,g:'inf'}};
const ROMAN=['','I','II','III','IV','V'];
function enchFits(e,it){const on=ENCH[e].on,k=it.kind;if(it.name==='book'||it.name==='enchanted_book')return true;
  return on==='armor'?it.armor!=null:on==='boots'?it.armor===3:on==='helmet'?it.armor===0:on==='melee'?k==='sword'||k==='axe':on==='sword'?k==='sword':
    on==='digger'?['pickaxe','axe','shovel','hoe'].includes(k):on==='durable'?!!it.dur:on===k}
function enchConflict(a,b){return a===b||(ENCH[a].g&&ENCH[a].g===ENCH[b].g)}

// ---------- runtime ids: palette entries plus slots handed out on demand ----------
const IDEF=new Array(256),RID=new Map(),FREE=[],SLOTREF=new Uint32Array(256);
const SOLIDT=new Uint8Array(256),REPL=new Uint8Array(256),FLUID=new Uint8Array(256),LUMT=new Uint8Array(256),CLIMBT=new Uint8Array(256),TERRT=new Uint8Array(256);
let COLL=[];  // collision boxes per id, in block units
let MBOX=null;
const SLOT0=221,SLOT1=254;
function guess(name){ // definitions for campus palette names the registry does not list
  if(B[name])return B[name];
  const o={cat:'building'};
  if(/_carpet$/.test(name))Object.assign(o,{m:'wool',hard:.1,shape:4});else if(/wool$/.test(name))o.m='wool';
  else if(/glass/.test(name))o.m='glass';else if(/planks|_log$|_wood$|stairs$/.test(name)&&/oak|spruce|birch|jungle|acacia|cherry|mangrove/.test(name))o.m='wood';
  else if(/leaves/.test(name))o.m='leaves';else if(/^potted|pot$/.test(name))Object.assign(o,{hard:0,shape:13});
  else o.m='stone';
  return block(name,o)}
function shapeOf(id){return SH[id]}
function initIds(){
  MBOX=mesherSrc().BOX;
  for(let i=0;i<PAL.length;i++){const[name,s]=PAL[i];const d=guess(name);IDEF[i]=d;if(!RID.has(name+'@'+s))RID.set(name+'@'+s,i);if(!RID.has(name))RID.set(name,i)}
  IDEF[0]=block('air',{hard:0,solid:false,repl:true,noItem:true,drop:null,shape:0});
  IDEF[255]=B.stone;  // buried ground: resolved into dirt, stone or ore when it is uncovered or mined (sv_world.js)
  for(let i=SLOT0;i<=SLOT1;i++)FREE.push(i);
  for(let i=0;i<256;i++)if(IDEF[i])tableFor(i);
  SOLIDT[255]=1;TERRT[255]=1;
}
function tableFor(i){const d=IDEF[i],s=i===255?1:SH[i];
  let solid=d.solid;if(d.fluid||d.fire)solid=false;if(i===255)solid=true;
  SOLIDT[i]=solid?1:0;REPL[i]=d.repl?1:0;FLUID[i]=d.fluid||0;LUMT[i]=d.lum||0;CLIMBT[i]=d.climb?1:0;
  TERRT[i]=/^(stone|dirt|grass_block|gravel|sand|red_sand|clay|deepslate|granite|diorite|andesite|tuff|calcite|mud|coarse_dirt|podzol|bedrock)$|_ore$/.test(d.name)?1:0;
  COLL[i]=!solid?null:BOXC[s]&&s>=8&&s<=11?BOXC[s]:MBOX[s]?MBOX[s].map(b=>b.map(v=>v/16)):s===1||s===255?[[0,0,0,1,1,1]]:null}
// the runtime id for a block name in a given shape; allocates a free slot if the campus palette lacks it
function rid(name,shape){const d=B[name];if(!d)return -1;shape=shape??d.shape;
  let k=name+'@'+shape;if(RID.has(k))return RID.get(k);
  if(!d.exact&&shape===d.shape&&RID.has(name)&&!d.door&&!d.stairs&&!d.slab&&!d.fence&&!d.gate&&!d.trapdoor)return RID.get(name);
  if(!FREE.length)return -1;
  const id=FREE.shift();IDEF[id]=d;RID.set(k,id);PAL[id]=[name,shape,[...(d.col||guessCol(name)),d.trans?.5:1]];
  definePalette(id);return id}
function guessCol(name){const p=PAL.find(q=>q&&q[0]===name);if(p)return p[2].slice(0,3);for(const c of COLORS)if(name.startsWith(c+'_'))return CRGB[c];
  if(/water/.test(name))return[50,100,200];if(/lava/.test(name))return[230,110,20];return[130,130,130]}
// write a new palette entry into every per-id table, the texture atlas and the mesher
function definePalette(id){const[name,s,c]=PAL[id],d=IDEF[id];
  const a=d.fluid===1?.6:d.trans||/glass|ice$/.test(name)&&name!=='packed_ice'&&name!=='blue_ice'?.55:/^(fire|soul_fire)$/.test(name)?.99:c[3];
  SH[id]=s;COL.set([c[0],c[1],c[2],Math.round(a*255)],id*4);TRN[id]=s!==0&&a<.99?1:0;OPQ[id]=s===1&&!TRN[id]?1:0;
  GLOW[id]=/glass/.test(name)?1:0;EMI[id]=d.lum>=7?1:0;SOLID[id]=d.solid?1:0;CLIMB[id]=d.climb?1:0;tableFor(id);
  if(atlasData){for(let k=0;k<3;k++)paintTex(atlasData,(id*3+k)*1024,name,s,c,k);atlasDirty=true}
  iconCache.delete(name);pushTables()}
function releaseSlot(id){if(id<SLOT0||id>SLOT1)return;const[name,s]=PAL[id];RID.delete(name+'@'+s);IDEF[id]=null;PAL[id]=null;FREE.push(id);SH[id]=0;OPQ[id]=0;SOLIDT[id]=0;COLL[id]=null;LUMT[id]=0;EMI[id]=0;pushTables()}
let atlasDirty=false,tablesDirty=false;
function pushTables(){tablesDirty=true}
function flushTables(){
  if(atlasDirty&&U.atlas.value){U.atlas.value.needsUpdate=true;atlasDirty=false}
  if(!tablesDirty)return;tablesDirty=false;
  const m={type:'init',h:H,x0:X0,z0:Z0,y0:Y0,sh:SH,col:COL,opq:OPQ,glow:GLOW,emi:EMI,trn:TRN,lum:LUMT,terr:TERRT,lon:S.on?1:0};
  if(worker)worker.postMessage(m);else if(local)local.init(m)}

// ---------- textures for blocks the campus palette lacks (original pixel art, painted in code) ----------
ORE.ancient_debris=[110,80,70];
function paintTex(data,off,name,shape,c,k){
  const R=rng(strHash(name)+k*131),P=(x,y,col,f=1,a=255)=>{const i=off+(y*16+x)*4;data[i]=cl(col[0]*f,0,255);data[i+1]=cl(col[1]*f,0,255);data[i+2]=cl(col[2]*f,0,255);data[i+3]=a};
  const fill=(col,lo=.9,hi=1.1,a=255)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,col,lo+R()*(hi-lo),a)};
  const clear=()=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,c,1,0)};
  const d=B[name]||{};
  if(name==='flowing_water'){const w=PAL.findIndex(p=>p&&p[0]==='water');data.copyWithin(off,(w*3+k)*1024,(w*3+k)*1024+1024);return}
  if(/lava/.test(name)){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const v=Math.sin(x*.9+y*.4)+Math.cos(y*.7-x*.3);P(x,y,[230,110,20],v>.6?1.25:v<-.8?.75:1+R()*.1)}return}
  if(/^(torch|soul_torch|redstone_torch(_off)?)$/.test(name)){clear();for(let y=6;y<16;y++){P(7,y,[110,80,40]);P(8,y,[90,65,30])}for(let y=3;y<7;y++)for(let x=6;x<10;x++)P(x,y,c,1+R()*.2);P(7,2,c,1.3);P(8,2,c,1.1);return}
  if(/fire$/.test(name)){clear();for(let x=0;x<16;x++){const h=6+((R()*10)|0);for(let y=16-h;y<16;y++){const f=(y-(16-h))/h;P(x,y,f<.3?[255,240,140]:f<.7?c:[200,60,10],1,R()<.15?0:255)}}return}
  if(name==='cobweb'){clear();for(let i=0;i<16;i++){P(i,i,c,1,200);P(15-i,i,c,1,200);P(7,i,c,1,160);P(i,7,c,1,160)}return}
  if(name==='farmland'&&k===1){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,y%4<2?[100,66,42]:[70,46,30],.9+R()*.2);return}
  if(B[name]&&B[name].crop){clear();const ripe=B[name].ripe,col=c;for(const sx of[2,6,10,13])for(let y=ripe?3:8;y<16;y++)P(sx,y,y<(ripe?7:10)?col:[80,140,40],.85+R()*.3);return}
  if(/_stem$/.test(name)&&d.fruit){clear();for(let y=6;y<16;y++)P(8,y,c);return}
  if(name==='sweet_berry_bush'){clear();for(let i=0;i<40;i++)P(R()*16|0,4+R()*12|0,c,.8+R()*.4);for(let i=0;i<6;i++)P(R()*16|0,4+R()*12|0,[200,30,40]);return}
  if(/_sapling$/.test(name)){clear();for(let y=8;y<16;y++)P(8,y,[100,80,50]);for(let i=0;i<30;i++){const x=3+R()*10|0,y=2+R()*8|0;P(x,y,c,.8+R()*.4)}return}
  if(/mushroom$/.test(name)){clear();for(let y=9;y<16;y++){P(7,y,[220,210,190]);P(8,y,[200,190,170])}for(let y=4;y<9;y++)for(let x=4;x<12;x++)if(Math.hypot(x-7.5,(y-8)*1.5)<5)P(x,y,c,R()<.15&&name==='red_mushroom'?2.5:1);return}
  if(name==='tnt'){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,k===0?(y>5&&y<10?[220,220,210]:[200,50,40]):[200,50,40],.92+R()*.12);if(k===0)for(const x of[3,4,7,8,11,12])P(x,7,[30,30,30]);if(k===1)for(let y=6;y<10;y++)for(let x=6;x<10;x++)P(x,y,[60,60,60]);return}
  if(/^(sand|red_sand)$/.test(name)||/concrete_powder$/.test(name)){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,c,R()<.2?.88:.97+R()*.06);return}
  if(/^(ice|packed_ice|blue_ice)$/.test(name)){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,c,(x+y)%7===0?1.15:.95+R()*.05,name==='ice'?190:255);return}
  if(/^snow/.test(name)||name==='snow'){fill(c,.97,1.03);return}
  if(name==='obsidian'||name==='crying_obsidian'){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const r=R();P(x,y,r<.1?[70,40,110]:c,r>.85?1.3:.9+R()*.15)}return}
  if(name==='bedrock'){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,c,R()<.35?.45:.8+R()*.5);return}
  if(/^(deepslate|cobbled_deepslate)$/.test(name)){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,c,(y%4===0?.8:1)*(.9+R()*.2));return}
  if(name==='netherrack'||name==='magma_block'){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,c,R()<.25?.7:.9+R()*.3);if(name==='magma_block')for(let i=0;i<14;i++)P(R()*16|0,R()*16|0,[255,150,40]);return}
  if(/^soul_s/.test(name)){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,c,.85+R()*.3);for(let i=0;i<3;i++){const x=2+R()*11|0,y=2+R()*11|0;P(x,y,[40,25,20]);P(x+2,y,[40,25,20]);P(x+1,y+2,[40,25,20])}return}
  if(/glazed_terracotta$/.test(name)){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const q=((x>>2)+(y>>2))%2,dd=Math.abs(x-7.5)+Math.abs(y-7.5);P(x,y,c,dd<5?1.25:q?.8:1)}return}
  if(/^redstone_wire/.test(name)){clear();for(let i=0;i<16;i++){P(7,i,c,1.1);P(8,i,c);P(i,7,c,1.1);P(i,8,c)}return}
  if(/^redstone_lamp/.test(name)){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const e=x%5===0||y%5===0;P(x,y,e?[90,50,30]:c,e?1:.95+R()*.15)}return}
  if(/^(piston|sticky_piston)$/.test(name)){if(k===1){planks2(P,R,name==='sticky_piston'?[120,170,90]:[170,140,90]);return}for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,y<4?[170,140,90]:[120,120,120],.9+R()*.15);return}
  if(name==='piston_head'){planks2(P,R,[170,140,90]);return}
  if(/^(observer|dispenser|dropper|hopper)$/.test(name)){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,[110,110,110],R()<.12?.75:.92+R()*.1);
    if(k===0){if(name==='observer')for(let x=3;x<13;x++){P(x,6,[30,30,30]);P(x,9,[30,30,30])}else for(let y=5;y<11;y++)for(let x=5;x<11;x++)P(x,y,[30,30,30],Math.hypot(x-7.5,y-7.5)<3?1:2)}return}
  if(name==='enchanting_table'){if(k===1){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,x<2||y<2||x>13||y>13?[150,30,40]:[40,30,40],.9+R()*.1);for(let y=5;y<11;y++)for(let x=4;x<12;x++)P(x,y,[230,230,220]);return}
    for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,y<5?[150,30,40]:[30,25,35],.9+R()*.15);return}
  if(/anvil$/.test(name)){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,[70,70,72],(x+y)%5?.95:.8);return}
  if(/^(pumpkin|carved_pumpkin|jack_o_lantern)$/.test(name)){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,c,x%4===0?.8:.95+R()*.1);
    if(k===0&&name!=='pumpkin'){const lit=name==='jack_o_lantern'?[255,220,90]:[40,20,10];for(const[x,y]of[[4,5],[5,5],[10,5],[11,5],[4,10],[5,11],[6,11],[7,11],[8,11],[9,11],[10,11],[11,10]])P(x,y,lit)}return}
  if(name==='melon'){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,(x+((y/3)|0))%4<2?[110,150,30]:[70,110,20],.92+R()*.12);return}
  if(name==='cactus'){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,c,x%4===1?.75:.95+R()*.1);for(let i=0;i<8;i++)P(R()*16|0,R()*16|0,[230,230,180]);return}
  if(/_door$/.test(name)){planks2(P,R,c);for(let y=2;y<7;y++)for(let x=3;x<13;x++)if(x!==8)P(x,y,c,.55,name==='iron_door'?255:140);return}
  if(/_trapdoor$/.test(name)){planks2(P,R,c);for(const y of[3,4,11,12])for(let x=3;x<13;x++)P(x,y,c,.5,120);return}
  if(/_bed$/.test(name)){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,k===1&&y<5?[235,235,235]:c,.93+R()*.1);return}
  if(/_button$|_pressure_plate$|^lever/.test(name)){fill(c,.92,1.05);return}
  if(/^(repeater|comparator)/.test(name)){fill([160,160,160],.92,1.05);if(k===1){P(4,7,c,1.6);P(11,7,c,1.6);P(7,4,c,1.4)}return}
  if(name==='scaffolding'){clear();for(let i=0;i<16;i++){P(i,0,c);P(i,15,c);P(0,i,c);P(15,i,c);P(i,i,c,.8)}return}
  if(name==='chain'||name==='end_rod'||name==='lightning_rod'||/_sign$/.test(name)){clear();for(let y=0;y<16;y++){P(7,y,c);P(8,y,c,.85)}return}
  if(/_block$/.test(name)&&/^raw_/.test(name)){for(let y=0;y<16;y++)for(let x=0;x<16;x++)P(x,y,c,R()<.3?.8:.95+R()*.15);return}
  if(/^(diamond|emerald|lapis|redstone|coal|netherite|copper)_block$/.test(name)){fill(c,.95,1.05);for(let i=0;i<16;i++){P(i,0,c,.75);P(i,15,c,.75);P(0,i,c,.75);P(15,i,c,.75)}for(let i=3;i<8;i++)P(i,10-i,c,1.25);return}
  if(name==='slime_block'||name==='honey_block'){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const e=x<2||y<2||x>13||y>13;P(x,y,c,e?.85:1.08,e?240:170)}return}
  if(name==='target'){for(let y=0;y<16;y++)for(let x=0;x<16;x++){const r=Math.hypot(x-7.5,y-7.5)|0;P(x,y,r%4<2?[200,40,40]:[235,225,215])}return}
  if(/^(stripped_)/.test(name)){for(let x=0;x<16;x++){const f=.9+R()*.15;for(let y=0;y<16;y++)P(x,y,c,f*(.95+R()*.08))}return}
  if(name==='bone_block'||name==='quartz_bricks'||name==='purpur_pillar'){fill(c,.95,1.05);for(let i=0;i<16;i++){P(i,7,c,.82);P(7,i,c,.82)}return}
  if(/_wall$/.test(name)||/_stairs$/.test(name)||/_slab$/.test(name)){const base=name.replace(/_(wall|stairs|slab)$/,'');const bn=B[base]?base:B[base+'s']?base+'s':B[base+'_block']?base+'_block':null;
    if(bn&&bn!==name){drawTex(data,off,bn,1,c,k);return}}
  drawTex(data,off,name,shape===14||shape===15||shape===16||shape===17||shape===19||shape===31?shape:shape===7?7:1,c,k)}
function planks2(P,R,cc){for(let y=0;y<16;y++){const rf=.92+R()*.1;for(let x=0;x<16;x++){let f=rf*(.94+R()*.1);if(y%4===3)f=.68;P(x,y,cc,f)}}}

// ---------- item icons: isometric cubes for blocks, pixel sprites for items ----------
const iconCache=new Map();
function texFor(name,k){ // a 16x16 RGBA picture of one face of a block
  const id=RID.get(name);const out=new Uint8ClampedArray(1024);
  if(id!=null&&atlasData&&PAL[id]&&id!==255){out.set(atlasData.subarray((id*3+k)*1024,(id*3+k)*1024+1024));return out}
  const d=B[name];paintTex(out,0,name,d?d.shape:1,d&&d.col||guessCol(name),k);return out}
function icon(name){if(iconCache.has(name))return iconCache.get(name);
  const it=ITEMS[name]||{},cv=document.createElement('canvas');cv.width=cv.height=32;const x=cv.getContext('2d');x.imageSmoothingEnabled=false;
  const d=it.block&&B[it.block];
  if(d&&![7,14,15,16,17,19,31,26,25].includes(d.shape)&&!d.door&&!/pane$|bars$|^ladder$|^vine$/.test(name)){
    const tc=document.createElement('canvas');tc.width=tc.height=16;const tx=tc.getContext('2d');
    const face=(k,shade)=>{const im=tx.createImageData(16,16);const t=texFor(name,k);for(let i=0;i<1024;i+=4){im.data[i]=t[i]*shade;im.data[i+1]=t[i+1]*shade;im.data[i+2]=t[i+2]*shade;im.data[i+3]=Math.max(t[i+3],d.m==='glass'?90:0)}tx.putImageData(im,0,0);return tc};
    const hgt=d.slab||d.shape===2?.5:d.shape===4?.12:d.shape===5?.2:d.shape===13?.5:1;
    x.save();x.setTransform(1,.5,-1,.5,16,1+(1-hgt)*14);x.drawImage(face(1,1),0,0,15,15);x.restore();
    x.save();x.setTransform(1,.5,0,1*hgt,1,8+(1-hgt)*14);x.drawImage(face(0,.82),0,0,15,15);x.restore();
    x.save();x.setTransform(1,-.5,0,1*hgt,16,15.5+(1-hgt)*14);x.drawImage(face(0,.64),0,0,15,15);x.restore();
  }else{const im=x.createImageData(16,16);const px=sprite(name,it,d);im.data.set(px);const tc=document.createElement('canvas');tc.width=tc.height=16;tc.getContext('2d').putImageData(im,0,0);x.drawImage(tc,0,0,32,32)}
  const url=cv.toDataURL(),r={url,cv};iconCache.set(name,r);return r}
// pixel sprites: a small template language. Each template is 16 rows; letters pick colours from the item's palette.
const TPL={
  sword:['..............kk','.............kak','............kaek','...........kaek.','..........kaek..','.........kaek...','...kk...kaek....','...kak.kaek.....','....kakaek......','.....kaek.......','.....kdkk.......','....kdkak.......','...kdk.kk.......','.kkdk...........','.kddk...........','.kkk............'],
  pickaxe:['....kkkkkk......','...kaaeeaak.....','..kak....kaak...','..kk....kdkkak..','........kdk.kak.','.......kdk...kak','......kdk.....kk','.....kdk........','....kdk.........','...kdk..........','..kdk...........','.kdk............','kdk.............','kk..............','................','................'],
  axe:['.......kkk......','......kaaek.....','.....kaaaeak....','.....kaadkak....','......kkdkak....','.......kdkkk....','......kdk.......','.....kdk........','....kdk.........','...kdk..........','..kdk...........','.kdk............','kdk.............','kk..............','................','................'],
  shovel:['...........kkk..','..........kaeak.','.........kaeaak.','..........kaak..','.........kdkk...','........kdk.....','.......kdk......','......kdk.......','.....kdk........','....kdk.........','...kdk..........','..kdk...........','.kdk............','kdk.............','kk..............','................'],
  hoe:['.......kkkk.....','......kaaeak....','.....kak.kdk....','.........kdk....','........kdk.....','.......kdk......','......kdk.......','.....kdk........','....kdk.........','...kdk..........','..kdk...........','.kdk............','kdk.............','kk..............','................','................'],
  helmet:['................','................','....kkkkkkkk....','...kaaeeeaaak...','..kaaeaaaaaaak..','..kaaaaaaaaaak..','..kaakkkkkkaak..','..kak......kak..','..kak......kak..','..kkk......kkk..','................','................','................','................','................','................'],
  chestplate:['..kkk......kkk..','.kaaak....kaaak.','.kaeaakkkkaaaak.','.kaaaaaaaaaaaak.','.kkkaaaeaaaakkk.','...kaaaaaaaak...','...kaaeaaaaak...','...kaaaaaaaak...','...kaaaaaaaak...','...kaaaaaaaak...','...kaaaaaaaak...','...kkkkkkkkkk...','................','................','................','................'],
  leggings:['...kkkkkkkkkk...','...kaaaeaaaak...','...kaaaaaaaak...','...kaaakkaaak...','...kaaak.kaak...','...kaek..kaak...','...kaak..kaak...','...kaak..kaak...','...kaak..kaak...','...kaak..kaak...','...kkkk..kkkk...','................','................','................','................','................'],
  boots:['................','................','................','................','...kkk....kkk...','...kak....kak...','...kak....kak...','...kek....kek...','..kaak....kaak..','.kaaak....kaaak.','.kkkkk....kkkkk.','................','................','................','................','................'],
  ingot:['................','................','................','................','.....kkkkkk.....','....keeeeeak....','...keaaaaaabk...','..kaaaaaaaabbk..','..kbbbbbbbbbbk..','...kkkkkkkkkk...','................','................','................','................','................','................'],
  gem:['................','................','.....kkkkkk.....','....keeaaaak....','...keaaaaaaak...','..keaaaaaaaabk..','..kkkkkkkkkkkk..','...kaaaaaaabk...','....kaaaaabk....','.....kaaabk.....','......kabk......','.......kk.......','................','................','................','................'],
  lump:['................','................','................','.....kkkk.......','....kaeeak......','...kaeaaabkk....','...kaaaaaaabk...','..kaaabaaaaabk..','..kaaaaaaabbbk..','...kbaaaabbbk...','....kkbbbbkk....','......kkkk......','................','................','................','................'],
  dust:['................','................','................','................','................','.......a........','.....a.e..a.....','....aeaaaea.....','...aaebaaeaa....','..aaabaaaabaa...','..baaaabaaaab...','...bbbbbbbbb....','................','................','................','................'],
  nugget:['................','................','................','................','................','......kkkk......','.....keeaak.....','.....kaaabk.....','......kbbk......','.......kk.......','................','................','................','................','................','................'],
  stick:['................','................','.............kk.','............kdk.','...........kdk..','..........kdk...','.........kdk....','........kdk.....','.......kdk......','......kdk.......','.....kdk........','....kdk.........','...kdk..........','...kk...........','................','................'],
  apple:['................','.......kk.......','........ck......','....kkkcckkk....','...kaeaaaaaak...','..kaeaaaaaaabk..','..kaaaaaaaaabk..','..kaaaaaaaaabk..','..kaaaaaaaabbk..','..kaaaaaaaabbk..','...kaaaaaabbk...','....kbbkkbbk....','.....kk..kk.....','................','................','................'],
  meat:['................','................','......kkkkk.....','....kkaaaaakk...','...kaaeeaaaaak..','..kaaeaaaaaaabk.','..kaaaaaaaaaabk.','..kaaaaaaaaabbk.','...kaaaaaaabbk..','....kkbbbbbkk...','......kcck......','.....kccck......','.....kcck.......','......kk........','................','................'],
  bread:['................','................','................','................','.....kkkkkk.....','...kkaeaeaakk...','..kaeaeaeaeabk..','.kaaaaaaaaaabbk.','.kaaaaaaaaaabbk.','.kbbbbbbbbbbbbk.','..kkkkkkkkkkkk..','................','................','................','................','................'],
  fish:['................','................','................','................','.........kk.....','..kk...kkaak....','.kaak.kaaeaak...','.kaaakaaaaakak..','..kaaaaaaaaaaak.','.kaaakaaaaaabk..','.kaak.kaaabbk...','..kk...kkkkk....','................','................','................','................'],
  carrot:['................','..........cc.c..','...........ccc..','..........kkc...','.........kaak...','........kaaak...','.......kaeak....','......kaaak.....','.....kaaak......','....kaaak.......','...kaabk........','..kabk..........','..kbk...........','..kk............','................','................'],
  potato:['................','................','................','................','.....kkkkk......','....kaeaaak.....','...kaeaaaaak....','..kaaaaabaabk...','..kaaaaaaaabk...','..kabaaaaaabk...','...kaaaaabbk....','....kkbbbkk.....','......kkk.......','................','................','................'],
  bowl:['................','................','................','................','................','................','..kkkkkkkkkkkk..','..keeeeeeeeeek..','..kaaaaaaaaaak..','...kccccccccck..','....kcccccck....','.....kkkkkk.....','................','................','................','................'],
  bucket:['................','................','....kkkkkkkk....','...k........k...','...kkkkkkkkkk...','...keaaaaaaak...','...kcccccccck...','...kcccccccck...','....kccccccck...','....kcccccck....','....kccccccck...','.....kkkkkk.....','................','................','................','................'],
  bottle:['................','.......kk.......','......kddk......','.......kk.......','......k..k......','.....k....k.....','....kaaaaaak....','....kaeaaaak....','....kaaaaaak....','....kaaaaaak....','....kaaaaaak....','.....kkkkkk.....','................','................','................','................'],
  bow:['.........kkkk...','........kdddk...','.......kdkk.ek..','......kdk...e...','.....kdk...e....','....kdk...e.....','...kdk...e......','..kdk...e.......','..kdk..e........','.kdk..e.........','.kdk.e..........','.kdke...........','.kdk............','..kk............','................','................'],
  arrow:['.............kk.','............kek.','...........kek..','..........kek...','.........kdk....','........kdk.....','.......kdk......','......kdk.......','.....kdk........','....kdk.........','..aakdk.........','..aaak..........','...aa...........','..a.............','................','................'],
  shield:['................','...kkkkkkkkkk...','...kaaaacaaak...','...kaaaacaaak...','...kaaaacaaak...','...kccccccccck..','...kaaaacaaak...','...kaaaacaaak...','....kaaacaak....','....kaaacaak....','.....kaacak.....','......kakk......','.......kk.......','................','................','................'],
  egg:['................','................','................','.......kk.......','......kaak......','.....kaaaak.....','.....kaeaak.....','....kaaaacak....','....kaacaaak....','....kaaaacak....','.....kaaaak.....','......kkkk......','................','................','................','................'],
  ball:['................','................','................','................','.....kkkk.......','....kaeeak......','...kaeaaaak.....','...kaaaaabk.....','...kaaaabbk.....','....kabbbk......','.....kkkk.......','................','................','................','................','................'],
  string:['................','..........kk....','.........kaak...','........ka..k...','.......ka.......','......ka........','.....ka.........','....ka..........','...ka...........','...ka...........','....ka..........','.....ka.........','......kk........','................','................','................'],
  feather:['.............k..','............kek.','...........keak.','..........keaak.','.........keaak..','........keaak...','.......keaak....','......keaak.....','.....keaak......','....keaak.......','....kaak........','...kdkk.........','..kdk...........','..kk............','................','................'],
  leather:['................','................','....kkkkkkkk....','...kaaeaaaaak...','..kaaaaaaaaaak..','..kaaaaaaaaaak..','...kaaaaaaaak...','...kaaaaaaaak...','..kaaaaaaaaaak..','..kaaaaaaaaaak..','...kkkkkkkkkk...','................','................','................','................','................'],
  bone:['................','..kk............','.keak...........','.keaak..........','..kaaak.........','...kaaak........','....kaaak.......','.....kaaak......','......kaaak.....','.......kaaak....','........kaaak...','.........kaaak..','..........kaaek.','...........keek.','............kk..','................'],
  paper:['................','................','...kkkkkkkkk....','...keeeeeeeek...','...keaaaaaaaak..','...kaaaaaaaaak..','...kaaaaaaaaak..','...kaaaaaaaaak..','...kaaaaaaaaak..','...kaaaaaaaaak..','...kkkkkkkkkkk..','................','................','................','................','................'],
  book:['................','................','..kkkkkkkkkkk...','..kaaaaaaaaaak..','..kaeeeeeeeaak..','..kaaaaaaaaaak..','..kaaaaaaaaaak..','..kaaaaaaaaaak..','..kaaaaaaaaaak..','..kccccccccccck.','..kkkkkkkkkkkkk.','................','................','................','................','................'],
  seeds:['................','................','................','................','.....a....a.....','...a...a.....a..','.....a...a......','..a....a....a...','.....a....a.....','...a....a...a...','.......a........','................','................','................','................','................'],
  wheat:['...........e....','..........eae...','.........eae....','........eae.....','.......eae......','......eae.......','.....cac........','....cac.........','...cac..........','..cac...........','.cac............','.cc.............','................','................','................','................'],
  rod:['.............kk.','............kdk.','...........kdk.e','..........kdk..e','.........kdk...e','........kdk....e','.......kdk.....e','......kdk......e','.....kdk.......e','....kdk........e','...kdk.........e','..kdk.........kk','..kk..........kk','................','................','................'],
  flint_and_steel:['................','................','.........kkkk...','........kaaaak..','.......kaaaak...','......kaak......','.....kaak.......','................','...kkkk.........','..kcccck........','..kcccccck......','...kcccck.......','....kkkk........','................','................','................'],
  shears:['................','...kk.......kk..','..kaak.....kaak.','..kaeak...kaeak.','...kaeak.kaeak..','....kaeakaeak...','.....kaeaeak....','......kaaak.....','.....kckkkck....','....kccck.kcck..','...kcck....kcck.','...kck......kck.','....k........k..','................','................','................'],
  compass:['................','.....kkkkkk.....','....kaaaaaak....','...kaeeeeeeak...','..kaeeeccceeak..','..kaeeeccceeak..','..kaeeecdeeeak..','..kaeeeddeeeak..','..kaeeeddeeeak..','...kaeeeeeeak...','....kaaaaaak....','.....kkkkkk.....','................','................','................','................'],
  potion:['................','.......kk.......','......kddk......','.......kk.......','......k..k......','.....k....k.....','....kaaaaaak....','....kaeaaaak....','....kaaaaaak....','....kaaaaaak....','....kaaaaaak....','.....kkkkkk.....','................','................','................','................'],
  map:['................','..kkkkkkkkkkk...','..kaaaaaaaaaak..','..kacccaaacaak..','..kacaacccacak..','..kaacaaaaacak..','..kaaccccaccak..','..kacaaaacaaak..','..kaacccaaaaak..','..kaaaaacccaak..','..kaaaaaaaaaak..','..kkkkkkkkkkkk..','................','................','................','................'],
  crossbow:['................','.kkkkkkkkkkkk...','.kdddddddddddk..','..kk...kdk..ek..','......kdk..e....','.....kdk..e.....','....kdk..e......','...kdk..e.......','..kdk..e........','.kdk..e.........','.kdk.e..........','.kdke...........','.kk.............','................','................','................'],
  trident:['.........k.k.k..','.........kakak..','..........kaak..','.........kaak...','........kaak....','.......kaak.....','......kaak......','.....kaak.......','....kaak........','...kaak.........','..kaak..........','.kaak...........','.kak............','..k.............','................','................'],
  pearl:['................','................','................','................','.....kkkk.......','....kaeeak......','...kaecaaak.....','...kaacbaak.....','...kaaaaabk.....','....kabbbk......','.....kkkk.......','................','................','................','................','................'],
  generic:['................','................','................','....kkkkkkkk....','...kaeeeaaaak...','...kaeaaaaaak...','...kaaaaaaabk...','...kaaaaaaabk...','...kaaaaaabbk...','...kaaaaabbbk...','...kbbbbbbbbk...','....kkkkkkkk....','................','................','................','................'],
};
const SPR={ // name pattern -> [template, primary colour, secondary colour]
  coal:['lump',[40,40,40]],charcoal:['lump',[60,45,30]],raw_iron:['lump',[210,170,140]],raw_gold:['lump',[240,200,60]],raw_copper:['lump',[200,110,70]],
  iron_ingot:['ingot',[216,216,216]],gold_ingot:['ingot',[250,210,60]],copper_ingot:['ingot',[220,120,80]],netherite_ingot:['ingot',[80,72,75]],netherite_scrap:['lump',[100,80,70]],brick:['ingot',[170,80,60]],nether_brick:['ingot',[70,30,35]],
  iron_nugget:['nugget',[216,216,216]],gold_nugget:['nugget',[250,210,60]],diamond:['gem',[90,230,220]],emerald:['gem',[40,200,90]],lapis_lazuli:['gem',[40,80,200]],quartz:['gem',[235,230,220]],amethyst_shard:['gem',[160,110,220]],
  prismarine_shard:['gem',[90,170,150]],prismarine_crystals:['gem',[190,230,220]],redstone:['dust',[220,20,10]],glowstone_dust:['dust',[250,210,110]],gunpowder:['dust',[90,90,90]],sugar:['dust',[245,245,245]],blaze_powder:['dust',[250,170,30]],
  stick:['stick',[0,0,0],[150,110,60]],blaze_rod:['stick',[0,0,0],[250,200,60]],bone:['bone',[230,225,210]],string:['string',[230,230,230]],feather:['feather',[240,240,240],[180,180,180]],
  leather:['leather',[150,90,50]],rabbit_hide:['leather',[180,140,100]],paper:['paper',[240,240,230]],book:['book',[140,80,40],[240,235,220]],enchanted_book:['book',[110,40,140],[240,235,220]],writable_book:['book',[140,80,40],[240,235,220]],
  flint:['lump',[60,60,65]],clay_ball:['ball',[160,166,179]],slime_ball:['ball',[110,200,90]],snowball:['ball',[245,250,255]],magma_cream:['ball',[220,120,40]],ender_pearl:['pearl',[40,110,100],[20,60,60]],
  egg:['egg',[240,225,190],[200,180,140]],wheat_seeds:['seeds',[110,160,60]],beetroot_seeds:['seeds',[170,120,100]],melon_seeds:['seeds',[40,40,40]],pumpkin_seeds:['seeds',[230,220,170]],
  wheat:['wheat',[220,190,80],[180,150,60]],nether_wart:['seeds',[160,30,40]],cocoa_beans:['seeds',[110,60,30]],ink_sac:['ball',[30,30,40]],honeycomb:['generic',[250,180,40]],
  glass_bottle:['bottle',[200,220,240],[150,120,80]],experience_bottle:['bottle',[120,230,90],[150,120,80]],honey_bottle:['bottle',[250,180,40],[150,120,80]],
  bowl:['bowl',[150,110,60],[130,90,50]],mushroom_stew:['bowl',[190,150,110],[130,90,50]],beetroot_soup:['bowl',[170,30,40],[130,90,50]],rabbit_stew:['bowl',[180,120,70],[130,90,50]],
  apple:['apple',[220,30,30],[90,60,30]],golden_apple:['apple',[250,210,60],[90,60,30]],enchanted_golden_apple:['apple',[255,220,90],[90,60,30]],
  bread:['bread',[200,150,70]],cookie:['ball',[190,120,60]],pumpkin_pie:['bread',[220,140,60]],cake:['bread',[240,240,240]],
  beef:['meat',[200,60,60],[240,230,220]],cooked_beef:['meat',[120,70,40],[240,230,220]],porkchop:['meat',[240,150,150],[240,230,220]],cooked_porkchop:['meat',[200,150,90],[240,230,220]],
  chicken:['meat',[240,200,180],[240,230,220]],cooked_chicken:['meat',[210,150,80],[240,230,220]],mutton:['meat',[210,70,70],[240,230,220]],cooked_mutton:['meat',[140,80,50],[240,230,220]],
  rabbit:['meat',[230,170,150],[240,230,220]],cooked_rabbit:['meat',[190,130,80],[240,230,220]],rotten_flesh:['meat',[120,120,60],[200,180,150]],spider_eye:['ball',[150,30,50]],fermented_spider_eye:['ball',[130,60,70]],
  cod:['fish',[180,160,120]],cooked_cod:['fish',[220,200,170]],salmon:['fish',[200,80,70]],cooked_salmon:['fish',[210,120,80]],tropical_fish:['fish',[240,130,40]],pufferfish:['fish',[230,200,60]],
  carrot:['carrot',[240,130,30],[80,160,40]],golden_carrot:['carrot',[250,210,60],[200,180,60]],potato:['potato',[200,160,90]],baked_potato:['potato',[210,150,70]],poisonous_potato:['potato',[170,180,80]],
  beetroot:['potato',[160,30,40]],melon_slice:['apple',[230,70,60],[80,140,30]],sweet_berries:['ball',[190,30,40]],dried_kelp:['leather',[60,80,40]],chorus_fruit:['ball',[150,100,150]],
  glistering_melon_slice:['apple',[250,200,80],[80,140,30]],ghast_tear:['nugget',[220,240,240]],phantom_membrane:['leather',[200,190,170]],rabbit_foot:['bone',[210,170,120]],scute:['generic',[70,150,60]],
  bow:['bow',[0,0,0],[140,100,50]],crossbow:['crossbow',[0,0,0],[110,80,40]],arrow:['arrow',[240,240,240],[140,100,60]],spectral_arrow:['arrow',[240,220,90],[140,100,60]],
  shield:['shield',[150,110,60],[170,170,170]],trident:['trident',[90,170,160]],fishing_rod:['rod',[0,0,0],[140,100,50]],flint_and_steel:['flint_and_steel',[170,170,170],[60,60,65]],
  shears:['shears',[220,220,220],[150,100,60]],compass:['compass',[170,170,170],[220,30,30]],clock:['compass',[240,200,60],[60,60,60]],map:['map',[230,220,180],[110,90,60]],
  bucket:['bucket',[200,200,205],[0,0,0]],water_bucket:['bucket',[200,200,205],[50,100,220]],lava_bucket:['bucket',[200,200,205],[230,110,20]],milk_bucket:['bucket',[200,200,205],[245,245,245]],
  name_tag:['paper',[230,220,190]],lead:['string',[150,120,80]],saddle:['leather',[140,80,40]],firework_rocket:['stick',[200,40,40],[200,40,40]],
  potion:['potion',[60,90,220],[150,120,80]],splash_potion:['potion',[60,90,220],[150,120,80]],redstone_wire:['dust',[220,20,10]]};
function sprite(name,it,d){const out=new Uint8ClampedArray(1024);
  let spec=SPR[name];if(!spec){
    if(it.kind&&TPL[it.kind])spec=[it.kind,it.col||[180,180,180],[120,90,50]];
    else if(it.kind==='dye')spec=['dust',it.col];
    else if(/spawn_egg$/.test(name))spec=['egg',it.col||[100,160,100],it.col2||[40,60,40]];
    else if(d){ // flat blocks (plants, torches, doors, panes): show their texture
      const t=texFor(d.name,0);return t}
    else spec=['generic',it.col||[160,160,160]]}
  let[tp,a,c2]=spec;if(it.kind&&['sword','pickaxe','axe','shovel','hoe'].includes(it.kind)){tp=it.kind;a=it.col;c2=[140,100,55]}
  if(name==='potion'||name==='splash_potion')a=it.col||a;
  const T=TPL[tp]||TPL.generic,b=a.map(v=>v*.7),e=a.map(v=>Math.min(255,v*1.3+30)),dd=(c2||[100,80,50]).map(v=>v*.75);
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){const ch=T[y][x];if(ch==='.')continue;const col=ch==='k'?[24,22,26]:ch==='a'?a:ch==='b'?b:ch==='e'?e:ch==='c'?(c2||a):ch==='d'?dd:a;
    const i=(y*16+x)*4;out[i]=col[0];out[i+1]=col[1];out[i+2]=col[2];out[i+3]=255}
  return out}
