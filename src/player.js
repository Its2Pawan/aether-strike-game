/* Aether Strike — src/player.js
   First-person hands+rifle viewmodel, particles, game state
   Split from the original single-file build; concatenated in order by vite.config.js
   (shared game scope preserved). See README 'Architecture'. */
/* ---------- first-person view-model: detailed hands + rifle, visible from spawn ---------- */
gunGroup=new THREE.Group();
var muzzleFlash,muzzleLight,gunParts={},vmMats={};
(function buildGun(){
  var metal=new THREE.MeshStandardMaterial({color:0x39424d,roughness:0.42,metalness:0.6,emissive:0x11161c,emissiveIntensity:0.55});
  var dark=new THREE.MeshStandardMaterial({color:0x272d35,roughness:0.58,metalness:0.4,emissive:0x0b0e12,emissiveIntensity:0.55});
  var wood=new THREE.MeshStandardMaterial({color:0xa06a3a,roughness:0.82,emissive:0x2a1808,emissiveIntensity:0.5});
  var accent=new THREE.MeshStandardMaterial({color:0xffb62e,roughness:0.45,metalness:0.35});
  vmMats.skin=new THREE.MeshStandardMaterial({color:0xe0ac69,roughness:0.62,emissive:0x3a2410,emissiveIntensity:0.45});
  vmMats.sleeve=new THREE.MeshStandardMaterial({color:0x3d6b35,roughness:0.85,emissive:0x12240f,emissiveIntensity:0.5});
  vmMats.sleeveD=new THREE.MeshStandardMaterial({color:0x2c4f27,roughness:0.85});
  vmMats.glove=new THREE.MeshStandardMaterial({color:0x454f5a,roughness:0.55,emissive:0x141a20,emissiveIntensity:0.5});
  vmMats.gloveAccent=new THREE.MeshStandardMaterial({color:0xffb62e,roughness:0.5});
  function gb(w,h,d,mat,x,y,z,rx,parent){
    var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
    m.position.set(x,y,z); if(rx)m.rotation.x=rx; (parent||gunGroup).add(m); return m;
  }
  function gs(r,mat,x,y,z,parent,sx,sy,sz){
    var m=new THREE.Mesh(new THREE.SphereGeometry(r,14,11),mat);
    m.position.set(x,y,z); m.scale.set(sx||1,sy||1,sz||1); (parent||gunGroup).add(m); return m;
  }
  function gcyl(r1,r2,len,mat,x,y,z,parent,seg){
    var m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,len,seg||12),mat);
    m.position.set(x,y,z); (parent||gunGroup).add(m); return m;
  }
  /* capsule limb/finger between two points */
  function limb(ax,ay,az,bx,by,bz,r,mat,parent){
    var a=new THREE.Vector3(ax,ay,az),b=new THREE.Vector3(bx,by,bz);
    var dir=b.clone().sub(a),len=Math.max(0.01,dir.length()-r*0.6);
    var m=new THREE.Mesh(new THREE.CapsuleGeometry(r,len,4,10),mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
    (parent||gunGroup).add(m); return m;
  }

  /* ===== detailed rifle ===== */
  gb(0.09,0.13,0.62,metal,0,0,-0.08);                       /* receiver */
  gb(0.096,0.05,0.3,dark,0,-0.055,0.02);                    /* lower receiver */
  gb(0.05,0.028,0.56,dark,0,0.082,-0.2);                    /* top rail */
  for(var ri=0;ri<7;ri++)gb(0.058,0.02,0.028,metal,0,0.1,-0.44+ri*0.085);
  gb(0.012,0.045,0.11,dark,0.048,0.015,-0.02);              /* ejection port */
  gunParts.bolt=gb(0.03,0.035,0.07,accent,0.055,0.015,0.06);
  gb(0.07,0.03,0.05,dark,0,0.05,0.27);                      /* charging handle */
  [-0.2,0.12].forEach(function(sz){                          /* receiver pins */
    var pin=gcyl(0.011,0.011,0.1,accent,0,-0.01,sz);pin.rotation.z=Math.PI/2;
  });
  /* handguard with rails, vents, amber stripe */
  gb(0.078,0.098,0.38,wood,0,-0.005,-0.53);
  gb(0.084,0.03,0.36,dark,0,0.055,-0.53);
  [-0.042,0.042].forEach(function(sx){
    gb(0.012,0.035,0.34,dark,sx,-0.01,-0.53);
    gb(0.014,0.014,0.3,accent,sx,0.032,-0.53);
    for(var vi=0;vi<4;vi++)gs(0.011,dark,sx*1.02,-0.028,-0.66+vi*0.09);
  });
  var barrel=gcyl(0.017,0.017,0.34,dark,0,0.02,-0.87);barrel.rotation.x=Math.PI/2;
  var brake=gcyl(0.032,0.032,0.13,metal,0,0.02,-1.06);brake.rotation.x=Math.PI/2;
  for(var bi=0;bi<3;bi++)gb(0.07,0.02,0.018,dark,0,0.045,-1.1+bi*0.04);
  gb(0.018,0.075,0.018,dark,0,0.1,-0.74);                   /* front sight post */
  var fsRing=new THREE.Mesh(new THREE.TorusGeometry(0.032,0.008,7,16),dark);
  fsRing.position.set(0,0.145,-0.74);gunGroup.add(fsRing);
  /* red-dot optic aligned for ADS */
  gb(0.045,0.05,0.07,dark,0,0.1,-0.04);
  var optic=gcyl(0.03,0.03,0.17,metal,0,0.145,-0.04);optic.rotation.x=Math.PI/2;
  var lensF=gcyl(0.031,0.031,0.012,
    new THREE.MeshStandardMaterial({color:0x1fb6c9,emissive:0x0e7d8f,emissiveIntensity:1.4,roughness:0.2}),
    0,0.145,-0.14);lensF.rotation.x=Math.PI/2;
  var lensR=gcyl(0.023,0.023,0.01,
    new THREE.MeshStandardMaterial({color:0xff3344,emissive:0xff2233,emissiveIntensity:0.55,roughness:0.2}),
    0,0.145,0.05);lensR.rotation.x=Math.PI/2;
  gcyl(0.02,0.02,0.035,dark,0,0.195,-0.04);                 /* elevation turret */
  var wind=gcyl(0.018,0.018,0.035,dark,0.05,0.145,-0.04);wind.rotation.z=Math.PI/2;
  /* curved magazine (animated on reload) */
  var magGroup=new THREE.Group();magGroup.position.set(0,-0.075,-0.17);gunGroup.add(magGroup);
  gb(0.062,0.13,0.095,dark,0,-0.05,0,0.1,magGroup);
  gb(0.058,0.12,0.09,metal,0,-0.145,-0.025,0.3,magGroup);
  gb(0.07,0.035,0.115,accent,0,-0.21,-0.055,0.3,magGroup); /* baseplate */
  for(var mi=0;mi<3;mi++)gb(0.066,0.016,0.1,dark,0,-0.06-mi*0.055,-0.008-mi*0.02,0.18,magGroup);
  gunParts.mag=magGroup;gunParts.magBaseY=-0.075;
  /* grip + trigger */
  gb(0.07,0.19,0.085,wood,0,-0.155,0.1,0.42);
  gb(0.076,0.03,0.095,dark,0,-0.245,0.145,0.42);
  var tGuard=new THREE.Mesh(new THREE.TorusGeometry(0.052,0.011,7,16,Math.PI),dark);
  tGuard.position.set(0,-0.085,-0.015);tGuard.rotation.y=Math.PI/2;tGuard.rotation.z=Math.PI;
  gunGroup.add(tGuard);
  gb(0.016,0.055,0.02,dark,0,-0.085,0.005,0.3);             /* trigger */
  /* stock with cheek rest + butt pad */
  gb(0.07,0.085,0.26,wood,0,-0.03,0.33);
  gb(0.076,0.035,0.18,dark,0,0.025,0.34);
  gb(0.075,0.13,0.04,dark,0,-0.045,0.475);
  gb(0.02,0.02,0.24,accent,0.042,-0.05,0.35);
  /* sling sagging under the rifle */
  limb(0,-0.07,-0.62,0.01,-0.24,-0.28,0.011,vmMats.sleeveD);
  limb(0.01,-0.24,-0.28,0,-0.09,0.3,0.011,vmMats.sleeveD);

  /* ===== RIGHT hand on grip + forearm + sleeve ===== */
  var armR=new THREE.Group();gunGroup.add(armR);gunParts.armR=armR;
  limb(0.36,-0.5,0.46,0.16,-0.32,0.3,0.066,vmMats.sleeve,armR);       /* sleeve */
  limb(0.16,-0.32,0.3,0.055,-0.215,0.185,0.052,vmMats.sleeveD,armR);  /* forearm */
  var cuffR=gcyl(0.058,0.062,0.07,vmMats.glove,0.075,-0.24,0.215,armR);
  cuffR.rotation.set(0.9,0,-0.7);
  gs(0.045,vmMats.gloveAccent,0.2,-0.36,0.33,armR,1,0.55,1);         /* sleeve patch */
  var palmR=gs(0.062,vmMats.glove,0.018,-0.165,0.125,armR,0.95,1.25,1.05);
  palmR.rotation.x=0.42;
  gs(0.05,vmMats.glove,0.03,-0.11,0.09,armR,1,0.8,1);                /* knuckle pad */
  for(var fi=0;fi<4;fi++){                                            /* fingers wrap grip front */
    var fy=-0.105-fi*0.037,fz=0.062+fi*0.016;
    limb(0.052,fy,fz,-0.03,fy-0.008,fz-0.012,0.0165-fi*0.0012,vmMats.glove,armR);
    limb(-0.03,fy-0.008,fz-0.012,-0.052,fy-0.02,fz+0.028,0.0145-fi*0.0012,vmMats.skin,armR);
    gs(0.017,vmMats.gloveAccent,0.048,fy+0.012,fz,armR,0.8,0.55,0.8);
  }
  limb(-0.045,-0.1,0.13,-0.02,-0.055,0.045,0.017,vmMats.skin,armR);   /* thumb */
  limb(0.035,-0.085,0.055,0.008,-0.078,0.012,0.0135,vmMats.skin,armR);/* trigger finger */

  /* ===== LEFT arm + hand under handguard (moves for reload / pet gesture) ===== */
  var armL=new THREE.Group();gunGroup.add(armL);gunParts.armL=armL;
  limb(-0.44,-0.52,0.34,-0.2,-0.34,-0.05,0.064,vmMats.sleeve,armL);   /* sleeve */
  limb(-0.2,-0.34,-0.05,-0.045,-0.145,-0.4,0.05,vmMats.sleeveD,armL); /* forearm */
  var cuffL=gcyl(0.056,0.06,0.07,vmMats.glove,-0.07,-0.185,-0.32,armL);
  cuffL.rotation.set(1.15,0,0.55);
  var watch=gb(0.055,0.02,0.07,dark,-0.085,-0.155,-0.3,0,armL);       /* wrist watch */
  watch.rotation.z=0.5;
  var watchFace=gb(0.04,0.012,0.05,
    new THREE.MeshStandardMaterial({color:0x5ce1e6,emissive:0x1fb6c9,emissiveIntensity:1.6}),
    -0.095,-0.142,-0.3,0,armL);watchFace.rotation.z=0.5;
  var palmL=gs(0.06,vmMats.glove,0,-0.095,-0.52,armL,1.05,0.72,1.5);
  for(var fj=0;fj<4;fj++){                                            /* fingers wrap handguard */
    var fz2=-0.405-fj*0.075;
    limb(0.045,-0.085,fz2,0.052,0.015,fz2,0.0155-fj*0.0008,vmMats.glove,armL);
    limb(0.052,0.015,fz2,0.018,0.052,fz2+0.004,0.0135-fj*0.0008,vmMats.skin,armL);
    gs(0.016,vmMats.gloveAccent,0.055,-0.03,fz2,armL,0.55,0.9,0.8);
  }
  limb(-0.045,-0.08,-0.44,-0.052,0.01,-0.5,0.016,vmMats.skin,armL);   /* thumb */
  /* pet-ability glow orb in left palm */
  gunParts.orb=gs(0.045,new THREE.MeshStandardMaterial({color:0xffb62e,emissive:0xff8a00,
    emissiveIntensity:2.4,transparent:true,opacity:0.9}),0,0.02,-0.52,armL);
  gunParts.orb.visible=false;

  gunGroup.traverse(function(o){o.castShadow=false;o.receiveShadow=false;});
  var cv=document.createElement("canvas");cv.width=cv.height=64;
  var ctx=cv.getContext("2d");var gr=ctx.createRadialGradient(32,32,2,32,32,32);
  gr.addColorStop(0,"rgba(255,255,220,1)");gr.addColorStop(0.4,"rgba(255,180,60,.9)");gr.addColorStop(1,"rgba(255,120,0,0)");
  ctx.fillStyle=gr;ctx.fillRect(0,0,64,64);
  muzzleFlash=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false}));
  muzzleFlash.scale.set(0.42,0.42,1); muzzleFlash.position.set(0,0.02,-1.18); muzzleFlash.visible=false;
  gunGroup.add(muzzleFlash);
  muzzleLight=new THREE.PointLight(0xffb62e,0,9); muzzleLight.position.set(0,0.05,-1.1); gunGroup.add(muzzleLight);
  var vmFill=new THREE.PointLight(0xfff2d8,0.85,2.6);
  vmFill.position.set(0.35,0.45,0.35);gunGroup.add(vmFill);
  gunGroup.scale.setScalar(0.72);
  gunGroup.position.set(0.19,-0.215,-0.64);
  gunGroup.visible=false;
  camera.add(gunGroup);
})();

