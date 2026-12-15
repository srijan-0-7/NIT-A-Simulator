
// ---------- Lockdown: building maps ----------
// Each map is rooms and corridors on a grid (1 cell = 1 m). lkBuildMap carves floors, raises walls
// around them, cuts doors, furnishes rooms by style and checks that everything important is reachable.
// Rooms: [name, x, y, w, h, style] with x,y,w,h the interior. Rooms and corridors one cell apart share a wall.
// Doors: [x, y, w, h] cells cut through a wall. Tasks: [type, title, x, y]. Vents: networks of [x, y].
const LK_MAPS={
 cse:{name:'CSE Department',short:'CSE',w:72,h:46,meet:'CSE Canteen',table:[46,10],
  halls:[[2,21,68,3],[34,2,3,42]],
  rooms:[['Server Room',2,2,14,9,'server'],['Networks Lab',2,12,14,8,'lab'],['Programming Lab',17,2,16,18,'lab'],['CSE Canteen',38,2,18,18,'canteen'],
   ['HOD Office',57,2,13,9,'office'],['Faculty Cabins',57,12,13,8,'office'],['Electrical Room',2,25,10,8,'electric'],['Store Room',2,34,10,10,'store'],
   ['LH-101',13,25,20,19,'class'],['AI & Project Lab',38,25,18,10,'lab'],['Xerox Centre',38,36,18,8,'xerox'],['Seminar Hall',57,25,13,19,'seminar']],
  doors:[[6,11,2,1],[16,5,1,2],[8,20,2,1],[24,20,2,1],[33,8,1,2],[37,8,1,3],[46,20,3,1],[56,5,1,2],[62,11,2,1],[62,20,2,1],
   [6,24,2,1],[6,33,2,1],[20,24,2,1],[28,24,2,1],[33,38,1,2],[37,29,1,2],[46,24,2,1],[37,39,1,2],[62,24,2,1],[56,40,1,2]],
  vents:[[[4,4],[4,30],[9,41]],[[30,17],[15,41],[53,41]],[[67,4],[40,17],[53,26]],[[67,17],[67,41]]],
  tasks:[['wires','Patch the network cables',3,9],['simon','Reboot the lab server',14,3],['dial','Align the Wi-Fi antenna',13,18],
   ['debug','Fix the failing build',19,3],['download','Download the assignments',31,3],['upload','Upload to the portal',68,27],
   ['fill',"Make the HOD's coffee",54,3],['wipe','Clean the canteen tables',40,18],['swipe','Sign in with your ID card',68,3],
   ['sort','File the attendance sheets',58,18],['switches','Reset the fuse board',10,26],['sort','Count the store inventory',10,42],
   ['dial','Focus the projector',31,26],['wipe','Clean the whiteboard',14,26],['keypad','Print the question paper',54,42],['switches','Restart the GPU rack',54,26]],
  lights:[3,31],meltdown:[[8,3],[58,42]]},
 library:{name:'Central Library',short:'Library',w:72,h:46,meet:'Reading Hall',table:[35,22],
  halls:[[18,2,3,42],[51,2,3,42],[21,10,30,3],[21,33,30,3]],
  rooms:[['Reading Hall',22,14,28,18,'reading'],['Periodicals',22,2,12,7,'library'],['E-Library',36,2,14,7,'lab'],['Binding Room',22,37,12,7,'store'],
   ['Issue Counter',36,37,14,7,'xerox'],['Stacks A',2,2,15,13,'library'],['Archives',2,16,15,13,'library'],['Rare Books',2,30,15,14,'library'],
   ['Stacks B',55,2,15,13,'library'],["Librarian's Office",55,16,15,11,'office'],['Server Room',55,28,15,8,'server'],['Electrical Room',55,37,15,7,'electric']],
  doors:[[34,13,3,1],[34,32,3,1],[21,22,1,2],[50,22,1,2],[28,9,2,1],[42,9,2,1],[34,5,1,2],[28,36,2,1],[42,36,2,1],
   [17,8,1,2],[17,22,1,2],[17,37,1,2],[9,29,2,1],[54,8,1,2],[54,20,1,2],[54,31,1,2],[54,40,1,2],[62,36,2,1]],
  vents:[[[4,4],[4,42],[24,43]],[[14,26],[24,16]],[[67,4],[67,33],[47,43]],[[47,3],[67,24]]],
  tasks:[['sort','Shelve the returned books',9,3],['keypad','Print the catalogue',30,3],['download','Download the e-journals',40,3],
   ['upload','Update the catalogue',45,43],['swipe','Scan your library card',38,43],['wires','Patch the network cables',63,29],
   ['simon','Reboot the OPAC server',68,34],['switches','Reset the fuse board',60,43],['fill','Refill the water cooler',48,15],
   ['dial','Set the humidity control',4,18],['wipe','Dust the rare books',10,43],['debug','Fix the catalogue search',66,17],['sort','Sort the binding orders',30,43]],
  lights:[68,38],meltdown:[[57,29],[3,31]]},
 admin:{name:'Administrative Block',short:'Admin',w:72,h:46,meet:'Conference Room',table:[35,22],
  halls:[[2,12,68,3],[2,31,68,3],[2,15,3,16],[67,15,3,16]],
  rooms:[["Director's Office",2,2,16,9,'office'],["Dean's Office",19,2,14,9,'office'],['Pantry',34,2,9,9,'canteen'],['Security',44,2,10,9,'electric'],
   ['Registrar',55,2,15,9,'office'],['Accounts',6,16,9,14,'office'],['Exam Cell',16,16,7,14,'xerox'],['Conference Room',24,16,24,14,'conference'],
   ['Records',49,16,9,14,'library'],['Server Room',59,16,7,14,'server'],['Reception',2,35,19,10,'reception'],['Electrical Room',22,35,9,10,'electric'],
   ['Store Room',32,35,9,10,'store'],['Scholarship Cell',42,35,14,10,'office'],['Placement Cell',57,35,13,10,'office']],
  doors:[[10,11,2,1],[25,11,2,1],[18,5,1,2],[38,11,2,1],[48,11,2,1],[61,11,2,1],[10,15,2,1],[10,30,2,1],[19,30,2,1],[15,22,1,2],
   [34,15,3,1],[34,30,3,1],[52,15,2,1],[61,30,2,1],[10,34,2,1],[26,34,2,1],[36,34,2,1],[31,39,1,2],[48,34,2,1],[62,34,2,1]],
  vents:[[[3,3],[3,43],[7,28]],[[41,3],[46,17],[39,43]],[[68,3],[64,28],[68,43]],[[56,17],[54,43]]],
  tasks:[['swipe','Sign in at reception',15,36],['keypad','Print the admit cards',17,17],['sort','File the fee receipts',12,17],
   ['download','Download the results',55,28],['upload','Publish the results',68,9],['debug','Fix the ERP login',60,17],
   ['wires','Patch the network cables',65,22],['switches','Reset the fuse board',24,43],['fill','Brew tea for the meeting',35,3],
   ['dial','Tune the CCTV camera',52,3],['sort','Sort the mail',20,3],['wipe','Polish the trophy cabinet',15,9],
   ['simon','Reset the alarm system',45,9],['sort','Stack the scholarship files',44,43]],
  lights:[29,36],meltdown:[[60,28],[3,40]]},
 civil:{name:'Civil Engineering Department',short:'Civil',w:72,h:46,meet:'Drawing Hall',table:[14,10],
  halls:[[2,20,68,3],[22,23,3,22],[47,2,3,18]],
  rooms:[['Drawing Hall',2,2,26,17,'drawing'],['HOD Office',29,2,9,8,'office'],['Model Room',29,11,9,8,'workshop'],['Surveying Lab',39,2,7,17,'workshop'],
   ['Concrete Lab',51,2,19,9,'workshop'],['Fluid Mechanics Lab',51,12,19,7,'workshop'],['Electrical Room',2,24,9,9,'electric'],['Store Room',2,34,9,11,'store'],
   ['Seminar Hall',12,24,9,21,'seminar'],['Materials Testing Lab',26,24,20,13,'workshop'],['Geotech Lab',26,38,20,7,'lab'],
   ['Environmental Lab',47,24,14,21,'lab'],['Transport Lab',62,24,8,21,'office']],
  doors:[[12,19,3,1],[24,19,2,1],[28,5,1,2],[33,10,2,1],[33,19,2,1],[46,8,1,2],[42,19,2,1],[50,5,1,2],[50,15,1,2],[60,11,2,1],
   [6,23,2,1],[6,33,2,1],[21,30,1,2],[16,23,2,1],[25,28,1,2],[35,23,2,1],[25,41,1,2],[35,37,2,1],[53,23,2,1],[65,23,2,1],[61,35,1,2]],
  vents:[[[3,3],[3,31],[19,44]],[[44,3],[68,17],[59,44]],[[36,17],[44,25],[27,44]],[[68,3],[68,44]]],
  tasks:[['dial','Level the theodolite',41,12],['sort','Arrange the soil samples',40,43],['fill','Fill the flow tank',55,17],
   ['switches','Reset the fuse board',9,25],['keypad','Unlock the compression tester',30,25],['simon','Calibrate the testing machine',44,35],
   ['wipe','Clean the drafting tables',25,17],['download','Download the site survey',60,3],['upload','Upload the drawings',3,17],
   ['wires','Wire the strain gauges',30,17],['swipe','Sign the lab register',36,3],['debug','Fix the structural model',13,25],
   ['sort','Stack the cement bags',9,44],['fill','Test the water sample',48,30],['dial','Count the traffic',66,30]],
  lights:[3,25],meltdown:[[27,35],[52,9]]},
};
const LK_MAP_KEYS=Object.keys(LK_MAPS);
// Room styles: floor pattern (0 tiles, 1 wood, 2 carpet, 3 concrete, 4 checker, 5 lino) and floor colours.
const LK_STYLE={server:[3,0x3a4250,0x2f3642],lab:[5,0x9aa7b2,0x8b97a2],canteen:[4,0xd9d0bf,0xb9ab93],office:[1,0x8a5a36,0x7a4d2d],class:[1,0x9b7048,0x8d6440],
 store:[3,0x6d6a63,0x5f5c56],electric:[3,0x55585c,0x4a4d50],library:[1,0x7b4f2d,0x6e4527],reading:[2,0x6c2f34,0x5f282d],seminar:[2,0x34405f,0x2d3753],
 xerox:[5,0xb8b4aa,0xaaa69c],conference:[2,0x2f4b4a,0x284140],reception:[4,0xe4e0d6,0x9aa6b8],drawing:[1,0xa47a4e,0x956d44],workshop:[3,0x77736b,0x6b675f],hall:[0,0xbfc3c6,0xb2b6b9]};

