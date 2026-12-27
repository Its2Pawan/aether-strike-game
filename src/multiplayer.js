/* Aether Strike — src/multiplayer.js
   PeerJS same-world multiplayer
   Split from the original single-file build; concatenated in order by vite.config.js
   (shared game scope preserved). See README 'Architecture'. */
/* ================= MULTIPLAYER: every player in the SAME world (PeerJS WebRTC P2P) =================
   Host creates a room code; joiners connect peer-to-peer to the host.
   Host is authority for seed / waves / bots / boss and relays between guests. */
var mp={role:null,peer:null,code:null,name:"Player",myId:null,players:{},conns:{},
  stateTimer:0,botTimer:0,connecting:false,hostConn:null};
function mpStatus(text,cls){
  var el=$("mpStatus");if(!el)return;
  el.textContent=text;el.className=cls||"";
}
function mpCleanName(raw){
  var n=(raw||"").replace(/[<>]/g,"").trim().slice(0,16);
  return n||("Player-"+Math.floor(1000+Math.random()*9000));
}
function mpMyName(){
  var v=$("playerNameInput")?$("playerNameInput").value:"";
  mp.name=mpCleanName(v);
  if($("playerNameInput")&&!$("playerNameInput").value)$("playerNameInput").value=mp.name;
  return mp.name;
}
function mpRoomCode(){
  var chars="ABCDEFGHJKMNPQRSTUVWXYZ23456789",c="";
  for(var i=0;i<6;i++)c+=chars[Math.floor(Math.random()*chars.length)];
  return c;
}
function mpPeerId(code){return "aetherstrike-"+code.toLowerCase();}
function mpParseCode(raw){
  if(!raw)return null;
  var m=String(raw).match(/room=([A-Za-z0-9]{4,10})/i);
  var code=m?m[1]:String(raw).replace(/[^A-Za-z0-9]/g,"");
  code=code.toUpperCase();
  return code.length>=4?code.slice(0,10):null;
}
function mpSend(msg){
  if(!mp.role)return;
  if(mp.role==="guest"&&mp.hostConn&&mp.hostConn.open){
    try{mp.hostConn.send(msg);}catch(e){}
  }else if(mp.role==="host"){
    mpBroadcast(msg);
  }
}
function mpBroadcast(msg,exceptId){
  if(!mp.role)return;
  if(mp.role==="guest"){
    if(mp.hostConn&&mp.hostConn.open){try{mp.hostConn.send(msg);}catch(e){}}
    return;
  }
  for(var id in mp.conns){
    if(id===exceptId)continue;
    var c=mp.conns[id];
    if(c&&c.open){try{c.send(msg);}catch(e){}}
  }
}
function mpSendTo(id,msg){
  var c=mp.conns[id];
  if(c&&c.open){try{c.send(msg);}catch(e){}}
}
function updateViewmodelLook(){
  if(!vmMats.skin||typeof HEROES==="undefined")return;
  var o=HEROES[selectedHero].opts;
  vmMats.skin.color.setHex(o.skin);
  vmMats.sleeve.color.setHex(o.shirt);
  vmMats.sleeveD.color.setHex(shade(o.shirt,0.68));
  vmMats.gloveAccent.color.setHex(o.accent);
}
function mpPlayerListUI(){
  var el=$("playerList");if(!el)return;
  if(!mp.role){el.style.display="none";return;}
  el.style.display="block";
  var count=1+Object.keys(mp.players).length;
  var html="<b>🌐 "+(mp.code||"")+" · "+count+" player"+(count>1?"s":"")+" · seed "+SEED+"</b>";
  html+="<div>● "+mp.name+" (you"+(mp.role==="host"?" · host":"")+') <span class="php">'+Math.ceil(Math.max(0,hp))+" HP</span></div>";
  for(var id in mp.players){
    var p=mp.players[id];
    html+="<div>● "+String(p.name||"Player").replace(/[<>]/g,"")+
      ' <span class="php">'+Math.ceil(Math.max(0,p.hp==null?100:p.hp))+" HP</span></div>";
  }
  el.innerHTML=html;
}
function mpSetConnectedUI(){
  $("roomCode").textContent=mp.code||"";
  $("copyRoomBtn").style.display=mp.role?"":"none";
  $("leaveBtn").style.display=mp.role?"":"none";
  $("hostBtn").disabled=!!mp.role||mp.connecting;
  $("joinBtn").disabled=!!mp.role||mp.connecting;
  mpPlayerListUI();
}
/* ---- remote avatar: detailed character + name tag + HP bar + pet ---- */
function mpBuildRemotePet(type,stage){
  var cfg=PET_TYPES[type]||PET_TYPES.emberfox;
  var g=new THREE.Group();
  var bodyM=new THREE.MeshStandardMaterial({color:cfg.body,roughness:0.75});
  var bellyM=new THREE.MeshStandardMaterial({color:cfg.belly,roughness:0.85});
  var accM=new THREE.MeshStandardMaterial({color:cfg.accent,emissive:cfg.accent,emissiveIntensity:0.6,roughness:0.4});
  var body=sSphere(0.42,bodyM,0,0.52,0,g);body.scale.set(0.92,0.85,1.25);
  var belly=sSphere(0.34,bellyM,0,0.44,0.14,g);belly.scale.set(0.8,0.72,1.1);
  var head=sSphere(0.34,bodyM,0,0.88,0.52,g);head.scale.set(0.95,0.92,0.95);
  var muzzle=sSphere(0.17,bellyM,0,0.78,0.82,g);muzzle.scale.set(0.9,0.7,1);
  sSphere(0.06,new THREE.MeshStandardMaterial({color:0x33222a,roughness:0.35}),0,0.85,0.97,g);
  [-0.14,0.14].forEach(function(ex){
    var ew=sSphere(0.082,new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.3}),ex,0.97,0.79,g);
    ew.scale.z=0.6;
    sSphere(0.05,accM,ex,0.97,0.845,g).scale.z=0.5;
    sSphere(0.027,new THREE.MeshStandardMaterial({color:0x141414}),ex,0.97,0.87,g);
    var ear=sCone(0.14,0.42,bodyM,ex*1.4,1.28,0.46,g,8);ear.rotation.z=ex>0?-0.25:0.25;
  });
  [[-0.24,0.34],[0.24,0.34],[-0.24,-0.34],[0.24,-0.34]].forEach(function(lp){
    sMesh(new THREE.CapsuleGeometry(0.1,0.26,3,8),bodyM,lp[0],0.24,lp[1],g);
    var paw=sSphere(0.115,bellyM,lp[0],0.08,lp[1]+0.05,g);paw.scale.set(1,0.75,1.25);
  });
  var tailPivot=new THREE.Group();tailPivot.position.set(0,0.62,-0.5);g.add(tailPivot);
  var tail=sMesh(new THREE.CapsuleGeometry(0.13,0.5,4,10),bodyM,0,0.16,-0.3,tailPivot);
  tail.rotation.x=1.05;
  sSphere(0.17,accM,0,0.42,-0.58,tailPivot);
  if(stage>=1)g.scale.setScalar(1.3);
  g.userData.tail=tailPivot;
  return g;
}
function mpBuildAvatar(p){
  if(p.avatar)scene.remove(p.avatar);
  if(p.petMesh)scene.remove(p.petMesh);
  var heroOpts=(HEROES[p.hero]||HEROES.soldier).opts;
  var ch=buildCharacter(heroOpts);
  ch.poseAim=true;
  var g=ch.group;
  var tag=nameTagSprite(p.name||"Player");tag.position.set(0,3.0,0);g.add(tag);
  var barGroup=new THREE.Group();barGroup.position.set(0,2.62,0);g.add(barGroup);
  var barBg=new THREE.Mesh(new THREE.PlaneGeometry(1.05,0.15),
    new THREE.MeshBasicMaterial({color:0x101010,transparent:true,opacity:0.75,depthTest:false}));
  barBg.renderOrder=9;barGroup.add(barBg);
  var barFg=new THREE.Mesh(new THREE.PlaneGeometry(1.0,0.1),
    new THREE.MeshBasicMaterial({color:0x5ce1e6,depthTest:false}));
  barFg.position.z=0.01;barFg.renderOrder=10;barGroup.add(barFg);
  g.position.copy(p.pos||new THREE.Vector3(0,heightAt(0,20),20));
  g.position.y-=1.68;
  scene.add(g);
  p.avatar=g;p.ch=ch;p.barGroup=barGroup;p.barFg=barFg;
  p.petMesh=mpBuildRemotePet(p.petType,p.petStage);
  p.petMesh.position.copy(g.position).add(new THREE.Vector3(1.6,0,1.6));
  scene.add(p.petMesh);
  p.walkPhase=p.walkPhase||0;
}
function mpRemovePlayer(id,announce){
  var p=mp.players[id];
  if(!p)return;
  if(p.avatar)scene.remove(p.avatar);
  if(p.petMesh)scene.remove(p.petMesh);
  delete mp.players[id];
  if(announce){
    sysChat(p.name+" left the world.");
    killfeed(p.name+" left");
    toast("Player left",p.name);
  }
  mpPlayerListUI();
}
function mpUpsertPlayer(id,data){
  var p=mp.players[id];
  var isNew=!p;
  if(!p){
    p={id:id,pos:new THREE.Vector3(data.x||0,data.y||heightAt(0,20)+1.68,data.z||20),
       targetPos:null,ry:0,walkPhase:0};
    mp.players[id]=p;
  }
  var heroChanged=p.hero&&data.hero&&p.hero!==data.hero;
  var petChanged=p.petType&&data.petType&&p.petType!==data.petType;
  p.name=data.name||p.name||"Player";
  p.hero=data.hero||p.hero||"soldier";
  p.petType=data.petType||p.petType||"emberfox";
  p.petName=data.petName||p.petName;
  p.petStage=data.petStage||0;
  p.hp=data.hp;p.maxHp=data.maxHp||100;p.dead=!!data.dead;p.playing=!!data.playing;
  p.speed=data.speed||0;
  if(data.x!=null){
    if(!p.targetPos)p.targetPos=new THREE.Vector3(data.x,data.y,data.z);
    else p.targetPos.set(data.x,data.y,data.z);
    if(isNew)p.pos.copy(p.targetPos);
  }
  if(data.yaw!=null)p.targetRy=data.yaw+Math.PI;
  if(isNew||heroChanged||petChanged||!p.avatar)mpBuildAvatar(p);
  if(isNew&&mp.role){
    sysChat(p.name+" joined the same world!");
    killfeed(p.name+" joined 🌐");
    toast("Player joined",p.name+" is in your world");
    beep(880,0.12,"square",0.06,220);
  }
  mpPlayerListUI();
  return p;
}
function mpMyState(){
  return {t:"state",id:mp.myId,name:mp.name,hero:selectedHero,
    petType:pet.type,petName:pet.name,petStage:pet.stage,
    x:Math.round(playerPos.x*100)/100,y:Math.round(playerPos.y*100)/100,z:Math.round(playerPos.z*100)/100,
    yaw:Math.round(yaw*1000)/1000,pitch:Math.round(pitch*1000)/1000,
    hp:Math.round(hp),maxHp:maxHp,dead:dead,playing:playing,
    speed:Math.round(Math.hypot(playerVel.x,playerVel.z)*10)/10};
}
/* ---- guest-side bot puppets (host authority) ---- */
function makeNetBot(d){
  var outfits=[[0xc0392b,0x2e4053],[0x7d3c98,0x1b2631],[0x1a5276,0x616a6b],[0x935116,0x2e4053],
    [0x145a32,0x3b2a1a],[0x616a6b,0x1b2631],[0xb03a5b,0x2e4053],[0x117a65,0x1b2631]];
  var outfit=outfits[Math.abs(d.id)%outfits.length];
  var ch=d.boss?buildCharacter({skin:0x6e4a3a,shirt:0x3a2430,pants:0x241a20,hairStyle:"mohawk",
      hairColor:0xc0392b,expression:"angry",build:d.mini?1.5:1.85,height:d.mini?1.55:2.15,gun:false})
    :buildCharacter({skin:SKIN_TONES[Math.abs(d.id)%SKIN_TONES.length],shirt:outfit[0],pants:outfit[1],
      hairStyle:["cap","mohawk","bald","long","flat","spiky","curly","bun"][Math.abs(d.id)%8],
      hairColor:HAIR_COLORS[Math.abs(d.id)%HAIR_COLORS.length],expression:"angry",
      accent:0xffb62e,build:1.05,height:1,gun:true});
  var g=ch.group;
  if(d.boss){
    [-0.34,0.34].forEach(function(hx){
      var horn=sCone(0.14,0.85,new THREE.MeshStandardMaterial({color:0xe8dcc0,roughness:0.6}),hx,2.42,0,g,8);
      horn.rotation.z=hx>0?-0.55:0.55;
    });
  }
  var barGroup=new THREE.Group();barGroup.position.set(0,2.62,0);g.add(barGroup);
  var barBg=new THREE.Mesh(new THREE.PlaneGeometry(1.05,0.15),
    new THREE.MeshBasicMaterial({color:0x101010,transparent:true,opacity:0.75,depthTest:false}));
  barBg.renderOrder=9;barGroup.add(barBg);
  var barFg=new THREE.Mesh(new THREE.PlaneGeometry(1.0,0.1),
    new THREE.MeshBasicMaterial({color:0x7ee787,depthTest:false}));
  barFg.position.z=0.01;barFg.renderOrder=10;barGroup.add(barFg);
  var tag=nameTagSprite(d.name);tag.position.set(0,3.02,0);g.add(tag);
  g.position.set(d.x,d.y,d.z);
  scene.add(g);
  var bot={name:d.name,group:g,ch:ch,head:ch.head,torso:ch.torso,armL:ch.armL,armR:ch.armR,
    legL:ch.legL,legR:ch.legR,barGroup:barGroup,barFg:barFg,tag:tag,
    hp:d.hp,maxHp:d.maxHp,alive:true,speed:4,state:d.state||"net",netId:d.id,
    isBoss:!!d.boss,mini:!!d.mini,walkPhase:rand(0,6),knock:new THREE.Vector3(),
    flash:0,bounceY:0,bounceVel:0,netTarget:new THREE.Vector3(d.x,d.y,d.z),netRy:d.ry||0,
    waypoint:new THREE.Vector3(d.x,0,d.z),perceptionTimer:0,seen:true,shootTimer:1,strafeDir:1,strafeTimer:1,
    reactionAt:0,shotsFired:99,abilityTimer:4,chargeTimer:0,chargeDir:new THREE.Vector3(),summoned:true,
    homeX:d.x,homeZ:d.z,homeY:d.y};
  [ch.head,ch.torso,ch.armL.mesh,ch.armR.mesh,ch.legL.mesh,ch.legR.mesh].forEach(function(m){
    m.userData.bot=bot;m.userData.part=(m===ch.head)?"head":"body";hitMeshes.push(m);
  });
  bots.push(bot);
  return bot;
}
function mpApplyBotSnapshot(msg){
  if(msg.wave&&msg.wave!==wave){
    wave=msg.wave;
    if(started)banner("WAVE "+wave,"Host wave — defend together");
    updateHUD();
  }
  var seenIds={};
  (msg.bots||[]).forEach(function(d){
    seenIds[d.id]=true;
    var bot=null;
    for(var i=0;i<bots.length;i++)if(bots[i].netId===d.id){bot=bots[i];break;}
    if(!bot){makeNetBot(d);return;}
    bot.netTarget.set(d.x,d.y,d.z);bot.netRy=d.ry||0;
    bot.hp=d.hp;bot.maxHp=d.maxHp;bot.state=d.state||bot.state;
    var frac=clamp(bot.hp/Math.max(1,bot.maxHp),0,1);
    bot.barFg.scale.x=frac;bot.barFg.position.x=-(1-frac)*0.5;
    bot.barFg.material.color.setHex(frac>0.4?0x7ee787:0xff4d4d);
  });
  bots.slice().forEach(function(bot){
    if(bot.netId&&!seenIds[bot.netId]){
      scene.remove(bot.group);
      hitMeshes=hitMeshes.filter(function(m){return m.userData.bot!==bot;});
      bots=bots.filter(function(b){return b!==bot;});
    }
  });
  updateHUD();
}
function updateNetBots(dt){
  var boss=null;
  bots.forEach(function(bot){
    if(!bot.alive)return;
    if(bot.isBoss&&!bot.mini)boss=bot;
    var pos=bot.group.position;
    var dx=bot.netTarget.x-pos.x,dz=bot.netTarget.z-pos.z;
    var dist=Math.hypot(dx,dz);
    var k=1-Math.exp(-10*dt);
    pos.x+=dx*k;pos.z+=dz*k;
    pos.y=lerp(pos.y,bot.netTarget.y,1-Math.exp(-12*dt));
    var ry=bot.netRy||0;
    var dry=((ry-bot.group.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI;
    bot.group.rotation.y+=dry*(1-Math.exp(-10*dt));
    var moving=dist>0.12?1:0;
    if(moving)bot.walkPhase+=dt*7;
    animateCharacter(bot.ch,bot.walkPhase,moving,bot.state==="attack",nowT);
    bot.barGroup.quaternion.copy(camera.quaternion);
    var camD=pos.distanceTo(playerPos);
    bot.barGroup.visible=camD<46;
    if(bot.tag)bot.tag.visible=camD<42;
  });
  if(boss){
    $("bossBar").style.display="block";
    $("bossName").textContent=boss.name;
    $("bossFill").style.width=clamp(boss.hp/Math.max(1,boss.maxHp)*100,0,100)+"%";
  }else $("bossBar").style.display="none";
}
function mpClearLocalBots(){
  bots.forEach(function(b){scene.remove(b.group);});
  bots=[];hitMeshes=hitMeshes.filter(function(m){return !m.userData.bot;});
  updateHUD();
}
function mpBotSnapshot(){
  return {t:"bots",wave:wave,bots:bots.filter(function(b){return b.alive;}).map(function(b){
    return {id:b.netId,name:b.name,
      x:Math.round(b.group.position.x*100)/100,y:Math.round(b.group.position.y*100)/100,
      z:Math.round(b.group.position.z*100)/100,ry:Math.round(b.group.rotation.y*1000)/1000,
      hp:Math.round(b.hp),maxHp:b.maxHp,boss:!!b.isBoss,mini:!!b.mini,state:b.state};
  })};
}
/* ---- message handling ---- */
function mpHandleRemoteShot(msg){
  if(!msg.from||!msg.to)return;
  var a=new THREE.Vector3(msg.from[0],msg.from[1],msg.from[2]);
  var b=new THREE.Vector3(msg.to[0],msg.to[1],msg.to[2]);
  spawnTracer(a,b,0x5ce1e6);
  burst(a,0xffb62e,3,1.5,0.5);
  var d=a.distanceTo(playerPos);
  sfxGunshot(clamp(0.8-d*0.018,0.05,0.8),true);
}
function mpOnData(msg,fromId){
  if(!msg||!msg.t)return;
  if(msg.t==="hello"&&mp.role==="host"){
    var p=mpUpsertPlayer(fromId,{name:msg.name,hero:msg.hero,petType:msg.petType,
      petName:msg.petName,x:msg.x,y:msg.y,z:msg.z,hp:100,playing:false});
    mpSendTo(fromId,{t:"welcome",seed:SEED,wave:wave,code:mp.code,
      host:{id:"host",name:mp.name,hero:selectedHero,petType:pet.type,petName:pet.name,
        petStage:pet.stage,x:playerPos.x,y:playerPos.y,z:playerPos.z,hp:Math.round(hp),
        maxHp:maxHp,playing:playing,dead:dead,yaw:yaw}});
    if(started)mpSendTo(fromId,mpBotSnapshot());
    mpBroadcast({t:"sys",text:p.name+" joined the world"},fromId);
  }
  else if(msg.t==="welcome"&&mp.role==="guest"){
    if(msg.seed&&msg.seed!==SEED){
      mpStatus("Host world seed "+msg.seed+" — reloading into the same world…","ok");
      var q="?room="+encodeURIComponent(mp.code)+"&seed="+encodeURIComponent(msg.seed)+
        "&name="+encodeURIComponent(mp.name)+"&hero="+encodeURIComponent(selectedHero)+
        "&pet="+encodeURIComponent(pet.type);
      setTimeout(function(){window.location.search=q;},350);
      return;
    }
    wave=msg.wave||wave;
    mpClearLocalBots();
    if(msg.host)mpUpsertPlayer("host",msg.host);
    mpStatus("✅ Connected to room "+mp.code+" — same world, seed "+SEED+". Pick hero/pet, then DEPLOY!","ok");
    sysChat("Connected to room "+mp.code+" (seed "+SEED+"). Same world as host.");
    updateHUD();mpSetConnectedUI();
  }
  else if(msg.t==="state"){
    var sid=msg.id||fromId;
    if(sid===mp.myId)return;
    mpUpsertPlayer(sid,msg);
    if(mp.role==="host")mpBroadcast(msg,fromId);
  }
  else if(msg.t==="chat"){
    addChat(msg.name||"Player",String(msg.text||"").slice(0,120));
    if(mp.role==="host")mpBroadcast(msg,fromId);
  }
  else if(msg.t==="shot"||msg.t==="botshot"){
    mpHandleRemoteShot(msg);
    if(mp.role==="host"&&msg.t==="shot")mpBroadcast(msg,fromId);
  }
  else if(msg.t==="melee"||msg.t==="ability"){
    var rp=mp.players[msg.id||fromId];
    if(rp&&rp.pos)burst(rp.pos.clone().add(new THREE.Vector3(0,-0.4,0)),
      msg.t==="ability"?0xffb62e:0xffffff,14,3.4,2);
    if(mp.role==="host")mpBroadcast(msg,fromId);
  }
  else if(msg.t==="hit"&&mp.role==="host"){
    for(var i=0;i<bots.length;i++){
      if(bots[i].netId===msg.id&&bots[i].alive){
        var shooter=mp.players[fromId];
        damageBot(bots[i],clamp(msg.amount||10,1,300),msg.headshot,null,msg.melee,
          shooter?shooter.name:"Guest");
        break;
      }
    }
  }
  else if(msg.t==="damage"&&mp.role==="guest"){
    var from=msg.from?new THREE.Vector3(msg.from[0],msg.from[1],msg.from[2]):null;
    damagePlayer(clamp(msg.amount||5,1,60),from);
  }
  else if(msg.t==="bots"&&mp.role==="guest"){
    mpApplyBotSnapshot(msg);
  }
  else if(msg.t==="botdie"&&mp.role==="guest"){
    for(var j=0;j<bots.length;j++){
      if(bots[j].netId===msg.id){
        var bot=bots[j];
        burst(bot.group.position.clone().add(new THREE.Vector3(0,1.4,0)),0xffb62e,26,5,3);
        scene.remove(bot.group);
        hitMeshes=hitMeshes.filter(function(m){return m.userData.bot!==bot;});
        bots=bots.filter(function(b){return b!==bot;});
        break;
      }
    }
    if(msg.by===mp.name){kills++;score+=100;hitmarker(true);killfeed("You eliminated "+msg.name+"  +100");}
    else killfeed((msg.by||"Host")+" eliminated "+msg.name);
    updateHUD();
  }
  else if(msg.t==="sys"){
    sysChat(String(msg.text||""));
  }
  else if(msg.t==="leave"){
    mpRemovePlayer(msg.id||fromId,true);
  }
}
function mpDisconnect(reason){
  var wasRole=mp.role;
  try{mpBroadcast({t:"leave",id:mp.myId});}catch(e){}
  for(var id in mp.conns){try{mp.conns[id].close();}catch(e){}}
  if(mp.hostConn){try{mp.hostConn.close();}catch(e){}}
  if(mp.peer){try{mp.peer.destroy();}catch(e){}}
  Object.keys(mp.players).forEach(function(id){mpRemovePlayer(id,false);});
  mp.role=null;mp.peer=null;mp.code=null;mp.conns={};mp.hostConn=null;mp.connecting=false;
  if(wasRole==="guest"&&started&&playing&&bots.filter(function(b){return b.alive;}).length===0){
    waveState="active";spawnWave();
  }
  mpStatus(reason||"Left the room — single player. Host or join anytime.","");
  mpSetConnectedUI();
}
function mpPeerError(err,context){
  var type=err&&err.type?err.type:"error";
  mp.connecting=false;
  if(type==="unavailable-id"&&context==="host"){
    mpStatus("That room code was taken — retrying with a new code…","");
    setTimeout(mpHost,400);return;
  }
  if(type==="peer-unavailable"){
    mpStatus("❌ Room not found. Check the code — host must keep the game open. Single player still works (DEPLOY).","err");
  }else if(type==="network"||type==="server-error"||type==="socket-error"||type==="socket-closed"){
    mpStatus("❌ Multiplayer broker unreachable (network). Single player still works — press DEPLOY, or retry Host/Join.","err");
  }else{
    mpStatus("❌ Multiplayer error ("+type+"). Single player still works — press DEPLOY.","err");
  }
  if(!mp.role&&mp.peer){try{mp.peer.destroy();}catch(e){}mp.peer=null;}
  mpSetConnectedUI();
}
function mpHost(){
  if(mp.role||mp.connecting)return;
  if(typeof Peer==="undefined"){
    mpStatus("❌ PeerJS failed to load (CDN/network). Single player still works — press DEPLOY.","err");
    return;
  }
  mpMyName();
  mp.connecting=true;mpSetConnectedUI();
  mp.code=mpRoomCode();
  mpStatus("Creating room "+mp.code+"…","");
  var peer;
  try{peer=new Peer(mpPeerId(mp.code),{debug:0});}
  catch(e){mp.connecting=false;mpStatus("❌ Could not start multiplayer: "+e.message,"err");mpSetConnectedUI();return;}
  mp.peer=peer;
  peer.on("open",function(){
    mp.role="host";mp.myId="host";mp.connecting=false;
    mpStatus("✅ Hosting room "+mp.code+" — share the code/invite, friends join the SAME world (seed "+SEED+"). Then DEPLOY!","ok");
    sysChat("Hosting room "+mp.code+" — seed "+SEED);
    mpSetConnectedUI();
  });
  peer.on("connection",function(conn){
    mp.conns[conn.peer]=conn;
    conn.on("data",function(msg){mpOnData(msg,conn.peer);});
    conn.on("close",function(){
      var p=mp.players[conn.peer];
      mpBroadcast({t:"leave",id:conn.peer},conn.peer);
      mpRemovePlayer(conn.peer,true);
      delete mp.conns[conn.peer];
    });
    conn.on("error",function(){});
  });
  peer.on("error",function(err){mpPeerError(err,"host");});
  peer.on("disconnected",function(){
    if(mp.role==="host")mpStatus("⚠ Broker disconnected — existing players stay connected; new joins may fail.","err");
  });
}
function mpJoin(rawCode){
  if(mp.role||mp.connecting)return;
  if(typeof Peer==="undefined"){
    mpStatus("❌ PeerJS failed to load (CDN/network). Single player still works — press DEPLOY.","err");
    return;
  }
  var code=mpParseCode(rawCode!=null?rawCode:$("joinInput").value);
  if(!code){
    mpStatus("Enter a room code (e.g. K7PX2Q) or paste the invite, then JOIN.","err");
    $("joinInput").focus();return;
  }
  mpMyName();
  mp.connecting=true;mp.code=code;mpSetConnectedUI();
  mpStatus("Joining room "+code+"… connecting peer-to-peer to host","");
  var peer;
  try{peer=new Peer({debug:0});}
  catch(e){mp.connecting=false;mpStatus("❌ Could not start multiplayer: "+e.message,"err");mpSetConnectedUI();return;}
  mp.peer=peer;
  var joinTimeout=setTimeout(function(){
    if(mp.connecting){
      mpStatus("❌ Join timed out — host offline or NAT blocked the P2P link. Try again, or DEPLOY single player.","err");
      mpDisconnect("Join timed out. Single player ready — press DEPLOY.");
    }
  },16000);
  peer.on("open",function(id){
    mp.myId=id;
    var conn=peer.connect(mpPeerId(code),{reliable:true});
    mp.hostConn=conn;
    conn.on("open",function(){
      clearTimeout(joinTimeout);
      mp.role="guest";mp.connecting=false;
      conn.send({t:"hello",name:mp.name,hero:selectedHero,petType:pet.type,petName:pet.name,
        x:playerPos.x,y:playerPos.y,z:playerPos.z});
      mpStatus("Connected to host — loading the same world (seed check)…","ok");
      mpSetConnectedUI();
    });
    conn.on("data",function(msg){mpOnData(msg,"host");});
    conn.on("close",function(){
      if(mp.role==="guest")mpDisconnect("Host left / connection closed — you are now single player in this world.");
    });
    conn.on("error",function(){});
  });
  peer.on("error",function(err){clearTimeout(joinTimeout);mpPeerError(err,"join");});
}
/* per-frame multiplayer tick: state sync 12Hz, host bot snapshot ~8Hz, avatar interpolation */
function mpTick(dt){
  if(!mp.role)return;
  mp.stateTimer-=dt;
  if(mp.stateTimer<=0){
    mp.stateTimer=0.083;
    mpBroadcast(mpMyState());
    mpPlayerListUI();
  }
  if(mp.role==="host"&&started){
    mp.botTimer-=dt;
    if(mp.botTimer<=0){
      mp.botTimer=0.12;
      mpBroadcast(mpBotSnapshot());
    }
  }
  for(var id in mp.players){
    var p=mp.players[id];
    if(!p.avatar||!p.targetPos)continue;
    var k=1-Math.exp(-12*dt);
    p.pos.lerp(p.targetPos,k);
    var feetY=p.pos.y-1.68;
    p.avatar.position.set(p.pos.x,feetY,p.pos.z);
    if(p.targetRy!=null){
      var dry=((p.targetRy-p.avatar.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI;
      p.avatar.rotation.y+=dry*(1-Math.exp(-14*dt));
    }
    p.avatar.rotation.x=p.dead?-Math.PI/2.2:0;
    var moving=(p.speed||0)>0.7&&!p.dead?1:0;
    if(moving)p.walkPhase+=dt*(4+(p.speed||0)*1.1);
    animateCharacter(p.ch,p.walkPhase,moving,p.playing&&!p.dead,nowT);
    if(p.barGroup){
      p.barGroup.quaternion.copy(camera.quaternion);
      var frac=clamp((p.hp==null?100:p.hp)/Math.max(1,p.maxHp||100),0,1);
      p.barFg.scale.x=frac;p.barFg.position.x=-(1-frac)*0.5;
      p.barFg.material.color.setHex(frac>0.4?0x5ce1e6:0xff4d4d);
      p.barGroup.visible=p.avatar.position.distanceTo(playerPos)<52;
    }
    if(p.petMesh){
      var ry=p.avatar.rotation.y;
      var behind=new THREE.Vector3(Math.sin(ry)*1.7,0,Math.cos(ry)*1.7);
      var side=new THREE.Vector3(Math.cos(ry)*1.15,0,-Math.sin(ry)*1.15);
      var petTarget=p.avatar.position.clone().sub(behind).add(side);
      petTarget.y=supportHeight(petTarget.x,petTarget.z,feetY+1)+Math.abs(Math.sin(nowT*7+p.walkPhase))*0.09;
      p.petMesh.position.lerp(petTarget,1-Math.exp(-6*dt));
      var pdx=petTarget.x-p.petMesh.position.x,pdz=petTarget.z-p.petMesh.position.z;
      if(Math.hypot(pdx,pdz)>0.25)p.petMesh.rotation.y=Math.atan2(pdx,pdz);
      if(p.petMesh.userData.tail)p.petMesh.userData.tail.rotation.y=Math.sin(nowT*6)*0.55;
      p.petMesh.visible=!p.dead;
    }
  }
}
/* menu wiring + invite params (?room=CODE&seed=SEED auto-joins the same world) */
(function mpInit(){
  $("hostBtn").addEventListener("click",function(){ensureAudio();mpHost();});
  $("joinBtn").addEventListener("click",function(){ensureAudio();mpJoin();});
  $("joinInput").addEventListener("keydown",function(e){if(e.key==="Enter")mpJoin();e.stopPropagation();});
  $("playerNameInput").addEventListener("keydown",function(e){e.stopPropagation();});
  $("leaveBtn").addEventListener("click",function(){mpDisconnect();});
  $("copyRoomBtn").addEventListener("click",function(){
    var btn=this;
    var invite="AETHER STRIKE room "+mp.code+" — join the same world: ?room="+mp.code+"&seed="+SEED;
    function done(msg){btn.textContent=msg;setTimeout(function(){btn.textContent="COPY INVITE";},2200);}
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(invite).then(function(){done("COPIED ✓");}).catch(function(){done(mp.code);});
    }else done(mp.code);
  });
  try{
    var params=new URLSearchParams(window.location.search);
    var nameParam=params.get("name"),roomParam=params.get("room");
    var heroParam=params.get("hero"),petParam=params.get("pet");
    if(nameParam)$("playerNameInput").value=nameParam.slice(0,16);
    if(heroParam&&HEROES[heroParam]){
      selectedHero=heroParam;
      document.querySelectorAll(".heroBtn").forEach(function(b){
        b.classList.toggle("sel",b.getAttribute("data-hero")===heroParam);});
      setHeroPreview();updateViewmodelLook();
    }
    if(petParam&&PET_TYPES[petParam]){
      pet.type=petParam;pet.name=PET_TYPES[petParam].name;
      document.querySelectorAll(".petBtn").forEach(function(b){
        b.classList.toggle("sel",b.getAttribute("data-pet")===petParam);});
      buildPetMesh();updatePetPanel();
    }
    if(roomParam){
      var code=mpParseCode(roomParam);
      if(code){
        $("joinInput").value=code;
        mpStatus("Invite found — auto-joining room "+code+" (seed "+SEED+")…","");
        setTimeout(function(){mpJoin(code);},700);
      }
    }
  }catch(e){}
  updateViewmodelLook();
  mpSetConnectedUI();
})();


