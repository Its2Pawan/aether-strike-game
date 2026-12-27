/* Aether Strike — src/input.js
   Input PC/mobile/gamepad, minimap
   Split from the original single-file build; concatenated in order by vite.config.js
   (shared game scope preserved). See README 'Architecture'. */
/* ---------- input ---------- */
var playBtn=$("playBtn"),menu=$("menu");
document.querySelectorAll(".petBtn").forEach(function(btn){
  btn.addEventListener("click",function(){
    ensureAudio();
    pet.type=btn.getAttribute("data-pet");
    var custom=$("petNameInput").value.trim();
    pet.name=custom||PET_TYPES[pet.type].name;
    document.querySelectorAll(".petBtn").forEach(function(b){b.classList.toggle("sel",b===btn);});
    buildPetMesh();updatePetPanel();
    beep(980,0.09,"square",0.05,240);
  });
});
$("petNameInput").addEventListener("change",function(){
  pet.name=this.value.trim()||PET_TYPES[pet.type].name;
  buildPetMesh();updatePetPanel();
});
var autoFire=false,gyroOn=false,gyroLast=null;
$("autoFireBtn").addEventListener("click",function(){
  autoFire=!autoFire;this.textContent="AUTO-FIRE: "+(autoFire?"ON":"OFF");
});
$("gyroBtn").addEventListener("click",function(){
  var btn=this;
  function enable(){
    gyroOn=!gyroOn;gyroLast=null;
    btn.textContent="GYRO AIM: "+(gyroOn?"ON":"OFF");
  }
  if(typeof DeviceOrientationEvent!=="undefined"&&DeviceOrientationEvent.requestPermission){
    DeviceOrientationEvent.requestPermission().then(function(r){if(r==="granted")enable();}).catch(function(){});
  }else enable();
});
window.addEventListener("deviceorientation",function(e){
  if(!gyroOn||!playing||e.alpha==null)return;
  if(gyroLast){
    var dA=e.alpha-gyroLast.a,dB=(e.beta||0)-gyroLast.b;
    if(dA>180)dA-=360;if(dA<-180)dA+=360;
    targetYaw+=dA*0.012;
    targetPitch=clamp(targetPitch-dB*0.008,-1.45,1.45);
  }
  gyroLast={a:e.alpha,b:e.beta||0};
});
var lockGraceUntil=0;
function goFullscreenLandscape(){
  lockGraceUntil=performance.now()+1600;
  try{
    var el=document.documentElement;
    var req=el.requestFullscreen?el.requestFullscreen():null;
    var lockOrientation=function(){
      try{
        if(screen.orientation&&screen.orientation.lock){
          var lp=screen.orientation.lock("landscape");
          if(lp&&lp.catch)lp.catch(function(){});
        }
      }catch(e){}
    };
    if(req&&req.then)req.then(lockOrientation).catch(function(){});
    else lockOrientation();
  }catch(e){}
}
$("fsBtn").addEventListener("click",function(){
  ensureAudio();
  if(document.fullscreenElement){
    try{document.exitFullscreen();}catch(e){}
  }else goFullscreenLandscape();
  setTimeout(onResize,120);
});
document.addEventListener("fullscreenchange",function(){
  lockGraceUntil=performance.now()+1200;
  setTimeout(onResize,80);
  if(playing&&!chatOpen&&!isTouch&&document.pointerLockElement!==renderer.domElement){
    setTimeout(function(){if(playing&&!chatOpen)requestLock();},250);
  }
});
function requestLock(){
  if(!isTouch&&renderer.domElement.requestPointerLock){
    try{renderer.domElement.requestPointerLock();}catch(e){}
  }
}
playBtn.addEventListener("click",function(){
  ensureAudio();
  goFullscreenLandscape();
  menu.style.display="none";
  document.body.classList.remove("menuOpen");
  if(!started){
    started=true;
    applyHeroStats();
    if(typeof updateViewmodelLook==="function")updateViewmodelLook();
    speak("start",null,0.85);
    if(typeof mp!=="undefined"&&mp&&mp.role==="guest"){
      sysChat("Joined host world — same seed, same waves. Fight together!");
    }else spawnWave();
    sysChat("Welcome to Aether Valley. Seed "+SEED+".");
    sysChat("Defend the village. Loot fallen bots for ammo.");
    setTimeout(function(){addChat("Rogue-7","human spotted near the village. moving in");},1600);
  }
  playing=true;
  startMusic();
  gunGroup.visible=true;
  $("crosshair").style.opacity="1";
  requestLock();
  updateHUD();
});
document.addEventListener("pointerlockchange",function(){
  var locked=document.pointerLockElement===renderer.domElement;
  if(!locked&&started&&playing&&!chatOpen&&!isTouch&&!dead&&performance.now()>lockGraceUntil){
    playing=false;firing=false;ads=false;
    menu.style.display="flex";
    document.body.classList.add("menuOpen");
    playBtn.innerHTML="▶ &nbsp;RESUME";
  }
});
renderer.domElement.addEventListener("click",function(){
  if(started&&!playing&&menu.style.display==="none")return;
  if(started&&playing&&!chatOpen&&document.pointerLockElement!==renderer.domElement)requestLock();
});
document.addEventListener("mousemove",function(e){
  if(document.pointerLockElement!==renderer.domElement||!playing)return;
  var sens=0.0021*lerp(1,WEAPON.adsSensScale,adsBlend);
  targetYaw-=e.movementX*sens;
  targetPitch-=e.movementY*sens;
  targetPitch=clamp(targetPitch,-1.45,1.45);   // pitch clamp
  swayX=clamp(swayX-e.movementX*0.00012,-0.05,0.05);
  swayY=clamp(swayY+e.movementY*0.00012,-0.04,0.04);
});
document.addEventListener("mousedown",function(e){
  if(!playing||chatOpen)return;
  if(e.button===0&&document.pointerLockElement===renderer.domElement)firing=true;
  if(e.button===2)ads=true;
});
document.addEventListener("mouseup",function(e){
  if(e.button===0)firing=false;
  if(e.button===2)ads=false;
});
document.addEventListener("contextmenu",function(e){e.preventDefault();});
function jump(){
  if(grounded&&playing&&!dead){velY=8.2;grounded=false;beep(300,0.07,"sine",0.04,120);}
}
document.addEventListener("keydown",function(e){
  if(chatOpen){
    if(e.key==="Enter")sendChat();
    else if(e.key==="Escape")closeChat();
    return;
  }
  keys[e.code]=true;
  if(!playing)return;
  if(e.code==="Space"){jump();e.preventDefault();}
  if(e.code==="KeyR")startReload();
  if(e.code==="KeyF")melee();
  if(e.code==="KeyE")interact();
  if(e.code==="KeyB")placeBlock();
  if(e.code==="KeyG")fireGrapple();
  if(e.code==="KeyC")toggleCraft();
  if(e.code==="KeyP")cyclePetMode();
  if(e.code==="KeyQ")petAbility();
  if(e.code==="KeyH")feedPet();
  if(e.code==="Escape"&&craftOpen)toggleCraft(false);
  if(e.code==="Enter"){openChat();e.preventDefault();}
});
document.addEventListener("keyup",function(e){keys[e.code]=false;});

