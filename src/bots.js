/* Aether Strike — src/bots.js
   Characters, bot FSM AI
   Split from the original single-file build; concatenated in order by vite.config.js
   (shared game scope preserved). See README 'Architecture'. */
/* ---------- characters (humanoit design language, lightweight blocky) ---------- */
var SKIN_TONES=[0xf1c27d,0xe0ac69,0xc68642,0x8d5524,0xffdbac,0xa0663a];
var HAIR_COLORS=[0x1b1b1b,0x3b2a1a,0x6e4a2c,0xb07d3c,0xd9d9d9,0x7d3c98,0xc0392b,0x2471a3];
var faceTexCache={};
function faceTexture(skinHex,expression){
  var key=skinHex+"_"+expression;
  if(faceTexCache[key])return faceTexCache[key];
  var cv=document.createElement("canvas");cv.width=cv.height=64;
  var ctx=cv.getContext("2d");
  ctx.fillStyle="#"+skinHex.toString(16).padStart(6,"0");ctx.fillRect(0,0,64,64);
  ctx.fillStyle="rgba(0,0,0,.08)";ctx.fillRect(0,52,64,12);
  /* eyes */
  ctx.fillStyle="#ffffff";ctx.fillRect(13,26,11,9);ctx.fillRect(40,26,11,9);
  ctx.fillStyle="#1b1b1b";ctx.fillRect(16,28,5,6);ctx.fillRect(43,28,5,6);
  /* brows by expression */
  ctx.strokeStyle="#2a1c10";ctx.lineWidth=4;ctx.beginPath();
  if(expression==="angry"){ctx.moveTo(11,20);ctx.lineTo(26,25);ctx.moveTo(53,20);ctx.lineTo(38,25);}
  else if(expression==="surprised"){ctx.moveTo(12,17);ctx.lineTo(26,17);ctx.moveTo(38,17);ctx.lineTo(52,17);}
  else{ctx.moveTo(12,21);ctx.lineTo(26,20);ctx.moveTo(38,20);ctx.lineTo(52,21);}
  ctx.stroke();
  /* nose + mouth */
  ctx.fillStyle="rgba(0,0,0,.18)";ctx.fillRect(29,36,6,7);
  ctx.strokeStyle="#5d3220";ctx.lineWidth=4;ctx.beginPath();
  if(expression==="grin"){ctx.arc(32,44,10,0.15*Math.PI,0.85*Math.PI);}
  else if(expression==="angry"){ctx.arc(32,58,9,1.15*Math.PI,1.85*Math.PI);}
  else if(expression==="surprised"){ctx.fillStyle="#5d3220";ctx.beginPath();ctx.arc(32,50,5,0,6.283);ctx.fill();}
  else{ctx.moveTo(23,50);ctx.lineTo(41,50);}
  ctx.stroke();
  var tex=new THREE.CanvasTexture(cv);
  tex.colorSpace=THREE.SRGBColorSpace;
  faceTexCache[key]=tex;
  return tex;
}
/* shared geometry/material caches keep detailed characters cheap */
var GEO_CACHE={},MAT_CACHE={};
function cachedGeo(key,make){if(!GEO_CACHE[key])GEO_CACHE[key]=make();return GEO_CACHE[key];}
function cSph(r){return cachedGeo("s"+r,function(){return new THREE.SphereGeometry(r,14,11);});}
function cCap(r,len){return cachedGeo("c"+r+"_"+len,function(){return new THREE.CapsuleGeometry(r,len,4,10);});}
function cBox(w,h,d){return cachedGeo("b"+w+"_"+h+"_"+d,function(){return new THREE.BoxGeometry(w,h,d);});}
function cCyl(rt,rb,h,seg){return cachedGeo("y"+rt+"_"+rb+"_"+h+"_"+(seg||12),function(){return new THREE.CylinderGeometry(rt,rb,h,seg||12);});}
function cCone(r,h){return cachedGeo("k"+r+"_"+h,function(){return new THREE.ConeGeometry(r,h,10);});}
function cTor(r,t,arc){return cachedGeo("t"+r+"_"+t+"_"+(arc||0),function(){return new THREE.TorusGeometry(r,t,7,18,arc||Math.PI*2);});}
function shade(hex,f){
  var r=Math.min(255,((hex>>16)&255)*f),g=Math.min(255,((hex>>8)&255)*f),b=Math.min(255,(hex&255)*f);
  return (r<<16)|(g<<8)|b;
}
function charMat(color,rough,emis){
  var key=color+"_"+(rough==null?0.82:rough)+"_"+(emis||0);
  if(!MAT_CACHE[key]){
    var m=new THREE.MeshStandardMaterial({color:color,roughness:rough==null?0.82:rough});
    if(emis){m.emissive=new THREE.Color(emis);m.emissiveIntensity=0.9;}
    MAT_CACHE[key]=m;
  }
  return MAT_CACHE[key];
}
function buildCharacter(opts){
  var g=new THREE.Group();
  var shirt=opts.shirt,pants=opts.pants,skin=opts.skin;
  var shirtD=shade(shirt,0.68),shirtL=shade(shirt,1.22),pantsD=shade(pants,0.7);
  var accent=opts.accent||0xffb62e;
  function add(geo,material,x,y,z,parent,shadow){
    var m=new THREE.Mesh(geo,material);
    m.position.set(x,y,z);m.castShadow=!!shadow&&!softwareGL;m.receiveShadow=true;
    (parent||g).add(m);return m;
  }
  /* ---- legs: thigh, knee pad, shin, boot with sole ---- */
  function leg(x){
    var pivot=new THREE.Group();pivot.position.set(x,0.98,0);g.add(pivot);
    var thigh=add(cCap(0.145,0.3),charMat(pants),0,-0.24,0,pivot,true);
    add(cSph(0.125),charMat(pantsD),0,-0.47,0.03,pivot);                 /* knee */
    var pad=add(cSph(0.105),charMat(0x2b2f36,0.6),0,-0.47,0.1,pivot);pad.scale.set(0.95,1.05,0.55);
    add(cCap(0.115,0.28),charMat(pantsD),0,-0.68,0,pivot,true);          /* shin */
    var cuff=add(cCyl(0.135,0.145,0.1),charMat(shirtD),0,-0.86,0,pivot);
    var boot=add(cSph(0.15),charMat(0x232323,0.62),0,-0.94,0.07,pivot,true);
    boot.scale.set(0.92,0.58,1.55);
    var sole=add(cBox(0.24,0.055,0.44),charMat(0x141414,0.8),0,-1.0,0.08,pivot);
    var toe=add(cSph(0.11),charMat(accent,0.5),0,-0.93,0.26,pivot);toe.scale.set(1,0.6,0.8);
    return {pivot:pivot,mesh:thigh};
  }
  var legL=leg(-0.18),legR=leg(0.18);
  /* ---- hips + belt + pouches ---- */
  var hips=add(cSph(0.34),charMat(pants),0,1.02,0,g,true);hips.scale.set(1.08,0.72,0.82);
  var belt=add(cCyl(0.385,0.4,0.17,16),charMat(0x232323,0.6),0,1.14,0,g);belt.scale.z=0.78;
  add(cBox(0.19,0.13,0.055),charMat(0xffb62e,0.32),0,1.14,0.305,g);
  add(cBox(0.1,0.07,0.03),charMat(0x8a5a10,0.4),0,1.14,0.335,g);
  [-0.3,0.3].forEach(function(px){
    var pouch=add(cBox(0.17,0.2,0.12),charMat(shirtD),px,1.06,0.14,g);pouch.rotation.y=px>0?-0.5:0.5;
    var flap=add(cBox(0.18,0.07,0.13),charMat(shirt),px,1.16,0.14,g);flap.rotation.y=pouch.rotation.y;
  });
  /* ---- torso: jacket, vest, zipper, pockets, collar ---- */
  var torsoMat=new THREE.MeshStandardMaterial({color:shirt,roughness:0.82});
  var torso=add(cCyl(0.315,0.385,0.72,16),torsoMat,0,1.5,0,g,true);torso.scale.z=0.76;
  var chest=add(cSph(0.35),charMat(shirt),0,1.72,0,g,true);chest.scale.set(1.18,0.78,0.82);
  var belly=add(cSph(0.33),charMat(shirtL),0,1.34,0.05,g);belly.scale.set(1.02,0.85,0.78);
  [-0.17,0.17].forEach(function(vx){                                     /* vest panels */
    var vest=add(cBox(0.27,0.46,0.09),charMat(shirtD,0.7),vx,1.58,0.24,g);
    vest.rotation.y=vx>0?-0.22:0.22;vest.rotation.x=-0.06;
    var pocket=add(cBox(0.17,0.15,0.05),charMat(shirt,0.75),vx,1.46,0.3,g);
    pocket.rotation.y=vest.rotation.y;
    add(cBox(0.17,0.045,0.055),charMat(accent,0.5),vx,1.545,0.305,g).rotation.y=vest.rotation.y;
    var strap=add(cBox(0.11,0.34,0.05),charMat(0x2b2f36,0.65),vx*1.35,1.86,0.17,g);
    strap.rotation.x=0.5;strap.rotation.z=vx>0?-0.18:0.18;
  });
  add(cBox(0.045,0.62,0.03),charMat(0x1c1c1c,0.5),0,1.56,0.295,g);      /* zipper */
  var emblem=add(cCyl(0.075,0.075,0.035,14),charMat(accent,0.35,accent),0.17,1.78,0.29,g);
  emblem.rotation.x=Math.PI/2;
  var collar=add(cTor(0.19,0.065),charMat(shirtD),0,1.94,0,g);collar.rotation.x=Math.PI/2.15;collar.scale.set(1,0.85,1);
  /* backpack with flap, bedroll, side pockets, glow strip */
  var pack=add(cSph(0.34),charMat(shirtD),0,1.56,-0.36,g,true);pack.scale.set(0.95,1.15,0.62);
  var packFlap=add(cBox(0.44,0.3,0.1),charMat(shirt),0,1.78,-0.52,g);packFlap.rotation.x=0.18;
  var roll=add(cCyl(0.11,0.11,0.52,12),charMat(accent,0.75),0,2.02,-0.38,g);roll.rotation.z=Math.PI/2;
  [-0.34,0.34].forEach(function(px){
    add(cBox(0.13,0.3,0.22),charMat(shirt),px,1.42,-0.34,g);
  });
  add(cBox(0.3,0.05,0.03),charMat(0x5ce1e6,0.3,0x1fb6c9),0,1.5,-0.56,g);
  /* ---- arms: shoulder pad, sleeve, elbow, forearm, glove ---- */
  function arm(x){
    var pivot=new THREE.Group();pivot.position.set(x,1.82,0);g.add(pivot);
    var pad=add(cSph(0.17),charMat(shirtD,0.65),x>0?0.05:-0.05,0.03,0,pivot,true);
    pad.scale.set(1,0.9,1);
    add(cSph(0.085),charMat(accent,0.45),x>0?0.14:-0.14,0.1,0.02,pivot);
    var upper=add(cCap(0.125,0.3),charMat(shirt),0,-0.26,0,pivot,true);
    add(cSph(0.105),charMat(shirtD),0,-0.5,0,pivot);                     /* elbow */
    var fore=new THREE.Group();fore.position.set(0,-0.5,0);fore.rotation.x=-0.38;pivot.add(fore);
    add(cCap(0.105,0.26),charMat(shirtL),0,-0.2,0,fore,true);
    var cuff=add(cCyl(0.12,0.125,0.09),charMat(0x2b2f36,0.6),0,-0.38,0,fore);
    var glove=add(cSph(0.115),charMat(0x2b2f36,0.55),0,-0.52,0.01,fore,true);
    glove.scale.set(0.92,1.15,0.95);
    add(cSph(0.05),charMat(skin,0.65),x>0?-0.09:0.09,-0.5,0.07,fore);   /* thumb */
    return {pivot:pivot,mesh:upper,fore:fore};
  }
  var armL=arm(-0.46),armR=arm(0.46);
  /* ---- neck + head: face with eyes/iris/shine, brows, nose, mouth, ears ---- */
  add(cCyl(0.11,0.13,0.2),charMat(skin,0.65),0,1.98,0,g);
  var headGroup=new THREE.Group();headGroup.position.set(0,2.2,0);headGroup.scale.setScalar(0.92);g.add(headGroup);
  var head=add(cSph(0.295),charMat(skin,0.62),0,0,0,headGroup,true);
  head.scale.set(0.92,1.06,0.96);
  var jaw=add(cSph(0.2),charMat(skin,0.62),0,-0.16,0.05,headGroup);jaw.scale.set(0.95,0.8,0.9);
  [-0.27,0.27].forEach(function(ex){
    var ear=add(cSph(0.075),charMat(skin,0.65),ex,-0.02,0,headGroup);ear.scale.set(0.5,1,0.75);
  });
  var irisColors=[0x4a2f18,0x1d4e6e,0x2e6e3e,0x5b3a8a,0x222222];
  var iris=charMat(opts.eyeColor||irisColors[Math.floor(Math.random()*irisColors.length)],0.3);
  var eyes=[];
  [-0.105,0.105].forEach(function(ex){
    var w=add(cSph(0.056),charMat(0xffffff,0.35),ex,0.045,0.245,headGroup);w.scale.z=0.55;
    var ir=add(cSph(0.033),iris,ex,0.045,0.278,headGroup);ir.scale.z=0.5;
    add(cSph(0.017),charMat(0x111111,0.25),ex,0.045,0.295,headGroup);
    add(cSph(0.011),charMat(0xffffff,0.2,0xffffff),ex+0.014,0.062,0.302,headGroup);
    var lid=add(cSph(0.06),charMat(skin,0.62),ex,0.085,0.24,headGroup);lid.scale.set(1.05,0.45,0.55);
    var brow=add(cBox(0.115,0.028,0.025),charMat(opts.hairColor,0.85),ex,0.145,0.26,headGroup);
    brow.rotation.z=(opts.expression==="angry"?(ex<0?-0.48:0.48):0.1*(ex<0?1:-1));
    var cheek=add(cSph(0.045),charMat(0xe88a7a,0.8),ex*1.55,-0.09,0.21,headGroup);
    cheek.scale.set(1,0.65,0.4);
    eyes.push(w,ir);
  });
  var nose=add(cCone(0.045,0.11),charMat(shade(skin,0.9),0.62),0,-0.035,0.29,headGroup);
  nose.rotation.x=Math.PI/2.25;
  var mouth=add(cTor(0.068,0.017,Math.PI),charMat(0x7a4030,0.55),0,-0.145,0.245,headGroup);
  mouth.rotation.z=opts.expression==="angry"?0.25:Math.PI-0.0;
  if(opts.expression==="surprised"){mouth.scale.set(0.55,0.85,1);mouth.rotation.z=Math.PI;}
  if(opts.expression==="grin"){
    var teeth=add(cBox(0.1,0.035,0.02),charMat(0xffffff,0.35),0,-0.165,0.255,headGroup);
  }
  if(opts.beard){
    var beard=add(cSph(0.21),charMat(opts.hairColor,0.95),0,-0.2,0.1,headGroup);
    beard.scale.set(1.02,0.95,0.85);
    var mo=add(cTor(0.075,0.032,Math.PI),charMat(opts.hairColor,0.95),0,-0.12,0.26,headGroup);
    mo.rotation.z=Math.PI;
  }
  /* ---- hair styles ---- */
  var hairMat=charMat(opts.hairColor,0.92);
  var hs=opts.hairStyle;
  if(hs==="cap"){
    var capTop=add(cachedGeo("dome",function(){return new THREE.SphereGeometry(0.315,16,10,0,Math.PI*2,0,Math.PI*0.54);}),charMat(shirt,0.8),0,0.05,-0.01,headGroup,true);
    capTop.scale.set(0.95,0.92,0.98);
    var brim=add(cCyl(0.29,0.31,0.04,16),charMat(shirtD,0.8),0,0.14,0.2,headGroup);
    brim.scale.set(0.92,1,1.15);
    add(cSph(0.045),charMat(accent,0.5),0,0.33,-0.01,headGroup);
    add(cBox(0.16,0.07,0.03),charMat(accent,0.5),0,0.2,0.27,headGroup);
    [-0.24,0.24].forEach(function(hx){add(cCap(0.055,0.12),hairMat,hx,-0.08,-0.05,headGroup);});
  }else if(hs==="mohawk"){
    for(var mi=0;mi<5;mi++){
      var spike=add(cCone(0.09,0.34-Math.abs(mi-2)*0.045),hairMat,0,0.36,-0.2+mi*0.11,headGroup);
      spike.rotation.x=-0.25+mi*0.12;spike.scale.x=0.45;
    }
    var base=add(cSph(0.3),hairMat,0,0.1,-0.02,headGroup);base.scale.set(0.35,0.75,1.0);
  }else if(hs==="spiky"){
    for(var si=0;si<7;si++){
      var a=si/7*Math.PI*2;
      var sp=add(cCone(0.085,0.3),hairMat,Math.cos(a)*0.16,0.32,Math.sin(a)*0.16-0.02,headGroup);
      sp.rotation.set(Math.sin(a)*0.55,0,-Math.cos(a)*0.55);
    }
    var stop=add(cSph(0.29),hairMat,0,0.14,-0.03,headGroup);stop.scale.set(0.95,0.72,0.97);
  }else if(hs==="curly"){
    for(var ci=0;ci<11;ci++){
      var ca=ci/11*Math.PI*2;
      add(cSph(0.105),hairMat,Math.cos(ca)*0.2,0.24+((ci%3)*0.05),Math.sin(ca)*0.2-0.03,headGroup);
    }
    add(cSph(0.13),hairMat,0,0.36,-0.03,headGroup);
  }else if(hs==="bun"||hs==="long"){
    var top=add(cSph(0.32),hairMat,0,0.09,-0.045,headGroup,true);top.scale.set(0.98,1.0,1.0);
    var fringe=add(cSph(0.24),hairMat,0,0.22,0.13,headGroup);fringe.scale.set(1.05,0.55,0.75);
    if(hs==="bun"){
      add(cSph(0.14),hairMat,0,0.34,-0.22,headGroup);
      add(cTor(0.09,0.03),charMat(accent,0.5),0,0.3,-0.18,headGroup).rotation.x=0.7;
      var tailHair=add(cCap(0.09,0.34),hairMat,0,-0.05,-0.3,headGroup);tailHair.rotation.x=0.15;
    }else{
      var back=add(cCap(0.23,0.6),hairMat,0,-0.38,-0.25,headGroup);back.scale.z=0.55;
      [-0.27,0.27].forEach(function(hx){add(cCap(0.085,0.44),hairMat,hx,-0.22,0.03,headGroup);});
    }
  }else if(hs==="flat"){
    var flat=add(cachedGeo("dome2",function(){return new THREE.SphereGeometry(0.308,16,10,0,Math.PI*2,0,Math.PI*0.56);}),hairMat,0,0.06,-0.015,headGroup,true);
    flat.scale.set(0.94,0.85,0.97);
    var fringe2=add(cBox(0.4,0.09,0.08),hairMat,0,0.2,0.22,headGroup);fringe2.rotation.x=0.25;
  } /* bald: clean shine */
  /* ---- detailed rifle held across the body ---- */
  var gunGroup=null;
  if(opts.gun){
    gunGroup=new THREE.Group();gunGroup.position.set(0.16,1.42,0.44);
    gunGroup.rotation.set(0.04,-0.16,0.05);g.add(gunGroup);
    var gunMat=charMat(0x23272c,0.42),gunD=charMat(0x14171a,0.38);
    add(cBox(0.1,0.16,0.62),gunMat,0,0,0,gunGroup,true);                 /* receiver */
    add(cBox(0.085,0.13,0.34),gunD,0,0.01,0.46,gunGroup);                /* handguard */
    [-0.05,0.05].forEach(function(gx){add(cBox(0.02,0.05,0.3),charMat(accent,0.45),gx,0.01,0.46,gunGroup);});
    var barrel=add(cCyl(0.026,0.026,0.34,10),gunD,0,0.03,0.78,gunGroup);barrel.rotation.x=Math.PI/2;
    var muzzle=add(cCyl(0.045,0.045,0.13,10),gunMat,0,0.03,0.98,gunGroup);muzzle.rotation.x=Math.PI/2;
    add(cBox(0.09,0.15,0.3),gunD,0,-0.02,-0.44,gunGroup).rotation.x=0.12; /* stock */
    var magz=add(cBox(0.07,0.3,0.13),gunD,0,-0.2,0.14,gunGroup);magz.rotation.x=0.28;
    var grip=add(cBox(0.07,0.2,0.09),gunD,0,-0.17,-0.18,gunGroup);grip.rotation.x=-0.35;
    add(cTor(0.055,0.014),gunD,0,-0.13,-0.02,gunGroup).rotation.y=Math.PI/2;
    add(cBox(0.05,0.05,0.4),gunD,0,0.11,0.08,gunGroup);                  /* rail */
    add(cBox(0.09,0.11,0.16),gunMat,0,0.19,-0.02,gunGroup);              /* red-dot sight */
    var lens=add(cCyl(0.035,0.035,0.02,12),charMat(0xff3344,0.2,0xff2233),0,0.19,-0.11,gunGroup);
    lens.rotation.x=Math.PI/2;
    var foreGrip=add(cBox(0.06,0.16,0.08),gunD,0,-0.13,0.44,gunGroup);foreGrip.rotation.x=0.2;
  }
  g.scale.set(opts.build||1,opts.height||1,opts.build||1);
  return {group:g,head:head,headGroup:headGroup,torso:torso,chest:chest,armL:armL,armR:armR,legL:legL,legR:legR,gun:gunGroup,eyes:eyes,poseAim:false,phase:Math.random()*6.28};
}
/* idle breathing / arm sway + walk cycle, shared by hero, bots, NPCs, boss */
function animateCharacter(ch,phase,moving,aiming,t){
  if(!ch||!ch.armL)return;
  var breathe=Math.sin(t*2.1+(ch.phase||0));
  if(ch.chest)ch.chest.scale.y=0.78+breathe*0.022;
  if(ch.headGroup){
    ch.headGroup.position.y=2.2+breathe*0.012+(moving?Math.abs(Math.sin(phase))*0.035:0);
    ch.headGroup.rotation.z=Math.sin(t*0.9+(ch.phase||0))*0.045;
    ch.headGroup.rotation.y=moving?Math.sin(phase*0.5)*0.08:Math.sin(t*0.55+(ch.phase||0))*0.16;
  }
  var sw=moving?Math.sin(phase)*0.68:0;
  ch.legL.pivot.rotation.x=sw+(moving?0:0.03);
  ch.legR.pivot.rotation.x=-sw-(moving?0:0.03);
  ch.legL.pivot.rotation.z=0.045;ch.legR.pivot.rotation.z=-0.045;
  if(aiming||ch.poseAim){
    ch.armR.pivot.rotation.x=-0.82+(moving?Math.sin(phase)*0.05:breathe*0.03);
    ch.armL.pivot.rotation.x=-0.66+(moving?-Math.sin(phase)*0.05:-breathe*0.03);
    ch.armR.pivot.rotation.z=-0.3;ch.armL.pivot.rotation.z=0.42;
    if(ch.armR.fore)ch.armR.fore.rotation.x=-0.7;
    if(ch.armL.fore)ch.armL.fore.rotation.x=-0.95;
  }else if(moving){
    ch.armL.pivot.rotation.x=-sw*0.82;ch.armR.pivot.rotation.x=sw*0.82;
    ch.armL.pivot.rotation.z=0.1;ch.armR.pivot.rotation.z=-0.1;
    if(ch.armL.fore)ch.armL.fore.rotation.x=-0.5-Math.max(0,sw)*0.3;
    if(ch.armR.fore)ch.armR.fore.rotation.x=-0.5-Math.max(0,-sw)*0.3;
  }else{
    ch.armL.pivot.rotation.x=Math.sin(t*1.6+(ch.phase||0))*0.09-0.06;
    ch.armR.pivot.rotation.x=-Math.sin(t*1.6+(ch.phase||0))*0.09-0.06;
    ch.armL.pivot.rotation.z=0.12+breathe*0.02;ch.armR.pivot.rotation.z=-0.12-breathe*0.02;
    if(ch.armL.fore)ch.armL.fore.rotation.x=-0.38;
    if(ch.armR.fore)ch.armR.fore.rotation.x=-0.38;
  }
  if(ch.gun)ch.gun.position.y=1.42+breathe*0.014+(moving?Math.abs(Math.sin(phase))*0.03:0);
}
function nameTagSprite(name){
  var cv=document.createElement("canvas");cv.width=256;cv.height=56;
  var ctx=cv.getContext("2d");
  ctx.fillStyle="rgba(5,10,7,.62)";ctx.fillRect(28,6,200,44);
  ctx.strokeStyle="rgba(255,182,46,.8)";ctx.lineWidth=3;ctx.strokeRect(28,6,200,44);
  ctx.fillStyle="#ffffff";ctx.font="bold 27px 'Segoe UI',sans-serif";
  ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillText(name,128,29);
  var tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));
  sp.scale.set(2.1,0.46,1);sp.renderOrder=11;
  return sp;
}
/* ---------- bots (game-ai FSM: patrol / chase / attack) ---------- */
function makeBot(){
  var name=BOT_NAMES[Math.floor(Math.random()*BOT_NAMES.length)]+"-"+Math.floor(rand(10,99));
  var outfits=[[0xc0392b,0x2e4053],[0x7d3c98,0x1b2631],[0x1a5276,0x616a6b],[0x935116,0x2e4053],
    [0x145a32,0x3b2a1a],[0x616a6b,0x1b2631],[0xb03a5b,0x2e4053],[0x117a65,0x1b2631]];
  var outfit=outfits[Math.floor(Math.random()*outfits.length)];
  var hairStyles=["cap","mohawk","bald","long","flat","spiky","curly","bun"];
  var expressions=["angry","grin","determined","surprised"];
  var ch=buildCharacter({
    skin:SKIN_TONES[Math.floor(Math.random()*SKIN_TONES.length)],
    shirt:outfit[0],pants:outfit[1],
    hairStyle:hairStyles[Math.floor(Math.random()*hairStyles.length)],
    hairColor:HAIR_COLORS[Math.floor(Math.random()*HAIR_COLORS.length)],
    expression:expressions[Math.floor(Math.random()*expressions.length)],
    accent:[0xffb62e,0x5ce1e6,0xff6a8a,0x7ee787][Math.floor(Math.random()*4)],
    beard:Math.random()<0.28,
    build:rand(0.9,1.28),height:rand(0.92,1.12),gun:true
  });
  var g=ch.group;
  var barGroup=new THREE.Group();barGroup.position.set(0,2.62,0);g.add(barGroup);
  var barBg=new THREE.Mesh(new THREE.PlaneGeometry(1.05,0.15),
    new THREE.MeshBasicMaterial({color:0x101010,transparent:true,opacity:0.75,depthTest:false}));
  barBg.renderOrder=9;barGroup.add(barBg);
  var barFg=new THREE.Mesh(new THREE.PlaneGeometry(1.0,0.1),
    new THREE.MeshBasicMaterial({color:0x7ee787,depthTest:false}));
  barFg.position.z=0.01;barFg.renderOrder=10;barGroup.add(barFg);
  var tag=nameTagSprite(name);tag.position.set(0,3.02,0);g.add(tag);
  var ang=rand(0,Math.PI*2),rad=rand(46,66);
  var x=clamp(Math.cos(ang)*rad,-76,76),z=clamp(Math.sin(ang)*rad-4,-76,76);
  if(Math.hypot(x-playerPos.x,z-playerPos.z)<26){x=-x;z=-z;}
  g.position.set(x,heightAt(x,z),z);
  scene.add(g);
  var maxBotHp=Math.round(80+wave*18+rand(0,30));
  var bot={name:name,group:g,ch:ch,head:ch.head,torso:ch.torso,armL:ch.armL,armR:ch.armR,legL:ch.legL,legR:ch.legR,
    barGroup:barGroup,barFg:barFg,tag:tag,hp:maxBotHp,maxHp:maxBotHp,alive:true,
    speed:rand(3.4,4.6)+Math.min(1.6,wave*0.12),state:"patrol",
    waypoint:new THREE.Vector3(rand(-20,24),0,rand(-22,10)),
    perceptionTimer:rand(0,0.15),seen:false,reactionAt:0,shotsFired:0,shootTimer:rand(0.6,1.4),netId:++botNetSeq,
    strafeDir:Math.random()<0.5?-1:1,strafeTimer:rand(1,2.5),walkPhase:rand(0,6),
    knock:new THREE.Vector3(),flash:0,bounceY:0,bounceVel:0};
  [ch.head,ch.torso,ch.armL.mesh,ch.armR.mesh,ch.legL.mesh,ch.legR.mesh].forEach(function(m){
    m.userData.bot=bot;m.userData.part=(m===ch.head)?"head":"body";hitMeshes.push(m);
  });
  bots.push(bot);
  return bot;
}
function spawnWave(){
  var count=Math.min(4+wave*2,16);
  for(var i=0;i<count;i++)makeBot();
  if(wave%5===0&&typeof makeBoss==="function"){
    var ba=rand(0,6.28),bx=clamp(playerPos.x+Math.cos(ba)*44,-72,72),bz=clamp(playerPos.z+Math.sin(ba)*44,-72,72);
    makeBoss(false,bx,bz,heightAt(bx,bz));
    sfxBossRoar();
    banner("BOSS WAVE "+wave,"GORATH, VALLEY BREAKER approaches");
    speak("wave",wave,0.6);
  }
  waveState="active";
  banner("WAVE "+wave,count+" bots inbound — defend the village");
  speak("wave",wave,0.8);
  waveHorn();
  sysChat("Wave "+wave+" inbound ("+count+" bots).");
  if(wave>1&&Math.random()<0.8){
    var b=bots[Math.floor(Math.random()*bots.length)];
    if(b)setTimeout(function(){addChat(b.name,BOT_LINES[Math.floor(Math.random()*BOT_LINES.length)]);},900);
  }
  updateHUD();
}
function dropLoot(pos){
  var isHealth=Math.random()<0.3;
  var g=new THREE.Group();
  var m=new THREE.Mesh(new THREE.BoxGeometry(0.55,0.4,0.55),
    new THREE.MeshStandardMaterial({color:isHealth?0xe8e8e8:0x2ea043,emissive:isHealth?0xaa2222:0x1d7a33,emissiveIntensity:0.7,roughness:0.5}));
  m.castShadow=true;g.add(m);
  if(isHealth){
    var c1=new THREE.Mesh(new THREE.BoxGeometry(0.36,0.12,0.58),new THREE.MeshBasicMaterial({color:0xff4d4d}));g.add(c1);
    var c2=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.36,0.58),new THREE.MeshBasicMaterial({color:0xff4d4d}));g.add(c2);
  }
  g.position.set(pos.x,heightAt(pos.x,pos.z)+0.8,pos.z);
  scene.add(g);
  loot.push({group:g,type:isHealth?"health":"ammo",t:rand(0,6)});
}
function killBot(bot,headshot,melee){
  if(!bot.alive)return;
  bot.alive=false;
  var killerName=bot.lastHitBy||((typeof mp!=="undefined"&&mp)?mp.name:"You");
  var mine=(typeof mp==="undefined"||!mp||!mp.role||killerName===mp.name);
  if(mine)kills++;
  if(bot.isBoss){
    stats.bossKills++;if(mine)score+=bot.mini?500:1000;
    inventory.diamond+=bot.mini?2:4;inventory.gold+=6;reserve+=120;
    achieve("boss","Boss Defeated: "+bot.name);
    banner(bot.name+" DEFEATED","Legendary loot claimed");
    burst(bot.group.position.clone().add(new THREE.Vector3(0,3,0)),0xffd93d,70,9,5);
    updateInventory();
  }
  if(kills>=1)achieve("kill1","First Elimination");
  if(typeof petGainXp==="function")petGainXp(bot.isBoss?80:14);
  streakCount=(nowT-streakLastAt<4)?streakCount+1:1;
  streakLastAt=nowT;
  if(streakCount===3)speak("streak",null,1.15);
  var pts=melee?175:(headshot?150:100);
  if(mine)score+=pts;
  burst(bot.group.position.clone().add(new THREE.Vector3(0,1.4,0)),0xffb62e,26,5,3);
  burst(bot.group.position.clone().add(new THREE.Vector3(0,1.0,0)),0xc0392b,16,4,2);
  killfeed((mine?"You":killerName)+" "+(melee?"meleed":headshot?"headshot":"eliminated")+" "+bot.name+(mine?"  +"+pts:""));
  hitmarker(true);
  hitstop=Math.max(hitstop,0.05);            // game-feel: hit-stop on kill
  trauma=Math.min(1,trauma+0.16);
  sfxKill();
  if(Math.random()<0.7)dropLoot(bot.group.position);
  if(Math.random()<0.3){
    var others=bots.filter(function(b){return b.alive;});
    if(others.length){var o=others[0];setTimeout(function(){if(o.alive)addChat(o.name,"man down! "+bot.name+" is out");},700);}
  }
  scene.remove(bot.group);
  hitMeshes=hitMeshes.filter(function(m){return m.userData.bot!==bot;});
  if(typeof mp!=="undefined"&&mp&&mp.role==="host")
    mpBroadcast({t:"botdie",id:bot.netId,by:killerName,name:bot.name});
  updateHUD();
  if(bots.every(function(b){return !b.alive;})&&waveState==="active"){
    waveState="cleared";waveTimer=3.2;
    var bonus=200+wave*50;score+=bonus;
    banner("WAVE "+wave+" CLEARED","Bonus +"+bonus+" · next wave soon");
    speak("clear",null,0.9);
    sysChat("Wave "+wave+" cleared. Bonus +"+bonus+".");
    reserve+=60;hp=Math.min(maxHp,hp+25);
    beep(660,0.18,"square",0.07,330);
    updateHUD();
  }
}
function damageBot(bot,amount,headshot,fromDir,melee,byName){
  if(!bot.alive)return;
  if(typeof mp!=="undefined"&&mp&&mp.role==="guest"&&bot.netId){
    mpSend({t:"hit",id:bot.netId,amount:Math.round(amount*10)/10,headshot:!!headshot,melee:!!melee});
    hitmarker(false);
    burst(bot.group.position.clone().add(new THREE.Vector3(0,headshot?2.0:1.35,0)),0xffd97a,6,3,1.5);
    return;
  }
  bot.lastHitBy=byName||((typeof mp!=="undefined"&&mp&&mp.role)?mp.name:"You");
  bot.hp-=amount;bot.flash=0.12;bot.seen=true;
  if(bot.state==="patrol"){bot.state="chase";bot.reactionAt=nowT+rand(0.3,0.6);}
  if(fromDir)bot.knock.addScaledVector(fromDir,melee?8:2.0);
  bot.bounceVel=Math.max(bot.bounceVel,melee?4.2:(headshot?2.4:1.1));
  burst(bot.group.position.clone().add(new THREE.Vector3(0,headshot?2.0:1.35,0)),0xffd97a,7,3,1.5);
  if(bot.hp<=0)killBot(bot,headshot,melee);
  else hitmarker(false);
  bot.barFg.scale.x=clamp(bot.hp/bot.maxHp,0,1);
  bot.barFg.position.x=-(1-clamp(bot.hp/bot.maxHp,0,1))*0.5;
  bot.barFg.material.color.setHex(bot.hp/bot.maxHp>0.4?0x7ee787:0xff4d4d);
}
function botShoot(bot,dist){
  var from=bot.group.position.clone().add(new THREE.Vector3(0.34,1.46,0));
  var to=(bot.targetPos||playerPos).clone();to.y-=0.15;
  bot.shotsFired++;
  var earlyMiss=bot.shotsFired<=2;   // fps-shooter: deliberate early misses
  var speedFactor=clamp(playerVel.length()/9,0,1);
  var hitChance=clamp(0.62-dist*0.011-speedFactor*0.22,0.1,0.6);
  var hit=!earlyMiss&&!dead&&Math.random()<hitChance;
  if(!hit){
    to.x+=rand(-2.4,2.4);to.y+=rand(-0.8,1.4);to.z+=rand(-2.4,2.4);
  }
  spawnTracer(from,to,0xff8a5c);
  burst(from,0xffb62e,3,1.5,0.5);
  sfxGunshot(clamp(0.75-dist*0.016,0.08,0.75),true);
  if(typeof mp!=="undefined"&&mp&&mp.role==="host")
    mpBroadcast({t:"botshot",from:[from.x,from.y,from.z],to:[to.x,to.y,to.z]});
  if(hit){
    var dmgAmt=Math.round(rand(5,9)+wave*0.8);
    if(bot.targetId&&typeof mpSendTo==="function")
      mpSendTo(bot.targetId,{t:"damage",amount:dmgAmt,from:[bot.group.position.x,bot.group.position.y,bot.group.position.z]});
    else damagePlayer(dmgAmt,bot.group.position);
  }
}
function updateBots(dt){
  bots.forEach(function(bot){
    if(!bot.alive)return;
    var pos=bot.group.position;
    var targetPos=playerPos,targetId=null,bestD=Math.hypot(playerPos.x-pos.x,playerPos.z-pos.z);
    if(typeof mp!=="undefined"&&mp&&mp.role==="host"){
      for(var pid in mp.players){
        var rp=mp.players[pid];
        if(!rp.pos||!rp.playing||rp.dead)continue;
        var pd=Math.hypot(rp.pos.x-pos.x,rp.pos.z-pos.z);
        if(pd<bestD){bestD=pd;targetPos=rp.pos;targetId=pid;}
      }
    }
    bot.targetPos=targetPos;bot.targetId=targetId;
    var toPlayer=new THREE.Vector3(targetPos.x-pos.x,0,targetPos.z-pos.z);
    var dist=toPlayer.length();
    /* perception on a timer (game-ai) */
    bot.perceptionTimer-=dt;
    if(bot.perceptionTimer<=0){
      bot.perceptionTimer=0.15;
      var wasSeen=bot.seen;
      bot.seen=dist<58&&(targetId?!mp.players[targetId].dead:!dead);
      if(bot.seen&&!wasSeen){bot.reactionAt=nowT+rand(0.3,0.6);bot.shotsFired=0;}
      if(bot.seen&&bot.state==="patrol")bot.state="chase";
      if(!bot.isBoss&&bot.hp<bot.maxHp*0.25&&dist<16)bot.state="flee";
      else if(bot.state==="flee"&&dist>30)bot.state="chase";
      else if(bot.state==="chase"&&dist<20)bot.state="attack";
      else if(bot.state==="attack"&&dist>27)bot.state="chase";
    }
    var move=new THREE.Vector3(),moving=0;
    if(bot.state==="patrol"){
      var toWp=new THREE.Vector3(bot.waypoint.x-pos.x,0,bot.waypoint.z-pos.z);
      if(toWp.length()<3)bot.waypoint.set(rand(-24,28),0,rand(-26,14));
      else{move.copy(toWp).normalize().multiplyScalar(bot.speed*0.55);moving=1;}
      bot.group.rotation.y=Math.atan2(move.x,move.z);
    }else if(bot.state==="flee"){
      move.copy(toPlayer).normalize().multiplyScalar(-bot.speed*1.18);moving=1;
      bot.group.rotation.y=Math.atan2(-toPlayer.x,-toPlayer.z);
    }else if(bot.state==="chase"){
      move.copy(toPlayer).normalize().multiplyScalar(bot.speed);moving=1;
      bot.group.rotation.y=Math.atan2(toPlayer.x,toPlayer.z);
    }else{ /* attack: hold range, strafe, shoot */
      bot.strafeTimer-=dt;
      if(bot.strafeTimer<=0){bot.strafeTimer=rand(1,2.6);bot.strafeDir*=-1;}
      var side=new THREE.Vector3(-toPlayer.z,0,toPlayer.x).normalize();
      move.addScaledVector(side,bot.strafeDir*bot.speed*0.55);
      if(dist<11)move.addScaledVector(toPlayer.clone().normalize(),-bot.speed*0.5);
      else if(dist>19)move.addScaledVector(toPlayer.clone().normalize(),bot.speed*0.6);
      moving=1;
      bot.group.rotation.y=Math.atan2(toPlayer.x,toPlayer.z);
      bot.shootTimer-=dt;
      if(bot.shootTimer<=0&&nowT>=bot.reactionAt&&playing&&!dead){
        bot.shootTimer=rand(0.55,0.95)*clamp(1.15-wave*0.04,0.6,1.15);
        botShoot(bot,dist);
      }
    }
    /* obstacle avoidance steering */
    obstacles.forEach(function(o){
      var dx=pos.x-o.x,dz=pos.z-o.z,d=Math.hypot(dx,dz),rr=o.r+1.1;
      if(d>0.001&&d<rr){move.x+=dx/d*(rr-d)*4;move.z+=dz/d*(rr-d)*4;}
    });
    bots.forEach(function(other){
      if(other===bot||!other.alive)return;
      var dx=pos.x-other.group.position.x,dz=pos.z-other.group.position.z,d=Math.hypot(dx,dz);
      if(d>0.001&&d<2.4){var sf=(2.4-d)*3.2;move.x+=dx/d*sf;move.z+=dz/d*sf;}
    });
    pos.x+= (move.x+bot.knock.x)*dt;
    pos.z+= (move.z+bot.knock.z)*dt;
    bot.knock.multiplyScalar(Math.max(0,1-8*dt));
    pos.x=clamp(pos.x,-79,79);pos.z=clamp(pos.z,-79,79);
    var groundY=supportHeight(pos.x,pos.z,pos.y+0.6);
    pos.y=lerp(pos.y,groundY,1-Math.exp(-12*dt));
    if(bot.bounceY>0||bot.bounceVel>0){
      bot.bounceVel-=16*dt;bot.bounceY+=bot.bounceVel*dt;
      if(bot.bounceY<=0){bot.bounceY=bot.bounceVel>2?-bot.bounceY*0.35:0;bot.bounceVel*=-0.35;}
      pos.y+=Math.max(0,bot.bounceY);
    }
    /* walk cycle + idle breathing (animateCharacter) */
    if(moving){
      bot.walkPhase+=dt*bot.speed*1.9;
      pos.y+=Math.abs(Math.sin(bot.walkPhase))*0.07;
    }
    animateCharacter(bot.ch||bot,bot.walkPhase,moving,bot.state==="attack",nowT);
    if(bot.flash>0){
      bot.flash-=dt;
      bot.torso.material.emissive=new THREE.Color(0x661111);
    }else if(bot.torso.material.emissive){
      bot.torso.material.emissive=new THREE.Color(0x000000);
    }
    bot.barGroup.quaternion.copy(camera.quaternion);
    bot.barGroup.visible=dist<46;
    if(bot.tag)bot.tag.visible=dist<42;
  });
  bots=bots.filter(function(b){return b.alive;});
}

