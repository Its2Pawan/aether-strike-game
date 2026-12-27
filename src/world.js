/* Aether Strike — src/world.js
   Renderer, terrain, lake reflection, village/trees/rocks/clouds
   Split from the original single-file build; concatenated in order by vite.config.js
   (shared game scope preserved). See README 'Architecture'. */
/* ---------- renderer / scene (threejs-scene-setup) ---------- */
var softwareGL=false;
try{
  var probeCanvas=document.createElement("canvas");
  var probeCtx=probeCanvas.getContext("webgl2")||probeCanvas.getContext("webgl");
  if(probeCtx){
    var dbgExt=probeCtx.getExtension("WEBGL_debug_renderer_info");
    var gpuName=dbgExt?String(probeCtx.getParameter(dbgExt.UNMASKED_RENDERER_WEBGL)):"";
    softwareGL=/swiftshader|software|llvmpipe/i.test(gpuName);
  }
}catch(e){}
var lowEnd=isTouch||softwareGL;
var renderer=new THREE.WebGLRenderer({antialias:!softwareGL,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,isTouch?1.6:(Math.min(window.innerWidth,window.innerHeight)<700?1.5:1.85)));
renderer.setSize(window.innerWidth,window.innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;
renderer.outputColorSpace=THREE.SRGBColorSpace;
document.getElementById("game").appendChild(renderer.domElement);
if(softwareGL)renderer.setPixelRatio(0.75);
var baseFov=75;
function viewportSize(){
  var vv=window.visualViewport;
  return {w:Math.round(vv?vv.width:window.innerWidth),h:Math.round(vv?vv.height:window.innerHeight)};
}
function onResize(){
  var vs=viewportSize();
  camera.aspect=vs.w/Math.max(1,vs.h);
  baseFov=camera.aspect<0.8?88:(camera.aspect<1.25?81:75);
  camera.updateProjectionMatrix();
  renderer.setSize(vs.w,vs.h);
  if(typeof composer!=="undefined"&&composer)composer.setSize(vs.w,vs.h);
}
window.addEventListener("resize",onResize);
window.addEventListener("orientationchange",function(){setTimeout(onResize,60);setTimeout(onResize,350);});
if(window.visualViewport)window.visualViewport.addEventListener("resize",onResize);

var scene=new THREE.Scene();
scene.background=new THREE.Color(0x87bfe8);
scene.fog=new THREE.Fog(0xa8cbe8,55,190);
var camera=new THREE.PerspectiveCamera(75,window.innerWidth/window.innerHeight,0.1,420);
scene.add(camera);

var hemi=new THREE.HemisphereLight(0xcfe8ff,0x4a6b3a,0.85); scene.add(hemi);
var sun=new THREE.DirectionalLight(0xfff2d8,2.6);
sun.castShadow=true;
sun.shadow.mapSize.set(softwareGL?512:(lowEnd?1024:2048),softwareGL?512:(lowEnd?1024:2048));
renderer.shadowMap.autoUpdate=false;
sun.shadow.camera.left=-55;sun.shadow.camera.right=55;sun.shadow.camera.top=55;sun.shadow.camera.bottom=-55;
sun.shadow.camera.near=1;sun.shadow.camera.far=280;sun.shadow.bias=-0.0006;sun.shadow.normalBias=0.6;
scene.add(sun); scene.add(sun.target);

/* ---------- terrain height field (seeded phases) ---------- */
var WORLD=84;
var LAKE={x:-30,z:26,rx:22,rz:15};
var PH1=srand(0,6.28),PH2=srand(0,6.28),PH3=srand(0,6.28);
function heightAt(x,z){
  var h=2.3+Math.sin(x*0.045+PH1)*Math.cos(z*0.052+PH2)*2.5+Math.sin((x+z)*0.02+PH3)*1.9+Math.cos(Math.hypot(x,z)*0.055+PH1)*1.1;
  var rim=Math.max(Math.abs(x),Math.abs(z));
  h+=smooth(54,82,rim)*10.5;
  h+=smooth(34,58,x)*1.2;                       // desert rise (east)
  h+=smooth(-34,-60,z)*2.2;                     // snowfield rise (north)
  h=lerp(3.2,h,smooth(12,24,Math.hypot(x-38,z+34)));  // castle plateau
  var ld=Math.hypot((x-LAKE.x)/LAKE.rx,(z-LAKE.z)/LAKE.rz);
  h=lerp(-1.1,h,smooth(0.55,1.25,ld));
  h=lerp(2.0,h,smooth(13,26,Math.hypot(x-8,z+4)));
  h=lerp(2.1,h,smooth(5,13,Math.hypot(x,z-20)));
  return h;
}
/* procedural canvas PBR-ish textures (browser-game-visuals) */
function canvasTexture(size,draw,srgb){
  var cv=document.createElement("canvas");cv.width=cv.height=size;
  draw(cv.getContext("2d"),size);
  var tex=new THREE.CanvasTexture(cv);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  if(srgb)tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}
var speckleTex=canvasTexture(128,function(ctx,n){
  ctx.fillStyle="#f2f2ee";ctx.fillRect(0,0,n,n);
  for(var i=0;i<2600;i++){var v=185+Math.floor(rng()*70);
    ctx.fillStyle="rgb("+v+","+v+","+Math.floor(v*0.96)+")";
    ctx.fillRect(rng()*n,rng()*n,2,2);}
},true);
var roughTex=canvasTexture(128,function(ctx,n){
  ctx.fillStyle="#d9d9d9";ctx.fillRect(0,0,n,n);
  for(var i=0;i<160;i++){var v=150+Math.floor(rng()*105);
    ctx.fillStyle="rgb("+v+","+v+","+v+")";
    ctx.beginPath();ctx.arc(rng()*n,rng()*n,4+rng()*14,0,6.283);ctx.fill();}
},false);
var barkTex=canvasTexture(128,function(ctx,n){
  ctx.fillStyle="#8a6844";ctx.fillRect(0,0,n,n);
  for(var i=0;i<70;i++){ctx.fillStyle=rng()<0.5?"#6e4a2c":"#9c7a50";
    ctx.fillRect(rng()*n,0,2+rng()*4,n);}
},true);
var wallTex=canvasTexture(128,function(ctx,n){
  ctx.fillStyle="#f4ead6";ctx.fillRect(0,0,n,n);
  for(var i=0;i<900;i++){var v=215+Math.floor(rng()*35);
    ctx.fillStyle="rgb("+v+","+Math.floor(v*0.94)+","+Math.floor(v*0.82)+")";
    ctx.fillRect(rng()*n,rng()*n,3,3);}
  ctx.strokeStyle="rgba(120,90,60,.55)";ctx.lineWidth=3;
  ctx.strokeRect(2,2,n-4,n-4);
  ctx.beginPath();ctx.moveTo(0,n/2);ctx.lineTo(n,n/2);ctx.stroke();
},true);
/* smooth sculpted terrain: heightmap mesh with biome vertex colors */
function distToSegment(px,pz,ax,az,bx,bz){
  var dx=bx-ax,dz=bz-az,t=clamp(((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz),0,1);
  return Math.hypot(px-(ax+dx*t),pz-(az+dz*t));
}
(function buildTerrain(){
  var size=WORLD*2,seg=lowEnd?84:118;
  var geo=new THREE.PlaneGeometry(size,size,seg,seg);
  geo.rotateX(-Math.PI/2);
  var posAttr=geo.attributes.position;
  var colors=new Float32Array(posAttr.count*3);
  var c=new THREE.Color();
  for(var i=0;i<posAttr.count;i++){
    var x=posAttr.getX(i),z=posAttr.getZ(i),h=heightAt(x,z);
    posAttr.setY(i,h);
    var v=0.93+rng()*0.13;
    if(h<0.75)c.setRGB(0.86*v,0.75*v,0.5*v);
    else if(h>9.6||z<-40)c.setRGB(0.94*v,0.96*v,1.0*v);
    else if(x>32&&h<7.4)c.setRGB(0.89*v,0.69*v,0.4*v);
    else if(h>7.2)c.setRGB(0.53*v,0.53*v,0.56*v);
    else if(x<-26)c.setRGB(0.21*v,0.49*v,0.25*v);
    else if(h>5.4)c.setRGB(0.43*v,0.56*v,0.31*v);
    else c.setRGB(0.31*v,0.63*v,0.27*v);
    /* worn dirt paths with darkened ruts (parallax-style ground detail) */
    var pathD=Math.min(
      distToSegment(x,z,0,20,8,-4),
      distToSegment(x,z,8,-4,38,-34),
      distToSegment(x,z,8,-4,-24,20),
      distToSegment(x,z,0,20,44,18));
    if(pathD<2.4&&h>0.8){
      var rut=0.55+0.45*Math.abs(Math.sin(pathD*3.4));
      var mixAmt=(1-pathD/2.4)*0.75;
      c.r=lerp(c.r,0.52*rut,mixAmt);c.g=lerp(c.g,0.4*rut,mixAmt);c.b=lerp(c.b,0.26*rut,mixAmt);
    }
    colors[i*3]=c.r;colors[i*3+1]=c.g;colors[i*3+2]=c.b;
  }
  geo.setAttribute("color",new THREE.BufferAttribute(colors,3));
  geo.computeVertexNormals();
  var mat=new THREE.MeshStandardMaterial({map:speckleTex,roughnessMap:roughTex,roughness:1,metalness:0,vertexColors:true});
  speckleTex.repeat.set(48,48);
  var mesh=new THREE.Mesh(geo,mat);
  mesh.receiveShadow=true;mesh.castShadow=!softwareGL;
  scene.add(mesh);
  /* distant mountain silhouettes for horizon depth */
  var mMat=new THREE.MeshStandardMaterial({color:0x6d84a0,roughness:1,flatShading:true});
  var snowMat=new THREE.MeshStandardMaterial({color:0xeef4fa,roughness:0.9,flatShading:true});
  for(var mi=0;mi<14;mi++){
    var ang=mi/14*Math.PI*2+0.2,mr=150+rng()*45,mh=34+rng()*30;
    var cone=new THREE.Mesh(new THREE.ConeGeometry(34+rng()*22,mh,7),mMat);
    cone.position.set(Math.cos(ang)*mr,mh/2-4,Math.sin(ang)*mr);
    scene.add(cone);
    var cap=new THREE.Mesh(new THREE.ConeGeometry(13,mh*0.34,7),snowMat);
    cap.position.set(cone.position.x,mh-4-mh*0.17,cone.position.z);
    scene.add(cap);
  }
})();

/* ---------- reflective lake (planar reflection) ---------- */
var gunGroup=null;
var water=(function(){
  var rt=new THREE.WebGLRenderTarget(lowEnd?384:768,lowEnd?384:768);
  var reflectFrame=0;
  var virtualCamera=new THREE.PerspectiveCamera();
  var reflectorPos=new THREE.Vector3(),camPos=new THREE.Vector3(),rotM=new THREE.Matrix4(),
      normal=new THREE.Vector3(0,1,0),view=new THREE.Vector3(),lookAt=new THREE.Vector3(),target=new THREE.Vector3();
  var mat=new THREE.ShaderMaterial({
    uniforms:{tDiffuse:{value:rt.texture},textureMatrix:{value:new THREE.Matrix4()},time:{value:0}},
    vertexShader:"uniform mat4 textureMatrix;varying vec4 vUv;varying vec2 vP;void main(){vUv=textureMatrix*vec4(position,1.0);vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader:"uniform sampler2D tDiffuse;uniform float time;varying vec4 vUv;varying vec2 vP;"+
      "void main(){vec2 rip=vec2(sin(vP.y*14.0+time*1.6),cos(vP.x*13.0+time*1.3))*0.012;"+
      "vec4 uv=vUv;uv.xy+=rip*uv.w;vec3 refl=texture2DProj(tDiffuse,uv).rgb;"+
      "vec3 deep=vec3(0.05,0.28,0.42);vec3 col=mix(deep,refl,0.72);"+
      "gl_FragColor=vec4(col,0.88);}",
    transparent:true
  });
  var mesh=new THREE.Mesh(new THREE.CircleGeometry(1,40),mat);
  mesh.scale.set(LAKE.rx+3,LAKE.rz+3,1);
  mesh.rotation.x=-Math.PI/2;
  mesh.position.set(LAKE.x,0.42,LAKE.z);
  mesh.onBeforeRender=function(rend,scn,cam){
    if(cam===virtualCamera)return;
    reflectFrame++;
    if(reflectFrame%(softwareGL?5:(lowEnd?3:2))!==0)return;   // reuse last reflection on alternate frames
    reflectorPos.setFromMatrixPosition(mesh.matrixWorld);
    camPos.setFromMatrixPosition(cam.matrixWorld);
    view.subVectors(reflectorPos,camPos);
    if(view.dot(normal)>0)return;
    view.reflect(normal).negate(); view.add(reflectorPos);
    rotM.extractRotation(cam.matrixWorld);
    lookAt.set(0,0,-1).applyMatrix4(rotM).add(camPos);
    target.subVectors(reflectorPos,lookAt);
    target.reflect(normal).negate(); target.add(reflectorPos);
    virtualCamera.position.copy(view);
    virtualCamera.up.set(0,1,0).applyMatrix4(rotM).reflect(normal);
    virtualCamera.lookAt(target);
    virtualCamera.near=cam.near; virtualCamera.far=cam.far;
    virtualCamera.updateMatrixWorld();
    virtualCamera.projectionMatrix.copy(cam.projectionMatrix);
    var tm=mat.uniforms.textureMatrix.value;
    tm.set(0.5,0,0,0.5, 0,0.5,0,0.5, 0,0,0.5,0.5, 0,0,0,1);
    tm.multiply(virtualCamera.projectionMatrix);
    tm.multiply(virtualCamera.matrixWorldInverse);
    tm.multiply(mesh.matrixWorld);
    mesh.visible=false;
    if(gunGroup)gunGroup.visible=false;
    var curRT=rend.getRenderTarget(),curShadow=rend.shadowMap.autoUpdate;
    rend.shadowMap.autoUpdate=false;
    rend.setRenderTarget(rt);
    rend.state.buffers.depth.setMask(true);
    rend.clear();
    rend.render(scn,virtualCamera);
    rend.setRenderTarget(curRT);
    rend.shadowMap.autoUpdate=curShadow;
    mesh.visible=true;
    if(gunGroup)gunGroup.visible=true;
  };
  scene.add(mesh);
  return mesh;
})();

/* ---------- village, trees, rocks, clouds ---------- */
var obstacles=[];
function box(w,h,d,color,x,y,z,parent,tex){
  var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),
    new THREE.MeshStandardMaterial({color:color,map:tex||null,roughnessMap:roughTex,roughness:0.92,metalness:0}));
  m.position.set(x,y,z); m.castShadow=!softwareGL; m.receiveShadow=true;
  (parent||scene).add(m); return m;
}
var houseSpots=[[2,-12],[15,-13],[16,3],[1,5],[-7,-4],[11,-3]];
houseSpots.forEach(function(hs,hi){
  var x=hs[0],z=hs[1],gy=heightAt(x,z),g=new THREE.Group();
  g.position.set(x,gy,z);g.rotation.y=(hi%4)*Math.PI/2+0.12*(hi-2);
  var wall=[0xf0e2c8,0xe6d0ae,0xe9d8bc,0xdfc9a4][hi%4];
  var roofCol=[0xa8542f,0x8a4a34,0x6e7f8a,0xa8542f][hi%4];
  var enterable=(hi===0||hi===5);
  if(enterable){
    box(6,3.4,0.35,wall,0,1.7,-2.35,g,wallTex);
    box(0.35,3.4,5,wall,-2.85,1.7,0,g,wallTex);
    box(0.35,3.4,5,wall,2.85,1.7,0,g,wallTex);
    box(2.2,3.4,0.35,wall,-1.9,1.7,2.35,g,wallTex);
    box(2.2,3.4,0.35,wall,1.9,1.7,2.35,g,wallTex);
    box(1.7,1.0,0.35,wall,0,2.9,2.35,g,wallTex);
    /* interior: table, bed, lantern */
    box(1.7,0.16,1.1,0x8a5a33,-1.5,0.85,-1.2,g);
    box(0.14,0.8,0.14,0x6e4a2c,-2.2,0.4,-1.6,g);box(0.14,0.8,0.14,0x6e4a2c,-0.8,0.4,-0.8,g);
    box(1.15,0.5,2.3,0x7d3c98,1.9,0.32,-1.1,g);
    box(1.0,0.28,0.7,0xffffff,1.9,0.62,-2.0,g);
    var lamp=new THREE.Mesh(new THREE.SphereGeometry(0.2,12,10),
      new THREE.MeshStandardMaterial({color:0xffd97a,emissive:0xffb62e,emissiveIntensity:1.9}));
    lamp.position.set(0,2.5,0);g.add(lamp);
    var lampLight=new THREE.PointLight(0xffb62e,0.85,9);lampLight.position.set(0,2.5,0);g.add(lampLight);
  }else{
    box(6,3.4,5,wall,0,1.7,0,g,wallTex);
  }
  var roof=new THREE.Mesh(new THREE.ConeGeometry(4.9,2.3,4),
    new THREE.MeshStandardMaterial({color:roofCol,roughness:0.85,flatShading:true}));
  roof.position.y=4.55;roof.rotation.y=Math.PI/4;roof.scale.set(1,1,0.86);
  roof.castShadow=true;roof.receiveShadow=true;g.add(roof);
  var chimney=new THREE.Mesh(new THREE.CylinderGeometry(0.32,0.38,1.5,10),
    new THREE.MeshStandardMaterial({color:0x9a8d84,roughness:0.95}));
  chimney.position.set(1.8,5.1,-1.1);chimney.castShadow=true;g.add(chimney);
  box(1.1,2.15,0.16,0x6e4a2c,0,1.08,2.54,g);
  var knob=new THREE.Mesh(new THREE.SphereGeometry(0.07,10,8),
    new THREE.MeshStandardMaterial({color:0xffb62e,metalness:0.8,roughness:0.3}));
  knob.position.set(0.38,1.05,2.66);g.add(knob);
  var winMat=new THREE.MeshStandardMaterial({color:0xffd97a,emissive:0xffb62e,emissiveIntensity:1.5,roughness:0.35});
  var frameMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.7});
  [[-1.8,2.0,2.53,0],[1.8,2.0,2.53,0],[-3.03,2.0,0,1],[3.03,2.0,0,1]].forEach(function(w){
    var fr=new THREE.Mesh(new THREE.BoxGeometry(1.05,1.05,0.1),frameMat);
    fr.position.set(w[0],w[1],w[2]);if(w[3])fr.rotation.y=Math.PI/2;g.add(fr);
    var wm=new THREE.Mesh(new THREE.BoxGeometry(0.88,0.88,0.13),winMat);
    wm.position.set(w[0],w[1],w[2]);if(w[3])wm.rotation.y=Math.PI/2;g.add(wm);
  });
  scene.add(g);
  if(!enterable)obstacles.push({x:x,z:z,r:4.2});
});
(function(){
  var gy=heightAt(8,-4);
  box(2.2,1.0,2.2,0x8d8d94,8,gy+0.5,-4); box(2.6,0.3,2.6,0x6e4a2c,8,gy+2.3,-4);
  box(0.25,2.3,0.25,0x6e4a2c,7.1,gy+1.15,-4); box(0.25,2.3,0.25,0x6e4a2c,8.9,gy+1.15,-4);
  obstacles.push({x:8,z:-4,r:1.8});
  [[5,1],[12,-8],[-2,-9]].forEach(function(c){
    var y=heightAt(c[0],c[1]);
    box(1.2,1.2,1.2,0xa67c4a,c[0],y+0.6,c[1]); box(0.9,0.9,0.9,0x966f3e,c[0]+0.2,y+1.65,c[1]);
    obstacles.push({x:c[0],z:c[1],r:1.1});
  });
})();
var treeData=[],trunkMesh=null,leafMesh=null;
(function treesAndRocks(){
  var spots=[],tries=0;
  while(spots.length<190&&tries<1400){
    tries++;
    var x=srand(-78,78),z=srand(-78,78),h=heightAt(x,z);
    if(h<0.9||h>7.4||x>34)continue;
    if(Math.hypot(x-8,z+4)<15)continue;
    if(Math.hypot(x,z-20)<6)continue;
    if(Math.hypot(x-38,z+34)<14)continue;
    spots.push([x,z,h]);
  }
  var trunkGeo=new THREE.CylinderGeometry(0.16,0.3,2.4,8);trunkGeo.translate(0,1.2,0);
  var trunkM=new THREE.MeshStandardMaterial({map:barkTex,roughnessMap:roughTex,roughness:1});
  var leafGeo=new THREE.IcosahedronGeometry(1.45,1);
  var leafM=new THREE.MeshStandardMaterial({map:speckleTex,roughness:0.92,flatShading:true});
  var trunks=new THREE.InstancedMesh(trunkGeo,trunkM,spots.length);
  var leaves=new THREE.InstancedMesh(leafGeo,leafM,spots.length*2);
  trunks.castShadow=leaves.castShadow=true;trunks.receiveShadow=leaves.receiveShadow=true;
  /* L-system style branches: recursive-ish angled limbs from trunk tops */
  var branchGeo=new THREE.CylinderGeometry(0.045,0.1,1.5,6);branchGeo.translate(0,0.75,0);
  var branchCount=spots.length*3;
  var branches=new THREE.InstancedMesh(branchGeo,trunkM,branchCount);
  branches.castShadow=true;
  var vineGeo=new THREE.CylinderGeometry(0.035,0.035,1.7,5);vineGeo.translate(0,-0.85,0);
  var vines=new THREE.InstancedMesh(vineGeo,
    new THREE.MeshStandardMaterial({color:0x3f7a34,roughness:0.95}),spots.length);
  var m=new THREE.Matrix4(),e=new THREE.Euler(),q=new THREE.Quaternion(),
      pv=new THREE.Vector3(),sv=new THREE.Vector3(),c=new THREE.Color();
  spots.forEach(function(sp,i){
    var sc=srand(0.85,1.55),pine=sp[2]>4.6||sp[1]<-26;
    e.set(srand(-0.05,0.05),srand(0,6.28),srand(-0.05,0.05));q.setFromEuler(e);
    pv.set(sp[0],sp[2]-0.1,sp[1]);sv.set(sc,sc,sc);
    m.compose(pv,q,sv);trunks.setMatrixAt(i,m);
    /* foliage: two rounded canopy spheres (pines get tall cone-like scale) */
    pv.set(sp[0],sp[2]+(pine?3.5:3.15)*sc,sp[1]);
    sv.set(sc,sc*(pine?1.55:0.92),sc);
    m.compose(pv,q,sv);leaves.setMatrixAt(i*2,m);
    c.setHSL(pine?0.36:0.31+rng()*0.06,0.52,pine?0.2+rng()*0.07:0.27+rng()*0.13);
    leaves.setColorAt(i*2,c);
    pv.set(sp[0]+srand(-0.5,0.5)*sc,sp[2]+(pine?4.7:4.05)*sc,sp[1]+srand(-0.5,0.5)*sc);
    sv.set(sc*0.66,sc*(pine?1.1:0.62),sc*0.66);
    m.compose(pv,q,sv);leaves.setMatrixAt(i*2+1,m);
    c.setHSL(pine?0.36:0.31+rng()*0.06,0.52,pine?0.24+rng()*0.07:0.32+rng()*0.13);
    leaves.setColorAt(i*2+1,c);
    for(var bIdx=0;bIdx<3;bIdx++){
      var ba=bIdx/3*Math.PI*2+srand(-0.4,0.4);
      e.set(Math.cos(ba)*0.75,ba,Math.sin(ba)*0.75);q.setFromEuler(e);
      pv.set(sp[0],sp[2]+2.05*sc,sp[1]);sv.set(sc,sc*srand(0.8,1.2),sc);
      m.compose(pv,q,sv);branches.setMatrixAt(i*3+bIdx,m);
    }
    e.set(0,0,0);q.setFromEuler(e);
    pv.set(sp[0]+srand(-1.1,1.1)*sc,sp[2]+3.1*sc,sp[1]+srand(-1.1,1.1)*sc);
    sv.set(1,sc*srand(0.6,1.2),1);
    m.compose(pv,q,sv);vines.setMatrixAt(i,m);
    obstacles.push({x:sp[0],z:sp[1],r:0.7});
    treeData.push({x:sp[0],z:sp[1],y:sp[2],sc:sc,hp:70,alive:true});
  });
  trunkMesh=trunks;leafMesh=leaves;
  scene.add(trunks);scene.add(leaves);scene.add(branches);scene.add(vines);
  /* desert cacti */
  var cactusGeo=new THREE.CapsuleGeometry(0.34,1.5,4,10);cactusGeo.translate(0,1.1,0);
  var cacti=new THREE.InstancedMesh(cactusGeo,
    new THREE.MeshStandardMaterial({color:0x3e7d44,roughness:0.85}),46);
  cacti.castShadow=true;
  for(var ci=0;ci<46;ci++){
    var cx=srand(38,76),cz=srand(-58,58),ch=heightAt(cx,cz),csc=srand(0.7,1.4);
    e.set(0,srand(0,6.28),srand(-0.06,0.06));q.setFromEuler(e);
    pv.set(cx,ch-0.05,cz);sv.set(csc,csc,csc);
    m.compose(pv,q,sv);cacti.setMatrixAt(ci,m);
    obstacles.push({x:cx,z:cz,r:0.55});
  }
  scene.add(cacti);
  var rockG=new THREE.DodecahedronGeometry(1,1);
  var rockM=new THREE.MeshStandardMaterial({color:0x83868c,roughness:0.95,flatShading:true});
  var rocks=new THREE.InstancedMesh(rockG,rockM,90);
  rocks.castShadow=rocks.receiveShadow=true;
  for(var i=0;i<90;i++){
    var x=srand(-80,80),z=srand(-80,80),h=heightAt(x,z),sc=srand(0.5,1.9);
    e.set(srand(0,3),srand(0,3),srand(0,3));q.setFromEuler(e);
    pv.set(x,h+sc*0.32,z);sv.set(sc,sc*0.72,sc);
    m.compose(pv,q,sv);rocks.setMatrixAt(i,m);
    if(sc>1.0)obstacles.push({x:x,z:z,r:sc*0.9});
  }
  scene.add(rocks);
})();
/* instanced grass tufts + flowers */
(function grassTufts(){
  var bladeTex=canvasTexture(64,function(ctx,n){
    ctx.clearRect(0,0,n,n);
    for(var i=0;i<26;i++){
      var x=6+rng()*(n-12),h=n*(0.45+rng()*0.5),lean=(rng()-0.5)*16;
      ctx.strokeStyle="rgb("+Math.floor(60+rng()*50)+","+Math.floor(150+rng()*70)+",60)";
      ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,n);
      ctx.quadraticCurveTo(x+lean*0.4,n-h*0.6,x+lean,n-h);ctx.stroke();
    }
  },true);
  var geo=new THREE.PlaneGeometry(1.15,0.85);geo.translate(0,0.42,0);
  var mat=new THREE.MeshStandardMaterial({map:bladeTex,alphaTest:0.35,side:THREE.DoubleSide,roughness:0.95});
  var spots=[],tries=0;
  while(spots.length<(lowEnd?380:1100)&&tries<5000){
    tries++;var x=srand(-78,78),z=srand(-78,78),h=heightAt(x,z);
    if(h<0.85||h>5.6||x>34)continue;
    spots.push([x,z,h]);
  }
  var tufts=new THREE.InstancedMesh(geo,mat,spots.length);
  tufts.receiveShadow=true;
  var m=new THREE.Matrix4(),e=new THREE.Euler(),q=new THREE.Quaternion(),pv=new THREE.Vector3(),sv=new THREE.Vector3(),c=new THREE.Color();
  spots.forEach(function(sp,i){
    e.set(0,srand(0,6.28),0);q.setFromEuler(e);
    var sc=srand(0.7,1.6);pv.set(sp[0],sp[2]-0.03,sp[1]);sv.set(sc,sc,sc);
    m.compose(pv,q,sv);tufts.setMatrixAt(i,m);
    c.setHSL(0.3+rng()*0.07,0.6,0.32+rng()*0.18);tufts.setColorAt(i,c);
  });
  scene.add(tufts);
  var flowerGeo=new THREE.BoxGeometry(0.16,0.16,0.16);
  var flowers=new THREE.InstancedMesh(flowerGeo,new THREE.MeshStandardMaterial({roughness:0.7,emissive:0x222222}),220);
  var cols=[0xff5c8a,0xffd93d,0xffffff,0xb388ff,0xff8a5c];
  for(var i=0;i<220;i++){
    var sp=spots[Math.floor(rng()*spots.length)]||[0,20,2];
    pv.set(sp[0]+srand(-1,1),sp[2]+0.42,sp[1]+srand(-1,1));
    e.set(0,srand(0,3),0);q.setFromEuler(e);sv.set(1,1,1);
    m.compose(pv,q,sv);flowers.setMatrixAt(i,m);
    flowers.setColorAt(i,c.setHex(cols[i%cols.length]));
  }
  scene.add(flowers);
})();
/* destructible voxel chunks (Voxel Tools concept): shoot/melee to break */
var chunkMesh=null,chunkData=[];
(function makeChunks(){
  var geo=new THREE.DodecahedronGeometry(0.62,1);
  var mat=new THREE.MeshStandardMaterial({map:speckleTex,roughnessMap:roughTex,roughness:0.95,flatShading:true});
  var count=150;
  chunkMesh=new THREE.InstancedMesh(geo,mat,count);
  chunkMesh.castShadow=true;chunkMesh.receiveShadow=true;
  var m=new THREE.Matrix4(),e=new THREE.Euler(),q=new THREE.Quaternion(),pv=new THREE.Vector3(),sv=new THREE.Vector3(),c=new THREE.Color();
  var cols=[0x8d8d94,0xa67c4a,0x3a3a3a,0xd8c9b8,0xffd93d,0x5ce1e6,0x7a5c3e];
  var types=["stone","wood","coal","iron","gold","diamond","stone"];
  for(var i=0;i<count;i++){
    var x,z,h,tries=0;
    do{x=srand(-76,76);z=srand(-76,76);h=heightAt(x,z);tries++;}
    while((h<0.8||h>8||Math.hypot(x,z-20)<4)&&tries<40);
    var stack=(i%17===0)?0.95:0;
    var sc=srand(0.8,1.35);
    pv.set(x,h+0.48*sc+stack,z);
    e.set(0,srand(0,6.28),0);q.setFromEuler(e);sv.set(sc,sc,sc);
    m.compose(pv,q,sv);chunkMesh.setMatrixAt(i,m);
    var col=cols[i%cols.length];
    chunkMesh.setColorAt(i,c.setHex(col));
    var rtype=(i%23===0)?"diamond":(i%11===0)?"gold":types[i%types.length];
    var colMap={stone:0x8d8d94,wood:0xa67c4a,coal:0x3a3a3a,iron:0xd8c9b8,gold:0xffd93d,diamond:0x5ce1e6};
    chunkMesh.setColorAt(i,c.setHex(colMap[rtype]));
    chunkData.push({x:x,y:pv.y,z:z,sc:sc,rot:e.y,hp:60,alive:true,color:colMap[rtype],type:rtype});
  }
  scene.add(chunkMesh);
})();
function damageChunk(idx,amount,point){
  var ch=chunkData[idx];
  if(!ch||!ch.alive)return;
  ch.hp-=amount;
  burst(point||new THREE.Vector3(ch.x,ch.y,ch.z),ch.color,10,3.5,2);
  var m=new THREE.Matrix4(),e=new THREE.Euler(0,ch.rot,0),q=new THREE.Quaternion().setFromEuler(e);
  if(ch.hp<=0){
    ch.alive=false;score+=5;
    burst(new THREE.Vector3(ch.x,ch.y,ch.z),ch.color,30,5.5,3.5);
    noiseBurst(0.16,0.16,600);
    if(Math.random()<0.18)dropLoot(new THREE.Vector3(ch.x,ch.y,ch.z));
    m.compose(new THREE.Vector3(ch.x,-50,ch.z),q,new THREE.Vector3(0.001,0.001,0.001));
    killfeed("Ore rock smashed  +5");
    if(typeof gainResource==="function")gainResource(ch.type||"stone",ch.type==="diamond"?1:2,new THREE.Vector3(ch.x,ch.y,ch.z));
  }else{
    var sc=ch.sc*(0.55+0.45*ch.hp/60);
    m.compose(new THREE.Vector3(ch.x,ch.y-(ch.sc-sc)*0.48,ch.z),q,new THREE.Vector3(sc,sc,sc));
    beep(220,0.07,"square",0.05,-80);
  }
  chunkMesh.setMatrixAt(idx,m);
  chunkMesh.instanceMatrix.needsUpdate=true;
  updateHUD();
}
var clouds=[];
(function makeClouds(){
  var mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,transparent:true,opacity:0.88});
  for(var i=0;i<16;i++){
    var g=new THREE.Group();
    var n=3+Math.floor(rng()*3);
    for(var j=0;j<n;j++){
      var b=new THREE.Mesh(new THREE.BoxGeometry(srand(5,11),srand(1.2,2),srand(3.5,6)),mat);
      b.position.set(j*srand(2.5,4.5)-n*1.8,srand(-0.4,0.6),srand(-2,2));
      g.add(b);
    }
    g.position.set(srand(-110,110),srand(34,48),srand(-110,110));
    scene.add(g); clouds.push(g);
  }
})();
var sunSprite=(function(){
  var cv=document.createElement("canvas");cv.width=cv.height=128;
  var ctx=cv.getContext("2d");var gr=ctx.createRadialGradient(64,64,4,64,64,64);
  gr.addColorStop(0,"rgba(255,246,200,1)");gr.addColorStop(0.25,"rgba(255,214,110,.95)");gr.addColorStop(1,"rgba(255,180,60,0)");
  ctx.fillStyle=gr;ctx.fillRect(0,0,128,128);
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false,fog:false}));
  sp.scale.set(46,46,1);scene.add(sp);return sp;
})();
/* fake volumetric: additive light shafts + floating dust */
var lightShafts=[];
(function makeShafts(){
  var shaftTex=canvasTexture(64,function(ctx,n){
    var g=ctx.createLinearGradient(0,0,n,0);
    g.addColorStop(0,"rgba(255,230,170,0)");g.addColorStop(0.5,"rgba(255,230,170,.85)");g.addColorStop(1,"rgba(255,230,170,0)");
    ctx.fillStyle=g;ctx.fillRect(0,0,n,n);
    var g2=ctx.createLinearGradient(0,0,0,n);
    g2.addColorStop(0,"rgba(0,0,0,0)");g2.addColorStop(1,"rgba(0,0,0,1)");
    ctx.globalCompositeOperation="destination-out";ctx.fillStyle=g2;ctx.fillRect(0,0,n,n);
  },false);
  for(var i=0;i<12;i++){
    var mat=new THREE.MeshBasicMaterial({map:shaftTex,transparent:true,opacity:0.1,
      blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});
    var shaft=new THREE.Mesh(new THREE.PlaneGeometry(srand(2.5,5),30),mat);
    var x=srand(-42,42),z=srand(-42,42);
    shaft.position.set(x,heightAt(x,z)+13,z);
    shaft.rotation.z=0.48;
    scene.add(shaft);lightShafts.push(shaft);
  }
})();
var dustPoints=(function(){
  var N=380,pos=new Float32Array(N*3);
  for(var i=0;i<N;i++){pos[i*3]=srand(-55,55);pos[i*3+1]=srand(1,20);pos[i*3+2]=srand(-55,55);}
  var geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
  var cv=document.createElement("canvas");cv.width=cv.height=32;
  var ctx=cv.getContext("2d");var g=ctx.createRadialGradient(16,16,1,16,16,16);
  g.addColorStop(0,"rgba(255,244,200,1)");g.addColorStop(1,"rgba(255,244,200,0)");
  ctx.fillStyle=g;ctx.fillRect(0,0,32,32);
  var pts=new THREE.Points(geo,new THREE.PointsMaterial({size:0.16,map:new THREE.CanvasTexture(cv),
    transparent:true,opacity:0.55,blending:THREE.AdditiveBlending,depthWrite:false}));
  pts.frustumCulled=false;scene.add(pts);return pts;
})();
/* emissive bloom composer + quality guard */
var composer=null,bloomOn=false,pixelRatioCap=renderer.getPixelRatio(),qualityCooldown=0;
try{
  if(THREE.EffectComposer&&THREE.UnrealBloomPass&&THREE.OutputPass){
    composer=new THREE.EffectComposer(renderer);
    composer.addPass(new THREE.RenderPass(scene,camera));
    var bloomPass=new THREE.UnrealBloomPass(
      new THREE.Vector2(window.innerWidth,window.innerHeight),0.45,0.4,0.82);
    composer.addPass(bloomPass);
    composer.addPass(new THREE.OutputPass());
    bloomOn=!lowEnd;
  }
}catch(e){composer=null;bloomOn=false;}
function refreshQualityBtn(){
  document.getElementById("qualityBtn").textContent="BLOOM: "+(bloomOn?"ON":"OFF");
}
refreshQualityBtn();
onResize();
document.getElementById("qualityBtn").addEventListener("click",function(){
  var tiers=["Ultra","High","Medium","Low"];
  var next=tiers[(tiers.indexOf(qualityTier)+1)%tiers.length];
  qualityTier=next;qualityCooldown=8;
  if(typeof applyQuality==="function")applyQuality();
});