function lkBuildMap(key,seed=1){
 const S=LK_MAPS[key],W=S.w,H=S.h,N=W*H,at=(x,y)=>y*W+x,inside=(x,y)=>x>=0&&y>=0&&x<W&&y<H;
 let s=seed*9301+49297;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
 const cell=new Uint8Array(N),room=new Int16Array(N).fill(-1),door=new Int16Array(N).fill(-1),solid=new Uint8Array(N),reserved=new Uint8Array(N);
 const rooms=S.rooms.map(([name,x,y,w,h,style],i)=>({i,name,x,y,w,h,style,cx:x+w/2,cy:y+h/2}));
 const halls=S.halls.map(([x,y,w,h])=>({x,y,w,h}));
 for(const r of rooms)for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++){cell[at(x,y)]=1;room[at(x,y)]=r.i}
 for(const h of halls)for(let y=h.y;y<h.y+h.h;y++)for(let x=h.x;x<h.x+h.w;x++)if(!cell[at(x,y)])cell[at(x,y)]=1;
 const doors=S.doors.map(([x,y,w,h],i)=>{
  const cells=[];for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){cells.push(at(xx,yy));cell[at(xx,yy)]=1;door[at(xx,yy)]=i}
  // a door belongs to the room it opens into (the first room found on either side)
  const horiz=h===1,probe=horiz?[[x,y-1],[x,y+1]]:[[x-1,y],[x+1,y]];
  const owners=probe.map(([px,py])=>inside(px,py)?room[at(px,py)]:-1).filter(r=>r>=0);
  return{i,x,y,w,h,horiz,cells,rooms:[...new Set(owners)],cx:x+w/2,cy:y+h/2}});
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(cell[at(x,y)])continue;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(inside(X,Y)&&cell[at(X,Y)]===1){cell[at(x,y)]=2;dy=dx=2}}}
 const roomAt=(x,y)=>{if(!inside(x|0,y|0))return null;const r=room[at(x|0,y|0)];return r>=0?rooms[r]:null};
 const nameAt=(x,y)=>roomAt(x,y)?.name||'Corridor';
 // nearest walkable cell to a point (used to keep authored points valid)
 const floorNear=(x,y)=>{for(let r=0;r<6;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const X=x+dx,Y=y+dy;if(inside(X,Y)&&cell[at(X,Y)]===1&&door[at(X,Y)]<0)return[X,Y]}return[x,y]};
 const mark=(x,y,r)=>{for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++)if(inside(x+dx,y+dy))reserved[at(x+dx,y+dy)]=1};
 const table=floorNear(...S.table);
 const tasks=S.tasks.map(([type,title,x,y],i)=>{const[X,Y]=floorNear(x,y);mark(X,Y,1);return{i,type,title,x:X+.5,y:Y+.5,room:nameAt(X,Y)}});
 const vents=[];S.vents.forEach((net,n)=>{const ids=net.map(([x,y])=>{const[X,Y]=floorNear(x,y);mark(X,Y,1);vents.push({i:vents.length,net:n,x:X+.5,y:Y+.5,room:nameAt(X,Y)});return vents.length-1});
  for(const i of ids)vents[i].links=ids.filter(j=>j!==i)});
 const lp=floorNear(...S.lights);mark(lp[0],lp[1],1);const lights={x:lp[0]+.5,y:lp[1]+.5,room:nameAt(...lp)};
 const meltdown=S.meltdown.map(p=>{const q=floorNear(...p);mark(q[0],q[1],1);return{x:q[0]+.5,y:q[1]+.5,room:nameAt(...q)}});
 for(const d of doors)for(const c of d.cells){const x=c%W,y=c/W|0;mark(x,y,2)}
 // meeting table (3 x 2) with seats around it
 const props=[],T=[table[0]-1,table[1]-1];
 const put=(k,x,y,w,h,rot=0,solidProp=true)=>{
  for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){if(!inside(xx,yy)||cell[at(xx,yy)]!==1||door[at(xx,yy)]>=0||reserved[at(xx,yy)]||solid[at(xx,yy)])return false}
  if(solidProp){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)solid[at(xx,yy)]=1;
   if(!connected()){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)solid[at(xx,yy)]=0;return false}}
  props.push({k,x,y,w,h,rot});return true};
 const walk=c=>cell[c]===1&&!solid[c];
 let floorCount=0;for(let c=0;c<N;c++)if(cell[c]===1)floorCount++;
 function connected(){const start=at(table[0],table[1]+2),seen=new Uint8Array(N),q=[start];seen[start]=1;let n=0;
  while(q.length){const c=q.pop();n++;const x=c%W,y=c/W|0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(!inside(X,Y))continue;const k=at(X,Y);if(!seen[k]&&walk(k)){seen[k]=1;q.push(k)}}}
  let free=0;for(let c=0;c<N;c++)if(walk(c))free++;return n===free}
 put('mtable',T[0],T[1],3,2);mark(table[0],table[1],3);
 const seats=[];for(let i=0;i<12;i++){const a=i/12*Math.PI*2;seats.push([table[0]+.5+Math.cos(a)*3.1,table[1]+.5+Math.sin(a)*2.6])}
 // furnish rooms by style; the connectivity check rejects anything that would block a path
 const along=(r,fn)=>{for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)fn(x,y)};
 for(const r of rooms){const st=r.style,x0=r.x,y0=r.y,x1=r.x+r.w-1,y1=r.y+r.h-1;
  if(st==='lab')for(let y=y0+2;y<=y1-1;y+=3)for(let x=x0+1;x<=x1-2;x+=3)put('pcdesk',x,y,2,1);
  if(st==='server')for(let x=x0+2;x<=x1-1;x+=3)for(let y=y0+1;y<=y1-2;y+=3)put('rack',x,y,1,2);
  if(st==='canteen'){for(let x=x0+2;x<=x1-3;x+=4)put('counter',x,y0,3,1);for(let y=y0+3;y<=y1-2;y+=4)for(let x=x0+2;x<=x1-2;x+=4)put('ctable',x,y,2,2)}
  if(st==='office'||st==='reception'){put('bigdesk',Math.floor(r.cx)-1,y0+2,3,1);put('cabinet',x0,y0,1,1);put('cabinet',x1,y0,1,1);put('plant',x0,y1,1,1,0,false);put('plant',x1,y1,1,1,0,false);
   if(r.w>9)put('sofa',x0+1,y1,3,1);if(st==='reception')put('counter',x0+3,y0+4,5,1)}
  if(st==='class')for(let y=y0+4;y<=y1-1;y+=2)for(let x=x0+1;x<=x1-3;x+=5)put('bench',x,y,4,1);
  if(st==='class'||st==='seminar')put('board',x0+3,y0,Math.max(3,r.w-6),1,0,false);
  if(st==='seminar'){put('stage',x0+1,y0+1,r.w-2,2,0,false);for(let y=y0+5;y<=y1-1;y+=2){put('seats',x0+1,y,Math.floor(r.w/2)-1,1);put('seats',x0+Math.floor(r.w/2)+1,y,Math.ceil(r.w/2)-2,1)}}
  if(st==='store')along(r,(x,y)=>{if((x+y*3)%5===0&&rnd()<.6)put('crate',x,y,1,1)});
  if(st==='electric'){for(let x=x0+1;x<=x1-1;x+=2)put('panel',x,y0,1,1,0,false);put('generator',x1-2,y1-2,2,2)}
  if(st==='library')for(let x=x0+1;x<=x1-1;x+=3)put('shelf',x,y0+2,1,r.h-4);
  if(st==='reading')for(let y=y0+2;y<=y1-1;y+=4)for(let x=x0+2;x<=x1-3;x+=5)if(Math.abs(x+1-table[0])>4||Math.abs(y-table[1])>3)put('rtable',x,y,3,2);
  if(st==='xerox'){put('copier',x0+1,y0,1,1);put('copier',x0+3,y0,1,1);put('copier',x0+5,y0,1,1);put('counter',x0+2,y1-2,5,1);along(r,(x,y)=>{if(y===y0+3&&x>x0+8&&x%3===0)put('paper',x,y,1,1)})}
  if(st==='conference')for(let x=x0+1;x<=x1-1;x+=4)put('plant',x,y1,1,1,0,false);
  if(st==='drawing')for(let y=y0+1;y<=y1-1;y+=3)for(let x=x0+1;x<=x1-3;x+=4)if(Math.abs(x+1-table[0])>4||Math.abs(y-table[1])>3)put('draft',x,y,2,1);
  if(st==='workshop'){put('machine',Math.floor(r.cx)-1,Math.floor(r.cy)-1,2,2);put('bench',x0+1,y0,4,1);if(r.h>8)put('tank',x1-2,y1-2,2,2);put('tripod',x0+1,y1-1,1,1,0,false)}
 }
 for(const h of halls)for(let x=h.x+3;x<h.x+h.w-2;x+=9){if(h.h===3&&rnd()<.5)put('plant',x,h.y,1,1,0,false)}
 // final checks: every task, vent, panel and door must be reachable from the table
 const dist=lkFlood(W,H,(x,y)=>inside(x,y)&&walk(at(x,y)),table[0],table[1]+2);
 const bad=[...tasks,...vents,lights,...meltdown].filter(p=>dist[at(p.x|0,p.y|0)]<0).map(p=>p.title||p.room);
 return{key,name:S.name,short:S.short,meet:S.meet,W,H,cell,room,door,solid,rooms,halls,doors,tasks,vents,lights,meltdown,props,seats,
  table:{x:table[0]+.5,y:table[1]+.5},at,inside,roomAt,nameAt,walk:(x,y)=>inside(x|0,y|0)&&walk(at(x|0,y|0)),bad,floorCount};
}
function lkFlood(W,H,ok,sx,sy){const d=new Int32Array(W*H).fill(-1),q=[sx+sy*W];if(!ok(sx,sy))return d;d[q[0]]=0;
 for(let i=0;i<q.length;i++){const c=q[i],x=c%W,y=c/W|0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy,k=X+Y*W;if(X>=0&&Y>=0&&X<W&&Y<H&&d[k]<0&&ok(X,Y)){d[k]=d[c]+1;q.push(k)}}}
 return d}
