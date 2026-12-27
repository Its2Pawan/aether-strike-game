/* Aether Strike — src/combat.js
   Player combat, hero preview, voice lines EN/HI/JA
   Split from the original single-file build; concatenated in order by vite.config.js
   (shared game scope preserved). See README 'Architecture'. */
/* ---------- player combat ---------- */
var raycaster=new THREE.Raycaster();
function damagePlayer(amount,fromPos){
  if(dead||!playing)return;
  if(typeof inventory!=="undefined"&&inventory.armor>0){
    var absorbed=Math.min(inventory.armor,amount*0.6);
    inventory.armor-=absorbed;amount-=absorbed;updateInventory();
  }
  hp-=amount;lastHurtAt=nowT;
  var hd=$("hitDir");
  if(hd){
    var ang=fromPos?Math.atan2(fromPos.x-playerPos.x,fromPos.z-playerPos.z):rand(0,6.28);
    hd.style.transform="translate(-50%,-50%) rotate("+((ang+yaw+Math.PI)*57.3)+"deg)";
    hd.style.opacity="1";
    setTimeout(function(){hd.style.opacity="0";},650);
  }
  if(hp>0&&hp<maxHp*0.3&&!lowHpWarned){lowHpWarned=true;speak("lowhp",null,1.0);}
  if(hp>maxHp*0.55)lowHpWarned=false;
  trauma=Math.min(1,trauma+(amount>12?0.45:0.28));   // trauma tiers
  tone(130,0.16,"sawtooth",0.08,0,sfxGain,-55,900);noiseHit(0.12,0.14,"bandpass",480,0,sfxGain,1,200);
  var d=$("damage");d.style.opacity="1";
  setTimeout(function(){d.style.opacity=hp<32?"0.55":"0";},140);
  beep(140,0.15,"sawtooth",0.09,-60);
  updateHUD();
  if(hp<=0){
    dead=true;deadTimer=3;hp=0;
    score=Math.max(0,score-100);
    $("respawn").style.display="flex";
    sysChat("You were downed. -100 score.");
    speak("death",null,0.65);
    killfeed("Bots downed you  -100");
    updateHUD();
  }
}
function startReload(){
  if(reloading>0||mag>=WEAPON.magSize||reserve<=0)return;
  reloading=WEAPON.reloadTime;
  sfxReload();
  updateHUD();
}
function shoot(){
  if(mag<=0){beep(900,0.05,"square",0.04);startReload();return;}
  mag--;gunKick=1;
  recoilPitch+=WEAPON.recoil*(ads?0.6:1);
  targetYaw+=rand(-0.0025,0.0025);
  trauma=Math.min(1,trauma+0.045);
  muzzleFlash.visible=true;muzzleFlash.material.rotation=rand(0,6.28);
  muzzleLight.intensity=2.4;
  setTimeout(function(){muzzleFlash.visible=false;muzzleLight.intensity=0;},42);
  sfxGunshot(1,false);
  burst(camera.position.clone().add(new THREE.Vector3(Math.cos(yaw)*0.3,-0.15,-Math.sin(yaw)*0.3)),0xd9a441,1,1.6,1.8);
  var spread=lerp(WEAPON.spreadHip,WEAPON.spreadAds,adsBlend);
  var dir=new THREE.Vector3(rand(-spread,spread),rand(-spread,spread),-1).normalize();
  dir.applyQuaternion(camera.quaternion);
  raycaster.set(camera.position,dir);
  raycaster.far=140;
  var hits=raycaster.intersectObjects(hitMeshes,false);
  var chunkHits=chunkMesh?raycaster.intersectObject(chunkMesh,false):[];
  var treeHits=trunkMesh?raycaster.intersectObject(trunkMesh,false):[];
  var placedHits=placedBlocks.length?raycaster.intersectObjects(placedBlocks.map(function(pb){return pb.mesh;}),false):[];
  var nearestExtra=null;
  if(treeHits.length&&treeHits[0].instanceId!=null)nearestExtra={kind:"tree",hit:treeHits[0]};
  if(placedHits.length&&(!nearestExtra||placedHits[0].distance<nearestExtra.hit.distance))
    nearestExtra={kind:"placed",hit:placedHits[0]};
  if(nearestExtra&&(!hits.length||nearestExtra.hit.distance<hits[0].distance)&&
     (!chunkHits.length||nearestExtra.hit.distance<chunkHits[0].distance)){
    end=nearestExtra.hit.point.clone();
    if(nearestExtra.kind==="tree")damageTree(nearestExtra.hit.instanceId,WEAPON.damage,end);
    else damagePlaced(nearestExtra.hit.object,WEAPON.damage,end);
    var muzzleWorld2=new THREE.Vector3();muzzleFlash.getWorldPosition(muzzleWorld2);
    spawnTracer(muzzleWorld2,end,0xffd97a);
    if(typeof mpBroadcast==="function")mpBroadcast({t:"shot",from:[muzzleWorld2.x,muzzleWorld2.y,muzzleWorld2.z],to:[end.x,end.y,end.z]});
    updateHUD();
    if(mag===0)startReload();
    return;
  }
  var end=camera.position.clone().addScaledVector(dir,110);
  if(chunkHits.length&&chunkHits[0].instanceId!=null&&
     (!hits.length||chunkHits[0].distance<hits[0].distance)){
    end=chunkHits[0].point.clone();
    damageChunk(chunkHits[0].instanceId,WEAPON.damage,end);
  }else if(hits.length){
    var hit=hits[0],bot=hit.object.userData.bot,head=hit.object.userData.part==="head";
    end=hit.point.clone();
    var fall=1-smooth(WEAPON.falloffStart,WEAPON.falloffEnd,hit.distance)*(1-WEAPON.falloffMin);
    var dmg=WEAPON.damage*fall*(head?WEAPON.headshotMult:1);
    sfxHit(head);
    damageBot(bot,dmg,head,dir,false);
  }else{
    var gy=heightAt(end.x,end.z);
    if(end.y<gy)end.y=gy;
    burst(end,0xcbb98a,4,2,1);
  }
  var muzzleWorld=new THREE.Vector3();
  muzzleFlash.getWorldPosition(muzzleWorld);
  spawnTracer(muzzleWorld,end,0xffd97a);
  if(typeof mpBroadcast==="function")mpBroadcast({t:"shot",from:[muzzleWorld.x,muzzleWorld.y,muzzleWorld.z],to:[end.x,end.y,end.z]});
  updateHUD();
  if(mag===0)startReload();
}
function melee(){
  if(meleeTimer>0)return;
  meleeTimer=0.45;gunKick=0.6;
  if(typeof mpBroadcast==="function")mpBroadcast({t:"melee"});
  noiseHit(0.14,0.13,"bandpass",1100,0,sfxGain,1.4,320);
  var fwd=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
  var best=null,bestD=3.4;
  bots.forEach(function(bot){
    if(!bot.alive)return;
    var to=bot.group.position.clone().sub(playerPos);to.y=0;
    var d=to.length();
    if(d<bestD&&to.normalize().dot(fwd)>0.45){best=bot;bestD=d;}
  });
  if(best)damageBot(best,75,false,fwd,true);
  else{
    for(var ci=0;ci<chunkData.length;ci++){
      var ch=chunkData[ci];
      if(!ch.alive)continue;
      var toC=new THREE.Vector3(ch.x-playerPos.x,0,ch.z-playerPos.z);
      if(toC.length()<3.2&&toC.normalize().dot(fwd)>0.4){damageChunk(ci,75,null);break;}
    }
  }
}

