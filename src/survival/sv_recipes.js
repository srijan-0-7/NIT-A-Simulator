// ---------- recipes: crafting (shaped and shapeless), smelting, fuel, stonecutting, brewing, enchanting, anvil ----------
// A stack is {id, n, dmg?, ench?:{name:lvl}, name?, pot?, rep?}. Ingredients are item names, '#tag's, or arrays of either.
const TAGS={
  planks:n=>/_planks$/.test(n),logs:n=>/(_log|_wood|_stem|_hyphae)$/.test(n)||n==='bamboo_block',wool:n=>/_wool$/.test(n),
  stone_crafting:n=>n==='cobblestone'||n==='cobbled_deepslate'||n==='blackstone',coals:n=>n==='coal'||n==='charcoal',sand:n=>n==='sand'||n==='red_sand',
  wooden_slabs:n=>/_slab$/.test(n)&&B[n]&&B[n].m==='wood',stone:n=>n==='stone',leaves:n=>/_leaves$/.test(n),terracotta:n=>n==='terracotta',glass:n=>n==='glass',
  logs_burn:n=>/(_log|_wood)$/.test(n)&&!/crimson|warped/.test(n),stone_bricks_in:n=>n==='stone_bricks',dye:n=>/_dye$/.test(n)};
function ingOk(ing,st){if(!ing)return!st;if(!st)return false;if(Array.isArray(ing))return ing.some(i=>ingOk(i,st));if(ing[0]==='#')return TAGS[ing.slice(1)](st.id);return st.id===ing}
const RECIPES=[];
function shaped(p,k,out,n=1,extra){RECIPES.push({p,k,out,n,...extra})}
function shapeless(ins,out,n=1,extra){RECIPES.push({ins,out,n,...extra})}
// wood sets
for(const w of Object.keys(WOODS)){const pl=w+'_planks',nether=w==='crimson'||w==='warped',st=nether?'_stem':w==='bamboo'?'_block':'_log';
  shapeless([w+st],pl,w==='bamboo'?2:4);if(w!=='bamboo'){shapeless(['stripped_'+w+st],pl,4);shapeless([w+(nether?'_hyphae':'_wood')],pl,4);shapeless(['stripped_'+w+(nether?'_hyphae':'_wood')],pl,4);
    shaped(['LL','LL'],{L:w+st},w+(nether?'_hyphae':'_wood'),3)}
  shaped(['PPP'],{P:pl},w+'_slab',6);shaped(['P  ','PP ','PPP'],{P:pl},w+'_stairs',4);shaped(['PSP','PSP'],{P:pl,S:'stick'},w+'_fence',3);shaped(['SPS','SPS'],{P:pl,S:'stick'},w+'_fence_gate');
  shaped(['PP','PP','PP'],{P:pl},w+'_door',3);shaped(['PPP','PPP'],{P:pl},w+'_trapdoor',2);shapeless([pl],w+'_button');shaped(['PP'],{P:pl},w+'_pressure_plate');
  shaped(['PPP','PPP',' S '],{P:pl,S:'stick'},w+'_sign',3)}