/* ---------- particles & tracers ---------- */
var PMAX=700,pGeo=new THREE.BufferGeometry(),pPos=new Float32Array(PMAX*3),pCol=new Float32Array(PMAX*3),
    pVel=new Float32Array(PMAX*3),pLife=new Float32Array(PMAX),pIdx=0;
pGeo.setAttribute("position",new THREE.BufferAttribute(pPos,3));
pGeo.setAttribute("color",new THREE.BufferAttribute(pCol,3));
var pSprite=(function(){var cv=document.createElement("canvas");cv.width=cv.height=32;var c=cv.getContext("2d");
  var g=c.createRadialGradient(16,16,1,16,16,16);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(1,"rgba(255,255,255,0)");
  c.fillStyle=g;c.fillRect(0,0,32,32);return new THREE.CanvasTexture(cv);})();
var points=new THREE.Points(pGeo,new THREE.PointsMaterial({size:0.22,map:pSprite,vertexColors:true,transparent:true,depthWrite:false}));
points.frustumCulled=false; scene.add(points);
for(var pi=0;pi<PMAX;pi++){pPos[pi*3+1]=-100;}
var tmpColor=new THREE.Color();
function burst(pos,hex,n,speed,up){
  tmpColor.setHex(hex);
  for(var i=0;i<n;i++){
    var k=pIdx; pIdx=(pIdx+1)%PMAX;
    pPos[k*3]=pos.x;pPos[k*3+1]=pos.y;pPos[k*3+2]=pos.z;
    var th=rand(0,6.283),ph=rand(-1,1),sp=rand(0.3,1)*(speed||4);
    pVel[k*3]=Math.cos(th)*sp;pVel[k*3+1]=ph*sp+(up||2);pVel[k*3+2]=Math.sin(th)*sp;
    var v=rand(0.7,1.15);
    pCol[k*3]=tmpColor.r*v;pCol[k*3+1]=tmpColor.g*v;pCol[k*3+2]=tmpColor.b*v;
    pLife[k]=rand(0.35,0.85);
  }
}
function updateParticles(dt){
  for(var k=0;k<PMAX;k++){
    if(pLife[k]<=0)continue;
    pLife[k]-=dt;
    if(pLife[k]<=0){pPos[k*3+1]=-100;continue;}
    pVel[k*3+1]-=13*dt;
    pPos[k*3]+=pVel[k*3]*dt;pPos[k*3+1]+=pVel[k*3+1]*dt;pPos[k*3+2]+=pVel[k*3+2]*dt;
    var gy=heightAt(pPos[k*3],pPos[k*3+2])+0.08;
    if(pPos[k*3+1]<gy&&pVel[k*3+1]<0){pPos[k*3+1]=gy;pVel[k*3+1]*=-0.45;pVel[k*3]*=0.7;pVel[k*3+2]*=0.7;}
  }
  pGeo.attributes.position.needsUpdate=true;
  pGeo.attributes.color.needsUpdate=true;
}
var tracers=[];
(function(){
  for(var i=0;i<28;i++){
    var m=new THREE.Mesh(new THREE.BoxGeometry(0.03,0.03,1),
      new THREE.MeshBasicMaterial({color:0xffd97a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));
    m.visible=false;scene.add(m);tracers.push({mesh:m,life:0});
  }
})();
var tracerIdx=0;
function spawnTracer(a,b,hex){
  var t=tracers[tracerIdx];tracerIdx=(tracerIdx+1)%tracers.length;
  var len=a.distanceTo(b);
  t.mesh.position.copy(a).lerp(b,0.5);
  t.mesh.lookAt(b); t.mesh.scale.set(1,1,len);
  t.mesh.material.color.setHex(hex||0xffd97a);
  t.mesh.material.opacity=0.85; t.mesh.visible=true; t.life=0.07;
}
function updateTracers(dt){
  tracers.forEach(function(t){
    if(t.life<=0)return;
    t.life-=dt;
    t.mesh.material.opacity=Math.max(0,t.life/0.07)*0.85;
    if(t.life<=0)t.mesh.visible=false;
  });
}

/* ---------- game state ---------- */
var $=function(id){return document.getElementById(id);};
var started=false,playing=false,chatOpen=false,dead=false,deadTimer=0;
var playerPos=new THREE.Vector3(0,heightAt(0,20)+1.68,20);
var playerVel=new THREE.Vector3(),velY=0,grounded=true;
var yaw=0,pitch=0,targetYaw=0,targetPitch=0,recoilPitch=0;
var hp=100,maxHp=100,stamina=100,maxStamina=100,speedMult=1,exhausted=false,lastHurtAt=-99;
var mag=WEAPON.magSize,reserve=150,reloading=0,firing=false,ads=false,adsBlend=0,nextShotAt=0;
var score=0,kills=0,wave=1,bots=[],hitMeshes=[],loot=[],waveState="active",waveTimer=0,botNetSeq=0;
var trauma=0,hitstop=0,streakCount=0,streakLastAt=-99,lowHpWarned=false,bobPhase=0,landDip=0,landVel=0,lean=0,swayX=0,swayY=0,meleeTimer=0,gunKick=0,sprintBlend=0,petGestureTimer=0;
var nowT=0,dayT=0.30,chatTimer=14,minimapTimer=0,fpsTimer=0,fpsFrames=0;
var keys={},joyVec={x:0,y:0};
var BOT_NAMES=["Rogue-7","Blocky","PixelPunk","CubeKing","NoScopeNed","VoxelVex","Brick","Glitch","Chunk","RamboCube","SniperSam","Turbo","DirtBag","EnderEd","Crafty"];
var BOT_LINES=["pushing the village, cover me","who left the lake unguarded lol","nice valley. shame if we took it","my aim is warming up…","spread out, don't bunch up","that rifle sounds close","fall back to the pines!","gg last wave, this one is ours","I can see the well from here","someone flank left"];
var BOT_REPLIES=["say that to my voxel face","lol ok","focus, human is talking","noted. still pushing","nice try","chat later, fight now"];

function addChat(name,text,cls){
  var log=$("chatLog"),d=document.createElement("div");
  if(cls)d.className=cls;
  var b=document.createElement("b");b.textContent=name+": ";
  d.appendChild(b);d.appendChild(document.createTextNode(text));
  log.appendChild(d);
  while(log.children.length>7)log.removeChild(log.firstChild);
}
function sysChat(text){addChat("SYSTEM",text,"sys");}
function banner(title,sub){
  $("bannerTitle").textContent=title;$("bannerSub").textContent=sub||"";
  var b=$("banner");b.style.opacity="1";
  setTimeout(function(){b.style.opacity="0";},2400);
}
function killfeed(text){
  var d=document.createElement("div");d.textContent=text;
  var kf=$("killfeed");kf.insertBefore(d,kf.firstChild);
  while(kf.children.length>5)kf.removeChild(kf.lastChild);
  setTimeout(function(){if(d.parentNode)d.parentNode.removeChild(d);},4200);
}
function updateHUD(){
  $("waveVal").textContent=wave;
  $("botsVal").textContent=bots.filter(function(b){return b.alive;}).length;
  $("scoreVal").textContent=score;
  $("killsVal").textContent=kills;
  $("hpVal").textContent=Math.ceil(Math.max(0,hp));
  var hf=$("hpFill");hf.style.width=clamp(hp/maxHp*100,0,100)+"%";hf.className=hp<32?"low":"";hf.id="hpFill";
  $("stFill").style.width=clamp(stamina/maxStamina*100,0,100)+"%";
  $("ammo").innerHTML=mag+"<small> / "+reserve+"</small>";
  $("reloadHint").textContent=reloading>0?"RELOADING…":(mag===0?(reserve>0?"PRESS R TO RELOAD":"NO AMMO — LOOT A BOT / MELEE [F]"):"");
}
function hitmarker(kill){
  var h=$("hitmarker");h.className="hud"+(kill?" kill":"");h.id="hitmarker";
  h.style.opacity="1";
  setTimeout(function(){h.style.opacity="0";},kill?220:110);
}