/* ---------- hero select preview ---------- */
var HEROES={
  soldier:{hp:100,speed:1,stamina:100,opts:{skin:0xe0ac69,shirt:0x3d6b35,pants:0x2e4053,hairStyle:"cap",hairColor:0x1b1b1b,expression:"determined",accent:0xffb62e,eyeColor:0x4a2f18,build:1,height:1,gun:true}},
  scout:{hp:80,speed:1.18,stamina:130,opts:{skin:0xc68642,shirt:0x117a8a,pants:0x1b2631,hairStyle:"bun",hairColor:0x3b2a1a,expression:"grin",accent:0x5ce1e6,eyeColor:0x1d4e6e,build:0.88,height:0.96,gun:true}},
  heavy:{hp:150,speed:0.85,stamina:90,opts:{skin:0x8d5524,shirt:0x7b241c,pants:0x1b1b1b,hairStyle:"bald",hairColor:0x2a1c10,expression:"angry",accent:0xff8a5c,beard:true,eyeColor:0x222222,build:1.32,height:1.08,gun:true}}
};
var selectedHero="soldier";
var heroPreview=(function(){
  try{
    var cv=document.getElementById("heroCanvas");
    var r=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});
    r.setPixelRatio(Math.min(window.devicePixelRatio||1,2));r.setSize(360,440,false);
    r.outputColorSpace=THREE.SRGBColorSpace;r.setClearColor(0x000000,0);
    var sc=new THREE.Scene();
    var cam=new THREE.PerspectiveCamera(36,360/440,0.1,50);
    cam.position.set(2.15,2.0,4.35);cam.lookAt(0,1.32,0);
    sc.add(new THREE.HemisphereLight(0xcfe8ff,0x33482a,1.1));
    var key=new THREE.DirectionalLight(0xfff2d8,2.4);key.position.set(3,5,4);sc.add(key);
    var rim=new THREE.DirectionalLight(0x7ee7ff,1.1);rim.position.set(-4,3,-3);sc.add(rim);
    var fill=new THREE.PointLight(0xffb62e,6,12);fill.position.set(0,2.4,3.2);sc.add(fill);
    var disc=new THREE.Mesh(new THREE.CylinderGeometry(1.25,1.4,0.18,24),
      new THREE.MeshStandardMaterial({color:0x2e4a34,roughness:0.9}));
    disc.position.y=-0.09;sc.add(disc);
    var ring=new THREE.Mesh(new THREE.TorusGeometry(1.3,0.045,8,40),
      new THREE.MeshStandardMaterial({color:0xffb62e,emissive:0xffb62e,emissiveIntensity:0.7}));
    ring.rotation.x=Math.PI/2;ring.position.y=0.02;sc.add(ring);
    return {renderer:r,scene:sc,camera:cam,hero:null,frame:0};
  }catch(e){return null;}
})();
function setHeroPreview(){
  if(!heroPreview)return;
  if(heroPreview.hero)heroPreview.scene.remove(heroPreview.hero.group);
  heroPreview.hero=buildCharacter(HEROES[selectedHero].opts);
  heroPreview.hero.poseAim=true;
  heroPreview.hero.group.rotation.y=0.35;
  heroPreview.scene.add(heroPreview.hero.group);
}
setHeroPreview();
document.querySelectorAll(".heroBtn").forEach(function(btn){
  btn.addEventListener("click",function(){
    ensureAudio();
    selectedHero=btn.getAttribute("data-hero");
    document.querySelectorAll(".heroBtn").forEach(function(b){b.classList.toggle("sel",b===btn);});
    setHeroPreview();
    if(typeof updateViewmodelLook==="function")updateViewmodelLook();
    beep(740,0.07,"square",0.05);
  });
});
function applyHeroStats(){
  var h=HEROES[selectedHero];
  maxHp=h.hp;speedMult=h.speed;maxStamina=h.stamina;
  hp=maxHp;stamina=maxStamina;
}
/* ---------- voice lines (Web Speech API, no audio files) ---------- */
var voiceLang="en",voiceMuted=false,subtitleTimer=null;
try{
  var navLang=(navigator.language||"en").toLowerCase();
  if(navLang.indexOf("hi")===0)voiceLang="hi";
  else if(navLang.indexOf("ja")===0)voiceLang="ja";
}catch(e){}
var VOICE_LINES={
  en:{tag:"en-US",start:"Aether Strike. Defend the village.",
    wave:function(n){return "Wave "+n+". Hold the village!";},
    streak:"Kill streak. Outstanding!",
    lowhp:"Health critical. Take cover!",
    clear:"Wave cleared. Good work.",
    death:"You are down. Respawning.",
    respawn:"Back in the fight. Move!",petEvent:"Evolution trial started!",evolved:"Your pet evolved!"},
  hi:{tag:"hi-IN",start:"एथर स्ट्राइक। गाँव बचाओ।",
    wave:function(n){return "वेव "+n+"। गाँव बचाओ!";},
    streak:"किल स्ट्रीक! शानदार!",
    lowhp:"सेहत कम है। आड़ लो!",
    clear:"वेव साफ़। बढ़िया!",
    death:"तुम गिर गए। वापस आ रहे हो।",
    respawn:"फिर लड़ाई में। चलो!",petEvent:"इवोल्यूशन ट्रायल शुरू!",evolved:"पेट विकसित हो गया!"},
  ja:{tag:"ja-JP",start:"エーテルストライク。村を守れ。",
    wave:function(n){return "ウェーブ"+n+"。村を守れ！";},
    streak:"キルストリーク！見事だ！",
    lowhp:"体力危険。隠れろ！",
    clear:"ウェーブクリア。よくやった。",
    death:"ダウン。復帰中。",
    respawn:"戦線復帰。前進！",petEvent:"進化トライアル開始！",evolved:"ペットが進化した！"}
};
/* pick the most natural voice the device offers for the language:
   Google/Microsoft "Natural/Neural" first, then any exact-locale voice.
   speechSynthesis cannot be routed through WebAudio, so the radio feel
   comes from comms beeps + static around the line and music ducking. */
