/* Aether Strike entry — Three.js from npm (not a data-URI blob),
   game modules concatenated in order via the vite plugin. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

if (import.meta.env.VITE_WS_URL) globalThis.AETHER_WS_URL = import.meta.env.VITE_WS_URL;
globalThis.THREE = Object.assign({}, THREE, {
  EffectComposer, RenderPass, UnrealBloomPass, OutputPass,
});

// Game parts: core -> world -> audio -> player -> bots -> combat ->
// structures -> pet -> multiplayer -> ws-bridge -> input -> loop
// (see vite.config.js PARTS; shared scope preserved from original build)
import 'virtual:aether-game';
