/* Aether Strike — src/core.js
   Boot, helpers, seed, DOM refs
   Split from the original single-file build; concatenated in order by vite.config.js
   (shared game scope preserved). See README 'Architecture'. */
/* (original IIFE wrapper removed in module split) */
"use strict";
window.addEventListener("error",function(e){var b=document.getElementById("errorBox");b.style.display="block";b.textContent="Error: "+(e.message||e.type);});
var clamp=function(v,a,b){return Math.max(a,Math.min(b,v));};
var lerp=function(a,b,t){return a+(b-a)*t;};
var smooth=function(a,b,x){var t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
var isTouch=window.matchMedia&&window.matchMedia("(pointer:coarse)").matches;
var reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* seeded RNG (procedural-gen): same seed = same world */
function hashSeed(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
var seedParam=null;
try{seedParam=new URLSearchParams(window.location.search).get("seed");}catch(e){}
var SEED=(seedParam&&/^[A-Za-z0-9_-]{1,24}$/.test(seedParam))?seedParam:String(Math.floor(1000+Math.random()*9000));
var rngState=hashSeed(SEED);
function rng(){rngState|=0;rngState=rngState+0x6D2B79F5|0;var t=Math.imul(rngState^rngState>>>15,1|rngState);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
function srand(a,b){return a+rng()*(b-a);}
var rand=function(a,b){return a+Math.random()*(b-a);};
document.getElementById("seedVal").textContent="SEED "+SEED;
document.getElementById("seedLine").textContent="World seed: "+SEED+" — share it and friends get this exact valley (?seed="+SEED+")";

/* weapon as data (fps-shooter) */
var WEAPON={name:"Aether Rifle",damage:34,headshotMult:2.2,fireInterval:0.115,magSize:30,reloadTime:1.5,
  falloffStart:26,falloffEnd:75,falloffMin:0.45,spreadHip:0.016,spreadAds:0.003,adsFov:46,adsSensScale:0.55,recoil:0.011};