function bestVoice(lang){
  try{
    var voices=window.speechSynthesis.getVoices()||[];
    var want=(VOICE_LINES[lang]||VOICE_LINES.en).tag.toLowerCase();
    var best=null,bestScore=-1;
    voices.forEach(function(v){
      var vl=(v.lang||"").toLowerCase().replace("_","-");
      if(vl.indexOf(lang)!==0)return;
      var name=(v.name||"").toLowerCase(),score=0;
      if(vl===want)score+=30;
      if(/natural|neural|premium|enhanced/.test(name))score+=60;
      if(/google/.test(name))score+=45;
      if(/microsoft/.test(name))score+=40;
      if(/aria|jenny|guy|christopher|eric|ana|zira|david|swara|madhur|nanami|keita/.test(name))score+=25;
      if(v.localService===false)score+=12;
      if(/espeak|festival|robot/.test(name))score-=60;
      if(score>bestScore){bestScore=score;best=v;}
    });
    return best;
  }catch(e){return null;}
}
if("speechSynthesis" in window){
  try{window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged=function(){window.speechSynthesis.getVoices();};
  }catch(e){}
}
var lastSpeakAt=0;
function speak(event,arg,pitch){
  var pack=VOICE_LINES[voiceLang]||VOICE_LINES.en;
  var line=typeof pack[event]==="function"?pack[event](arg):pack[event];
  if(!line)return;
  var sub=$("subtitle");
  sub.textContent=line;sub.style.opacity="1";
  if(subtitleTimer)clearTimeout(subtitleTimer);
  subtitleTimer=setTimeout(function(){sub.style.opacity="0";},3200);
  if(voiceMuted||!("speechSynthesis" in window))return;
  var nowMs=Date.now();
  if(nowMs-lastSpeakAt<1400&&event!=="death"&&event!=="lowhp")return; /* fewer lines, no spam */
  try{
    if(window.speechSynthesis.speaking&&event!=="death"&&event!=="lowhp")return;
    lastSpeakAt=nowMs;
    ensureAudio();
    radioBeep(true);
    if(musicGain&&audioCtx){ /* duck music under the announcer */
      var t0=audioCtx.currentTime;
      musicGain.gain.cancelScheduledValues(t0);
      musicGain.gain.setValueAtTime(musicGain.gain.value,t0);
      musicGain.gain.linearRampToValueAtTime((musicOn?VOL.music:0)*0.35,t0+0.12);
      musicGain.gain.linearRampToValueAtTime(musicOn?VOL.music:0,t0+2.6);
    }
    var utter=new SpeechSynthesisUtterance(line);
    utter.lang=pack.tag;
    var v=bestVoice(voiceLang);
    if(v)utter.voice=v;
    utter.pitch=clamp(pitch||0.82,0.6,1.25);   /* commander voice, not chipmunk/robot */
    utter.rate=0.95;
    utter.volume=clamp(VOL.voice,0,1);
    utter.onend=function(){radioBeep(false);};
    utter.onerror=function(){radioBeep(false);};
    setTimeout(function(){try{window.speechSynthesis.speak(utter);}catch(e){}},170);
  }catch(e){}
}
function refreshVoiceUI(){
  document.querySelectorAll(".langBtn").forEach(function(b){
    b.classList.toggle("sel",b.getAttribute("data-lang")===voiceLang);
  });
  $("muteBtn").textContent=voiceMuted?"UNMUTE":"MUTE";
  $("voiceBtn").textContent="VOICE: "+(voiceMuted?"OFF":"ON");
}
document.querySelectorAll(".langBtn").forEach(function(btn){
  btn.addEventListener("click",function(){
    voiceLang=btn.getAttribute("data-lang");voiceMuted=false;refreshVoiceUI();
    speak("start",null,0.85);
  });
});
function toggleMute(){voiceMuted=!voiceMuted;refreshVoiceUI();
  if(voiceMuted&&"speechSynthesis" in window)try{window.speechSynthesis.cancel();}catch(e){}}