shaped(['P','P'],{P:'#planks'},'stick',4);shaped(['B','B'],{B:'bamboo'},'stick');shaped(['PP','PP'],{P:'#planks'},'crafting_table');
shaped(['PPP','P P','PPP'],{P:'#planks'},'chest');shaped(['PSP','P P','PSP'],{P:'#planks',S:'#wooden_slabs'},'barrel');shapeless(['chest','tripwire_hook'],'trapped_chest');
shaped(['CCC','C C','CCC'],{C:'#stone_crafting'},'furnace');shaped(['III','IFI','SSS'],{I:'iron_ingot',F:'furnace',S:'smooth_stone'},'blast_furnace');shaped([' L ','LFL',' L '],{L:'#logs',F:'furnace'},'smoker');
shaped(['C','S'],{C:'#coals',S:'stick'},'torch',4);shaped(['C','S','X'],{C:'#coals',S:'stick',X:['soul_sand','soul_soil']},'soul_torch',4);
shaped(['NNN','NTN','NNN'],{N:'iron_nugget',T:'torch'},'lantern');shaped(['NNN','NTN','NNN'],{N:'iron_nugget',T:'soul_torch'},'soul_lantern');
shaped(['S S','SSS','S S'],{S:'stick'},'ladder',3);shaped(['I','N','I'],{I:'iron_nugget',N:'iron_ingot'},'chain');
for(const c of COLORS){shaped(['WWW','PPP'],{W:c+'_wool',P:'#planks'},c+'_bed');shaped(['WW'],{W:c+'_wool'},c+'_carpet',3);
  if(c!=='white')shapeless(['white_wool',c+'_dye'],c+'_wool');
  shapeless([c+'_dye','#sand','#sand','#sand','#sand','gravel','gravel','gravel','gravel'],c+'_concrete_powder',8);
  shaped(['TTT','TDT','TTT'],{T:'terracotta',D:c+'_dye'},c+'_terracotta',8);shaped(['GGG','GDG','GGG'],{G:'glass',D:c+'_dye'},c+'_stained_glass',8);
  shaped(['GGG','GGG'],{G:c+'_stained_glass'},c+'_stained_glass_pane',16)}
for(const[f,dye]of Object.entries(FLOWERS))shapeless([f],dye+'_dye',/sunflower|lilac|rose_bush|peony/.test(f)?2:1);
shapeless(['bone_meal'],'white_dye');shapeless(['ink_sac'],'black_dye');shapeless(['lapis_lazuli'],'blue_dye');shapeless(['cocoa_beans'],'brown_dye');shapeless(['beetroot'],'red_dye');
for(const[a,b,o,n]of[['red_dye','yellow_dye','orange_dye',2],['blue_dye','white_dye','light_blue_dye',2],['red_dye','white_dye','pink_dye',2],['green_dye','white_dye','lime_dye',2],
  ['black_dye','white_dye','gray_dye',2],['gray_dye','white_dye','light_gray_dye',2],['blue_dye','green_dye','cyan_dye',2],['red_dye','blue_dye','purple_dye',2],['purple_dye','pink_dye','magenta_dye',2]])shapeless([a,b],o,n);
// tools, weapons, armour
const TMAT={wooden:'#planks',stone:'#stone_crafting',iron:'iron_ingot',golden:'gold_ingot',diamond:'diamond'};
for(const[t,m]of Object.entries(TMAT)){
  shaped(['M','M','S'],{M:m,S:'stick'},t+'_sword');shaped(['MMM',' S ',' S '],{M:m,S:'stick'},t+'_pickaxe');shaped(['MM','MS',' S'],{M:m,S:'stick'},t+'_axe');
  shaped(['M','S','S'],{M:m,S:'stick'},t+'_shovel');shaped(['MM',' S',' S'],{M:m,S:'stick'},t+'_hoe')}
for(const[a,m]of[['leather','leather'],['iron','iron_ingot'],['golden','gold_ingot'],['diamond','diamond']]){
  shaped(['MMM','M M'],{M:m},a+'_helmet');shaped(['M M','MMM','MMM'],{M:m},a+'_chestplate');shaped(['MMM','M M','M M'],{M:m},a+'_leggings');shaped(['M M','M M'],{M:m},a+'_boots')}
