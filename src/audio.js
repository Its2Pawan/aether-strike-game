/* Aether Strike — src/audio.js
   Layered synth SFX, ambience, composed music
   Split from the original single-file build; concatenated in order by vite.config.js
   (shared game scope preserved). See README 'Architecture'. */
/* ---------- audio engine: layered synth SFX + composed music + ambience ----------
   Methods: ChipTone-style layered noise/oscillator SFX, Bosca-style chord-loop
   composition (Am-F-C-G pads/bass/arp/drums), audio-design bus routing with
   master compressor + limiter so nothing clips. */
var audioCtx=null,masterGain=null,sfxGain=null,musicGain=null,voiceGain=null,ambGain=null,reverbSend=null;
var noiseBuf=null,musicOn=true,musicTimer=null,musicStep=0;
var VOL={sfx:0.9,music:0.55,voice:0.9};
var MUSIC_CHORDS=[[220,261.63,329.63],[174.61,220,261.63],[261.63,329.63,392],[196,246.94,293.66]]; /* Am F C G */
var BOSS_CHORDS=[[220,261.63,329.63],[220,261.63,329.63],[174.61,220,261.63],[164.81,207.65,246.94]]; /* Am Am F E */
var MUSIC_MELODY=[0,-1,2,-1,1,-1,2,0,0,-1,1,-1,2,-1,1,-1,2,-1,1,0,-1,1,2,-1,1,-1,0,-1,-1,-1,1,-1];
function makeImpulse(dur,decay){
  var rate=audioCtx.sampleRate,len=Math.floor(rate*dur),buf=audioCtx.createBuffer(2,len,rate);
  for(var c=0;c<2;c++){var d=buf.getChannelData(c);
    for(var i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,decay);}
  return buf;
}
function ensureAudio(){
  try{
    if(!audioCtx){
      audioCtx=new (window.AudioContext||window.webkitAudioContext)();
      var comp=audioCtx.createDynamicsCompressor();
      comp.threshold.value=-16;comp.knee.value=18;comp.ratio.value=5;
      comp.attack.value=0.004;comp.release.value=0.18;
      var limiter=audioCtx.createDynamicsCompressor();
      limiter.threshold.value=-2.5;limiter.knee.value=0;limiter.ratio.value=20;
      limiter.attack.value=0.001;limiter.release.value=0.08;
      masterGain=audioCtx.createGain();masterGain.gain.value=0.92;
      masterGain.connect(comp);comp.connect(limiter);limiter.connect(audioCtx.destination);
      sfxGain=audioCtx.createGain();sfxGain.gain.value=VOL.sfx;sfxGain.connect(masterGain);
      musicGain=audioCtx.createGain();musicGain.gain.value=musicOn?VOL.music:0;musicGain.connect(masterGain);
      voiceGain=audioCtx.createGain();voiceGain.gain.value=VOL.voice;voiceGain.connect(masterGain);
      ambGain=audioCtx.createGain();ambGain.gain.value=0.5;ambGain.connect(masterGain);
      var verb=audioCtx.createConvolver();verb.buffer=makeImpulse(1.7,2.6);
      var verbGain=audioCtx.createGain();verbGain.gain.value=0.5;
      reverbSend=audioCtx.createGain();reverbSend.gain.value=1;
      reverbSend.connect(verb);verb.connect(verbGain);verbGain.connect(masterGain);
      var nlen=audioCtx.sampleRate*2;noiseBuf=audioCtx.createBuffer(1,nlen,audioCtx.sampleRate);
      var nd=noiseBuf.getChannelData(0);
      for(var i=0;i<nlen;i++)nd[i]=Math.random()*2-1;
    }
    if(audioCtx.state==="suspended")audioCtx.resume();
  }catch(e){}
}
function tone(freq,dur,type,vol,when,dest,slide,filterFreq){
  if(!audioCtx)return;
  try{
    var t=when||audioCtx.currentTime;
    var o=audioCtx.createOscillator(),g=audioCtx.createGain();
    o.type=type||"sine";o.frequency.setValueAtTime(Math.max(24,freq),t);
    if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(24,freq+slide),t+dur);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002,vol),t+Math.min(0.012,dur*0.25));
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    var out=g;
    if(filterFreq){
      var f=audioCtx.createBiquadFilter();f.type="lowpass";f.frequency.value=filterFreq;
      o.connect(f);f.connect(g);
    }else o.connect(g);
    g.connect(dest||sfxGain);
    o.start(t);o.stop(t+dur+0.03);
  }catch(e){}
}
function noiseHit(dur,vol,filterType,freq,when,dest,q,slideTo){
  if(!audioCtx||!noiseBuf)return;
  try{
    var t=when||audioCtx.currentTime;
    var src=audioCtx.createBufferSource();src.buffer=noiseBuf;src.loop=true;
    src.playbackRate.value=0.85+Math.random()*0.3;
    var f=audioCtx.createBiquadFilter();f.type=filterType||"lowpass";
    f.frequency.setValueAtTime(freq||1800,t);f.Q.value=q||0.7;
    if(slideTo)f.frequency.exponentialRampToValueAtTime(Math.max(40,slideTo),t+dur);
    var g=audioCtx.createGain();
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002,vol),t+Math.min(0.008,dur*0.2));
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    src.connect(f);f.connect(g);g.connect(dest||sfxGain);
    src.start(t,Math.random()*1.4);src.stop(t+dur+0.03);
  }catch(e){}
}
function beep(freq,dur,type,vol,slide){
  if(!audioCtx)return;
  tone(freq,dur,type||"square",(vol||0.08)*0.85,0,sfxGain,slide,5200);
}
function noiseBurst(dur,vol,freq){
  if(!audioCtx)return;
  noiseHit(dur,(vol||0.2)*0.85,"lowpass",freq||1800,0,sfxGain);
  noiseHit(dur*0.7,(vol||0.2)*0.22,"lowpass",(freq||1800)*0.6,0,reverbSend);
}
/* ---- layered SFX ---- */
function sfxGunshot(vol,enemy){
  if(!audioCtx)return;
  var v=vol==null?1:vol,t=audioCtx.currentTime;
  noiseHit(0.045,0.5*v,"highpass",2600,t,sfxGain);                    /* crack */
  noiseHit(0.16,0.62*v,"bandpass",enemy?750:950,t,sfxGain,0.6,240);   /* body */
  tone(enemy?72:82,0.19,"sine",0.55*v,t,sfxGain,-42);                 /* sub thump */
  noiseHit(0.34,0.16*v,"lowpass",900,t+0.015,reverbSend,0.7,220);     /* tail */
  tone(2400+Math.random()*700,0.035,"square",0.045*v,t+0.012,sfxGain,-900,6000); /* mech click */
}
function sfxReload(){
  if(!audioCtx)return;var t=audioCtx.currentTime;
  noiseHit(0.05,0.22,"bandpass",1900,t,sfxGain,2.2);
  tone(520,0.05,"square",0.05,t,sfxGain,-180,4000);
  noiseHit(0.06,0.26,"bandpass",1300,t+0.34,sfxGain,2.4);
  tone(340,0.06,"square",0.06,t+0.34,sfxGain,-120,3500);
  noiseHit(0.07,0.32,"bandpass",2300,t+0.72,sfxGain,2.6);
  tone(760,0.07,"square",0.07,t+0.72,sfxGain,240,5000);
}
var stepSide=1;
function sfxFootstep(surface,sprinting){
  if(!audioCtx)return;stepSide*=-1;
  var v=sprinting?0.16:0.11;
  if(surface==="stone"){noiseHit(0.07,v,"bandpass",1500+stepSide*180,0,sfxGain,1.6);tone(150,0.06,"sine",v*0.5,0,sfxGain,-50);}
  else if(surface==="sand"||surface==="snow"){noiseHit(0.14,v*0.9,"lowpass",750,0,sfxGain);}
  else if(surface==="wood"){tone(190+stepSide*22,0.09,"triangle",v,0,sfxGain,-70,1400);noiseHit(0.05,v*0.6,"bandpass",900,0,sfxGain,2);}
  else{noiseHit(0.1,v,"lowpass",620,0,sfxGain);noiseHit(0.06,v*0.45,"bandpass",2400,0,sfxGain,1);} /* grass */
}
function sfxHit(head){
  if(!audioCtx)return;
  tone(head?1560:1180,0.055,"square",0.07,0,sfxGain,head?300:120,6500);
  noiseHit(0.07,0.14,"bandpass",head?900:520,0,sfxGain,1.1,240);      /* flesh thud */
}
function sfxKill(){
  if(!audioCtx)return;var t=audioCtx.currentTime;
  tone(880,0.1,"square",0.08,t,sfxGain,0,6000);
  tone(1318,0.16,"square",0.08,t+0.07,sfxGain,0,6000);
  noiseHit(0.22,0.16,"lowpass",700,t,reverbSend);
}
function sfxExplosion(vol){
  if(!audioCtx)return;var v=vol==null?1:vol,t=audioCtx.currentTime;
  tone(58,0.85,"sine",0.85*v,t,sfxGain,-34);
  noiseHit(0.75,0.7*v,"lowpass",1500,t,sfxGain,0.6,90);
  noiseHit(0.28,0.3*v,"bandpass",2600,t,sfxGain,0.8,500);
  for(var i=0;i<6;i++)noiseHit(0.05,0.1*v,"bandpass",900+Math.random()*2400,t+0.14+Math.random()*0.5,sfxGain,3);
  noiseHit(1.1,0.28*v,"lowpass",600,t+0.03,reverbSend,0.7,120);
}
function sfxChest(){
  if(!audioCtx)return;var t=audioCtx.currentTime;
  noiseHit(0.16,0.16,"bandpass",640,t,sfxGain,2.2,980);
  [1046,1318,1568,2093].forEach(function(f,i){
    tone(f,0.34,"sine",0.09,t+0.1+i*0.085,sfxGain,0,7000);
    tone(f*2,0.2,"sine",0.03,t+0.1+i*0.085,reverbSend);
  });
}
function sfxFanfare(big){
  if(!audioCtx)return;var t=audioCtx.currentTime;
  var notes=big?[523,659,784,1046,1318]:[659,784,1046];
  notes.forEach(function(f,i){
    tone(f,0.42,"triangle",0.13,t+i*0.11,sfxGain,0,5200);
    tone(f/2,0.42,"sawtooth",0.035,t+i*0.11,sfxGain,0,1600);
  });
  noiseHit(0.5,0.07,"highpass",5200,t+notes.length*0.11,sfxGain);
}
function sfxBossRoar(){
  if(!audioCtx)return;var t=audioCtx.currentTime;
  [52,55.5,78].forEach(function(f){
    tone(f,1.25,"sawtooth",0.22,t,sfxGain,26,420);
    tone(f*2.02,1.1,"square",0.07,t+0.05,sfxGain,40,900);
  });
  noiseHit(1.15,0.3,"bandpass",340,t,sfxGain,1.4,150);
  noiseHit(1.4,0.22,"lowpass",500,t,reverbSend,0.8,110);
}
function sfxPetChirp(happy){
  if(!audioCtx)return;var t=audioCtx.currentTime;
  var base=happy?1180:880;
  tone(base,0.11,"sine",0.09,t,sfxGain,520,6000);
  tone(base*1.34,0.13,"sine",0.08,t+0.1,sfxGain,420,6000);
  if(happy)tone(base*1.6,0.16,"sine",0.07,t+0.21,sfxGain,300,6000);
}
function sfxUI(click){
  if(!audioCtx)return;
  if(click){tone(880,0.06,"triangle",0.07,0,sfxGain,220,6000);noiseHit(0.03,0.05,"highpass",3800,0,sfxGain);}
  else tone(1320,0.035,"sine",0.025,0,sfxGain,120,7000);
}
function radioBeep(open){
  if(!audioCtx)return;var t=audioCtx.currentTime;
  noiseHit(0.07,0.1,"bandpass",1800,t,voiceGain,1.2);
  tone(open?1560:1180,0.07,"sine",0.06,t+0.02,voiceGain,0,5200);
  if(open)tone(1560,0.06,"sine",0.05,t+0.11,voiceGain,0,5200);
}
function waveHorn(){
  if(!audioCtx)return;var t=audioCtx.currentTime;
  [196,294].forEach(function(f,i){
    tone(f,0.5,"sawtooth",0.09,t+i*0.19,sfxGain,0,1500);
    tone(f*1.5,0.5,"sawtooth",0.04,t+i*0.19,sfxGain,0,1800);
    tone(f/2,0.55,"triangle",0.1,t+i*0.19,sfxGain);
  });
  noiseHit(0.7,0.08,"lowpass",700,t,reverbSend);
}
/* ---- ambience: wind bed + birds ---- */
var ambStarted=false,birdTimer=null;
function startAmbience(){
  if(!audioCtx||ambStarted||!noiseBuf)return;ambStarted=true;
  try{
    var wind=audioCtx.createBufferSource();wind.buffer=noiseBuf;wind.loop=true;
    var wf=audioCtx.createBiquadFilter();wf.type="bandpass";wf.frequency.value=480;wf.Q.value=0.55;
    var wg=audioCtx.createGain();wg.gain.value=0.045;
    var lfo=audioCtx.createOscillator();lfo.frequency.value=0.09;
    var lfoG=audioCtx.createGain();lfoG.gain.value=0.028;
    lfo.connect(lfoG);lfoG.connect(wg.gain);
    var lfo2=audioCtx.createOscillator();lfo2.frequency.value=0.05;
    var lfo2G=audioCtx.createGain();lfo2G.gain.value=190;
    lfo2.connect(lfo2G);lfo2G.connect(wf.frequency);
    wind.connect(wf);wf.connect(wg);wg.connect(ambGain);
    wind.start();lfo.start();lfo2.start();
    var water=audioCtx.createBufferSource();water.buffer=noiseBuf;water.loop=true;water.playbackRate.value=0.6;
    var waf=audioCtx.createBiquadFilter();waf.type="lowpass";waf.frequency.value=620;
    var wag=audioCtx.createGain();wag.gain.value=0.012;
    water.connect(waf);waf.connect(wag);wag.connect(ambGain);water.start();
    birdTimer=setInterval(function(){
      if(!playing||Math.random()<0.45)return;
      var t=audioCtx.currentTime,base=2300+Math.random()*1400;
      for(var i=0;i<2+Math.floor(Math.random()*3);i++)
        tone(base+Math.random()*500,0.09,"sine",0.022,t+i*0.14,ambGain,700,8000);
    },4200);
  }catch(e){}
}
/* ---- composed music: lookahead scheduler, intensity layers ---- */
var nextNoteTime=0,seqStep=0;
function musicIntensity(){
  if(typeof bots==="undefined"||!playing)return 0;
  var boss=false,combat=false;
  for(var i=0;i<bots.length;i++){
    var b=bots[i];if(!b.alive)continue;
    var d=b.group.position.distanceTo(playerPos);
    if(b.isBoss&&d<52)boss=true;
    else if(d<36)combat=true;
  }
  return boss?2:(combat?1:0);
}
function drum(kind,t,vol){
  if(kind==="kick"){tone(128,0.16,"sine",vol,t,musicGain,-82);}
  else if(kind==="snare"){noiseHit(0.13,vol,"bandpass",1900,t,musicGain,0.9);tone(196,0.08,"triangle",vol*0.5,t,musicGain,-60);}
  else{noiseHit(0.045,vol,"highpass",7200,t,musicGain);}
}
function scheduleStep(step,t){
  var intensity=musicIntensity();
  var bpm=intensity===2?128:(intensity===1?112:92);
  var spb=60/bpm/4; /* 16th */
  var bar=Math.floor(step/16)%4,s16=step%16;
  var chord=(intensity===2?BOSS_CHORDS:MUSIC_CHORDS)[bar];
  if(s16===0){ /* pad: detuned triangles through lowpass, whole bar */
    chord.forEach(function(f){
      [-6,6].forEach(function(det){
        if(!audioCtx)return;
        var o=audioCtx.createOscillator(),g=audioCtx.createGain(),fl=audioCtx.createBiquadFilter();
        o.type="triangle";o.frequency.value=f;o.detune.value=det;
        fl.type="lowpass";fl.frequency.value=intensity?2100:1500;
        var dur=spb*16;
        g.gain.setValueAtTime(0.0001,t);
        g.gain.exponentialRampToValueAtTime(intensity?0.045:0.055,t+0.35);
        g.gain.setValueAtTime(intensity?0.045:0.055,t+dur-0.3);
        g.gain.exponentialRampToValueAtTime(0.0001,t+dur+0.05);
        o.connect(fl);fl.connect(g);g.connect(musicGain);
        o.start(t);o.stop(t+dur+0.1);
      });
    });
  }
  /* bass pattern */
  var bassPat=intensity?[0,-1,-1,0,-1,-1,0,-1,0,-1,-1,0,-1,7,-1,5]:[0,-1,-1,-1,-1,-1,7,-1,0,-1,-1,-1,5,-1,-1,-1];
  if(bassPat[s16]>=0){
    var semis=bassPat[s16];
    tone(chord[0]/2*Math.pow(2,semis/12),spb*2.2,"triangle",intensity?0.17:0.13,t,musicGain,0,900);
  }
  /* arpeggio */
  var arpOn=intensity===2||(intensity===1?s16%2===0:s16%4===2);
  if(arpOn){
    var arpNotes=[0,1,2,1];
    var an=chord[arpNotes[Math.floor(s16/2)%4]]*2;
    tone(an,spb*1.8,"square",intensity?0.032:0.024,t,musicGain,0,3600);
  }
  /* melody (explore/combat) */
  if(intensity<2&&s16%2===0){
    var mel=MUSIC_MELODY[Math.floor(step/2)%32];
    if(mel>=0)tone(chord[mel]*2,spb*3.4,"triangle",0.05,t,musicGain,0,4200);
  }
  /* drums */
  if(intensity===0){
    if(s16%4===2)drum("hat",t,0.028);
    if(s16===0)drum("kick",t,0.1);
  }else{
    if(s16%4===0)drum("kick",t,intensity===2?0.34:0.27);
    if(intensity===2&&s16===14)drum("kick",t,0.24);
    if(s16===4||s16===12)drum("snare",t,0.17);
    if(s16%2===0)drum("hat",t,s16%4===2?0.075:0.045);
    else if(intensity===2)drum("hat",t,0.03);
  }
  return spb;
}
function startMusic(){
  ensureAudio();
  if(!audioCtx||musicTimer)return;
  startAmbience();
  nextNoteTime=audioCtx.currentTime+0.06;seqStep=0;
  musicTimer=setInterval(function(){
    if(!audioCtx)return;
    if(!musicOn||!playing){nextNoteTime=Math.max(nextNoteTime,audioCtx.currentTime+0.05);return;}
    while(nextNoteTime<audioCtx.currentTime+0.28){
      var spb=scheduleStep(seqStep,nextNoteTime);
      nextNoteTime+=spb;seqStep++;
    }
  },90);
}
function musicNote(freq,dur,type,vol,when){
  if(!audioCtx||!musicGain)return;
  tone(freq,dur,type,vol,when,musicGain,0,4200);
}