$("muteBtn").addEventListener("click",toggleMute);
$("voiceBtn").addEventListener("click",toggleMute);
$("musicBtn").addEventListener("click",function(){
  musicOn=!musicOn;
  this.textContent="MUSIC: "+(musicOn?"ON":"OFF");
  if(musicGain)musicGain.gain.value=musicOn?VOL.music:0;
  if(musicOn)startMusic();
});
refreshVoiceUI();
document.addEventListener("pointerdown",function(e){
  ensureAudio();
  if(e.target&&e.target.closest&&e.target.closest("button"))sfxUI(true);
});
document.querySelectorAll(".heroBtn,.petBtn,.langBtn").forEach(function(b){
  b.addEventListener("mouseenter",function(){ensureAudio();sfxUI(false);});
});
[["volSfx","sfx"],["volMusic","music"],["volVoice","voice"]].forEach(function(pair){
  var el=$(pair[0]);if(!el)return;
  el.addEventListener("input",function(){
    ensureAudio();
    VOL[pair[1]]=this.value/100;
    if(pair[1]==="sfx"&&sfxGain)sfxGain.gain.value=VOL.sfx;
    if(pair[1]==="music"&&musicGain)musicGain.gain.value=musicOn?VOL.music:0;
    if(pair[1]==="voice"&&voiceGain)voiceGain.gain.value=VOL.voice;
    if(pair[1]==="sfx")sfxUI(true);
  });
});