shaped([' I','I '],{I:'iron_ingot'},'shears');shapeless(['iron_ingot','flint'],'flint_and_steel');shaped(['I I',' I '],{I:'iron_ingot'},'bucket');
shaped([' TS','T S',' TS'],{T:'stick',S:'string'},'bow');shaped(['F','S','E'],{F:'flint',S:'stick',E:'feather'},'arrow',4);shaped([' G ','GAG',' G '],{G:'glowstone_dust',A:'arrow'},'spectral_arrow',2);
shaped(['SIS','TRT',' S '],{S:'stick',I:'iron_ingot',T:'string',R:'tripwire_hook'},'crossbow');shaped(['  S',' ST','S T'],{S:'stick',T:'string'},'fishing_rod');
shaped(['WIW','WWW',' W '],{W:'#planks',I:'iron_ingot'},'shield');shaped([' I ','IRI',' I '],{I:'iron_ingot',R:'redstone'},'compass');shaped([' G ','GRG',' G '],{G:'gold_ingot',R:'redstone'},'clock');
shaped(['PPP','PCP','PPP'],{P:'paper',C:'compass'},'map');shaped(['SS ','SB ','  S'],{S:'string',B:'slime_ball'},'lead',2);
item('tripwire_hook',{cat:'redstone',kind:'generic',col:[150,150,150]});shaped(['I','S','P'],{I:'iron_ingot',S:'stick',P:'#planks'},'tripwire_hook',2);
// storage blocks, nuggets, materials
for(const[b,m]of[['iron_block','iron_ingot'],['gold_block','gold_ingot'],['diamond_block','diamond'],['emerald_block','emerald'],['lapis_block','lapis_lazuli'],['redstone_block','redstone'],
  ['coal_block','coal'],['copper_block','copper_ingot'],['netherite_block','netherite_ingot'],['raw_iron_block','raw_iron'],['raw_gold_block','raw_gold'],['raw_copper_block','raw_copper'],
  ['hay_block','wheat'],['bone_block','bone_meal'],['slime_block','slime_ball']]){shaped(['MMM','MMM','MMM'],{M:m},b);shapeless([b],m,9)}
