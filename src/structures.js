/* Aether Strike — src/structures.js
   Mega expansion: sky city, islands, structures, NPCs, boss, quests, weather, quality
   Split from the original single-file build; concatenated in order by vite.config.js
   (shared game scope preserved). See README 'Architecture'. */
/* ================= MEGA EXPANSION: world, structures, systems ================= */
var platforms=[]; /* {x,z,r,y} walkable tops (sky city, islands, cave floors...) */
function addPlatform(x,z,r,y){platforms.push({x:x,z:z,r:r,y:y});}
function supportHeight(x,z,feetY){
  var best=heightAt(x,z);
  for(var i=0;i<platforms.length;i++){
    var pf=platforms[i];
    if(Math.hypot(x-pf.x,z-pf.z)<pf.r&&pf.y<=feetY+0.7&&pf.y>best)best=pf.y;
  }
  return best;
}
var inventory={wood:0,stone:0,coal:0,iron:0,gold:0,diamond:0,block:4,armor:0};
var stats={mined:0,chests:0,crafted:0,sky:false,bossKills:0,talked:0};
var achievementsDone={};
function toast(title,text){
  $("toast").querySelector("b").textContent=title;
  $("toastText").textContent=text;
  $("toast").style.opacity="1";
  setTimeout(function(){$("toast").style.opacity="0";},3000);
}
function achieve(id,text){
  if(achievementsDone[id])return;
  achievementsDone[id]=true;
  toast("Achievement",text);
  score+=50;beep(1180,0.16,"square",0.06,300);updateHUD();
}
function updateInventory(){
  $("invWood").textContent=inventory.wood;$("invStone").textContent=inventory.stone;
  $("invCoal").textContent=inventory.coal;$("invIron").textContent=inventory.iron;
  $("invGold").textContent=inventory.gold;$("invDiamond").textContent=inventory.diamond;
  $("invBlock").textContent=inventory.block;$("invArmor").textContent=Math.ceil(inventory.armor);
}
function gainResource(type,n,point){
  inventory[type]+=n;stats.mined+=n;
  killfeed("+"+n+" "+type);
  if(point)burst(point,type==="diamond"?0x5ce1e6:type==="gold"?0xffd93d:0xcbb98a,10,3,2.5);
  if(stats.mined>=1)achieve("mine1","First Resource Mined");
  if(type==="diamond")achieve("diamond","Diamond Found!");
  updateInventory();
}
/* structure helpers (smooth low-poly) */
var MAT={
  stone:new THREE.MeshStandardMaterial({color:0x9aa0a6,roughness:0.95,map:speckleTex,bumpMap:roughTex,bumpScale:0.6}),
  darkStone:new THREE.MeshStandardMaterial({color:0x5d646c,roughness:0.97,map:speckleTex,bumpMap:roughTex,bumpScale:0.8}),
  wood:new THREE.MeshStandardMaterial({color:0x8a5a33,roughness:0.88,map:barkTex}),
  woodLight:new THREE.MeshStandardMaterial({color:0xb98a56,roughness:0.85,map:barkTex}),
  white:new THREE.MeshStandardMaterial({color:0xf4efe4,roughness:0.8,map:wallTex}),
  gold:new THREE.MeshStandardMaterial({color:0xd9a441,roughness:0.35,metalness:0.75}),
  roof:new THREE.MeshStandardMaterial({color:0xa8542f,roughness:0.85,flatShading:true}),
  roofBlue:new THREE.MeshStandardMaterial({color:0x3d6b8a,roughness:0.8,flatShading:true}),
  grass:new THREE.MeshStandardMaterial({color:0x4d9e42,roughness:0.95,map:speckleTex}),
  crystal:new THREE.MeshStandardMaterial({color:0x5ce1e6,emissive:0x1fb6c9,emissiveIntensity:1.6,roughness:0.2}),
  lava:new THREE.MeshStandardMaterial({color:0xff6a00,emissive:0xff4400,emissiveIntensity:2.2,roughness:0.4}),
  glass:new THREE.MeshStandardMaterial({color:0xbfe8ff,roughness:0.15,metalness:0.1,transparent:true,opacity:0.55})
};
function sMesh(geo,mat,x,y,z,parent){
  var m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);
  m.castShadow=!softwareGL;m.receiveShadow=true;(parent||scene).add(m);return m;
}
function sBox(w,h,d,mat,x,y,z,parent){return sMesh(new THREE.BoxGeometry(w,h,d),mat,x,y,z,parent);}
function sCyl(rt,rb,h,mat,x,y,z,parent,seg){return sMesh(new THREE.CylinderGeometry(rt,rb,h,seg||14),mat,x,y,z,parent);}
function sCone(r,h,mat,x,y,z,parent,seg){return sMesh(new THREE.ConeGeometry(r,h,seg||14),mat,x,y,z,parent);}
function sSphere(r,mat,x,y,z,parent){return sMesh(new THREE.SphereGeometry(r,16,12),mat,x,y,z,parent);}
var POIS=[],chests=[],portals=[],jumpPads=[],ziplines=[],npcs=[],animals=[],flags=[];
var fireballs=[],shockwaves=[],placedBlocks=[];
function addPOI(name,x,z,y,color){POIS.push({name:name,x:x,z:z,y:y||0,color:color||"#ffb62e",lastShown:-99});}
function addChest(x,y,z,rarity){
  var cols={common:0x8a5a33,rare:0x2471a3,epic:0x7d3c98,legendary:0xd9a441};
  var g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rand(0,6.28);
  sBox(0.95,0.55,0.65,new THREE.MeshStandardMaterial({color:cols[rarity]||cols.common,roughness:0.7,map:barkTex}),0,0.28,0,g);
  var lid=sCyl(0.34,0.34,0.95,new THREE.MeshStandardMaterial({color:cols[rarity]||cols.common,roughness:0.65}),0,0.56,0,g,12);
  lid.rotation.z=Math.PI/2;lid.scale.z=1.9;
  sBox(0.16,0.22,0.08,MAT.gold,0,0.42,0.35,g);
  var glow=sSphere(0.16,new THREE.MeshStandardMaterial({color:0xffd93d,emissive:cols[rarity]||0xffb62e,emissiveIntensity:1.8}),0,0.85,0,g);
  glow.castShadow=false;
  scene.add(g);
  chests.push({group:g,x:x,y:y,z:z,rarity:rarity,opened:false,respawn:0,glow:glow});
}
function addPortal(x,y,z,tx,ty,tz,label,color){
  var g=new THREE.Group();g.position.set(x,y,z);
  var ring=sMesh(new THREE.TorusGeometry(1.35,0.13,10,36),
    new THREE.MeshStandardMaterial({color:color||0x9b59d0,emissive:color||0x9b59d0,emissiveIntensity:1.4,roughness:0.3}),0,1.6,0,g);
  var disc=sMesh(new THREE.CircleGeometry(1.25,28),
    new THREE.MeshBasicMaterial({color:color||0xb388ff,transparent:true,opacity:0.42,side:THREE.DoubleSide,depthWrite:false}),0,1.6,0,g);
  disc.castShadow=false;
  sCyl(0.5,0.7,0.35,MAT.stone,0,0.18,0,g);
  scene.add(g);
  portals.push({group:g,ring:ring,x:x,y:y,z:z,tx:tx,ty:ty,tz:tz,label:label});
  return g;
}
function addFlag(x,y,z,color,parent){
  var pole=sCyl(0.035,0.035,2.6,MAT.darkStone,x,y+1.3,z,parent,8);
  var flag=sMesh(new THREE.PlaneGeometry(1.15,0.62,6,1),
    new THREE.MeshStandardMaterial({color:color,side:THREE.DoubleSide,roughness:0.85}),x+0.6,y+2.25,z,parent);
  flags.push({mesh:flag,baseY:y+2.25,phase:rand(0,6)});
  return flag;
}
function addTreeAt(x,y,z,sc,pine){
  sCyl(0.16*sc,0.3*sc,2.4*sc,MAT.wood,x,y+1.2*sc,z,scene,8);
  var leafMat=new THREE.MeshStandardMaterial({color:pine?0x2c5f3a:0x3f8a3a,roughness:0.92,flatShading:true,map:speckleTex});
  var c1=sMesh(new THREE.IcosahedronGeometry(1.45*sc,1),leafMat,x,y+(pine?3.5:3.15)*sc,z);
  c1.scale.y=pine?1.55:0.92;
  var c2=sMesh(new THREE.IcosahedronGeometry(0.95*sc,1),leafMat,x+0.3*sc,y+(pine?4.7:4.05)*sc,z);
  c2.scale.y=pine?1.1:0.62;
}
var SKY_Y=44,SKY={x:0,z:-16};
var ISLANDS=[[-34,-34,38],[36,-40,40],[-40,22,36],[42,26,39],[0,-52,42]];
function buildExpansionWorld(){
  var i,x,z,y,g;
  /* river from lake eastward + bridge + dam */
  var river=sMesh(new THREE.PlaneGeometry(86,5.5),
    new THREE.MeshStandardMaterial({color:0x2b7fb8,roughness:0.15,metalness:0.35,transparent:true,opacity:0.86}),
    8,0.5,38);
  river.rotation.x=-Math.PI/2;river.castShadow=false;
  for(i=0;i<9;i++)sBox(1.1,0.28,7.5,MAT.woodLight,2+i*1.15,heightAt(6,38)+1.15,38);
  [-1,1].forEach(function(side){
    sBox(10.5,0.14,0.14,MAT.wood,6.6,heightAt(6,38)+2.0,38+side*3.4);
    for(var bi=0;bi<5;bi++)sCyl(0.07,0.07,1.0,MAT.wood,2.4+bi*2.1,heightAt(6,38)+1.6,38+side*3.4,scene,6);
  });
  addPlatform(6.6,38,4.6,heightAt(6,38)+1.3);
  for(i=0;i<7;i++){var da=-0.7+i*0.23;sBox(2.2,3.2,1.1,MAT.darkStone,-9+Math.sin(da)*4,1.4,30+Math.cos(da)*7);}
  addPOI("River Bridge",6,38,0,"#5ce1e6");
  /* castle / fort */
  var cx=38,cz=-34,cy=heightAt(cx,cz);
  g=new THREE.Group();g.position.set(cx,cy,cz);scene.add(g);
  [[-9,-9],[9,-9],[-9,9],[9,9]].forEach(function(t){
    sCyl(2.3,2.7,11,MAT.stone,t[0],5.5,t[1],g,14);
    sCone(3.1,3.4,MAT.roofBlue,t[0],12.7,t[1],g,14);
    addFlag(t[0],13.6,t[1],0x2471a3,g);
  });
  sBox(20,6.5,1.6,MAT.stone,0,3.25,-9,g);
  sBox(1.6,6.5,20,MAT.stone,-9,3.25,0,g);
  sBox(1.6,6.5,20,MAT.stone,9,3.25,0,g);
  sBox(7.5,6.5,1.6,MAT.stone,-6.2,3.25,9,g);
  sBox(7.5,6.5,1.6,MAT.stone,6.2,3.25,9,g);
  sBox(5,1.6,1.8,MAT.darkStone,0,7.2,9,g);
  var draw=sBox(4.4,0.3,7,MAT.wood,0,0.25,13,g);draw.rotation.x=0.06;
  sBox(10,5.5,8,MAT.white,0,2.75,-3.5,g);
  var castleRoof=sCone(7.6,3.6,MAT.roofBlue,0,7.3,-3.5,g,4);castleRoof.rotation.y=Math.PI/4;
  sBox(1.6,1.1,1.2,MAT.gold,0,0.9,1.8,g);
  sBox(1.7,2.0,0.35,new THREE.MeshStandardMaterial({color:0x7b241c,roughness:0.7}),0,1.8,1.25,g);
  addChest(cx-6,cy,cz+5,"epic");
  obstacles.push({x:cx-9,z:cz-9,r:3},{x:cx+9,z:cz-9,r:3},{x:cx-9,z:cz+9,r:3},{x:cx+9,z:cz+9,r:3});
  addPOI("Castle Aetherhold",cx,cz,cy,"#8ab6ff");
  /* sky city */
  g=new THREE.Group();g.position.set(SKY.x,SKY_Y,SKY.z);scene.add(g);
  var plaza=sCyl(17,13,2.2,MAT.white,0,-1.1,0,g,28);
  var plazaTop=sCyl(17.2,17.2,0.35,MAT.grass,0,0.05,0,g,28);
  sCone(9,16,MAT.darkStone,0,-10,0,g,9).rotation.x=Math.PI;
  addPlatform(SKY.x,SKY.z,17,SKY_Y+0.25);
  [[-11,-8,15],[11,-9,19],[-12,7,12],[12,8,14],[0,-13,22]].forEach(function(t,ti){
    sCyl(2.6,3.4,t[2],MAT.white,t[0],t[2]/2,t[1],g,16);
    var dome=sSphere(3.1,ti%2?MAT.roof:MAT.roofBlue,t[0],t[2]+0.6,t[1],g);
    dome.scale.y=0.78;
    sCone(0.5,2.6,MAT.gold,t[0],t[2]+3.4,t[1],g,8);
    for(var wi=0;wi<4;wi++){
      var wa=wi/4*Math.PI*2+ti;
      var win=sBox(0.55,0.9,0.12,new THREE.MeshStandardMaterial({color:0xffd97a,emissive:0xffb62e,emissiveIntensity:1.6}),
        t[0]+Math.sin(wa)*3.0,t[2]*0.62,t[1]+Math.cos(wa)*3.0,g);
      win.rotation.y=wa;
    }
    addFlag(t[0],t[2]+3.2,t[1],ti%2?0xffb62e:0x5ce1e6,g);
    obstacles.push({x:SKY.x+t[0],z:SKY.z+t[1],r:3.6});
  });
  /* fountain + market stalls */
  sCyl(2.6,3.0,0.8,MAT.stone,0,0.4,2,g,18);
  sCyl(0.35,0.5,2.0,MAT.stone,0,1.4,2,g,10);
  sSphere(0.55,MAT.crystal,0,2.7,2,g);
  [[-6,9],[6,10],[-8,-1]].forEach(function(st,si){
    sBox(3,1.1,1.8,MAT.woodLight,st[0],0.55,st[1],g);
    var canopy=sCone(2.6,1.1,new THREE.MeshStandardMaterial({color:[0xc0392b,0x2471a3,0x229954][si],roughness:0.85,flatShading:true}),st[0],2.5,st[1],g,4);
    canopy.rotation.y=Math.PI/4;
    sSphere(0.32,MAT.gold,st[0]-0.7,1.35,st[1],g);
    sSphere(0.28,MAT.crystal,st[0]+0.6,1.32,st[1],g);
  });
  /* airship docked */
  var ship=new THREE.Group();ship.position.set(15,7,2);ship.rotation.y=0.5;g.add(ship);
  var balloon=sMesh(new THREE.CapsuleGeometry(2.4,6.5,6,14),
    new THREE.MeshStandardMaterial({color:0xc0392b,roughness:0.6,map:wallTex}),0,2.6,0,ship);
  balloon.rotation.z=Math.PI/2;
  sBox(5.5,1.4,2.0,MAT.wood,0,-0.6,0,ship);
  sCone(1.2,2.4,MAT.wood,3.6,-0.6,0,ship,8).rotation.z=-Math.PI/2;
  addChest(SKY.x+8,SKY_Y+0.25,SKY.z-4,"legendary");
  addChest(SKY.x-9,SKY_Y+0.25,SKY.z+11,"epic");
  addPOI("Sky City",SKY.x,SKY.z,SKY_Y,"#ffd93d");
  /* floating islands + shrines + waterfalls + ziplines */
  ISLANDS.forEach(function(isl,ii){
    var ix=isl[0],iz=isl[1],iy=isl[2];
    var rock=sCone(7.5,13,MAT.darkStone,ix,iy-6.5,iz,scene,9);rock.rotation.x=Math.PI;
    sCyl(7.6,6.8,1.1,MAT.grass,ix,iy-0.2,iz,scene,20);
    addPlatform(ix,iz,7.4,iy+0.35);
    addTreeAt(ix-2.5,iy+0.35,iz-2,1.15,ii%2===0);
    for(var pi=0;pi<4;pi++){
      var pa=pi/4*Math.PI*2;
      sCyl(0.32,0.4,3.4,MAT.white,ix+Math.cos(pa)*2.6,iy+2.0,iz+Math.sin(pa)*2.6,scene,10);
    }
    sSphere(0.7,MAT.crystal,ix,iy+2.6,iz);
    addChest(ix+3.4,iy+0.35,iz+2.6,ii===4?"legendary":"rare");
    var fall=sMesh(new THREE.PlaneGeometry(2.6,iy-2),
      new THREE.MeshBasicMaterial({color:0x9fd8ff,transparent:true,opacity:0.34,side:THREE.DoubleSide,depthWrite:false}),
      ix+6.8,(iy)/2,iz);
    fall.castShadow=false;
    fall.userData.waterfall=true;flags.push({mesh:fall,baseY:iy/2,phase:ii,waterfall:true});
    /* bridge/zipline to sky city */
    var from=new THREE.Vector3(ix,iy+3.4,iz),to=new THREE.Vector3(SKY.x,SKY_Y+4.5,SKY.z);
    var lineGeo=new THREE.BufferGeometry().setFromPoints([from,to]);
    var line=new THREE.Line(lineGeo,new THREE.LineBasicMaterial({color:0x333333}));
    scene.add(line);
    sCyl(0.14,0.18,3.6,MAT.wood,ix,iy+1.8,iz,scene,8);
    ziplines.push({ax:ix,ay:iy+3.2,az:iz,bx:SKY.x,by:SKY_Y+4.3,bz:SKY.z});
    addPOI("Floating Island Shrine",ix,iz,iy,"#7ee787");
  });
  sCyl(0.14,0.18,5,MAT.wood,SKY.x,SKY_Y+2.5,SKY.z,scene,8);
  /* portals + jump pads */
  addPortal(13,heightAt(13,11),11,SKY.x+4,SKY_Y+0.4,SKY.z+6,"Sky City portal",0x9b59d0);
  addPortal(SKY.x+4,SKY_Y+0.25,SKY.z+6,13,heightAt(13,11)+0.2,11,"Valley portal",0x9b59d0);
  [[-2,14],[30,-22],[52,16]].forEach(function(pd){
    var py=heightAt(pd[0],pd[1]);
    var pad=sCyl(1.5,1.8,0.4,new THREE.MeshStandardMaterial({color:0x229954,emissive:0x2ea043,emissiveIntensity:1.2}),pd[0],py+0.2,pd[1],scene,18);
    jumpPads.push({x:pd[0],y:py,z:pd[1]});
  });
  addPOI("Sky Portal",13,11,0,"#b388ff");
  /* lighthouse */
  var lx=-46,lz=42,ly=heightAt(lx,lz);
  for(i=0;i<5;i++)sCyl(1.7-i*0.12,1.85-i*0.12,2.6,i%2?MAT.white:new THREE.MeshStandardMaterial({color:0xc0392b,roughness:0.8}),lx,ly+1.3+i*2.6,lz,scene,16);
  sCyl(1.5,1.5,1.6,MAT.glass,lx,ly+13.8,lz,scene,14);
  sCone(2.0,1.8,MAT.darkStone,lx,ly+15.5,lz,scene,14);
  window.__lighthouse={x:lx,y:ly+13.8,z:lz};
  addPOI("Lighthouse",lx,lz,ly,"#ff8a8a");
  /* windmill */
  var wx=22,wz=14,wy=heightAt(wx,wz);
  sCyl(1.8,2.6,9,MAT.white,wx,wy+4.5,wz,scene,14);
  sCone(2.6,2.4,MAT.roof,wx,wy+10.2,wz,scene,14);
  window.__windmill=new THREE.Group();window.__windmill.position.set(wx,wy+8.6,wz+2.2);scene.add(window.__windmill);
  for(i=0;i<4;i++){
    var blade=sBox(0.7,4.6,0.1,MAT.woodLight,0,2.3,0,window.__windmill);
    var holder=new THREE.Group();holder.rotation.z=i*Math.PI/2;
    window.__windmill.add(holder);holder.add(blade);blade.position.set(0.45,2.3,0);
  }
  addPOI("Windmill",wx,wz,wy,"#ffd97a");
  /* mine entrance + cave chamber (underground pocket) */
  var mx=-38,mz=-18,my=heightAt(mx,mz);
  sBox(1.2,5,1.2,MAT.wood,mx-2.4,my+2.5,mz);sBox(1.2,5,1.2,MAT.wood,mx+2.4,my+2.5,mz);
  sBox(6.4,1.2,1.4,MAT.wood,mx,my+5.2,mz);
  sBox(4.2,4.6,0.5,new THREE.MeshBasicMaterial({color:0x05070a}),mx,my+2.3,mz-0.6);
  for(i=0;i<6;i++)sBox(1.7,0.14,0.5,MAT.wood,mx,my+0.12,mz+1.5+i*1.1);
  sBox(0.12,0.12,7,MAT.darkStone,mx-0.6,my+0.24,mz+4.2);sBox(0.12,0.12,7,MAT.darkStone,mx+0.6,my+0.24,mz+4.2);
  sBox(1.5,0.9,2.0,MAT.darkStone,mx,my+0.75,mz+6.4);
  sSphere(0.5,MAT.crystal,mx,my+1.35,mz+6.4);
  buildChamber(8,-15,-4,"cave");
  addPortal(mx,my,mz+1.2,8,-14.6,2,"Cave entrance",0x5ce1e6);
  addPortal(8,-14.9,4.5,mx,my+0.2,mz+3.4,"Cave exit",0x5ce1e6);
  addPOI("Crystal Mine",mx,mz,my,"#5ce1e6");
  /* bunker + pyramid tomb chambers */
  buildChamber(-30,-14,42,"bunker");
  addPortal(-24,heightAt(-24,34),34,-30,-13.6,46,"Bunker hatch",0x7ee787);
  addPortal(-30,-13.9,48,-24,heightAt(-24,34)+0.2,36,"Bunker exit",0x7ee787);
  addPOI("Underground Bunker",-24,34,0,"#7ee787");
  var px=60,pz=-8,py2=heightAt(px,pz);
  var pyr=sCone(13,11,new THREE.MeshStandardMaterial({color:0xd9b878,roughness:0.95,flatShading:true,map:speckleTex}),px,py2+5.5,pz,scene,4);
  pyr.rotation.y=Math.PI/4;
  sBox(2.4,3.2,0.6,new THREE.MeshBasicMaterial({color:0x140f08}),px-8.6,py2+1.6,pz);
  buildChamber(58,-12,-8,"tomb");
  addPortal(px-10,py2,pz,58,-11.6,-3,"Pyramid tomb",0xffd93d);
  addPortal(58,-11.9,-1,px-12,py2+0.2,pz,"Tomb exit",0xffd93d);
  addPOI("Desert Pyramid",px,pz,py2,"#ffd93d");
  /* watchtowers, camp, ruins, temple, farm, dock, arena, treehouse, igloo */
  [[-18,-30],[26,44]].forEach(function(wt){
    var ty=heightAt(wt[0],wt[1]);
    [[-1.4,-1.4],[1.4,-1.4],[-1.4,1.4],[1.4,1.4]].forEach(function(leg){
      sCyl(0.16,0.2,8,MAT.wood,wt[0]+leg[0],ty+4,wt[1]+leg[1],scene,8);
    });
    sBox(4.4,0.35,4.4,MAT.woodLight,wt[0],ty+8.1,wt[1]);
    sCone(3.6,2.0,MAT.roof,wt[0],ty+10.6,wt[1],scene,4).rotation.y=Math.PI/4;
    addPlatform(wt[0],wt[1],2.2,ty+8.3);
    addChest(wt[0],ty+8.3,wt[1],"rare");
    addPOI("Watchtower",wt[0],wt[1],ty,"#cbb98a");
  });
  var campX=-14,campZ=48,campY=heightAt(campX,campZ);
  [[-3,0],[3.2,1.5],[0,-3.6]].forEach(function(tn,ti){
    var tent=sCone(2.3,2.6,new THREE.MeshStandardMaterial({color:[0x7a8a4a,0xa8763e,0x5d7a8a][ti],roughness:0.9,flatShading:true}),campX+tn[0],campY+1.3,campZ+tn[1],scene,4);
    tent.rotation.y=ti;
  });
  window.__campfire={x:campX,y:campY,z:campZ};
  for(i=0;i<7;i++){var ca=i/7*Math.PI*2;sSphere(0.34,MAT.darkStone,campX+Math.cos(ca)*0.95,campY+0.22,campZ+Math.sin(ca)*0.95);}
  addChest(campX+4.6,campY,campZ-2,"common");
  addPOI("Hunter Camp",campX,campZ,campY,"#ff8a5c");
  for(i=0;i<7;i++){
    var rx=-52+ (i%4)*4.4,rz=8+Math.floor(i/4)*5,ry=heightAt(rx,rz);
    var col=sCyl(0.55,0.68,2.2+((i*37)%4),MAT.stone,rx,ry+1.6,rz,scene,12);
    col.rotation.z=(i%3-1)*0.09;
  }
  var statue=sSphere(1.5,MAT.stone,-46,heightAt(-46,16)+1.1,16);statue.scale.y=1.35;
  addChest(-46,heightAt(-46,19),19,"rare");
  addPOI("Ancient Ruins",-48,13,0,"#b9d2ba");
  var tx=-50,tz=-44,ty2=heightAt(tx,tz);
  sBox(12,1,12,MAT.darkStone,tx,ty2+0.5,tz);
  [[-4.6,-4.6],[4.6,-4.6],[-4.6,4.6],[4.6,4.6]].forEach(function(tp){
    sCyl(0.6,0.75,6.5,MAT.white,tx+tp[0],ty2+4.2,tz+tp[1],scene,12);
  });
  sCone(8.6,3.2,MAT.roofBlue,tx,ty2+9.2,tz,scene,4).rotation.y=Math.PI/4;
  for(i=0;i<5;i++){var cry=sCone(0.42,2.2,MAT.crystal,tx-2.4+i*1.2,ty2+2.1,tz,scene,6);cry.rotation.z=(i-2)*0.16;}
  addChest(tx,ty2+1,tz+3.6,"epic");
  addPlatform(tx,tz,6,ty2+1);
  addPOI("Crystal Temple",tx,tz,ty2,"#5ce1e6");
  var farmX=18,farmZ=26;
  for(var fr=0;fr<5;fr++)for(var fc=0;fc<9;fc++){
    var fx=farmX-8+fc*2,fz=farmZ-4+fr*2,fy=heightAt(fx,fz);
    sCone(0.42,1.05,new THREE.MeshStandardMaterial({color:fr%2?0xd9b83c:0x6fae3f,roughness:0.9,flatShading:true}),fx,fy+0.55,fz,scene,7);
  }
  for(i=0;i<10;i++){sBox(0.14,1.1,0.14,MAT.wood,farmX-9.5+i*2.1,heightAt(farmX,farmZ-5.6)+0.55,farmZ-5.6);}
  sBox(19,0.14,0.14,MAT.wood,farmX,heightAt(farmX,farmZ-5.6)+0.95,farmZ-5.6);
  sCyl(0.09,0.09,2.6,MAT.wood,farmX,heightAt(farmX,farmZ)+1.3,farmZ,scene,6);
  sBox(1.7,0.14,0.14,MAT.wood,farmX,heightAt(farmX,farmZ)+2.0,farmZ);
  sSphere(0.42,new THREE.MeshStandardMaterial({color:0xe8dcc0,roughness:0.9}),farmX,heightAt(farmX,farmZ)+2.75,farmZ);
  sCone(0.62,0.5,MAT.woodLight,farmX,heightAt(farmX,farmZ)+3.15,farmZ,scene,10);
  addPOI("Aether Farm",farmX,farmZ,0,"#d9b83c");
  var dockX=-16,dockZ=30,dockY=0.75;
  sBox(9,0.3,2.6,MAT.woodLight,dockX,dockY,dockZ);
  [[-19,27.5],[-13,32.5]].forEach(function(bt){
    var hull=sBox(3.6,0.8,1.6,MAT.wood,bt[0],0.55,bt[1]);hull.rotation.y=0.5;
    sCyl(0.07,0.07,3.2,MAT.wood,bt[0],2.1,bt[1],scene,6);
    var sail=sMesh(new THREE.PlaneGeometry(1.7,2.3),
      new THREE.MeshStandardMaterial({color:0xffffff,side:THREE.DoubleSide,roughness:0.85}),bt[0]+0.85,2.2,bt[1]);
    sail.rotation.y=0.5;
  });
  addPOI("Lake Dock",dockX,dockZ,0,"#9fd8ff");
  var ax=54,az=34,ay=heightAt(ax,az);
  for(i=0;i<14;i++){
    var aa=i/14*Math.PI*2;
    sCyl(0.65,0.8,6.5,MAT.stone,ax+Math.cos(aa)*13,ay+3.25,az+Math.sin(aa)*13,scene,10);
    if(i%2===0)addFlag(ax+Math.cos(aa)*13,ay+6.5,az+Math.sin(aa)*13,0xc0392b);
  }
  var arenaFloor=sCyl(13.5,13.5,0.35,new THREE.MeshStandardMaterial({color:0xcbb98a,roughness:0.95,map:speckleTex}),ax,ay+0.18,az,scene,28);
  addPlatform(ax,az,13.5,ay+0.36);
  addChest(ax,ay+0.36,az,"epic");
  addPOI("Boss Arena Colosseum",ax,az,ay,"#ff8a8a");
  var thx=-8,thz=-22,thy=heightAt(thx,thz);
  addTreeAt(thx,thy,thz,2.1,false);
  sBox(4.6,0.3,4.6,MAT.woodLight,thx,thy+5.4,thz);
  sBox(3.6,2.4,3.6,MAT.white,thx,thy+6.8,thz);
  sCone(3.4,1.8,MAT.roof,thx,thy+8.9,thz,scene,4).rotation.y=Math.PI/4;
  addPlatform(thx,thz,2.4,thy+5.55);
  addChest(thx+1.4,thy+5.55,thz+1.2,"rare");
  addPOI("Treehouse",thx,thz,thy,"#7ee787");
  var igx=-20,igz=-58,igy=heightAt(igx,igz);
  var igloo=sSphere(3.1,new THREE.MeshStandardMaterial({color:0xf4f8fc,roughness:0.85}),igx,igy+0.4,igz);
  igloo.scale.y=0.72;
  sBox(1.4,1.5,1.8,new THREE.MeshStandardMaterial({color:0xdcecf6,roughness:0.9}),igx,igy+0.75,igz+3.2);
  addChest(igx+4,igy,igz+1,"rare");
  addPOI("Snow Igloo",igx,igz,igy,"#ffffff");
  /* village lanterns */
  window.__lanterns=[];
  [[4,0],[12,-8],[8,4]].forEach(function(lp){
    var lpy=heightAt(lp[0],lp[1]);
    sCyl(0.08,0.1,3.0,MAT.darkStone,lp[0],lpy+1.5,lp[1],scene,8);
    sSphere(0.3,new THREE.MeshStandardMaterial({color:0xffd97a,emissive:0xffb62e,emissiveIntensity:1.8}),lp[0],lpy+3.15,lp[1]);
    var pl=new THREE.PointLight(0xffb62e,0,13);pl.position.set(lp[0],lpy+3.2,lp[1]);scene.add(pl);
    window.__lanterns.push(pl);
  });
  /* ground chests scattered */
  [[6,-16,"common"],[24,6,"rare"],[-28,8,"common"],[46,14,"rare"],[-6,-44,"rare"],[16,52,"common"]].forEach(function(ch){
    addChest(ch[0],heightAt(ch[0],ch[1]),ch[1],ch[2]);
  });
}
function buildChamber(cx,cy,cz,kind){
  var g=new THREE.Group();g.position.set(cx,cy,cz);scene.add(g);
  var floorMat=kind==="cave"?MAT.darkStone:(kind==="tomb"?new THREE.MeshStandardMaterial({color:0xd9b878,roughness:0.95,map:speckleTex}):MAT.stone);
  sBox(17,0.6,17,floorMat,0,-0.3,0,g);
  sBox(17,0.6,17,MAT.darkStone,0,7.4,0,g);
  sBox(17,7.4,0.8,MAT.darkStone,0,3.7,-8.2,g);
  sBox(17,7.4,0.8,MAT.darkStone,0,3.7,8.2,g);
  sBox(0.8,7.4,17,MAT.darkStone,-8.2,3.7,0,g);
  sBox(0.8,7.4,17,MAT.darkStone,8.2,3.7,0,g);
  addPlatform(cx,cz,8.4,cy);
  if(kind==="cave"){
    var lava=sCyl(3.2,3.2,0.25,MAT.lava,-3.5,0.14,-3,g,20);
    var lavaLight=new THREE.PointLight(0xff6a00,1.6,18);lavaLight.position.set(cx-3.5,cy+1.6,cz-3);scene.add(lavaLight);
    window.__lavaLight=lavaLight;
    for(var i=0;i<7;i++){
      var cry=sCone(0.4,2.0,MAT.crystal,-6+i*1.9,1.0,-6.8,g,6);cry.rotation.z=(i%3-1)*0.25;
    }
    addChest(cx+5.5,cy,cz-5,"epic");
  }else if(kind==="bunker"){
    sBox(5,1.1,2,MAT.darkStone,-3,0.55,-4,g);
    sBox(3.4,2.2,0.3,new THREE.MeshStandardMaterial({color:0x1a5276,emissive:0x2471a3,emissiveIntensity:0.9}),-3,2.6,-7.6,g);
    sBox(2,1.6,2,MAT.wood,5,0.8,3,g);
    var bl=new THREE.PointLight(0xbfe8ff,1.1,16);bl.position.set(cx,cy+5.5,cz);scene.add(bl);
    addChest(cx+5.5,cy,cz-5,"rare");
  }else{
    sBox(2.2,1.2,4.2,MAT.gold,0,0.6,-3,g);
    sSphere(0.8,MAT.gold,0,1.8,-4.6,g);
    for(var ti=0;ti<4;ti++)sCyl(0.45,0.55,5.4,MAT.white,-6+ti*4,2.7,5.5,g,10);
    var tl=new THREE.PointLight(0xffd97a,1.2,17);tl.position.set(cx,cy+5,cz);scene.add(tl);
    addChest(cx,cy,cz+3.4,"legendary");
  }
}
buildExpansionWorld();