/* chat (local only — bots reply; no online backend in a static page) */
var chatInput=$("chatInput");
function openChat(){
  if(!started)return;
  chatOpen=true;firing=false;
  chatInput.style.display="block";chatInput.focus();
  if(document.pointerLockElement)document.exitPointerLock();
}
function closeChat(){
  chatOpen=false;chatInput.style.display="none";chatInput.value="";
  if(playing)requestLock();
}
function sendChat(){
  var text=chatInput.value.trim();
  closeChat();
  if(!text)return;
  addChat("You",text,"me");
  if(text.toLowerCase()==="/help"){sysChat("WASD move · Shift sprint · Space jump · R reload · F melee · Right-click ADS");return;}
  if(typeof mp!=="undefined"&&mp&&mp.role){
    mpBroadcast({t:"chat",name:mp.name,text:text});
    return;
  }
  setTimeout(function(){
    var alive=bots.filter(function(b){return b.alive;});
    if(alive.length)addChat(alive[Math.floor(Math.random()*alive.length)].name,
      BOT_REPLIES[Math.floor(Math.random()*BOT_REPLIES.length)]);
  },rand(700,1600));
}
$("chatBtn").addEventListener("click",function(){ensureAudio();openChat();});
$("actBtn").addEventListener("click",function(){ensureAudio();if(playing)interact();});
$("petBtn").addEventListener("click",function(){ensureAudio();if(playing)cyclePetMode();});
$("abilityBtn").addEventListener("click",function(){ensureAudio();if(playing)petAbility();});

/* share score + seed (text only; the shell owns the page link) */
$("shareBtn").addEventListener("click",function(){
  var btn=this;
  var text="AETHER STRIKE — I scored "+score+" with "+kills+" kills on wave "+wave+
    " in Aether Valley (seed "+SEED+"). Play the same world with ?seed="+SEED;
  function done(msg){btn.textContent=msg;setTimeout(function(){btn.textContent="SHARE SCORE + SEED";},2200);}
  if(navigator.share){
    navigator.share({title:"Voxel Strike",text:text}).then(function(){done("SHARED ✓");}).catch(function(){});
  }else if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(function(){done("COPIED ✓");}).catch(function(){done("COPY FAILED");});
  }else done("SEED: "+SEED);
});