shaped(['NNN','NNN','NNN'],{N:'iron_nugget'},'iron_ingot');shapeless(['iron_ingot'],'iron_nugget',9);shaped(['NNN','NNN','NNN'],{N:'gold_nugget'},'gold_ingot');shapeless(['gold_ingot'],'gold_nugget',9);
shapeless(['netherite_scrap','netherite_scrap','netherite_scrap','netherite_scrap','gold_ingot','gold_ingot','gold_ingot','gold_ingot'],'netherite_ingot');
shapeless(['bone'],'bone_meal',3);shaped(['SSS'],{S:'sugar_cane'},'paper',3);shapeless(['sugar_cane'],'sugar');shapeless(['paper','paper','paper','leather'],'book');
shaped(['PPP','BBB','PPP'],{P:'#planks',B:'book'},'bookshelf');shaped(['G G',' G '],{G:'glass'},'glass_bottle',3);shaped(['P P',' P '],{P:'#planks'},'bowl',4);
shaped(['GGG','GGG'],{G:'glass'},'glass_pane',16);shaped(['III','III'],{I:'iron_ingot'},'iron_bars',16);shaped(['II','II','II'],{I:'iron_ingot'},'iron_door',3);shaped(['II','II'],{I:'iron_ingot'},'iron_trapdoor');
shaped(['BB','BB'],{B:'brick'},'bricks');shaped(['BB','BB'],{B:'nether_brick'},'nether_bricks');shaped(['SS','SS'],{S:'stone'},'stone_bricks',4);shapeless(['stone_bricks','vine'],'mossy_stone_bricks');
shapeless(['cobblestone','vine'],'mossy_cobblestone');shaped(['SS','SS'],{S:'sand'},'sandstone');shaped(['SS','SS'],{S:'red_sand'},'red_sandstone');shaped(['SS','SS'],{S:'sandstone'},'cut_sandstone',4);
shaped(['QQ','QQ'],{Q:'quartz'},'quartz_block');shaped(['Q','Q'],{Q:'quartz_block'},'quartz_pillar',2);shaped(['GG','GG'],{G:'glowstone_dust'},'glowstone');shaped(['CC','CC'],{C:'clay_ball'},'clay');
shaped(['SS','SS'],{S:'snowball'},'snow_block');shaped(['SSS'],{S:'snow_block'},'snow',6);shaped(['III','III','III'],{I:'ice'},'packed_ice');shaped(['III','III','III'],{I:'packed_ice'},'blue_ice');
shaped(['SS','SS'],{S:'polished_andesite'},'polished_andesite',4);for(const r of['granite','diorite','andesite'])shaped(['SS','SS'],{S:r},'polished_'+r,4);
shapeless(['diorite','cobblestone'],'andesite',2);shaped(['DQ','QD'],{D:'cobblestone',Q:'quartz'},'diorite',2);shapeless(['diorite','quartz'],'granite');
shaped(['PSP','SPS','PSP'],{P:'prismarine_shard',S:'prismarine_crystals'},'sea_lantern');shaped(['SS','SS'],{S:'prismarine_shard'},'prismarine');
shaped(['P','T'],{P:'carved_pumpkin',T:'torch'},'jack_o_lantern');shaped(['GSG','SGS','GSG'],{G:'gunpowder',S:'#sand'},'tnt');
// food
shaped(['WWW'],{W:'wheat'},'bread');shaped(['MMM','SES','WWW'],{M:'milk_bucket',S:'sugar',E:'egg',W:'wheat'},'cake',1,{rem:{milk_bucket:'bucket'}});
shaped(['WCW'],{W:'wheat',C:'cocoa_beans'},'cookie',8);shapeless(['pumpkin','sugar','egg'],'pumpkin_pie');shapeless(['brown_mushroom','red_mushroom','bowl'],'mushroom_stew');
shapeless(['beetroot','beetroot','beetroot','beetroot','beetroot','beetroot','bowl'],'beetroot_soup');shapeless(['cooked_rabbit','carrot','baked_potato','brown_mushroom','bowl'],'rabbit_stew');
shaped(['GGG','GAG','GGG'],{G:'gold_ingot',A:'apple'},'golden_apple');shaped(['NNN','NCN','NNN'],{N:'gold_nugget',C:'carrot'},'golden_carrot');
shaped(['NNN','NMN','NNN'],{N:'gold_nugget',M:'melon_slice'},'glistering_melon_slice');shaped(['MMM','MMM','MMM'],{M:'melon_slice'},'melon');shapeless(['melon_slice'],'melon_seeds');shapeless(['pumpkin'],'pumpkin_seeds',4);
shapeless(['spider_eye','brown_mushroom','sugar'],'fermented_spider_eye');shapeless(['blaze_rod'],'blaze_powder',2);shapeless(['blaze_powder','slime_ball'],'magma_cream');
shapeless(['honey_bottle','honey_bottle','honey_bottle','honey_bottle'],'honey_block',1,{rem:{honey_bottle:'glass_bottle'}});shapeless(['honey_block'],'honey_bottle',4);
// functional and redstone
shaped([' B ','DOD','OOO'],{B:'book',D:'diamond',O:'obsidian'},'enchanting_table');shaped(['BBB',' I ','III'],{B:'iron_block',I:'iron_ingot'},'anvil');
shaped([' R ','CCC'],{R:'blaze_rod',C:'#stone_crafting'},'brewing_stand');shaped(['I I','I I','III'],{I:'iron_ingot'},'cauldron');
shaped(['SLS','P P'],{S:'stick',L:'stone_slab',P:'#planks'},'grindstone');shaped([' I ','SSS'],{I:'iron_ingot',S:'stone'},'stonecutter');shaped(['II','PP','PP'],{I:'iron_ingot',P:'#planks'},'smithing_table');
shaped(['SS','PP'],{S:'string',P:'#planks'},'loom');shaped(['AA','PP','PP'],{A:'paper',P:'#planks'},'cartography_table');shaped(['FF','PP','PP'],{F:'flint',P:'#planks'},'fletching_table');
shaped(['S S','S S','SSS'],{S:'#wooden_slabs'},'composter');shaped(['SSS',' B ',' S '],{S:'#wooden_slabs',B:'bookshelf'},'lectern');
shaped(['PPP','PRP','PPP'],{P:'#planks',R:'redstone'},'note_block');shaped(['S S','SFS','SSS'],{S:'bamboo',F:'string'},'scaffolding',6);
shaped(['I I','ICI',' I '],{I:'iron_ingot',C:'chest'},'hopper');shaped(['CCC','CBC','CRC'],{C:'cobblestone',B:'bow',R:'redstone'},'dispenser');shaped(['CCC','C C','CRC'],{C:'cobblestone',R:'redstone'},'dropper');
shaped(['PPP','CIC','CRC'],{P:'#planks',C:'cobblestone',I:'iron_ingot',R:'redstone'},'piston');shaped(['S','P'],{S:'slime_ball',P:'piston'},'sticky_piston');
shaped(['CCC','RRQ','CCC'],{C:'cobblestone',R:'redstone',Q:'quartz'},'observer');shaped(['S','C'],{S:'stick',C:'cobblestone'},'lever');shapeless(['stone'],'stone_button');
shaped(['SS'],{S:'stone'},'stone_pressure_plate');shaped(['GG'],{G:'gold_ingot'},'light_weighted_pressure_plate');shaped(['II'],{I:'iron_ingot'},'heavy_weighted_pressure_plate');
shaped(['R','S'],{R:'redstone',S:'stick'},'redstone_torch');shaped(['TRT','SSS'],{T:'redstone_torch',R:'redstone',S:'stone'},'repeater');
shaped([' T ','TQT','SSS'],{T:'redstone_torch',Q:'quartz',S:'stone'},'comparator');shaped([' R ','RGR',' R '],{R:'redstone',G:'glowstone'},'redstone_lamp');
shaped(['GGG','QQQ','SSS'],{G:'glass',Q:'quartz',S:'#wooden_slabs'},'daylight_detector');shaped([' R ','RHR',' R '],{R:'redstone',H:'hay_block'},'target');
shaped(['I','I','I'],{I:'copper_ingot'},'lightning_rod');shaped(['I I','I I','III'],{I:'iron_ingot'},'cauldron');
// stone slabs, stairs and walls from their base block
for(const n of Object.keys(B)){const m=/^(.*)_(slab|stairs|wall)$/.exec(n);if(!m||B[n].m!=='stone')continue;
  const base=B[m[1]+'s']&&m[1].endsWith('brick')?m[1]+'s':m[1]==='quartz'?'quartz_block':m[1]==='purpur'?'purpur_block':m[1];if(!B[base]||base===n)continue;
  if(m[2]==='slab')shaped(['BBB'],{B:base},n,6);else if(m[2]==='stairs')shaped(['B  ','BB ','BBB'],{B:base},n,4);else shaped(['BBB','BBB'],{B:base},n,6)}
