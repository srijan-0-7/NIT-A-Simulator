// ---------- keep added objects consistent with the block world ----------
// Everything drawn on top of the blocks (venues, the tree, signs, lights) gets the same fog as the blocks,
// and is hidden past the fog or while the ground under it has not loaded, so nothing floats in the haze.
const sceneFog=new THREE.Fog(0x9cc8f0,150,256);scene.fog=sceneFog;
// additive glows fade out into the haze instead of being tinted by it
function fadeFog(m){m.fog=true;m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <fog_fragment>','#ifdef USE_FOG\n float fogF=smoothstep(fogNear,fogFar,fogDepth);gl_FragColor.rgb*=1.0-fogF;\n#endif')};m.needsUpdate=true;return m}
for(const m of[glowMat,glowMatF])fadeFog(m);
function initPolish(){scene.traverse(o=>{if(o.isSprite&&o.material.blending===THREE.AdditiveBlending)fadeFog(o.material)})}
function syncFog(){sceneFog.color.copy(U.fogc.value);sceneFog.near=U.fogn.value;sceneFog.far=U.fogf.value}
const DECOR=[];
function decor(o){if(o.userData.decor)return o;o.userData.decor=1;o.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o);if(b.isEmpty())return o;
  const c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3());DECOR.push({o,x:c.x,z:c.z,r:Math.hypot(s.x,s.z)/2});return o}
function collectDecor(fn){const add=scene.add;scene.add=function(...a){add.apply(scene,a);for(const o of a)decor(o);return scene};try{fn()}finally{delete scene.add}}
function cullDecor(){const p=camera.position,far=U.fogf.value+6;
  for(const d of DECOR){let v=Math.hypot(p.x-d.x,p.z-d.z)-d.r<far;if(v)v=chunks.has(Math.floor((d.x-X0)/32)+','+Math.floor((d.z-Z0)/32));d.o.visible=v}}

// ---------- free what a finished game made, so repeated games do not pile up memory ----------
function disposeObj(o){const keep=new Set([spMat,glowMatB,fairyMat,...ovMats]);
  o.traverse(c=>{if(c.geometry)c.geometry.dispose();const ms=c.material?[].concat(c.material):[];for(const m of ms)if(!keep.has(m)){if(m.map&&!m.map.userData.keep)m.map.dispose();m.dispose()}})}

// ---------- a small event channel for games: the hook later multiplayer and leaderboards plug into ----------
const nitaEvents=new EventTarget();
function emitGame(type,detail){try{nitaEvents.dispatchEvent(new CustomEvent(type,{detail}))}catch(e){}}
window.nitaEvents=nitaEvents;