/* touch controls */
(function(){
  var joy=$("joyBase"),knob=$("joyKnob"),joyId=null;
  function joyMove(e){
    var r=joy.getBoundingClientRect();
    var dx=(e.clientX-(r.left+r.width/2))/(r.width/2);
    var dy=(e.clientY-(r.top+r.height/2))/(r.height/2);
    var len=Math.hypot(dx,dy);
    if(len>1){dx/=len;dy/=len;}
    joyVec.x=dx;joyVec.y=dy;
    knob.style.transform="translate(calc(-50% + "+(dx*38)+"px),calc(-50% + "+(dy*38)+"px))";
  }
  joy.addEventListener("pointerdown",function(e){joyId=e.pointerId;joy.setPointerCapture(e.pointerId);joyMove(e);ensureAudio();});
  joy.addEventListener("pointermove",function(e){if(e.pointerId===joyId)joyMove(e);});
  function joyEnd(e){if(e.pointerId===joyId){joyId=null;joyVec.x=joyVec.y=0;knob.style.transform="translate(-50%,-50%)";}}
  joy.addEventListener("pointerup",joyEnd);joy.addEventListener("pointercancel",joyEnd);
  var lookId=null,lastX=0,lastY=0;
  renderer.domElement.addEventListener("pointerdown",function(e){
    if(!isTouch||!playing)return;
    lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;ensureAudio();
  });
  renderer.domElement.addEventListener("pointermove",function(e){
    if(e.pointerId!==lookId||!playing)return;
    var sens=0.0042*lerp(1,WEAPON.adsSensScale,adsBlend);
    targetYaw-=(e.clientX-lastX)*sens;
    targetPitch=clamp(targetPitch-(e.clientY-lastY)*sens,-1.45,1.45);
    lastX=e.clientX;lastY=e.clientY;
  });
  function lookEnd(e){if(e.pointerId===lookId)lookId=null;}
  renderer.domElement.addEventListener("pointerup",lookEnd);
  renderer.domElement.addEventListener("pointercancel",lookEnd);
  function hold(id,on,off){
    var el=$(id);
    el.addEventListener("pointerdown",function(e){e.preventDefault();ensureAudio();on();});
    el.addEventListener("pointerup",function(){off&&off();});
    el.addEventListener("pointercancel",function(){off&&off();});
    el.addEventListener("pointerleave",function(){off&&off();});
  }
  hold("fireBtn",function(){if(playing)firing=true;},function(){firing=false;});
  hold("jumpBtn",function(){jump();});
  hold("reloadBtn",function(){if(playing)startReload();});
  hold("adsBtn",function(){ads=!ads;$("adsBtn").className="touch touchBtn"+(ads?" on":"");});
})();

/* ---------- minimap ---------- */
var minimapBase=(function(){
  var cv=document.createElement("canvas");cv.width=cv.height=132;
  var ctx=cv.getContext("2d");
  for(var py=0;py<132;py+=3)for(var px=0;px<132;px+=3){
    var x=(px/132-0.5)*2*WORLD,z=(py/132-0.5)*2*WORLD,h=heightAt(x,z);
    var ld=Math.hypot((x-LAKE.x)/LAKE.rx,(z-LAKE.z)/LAKE.rz);
    ctx.fillStyle=ld<0.85?"#2b7fb8":h<0.75?"#d8bd7a":h>9.6?"#f2f5f7":h>7.2?"#85898f":h>5.4?"#6b8c4d":"#4d9e42";
    ctx.fillRect(px,py,3,3);
  }
  ctx.fillStyle="#e8dcc0";
  houseSpots.forEach(function(hs){
    ctx.fillRect((hs[0]/(2*WORLD)+0.5)*132-3,(hs[1]/(2*WORLD)+0.5)*132-3,6,6);
  });
  return cv;
})();
function drawMinimap(){
  var cv=$("minimap"),ctx=cv.getContext("2d");
  ctx.drawImage(minimapBase,0,0,264,264);
  function dot(x,z,color,r){
    ctx.fillStyle=color;ctx.beginPath();
    ctx.arc((x/(2*WORLD)+0.5)*264,(z/(2*WORLD)+0.5)*264,r,0,6.283);ctx.fill();
  }
  loot.forEach(function(l){dot(l.group.position.x,l.group.position.z,"#7ee787",4);});
  if(typeof POIS!=="undefined")POIS.forEach(function(poi){dot(poi.x,poi.z,poi.color,4);});
  if(typeof chests!=="undefined")chests.forEach(function(ch){if(!ch.opened)dot(ch.x,ch.z,"#ffd93d",3.5);});
  if(typeof supplyDrop!=="undefined"&&supplyDrop)dot(supplyDrop.group.position.x,supplyDrop.group.position.z,"#5ce1e6",6);
  bots.forEach(function(b){if(b.alive)dot(b.group.position.x,b.group.position.z,b.isBoss?"#ff2222":"#ff4d4d",b.isBoss?9:5);});
  if(typeof mp!=="undefined"&&mp)for(var mpid in mp.players){
    var rpp=mp.players[mpid];if(rpp.pos)dot(rpp.pos.x,rpp.pos.z,"#5ce1e6",6);
  }
  var px=(playerPos.x/(2*WORLD)+0.5)*264,pz=(playerPos.z/(2*WORLD)+0.5)*264;
  ctx.save();ctx.translate(px,pz);ctx.rotate(-yaw);
  ctx.fillStyle="#ffffff";ctx.strokeStyle="#111";ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(7,8);ctx.lineTo(0,4);ctx.lineTo(-7,8);ctx.closePath();
  ctx.fill();ctx.stroke();ctx.restore();
}