// stonecutter: one base block in, a variant out
const CUTS=[];for(const n of Object.keys(B)){const m=/^(.*)_(slab|stairs|wall)$/.exec(n);if(!m||B[n].m!=='stone')continue;
  const base=B[m[1]+'s']&&m[1].endsWith('brick')?m[1]+'s':m[1]==='quartz'?'quartz_block':m[1]==='purpur'?'purpur_block':m[1];if(B[base]&&base!==n)CUTS.push([base,n,m[2]==='slab'?2:1])}
for(const[a,b]of[['stone','stone_bricks'],['stone','chiseled_stone_bricks'],['stone','stone_brick_slab'],['stone','stone_brick_stairs'],['stone','stone_brick_wall'],['sandstone','cut_sandstone'],
  ['quartz_block','quartz_pillar'],['quartz_block','chiseled_quartz_block'],['quartz_block','quartz_bricks'],['cobbled_deepslate','polished_deepslate'],['cobbled_deepslate','deepslate_bricks'],
  ['cobbled_deepslate','deepslate_tiles'],['blackstone','polished_blackstone'],['granite','polished_granite'],['diorite','polished_diorite'],['andesite','polished_andesite'],['end_stone','end_stone_bricks']])CUTS.push([a,b,1]);
// furnace, blast furnace (ores and metal), smoker (food)
const SMELT=[];
function smelt(i,o,xp,kind='furnace'){SMELT.push({i,o,xp,kind})}
for(const[i,o,xp]of[['raw_iron','iron_ingot',.7],['raw_gold','gold_ingot',1],['raw_copper','copper_ingot',.7],['iron_ore','iron_ingot',.7],['gold_ore','gold_ingot',1],['copper_ore','copper_ingot',.7],
  ['deepslate_iron_ore','iron_ingot',.7],['deepslate_gold_ore','gold_ingot',1],['deepslate_copper_ore','copper_ingot',.7],['ancient_debris','netherite_scrap',2],['diamond_ore','diamond',1],
  ['emerald_ore','emerald',1],['coal_ore','coal',.1],['lapis_ore','lapis_lazuli',.2],['redstone_ore','redstone',.7],['nether_quartz_ore','quartz',.2],['nether_gold_ore','gold_ingot',1]])smelt(i,o,xp,'ore');
