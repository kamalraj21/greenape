// The three gangs and the crooked badge: names, accent colours, lines they say, and emblems drawn from scratch.
import { THREE } from './core.js';
export const CULT = {
  rat: { name: 'The Gnaw', col: '#d8432b', cloth: '#1c1411', bike: '#8a1f14', lines: ['Feed the Gnaw!', 'Fresh fur!', 'Teeth out, boys!'], pitch: 520 },
  boar: { name: 'The Tallow', col: '#a477e0', cloth: '#1a1024', bike: '#40226b', lines: ['Your wick is short.', 'Kneel to the Tallow.', 'Snuff him out.'], pitch: 130 },
  hyena: { name: 'The Grin', col: '#f08a24', cloth: '#17120d', bike: '#b8ad98', lines: ['Smile for the Grin!', 'Why so green?', 'Heh heh heh heh.'], pitch: 330 },
  cop: { name: 'Officer Kickback', col: '#e3b34a', cloth: '#0d1730', bike: '#d5dae2', lines: [], pitch: 170 }
};
export const APE = { ko: ['Ook.', 'Nap time.', 'Too slow.', 'Mind the paint.', 'Next!'], paid: 'Keep the change.' };
const cache = {};
// Square emblem, transparent, one colour: reads as a silhouette at a distance.
export function emblem(k) {
  if (cache[k]) return cache[k]; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.translate(256, 256); g.fillStyle = g.strokeStyle = CULT[k].col; g.lineJoin = g.lineCap = 'round';
  const cut = f => { g.save(); g.globalCompositeOperation = 'destination-out'; f(); g.restore(); }, poly = p => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
  if (k === 'rat') {            // a round mouth: a ring of teeth closing on two front teeth
    g.lineWidth = 26; g.beginPath(); g.arc(0, 0, 212, 0, 7); g.stroke(); for (let i = 0; i < 16; i++) { g.save(); g.rotate(i * Math.PI / 8); poly([[-34, -206], [34, -206], [0, i % 2 ? -124 : -148]]); g.restore(); }
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 6, -86); g.lineTo(s * 62, -80); g.quadraticCurveTo(s * 70, 20, s * 44, 104); g.quadraticCurveTo(s * 24, 92, s * 6, 74); g.closePath(); g.fill(); }
  } else if (k === 'boar') {    // a candle whose flame is an eye, inside a diamond
    g.lineWidth = 24; g.beginPath(); g.moveTo(0, -238); g.lineTo(176, 0); g.lineTo(0, 238); g.lineTo(-176, 0); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(0, -176); g.bezierCurveTo(90, -82, 66, 6, 0, 6); g.bezierCurveTo(-66, 6, -90, -82, 0, -176); g.fill(); cut(() => { g.beginPath(); g.ellipse(0, -52, 34, 20, 0, 0, 7); g.fill(); }); g.beginPath(); g.arc(0, -52, 11, 0, 7); g.fill();
    g.beginPath(); g.moveTo(-46, 40); g.lineTo(46, 40); g.lineTo(46, 118); g.quadraticCurveTo(38, 142, 28, 116); g.lineTo(22, 150); g.lineTo(-20, 150); g.lineTo(-24, 100); g.quadraticCurveTo(-36, 128, -46, 98); g.closePath(); g.fill();
  } else if (k === 'hyena') {   // a grin too wide for any face, two stitched eyes
    g.beginPath(); g.moveTo(-232, -30); g.quadraticCurveTo(0, 292, 232, -30); g.quadraticCurveTo(0, 92, -232, -30); g.fill(); cut(() => { g.lineWidth = 13; for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(i * 36, -40); g.lineTo(i * 30, 200); g.stroke(); } g.lineWidth = 12; g.beginPath(); g.moveTo(-200, 2); g.quadraticCurveTo(0, 186, 200, 2); g.stroke(); });
    g.lineWidth = 30; for (const s of [-1, 1]) for (const d of [-1, 1]) { g.beginPath(); g.moveTo(s * 98 - 40, -128 - 40 * d); g.lineTo(s * 98 + 40, -128 + 40 * d); g.stroke(); }
  } else {                      // a badge with a coin slot
    g.beginPath(); g.moveTo(0, -232); g.quadraticCurveTo(90, -176, 186, -184); g.quadraticCurveTo(210, 80, 0, 236); g.quadraticCurveTo(-210, 80, -186, -184); g.quadraticCurveTo(-90, -176, 0, -232); g.fill(); cut(() => { g.lineWidth = 10; g.beginPath(); g.arc(0, 0, 96, 0, 7); g.stroke(); g.beginPath(); g.roundRect(-13, -56, 26, 112, 12); g.fill(); g.font = '800 40px "Barlow Condensed"'; g.textAlign = 'center'; g.fillText('PROTECT', 0, -128); g.fillText('& COLLECT', 0, 146); });
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return cache[k] = t;
}
// A ragged flag on a pole behind the rider. Waves in the shader, so it costs nothing on the CPU.
export function banner(k, time) {
  const g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(.013, .017, 1.75, 8).translate(0, .875, 0), new THREE.MeshStandardMaterial({ color: '#3a3a40', roughness: .35, metalness: .9 })), geo = new THREE.PlaneGeometry(.78, .56, 14, 6).translate(.40, 1.42, 0);
  const m = new THREE.MeshStandardMaterial({ color: CULT[k].cloth, roughness: .85, side: THREE.DoubleSide }), e = emblem(k), col = new THREE.Color(CULT[k].col);
  m.onBeforeCompile = s => { s.uniforms.uE = { value: e }; s.uniforms.uTm = time; s.uniforms.uCol = { value: col };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTm; varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=uv; transformed.z+=sin(uv.x*7.-uTm*15.)*.085*uv.x+sin(uv.x*13.+uv.y*4.-uTm*23.)*.025*uv.x; transformed.y-=uv.x*uv.x*.07;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uE; uniform vec3 uCol; varying vec2 vQ;').replace('#include <color_fragment>', `#include <color_fragment>
      if (vQ.x > .90 + .07 * sin(vQ.y * 21.) + .04 * sin(vQ.y * 53.)) discard; vec2 q = (vQ - vec2(.46, .5)) * vec2(1.39, 1.) / .82 + .5; float ea = q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1. ? texture2D(uE, q).a : 0.; float hem = step(.94, abs(vQ.y - .5) * 2.); diffuseColor.rgb = mix(diffuseColor.rgb, uCol, max(ea, hem * .8));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .42;'); }; m.customProgramCacheKey = () => 'flag';
  const f = new THREE.Mesh(geo, m); f.frustumCulled = false; f.rotation.y = Math.PI / 2; g.add(pole, f); g.position.set(-.16, .62, -1.02); g.rotation.x = -.16; return g;
}
