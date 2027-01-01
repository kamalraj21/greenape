// The street: road, buildings, neon, props and skyline. Everything static, lit by baked neon plus a few live lights.
import { THREE, clamp, lerp, smooth, rng, ROAD, WALK, KERB, baked, part, skinned } from './core.js';
import { emblem } from './cult.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = THREE.Vector3, C = THREE.Color;
export const NEON = ['#ff9a45', '#ffbe78', '#36a9c9', '#ff8a3a', '#ffcf9a', '#4c8fd0', '#ffab5a', '#2f9fb8'];
const WORDS = ['BANANA BAR', 'NOODLES', '24 HRS', 'HOTEL', 'VINYL', 'ARCADE', 'TATTOO', 'PAWN', 'MANGO ST', 'KARAOKE', 'PIZZA', 'GARAGE', 'RADIO', 'CHOP SHOP', 'DINER', 'OPEN LATE'];
const TALL = ['HOTEL', 'ARCADE', 'NOODLE', 'VINYL', 'TATTOO', 'RADIO', 'DINER', 'CINEMA'];

function signAtlas() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 1024);
  const cells = [], tall = [], r = rng(3);
  const tube = (t, x, y, size, col, font) => {
    g.font = `${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.shadowColor = col; g.strokeStyle = col; for (const [b, w] of [[30, 9], [14, 8]]) { g.shadowBlur = b; g.lineWidth = w; g.strokeText(t, x, y); }
    g.shadowBlur = 0; g.lineWidth = 3; g.strokeStyle = '#fff'; g.strokeText(t, x, y);
  };
  const box = (x, y, w, h, col) => { g.shadowColor = col; g.strokeStyle = col; g.shadowBlur = 20; g.lineWidth = 7; g.beginPath(); g.roundRect(x, y, w, h, 18); g.stroke(); g.shadowBlur = 0; g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); };
  WORDS.forEach((w, i) => {
    const x = (i % 4) * 384, y = Math.floor(i / 4) * 256, col = NEON[i % NEON.length], c2 = NEON[(i + 3) % NEON.length];
    g.save(); g.beginPath(); g.rect(x, y, 384, 256); g.clip(); g.fillStyle = '#07060c'; g.fillRect(x + 6, y + 40, 372, 176);
    box(x + 20, y + 54, 344, 148, c2); let s = 84; g.font = `${s}px "Permanent Marker"`; s = Math.min(84, s * 300 / g.measureText(w).width); tube(w, x + 192, y + 130, s, col, i % 3 ? '"Permanent Marker"' : '800 1px "Barlow Condensed"'.replace('1px', '') && '"Permanent Marker"'); g.restore();
    cells.push({ u0: (x + 6) / 2048, v0: 1 - (y + 216) / 1024, u1: (x + 378) / 2048, v1: 1 - (y + 40) / 1024, col: new C(col), asp: 372 / 176 });
  });
  TALL.forEach((w, i) => {
    const x = 1536 + (i % 4) * 128, y = Math.floor(i / 4) * 512, col = NEON[(i * 3 + 1) % NEON.length], c2 = NEON[(i * 3 + 4) % NEON.length];
    g.save(); g.beginPath(); g.rect(x, y, 128, 512); g.clip(); g.fillStyle = '#07060c'; g.fillRect(x + 6, y + 6, 116, 500); box(x + 16, y + 16, 96, 480, c2);
    const st = 440 / w.length; [...w].forEach((ch, j) => tube(ch, x + 64, y + 40 + st * (j + .5), Math.min(64, st * .9), col, '"Permanent Marker"')); g.restore();
    tall.push({ u0: (x + 6) / 2048, v0: 1 - (y + 506) / 1024, u1: (x + 122) / 2048, v1: 1 - (y + 6) / 1024, col: new C(col), asp: 116 / 500 });
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { t, cells, tall };
}

// Windows with fake rooms behind the glass (interior mapping): depth without geometry.
function roomMaterial(shop) {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 } }]), fog: true,
    vertexShader: `attribute vec3 aSeed; varying vec3 vP, vC, vS; varying vec2 vUv; varying vec3 vN2, vV2;
      #include <fog_pars_vertex>
      void main(){ vS=aSeed; vUv=uv; mat4 mi=modelMatrix*instanceMatrix; vec4 w=mi*vec4(position,1.); vec3 c=cameraPosition-mi[3].xyz;
        vec3 X=mi[0].xyz,Y=mi[1].xyz,Z=mi[2].xyz; vP=position*vec3(length(X),length(Y),length(Z)); vC=vec3(dot(c,normalize(X)),dot(c,normalize(Y)),dot(c,normalize(Z)));
        vV2=cameraPosition-w.xyz; vN2=normalize(Z); vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec3 vP, vC, vS; varying vec2 vUv; varying vec3 vN2, vV2; uniform float uT;
      #include <common>
      #include <fog_pars_fragment>
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        vec3 rd=normalize(vP-vC); vec3 half_=vec3(${shop ? '1.6,1.55,0.' : '1.35,1.3,0.'}); float depth=${shop ? '3.4' : '2.6'};
        vec3 ro=vP; vec3 inv=1./(abs(rd)+1e-4)*sign(rd+1e-6);
        float tx=((rd.x>0.?half_.x:-half_.x)-ro.x)*inv.x, ty=((rd.y>0.?half_.y:-half_.y)-ro.y)*inv.y, tz=(-depth-ro.z)*inv.z; tz=tz<0.?1e5:tz;
        float t=min(tx,min(ty,tz)); vec3 q=ro+rd*t;
        float lit=step(${shop ? '.12' : '.52'},vS.x);
        vec3 warm=mix(vec3(1.,.62,.28),mix(vec3(.45,.75,1.),vec3(1.,.80,.55),step(.5,fract(vS.y*7.))),step(.68,vS.y));
        vec3 wall=mix(vec3(.55,.42,.34),vec3(.28,.36,.44),vS.z); vec3 c;
        if(t==tz){ c=wall; vec2 u=q.xy;
          ${shop ? `float sh=step(.86,fract(u.y*1.7+.2)); vec2 g=floor(vec2(u.x*6.,u.y*1.7)); float b=step(.12,fract(u.x*6.))*step(fract(u.y*1.7+.2),.30+.5*h(g)); vec3 bc=mix(vec3(.62,.44,.28),vec3(.24,.36,.42),h(g+3.))*(.5+.7*h(g+5.)); c=mix(c,bc*.9,b); c=mix(c,vec3(.12),sh);`
      : `float pic=step(abs(u.x-(.5-vS.z)),.32)*step(abs(u.y-.25),.24); c=mix(c,mix(vec3(.60,.42,.26),vec3(.22,.36,.42),step(.5,fract(vS.y*3.+u.x*.7))),pic*.7); c*=mix(1.,.25,step(u.y,-.55)*step(abs(u.x+vS.x-.5),.8));`}
        } else if(t==ty){ c=rd.y>0.?vec3(.75):vec3(.16,.11,.08); if(rd.y>0.) c+=2.5*smoothstep(.5,.2,length(q.xz-vec2(0.,-depth*.5))); }
        else c=wall*.7;
        float fall=exp(-abs(q.z+depth*.5)*.5)*(.65+.35*q.y/half_.y);
        c*=warm*fall*${shop ? '1.9' : '1.35'};
        ${shop ? '' : `float cur=step(.35,vS.z)*step(abs(vP.x),2.)*smoothstep(.0,.03,abs(vP.x)-(.25+.5*vS.y)); c=mix(c,warm*vec3(.55,.42,.34)*(.55+.18*sin(vP.x*38.)),cur);
        float bl=step(vS.z,.3)*step(.3-1.2*vS.y,vP.y); c=mix(c,warm*.35*(.5+.5*step(.35,fract(vP.y*13.))),bl);`}
        c=mix(vec3(.010,.013,.022),c,lit);
        float fr=pow(1.-clamp(dot(normalize(vV2),vN2),0.,1.),4.); c+=vec3(.10,.08,.20)*fr*(.6+.4*sin(vP.y*3.+vS.x*20.));
        c*=1.-.5*smoothstep(.42,.5,abs(vUv.x-.5)); 
        gl_FragColor=vec4(c,1.);
        #include <fog_fragment>
      }`
  });
}

export function buildWorld(scene, track, A, Q) {
  const r = rng(11), pick = a => a[Math.floor(r() * a.length)], up = new V(0, 1, 0), M = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new V(1, 1, 1);
  const world = new THREE.Group(); scene.add(world); const lights = [], signs = [], W = { group: world, lights, walls: [], ramps: [], parked: [], steam: [], time: { value: 0 } };
  const atlas = signAtlas(), L = track.L;
  // ---- special places: five walls to tag and the hideout
  const spots = [.13, .30, .47, .645, .82].map((f, i) => ({ s: Math.round(f * L), side: i % 2 ? -1 : 1, id: i }));
  const hide = { s: Math.round(.955 * L), side: 1 }; W.hide = hide;
  // ---- lots along both sides
  const lots = [];
  for (const side of [1, -1]) {
    const marks = [...spots.filter(w => w.side === side).map(w => ({ s: w.s, wall: w })), ...(hide.side === side ? [{ s: hide.s, hide }] : [])].sort((a, b) => a.s - b.s);
    let s = 0, mi = 0;
    while (s < L - 6) {
      const k = track.at(s + 9, side * WALK).distanceTo(track.at(s + 5, side * WALK)) / 4; let cells = 3 + Math.floor(r() * 4), mark = marks[mi];
      let len = cells * 3 / k;
      if (mark) { const need = 12 / k; const start = mark.s - need / 2; if (s + len > start - 6) { if (s >= start - .5) { cells = 4; len = need; } else { const gap = start - s; cells = Math.max(1, Math.round(gap * k / 3)); len = gap; mark = null; if (gap < 1) { s = start; continue; } } } else mark = null; }
      else if (s + len > L) { len = L - s; cells = Math.max(1, Math.round(len * k / 3)); }
      const lot = { s: s + len / 2, len, side, cells, floors: 3 + Math.floor(r() * 4), plaster: r() < .38, tint: new C().setHSL(r() < .6 ? .03 + r() * .06 : r(), .16 + r() * .22, .40 + r() * .25), wall: mark?.wall, hide: mark?.hide };
      if (mark) { mi++; lot.floors = 4; if (lot.wall) { lot.plaster = false; lot.tint.setHSL(.04, .10, .62); } }
      lots.push(lot); s += len;
    }
  }
  // ---- lay out each lot: frame of reference facing the street
  const r7 = rng(77), WICKS = [[-.401, 1.682, -.003], [-.289, 1.534, -.244], [-.289, 1.83, .238], [-.174, 1.654, -.003], [-.021, 1.584, .338], [-.021, 1.78, -.343], [-.021, 1.802, .135], [-.021, 1.9, -.14], [.133, 1.555, -.003], [.248, 1.633, -.244], [.248, 1.731, .238], [.36, 1.485, -.003]];
  const inst = {}; const put = (k, m, extra) => (inst[k] ??= []).push({ m: m.clone(), ...extra });
  const wallG = { brick: [], plaster: [] }, metalG = [], chunkOf = s => Math.floor(track.wrap(s) / L * Q.chunks);
  const addLight = (p, col, i, rad = 16) => lights.push({ p: p.clone(), c: col.clone().multiplyScalar(i), r: rad });
  const signQuad = (pos, xdir, w, h, cell, pow, flick) => signs.push({ pos: pos.clone(), x: xdir.clone(), w, h, cell, pow, flick });
  for (const lot of lots) {
    const cx = lot.side * WALK, P0 = track.at(lot.s - lot.len / 2, cx), P1 = track.at(lot.s + lot.len / 2, cx);
    const X = lot.side > 0 ? P1.clone().sub(P0) : P0.clone().sub(P1), wid = X.length(); X.normalize(); const Z = new V().crossVectors(X, up), O = lot.side > 0 ? P0 : P1; // Z faces the street
    if (Z.dot(track.at(lot.s, 0).sub(O)) < 0) Z.negate();
    // keep a right-handed frame: X along the wall as seen from the street, left to right
    const Xr = new V().crossVectors(up, Z), O2 = Xr.dot(X) > 0 ? O.clone() : O.clone().addScaledVector(X, wid);
    const cw = wid / lot.cells, sc = cw / 3, H0 = 3.9, FH = 3.0, ch = chunkOf(lot.s); lot.O = O2; lot.X = Xr; lot.Z = Z; lot.wid = wid; lot.H = H0 + (lot.floors - 1) * FH;
    const pt = (x, y, z = 0) => new V().copy(O2).addScaledVector(Xr, x).addScaledVector(Z, z).setY(y + KERB);
    const B = new THREE.Matrix4().makeBasis(Xr, up, Z), at = (x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) => { M.copy(B); if (ry) M.multiply(new THREE.Matrix4().makeRotationY(ry)); M.scale(new V(sx, sy, sz)); M.setPosition(pt(x, y, z)); return M; };
    const list = wallG[lot.plaster ? 'plaster' : 'brick'];
    const quad = (x0, y0, x1, y1, z = 0) => list.push({ v: [pt(x0, y0, z), pt(x1, y0, z), pt(x1, y1, z), pt(x0, y1, z)], uv: [x0, y0, x1, y1], n: Z, tint: lot.tint, ch, off: lot.s * 1.37 });
    const holed = (x0, y0, x1, y1, a, b, c, d) => { quad(x0, y0, x1, b); quad(x0, d, x1, y1); quad(x0, b, a, d); quad(c, b, x1, d); };
    const styleW = lot.plaster ? 'winA' : pick(['winA', 'winB', 'winB']);
    for (let c = 0; c < lot.cells; c++) {
      const x0 = c * cw, x1 = x0 + cw, xm = (x0 + x1) / 2;
      // ground floor
      if (lot.wall || lot.hide) { /* below */ }
      else {
        const t = r();
        if (t < .46) { holed(x0, 0, x1, H0, x0 + .2 * sc, .55, x1 - .2 * sc, 2.95); put('shop', at(xm, 1.75, -.22, cw - .4 * sc, 2.4, 1), { ch, seed: [r(), r(), r()] }); metalG.push(...frame(at, xm, .55, cw - .4 * sc, 2.4, ch)); if (r() < .45) put('awning', at(xm, 3.02, 0, cw * .96, 1, 1), { ch, col: new C(pick(NEON)).multiplyScalar(.30) }); }
        else if (t < .80) { holed(x0, 0, x1, H0, x0 + .3 * sc, 0, x1 - .3 * sc, 2.7); const turf = r() < .42; put(turf ? 'shut' : r() < .35 ? 'shutG' : 'shut', at(xm, 0, -.30, (cw - .6 * sc) / 1.08, 2.72 / 2.4, 1), { ch }); if (turf) put('turf_' + ['rat', 'boar', 'hyena'][Math.floor(lot.s / L * 6) % 3], at(xm, 1.38, -.17, 1.55, 1.55, 1), { ch }); }
        else { holed(x0, 0, x1, H0, xm - .95, 0, xm + .95, 2.75); put('door', at(xm + 1.5, 0, 0), { ch }); }
        if (r() < .16) put('bin', at(xm + (r() - .5), 0, .75, 1, 1, 1, (r() - .5) * .3), { ch, col: (r(), new C(1, 1, 1)) });
        else if (r() < .3) for (let k = 0; k < 2 + r() * 3; k++) put('bag', at(xm + (r() - .5) * 1.8, .2, .45 + r() * .5, .8 + r() * .5, .7 + r() * .4, .8 + r() * .5, r() * 6), { ch });
      }
      // upper floors
      for (let f = 1; f < lot.floors; f++) {
        const y = H0 + (f - 1) * FH; if (lot.wall && f < 3 && true) { quad(x0, y, x1, y + FH); continue; }
        const sm = styleW === 'winB'; const hw = sm ? 1.19 : .94; holed(x0, y, x1, y + FH, xm - hw * sc, y + .42, xm + hw * sc, y + 2.18);
        put(styleW, at(xm + 1.5 * sc, y, 0, sc, 1, 1), { ch }); put('glass', at(xm, y + 1.30, -.16, 2 * hw * sc, 1.76, 1), { ch, seed: [r(), r(), r()] });
        if (r() < .10) put('ac', at(xm, y + .55, .32), { ch });
      }
      put('cornice', at(x1, H0 - .22, 0, sc, 1, 1), { ch }); put('crown', at(x1, lot.H - .05, 0, sc, 1, 1), { ch }); if (c === 0 || c === lot.cells - 1) put('pedestal', at(c === 0 ? .3 : wid - .3, lot.H - .05, 0), { ch });
      if (lot.wall || lot.hide) quad(x0, lot.hide && (c === 1 || c === 2) ? 3.5 : 0, x1, H0);
    }
    // side returns so gaps between buildings stay solid, and a roof edge
    for (const e of [0, wid]) { const a = pt(e, 0, 0), b = pt(e, 0, -9), n = Xr.clone().multiplyScalar(e ? 1 : -1); const v = e ? [a, b, b.clone().setY(lot.H), a.clone().setY(lot.H)] : [b, a, a.clone().setY(lot.H), b.clone().setY(lot.H)]; list.push({ v, uv: [0, 0, 9, lot.H], n, tint: lot.tint, ch, off: 0 }); }
    // fire escapes on brick fronts
    if (!lot.wall && !lot.hide && !lot.plaster && lot.cells >= 3 && r() < .6) { const xm = (1 + Math.floor(r() * (lot.cells - 2)) + .5) * cw; for (let f = 1; f < lot.floors; f++) { const y = H0 + (f - 1) * FH + .30; put(f === 1 ? 'fePB' : 'fePM', at(xm, y, .92), { ch }); put(f === 1 ? 'feRB' : 'feRM', at(xm, y + .66, 1.28), { ch }); if (f < lot.floors - 1) put('feS', at(xm, y + 2.0, .95, 1, .78, 1), { ch }); } put('feL', at(xm + 1.6, 3.2, 1.3, 1, .55, 1), { ch }); }
    // pipes
    if (r() < .8) metalG.push({ box: [.10, lot.H, .10], m: at(.12, lot.H / 2, .09).clone(), ch, col: [.05, .05, .06] });
    // signs
    if (lot.wall) { const w = lot.wall; w.lot = lot; w.w = 7.2; w.h = 3.6; w.c = pt(wid / 2, .5 + 1.8, .04); w.n = Z.clone(); w.x = Xr.clone(); W.walls.push(w); addLight(pt(wid / 2, 5.9, 2.2), new C('#ffd9a0'), 9, 13); for (const o of [-3, 0, 3]) { metalG.push({ box: [.06, .06, 1.1], m: at(wid / 2 + o, 6.0, .55).clone(), ch, col: [.05, .05, .05] }, { box: [.5, .14, .28], m: at(wid / 2 + o, 5.95, 1.1).clone(), ch, col: [.1, .1, .1] }); put('bulb', at(wid / 2 + o, 5.86, 1.1, .42, .05, .2), { ch, col: new C(5, 3.6, 2) }); } }
    else if (lot.hide) { put('sign', at(wid / 2, 7.3, .3, 1.15, 1.15, 1.15), { ch }); hide.c = pt(wid / 2, 0, 0); hide.n = Z.clone(); hide.x = Xr.clone(); hide.lot = lot; addLight(pt(wid / 2, 2.2, 2.5), new C('#7dff3a'), 26, 18); }
    else {
      turfProps(lot, at, pt, wid, H0, ch);
      if (r() < .52) { const c = pick(atlas.cells), w = Math.min(wid * .6, 3.4 + r() * 2.2), h = w / c.asp, x = wid * (.35 + r() * .3), y = 3.15 + h / 2 + .1; signQuad(pt(x, y, .28), Xr, w, h, c, 2.2 + r() * .9, r() < .14 ? r() * 9 + 1 : 0); addLight(pt(x, y - .3, 1.5), c.col, 15 + r() * 8, 17); }
      if (r() < .36) { const c = pick(atlas.tall), h = 4.6 + r() * 2.6, w = h * c.asp, x = r() < .5 ? .5 : wid - .5, y = H0 + h / 2 + .5 + r() * 1.5; for (const d of [1, -1]) signQuad(pt(x + .09 * d, y, .55 + w / 2), Z.clone().multiplyScalar(-d), w, h, c, 2.3 + r() * .6, 0); metalG.push({ box: [.16, h, w], m: at(x, y, .55 + w / 2).clone(), ch, col: [.02, .02, .025] }, { box: [.06, .06, .6], m: at(x, y + h * .3, .28).clone(), ch, col: [.04, .04, .04] }, { box: [.06, .06, .6], m: at(x, y - h * .3, .28).clone(), ch, col: [.04, .04, .04] }); addLight(pt(x, y, 2.4), c.col, 17, 18); }
      if (r() < .12) { put('tube', at(wid / 2, H0 - .35, .12, wid * .94, .05, .05), { ch, col: new C(pick(NEON)).multiplyScalar(5) }); addLight(pt(wid / 2, H0 - .4, 1), new C(inst.tube.at(-1).col).multiplyScalar(.2), 7, 12); }
    }
  }
  function turfProps(lot, at, pt, wid, H0, ch) {   // each gang marks its own stretch: masks for the rats, altars for the boars, totems for the hyenas
    const g = Math.floor(lot.s / L * 6) % 3, k = ['maskpole', 'altar', 'totem'][g], x = wid * (.2 + r7() * .6), z = 1.9 + r7() * .5, a = (r7() - .5) * .7;
    if (r7() < .42) { const m = at(x, 0, z, 1, 1, 1, a).clone(); put(k, m, { ch }); if (k === 'altar') { for (const [i, f] of WICKS.entries()) if (!Q.low || i % 2) put('flame', new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeTranslation(...f)), { ch, col: new C(5.5, 2.7, .7).multiplyScalar(.7 + r7() * .5) }); addLight(pt(x, 1.9, z + .8), new C('#ff9a3a'), 4, 8); } else addLight(pt(x, 1.8, z + 1), new C(g ? '#a34dff' : '#7dff3a'), 7, 7); }
    else if (r7() < .22) put('cart', at(x, 0, 1.7, 1, 1, 1, a), { ch });
    if (r7() < .20) { put('sign', at(wid / 2, H0 + 1.5, .22, 1, 1, 1), { ch }); addLight(pt(wid / 2, H0 + 1.2, 1.8), new C('#7dff3a'), 4.5, 11); }
  }
  function frame(at, x, y, w, h, ch) { const c = [.03, .03, .035], o = []; for (const s of [-1, 1]) o.push({ box: [.08, h, .16], m: at(x + s * w / 2, y + h / 2, -.12).clone(), ch, col: c }); o.push({ box: [w, .1, .2], m: at(x, y, -.1).clone(), ch, col: c }, { box: [w, .1, .2], m: at(x, y + h, -.1).clone(), ch, col: c }, { box: [.05, h, .1], m: at(x, y + h / 2, -.15).clone(), ch, col: c }); return o; }
  // ---- street furniture along the kerb
  const P = new V(), basisAt = (s, side) => { const Z = track.at(s, 0).sub(track.at(s, side * 5)).normalize(); return new THREE.Matrix4().makeBasis(new V().crossVectors(up, Z), up, Z); };
  for (let i = 0; i < Math.floor(L / 22); i++) for (const side of [1, -1]) {
    const s = (i + (side > 0 ? 0 : .5)) * 22; if ([...spots, hide].some(w => w.side === side && Math.abs(track.delta(s, w.s)) < 7)) continue;
    const m = basisAt(s, side); m.setPosition(track.at(s, side * (ROAD + .45), P, KERB)); put('lamp', m, { ch: chunkOf(s) }); const h = track.at(s, side * (ROAD - 1.7), new V(), 6.2); m.setPosition(h); put('lampHead', m, { ch: chunkOf(s), col: new C(6, 3.4, 1.5) });
    m.setPosition(h.clone().setY(3.2)); put('cone', m, { ch: chunkOf(s) }); addLight(h.clone().setY(5.6), new C('#ff9a4a'), 26, 15);
  }
  for (let i = 0; i < Math.floor(L / 7.5); i++) for (const side of [1, -1]) {
    const s = i * 7.5 + 2, near = [...spots, hide].some(w => w.side === side && Math.abs(track.delta(s, w.s)) < 13); if (near || r() < .80) continue;
    const col = pick([[.5, .5, .52], [.03, .03, .035], [.12, .03, .025], [.03, .05, .10], [.20, .17, .12], [.05, .08, .09], [.25, .25, .27]]); W.parked.push({ s, x: side * 8.95, side, col, rot: (r() - .5) * .05 + (side > 0 ? 0 : Math.PI) });
  }
  W.smash = { cart: [.225, .575, .905].map((f, i) => ({ s: f * L, x: i % 2 ? 6.3 : -6.3 })), block: [] };
  W.parked = W.parked.filter(p => ![...W.smash.cart, ...W.smash.block].some(o => Math.sign(o.x) === p.side && Math.abs(track.delta(o.s, p.s)) < 5.5));
  W.quick = []; { let i = 0; for (const f of [.075, .21, .385, .56, .735, .89]) { const side = i++ % 2 ? 1 : -1, s0 = f * L, s = (Math.round(s0 / 22 - (side > 0 ? .5 : 0)) + (side > 0 ? .5 : 0)) * 22; if ([...spots, hide].some(w => Math.abs(track.delta(w.s, s)) < 17)) continue; W.quick.push({ s, side }); } }
  W.parked = W.parked.filter(p => !W.quick.some(o => o.side === p.side && track.delta(p.s, o.s) > -13 && track.delta(p.s, o.s) < 4));
  for (let i = 0; i < 9; i++) W.steam.push({ s: (i + .5) / 9 * L, x: (r() - .5) * 6 });
  for (const f of [.17, .43, .70]) W.ramps.push({ s: f * L, x: (r() - .5) * 4 });

  // ---- bake neon onto a point with a normal
  const grid = new Map(), G = 12, key = (x, z) => x + ',' + z;
  for (const l of lights) { const n = Math.ceil(l.r / G), a = Math.floor(l.p.x / G), b = Math.floor(l.p.z / G); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const k = key(a + i, b + j); (grid.get(k) || grid.set(k, []).get(k)).push(l); } }
  const probe = W.probe = (p, n, out, wrapK = .15) => { let R = 0, Gg = 0, Bb = 0; const ls = grid.get(key(Math.floor(p.x / G), Math.floor(p.z / G))); if (ls) for (const l of ls) { const dx = l.p.x - p.x, dy = l.p.y - p.y, dz = l.p.z - p.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > l.r * l.r) continue; const d = Math.sqrt(d2) + 1e-4, c = n ? (dx * n.x + dy * n.y + dz * n.z) / d : .6; const k = Math.max(0, (c + wrapK) / (1 + wrapK)) / (d2 + 1.6) * (1 - d2 / (l.r * l.r)); R += l.c.r * k; Gg += l.c.g * k; Bb += l.c.b * k; } out[0] = R; out[1] = Gg; out[2] = Bb; return out; };
  const tmp = [0, 0, 0]; W.chunks = []; const chunked = (m, ch, small) => { W.chunks.push({ m, s: (+ch + .5) / Q.chunks * L, small }); world.add(m); return m; };

  // ---- walls, merged per chunk and tessellated enough to hold the light
  const mats = W.mats = {
    brick: baked(new THREE.MeshStandardMaterial({ map: A.brick_c, normalMap: A.brick_n, roughnessMap: A.brick_r, roughness: .82, vertexColors: true, envMapIntensity: .5 })),
    plaster: baked(new THREE.MeshStandardMaterial({ map: A.plaster_c, normalMap: A.plaster_n, roughness: .72, vertexColors: true, envMapIntensity: .5 })),
    metal: baked(new THREE.MeshStandardMaterial({ roughness: .45, metalness: .6, vertexColors: true }))
  };
  mats.brick.normalScale.set(1.5, 1.5);
  for (const k of ['brick', 'plaster']) {
    const by = {}; for (const w of wallG[k]) (by[w.ch] ??= []).push(w);
    for (const ch in by) {
      const pos = [], nor = [], uv = [], col = [], aL = [], idx = []; const a = new V(), b = new V(), p = new V();
      for (const w of by[ch]) {
        const [x0, y0, x1, y1] = w.uv; if (x1 - x0 < .01 || y1 - y0 < .01) continue; const nx = Math.max(1, Math.round((x1 - x0) / 1.5)), ny = Math.max(1, Math.round((y1 - y0) / 1.5)), base = pos.length / 3;
        for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
          const u = i / nx, v = j / ny; a.lerpVectors(w.v[0], w.v[1], u); b.lerpVectors(w.v[3], w.v[2], u); p.lerpVectors(a, b, v); pos.push(p.x, p.y, p.z); nor.push(w.n.x, w.n.y, w.n.z); const y = lerp(y0, y1, v); uv.push((lerp(x0, x1, u) + w.off) / 2.6, y / 2.6);
          const ao = .45 + .55 * smooth(0, 1.4, y); col.push(w.tint.r * ao, w.tint.g * ao, w.tint.b * ao); probe(p, w.n, tmp, .3); aL.push(...tmp);
        }
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const o = base + j * (nx + 1) + i; idx.push(o, o + 1, o + nx + 2, o, o + nx + 2, o + nx + 1); }
      }
      const g = geo({ position: [pos, 3], normal: [nor, 3], uv: [uv, 2], color: [col, 3], aL: [aL, 3] }, idx); chunked(new THREE.Mesh(g, mats[k]), ch);
    }
  }
  function geo(at, idx) { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, new THREE.Float32BufferAttribute(at[k][0], at[k][1])); if (idx) g.setIndex(idx); g.computeBoundingSphere(); return g; }
  // ---- boxes for pipes, frames and brackets
  { const by = {}; for (const b of metalG) (by[b.ch] ??= []).push(b); const n = new V(), p = new V();
    for (const ch in by) { const gs = by[ch].map(b => { const g = new THREE.BoxGeometry(...b.box); g.deleteAttribute('uv'); g.applyMatrix4(b.m); const N = g.attributes.position.count, c = new Float32Array(N * 3), l = new Float32Array(N * 3); for (let i = 0; i < N; i++) { c.set(b.col, i * 3); p.fromBufferAttribute(g.attributes.position, i); n.fromBufferAttribute(g.attributes.normal, i); probe(p, n, tmp, .3); l.set(tmp, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aL', new THREE.BufferAttribute(l, 3)); return g; }); chunked(new THREE.Mesh(mergeGeometries(gs), mats.metal), ch, true); } }

  // ---- instanced kit
  const kit = A.kit, km = {}; const kitMat = m => km[m.name] ??= (m.envMapIntensity = .6, baked(m, 'kit'));
  const parts = n => { const o = []; kit.getObjectByName(n)?.traverse(c => { if (c.isMesh && !/glass/i.test(c.material.name)) o.push([c.geometry, kitMat(c.material)]); }); return o; };
  const plain = (o, k) => baked(new THREE.MeshStandardMaterial(o), 'i' + (k || ''));
  const glow = new THREE.MeshBasicMaterial({ fog: true, toneMapped: false }), dark = plain({ color: '#15161a', roughness: .4, metalness: .7 });
  const lampG = mergeGeometries([new THREE.CylinderGeometry(.06, .10, 6.2, 10).translate(0, 3.1, 0), new THREE.CylinderGeometry(.16, .2, .5, 10).translate(0, .25, 0), new THREE.CylinderGeometry(.04, .05, 2.3, 8).rotateX(Math.PI / 2 - .12).translate(0, 6.25, 1.05), new THREE.BoxGeometry(.34, .12, .75).translate(0, 6.32, 2.15)]);
  const awn = new THREE.PlaneGeometry(1, 1.25, 8, 2).rotateX(-1.0).translate(0, -.34, .54), bagG = new THREE.IcosahedronGeometry(.36, 2); { const p = bagG.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .12 * Math.sin(p.getX(i) * 19) * Math.cos(p.getZ(i) * 17); p.setXYZ(i, p.getX(i) * k, Math.max(-.2, p.getY(i) * k * .8), p.getZ(i) * k); } bagG.computeVertexNormals(); }
  const acG = mergeGeometries([new THREE.BoxGeometry(.8, .5, .55), new THREE.CylinderGeometry(.18, .18, .04, 20).rotateX(Math.PI / 2).translate(-.12, 0, .29)]);
  const coneM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec2 u; varying float f; void main(){u=uv; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vec4 v=viewMatrix*w; vec3 n=normalize(mat3(viewMatrix)*mat3(modelMatrix)*mat3(instanceMatrix)*normal); f=pow(clamp(abs(dot(n,normalize(v.xyz+vec3(1e-4)))),1e-4,1.),1.6)*(1.-smoothstep(20.,75.,-v.z))*smoothstep(2.,8.,-v.z); gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec2 u; varying float f; void main(){float k=(f>0.&&f<=1.)?f:0.; gl_FragColor=vec4(vec3(1.,.55,.25)*.13*k*u.y*u.y,1.);}' });
  const roomM = roomMaterial(false), shopM = roomMaterial(true); W.shaderT = [roomM.uniforms.uT, shopM.uniforms.uT];
  const turfM = Object.fromEntries(['rat', 'boar', 'hyena'].map(k => { const t = emblem(k); return ['turf_' + k, [[new THREE.PlaneGeometry(1, 1), plain({ map: t, transparent: true, opacity: .8, depthWrite: false, roughness: .7, emissive: '#fff', emissiveMap: t, emissiveIntensity: .05 }, k)]]]; }));
  const oneM = {}, prop = (f, n) => [[part(A, f, n).g, oneM[f] ??= baked(new THREE.MeshStandardMaterial({ map: A[f + '_c'], normalMap: A[f + '_n'], roughnessMap: A[f + '_m'], metalnessMap: A[f + '_m'], roughness: 1, metalness: 1, envMapIntensity: .8, ...(f === 'marks' ? { emissive: '#fff', emissiveMap: A.marks_e, emissiveIntensity: 5 } : {}) }), 'a7' + f)]];
  const defs = { ...turfM,
    winA: parts('window_centered_large_02'), winB: parts('window_centered_double_02'), door: parts('door_centered_large_01'), crown: parts('crown_standard_standard_01'), pedestal: parts('crown_pier_pedestal_01'), cornice: parts('cornice_standard_standard_01'),
    fePB: parts('fire_escape_platform_bottom'), fePM: parts('fire_escape_platform_middle'), feRB: parts('fire_escape_railing_bottom'), feRM: parts('fire_escape_railing_middle'), feS: parts('fire_escape_stairs'), feL: parts('fire_escape_ladder_bottom'), shut: parts('rollershutter_door'), shutG: parts('rollershutter_door_graffiti'),
    glass: [[new THREE.PlaneGeometry(1, 1), roomM]], shop: [[new THREE.PlaneGeometry(1, 1), shopM]],
    awning: [[awn, plain({ color: '#fff', roughness: .8, side: THREE.DoubleSide }, 'aw')]], bin: prop('street', 'dumpster'), totem: prop('marks', 'totem'), sign: prop('marks', 'sign'), altar: prop('ritual', 'altar'), maskpole: prop('ritual', 'maskpole'), cart: prop('ritual', 'cart'), flame: [[new THREE.SphereGeometry(1, 6, 5).scale(.013, .034, .013).translate(0, .03, 0), glow]], bag: [[bagG, plain({ color: '#0a0a0d', roughness: .28 })]], ac: [[acG, plain({ color: '#6c7076', roughness: .6 })]],
    lamp: [[lampG, dark]], lampHead: [[new THREE.BoxGeometry(.26, .04, .6).translate(0, .02, .0), glow]], cone: [[new THREE.CylinderGeometry(.25, 2.6, 6, 20, 1, true), coneM]], tube: [[new THREE.BoxGeometry(1, 1, 1), glow]], bulb: [[new THREE.BoxGeometry(1, 1, 1), glow]]
  };
  W.props = inst; const zN = new V(), pI = new V();
  for (const k in inst) {
    if (Q.low && (k === 'bag' || k === 'ac' || k === 'pedestal')) continue;
    const by = {}; for (const i of inst[k]) (by[i.ch] ??= []).push(i);
    for (const ch in by) for (const [g0, m] of defs[k] || []) {
      const g = g0.clone(), l = by[ch], mesh = new THREE.InstancedMesh(g, m, l.length); const aL = new Float32Array(l.length * 3), sd = new Float32Array(l.length * 3);
      l.forEach((o, i) => { mesh.setMatrixAt(i, o.m); if (o.col) mesh.setColorAt(i, o.col); zN.setFromMatrixColumn(o.m, 2).normalize(); pI.setFromMatrixPosition(o.m).addScaledVector(zN, .4); pI.y += k === 'lamp' ? 2 : .8; probe(pI, zN, tmp, .6); aL.set(tmp, i * 3); if (o.seed) sd.set(o.seed, i * 3); });
      g.setAttribute('aL', new THREE.InstancedBufferAttribute(aL, 3)); if (l[0].seed) g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(sd, 3)); mesh.computeBoundingSphere(); chunked(mesh, ch, /^(cone|fe|bag|ac|bin|flame|altar|maskpole|totem|cart|pedestal|cornice|door|lamp$)/.test(k));
    }
  }
  // ---- neon signs: one mesh, flicker in the shader
  { const pos = [], uv = [], col = [], idx = []; const p = new V(); signs.forEach((s, i) => { const o = i * 4, c = s.cell; [[-.5, -.5, c.u0, c.v0], [.5, -.5, c.u1, c.v0], [.5, .5, c.u1, c.v1], [-.5, .5, c.u0, c.v1]].forEach(([a, b, u, v]) => { p.copy(s.pos).addScaledVector(s.x, a * s.w); p.y += b * s.h; pos.push(p.x, p.y, p.z); uv.push(u, v); col.push(s.pow, s.flick); }); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); });
    const g = geo({ position: [pos, 3], uv: [uv, 2], aP: [col, 2] }, idx);
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uMap: { value: null }, uT: { value: 0 } }]), vertexShader: 'attribute vec2 aP; varying vec2 vUv,vP;\n#include <fog_pars_vertex>\nvoid main(){vUv=uv;vP=aP;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}', fragmentShader: 'uniform sampler2D uMap; uniform float uT; varying vec2 vUv,vP;\n#include <fog_pars_fragment>\nvoid main(){vec3 c=texture2D(uMap,vUv).rgb; float f=vP.y>0.?step(.18,fract(sin(floor(uT*11.+vP.y*7.))*437.5))*(.8+.2*sin(uT*50.)):1.; c=c*c*vP.x*f+vec3(.004,.004,.007); gl_FragColor=vec4(c,1.);\n#include <fog_fragment>\n}' });
    m.uniforms.uMap.value = atlas.t; W.shaderT.push(m.uniforms.uT); world.add(new THREE.Mesh(g, m)); }

  // ---- road and pavements
  const strip = (x0, x1, nx, y, sc, mat, kerb) => {
    const pos = [], nor = [], uv = [], aL = [], col = [], idx = [], p = new V(); let acc = 0;
    for (let i = 0; i <= L; i++) for (let j = 0; j <= nx; j++) { const x = lerp(x0, x1, j / nx); track.at(i, x, p, y); if (i === L) track.at(0, x, p, y); pos.push(p.x, p.y, p.z); nor.push(0, 1, 0); uv.push(x / sc, i / sc); p.y += .02; probe(p, up, tmp, .2); aL.push(...tmp); col.push(x, i); }
    for (let i = 0; i < L; i++) for (let j = 0; j < nx; j++) { const o = i * (nx + 1) + j; const f = [o, o + nx + 1, o + 1, o + 1, o + nx + 1, o + nx + 2]; idx.push(...f); }
    const g = geo({ position: [pos, 3], normal: [nor, 3], uv: [uv, 2], aL: [aL, 3], aS: [col, 2] }, idx);
    { const a = new V(pos[0], pos[1], pos[2]), b = new V().fromArray(pos, (nx + 1) * 3), c = new V().fromArray(pos, 3); if (new V().crossVectors(b.sub(a), c.sub(a)).y < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } } }
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; return m;
  };
  W.road = strip(-ROAD, ROAD, 16, 0, 3.2, W.roadMat = roadMaterial(A, W, false)); W.road.layers.set(1); world.add(W.road);
  W.walkMat = roadMaterial(A, W, true);
  for (const s of [1, -1]) { const w = strip(Math.min(s * ROAD, s * WALK), Math.max(s * ROAD, s * WALK), 4, KERB, 1.5, W.walkMat); w.layers.set(1); world.add(w); }
  { const pos = [], aL = [], nor = [], col = [], idx = [], p = new V(); for (const s of [1, -1]) { const b = pos.length / 3; for (let i = 0; i <= L; i++) { const n = track.at(i, 0).sub(track.at(i, s)).normalize(); for (const y of [0, KERB]) { track.at(i % L, s * ROAD, p, y); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); probe(p, n, tmp, .4); aL.push(...tmp); col.push(.3, .3, .32); } } for (let i = 0; i < L; i++) { const o = b + i * 2; s > 0 ? idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2) : idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } } const g = geo({ position: [pos, 3], normal: [nor, 3], aL: [aL, 3], color: [col, 3] }, idx); const m = baked(new THREE.MeshStandardMaterial({ roughness: .5, vertexColors: true, side: THREE.DoubleSide })); world.add(new THREE.Mesh(g, m)); }

  // ---- cables with bulbs across the street
  { const pts = [], bulbs = []; const a = new V(), b = new V(); for (let i = 0; i < L / 27; i++) { const s = i * 27 + 9; track.at(s, -WALK + .1, a, 7.4 + r()); track.at(s + r() * 5, WALK - .1, b, 7.4 + r()); let prev = null; const c = new C(pick(NEON)); for (let k = 0; k <= 16; k++) { const t = k / 16, p = new V().lerpVectors(a, b, t); p.y -= Math.sin(t * Math.PI) * 1.3; if (prev) pts.push(prev, p); prev = p; if (k % 2 && i % 2) bulbs.push([p.clone().setY(p.y - .09), c]); } }
    world.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#050507' })));
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 8, 6), glow, bulbs.length); bulbs.forEach(([p, c], i) => { m.setMatrixAt(i, M.makeTranslation(p.x, p.y, p.z)); m.setColorAt(i, new C(c).lerp(new C(1, .8, .5), .3).multiplyScalar(4)); }); world.add(m); }
  // ---- skyline and sky
  { const N = 150, g = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0); W.win = { value: 1 }; W.mood = { value: new V() }; const sm = new THREE.ShaderMaterial({ uniforms: { uWin: W.win, uMood: W.mood }, vertexShader: 'varying vec3 p,n; varying float id; void main(){vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); p=position*s; n=normal; id=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071); gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p,n; varying float id; uniform float uWin; uniform vec3 uMood; float h(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);} void main(){vec2 u=vec2(abs(n.x)>.5?p.z:p.x,p.y); vec2 c=floor(u/vec2(2.2,3.)); vec2 f=fract(u/vec2(2.2,3.)); float w=step(.2,f.x)*step(f.x,.8)*step(.25,f.y)*step(f.y,.8)*step(.80+id*.10+(1.-uWin)*.09,h(c+id*91.))*step(abs(n.y),.5); vec3 col=mix(vec3(1.,.66,.32),vec3(.45,.7,1.),step(.6,h(c.yx+id*7.))); float k=smoothstep(0.,60.,p.y); vec3 base=mix(vec3(.055,.045,.075),vec3(.020,.024,.055),k); float dr=uMood.x*(1.-uMood.y); vec3 pa=.5+.5*cos(6.283*(h(c+17.)+vec3(0.,.33,.67))); col=mix(col,pa*1.9,uMood.z*.8); vec3 o=base*(1.+uMood.y*vec3(.5,.1,.5))+col*w*.24*uWin*h(c+3.)*(1.-.45*dr+uMood.y*.5+uMood.z); float l=dot(o,vec3(.27,.6,.13)); gl_FragColor=vec4(mix(o,l*vec3(.9,.97,1.12),dr*.85),1.);}' });
    const m = new THREE.InstancedMesh(g, sm, N); for (let i = 0; i < N; i++) { const a = r() * 6.283, inner = i < 26, d = inner ? r() * 42 : 215 + r() * 160, h = inner ? 22 + r() * 34 : 40 + r() * r() * 150, w = 14 + r() * 20; M.compose(P.set(Math.cos(a) * d * (inner ? 1.5 : 1.12), 0, Math.sin(a) * d * (inner ? .7 : 1)), q.setFromAxisAngle(up, r() * 3), new V(w, h, w * (.7 + r() * .6))); m.setMatrixAt(i, M); } m.frustumCulled = false; world.add(m);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uT: W.time, uMood: W.mood }, vertexShader: 'varying vec3 d; void main(){d=normalize(position); vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww;}', fragmentShader: 'varying vec3 d; uniform float uT; uniform vec3 uMood; float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);} void main(){vec3 e=normalize(d); float y=max(e.y,0.); vec2 u=e.xz/(y+.18)*1.4+uT*.012; float c=n(u)*.5+n(u*2.1)*.27+n(u*4.3)*.15; vec3 col=mix(vec3(.075,.050,.075),vec3(.010,.018,.042),smoothstep(0.,.5,y)); col+=smoothstep(.42,.85,c)*mix(vec3(.07,.045,.06),vec3(.03,.035,.07),smoothstep(0.,.6,y)); vec3 m=normalize(vec3(.35,.42,.6)); float g=max(dot(e,m),0.); col=mix(col,col*vec3(1.75,1.0,1.85)+vec3(.030,.0,.045)*smoothstep(.55,.0,y),uMood.y*.8); if(uMood.z>.01){ for(int i=0;i<2;i++){ float q=float(i), x=n(u*.55+vec2(q*5.,uT*.03)), b=1.-abs(x*2.-1.); b=pow(b,7.)*(.55+.45*n(vec2(atan(e.z,e.x)*26.+q*9.,uT*.5))); col+=b*mix(vec3(.05,.55,.14),vec3(.55,.05,.38),i==0?n(u*.3+3.):1.-n(u*.3+3.))*smoothstep(.02,.16,y)*.85*uMood.z; } } { float dr=uMood.x*(1.-uMood.y), l=dot(col,vec3(.27,.6,.13)); col=mix(col,l*vec3(.92,.97,1.10),dr*.8); } col+=vec3(.45,.55,.75)*(smoothstep(.9988,.9992,g)*1.3*(1.-.6*c)+pow(g,60.)*.22+pow(g,8.)*.03); gl_FragColor=vec4(col,1.);}' })); sky.frustumCulled = false; sky.renderOrder = -1; world.add(sky); }
  // ---- hideout: glowing garage mouth
  { const h = hide, g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.makeBasis(h.x, up, h.n).setPosition(h.c.x, KERB, h.c.z); const gm = new THREE.MeshBasicMaterial({ color: new C(.5, 4, .35), toneMapped: false }); const w = h.lot.wid / 2;
    for (const [bx, by, x, y] of [[.12, 3.4, -w * .5, 1.7], [.12, 3.4, w * .5, 1.7], [w, .12, 0, 3.4]]) g.add(new THREE.Mesh(new THREE.BoxGeometry(bx, by, .12).translate(x, y, .08), gm));
    const inn = new THREE.Mesh(new THREE.BoxGeometry(w, 3.4, 8).translate(0, 1.7, -4), new THREE.MeshStandardMaterial({ map: A.brick_c, side: THREE.BackSide, color: '#7da070', emissive: '#1c3a12', emissiveIntensity: .8 })); g.add(inn);
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 256); x.font = '170px "Permanent Marker"'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const [b, l, cc] of [[40, 14, '#7dff3a'], [16, 12, '#7dff3a'], [0, 4, '#fff']]) { x.shadowBlur = b; x.shadowColor = '#7dff3a'; x.lineWidth = l; x.strokeStyle = cc; x.strokeText('HIDEOUT', 512, 132); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.6).translate(0, 4.7, .2), new THREE.MeshBasicMaterial({ map: t, color: new C(3, 3, 3), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false })); g.add(s); world.add(g); }
  // ---- ramps
  { const m = W.streetM = skinned(A, 'street', { glow: 3, lift: .35 }), G7 = part(A, 'street', 'ramp').g; for (const o of W.ramps) { const g = new THREE.Mesh(G7, m); g.castShadow = true; g.position.copy(track.at(o.s, o.x)); g.rotation.y = track.heading(o.s); world.add(g); o.g = g; o.len = 5.5; o.h = 1.25; o.w = 1.5; } }
  return W;
}

// Wet asphalt / paving: scanned surface, painted lines, puddles, rain ripples and a real planar reflection.
const PN = 512, PM = 48; let pud = null;
function puddles() { if (pud) return pud; const R = rng(77), f = new Float32Array(PN * PN); for (const [cells, w] of [[10, .62], [40, .28], [140, .10]]) { const g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = R(); for (let y = 0; y < PN; y++) for (let x = 0; x < PN; x++) { const u = x / PN * cells, v = y / PN * cells, i = Math.floor(u), j = Math.floor(v), a = (u - i) ** 2 * (3 - 2 * (u - i)), b = (v - j) ** 2 * (3 - 2 * (v - j)), q = (p, k) => g[(k % cells) * cells + p % cells]; f[y * PN + x] += w * lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); } } const d = new Uint8Array(PN * PN * 4); for (let i = 0; i < f.length; i++) { d[i * 4] = Math.round(clamp((f[i] - .3) / .4) * 255); d[i * 4 + 3] = 255; } const t = new THREE.DataTexture(d, PN, PN); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  const wet = (x, z, ax) => { const i = Math.floor(((x / PM) % 1 + 1) % 1 * PN), j = Math.floor(((z / PM) % 1 + 1) % 1 * PN); return clamp((d[(j * PN + i) * 4] / 255 * .4 + .3 + Math.exp(-((ax - 3.4) ** 2) * 1.3) * .05 - .50) / .085); }; return pud = { t, wet }; }
function roadMaterial(A, W, walk) { const PU = puddles(); W.wet = PU.wet;
  const m = new THREE.MeshStandardMaterial({ map: A.road_c, normalMap: A.road_n, roughnessMap: A.road_r, roughness: 1, color: walk ? '#b9b4b4' : '#8f8f98', envMapIntensity: .35 }); m.normalScale.set(1.1, 1.1);
  m.userData.u = { uRef: { value: null }, uRefM: { value: new THREE.Matrix4() }, uT: W.time, uRain: { value: 1 }, uRefK: { value: 1 }, uPud: { value: PU.t } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aL; attribute vec2 aS; varying vec3 vL; varying vec2 vS; varying vec4 vR; varying vec3 vW; uniform mat4 uRefM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=aL; vS=aS; vec4 w0=modelMatrix*vec4(position,1.); vW=w0.xyz; vR=uRefM*w0;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vL; varying vec2 vS; varying vec4 vR; varying vec3 vW; uniform sampler2D uRef; uniform sampler2D uPud; uniform float uT,uRain,uRefK; float gWet; vec2 gRip;
      float hh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float nn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y); }
      vec2 rip(vec2 p){ vec2 o=vec2(0.); for(int k=0;k<2;k++){ vec2 g=p*(k==0?2.3:3.1)+float(k)*7.7; vec2 i=floor(g),f=fract(g)-.5; float h=hh(i+float(k)); float t=fract(uT*1.35+h); vec2 c=(vec2(hh(i+3.),hh(i+9.))-.5)*.5; vec2 d=f-c; float r=length(d); float w=sin((r-t*.42)*62.)*smoothstep(.09,.0,abs(r-t*.42))*(1.-t); o+=d/(r+.001)*w; } return o; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float n=texture2D(uPud,vW.xz/48.).r*.4+.3; ${walk ? 'gWet=.35+.5*smoothstep(.52,.62,n);' : 'float rut=exp(-pow(abs(abs(vS.x)-3.4)-.0,2.)*1.3)*.05+smoothstep(9.,10.1,abs(vS.x))*.12; gWet=.30+.70*smoothstep(.50,.585,n+rut);'}
        gRip=gWet>.8?rip(vW.xz)*uRain:vec2(0.);
        ${walk ? `vec2 sl=vec2(vS.x,vS.y)/1.75; vec2 f=abs(fract(sl)-.5); float j=smoothstep(.485,.497,max(f.x,f.y)); diffuseColor.rgb*=mix(.92+.2*hh(floor(sl)),.35,j);`
        : `float ax=abs(vS.x), wear=.45+.55*smoothstep(.25,.6,nn(vW.xz*3.7)); float ln=smoothstep(.09,.07,abs(ax-.16))*1. ; float ds=smoothstep(.08,.06,abs(ax-3.6))*step(fract(vS.y/6.),.42); float ed=smoothstep(.07,.05,abs(ax-7.45));
           diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.46,.05),ln*wear); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62),max(ds,ed*.7)*wear);`}
        diffuseColor.rgb*=mix(1.,.38,gWet); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor*.75,.05,smoothstep(.45,1.,gWet));')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); normal=normalize(mix(normal,up,smoothstep(.45,.95,gWet)*.94)); normal=normalize(normal+(viewMatrix*vec4(gRip.x,0.,gRip.y,0.)).xyz*.16); }`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse += vL*diffuseColor.rgb;')
      .replace('#include <opaque_fragment>', `
      { vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); vec3 dn=normal-up*dot(normal,up); vec2 uv=vR.xy/vR.w; float dist=length(vViewPosition);
        vec2 off=(dn.xy)*vec2(.10,.22)*(1./(1.+dist*.06)); float bl=mix(.040,.004,gWet)*(1.+6./(dist+3.)); vec3 c=vec3(0.); float tw=0.;
        for(int i=0;i<7;i++){ float k=float(i)-3.; float wg=exp(-k*k*.16); vec2 q=clamp(uv+off+vec2(k*bl*.12,k*bl),.002,.998); c+=min(texture2D(uRef,q).rgb,vec3(6.))*wg; tw+=wg; } c/=tw;
        float ct=clamp(dot(normalize(vViewPosition),up),0.,1.); float fr=.035+.965*pow(1.-ct,4.2); outgoingLight+=c*fr*mix(.42,1.25,gWet)*uRefK; }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'road' + walk; return m;
}
