// Splits the bike out of the old combined hero files (the ape now ships as ape_hi/ape_lo).
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {prune} from '@gltf-transform/functions';
const W=new URL('../web/',import.meta.url).pathname,io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
for(const [a,b] of [['hero.glb','bike.glb'],['hero_lite.glb','bike_lite.glb']]){const d=await io.read(W+a);for(const n of d.getRoot().listNodes())if(/^ape_/.test(n.getName())||/^ape_/.test(n.getMesh()?.getName()||'')){n.getMesh()?.dispose();n.dispose();}await d.transform(prune({keepAttributes:true}));await io.write(W+b,d);}