for(const it of Object.values(ITEMS)){if(/^iron_|^chainmail_/.test(it.name)&&(it.tool||it.armor!=null))smelt(it.name,'iron_nugget',.1,'ore');if(/^golden_/.test(it.name)&&(it.tool||it.armor!=null))smelt(it.name,'gold_nugget',.1,'ore')}
for(const[i,o]of[['beef','cooked_beef'],['porkchop','cooked_porkchop'],['chicken','cooked_chicken'],['mutton','cooked_mutton'],['rabbit','cooked_rabbit'],['cod','cooked_cod'],['salmon','cooked_salmon'],['potato','baked_potato']])smelt(i,o,.35,'food');
for(const[i,o,xp]of[['#sand','glass',.1],['cobblestone','stone',.1],['stone','smooth_stone',.1],['sandstone','smooth_sandstone',.1],['red_sandstone','smooth_sandstone',.1],['quartz_block','smooth_quartz',.1],
  ['stone_bricks','cracked_stone_bricks',.1],['clay_ball','brick',.3],['clay','terracotta',.35],['netherrack','nether_brick',.1],['#logs_burn','charcoal',.15],['cactus','green_dye',1],
  ['cobbled_deepslate','deepslate',.1],['basalt','smooth_basalt',.1],['wet_sponge','sponge',.15]])smelt(i,o,xp);
for(const c of COLORS)smelt(c+'_terracotta',c+'_glazed_terracotta',.1);
function smeltFor(st,kind){if(!st)return null;return SMELT.find(r=>ingOk(r.i,st)&&(kind==='furnace'||(kind==='blast'&&r.kind==='ore')||(kind==='smoker'&&r.kind==='food')))||null}
function fuelOf(st){if(!st)return 0;const it=ITEMS[st.id];if(!it)return 0;if(it.fuel)return it.fuel;const b=it.block&&B[it.block];
  if(b&&b.m==='wood'&&!/crimson|warped/.test(b.name))return b.slab?7.5:15;if(/_wool$/.test(st.id))return 5;if(/_carpet$/.test(st.id))return 3.35;if(/_sapling$/.test(st.id))return 5;return 0}
