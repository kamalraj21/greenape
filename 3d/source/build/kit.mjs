import {NodeIO,Document} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {weld,simplify,prune,dedup,textureCompress,flatten,join,unpartition,mergeDocuments} from '@gltf-transform/functions';import {MeshoptSimplifier} from 'meshoptimizer';import sharp from 'sharp';
await MeshoptSimplifier.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);const S='../../src3d/';
const keep={
 'dl/modular_urban_apartments_facade/1k/modular_urban_apartments_facade_1k.gltf':['window_centered_large_02','window_centered_double_02','window_centered_small_03','door_centered_large_01','crown_standard_standard_01','crown_pier_pedestal_01','cornice_standard_standard_01','base_standard_01','dado_standard_standard_01'],
 'dl/modular_fire_escape/1k/modular_fire_escape_1k.gltf':null,'dl/rollershutter_door/1k/rollershutter_door_1k.gltf':null};
let out=null;
for(const [f,k] of Object.entries(keep)){const d=await io.read(S+f);
 for(const n of d.getRoot().listNodes()){const nm=n.getName().replace('modular_urban_apartments_facade_','').replace('modular_','');if(k&&n.getMesh()&&!k.includes(nm))n.dispose();else{n.setName(nm);n.setTranslation([0,0,0]);
   if(n.getMesh())for(const p of n.getMesh().listPrimitives()){const a=p.getAttribute('POSITION');console.log(nm,p.getMaterial().getName(),a.getCount(),a.getMin([]).map(x=>+x.toFixed(2)),a.getMax([]).map(x=>+x.toFixed(2)));for(const s of p.listSemantics())if(/TANGENT|COLOR|TEXCOORD_1/.test(s))p.setAttribute(s,null);}}}
 await d.transform(prune(),weld(),simplify({simplifier:MeshoptSimplifier,ratio:/apartments/.test(f)?.07:.16,error:.02,lockBorder:false}));
 if(!out)out=d;else mergeDocuments(out,d);}
await out.transform(unpartition(),dedup(),prune(),textureCompress({encoder:sharp,targetFormat:'webp',quality:82,resize:[1024,1024]}));
let t=0;for(const m of out.getRoot().listMeshes()){let c=0;for(const p of m.listPrimitives())c+=p.getIndices().getCount()/3;console.log(m.getName(),c);}
await io.write('../web/kit.glb',out);
// ---- car
const c=await io.read(S+'khr/Models/CarConcept/glTF-WEBP/CarConcept.gltf');
const cat=(mn,nn)=>/^Interior|Engine|Brake|Axles|HoodInterior|HoodUnder/.test(nn)?null:/Glass/.test(mn)?'glass':/Paint 1/.test(mn)?'paintA':/Paint 2/.test(mn)?'paintB':/Rim/.test(mn)?'rim':/Tire/.test(mn)?'tire':/Headlight/.test(mn)?'headlight':/Brakelight/.test(mn)?'brakelight':/Signal/.test(mn)?'signal':/License/.test(mn)?null:/Mirror/.test(mn)?'rim':'dark';
import fs from 'fs';const G={};
const walk=(n,wh)=>{const nm=n.getName()||'';const w=/^Wheel/.test(nm)?nm.slice(5,/Front/.test(nm)?11:10):wh;const M=n.getMesh();if(M){const mat=n.getWorldMatrix();for(const p of M.listPrimitives()){const k=cat(p.getMaterial()?.getName()||'',nm);if(!k)continue;const P=p.getAttribute('POSITION'),N=p.getAttribute('NORMAL'),I=p.getIndices();const key=(w?(/Front/.test(nm+w)?'wf':'wr'):'body')+'_'+k;const g=G[key]??={v:[],n:[],i:[]};const o=g.v.length/3;const e=[];
 for(let i=0;i<P.getCount();i++){const [x,y,z]=P.getElement(i,e);g.v.push(mat[0]*x+mat[4]*y+mat[8]*z+mat[12],mat[1]*x+mat[5]*y+mat[9]*z+mat[13],mat[2]*x+mat[6]*y+mat[10]*z+mat[14]);const [a,b,c2]=N.getElement(i,e);g.n.push(mat[0]*a+mat[4]*b+mat[8]*c2,mat[1]*a+mat[5]*b+mat[9]*c2,mat[2]*a+mat[6]*b+mat[10]*c2);}
 for(let i=0;i<I.getCount();i++)g.i.push(I.getScalar(i)+o);}}n.listChildren().forEach(q=>walk(q,w));};
c.getRoot().listScenes()[0].listChildren().forEach(n=>walk(n,''));
const d=new Document(),buf=d.createBuffer(),sc=d.createScene();
for(const [k,g] of Object.entries(G)){const L=Math.hypot(g.n[0],g.n[1],g.n[2]);const nn=new Float32Array(g.n);for(let i=0;i<nn.length;i+=3){const l=Math.hypot(nn[i],nn[i+1],nn[i+2])||1;nn[i]/=l;nn[i+1]/=l;nn[i+2]/=l;}
 const p=d.createPrimitive().setAttribute('POSITION',d.createAccessor().setType('VEC3').setArray(new Float32Array(g.v)).setBuffer(buf)).setAttribute('NORMAL',d.createAccessor().setType('VEC3').setArray(nn).setBuffer(buf)).setIndices(d.createAccessor().setArray(new Uint32Array(g.i)).setBuffer(buf)).setMaterial(d.createMaterial(k));sc.addChild(d.createNode(k).setMesh(d.createMesh(k).addPrimitive(p)));}
await d.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:.28,error:.004}),prune());
let tt=0;for(const m of d.getRoot().listMeshes()){const p=m.listPrimitives()[0];const a=p.getAttribute('POSITION');const n=p.getIndices().getCount()/3;tt+=n;console.log(m.getName(),n,a.getMin([]).map(x=>+x.toFixed(2)),a.getMax([]).map(x=>+x.toFixed(2)));}console.log('car',tt);
await io.write('../web/car.glb',d);
for(const n of d.getRoot().listNodes())if(/^w[fr]_rim|body_rim/.test(n.getName())&&0)n.dispose();
await d.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:.16,error:.03}),prune());let l=0;for(const m of d.getRoot().listMeshes())l+=m.listPrimitives()[0].getIndices().getCount()/3;console.log('car lite',l);await io.write('../web/car_lite.glb',d);

for(const n of d.getRoot().listNodes()){if(/_rim$/.test(n.getName())&&/^w/.test(n.getName())){}}
await d.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:.36,error:.08}),prune());l=0;for(const m of d.getRoot().listMeshes())l+=m.listPrimitives()[0].getIndices().getCount()/3;console.log('car low',l);await io.write('../web/car_low.glb',d);
