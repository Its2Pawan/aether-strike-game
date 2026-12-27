/* Aether Strike — src/loop.js
   Main loop
   Split from the original single-file build; concatenated in order by vite.config.js
   (shared game scope preserved). See README 'Architecture'. */
/* ---------- main loop ---------- */
var lastFrameMs=performance.now();
var skyDay=new THREE.Color(0x87bfe8),skyDusk=new THREE.Color(0xf2a65a),skyNight=new THREE.Color(0x16263f),
    fogDay=new THREE.Color(0xa8cbe8),tmpSky=new THREE.Color();
function updateEnvironment(dt){
  dayT=(dayT+dt/300)%1;                       // full day cycle, 5 minutes
  var ang=dayT*Math.PI*2-Math.PI/2;
  var elev=Math.sin(ang),azim=Math.cos(ang);
  var sunDir=new THREE.Vector3(azim,Math.max(elev,-0.25),0.45).normalize();
  sun.position.copy(playerPos).addScaledVector(sunDir,130);
  sun.target.position.copy(playerPos);
  var dayAmt=smooth(-0.05,0.45,elev);
  var duskAmt=1-Math.abs(elev);
  sun.intensity=lerp(0.25,2.6,dayAmt);
  sun.color.setHSL(0.11,lerp(0.85,0.35,dayAmt),lerp(0.6,0.88,dayAmt));
  hemi.intensity=lerp(0.32,0.85,dayAmt);
  tmpSky.copy(skyNight).lerp(skyDay,dayAmt);
  if(elev>-0.15&&elev<0.35)tmpSky.lerp(skyDusk,(1-Math.abs(elev-0.1)/0.25)*0.55);
  scene.background.copy(tmpSky);
  scene.fog.color.copy(tmpSky).lerp(fogDay,0.35*dayAmt);
  sunSprite.position.copy(playerPos).addScaledVector(sunDir,300);
  sunSprite.material.opacity=clamp(elev+0.25,0,1);
  clouds.forEach(function(c){
    c.position.x+=dt*1.1;
    if(c.position.x>130)c.position.x=-130;
  });
  water.material.uniforms.time.value=nowT;
  var shaftOpacity=clamp(elev,0,1)*0.13*(1-dayAmt*0.35);
  lightShafts.forEach(function(sh,i){
    sh.material.opacity=shaftOpacity*(0.7+0.3*Math.sin(nowT*0.4+i*1.7));
    sh.rotation.y=Math.atan2(sunDir.x,sunDir.z)+i*0.35;
  });
  if(typeof starPoints!=="undefined"){
    starPoints.material.opacity=clamp(0.25-elev,0,1)*0.95;
    starPoints.position.copy(playerPos);
    moonSprite.position.copy(playerPos).addScaledVector(sunDir,-290);
    moonSprite.material.opacity=clamp(0.2-elev,0,1);
    fireflies.material.opacity=clamp(0.15-elev,0,1)*(0.55+0.45*Math.sin(nowT*2.6));
    fireflies.position.y=Math.sin(nowT*0.7)*0.35;
    if(window.__lanterns)window.__lanterns.forEach(function(pl){pl.intensity=clamp(0.35-elev,0,1)*2.2;});
    if(window.__campfire&&Math.random()<dt*6){
      burst(new THREE.Vector3(window.__campfire.x,window.__campfire.y+0.7,window.__campfire.z),0xff8a3c,2,1,2.2);
    }
  }
  dustPoints.rotation.y=nowT*0.008;
  dustPoints.position.y=Math.sin(nowT*0.35)*0.5;
}
function updatePlayer(dt){
  var fwdIn=dead||chatOpen?0:(keys.KeyW?1:0)-(keys.KeyS?1:0)-joyVec.y;
  var strafeIn=dead||chatOpen?0:(keys.KeyD?1:0)-(keys.KeyA?1:0)+joyVec.x;
  var len=Math.hypot(fwdIn,strafeIn);
  if(len>1){fwdIn/=len;strafeIn/=len;}
  var wantSprint=(keys.ShiftLeft||keys.ShiftRight||len>0.92&&isTouch)&&fwdIn>0.1&&!ads;
  var sprinting=wantSprint&&!exhausted&&stamina>0;
  if(sprinting){stamina-=26*dt;if(stamina<=0){stamina=0;exhausted=true;}}
  else{stamina=Math.min(maxStamina,stamina+17*dt);if(exhausted&&stamina>30)exhausted=false;}
  var groundH=heightAt(playerPos.x,playerPos.z);
  var wading=groundH<0.35;
  var speed=(sprinting?9.2:5.6)*speedMult*(ads?0.55:1)*(wading?0.55:1);
  var sinY=Math.sin(yaw),cosY=Math.cos(yaw);
  var wish=new THREE.Vector3(
    (-sinY*fwdIn+cosY*strafeIn)*speed,0,
    (-cosY*fwdIn-sinY*strafeIn)*speed);
  var accel=grounded?11:2.2;
  var k=1-Math.exp(-accel*dt);                 // frame-rate independent smoothing
  playerVel.x=lerp(playerVel.x,wish.x,k);
  playerVel.z=lerp(playerVel.z,wish.z,k);
  playerPos.x+=playerVel.x*dt;
  playerPos.z+=playerVel.z*dt;
  playerPos.x=clamp(playerPos.x,-79,79);
  playerPos.z=clamp(playerPos.z,-79,79);
  obstacles.forEach(function(o){
    var dx=playerPos.x-o.x,dz=playerPos.z-o.z,d=Math.hypot(dx,dz),rr=o.r+0.55;
    if(d>0.001&&d<rr){playerPos.x=o.x+dx/d*rr;playerPos.z=o.z+dz/d*rr;}
  });
  var eyeGround=supportHeight(playerPos.x,playerPos.z,playerPos.y-1.68)+1.68;
  if(!grounded||playerPos.y>eyeGround+0.02){
    velY-=22*dt;
    playerPos.y+=velY*dt;
    if(playerPos.y<=eyeGround){
      playerPos.y=eyeGround;
      if(velY<-5){landVel=velY*0.028;trauma=Math.min(1,trauma+clamp(-velY*0.012,0.08,0.3));noiseBurst(0.08,0.12,500);}
      if(velY<-19&&!zipState)damagePlayer(Math.round((-velY-18)*1.6));
      velY=0;grounded=true;
    }
  }else{
    playerPos.y=lerp(playerPos.y,eyeGround,1-Math.exp(-18*dt));
    grounded=true;velY=0;
  }
  /* head-bob / body bounce */
  var hSpeed=Math.hypot(playerVel.x,playerVel.z);
  if(grounded&&hSpeed>0.6){
    var prevBob=bobPhase;
    bobPhase+=dt*hSpeed*(sprinting?1.85:1.55);
    if(Math.floor(prevBob/Math.PI)!==Math.floor(bobPhase/Math.PI)&&playing){
      var surfY=heightAt(playerPos.x,playerPos.z);
      var surf=playerPos.y-1.68>surfY+0.6?"wood":(surfY<1.4?"sand":(surfY>13?"snow":"grass"));
      sfxFootstep(surf,typeof sprinting!=="undefined"&&sprinting);
    }
  }
  var bobAmt=reduced?0.25:1;
  var bobY=Math.sin(bobPhase*2)*0.038*clamp(hSpeed/6,0,1.4)*bobAmt;
  var bobX=Math.cos(bobPhase)*0.026*clamp(hSpeed/6,0,1.4)*bobAmt;
  /* landing squash spring */
  landVel+=(-landDip*90-landVel*11)*dt;
  landDip+=landVel*dt;
  lean=lerp(lean,-strafeIn*0.032*(reduced?0.3:1),1-Math.exp(-9*dt));
  /* look smoothing + recoil + trauma shake */
  var lk=1-Math.exp(-26*dt);
  yaw=lerp(yaw,targetYaw,lk);
  pitch=lerp(pitch,targetPitch,lk);
  recoilPitch=lerp(recoilPitch,0,1-Math.exp(-9*dt));
  trauma=Math.max(0,trauma-dt*1.7);
  var shake=reduced?0:trauma*trauma;
  var shX=Math.sin(nowT*67)*0.035*shake,shY=Math.cos(nowT*59)*0.035*shake;
  camera.position.set(
    playerPos.x+Math.cos(yaw)*bobX,
    playerPos.y+bobY+landDip,
    playerPos.z-Math.sin(yaw)*bobX);
  camera.rotation.order="YXZ";
  camera.rotation.set(pitch+recoilPitch+shX,yaw+shY,lean+shX*0.6);
  /* ADS blend + FOV */
  adsBlend=lerp(adsBlend,ads&&playing?1:0,1-Math.exp(-13*dt));
  var targetFov=lerp(sprinting?baseFov+7:baseFov,WEAPON.adsFov,adsBlend);
  if(Math.abs(camera.fov-targetFov)>0.05){
    camera.fov=lerp(camera.fov,targetFov,1-Math.exp(-11*dt));
    camera.updateProjectionMatrix();
  }
  /* gun sway / bob / kick / reload tilt / melee swing */
  gunKick=lerp(gunKick,0,1-Math.exp(-14*dt));
  swayX=lerp(swayX,0,1-Math.exp(-8*dt));
  swayY=lerp(swayY,0,1-Math.exp(-8*dt));
  meleeTimer=Math.max(0,meleeTimer-dt);
  var meleeSwing=meleeTimer>0?Math.sin((0.45-meleeTimer)/0.45*Math.PI):0;
  var reloadTilt=reloading>0?Math.sin((1-reloading/WEAPON.reloadTime)*Math.PI)*0.85:0;
  sprintBlend=lerp(sprintBlend,(sprinting&&!ads&&hSpeed>4)?1:0,1-Math.exp(-7*dt));
  petGestureTimer=Math.max(0,petGestureTimer-dt);
  var gesture=petGestureTimer>0?Math.sin((0.7-petGestureTimer)/0.7*Math.PI):0;
  var breathe=Math.sin(nowT*1.8)*0.006*(1-adsBlend)*(reduced?0.3:1);
  var gx=lerp(0.19,0,adsBlend)+swayX*(1-adsBlend)+bobX*0.7-sprintBlend*0.045+Math.cos(nowT*1.35)*0.004*(1-adsBlend);
  var gy=lerp(-0.215,-0.104,adsBlend)+swayY*(1-adsBlend)+bobY*0.55-landDip*0.4+breathe-sprintBlend*0.085;
  gunGroup.position.set(gx,gy,lerp(-0.64,-0.58,adsBlend)+gunKick*0.07-meleeSwing*0.22);
  gunGroup.rotation.set(gunKick*0.09+reloadTilt*0.55-meleeSwing*0.7-sprintBlend*0.32,
    -0.055*(1-adsBlend)+swayX*1.4-meleeSwing*0.9+sprintBlend*0.42,reloadTilt*0.3+sprintBlend*0.16);
  /* reload: left hand pulls magazine out and seats a fresh one; pet gesture raises left hand */
  var reloadPhase=reloading>0?1-reloading/WEAPON.reloadTime:0;
  var magOff=reloading>0?Math.sin(clamp((reloadPhase-0.08)/0.74,0,1)*Math.PI):0;
  if(gunParts.mag){
    gunParts.mag.position.y=gunParts.magBaseY-magOff*0.2;
    gunParts.mag.rotation.x=magOff*0.45;
  }
  if(gunParts.armL){
    gunParts.armL.position.set(-gesture*0.09,-0.19*magOff+gesture*0.17,0.33*magOff-gesture*0.04);
    gunParts.armL.rotation.z=gesture*0.45;
    gunParts.armL.rotation.x=-gesture*0.35;
  }
  if(gunParts.orb){
    gunParts.orb.visible=gesture>0.03;
    var orbS=0.6+gesture*0.9+Math.sin(nowT*14)*0.12;
    gunParts.orb.scale.set(orbS,orbS,orbS);
  }
  if(gunParts.bolt)gunParts.bolt.position.z=0.06+gunKick*0.055;
  /* firing on a scheduled clock (fps-shooter) */
  if(firing&&reloading<=0&&!dead){
    if(nowT<nextShotAt-0.25)nextShotAt=nowT;
    while(nowT>=nextShotAt){
      shoot();
      nextShotAt+=WEAPON.fireInterval;
      if(mag<=0)break;
    }
  }else if(nowT>nextShotAt)nextShotAt=nowT;
  if(reloading>0){
    reloading-=dt;
    if(reloading<=0){
      var take=Math.min(WEAPON.magSize-mag,reserve);
      mag+=take;reserve-=take;
      beep(700,0.07,"square",0.05);
    }
    updateHUD();
  }
  /* health regen */
  if(hp>0&&hp<maxHp&&nowT-lastHurtAt>5){
    hp=Math.min(maxHp,hp+9*dt);
    if(hp>32)$("damage").style.opacity="0";
    updateHUD();
  }
  if(Math.floor(nowT*8)!==Math.floor((nowT-dt)*8))updateHUD();
}
function updateLoot(dt){
  loot=loot.filter(function(l){
    l.t+=dt;
    l.group.rotation.y+=dt*2.4;
    l.group.position.y=heightAt(l.group.position.x,l.group.position.z)+0.8+Math.sin(l.t*3)*0.14;
    var d=Math.hypot(l.group.position.x-playerPos.x,l.group.position.z-playerPos.z);
    if(d<1.7&&playing&&!dead){
      if(l.type==="ammo"){reserve+=36;killfeed("+36 ammo");}
      else{hp=Math.min(maxHp,hp+40);killfeed("+40 health");}
      beep(990,0.1,"sine",0.07,220);
      burst(l.group.position,l.type==="ammo"?0x7ee787:0xff8a8a,12,3,2);
      scene.remove(l.group);updateHUD();
      return false;
    }
    return true;
  });
}
var frameCounter=0;
renderer.setAnimationLoop(function(){
  frameCounter++;
  renderer.shadowMap.needsUpdate=(frameCounter%(softwareGL?8:2)===0);
  var nowMs=performance.now();var rawDt=Math.min((nowMs-lastFrameMs)/1000,0.05);lastFrameMs=nowMs;
  if(softwareGL&&frameCounter%(!started?4:2)!==0)return;
  try{
    var timeScale=1;
    if(hitstop>0){hitstop-=rawDt;timeScale=0.1;}
    var dt=rawDt*timeScale;
    nowT+=dt;
    /* FPS counter */
    fpsFrames++;fpsTimer+=rawDt;
    if(fpsTimer>=0.5){
      var avgFps=fpsFrames/fpsTimer;
      $("fpsVal").textContent=Math.round(avgFps)+" FPS";
      fpsFrames=0;fpsTimer=0;
      qualityCooldown=Math.max(0,qualityCooldown-0.5);
      if(playing&&qualityCooldown<=0&&avgFps<30){
        var tiers=["Ultra","High","Medium","Low"];
        var ti=tiers.indexOf(qualityTier);
        if(ti<tiers.length-1){
          qualityTier=tiers[ti+1];qualityCooldown=6;applyQuality();
          sysChat("FPS guard: quality tier -> "+qualityTier);
        }else if(pixelRatioCap>0.61){
          pixelRatioCap=Math.max(0.6,pixelRatioCap-0.15);
          renderer.setPixelRatio(pixelRatioCap);
          if(composer&&composer.setPixelRatio)composer.setPixelRatio(pixelRatioCap);
          onResize();qualityCooldown=6;
          sysChat("FPS guard: dynamic resolution "+pixelRatioCap.toFixed(2)+"x");
        }
      }
    }
    if(!started){
      var t=performance.now()*0.00006;
      camera.position.set(8+Math.cos(t)*36,17,Math.sin(t)*36-2);
      camera.lookAt(4,3,-2);
      updateEnvironment(rawDt);
      updateParticles(rawDt);updateTracers(rawDt);
    }else if(playing){
      if(dead){
        deadTimer-=rawDt;
        $("respawnText").textContent="Respawning at the village in "+Math.ceil(Math.max(0,deadTimer))+"…";
        if(deadTimer<=0){
          dead=false;hp=maxHp;stamina=maxStamina;
          playerPos.set(0,heightAt(0,20)+1.68,20);
          playerVel.set(0,0,0);targetYaw=0;targetPitch=0;
          $("respawn").style.display="none";
          $("damage").style.opacity="0";
          sysChat("Back in the fight.");
          lowHpWarned=false;
          speak("respawn",null,0.95);
          updateHUD();
        }
      }
      updatePlayer(dt);
      if(typeof mp!=="undefined"&&mp&&mp.role==="guest")updateNetBots(dt);
      else updateBots(dt);
      updateExpansion(dt);
      updatePet(dt);
      if(autoFire&&playing&&!dead&&!chatOpen){
        var fwdA=new THREE.Vector3();camera.getWorldDirection(fwdA);
        firing=bots.some(function(b){
          if(!b.alive)return false;
          var to=b.group.position.clone().add(new THREE.Vector3(0,1.4,0)).sub(camera.position);
          return to.length()<46&&to.normalize().dot(fwdA)>0.985;
        });
      }
      updateLoot(dt);
      updateEnvironment(dt);
      updateParticles(dt);updateTracers(dt);
      if(waveState==="cleared"&&!(typeof mp!=="undefined"&&mp&&mp.role==="guest")){
        waveTimer-=dt;
        if(waveTimer<=0){wave++;spawnWave();}
      }
      chatTimer-=dt;
      if(chatTimer<=0){
        chatTimer=rand(16,28);
        var alive=bots.filter(function(b){return b.alive;});
        if(alive.length)addChat(alive[Math.floor(Math.random()*alive.length)].name,
          BOT_LINES[Math.floor(Math.random()*BOT_LINES.length)]);
      }
      minimapTimer-=rawDt;
      if(minimapTimer<=0){minimapTimer=0.12;drawMinimap();}
    }else{
      updateEnvironment(rawDt*0.25);
      updateParticles(rawDt);updateTracers(rawDt);
    }
    if(started){
      var strip=$("compassStrip");
      if(strip&&!strip.dataset.built){
        var seg="N · · · NE · · · E · · · SE · · · S · · · SW · · · W · · · NW · · · ";
        strip.innerHTML=(seg+seg+seg).replace(/N |E |S |W /g,function(m){return "<b>"+m+"</b>";});
        strip.dataset.built="1";
      }
      if(strip){
        var heading=((yaw%(Math.PI*2))+Math.PI*2)%(Math.PI*2);
        strip.style.transform="translateX("+(-heading/(Math.PI*2)*432-216)+"px)";
      }
      if(hp<maxHp*0.3&&playing&&!dead){
        $("damage").style.opacity=(0.35+0.3*Math.abs(Math.sin(nowT*4.6))).toFixed(2);
      }
    }
    if(typeof mpTick==="function")mpTick(rawDt);
    if(heroPreview&&menu.style.display!=="none"){
      heroPreview.hero.group.rotation.y=0.35+Math.sin(nowT*0.5)*0.55;
      heroPreview.hero.group.position.y=Math.abs(Math.sin(nowT*2.2))*0.03;
      animateCharacter(heroPreview.hero,0,0,true,nowT);
      heroPreview.renderer.render(heroPreview.scene,heroPreview.camera);
    }
    if(composer&&bloomOn)composer.render();else renderer.render(scene,camera);
  }catch(err){
    var b=$("errorBox");b.style.display="block";b.textContent="Error: "+err.message;
  }
});
applyQuality();
updateHUD();
drawMinimap();
/* (original IIFE close removed) */