// brewing: [base potion, ingredient, result]; potions are {id:'potion', pot:name, lv, long}
const POT={water:{n:'Water Bottle',c:[60,90,220]},awkward:{n:'Awkward Potion',c:[90,110,230]},mundane:{n:'Mundane Potion',c:[90,110,230]},thick:{n:'Thick Potion',c:[90,110,230]},
  swiftness:{n:'Potion of Swiftness',c:[124,175,198],e:'speed',d:180},slowness:{n:'Potion of Slowness',c:[90,108,129],e:'slowness',d:90},leaping:{n:'Potion of Leaping',c:[34,255,76],e:'jump_boost',d:180},
  healing:{n:'Potion of Healing',c:[248,36,35],e:'instant_health'},harming:{n:'Potion of Harming',c:[67,10,9],e:'instant_damage'},poison:{n:'Potion of Poison',c:[78,147,49],e:'poison',d:45},
  regeneration:{n:'Potion of Regeneration',c:[205,92,171],e:'regeneration',d:45},fire_resistance:{n:'Potion of Fire Resistance',c:[228,154,58],e:'fire_resistance',d:180},
  strength:{n:'Potion of Strength',c:[147,36,35],e:'strength',d:180},weakness:{n:'Potion of Weakness',c:[72,77,72],e:'weakness',d:90},night_vision:{n:'Potion of Night Vision',c:[31,31,161],e:'night_vision',d:180},
  invisibility:{n:'Potion of Invisibility',c:[127,131,146],e:'invisibility',d:180},water_breathing:{n:'Potion of Water Breathing',c:[46,82,153],e:'water_breathing',d:180},
  slow_falling:{n:'Potion of Slow Falling',c:[255,239,209],e:'slow_falling',d:90}};
const BREW=[['water','nether_wart','awkward'],['water','redstone','mundane'],['water','glowstone_dust','thick'],['water','fermented_spider_eye','weakness'],
  ['awkward','sugar','swiftness'],['awkward','rabbit_foot','leaping'],['awkward','glistering_melon_slice','healing'],['awkward','spider_eye','poison'],['awkward','ghast_tear','regeneration'],
  ['awkward','magma_cream','fire_resistance'],['awkward','blaze_powder','strength'],['awkward','golden_carrot','night_vision'],['awkward','pufferfish','water_breathing'],['awkward','phantom_membrane','slow_falling'],
  ['swiftness','fermented_spider_eye','slowness'],['leaping','fermented_spider_eye','slowness'],['healing','fermented_spider_eye','harming'],['poison','fermented_spider_eye','harming'],['night_vision','fermented_spider_eye','invisibility']];
function brewResult(st,ing){if(!st||(st.id!=='potion'&&st.id!=='splash_potion')||!ing)return null;const p=st.pot||'water';
  if(ing.id==='gunpowder'&&st.id==='potion')return{...st,id:'splash_potion'};
  if(ing.id==='redstone'&&POT[p].d&&!st.long&&!(st.lv>1))return{...st,long:1};
  if(ing.id==='glowstone_dust'&&POT[p].e&&!st.long&&!(st.lv>1)&&!/fire_res|night|invis|water_b|slow_f|weak/.test(p))return{...st,lv:2};
  const r=BREW.find(b=>b[0]===p&&b[1]===ing.id);return r?{id:st.id,n:1,pot:r[2]}:null}
function isBrewIngredient(st){return st&&(BREW.some(b=>b[1]===st.id)||['gunpowder','redstone','glowstone_dust'].includes(st.id))}

// ---------- crafting match ----------
function craftMatch(grid,w,h){ // grid: array of stacks (w*h). Returns {r, out:stack} or null
  let x0=w,y0=h,x1=-1,y1=-1;const items=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const s=grid[y*w+x];if(s){items.push(s);x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}}
  if(!items.length)return null;const bw=x1-x0+1,bh=y1-y0+1;
  for(const r of RECIPES){
    if(r.p){if(r.p.length!==bh||r.p[0].length!==bw)continue;
      for(const mir of[false,true]){let ok=true;
        for(let y=0;y<bh&&ok;y++)for(let x=0;x<bw&&ok;x++){const ch=r.p[y][mir?bw-1-x:x],s=grid[(y0+y)*w+x0+x];ok=ch===' '?!s:ingOk(r.k[ch],s)}
        if(ok)return{r,out:{id:r.out,n:r.n}}}}
    else{if(r.ins.length!==items.length)continue;const used=new Array(items.length).fill(false);let ok=true;
      for(const ing of r.ins){const j=items.findIndex((s,i)=>!used[i]&&ingOk(ing,s));if(j<0){ok=false;break}used[j]=true}
      if(ok)return{r,out:{id:r.out,n:r.n}}}}
  // repairing two damaged tools of the same kind in the grid
  if(items.length===2&&items[0].id===items[1].id&&ITEMS[items[0].id].dur&&ITEMS[items[0].id].stack===1){const D=ITEMS[items[0].id].dur;
    const left=Math.min(D,(D-(items[0].dmg||0))+(D-(items[1].dmg||0))+Math.floor(D*.05));return{r:{repair:1},out:{id:items[0].id,n:1,dmg:D-left}}}
  return null}