/* ---- NPC villagers + animals ---- */
var NPC_LINES=["Beautiful day in Aether Valley!","Sky City portal is by the east houses.","I mined iron near the castle once.","Boss waves come every five waves. Be ready!","The lake at sunset is my favourite.","Try the grappling hook on the islands!","Fresh bread at the farm, friend."];
(function makeNPCs(){
  var names=["Mira","Tomas","Elif","Jonas"];
  for(var i=0;i<4;i++){
    var ch=buildCharacter({skin:SKIN_TONES[i%SKIN_TONES.length],
      shirt:[0x229954,0xd68910,0x7d3c98,0x2471a3][i],pants:0x4a3a28,
      hairStyle:["long","curly","bun","spiky"][i],hairColor:HAIR_COLORS[i],
      accent:[0xffd93d,0xff6a8a,0x5ce1e6,0x7ee787][i],beard:i===3,
      expression:"grin",build:0.96,height:0.98,gun:false});
    var x=rand(-2,16),z=rand(-12,8);
    ch.group.position.set(x,heightAt(x,z),z);
    var tag=nameTagSprite(names[i]);tag.position.y=2.85;ch.group.add(tag);
    scene.add(ch.group);
    npcs.push({ch:ch,name:names[i],wp:new THREE.Vector3(x,0,z),phase:rand(0,6),speed:1.5});
  }
})();
(function makeAnimals(){
  var kinds=[
    {name:"pig",body:0xf2a7bb,head:0xf6bcc9,n:4},
    {name:"sheep",body:0xf0ead8,head:0x8a7a68,n:4},
    {name:"chicken",body:0xffffff,head:0xffffff,n:5},
    {name:"deer",body:0xb07d4f,head:0xc09060,n:3}
  ];
  kinds.forEach(function(kind){
    for(var i=0;i<kind.n;i++){
      var g=new THREE.Group();
      var sc=kind.name==="chicken"?0.45:(kind.name==="deer"?1.05:0.8);
      var body=sSphere(0.62,new THREE.MeshStandardMaterial({color:kind.body,roughness:0.92}),0,0.78,0,g);
      body.scale.set(0.9,0.82,1.3);
      var head=sSphere(0.34,new THREE.MeshStandardMaterial({color:kind.head,roughness:0.9}),0,1.05,0.85,g);
      var animalTail=null;
      [-0.15,0.15].forEach(function(ex){
        var ew2=sSphere(0.065,new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.35}),ex,1.14,1.13,g);
        ew2.scale.z=0.55;ew2.castShadow=false;
        sSphere(0.034,new THREE.MeshStandardMaterial({color:0x1b1b1b,roughness:0.3}),ex,1.14,1.17,g).castShadow=false;
        var sh2=sSphere(0.013,new THREE.MeshBasicMaterial({color:0xffffff}),ex+0.015,1.17,1.19,g);
        sh2.castShadow=false;
      });
      if(kind.name==="sheep"){
        for(var wi=0;wi<9;wi++){
          var wa=wi/9*Math.PI*2;
          sSphere(0.3,new THREE.MeshStandardMaterial({color:0xf7f2e2,roughness:1}),
            Math.cos(wa)*0.42,0.85+((wi%3)*0.16),Math.sin(wa)*0.55,g);
        }
        sSphere(0.24,new THREE.MeshStandardMaterial({color:0xf7f2e2,roughness:1}),0,1.38,0.8,g);
        [-0.34,0.34].forEach(function(ex){
          var earS=sSphere(0.13,new THREE.MeshStandardMaterial({color:kind.head,roughness:0.9}),ex,1.12,0.82,g);
          earS.scale.set(1.25,0.5,0.7);earS.rotation.z=ex>0?-0.4:0.4;
        });
      }
      if(kind.name==="pig"){
        [-0.2,0.2].forEach(function(ex){
          var earP2=sCone(0.13,0.26,new THREE.MeshStandardMaterial({color:0xe88ca0,roughness:0.85}),ex,1.36,0.8,g,8);
          earP2.rotation.z=ex>0?-0.35:0.35;
          sSphere(0.035,new THREE.MeshStandardMaterial({color:0xc96a82,roughness:0.8}),ex*0.45,1.0,1.26,g).castShadow=false;
        });
        animalTail=sMesh(new THREE.TorusGeometry(0.13,0.035,6,14),
          new THREE.MeshStandardMaterial({color:0xe88ca0,roughness:0.85}),0,0.95,-0.82,g);
      }
      if(kind.name==="chicken"){
        [-0.5,0.5].forEach(function(wx){
          var wingC=sSphere(0.3,new THREE.MeshStandardMaterial({color:0xf0e6d2,roughness:0.95}),wx,0.82,-0.05,g);
          wingC.scale.set(0.35,0.8,1.15);wingC.rotation.z=wx>0?-0.25:0.25;
        });
        for(var ti=0;ti<3;ti++){
          var tf=sCone(0.11,0.44,new THREE.MeshStandardMaterial({color:0xe8dcc0,roughness:0.95}),(ti-1)*0.16,1.12,-0.72,g,7);
          tf.rotation.x=-0.85;tf.rotation.z=(ti-1)*0.35;
        }
        sSphere(0.09,new THREE.MeshStandardMaterial({color:0xc0392b,roughness:0.8}),0,0.82,1.12,g);
        animalTail=g.children[g.children.length-2];
      }
      if(kind.name==="deer"){
        [[-0.3,0.95,-0.3],[0.32,0.88,0.05],[-0.28,0.8,0.35],[0.25,1.0,-0.55]].forEach(function(sp2){
          var spotD=sSphere(0.09,new THREE.MeshStandardMaterial({color:0xf2e2c8,roughness:0.95}),sp2[0],sp2[1],sp2[2],g);
          spotD.scale.set(0.5,0.8,1);spotD.castShadow=false;
        });
        [-0.3,0.3].forEach(function(ex){
          var earD=sSphere(0.14,new THREE.MeshStandardMaterial({color:kind.head,roughness:0.9}),ex,1.3,0.8,g);
          earD.scale.set(1.3,0.45,0.7);earD.rotation.z=ex>0?-0.45:0.45;
        });
        var muzzleD=sSphere(0.17,new THREE.MeshStandardMaterial({color:0xe8d2ae,roughness:0.9}),0,0.96,1.12,g);
        muzzleD.scale.set(0.85,0.75,1);
        sSphere(0.05,new THREE.MeshStandardMaterial({color:0x33221a,roughness:0.5}),0,1.0,1.27,g);
        animalTail=sCone(0.11,0.34,new THREE.MeshStandardMaterial({color:0xf2e2c8,roughness:0.95}),0,0.95,-0.8,g,8);
        animalTail.rotation.x=0.7;
      }
      if(kind.name==="sheep")animalTail=sSphere(0.16,new THREE.MeshStandardMaterial({color:0xf7f2e2,roughness:1}),0,0.92,-0.8,g);
      if(kind.name==="pig")sCyl(0.16,0.18,0.14,new THREE.MeshStandardMaterial({color:0xe88ca0,roughness:0.8}),0,1.0,1.18,g,10).rotation.x=Math.PI/2;
      if(kind.name==="chicken"){
        sCone(0.13,0.34,new THREE.MeshStandardMaterial({color:0xf39c12,roughness:0.8}),0,1.02,1.2,g,8).rotation.x=Math.PI/2;
        sSphere(0.14,new THREE.MeshStandardMaterial({color:0xc0392b,roughness:0.8}),0,1.38,0.85,g);
      }
      if(kind.name==="deer"){
        [-0.18,0.18].forEach(function(ax){
          var ant=sCyl(0.03,0.05,0.85,MAT.woodLight,ax,1.75,0.8,g,6);ant.rotation.z=ax>0?-0.4:0.4;
        });
      }
      var legs=[];
      [[-0.32,0.42],[0.32,0.42],[-0.32,-0.42],[0.32,-0.42]].forEach(function(lp){
        var pivot=new THREE.Group();pivot.position.set(lp[0],0.62,lp[1]);g.add(pivot);
        var leg=sMesh(new THREE.CapsuleGeometry(0.1,0.42,3,8),
          new THREE.MeshStandardMaterial({color:kind.head,roughness:0.92}),0,-0.3,0,pivot);
        legs.push(pivot);
      });
      var x=rand(-30,30),z=rand(-6,34);
      if(heightAt(x,z)<1){x=10;z=16;}
      g.position.set(x,heightAt(x,z),z);g.scale.setScalar(sc);
      scene.add(g);
      animals.push({group:g,legs:legs,head:head,tail:animalTail,kind:kind.name,wp:new THREE.Vector3(x,0,z),phase:rand(0,6),speed:rand(1.1,1.9)});
    }
  });
})();
/* ---- boss ---- */
function makeBoss(mini,x,z,baseY){
  var ch=buildCharacter({skin:0x6e4a3a,shirt:0x3a2430,pants:0x241a20,
    hairStyle:"mohawk",hairColor:0xc0392b,expression:"angry",
    build:mini?1.5:1.85,height:mini?1.55:2.15,gun:false});
  var g=ch.group;
  [-0.34,0.34].forEach(function(hx){
    var horn=sCone(0.14,0.85,new THREE.MeshStandardMaterial({color:0xe8dcc0,roughness:0.6}),hx,2.42,0,g,8);
    horn.rotation.z=hx>0?-0.55:0.55;
  });
  [-0.11,0.11].forEach(function(ex){
    sSphere(0.045,new THREE.MeshStandardMaterial({color:0xff2222,emissive:0xff0000,emissiveIntensity:2.4}),ex,2.07,0.3,g);
  });
  var crystal=sCone(0.3,0.9,MAT.crystal,0,1.55,0.42,g,6);crystal.rotation.x=0.4;
  g.position.set(x,baseY,z);
  scene.add(g);
  var bossHp=mini?650:1100+wave*160;
  [-0.52,0.52].forEach(function(px){
    var padB=sSphere(0.24,new THREE.MeshStandardMaterial({color:0x4a2430,roughness:0.45,metalness:0.35}),px,1.92,0,g);
    var spikeB=sCone(0.09,0.5,new THREE.MeshStandardMaterial({color:0xe8dcc0,roughness:0.55}),px,2.22,0,g,8);
    spikeB.rotation.z=px>0?-0.35:0.35;
  });
  for(var bs=0;bs<4;bs++){
    var bspike=sCone(0.1,0.55-bs*0.07,new THREE.MeshStandardMaterial({color:0x8a2a3a,roughness:0.5}),0,1.95-bs*0.28,-0.5,g,8);
    bspike.rotation.x=-0.55;
  }
  var bot={name:mini?"Sky Warden":"GORATH, VALLEY BREAKER",group:g,ch:ch,head:ch.head,torso:ch.torso,
    armL:ch.armL,armR:ch.armR,legL:ch.legL,legR:ch.legR,
    barGroup:new THREE.Group(),barFg:null,tag:null,hp:bossHp,maxHp:bossHp,alive:true,
    speed:mini?3.4:3.1,state:"patrol",waypoint:new THREE.Vector3(x,0,z),
    perceptionTimer:0,seen:false,reactionAt:0,shotsFired:99,shootTimer:2,
    strafeDir:1,strafeTimer:2,walkPhase:0,knock:new THREE.Vector3(),flash:0,bounceY:0,bounceVel:0,
    isBoss:true,mini:!!mini,netId:++botNetSeq,homeX:x,homeZ:z,homeY:baseY,
    abilityTimer:4,chargeTimer:0,chargeDir:new THREE.Vector3(),summoned:false};
  bot.barGroup.visible=false;g.add(bot.barGroup);
  [ch.head,ch.torso,ch.armL.mesh,ch.armR.mesh,ch.legL.mesh,ch.legR.mesh].forEach(function(m){
    m.userData.bot=bot;m.userData.part=(m===ch.head)?"head":"body";hitMeshes.push(m);
  });
  bots.push(bot);
  return bot;
}
var skyWarden=makeBoss(true,SKY.x-6,SKY.z-6,SKY_Y+0.25);
function bossAbility(bot,dt){
  var pos=bot.group.position;
  var dist=Math.hypot(playerPos.x-pos.x,playerPos.z-pos.z);
  var sameLevel=Math.abs(playerPos.y-(pos.y+1.7))<14;
  if(bot.mini&&!sameLevel){bot.state="patrol";return;}
  if(!bot.mini){
    $("bossBar").style.display="block";
    $("bossName").textContent=bot.name;
    $("bossFill").style.width=clamp(bot.hp/bot.maxHp*100,0,100)+"%";
  }
  if(bot.hp<bot.maxHp*0.5&&!bot.summoned&&!bot.mini){
    bot.summoned=true;
    for(var i=0;i<3;i++){var m=makeBot();m.group.position.set(pos.x+rand(-6,6),heightAt(pos.x,pos.z),pos.z+rand(-6,6));}
    sysChat(bot.name+" summons minions!");
    updateHUD();
  }
  if(bot.chargeTimer>0){
    bot.chargeTimer-=dt;
    pos.x+=bot.chargeDir.x*15*dt;pos.z+=bot.chargeDir.z*15*dt;
    if(Math.random()<0.6)burst(pos.clone().add(new THREE.Vector3(0,0.4,0)),0xcbb98a,3,2.5,1.5);
    if(dist<3.4&&sameLevel&&bot.chargeTimer>0.15){damagePlayer(18);bot.chargeTimer=0;}
    return;
  }
  bot.abilityTimer-=dt;
  if(bot.abilityTimer>0||!sameLevel||dead)return;
  var roll=Math.random();
  if(dist<7){
    /* jump slam shockwave */
    bot.bounceVel=7.5;
    bot.abilityTimer=rand(3.2,4.6);
    setTimeout(function(){
      if(!bot.alive)return;
      var ring=sMesh(new THREE.TorusGeometry(1,0.22,8,36),
        new THREE.MeshBasicMaterial({color:0xff8a5c,transparent:true,opacity:0.9}),pos.x,supportHeight(pos.x,pos.z,pos.y+1)+0.35,pos.z);
      ring.rotation.x=Math.PI/2;ring.castShadow=false;
      shockwaves.push({mesh:ring,r:1,hit:false});
      sfxExplosion(0.85);trauma=Math.min(1,trauma+0.35);
      burst(pos.clone().add(new THREE.Vector3(0,0.5,0)),0x9a7a56,34,7,3);
    },520);
  }else if(dist<34&&roll<0.5){
    bot.chargeDir.set(playerPos.x-pos.x,0,playerPos.z-pos.z).normalize();
    bot.chargeTimer=1.05;bot.abilityTimer=rand(3.6,5);
    beep(130,0.4,"sawtooth",0.12,90);
    sysChat(bot.name+" is charging!");
  }else{
    /* fireball */
    bot.abilityTimer=rand(2.6,3.8);
    var fb=sSphere(0.42,new THREE.MeshStandardMaterial({color:0xff6a00,emissive:0xff4400,emissiveIntensity:2.6}),
      pos.x,pos.y+3.4,pos.z);
    var dir=playerPos.clone().sub(fb.position).normalize();
    fireballs.push({mesh:fb,vel:dir.multiplyScalar(17),life:4});
    beep(220,0.3,"sawtooth",0.08,-120);
  }
}
/* ---- quests ---- */
var QUESTS=[
  {text:"Defeat 5 bots",check:function(){return kills>=5;},reward:function(){score+=150;reserve+=60;}},
  {text:"Mine 12 resources (shoot ore rocks / chop trees)",check:function(){return stats.mined>=12;},reward:function(){score+=150;inventory.iron+=3;}},
  {text:"Open 2 loot chests [E]",check:function(){return stats.chests>=2;},reward:function(){score+=200;hp=Math.min(maxHp,hp+40);}},
  {text:"Reach Sky City (portal by the village)",check:function(){return stats.sky;},reward:function(){score+=300;inventory.gold+=3;}},
  {text:"Craft 2 items [C]",check:function(){return stats.crafted>=2;},reward:function(){score+=200;inventory.diamond+=1;}},
  {text:"Defeat a boss (wave 5 / Sky Warden)",check:function(){return stats.bossKills>=1;},reward:function(){score+=600;reserve+=120;}}
];
var questIdx=0,questTimer=0;
function updateQuest(dt){
  questTimer-=dt;if(questTimer>0)return;questTimer=0.6;
  if(questIdx>=QUESTS.length){$("questText").textContent="All quests complete. Legend of Aether Valley!";return;}
  var q=QUESTS[questIdx];
  $("questText").textContent=q.text;
  if(q.check()){
    q.reward();questIdx++;
    toast("Quest Complete",q.text);
    sysChat("Quest complete: "+q.text);
    beep(880,0.2,"square",0.07,440);
    updateInventory();updateHUD();
  }
}
/* ---- crafting / placing / grapple / interact ---- */
var craftOpen=false;
function toggleCraft(force){
  craftOpen=force!=null?force:!craftOpen;
  $("craftMenu").style.display=craftOpen?"flex":"none";
  if(craftOpen){firing=false;if(document.pointerLockElement)document.exitPointerLock();}
  else if(playing)requestLock();
}
document.querySelectorAll("[data-craft]").forEach(function(btn){
  btn.addEventListener("click",function(){
    var kind=btn.getAttribute("data-craft"),ok=false;
    if(kind==="ammo"&&inventory.iron>=2&&inventory.coal>=1){inventory.iron-=2;inventory.coal-=1;reserve+=60;ok=true;}
    else if(kind==="health"&&inventory.gold>=2&&inventory.wood>=2){inventory.gold-=2;inventory.wood-=2;hp=Math.min(maxHp,hp+60);ok=true;}
    else if(kind==="armor"&&inventory.iron>=5){inventory.iron-=5;inventory.armor=Math.min(100,inventory.armor+50);ok=true;}
    else if(kind==="blocks"&&inventory.stone>=3){inventory.stone-=3;inventory.block+=6;ok=true;}
    else if(kind==="feast"&&inventory.diamond>=1&&inventory.gold>=2){inventory.diamond-=1;inventory.gold-=2;hp=maxHp;stamina=maxStamina;ok=true;}
    if(ok){stats.crafted++;beep(990,0.14,"square",0.07,220);killfeed("Crafted: "+kind);updateInventory();updateHUD();}
    else{beep(220,0.15,"square",0.06);killfeed("Not enough resources");}
  });
});
function placeBlock(){
  if(inventory.block<=0){killfeed("No blocks — craft with stone [C]");beep(220,0.12,"square",0.05);return;}
  inventory.block--;
  var fwd=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
  var bx=Math.round(playerPos.x+fwd.x*3.2),bz=Math.round(playerPos.z+fwd.z*3.2);
  var base=supportHeight(bx,bz,playerPos.y-1.68+2.5);
  var mesh=sBox(1.15,1.15,1.15,MAT.stone,bx,base+0.58,bz);
  mesh.rotation.y=yaw;
  var pf={x:bx,z:bz,r:0.85,y:base+1.15,placed:mesh};
  platforms.push(pf);
  placedBlocks.push({mesh:mesh,hp:70,platform:pf});
  burst(mesh.position,0x9aa0a6,8,2.5,1.5);
  beep(420,0.09,"square",0.06);
  updateInventory();
}
var grappleT=0,grappleAnchor=null,grappleLine=null;
(function(){
  var geo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]);
  grappleLine=new THREE.Line(geo,new THREE.LineBasicMaterial({color:0xffd93d}));
  grappleLine.visible=false;grappleLine.frustumCulled=false;scene.add(grappleLine);
})();
function fireGrapple(){
  if(grappleT>0)return;
  var fwd=new THREE.Vector3();camera.getWorldDirection(fwd);
  var best=null,bestScore=0.45;
  var candidates=[];
  platforms.forEach(function(pf){candidates.push(new THREE.Vector3(pf.x,pf.y+1,pf.z));});
  POIS.forEach(function(poi){candidates.push(new THREE.Vector3(poi.x,(poi.y||heightAt(poi.x,poi.z))+6,poi.z));});
  candidates.forEach(function(cand){
    var to=cand.clone().sub(playerPos),d=to.length();
    if(d<8||d>78)return;
    var score=to.normalize().dot(fwd);
    if(score>bestScore){bestScore=score;best=cand;}
  });
  grappleAnchor=best||playerPos.clone().addScaledVector(fwd,30).add(new THREE.Vector3(0,9,0));
  grappleT=1.25;grappleLine.visible=true;
  beep(1400,0.12,"square",0.06,-700);
  killfeed("Grappling hook fired");
}
var zipState=null,supplyDrop=null,supplyTimer=55;
function nearestInteract(){
  var best=null,bestD=4.2;
  function consider(d,label,action){
    if(d<bestD){bestD=d;best={label:label,action:action};}
  }
  chests.forEach(function(ch){
    if(ch.opened)return;
    consider(Math.hypot(ch.x-playerPos.x,ch.z-playerPos.z)+Math.abs(ch.y-(playerPos.y-1.68))*0.6,
      "[E] Open "+ch.rarity+" chest",function(){openChest(ch);});
  });
  portals.forEach(function(pt){
    consider(Math.hypot(pt.x-playerPos.x,pt.z-playerPos.z)+Math.abs(pt.y-(playerPos.y-1.68))*0.6,
      "[E] "+pt.label,function(){
        burst(playerPos,0xb388ff,30,5,3);
        playerPos.set(pt.tx,pt.ty+1.68,pt.tz);
        playerVel.set(0,0,0);velY=0;
        beep(660,0.3,"sine",0.1,660);
        burst(playerPos,0xb388ff,30,5,3);
        if(pt.ty>30){stats.sky=true;achieve("sky","Reached Sky City");}
      });
  });
  ziplines.forEach(function(zl){
    consider(Math.hypot(zl.ax-playerPos.x,zl.az-playerPos.z)+Math.abs(zl.ay-playerPos.y)*0.5,
      "[E] Zipline to Sky City",function(){zipState={from:new THREE.Vector3(zl.ax,zl.ay,zl.az),to:new THREE.Vector3(zl.bx,zl.by,zl.bz),t:0};});
    consider(Math.hypot(zl.bx-playerPos.x,zl.bz-playerPos.z)+Math.abs(zl.by-playerPos.y)*0.5,
      "[E] Zipline to island",function(){zipState={from:new THREE.Vector3(zl.bx,zl.by,zl.bz),to:new THREE.Vector3(zl.ax,zl.ay,zl.az),t:0};});
  });
  npcs.forEach(function(npc){
    consider(Math.hypot(npc.ch.group.position.x-playerPos.x,npc.ch.group.position.z-playerPos.z),
      "[E] Talk to "+npc.name,function(){
        stats.talked++;
        addChat(npc.name,NPC_LINES[Math.floor(Math.random()*NPC_LINES.length)]);
        if(stats.talked>=3)achieve("social","Village Friend");
      });
  });
  if(supplyDrop&&supplyDrop.landed){
    consider(Math.hypot(supplyDrop.group.position.x-playerPos.x,supplyDrop.group.position.z-playerPos.z),
      "[E] Loot supply drop",function(){
        reserve+=90;hp=Math.min(maxHp,hp+50);inventory.iron+=4;inventory.gold+=2;
        killfeed("Supply drop: +90 ammo, +50 HP, iron & gold");
        burst(supplyDrop.group.position,0x5ce1e6,36,6,4);
        scene.remove(supplyDrop.group);supplyDrop=null;
        updateInventory();updateHUD();
      });
  }
  return best;
}
function openChest(ch){sfxChest();
  ch.opened=true;ch.respawn=90;stats.chests++;
  var mult={common:1,rare:2,epic:3,legendary:5}[ch.rarity]||1;
  reserve+=30*mult;score+=40*mult;
  inventory.gold+=mult;inventory.iron+=mult*2;
  if(mult>=3)inventory.diamond+=1;
  if(mult>=2)hp=Math.min(maxHp,hp+30);
  burst(new THREE.Vector3(ch.x,ch.y+0.8,ch.z),0xffd93d,34,5.5,3.5);
  killfeed(ch.rarity.toUpperCase()+" chest: +"+(30*mult)+" ammo, gold & iron");
  beep(880,0.18,"square",0.07,440);
  if(stats.chests>=1)achieve("chest1","Treasure Hunter");
  ch.group.rotation.x=-0.5;
  updateInventory();updateHUD();
}
function interact(){
  var near=nearestInteract();
  if(near)near.action();
}
/* ---- weather, moon, stars, fireflies, ambient life ---- */
var rainState={active:false,timer:70,points:null};
(function makeRain(){
  var N=lowEnd?500:1100,pos=new Float32Array(N*3);
  for(var i=0;i<N;i++){pos[i*3]=rand(-45,45);pos[i*3+1]=rand(0,34);pos[i*3+2]=rand(-45,45);}
  var geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
  rainState.points=new THREE.Points(geo,new THREE.PointsMaterial({color:0x9fd8ff,size:0.14,transparent:true,opacity:0.65}));
  rainState.points.frustumCulled=false;rainState.points.visible=false;scene.add(rainState.points);
})();
var starPoints=(function(){
  var N=700,pos=new Float32Array(N*3);
  for(var i=0;i<N;i++){
    var th=rand(0,6.283),ph=rand(0.08,1.35),r=330;
    pos[i*3]=Math.cos(th)*Math.cos(ph)*r;pos[i*3+1]=Math.sin(ph)*r;pos[i*3+2]=Math.sin(th)*Math.cos(ph)*r;
  }
  var geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
  var pts=new THREE.Points(geo,new THREE.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,transparent:true,opacity:0,fog:false}));
  pts.frustumCulled=false;scene.add(pts);return pts;
})();
var moonSprite=(function(){
  var cv=document.createElement("canvas");cv.width=cv.height=96;
  var ctx=cv.getContext("2d");
  ctx.fillStyle="#eef2f8";ctx.beginPath();ctx.arc(48,48,30,0,6.283);ctx.fill();
  ctx.fillStyle="rgba(160,175,195,.7)";
  [[38,40,7],[58,56,9],[50,34,5]].forEach(function(cr){ctx.beginPath();ctx.arc(cr[0],cr[1],cr[2],0,6.283);ctx.fill();});
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true,opacity:0,fog:false,depthWrite:false}));
  sp.scale.set(30,30,1);scene.add(sp);return sp;
})();
var fireflies=(function(){
  var N=130,pos=new Float32Array(N*3);
  for(var i=0;i<N;i++){pos[i*3]=rand(-50,50);pos[i*3+1]=rand(0.6,4.5);pos[i*3+2]=rand(-40,55);}
  var geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
  var pts=new THREE.Points(geo,new THREE.PointsMaterial({color:0xd8ff8a,size:0.22,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));
  pts.frustumCulled=false;scene.add(pts);return pts;
})();
var birds=[],butterflies=[];
(function makeCritters(){
  for(var i=0;i<9;i++){
    var g=new THREE.Group();
    var wingMat=new THREE.MeshBasicMaterial({color:0x2c3e50,side:THREE.DoubleSide});
    var wl=sMesh(new THREE.PlaneGeometry(1.15,0.34),wingMat,-0.58,0,0,g);
    var wr=sMesh(new THREE.PlaneGeometry(1.15,0.34),wingMat,0.58,0,0,g);
    wl.castShadow=wr.castShadow=false;
    scene.add(g);
    birds.push({group:g,wl:wl,wr:wr,ang:rand(0,6.28),r:rand(42,78),h:rand(30,46),speed:rand(0.05,0.1),phase:rand(0,6)});
  }
  for(var j=0;j<12;j++){
    var bg=new THREE.Group();
    var bMat=new THREE.MeshBasicMaterial({color:[0xff8ac2,0xffd93d,0x8ab6ff,0xff8a5c][j%4],side:THREE.DoubleSide});
    var bwl=sMesh(new THREE.PlaneGeometry(0.3,0.22),bMat,-0.15,0,0,bg);
    var bwr=sMesh(new THREE.PlaneGeometry(0.3,0.22),bMat,0.15,0,0,bg);
    bwl.castShadow=bwr.castShadow=false;
    var bx=rand(-24,30),bz=rand(-8,36);
    bg.position.set(bx,heightAt(bx,bz)+1.3,bz);
    scene.add(bg);
    butterflies.push({group:bg,wl:bwl,wr:bwr,cx:bx,cz:bz,phase:rand(0,6)});
  }
})();
var smokePuffs=[];
(function makeSmoke(){
  for(var i=0;i<26;i++){
    var sp=new THREE.Sprite(new THREE.SpriteMaterial({color:0xffffff,transparent:true,opacity:0.3,depthWrite:false}));
    sp.scale.set(1,1,1);scene.add(sp);
    smokePuffs.push({sprite:sp,t:Math.random(),house:houseSpots[i%houseSpots.length]});
  }
})();
var shoreFoam=(function(){
  var ring=sMesh(new THREE.TorusGeometry(1,0.035,6,60),
    new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.4,depthWrite:false}),LAKE.x,0.5,LAKE.z);
  ring.rotation.x=Math.PI/2;ring.scale.set(LAKE.rx+2.5,LAKE.rz+2.5,1);ring.castShadow=false;
  return ring;
})();
/* ---- quality tiers + gamepad ---- */
var qualityTier=softwareGL?"Low":(isTouch?"Medium":((navigator.deviceMemory&&navigator.deviceMemory>=8)?"Ultra":"High"));
function applyQuality(){
  var cfg={
    Ultra:{pr:Math.min(window.devicePixelRatio||1,2),bloom:true,shadow:2048},
    High:{pr:Math.min(window.devicePixelRatio||1,1.6),bloom:true,shadow:2048},
    Medium:{pr:1.25,bloom:false,shadow:1024},
    Low:{pr:0.85,bloom:false,shadow:512}
  }[qualityTier];
  pixelRatioCap=cfg.pr;
  renderer.setPixelRatio(cfg.pr);
  if(composer&&composer.setPixelRatio)composer.setPixelRatio(cfg.pr);
  bloomOn=cfg.bloom&&!!composer;
  if(sun.shadow.mapSize.x!==cfg.shadow){
    sun.shadow.mapSize.set(cfg.shadow,cfg.shadow);
    if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}
  }
  document.getElementById("qualityBtn").textContent="QUALITY: "+qualityTier.toUpperCase();
  onResize();
}
var gamepadPrev={};
function pollGamepad(dt){
  if(!playing||!navigator.getGamepads)return;
  var pads=navigator.getGamepads(),pad=null;
  for(var i=0;i<pads.length;i++)if(pads[i]&&pads[i].connected){pad=pads[i];break;}
  if(!pad)return;
  var dead2=function(v){return Math.abs(v)<0.16?0:v;};
  joyVec.x=dead2(pad.axes[0]||0);joyVec.y=dead2(pad.axes[1]||0);
  targetYaw-=dead2(pad.axes[2]||0)*dt*2.6;
  targetPitch=clamp(targetPitch-dead2(pad.axes[3]||0)*dt*2.2,-1.45,1.45);
  function btn(idx,name,fn){
    var down=!!(pad.buttons[idx]&&pad.buttons[idx].pressed);
    if(down&&!gamepadPrev[name])fn();
    gamepadPrev[name]=down;
    return down;
  }
  firing=!!(pad.buttons[7]&&pad.buttons[7].pressed);
  ads=!!(pad.buttons[6]&&pad.buttons[6].pressed);
  btn(0,"jump",jump);
  btn(2,"reload",startReload);
  btn(3,"interact",interact);
  btn(1,"melee",melee);
  btn(5,"grapple",fireGrapple);
}
/* ---- expansion update ---- */
var expTimer=0,stepDustTimer=0,poiTimer=0;
function updateExpansion(dt){
  /* grapple */
  if(grappleT>0&&grappleAnchor){
    grappleT-=dt;
    var to=grappleAnchor.clone().sub(playerPos),d=to.length();
    if(d>2.2){
      playerVel.addScaledVector(to.normalize(),46*dt);
      velY+=26*dt;grounded=false;
    }else grappleT=0;
    var posAttr=grappleLine.geometry.attributes.position;
    posAttr.setXYZ(0,playerPos.x,playerPos.y-0.25,playerPos.z);
    posAttr.setXYZ(1,grappleAnchor.x,grappleAnchor.y,grappleAnchor.z);
    posAttr.needsUpdate=true;
    if(grappleT<=0)grappleLine.visible=false;
  }
  /* zipline ride */
  if(zipState){
    zipState.t+=dt/zipState.from.distanceTo(zipState.to)*17;
    var t=Math.min(1,zipState.t);
    var p=zipState.from.clone().lerp(zipState.to,t);
    p.y-=Math.sin(t*Math.PI)*2.2+1.55;
    playerPos.copy(p);playerVel.set(0,0,0);velY=0;grounded=false;
    if(t>=1){zipState=null;velY=1.5;if(playerPos.y>30){stats.sky=true;achieve("sky","Reached Sky City");}}
  }
  /* jump pads */
  jumpPads.forEach(function(pd){
    if(Math.hypot(pd.x-playerPos.x,pd.z-playerPos.z)<1.7&&Math.abs((playerPos.y-1.68)-pd.y)<1.2&&velY<=1){
      velY=31;grounded=false;
      burst(playerPos,0x7ee787,18,4,3);beep(520,0.25,"sine",0.1,520);
      killfeed("Jump pad!");
    }
  });
  if(playerPos.y>SKY_Y-2&&Math.hypot(playerPos.x-SKY.x,playerPos.z-SKY.z)<20&&!stats.sky){
    stats.sky=true;achieve("sky","Reached Sky City");
  }
  /* chests respawn + glow pulse */
  chests.forEach(function(ch){
    if(ch.opened){ch.respawn-=dt;if(ch.respawn<=0){ch.opened=false;ch.group.rotation.x=0;}}
    var gs=ch.opened?0.4:1+Math.sin(nowT*3+ch.x)*0.35;ch.glow.scale.set(gs,gs,gs);
  });
  portals.forEach(function(pt,i){
    pt.ring.rotation.z+=dt*1.6;
    pt.group.rotation.y=Math.atan2(playerPos.x-pt.x,playerPos.z-pt.z);
    if(Math.random()<dt*2)burst(new THREE.Vector3(pt.x,pt.y+1.6,pt.z),0xb388ff,2,1.2,1.6);
  });
  flags.forEach(function(f){
    if(f.waterfall){f.mesh.material.opacity=0.26+Math.sin(nowT*2.4+f.phase)*0.09;return;}
    f.mesh.rotation.y=Math.sin(nowT*3.2+f.phase)*0.42;
    f.mesh.rotation.z=Math.sin(nowT*4.1+f.phase)*0.1;
  });
  if(window.__windmill)window.__windmill.rotation.z+=dt*0.85;
  /* NPC + animal wander (jointed leg swing blend) */
  npcs.forEach(function(npc){
    var pos=npc.ch.group.position;
    var toWp=new THREE.Vector3(npc.wp.x-pos.x,0,npc.wp.z-pos.z);
    if(toWp.length()<1.6){npc.wp.set(rand(-4,18),0,rand(-14,10));animateCharacter(npc.ch,npc.phase,0,false,nowT);}
    else{
      toWp.normalize();
      pos.x+=toWp.x*npc.speed*dt;pos.z+=toWp.z*npc.speed*dt;
      npc.ch.group.rotation.y=Math.atan2(toWp.x,toWp.z);
      npc.phase+=dt*6;
      animateCharacter(npc.ch,npc.phase,1,false,nowT);
    }
    pos.y=heightAt(pos.x,pos.z)+Math.abs(Math.sin(npc.phase))*0.04;
  });
  animals.forEach(function(an){
    var pos=an.group.position;
    var flee=Math.hypot(playerPos.x-pos.x,playerPos.z-pos.z)<4.5;
    var dir;
    if(flee)dir=new THREE.Vector3(pos.x-playerPos.x,0,pos.z-playerPos.z).normalize();
    else{
      var toWp=new THREE.Vector3(an.wp.x-pos.x,0,an.wp.z-pos.z);
      if(toWp.length()<1.8)an.wp.set(clamp(pos.x+rand(-16,16),-60,60),0,clamp(pos.z+rand(-16,16),-30,60));
      dir=toWp.normalize();
    }
    var sp=an.speed*(flee?2.1:1);
    pos.x+=dir.x*sp*dt;pos.z+=dir.z*sp*dt;
    an.group.rotation.y=Math.atan2(dir.x,dir.z);
    an.phase+=dt*sp*4.4;
    an.legs.forEach(function(leg,li){leg.rotation.x=Math.sin(an.phase+(li%2?Math.PI:0))*0.55;});
    if(an.tail)an.tail.rotation.y=Math.sin(nowT*6+an.phase)*0.5;
    if(an.head)an.head.position.y=1.05+Math.sin(an.phase*2)*0.035;
    pos.y=heightAt(pos.x,pos.z)+Math.abs(Math.sin(an.phase))*0.05;
  });
  /* bosses + fireballs + shockwaves */
  if(!(typeof mp!=="undefined"&&mp&&mp.role==="guest"))bots.forEach(function(bot){if(bot.isBoss&&bot.alive)bossAbility(bot,dt);});
  if(!bots.some(function(b){return b.isBoss&&!b.mini&&b.alive;}))$("bossBar").style.display="none";
  fireballs=fireballs.filter(function(fb){
    fb.life-=dt;fb.mesh.position.addScaledVector(fb.vel,dt);
    if(Math.random()<0.8)burst(fb.mesh.position,0xff8a3c,2,1.2,0.6);
    var hitP=fb.mesh.position.distanceTo(playerPos)<1.5;
    var hitG=fb.mesh.position.y<supportHeight(fb.mesh.position.x,fb.mesh.position.z,fb.mesh.position.y)+0.3;
    if(hitP){damagePlayer(16);burst(fb.mesh.position,0xff6a00,26,6,3);noiseBurst(0.25,0.25,500);}
    if(hitP||hitG||fb.life<=0){scene.remove(fb.mesh);return false;}
    return true;
  });
  shockwaves=shockwaves.filter(function(sw){
    sw.r+=dt*13;
    sw.mesh.scale.set(sw.r,sw.r,1);
    sw.mesh.material.opacity=Math.max(0,0.9-sw.r*0.055);
    var d=Math.hypot(playerPos.x-sw.mesh.position.x,playerPos.z-sw.mesh.position.z);
    if(!sw.hit&&Math.abs(d-sw.r)<1.1&&grounded&&Math.abs(playerPos.y-1.68-sw.mesh.position.y)<2.4){
      sw.hit=true;damagePlayer(14);velY=6;grounded=false;
    }
    if(sw.r>17){scene.remove(sw.mesh);return false;}
    return true;
  });
  /* supply drops */
  supplyTimer-=dt;
  if(supplyTimer<=0&&!supplyDrop){
    supplyTimer=rand(70,100);
    var sx=clamp(playerPos.x+rand(-34,34),-70,70),sz=clamp(playerPos.z+rand(-34,34),-70,70);
    var g=new THREE.Group();g.position.set(sx,heightAt(sx,sz)+42,sz);
    sBox(1.5,1.2,1.5,new THREE.MeshStandardMaterial({color:0x2471a3,roughness:0.6}),0,0,0,g);
    var chute=sSphere(1.9,new THREE.MeshStandardMaterial({color:0xff8a3c,roughness:0.85,side:THREE.DoubleSide}),0,2.1,0,g);
    chute.scale.y=0.45;
    var beacon=sMesh(new THREE.CylinderGeometry(0.5,0.9,46,10,1,true),
      new THREE.MeshBasicMaterial({color:0x5ce1e6,transparent:true,opacity:0.2,side:THREE.DoubleSide,depthWrite:false}),0,20,0,g);
    beacon.castShadow=false;
    scene.add(g);
    supplyDrop={group:g,landed:false,beacon:beacon};
    sysChat("Supply drop inbound — look for the cyan beacon!");
    killfeed("Supply drop inbound");
  }
  if(supplyDrop&&!supplyDrop.landed){
    supplyDrop.group.position.y-=dt*3.4;
    supplyDrop.group.rotation.y+=dt*0.4;
    var gy=heightAt(supplyDrop.group.position.x,supplyDrop.group.position.z)+0.65;
    if(supplyDrop.group.position.y<=gy){
      supplyDrop.group.position.y=gy;supplyDrop.landed=true;
      burst(supplyDrop.group.position,0x5ce1e6,24,5,3);
    }
  }
  /* weather */
  rainState.timer-=dt;
  if(rainState.timer<=0){
    rainState.active=!rainState.active&&Math.random()<0.75;
    rainState.timer=rainState.active?rand(20,34):rand(55,95);
    rainState.points.visible=rainState.active;
    if(rainState.active)sysChat("Rain rolling over Aether Valley.");
  }
  if(rainState.active){
    rainState.points.position.set(playerPos.x,playerPos.y-2,playerPos.z);
    var rp=rainState.points.geometry.attributes.position;
    for(var ri=0;ri<rp.count;ri+=3){
      var ry=rp.getY(ri)-dt*26;
      if(ry<0)ry=34;
      rp.setY(ri,ry);
    }
    rp.needsUpdate=true;
    if(Math.random()<dt*7){
      var sx2=playerPos.x+rand(-9,9),sz2=playerPos.z+rand(-9,9);
      burst(new THREE.Vector3(sx2,heightAt(sx2,sz2)+0.15,sz2),0x9fd8ff,3,1.4,1.2);
    }
  }
  /* ambient life */
  birds.forEach(function(b){
    b.ang+=dt*b.speed;
    b.group.position.set(Math.cos(b.ang)*b.r,b.h+Math.sin(nowT+b.phase)*1.6,Math.sin(b.ang)*b.r-8);
    b.group.rotation.y=-b.ang;
    var flap=Math.sin(nowT*9+b.phase)*0.65;
    b.wl.rotation.z=flap;b.wr.rotation.z=-flap;
  });
  butterflies.forEach(function(b){
    b.group.position.set(
      b.cx+Math.sin(nowT*0.5+b.phase)*3.4,
      heightAt(b.cx,b.cz)+1.25+Math.sin(nowT*2.3+b.phase)*0.4,
      b.cz+Math.cos(nowT*0.42+b.phase)*3.4);
    var flap=Math.sin(nowT*16+b.phase)*0.95;
    b.wl.rotation.y=flap;b.wr.rotation.y=-flap;
  });
  smokePuffs.forEach(function(sp){
    sp.t+=dt*0.14;if(sp.t>1)sp.t=0;
    var hx=sp.house[0]+1.8,hz=sp.house[1]-1.1;
    sp.sprite.position.set(hx+sp.t*2.4,heightAt(hx,hz)+5.9+sp.t*5,hz+sp.t*0.8);
    var sc=0.7+sp.t*2.6;sp.sprite.scale.set(sc,sc,1);
    sp.sprite.material.opacity=0.32*(1-sp.t);
  });
  shoreFoam.material.opacity=0.3+Math.sin(nowT*1.8)*0.14;
  var foamScale=1+Math.sin(nowT*1.8)*0.012;
  shoreFoam.scale.set((LAKE.rx+2.5)*foamScale,(LAKE.rz+2.5)*foamScale,1);
  if(Math.random()<dt*0.7){
    var lt=treeData[Math.floor(Math.random()*treeData.length)];
    if(lt&&lt.alive)burst(new THREE.Vector3(lt.x,lt.y+3.6*lt.sc,lt.z),0x7ab648,2,0.8,-0.4);
  }
  /* footstep dust */
  stepDustTimer-=dt;
  if(grounded&&playerVel.length()>3.4&&stepDustTimer<=0){
    stepDustTimer=0.24;
    burst(new THREE.Vector3(playerPos.x,playerPos.y-1.6,playerPos.z),0xcbb98a,2,0.9,0.7);
  }
  /* POI name toast + prompt + quest */
  poiTimer-=dt;
  if(poiTimer<=0){
    poiTimer=0.5;
    POIS.forEach(function(poi){
      var d=Math.hypot(poi.x-playerPos.x,poi.z-playerPos.z);
      var dy=Math.abs((poi.y||0)-(playerPos.y-1.68));
      if(d<15&&dy<16&&nowT-poi.lastShown>45){
        poi.lastShown=nowT;toast("Location",poi.name);
      }
    });
    var near=nearestInteract();
    var prompt=$("prompt");
    if(near&&!craftOpen){prompt.textContent=near.label;prompt.style.display="block";}
    else prompt.style.display="none";
  }
  updateQuest(dt);
  pollGamepad(dt);
}
updateInventory();

