/* Aether Strike — src/pet.js
   Monster pet, evolution
   Split from the original single-file build; concatenated in order by vite.config.js
   (shared game scope preserved). See README 'Architecture'. */
/* ================= MONSTER PET ================= */
var PET_TYPES={
  emberfox:{name:"Emberfox",element:"Fire",body:0xf07f2e,belly:0xffe3c2,accent:0xff4400,heal:1.1,ability:"Fire Breath"},
  aquapup:{name:"Aquapup",element:"Water",body:0x3d9bd6,belly:0xd6f2ff,accent:0x1fb6c9,heal:1.3,ability:"Water Shield"},
  leafkit:{name:"Leafkit",element:"Nature",body:0x5cb85c,belly:0xe4f5d0,accent:0x2e7d32,heal:2.2,ability:"Heal Burst"}
};
var pet={type:"emberfox",name:"Emberfox",level:1,xp:0,hp:60,maxHp:60,mode:"follow",
  stage:0,alive:true,reviveTimer:0,attackTimer:0,abilityCd:0,evoTimer:13*60,
  trial:null,group:null,legs:[],tail:null,head:null,phase:0,distAcc:0,lastPos:null};
function buildPetMesh(){
  if(pet.group)scene.remove(pet.group);
  var cfg=PET_TYPES[pet.type],g=new THREE.Group();
  var bodyMat=new THREE.MeshStandardMaterial({color:cfg.body,roughness:0.75});
  var bellyMat=new THREE.MeshStandardMaterial({color:cfg.belly,roughness:0.85});
  var accentMat=new THREE.MeshStandardMaterial({color:cfg.accent,emissive:cfg.accent,emissiveIntensity:pet.stage?1.1:0.55,roughness:0.4});
  var body=sSphere(0.42,bodyMat,0,0.52,0,g);body.scale.set(0.92,0.85,1.25);
  pet.bodyMesh=body;pet.eyes=[];pet.ears=[];
  /* back markings: soft spots + element stripe */
  [[-0.2,0.82,-0.18,0.13],[0.22,0.78,-0.34,0.1],[0,0.88,-0.42,0.12]].forEach(function(sp){
    var spot=sSphere(sp[3],accentMat,sp[0],sp[1],sp[2],g);spot.scale.set(1,0.45,1);spot.castShadow=false;
  });
  var belly=sSphere(0.34,bellyMat,0,0.44,0.14,g);belly.scale.set(0.8,0.72,1.1);
  var head=sSphere(0.34,bodyMat,0,0.88,0.52,g);head.scale.set(0.95,0.92,0.95);
  pet.head=head;
  var muzzle=sSphere(0.17,bellyMat,0,0.78,0.82,g);muzzle.scale.set(0.9,0.7,1.0);
  var noseP=sSphere(0.06,new THREE.MeshStandardMaterial({color:0x33222a,roughness:0.35}),0,0.85,0.97,g);
  noseP.scale.set(1.25,0.8,0.7);
  var mouthP=sMesh(new THREE.TorusGeometry(0.055,0.013,6,14,Math.PI),
    new THREE.MeshStandardMaterial({color:0x7a4030,roughness:0.6}),0,0.74,0.94,g);
  mouthP.rotation.z=Math.PI;mouthP.castShadow=false;
  [-0.14,0.14].forEach(function(ex){
    var ew=sSphere(0.082,new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.3}),ex,0.97,0.79,g);
    ew.scale.z=0.6;
    var irisP=sSphere(0.05,accentMat,ex,0.97,0.845,g);irisP.scale.z=0.5;
    sSphere(0.027,new THREE.MeshStandardMaterial({color:0x141414,roughness:0.25}),ex,0.97,0.87,g);
    var shine=sSphere(0.016,new THREE.MeshBasicMaterial({color:0xffffff}),ex+0.02,1.0,0.885,g);
    shine.castShadow=false;
    var cheekP=sSphere(0.055,new THREE.MeshStandardMaterial({color:0xffa8b8,roughness:0.85}),ex*1.75,0.82,0.76,g);
    cheekP.scale.set(1,0.65,0.4);cheekP.castShadow=false;
    var browP=sBox(0.09,0.02,0.02,bodyMat,ex,1.09,0.82,g);browP.rotation.z=ex>0?-0.25:0.25;browP.castShadow=false;
    pet.eyes.push(ew,irisP);
  });
  /* forehead gem + collar with bell + chest fluff */
  var gem=sCone(0.07,0.16,accentMat,0,1.16,0.72,g,6);gem.rotation.x=0.5;gem.castShadow=false;
  var collarP=sMesh(new THREE.TorusGeometry(0.3,0.045,8,22),
    new THREE.MeshStandardMaterial({color:0x8a2a3a,roughness:0.55}),0,0.66,0.42,g);
  collarP.rotation.x=Math.PI/2.35;
  sSphere(0.065,MAT.gold,0,0.48,0.66,g);
  for(var fi=0;fi<3;fi++){
    var fluff=sCone(0.11-fi*0.02,0.26,bellyMat,0,0.62-fi*0.14,0.5-fi*0.03,g,8);
    fluff.rotation.x=Math.PI;fluff.castShadow=false;
  }
  if(pet.type==="emberfox"){
    [-0.2,0.2].forEach(function(ex){
      var ear=sCone(0.15,0.46,bodyMat,ex,1.3,0.46,g,8);ear.rotation.z=ex>0?-0.25:0.25;
      var inner=sCone(0.08,0.28,new THREE.MeshStandardMaterial({color:0xffc2c2,roughness:0.8}),ex,1.3,0.52,g,8);
      inner.rotation.z=ex>0?-0.25:0.25;inner.castShadow=false;
      sCone(0.055,0.2,accentMat,ex*1.18,1.52,0.44,g,8).rotation.z=ex>0?-0.35:0.35;
      pet.ears.push(ear);
    });
  }else if(pet.type==="aquapup"){
    [-0.32,0.32].forEach(function(ex){
      var ear=sSphere(0.17,accentMat,ex,0.92,0.46,g);ear.scale.set(0.5,1.35,0.85);ear.rotation.z=ex>0?-0.3:0.3;
      var earIn=sSphere(0.1,bellyMat,ex*0.92,0.9,0.52,g);earIn.scale.set(0.4,1.1,0.6);earIn.castShadow=false;
      pet.ears.push(ear);
    });
    var fin=sCone(0.16,0.42,accentMat,0,1.32,0.42,g,8);fin.scale.z=0.35;
  }else{
    [-0.2,0.2].forEach(function(ex){
      var leaf=sSphere(0.18,accentMat,ex,1.28,0.46,g);leaf.scale.set(0.55,1.2,0.28);leaf.rotation.z=ex>0?-0.5:0.5;
      var vein=sBox(0.02,0.3,0.015,bellyMat,ex,1.28,0.52,g);vein.rotation.z=ex>0?-0.5:0.5;vein.castShadow=false;
      pet.ears.push(leaf);
    });
    sCyl(0.03,0.03,0.3,accentMat,0,1.34,0.46,g,6);
    var sprout=sSphere(0.13,accentMat,0.1,1.52,0.46,g);sprout.scale.set(1.25,0.5,0.7);
  }
  pet.legs=[];
  [[-0.24,0.34],[0.24,0.34],[-0.24,-0.34],[0.24,-0.34]].forEach(function(lp){
    var pivot=new THREE.Group();pivot.position.set(lp[0],0.42,lp[1]);g.add(pivot);
    sMesh(new THREE.CapsuleGeometry(0.1,0.26,3,8),bodyMat,0,-0.2,0,pivot);
    var sock=sCyl(0.105,0.11,0.1,bellyMat,0,-0.34,0,pivot,10);sock.castShadow=false;
    var paw=sSphere(0.115,bellyMat,0,-0.41,0.05,pivot);paw.scale.set(1,0.75,1.25);
    [-0.055,0,0.055].forEach(function(tx){
      var toe=sSphere(0.032,accentMat,tx,-0.44,0.16,pivot);toe.castShadow=false;
    });
    pet.legs.push(pivot);
  });
  var tailPivot=new THREE.Group();tailPivot.position.set(0,0.62,-0.5);g.add(tailPivot);
  var tail=sMesh(new THREE.CapsuleGeometry(0.13,0.5,4,10),bodyMat,0,0.16,-0.3,tailPivot);
  tail.rotation.x=1.05;
  var tailTip=sSphere(0.17,accentMat,0,0.42,-0.58,tailPivot);
  [[0,0.3,-0.5,0.145],[0,0.14,-0.36,0.135]].forEach(function(ts){
    var stripe=sSphere(ts[3],bellyMat,ts[0],ts[1],ts[2],tailPivot);
    stripe.scale.set(1,0.55,1);stripe.castShadow=false;
  });
  pet.tail=tailPivot;
  if(pet.stage>=1){
    [-0.34,0.34].forEach(function(hx){
      var horn=sCone(0.09,0.5,new THREE.MeshStandardMaterial({color:0xe8dcc0,roughness:0.55}),hx,1.32,0.4,g,8);
      horn.rotation.z=hx>0?-0.6:0.6;
    });
    [-1,1].forEach(function(side){
      var wing=sMesh(new THREE.PlaneGeometry(1.05,0.62,4,1),
        new THREE.MeshStandardMaterial({color:cfg.accent,transparent:true,opacity:0.82,side:THREE.DoubleSide,emissive:cfg.accent,emissiveIntensity:0.5}),
        side*0.72,0.95,-0.12,g);
      wing.rotation.set(-0.35,side*0.55,side*0.5);
      wing.castShadow=false;
    });
    sSphere(0.16,accentMat,0,0.98,0.2,g);
  }
  if(pet.stage>=2){
    var crown=sMesh(new THREE.TorusGeometry(0.3,0.06,8,20),MAT.gold,0,1.42,0.48,g);
    crown.rotation.x=Math.PI/2.4;
    g.scale.setScalar(1.55);
  }else if(pet.stage===1)g.scale.setScalar(1.28);
  var tag=nameTagSprite(pet.name+" Lv"+pet.level);
  tag.position.y=1.85;tag.scale.set(1.7,0.38,1);g.add(tag);
  pet.tag=tag;
  g.position.set(playerPos.x+2,supportHeight(playerPos.x+2,playerPos.z+2,playerPos.y),playerPos.z+2);
  scene.add(g);
  pet.group=g;
}
function updatePetPanel(){
  var cfg=PET_TYPES[pet.type];
  $("petName").textContent=pet.name+" · "+cfg.element+(pet.stage?" · Evolved "+pet.stage:"");
  $("petMeta").textContent="Lv "+pet.level+" · "+pet.mode.toUpperCase()+" · "+cfg.ability+(pet.abilityCd>0?" ("+Math.ceil(pet.abilityCd)+"s)":" [Q]");
  $("petHpFill").style.width=clamp(pet.hp/pet.maxHp*100,0,100)+"%";
  $("petXpFill").style.width=clamp(pet.xp/(pet.level*60)*100,0,100)+"%";
  if(pet.trial)$("petEvo").textContent="EVOLUTION TRIAL: "+pet.trial.label;
  else if(pet.stage>=2)$("petEvo").textContent="Final form reached";
  else{
    var mm=Math.floor(pet.evoTimer/60),ss=Math.floor(pet.evoTimer%60);
    $("petEvo").textContent="Evolution in "+mm+":"+(ss<10?"0":"")+ss+" · Feed [H]";
  }
}
function petGainXp(n){
  if(!pet.alive)return;
  pet.xp+=n;
  while(pet.xp>=pet.level*60){
    pet.xp-=pet.level*60;pet.level++;
    pet.maxHp=60+pet.level*12;pet.hp=pet.maxHp;
    toast("Pet Level Up",pet.name+" reached level "+pet.level);
    sfxFanfare(false);sfxPetChirp(true);
    burst(pet.group.position.clone().add(new THREE.Vector3(0,1,0)),0xffd93d,30,4,3);
    beep(1040,0.18,"square",0.07,360);
    buildPetMesh();
    if(pet.level>=10&&pet.stage===1&&!pet.trial)startEvolutionTrial();
  }
  updatePetPanel();
}
function startEvolutionTrial(){
  var kinds=["survive","shrine","guardian"];
  var kind=kinds[Math.floor(Math.random()*kinds.length)];
  pet.trial={kind:kind,killsAtStart:kills,
    label:kind==="survive"?"defeat 6 bots":kind==="shrine"?"reach the Sky City shrine":"defeat the trial guardian"};
  var beam=sMesh(new THREE.CylinderGeometry(1.6,2.6,90,14,1,true),
    new THREE.MeshBasicMaterial({color:0xffd93d,transparent:true,opacity:0.3,side:THREE.DoubleSide,depthWrite:false}),
    SKY.x,SKY_Y+40,SKY.z);
  beam.castShadow=false;
  pet.trial.beam=beam;
  if(kind==="guardian"){
    var guardian=makeBoss(true,54,34,heightAt(54,34)+0.4);
    guardian.name="Trial Guardian";pet.trial.guardian=guardian;
  }
  banner("PET EVOLUTION TRIAL",pet.trial.label);
  speak("petEvent",null,1.05);
  sysChat("Pet Evolution Trial: "+pet.trial.label);
  updatePetPanel();
}
function completeEvolution(){
  if(pet.trial&&pet.trial.beam)scene.remove(pet.trial.beam);
  pet.trial=null;pet.stage=Math.min(2,pet.stage+1);
  pet.maxHp+=70;pet.hp=pet.maxHp;
  pet.evoTimer=13*60;
  buildPetMesh();
  banner(pet.name.toUpperCase()+" EVOLVED!","Stage "+pet.stage+" form unlocked");
  sfxFanfare(true);sfxPetChirp(true);
  speak("evolved",null,1.15);
  burst(pet.group.position.clone().add(new THREE.Vector3(0,1.4,0)),0xffd93d,70,7,5);
  achieve("evolve","Pet Evolution");
  updatePetPanel();
}
function petAbility(){
  if(!pet.alive||pet.abilityCd>0||!playing)return;
  pet.abilityCd=18;petGestureTimer=0.7;
  if(typeof mpBroadcast==="function")mpBroadcast({t:"ability",petType:pet.type});
  var cfg=PET_TYPES[pet.type],power=pet.stage?1.7:1;
  if(pet.type==="emberfox"){
    var fwd=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
    bots.slice().forEach(function(bot){
      if(!bot.alive)return;
      var to=bot.group.position.clone().sub(playerPos);to.y=0;
      if(to.length()<17&&to.normalize().dot(fwd)>0.45)
        damageBot(bot,55*power,false,fwd,false);
    });
    for(var i=0;i<5;i++){
      var p=playerPos.clone().addScaledVector(fwd,3+i*2.6);p.y-=0.6;
      burst(p,0xff6a00,16,4,2.5);
    }
    noiseBurst(0.4,0.26,900);
    killfeed(pet.name+": Fire Breath!");
  }else if(pet.type==="aquapup"){
    inventory.armor=Math.min(120,inventory.armor+45*power);
    bots.forEach(function(bot){
      if(bot.alive&&bot.group.position.distanceTo(playerPos)<13)
        bot.knock.add(bot.group.position.clone().sub(playerPos).setY(0).normalize().multiplyScalar(11));
    });
    burst(playerPos,0x5ce1e6,44,6,3);
    beep(520,0.35,"sine",0.1,420);
    killfeed(pet.name+": Water Shield +armor");
    updateInventory();
  }else{
    hp=Math.min(maxHp,hp+52*power);
    burst(playerPos,0x7ee787,44,5,3.5);
    beep(760,0.35,"sine",0.1,380);
    killfeed(pet.name+": Heal Burst +"+Math.round(52*power)+" HP");
    updateHUD();
  }
  updatePetPanel();
}
function cyclePetMode(){
  pet.mode=pet.mode==="follow"?"attack":pet.mode==="attack"?"stay":"follow";
  killfeed(pet.name+" mode: "+pet.mode.toUpperCase());
  beep(900,0.08,"square",0.05);
  updatePetPanel();
}
function feedPet(){
  if(inventory.gold>=1){inventory.gold--;petGainXp(34);}
  else if(inventory.wood>=2){inventory.wood-=2;petGainXp(22);}
  else{killfeed("Feed needs 1 gold or 2 wood");beep(220,0.12,"square",0.05);return;}
  pet.hp=Math.min(pet.maxHp,pet.hp+26);
  burst(pet.group.position.clone().add(new THREE.Vector3(0,1,0)),0xff8ac2,16,3,2.5);
  killfeed("Fed "+pet.name+" (+XP, +HP)");
  updateInventory();updatePetPanel();
}
function updatePet(dt){
  if(!pet.group)return;
  pet.abilityCd=Math.max(0,pet.abilityCd-dt);
  if(!pet.alive){
    pet.reviveTimer-=dt;
    pet.group.rotation.z=Math.PI/2.2;
    if(pet.reviveTimer<=0){
      pet.alive=true;pet.hp=pet.maxHp;pet.group.rotation.z=0;
      pet.group.position.set(playerPos.x+2,supportHeight(playerPos.x+2,playerPos.z,playerPos.y),playerPos.z+2);
      killfeed(pet.name+" revived!");
      burst(pet.group.position,0x7ee787,30,4,3);
    }
    updatePetPanel();return;
  }
  var pos=pet.group.position;
  /* exploration XP */
  if(pet.lastPos){
    pet.distAcc+=pos.distanceTo(pet.lastPos);
    if(pet.distAcc>55){pet.distAcc=0;petGainXp(7);}
  }
  pet.lastPos=pos.clone();
  /* evolution timer */
  if(pet.stage<2&&!pet.trial){
    pet.evoTimer-=dt;
    if(pet.evoTimer<=0)startEvolutionTrial();
  }
  if(pet.trial){
    var tr=pet.trial,done=false;
    if(tr.kind==="survive"&&kills-tr.killsAtStart>=6)done=true;
    if(tr.kind==="shrine"&&playerPos.y>SKY_Y-4&&Math.hypot(playerPos.x-SKY.x,playerPos.z-SKY.z)<15)done=true;
    if(tr.kind==="guardian"&&tr.guardian&&!tr.guardian.alive)done=true;
    if(done)completeEvolution();
  }
  /* choose target */
  var target=null,speed=6.4;
  var nearestBot=null,nearestD=30;
  bots.forEach(function(bot){
    if(!bot.alive)return;
    var d=bot.group.position.distanceTo(pos);
    if(d<nearestD){nearestD=d;nearestBot=bot;}
  });
  var lootTarget=null;
  loot.forEach(function(l){
    if(l.group.position.distanceTo(pos)<10)lootTarget=l;
  });
  if(pet.mode==="attack"&&nearestBot&&nearestBot.group.position.distanceTo(playerPos)<34){
    target=nearestBot.group.position.clone();speed=8.6;
  }else if(lootTarget&&pet.mode!=="stay"){
    target=lootTarget.group.position.clone();speed=8;
    if(pos.distanceTo(lootTarget.group.position)<1.5){
      if(lootTarget.type==="ammo")reserve+=36;else hp=Math.min(maxHp,hp+40);
      killfeed(pet.name+" fetched loot");
      scene.remove(lootTarget.group);
      loot=loot.filter(function(l){return l!==lootTarget;});
      updateHUD();
    }
  }else if(pet.mode!=="stay"){
    var back=new THREE.Vector3(Math.sin(yaw)*2.6,0,Math.cos(yaw)*2.6);
    target=playerPos.clone().add(back);target.y=playerPos.y-1.68;
    speed=playerVel.length()>6.5?10.5:6.8;
  }
  var moving=0;
  if(target){
    var to=new THREE.Vector3(target.x-pos.x,0,target.z-pos.z);
    var dist=to.length();
    if(dist>1.35){
      to.normalize();
      var step=Math.min(dist-1.1,speed*dt);
      pos.x+=to.x*step;pos.z+=to.z*step;
      pet.group.rotation.y=Math.atan2(to.x,to.z);
      moving=clamp(speed/7,0.4,1.5);
    }else if(pet.mode==="attack"&&nearestBot){
      pet.group.rotation.y=Math.atan2(nearestBot.group.position.x-pos.x,nearestBot.group.position.z-pos.z);
    }
  }
  if(pos.distanceTo(playerPos)>46&&pet.mode!=="stay"){
    pos.set(playerPos.x+2,supportHeight(playerPos.x+2,playerPos.z,playerPos.y),playerPos.z+2);
    burst(pos,0xffd93d,14,3,2);
  }
  var groundY=supportHeight(pos.x,pos.z,Math.max(pos.y,playerPos.y-1.68));
  pet.phase+=dt*(moving?11:3);
  pos.y=lerp(pos.y,groundY,1-Math.exp(-10*dt))+Math.abs(Math.sin(pet.phase))*(moving?0.13:0.035);
  pet.legs.forEach(function(leg,li){
    leg.rotation.x=moving?Math.sin(pet.phase+(li%2?Math.PI:0))*0.75:Math.sin(pet.phase+li)*0.06;
  });
  if(pet.tail)pet.tail.rotation.y=Math.sin(nowT*(moving?9:5))*0.55;
  if(pet.head)pet.head.rotation.z=Math.sin(nowT*1.7)*0.07;
  if(pet.ears)pet.ears.forEach(function(ear,ei){
    ear.rotation.x=Math.sin(nowT*(moving?8:3.2)+ei*1.7)*(moving?0.16:0.08);
  });
  if(pet.bodyMesh){var br=1+Math.sin(nowT*2.6)*0.025;pet.bodyMesh.scale.set(0.92*br,0.85*br,1.25);}
  if(pet.eyes){
    var blink=(nowT%3.4)>3.28?0.12:1;
    pet.eyes.forEach(function(e){e.scale.y=blink;});
  }
  /* attack bite */
  pet.attackTimer-=dt;
  if(pet.mode==="attack"&&nearestBot&&nearestD<2.6&&pet.attackTimer<=0){
    pet.attackTimer=1.05;
    damageBot(nearestBot,(9+pet.level*2.2)*(pet.stage?1.8:1),false,
      nearestBot.group.position.clone().sub(pos).setY(0).normalize(),false);
    burst(nearestBot.group.position.clone().add(new THREE.Vector3(0,1,0)),
      PET_TYPES[pet.type].accent,10,3.4,2);
    beep(1150,0.07,"square",0.045,-350);
  }
  /* pet takes damage near enemies / boss */
  if(nearestBot&&nearestD<3.4&&Math.random()<dt*0.55){
    pet.hp-=nearestBot.isBoss?16:6;
    burst(pos.clone().add(new THREE.Vector3(0,0.8,0)),0xff8a8a,8,2.6,2);
    if(pet.hp<=0){
      pet.hp=0;pet.alive=false;pet.reviveTimer=12;
      killfeed(pet.name+" fainted — reviving in 12s");
      speak("death",null,1.25);
    }
  }
  /* gentle heal */
  if(hp>0&&hp<maxHp&&!dead){
    hp=Math.min(maxHp,hp+PET_TYPES[pet.type].heal*dt);
    if(Math.floor(nowT*2)!==Math.floor((nowT-dt)*2))updateHUD();
  }
  if(Math.floor(nowT*4)!==Math.floor((nowT-dt)*4))updatePetPanel();
}
buildPetMesh();
updatePetPanel();