// ---------- enchanting table: three offers from the item's enchantability, the bookshelves around it and a seed ----------
function enchantOffers(st,shelves,seed){const it=ITEMS[st.id];if(!it||!it.ench||st.ench&&Object.keys(st.ench).length)return null;
  const R=rng(seed),base=1+Math.floor(R()*8)+Math.floor(Math.min(15,shelves)/2)+Math.floor(R()*(Math.min(15,shelves)+1));
  const costs=[Math.max(Math.floor(base/3),1),Math.floor(base*2/3)+1,Math.max(base,Math.min(15,shelves)*2)];
  return costs.map((cost,i)=>{const R2=rng(seed*7+i*131);const list=rollEnch(it,cost,R2);return{cost,lapis:i+1,list}})}
function rollEnch(it,cost,R){const ench=it.ench===1?10:it.ench,lvl=cost+1+Math.floor(R()*(ench/4+1))+Math.floor(R()*(ench/4+1)),pow=Math.max(1,Math.round(lvl*(1+(R()+R()-1)*.15)));
  const pick=()=>{const opts=Object.entries(ENCH).filter(([e])=>enchFits(e,it)&&!out.some(([o])=>enchConflict(o,e)));if(!opts.length)return null;
    const tot=opts.reduce((a,[,E])=>a+E.w,0);let r=R()*tot;for(const[e,E]of opts){r-=E.w;if(r<=0)return[e,Math.max(1,Math.min(E.max,Math.ceil(pow/(30/E.max))))]}return null};
  const out=[];let p=pick();if(p)out.push(p);let chance=(pow+1)/50;while(R()<chance&&out.length<4){p=pick();if(!p)break;out.push(p);chance/=2}return out}
// ---------- anvil: combine, repair with material, rename ----------
function anvilResult(a,b,rename){if(!a)return null;const it=ITEMS[a.id];let out={...a,ench:{...(a.ench||{})}},cost=0;
  if(b){const bi=ITEMS[b.id];
    if(it.repair&&ingOk(it.repair[0]==='#'?it.repair:it.repair,b)&&a.dmg){const per=Math.floor(it.dur/4),use=Math.min(b.n,Math.ceil(a.dmg/per));out.dmg=Math.max(0,a.dmg-per*use);out.use=use;cost+=use}
    else if(b.id===a.id||b.id==='enchanted_book'){
      if(b.id===a.id&&it.dur){const left=Math.min(it.dur,(it.dur-(a.dmg||0))+(it.dur-(b.dmg||0))+Math.floor(it.dur*.12));out.dmg=it.dur-left;cost+=2}
      for(const[e,l]of Object.entries(b.ench||{})){if(!enchFits(e,it))continue;if(Object.keys(out.ench).some(o=>o!==e&&enchConflict(o,e))){cost+=1;continue}
        const cur=out.ench[e]||0,nl=cur===l?Math.min(ENCH[e].max,l+1):Math.max(cur,l);out.ench[e]=nl;cost+=nl*(ENCH[e].w>=5?1:ENCH[e].w>=2?2:4)}
      out.use=1}
    else return null}
  if(rename!=null&&rename!==(a.name||'')){out.name=rename.slice(0,30)||undefined;cost+=1}
  if(!Object.keys(out.ench).length)delete out.ench;
  cost+=(a.rep||0);if(cost<=0)return null;out.rep=(a.rep||0)*2+1;out.cost=Math.min(cost,39);return out}
