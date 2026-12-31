// Rendering pipeline (planar reflection, bloom, final grade), particles and rain.
import { THREE, clamp } from './core.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export class Pipeline {
  constructor(renderer, scene, cam, Q) {
    this.r = renderer; this.scene = scene; this.cam = cam; this.Q = Q; this.mir = new THREE.PerspectiveCamera(); this.mats = []; this.frame = 0;
    this.ref = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 0 }); this.bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
    this.comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Q.msaa })); this.comp.addPass(new RenderPass(scene, cam)); this.comp.addPass(new ShaderPass(new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u; uniform sampler2D tDiffuse; void main(){ vec3 c=texture2D(tDiffuse,u).rgb; bvec3 ok=lessThan(abs(c),vec3(6e4)); c=vec3(ok.x?c.x:0.,ok.y?c.y:0.,ok.z?c.z:0.); gl_FragColor=vec4(clamp(c,0.,12.),1.); }' }))); this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), Q.low ? .42 : .5, .62, 1.0); this.comp.addPass(this.bloom);
    this.grade = new ShaderPass(new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, uBlur: { value: 0 }, uHurt: { value: 0 }, uT: { value: 0 }, tB: { value: null }, uC: { value: new THREE.Vector2(.5, .55) }, uFade: { value: 0 }, uImp: { value: 0 } },
      vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse, tB; uniform float uBlur,uHurt,uT,uFade,uImp; uniform vec2 uC;
      vec3 aces(vec3 v){ v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); }
      void main(){ vec2 d=u-uC; float r=length(d*vec2(1.2,1.)); vec3 c; float ca=.0012+.006*uBlur*r+.006*uHurt;
        c=vec3(texture2D(tDiffuse,u+d*ca).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-d*ca).b);
        if(uBlur>.02){ vec3 s=c; float w=1.; for(int i=1;i<7;i++){ float k=float(i)/6.; s+=texture2D(tDiffuse,u-d*k*.10*uBlur*smoothstep(.12,.7,r)).rgb; w+=1.; } c=s/w; }
        { vec3 s=vec3(0.); for(int i=-7;i<=7;i++){ float k=float(i)/7.; s+=texture2D(tB,u+vec2(k*.21,0.)).rgb*exp(-k*k*3.2); } c+=max(s/7.-.09,0.)*vec3(.42,.62,1.25)*.11; }
        c*=1.86; c=aces(c); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.05); c=mix(c,c*vec3(.92,1.015,1.08)+vec3(.0,.004,.010),1.-l); c=mix(c,c*vec3(1.07,1.,.88),smoothstep(.38,.92,l)); c=mix(c,c*c*(3.-2.*c),.14);
        c*=1.-.42*smoothstep(.35,.95,r); c=mix(c,vec3(.75,.02,.05),uHurt*.36*smoothstep(.2,.8,r)); c*=1.-uFade; if(uImp>.5){ float q=dot(c,vec3(.3,.59,.11)); c=mix(vec3(.012,.004,.03),mix(vec3(.75,.02,.28),vec3(1.,.86,.16),step(.34,q)),step(.085,q)); }
        c=pow(max(c,0.),vec3(1./2.2)); c+=(fract(sin(dot(u*913.+uT,vec2(12.98,78.2)))*43758.5)-.5)*.022; gl_FragColor=vec4(c,1.); }` })); this.comp.addPass(this.grade); this.grade.material.uniforms.tB.value = this.bloom.renderTargetsHorizontal[2].texture; }
  size(w, h, pr) { this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.comp.setPixelRatio(pr); this.comp.setSize(w, h); this.bloom.setSize(w * pr * .5, h * pr * .5); const k = this.Q.refl; this.ref.setSize(Math.max(8, w * pr * k | 0), Math.max(8, h * pr * k | 0)); }
  reflect() {
    const c = this.cam, m = this.mir, p = new THREE.Vector3().setFromMatrixPosition(c.matrixWorld), rot = new THREE.Matrix4().extractRotation(c.matrixWorld), look = new THREE.Vector3(0, 0, -1).applyMatrix4(rot).add(p), up = new THREE.Vector3(0, 1, 0).applyMatrix4(rot);
    m.position.set(p.x, -p.y, p.z); m.up.set(-up.x, up.y, -up.z).negate(); m.up.set(up.x, -up.y, up.z); m.lookAt(look.x, -look.y, look.z); m.updateMatrixWorld(); m.projectionMatrix.copy(c.projectionMatrix); m.matrixWorldInverse.copy(m.matrixWorld).invert(); m.layers.set(0);
    const M = this.bias.clone().multiply(m.projectionMatrix).multiply(m.matrixWorldInverse); for (const u of this.mats) { u.uRefM.value.copy(M); u.uRef.value = this.ref.texture; }
    // clip everything below the road (oblique near plane)
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), .02).applyMatrix4(m.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), pm = m.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(cp.x) + pm[8]) / pm[0], (Math.sign(cp.y) + pm[9]) / pm[5], -1, (1 + pm[10]) / pm[14]); cp.multiplyScalar(2 / cp.dot(q)); pm[2] = cp.x; pm[6] = cp.y; pm[10] = cp.z + 1; pm[14] = cp.w; m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
    const s = this.r.shadowMap.autoUpdate; this.r.shadowMap.autoUpdate = false; this.hide?.(true); this.r.setRenderTarget(this.ref); this.r.clear(); this.r.render(this.scene, m); this.r.setRenderTarget(null); this.r.shadowMap.autoUpdate = s; this.hide?.(false);
  }
  render() { this.cam.updateMatrixWorld(); if (this.Q.refl && (!this.Q.low || this.frame % 2 === 0)) this.reflect(); this.frame++; this.comp.render(); }
}

function blob(kind) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  const rad = (ox, st) => { const g = x.createRadialGradient(ox + 32, 32, 0, ox + 32, 32, 31); st.forEach(([o, a]) => g.addColorStop(o, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.fillRect(ox, 0, 64, 64); };
  rad(0, [[0, 1], [.15, .9], [.4, .25], [1, 0]]); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; x.save(); x.beginPath(); x.rect(64, 0, 64, 64); x.clip(); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = r() * 15, q = 8 + r() * 9, X = 96 + Math.cos(a) * d, Y = 32 + Math.sin(a) * d, g = x.createRadialGradient(X, Y, 0, X, Y, q); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(64, 0, 64, 64); } x.restore();
  x.fillStyle = '#fff'; x.beginPath(); x.arc(160, 32, 22, 0, 7); x.fill(); for (let i = 0; i < 9; i++) { const a = r() * 6.28; x.beginPath(); x.arc(160 + Math.cos(a) * 24, 32 + Math.sin(a) * 24, 2 + r() * 4, 0, 7); x.fill(); }
  rad(192, [[0, .5], [.6, .18], [1, 0]]); return new THREE.CanvasTexture(c);
}
export class Particles {
  constructor(scene, N, add) {
    this.N = N; this.i = 0; this.p = Array.from({ length: N }, () => ({ l: 0 })); const g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 4); this.sz = new Float32Array(N * 3); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('aS', new THREE.BufferAttribute(this.sz, 3));
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { t: { value: blob() }, h: { value: 500 } }, vertexShader: 'attribute vec4 aC; attribute vec3 aS; varying vec4 c; varying vec2 k; uniform float h; void main(){c=aC;k=aS.yz; vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=min(aS.x*h/max(-v.z,.15),260.); c.a*=smoothstep(.2,.9,-v.z);}', fragmentShader: 'varying vec4 c; varying vec2 k; uniform sampler2D t; void main(){vec2 p=gl_PointCoord-.5; float s=sin(k.y),o=cos(k.y); p=mat2(o,-s,s,o)*p+.5; if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)discard; float a=texture2D(t,vec2((p.x+k.x)*.25,p.y)).a*c.a; if(a<.004)discard; gl_FragColor=vec4(c.rgb' + (add ? '*a,1.' : ',a') + ');}' });
    this.o = new THREE.Points(g, this.m); this.o.frustumCulled = false; this.o.layers.set(2); this.o.renderOrder = 5; scene.add(this.o);
  }
  // o: position, velocity, life, size, grow, gravity, drag, colour, alpha, sprite (0 glow, 1 smoke, 2 paint, 3 soft)
  emit(p, v, o) { const q = this.p[this.i = (this.i + 1) % this.N]; q.x = p.x; q.y = p.y; q.z = p.z; q.vx = v.x; q.vy = v.y; q.vz = v.z; q.l = q.L = o.life; q.s = o.size; q.g = o.grow || 0; q.gr = o.grav || 0; q.d = o.drag || 0; q.r = o.r; q.gg = o.g; q.b = o.b; q.a = o.a ?? 1; q.k = o.k || 0; q.ro = Math.random() * 6.28; q.w = o.spin || 0; q.fl = o.floor; }
  update(dt) { const { pos, col, sz } = this; for (let i = 0; i < this.N; i++) { const q = this.p[i]; if (q.l > 0) { q.l -= dt; const e = Math.exp(-q.d * dt); q.vx *= e; q.vy = q.vy * e - q.gr * dt; q.vz *= e; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.fl && q.y < .03) { q.y = .03; q.vy *= -.35; q.vx *= .6; q.vz *= .6; } q.s += q.g * dt; q.ro += q.w * dt; const t = Math.max(0, q.l / q.L); pos[i * 3] = q.x; pos[i * 3 + 1] = q.y; pos[i * 3 + 2] = q.z; col[i * 4] = q.r; col[i * 4 + 1] = q.gg; col[i * 4 + 2] = q.b; col[i * 4 + 3] = q.a * Math.min(1, t * 1.8) * Math.min(1, (1 - t) * 14 + .25); sz[i * 3] = q.s; sz[i * 3 + 1] = q.k; sz[i * 3 + 2] = q.ro; } else sz[i * 3] = 0, col[i * 4 + 3] = 0; } this.g.attributes.position.needsUpdate = this.g.attributes.aC.needsUpdate = this.g.attributes.aS.needsUpdate = true; }
}
export function makeRain(scene, N) {
  const p = new Float32Array(N * 6), k = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); p.set([x, y, z, x, y, z], i * 6); k.set([0, 1], i * 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(k, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uV: { value: new THREE.Vector3() }, uO: { value: new THREE.Vector3() } }, vertexShader: 'attribute float e; uniform float uT; uniform vec3 uV,uO; varying float a; void main(){ vec3 B=vec3(26.,12.,26.); vec3 q=position*B; q.y-=uT*15.; q-=uO; q=mod(q,B)-B*.5; vec3 w=q+cameraPosition+vec3(0.,1.5,0.); vec3 vel=vec3(0.,-15.,0.)-uV; w-=vel*.022*e; vec4 v=viewMatrix*vec4(w,1.); a=(1.-e)*smoothstep(.8,2.5,-v.z)*smoothstep(14.,6.,-v.z); gl_Position=projectionMatrix*v; }', fragmentShader: 'varying float a; void main(){ gl_FragColor=vec4(vec3(.42,.46,.62)*a*.42,1.); }' });
  const o = new THREE.LineSegments(g, m); o.frustumCulled = false; o.layers.set(2); scene.add(o); return o;
}