function damageTree(idx,amount,point){
  var tree=treeData[idx];
  if(!tree||!tree.alive)return;
  tree.hp-=amount;
  burst(point,0xa67c4a,9,3,2);
  if(tree.hp<=0){
    tree.alive=false;
    var m=new THREE.Matrix4(),q=new THREE.Quaternion(),pv=new THREE.Vector3(tree.x,-60,tree.z),sv=new THREE.Vector3(0.001,0.001,0.001);
    m.compose(pv,q,sv);
    trunkMesh.setMatrixAt(idx,m);leafMesh.setMatrixAt(idx*2,m);leafMesh.setMatrixAt(idx*2+1,m);
    trunkMesh.instanceMatrix.needsUpdate=true;leafMesh.instanceMatrix.needsUpdate=true;
    burst(new THREE.Vector3(tree.x,tree.y+2.6,tree.z),0x4d9e42,30,5,3);
    noiseBurst(0.3,0.22,420);
    gainResource("wood",4,new THREE.Vector3(tree.x,tree.y+1.6,tree.z));
    killfeed("Tree felled +4 wood");
  }else beep(240,0.07,"square",0.05,-90);
}
function damagePlaced(mesh,amount,point){
  for(var i=0;i<placedBlocks.length;i++){
    var pb=placedBlocks[i];
    if(pb.mesh!==mesh)continue;
    pb.hp-=amount;
    burst(point,0x9aa0a6,8,3,2);
    if(pb.hp<=0){
      scene.remove(pb.mesh);
      platforms=platforms.filter(function(pf){return pf!==pb.platform;});
      placedBlocks.splice(i,1);
      gainResource("stone",1,point);
    }
    return;
  }
}
