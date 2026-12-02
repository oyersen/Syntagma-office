import {lstatSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';

export const THREE_VERSION='0.183.2';
export const THREE_INTEGRITY='sha512-di3BsL2FEQ1PA7Hcvn4fyJOlxRRgFYBpMTcyOgkwJIaDOdJMebEFPA+t98EvjuljDx4hNulAGwF6KIjtwI5jgQ==';
// SHA-256 of files extracted from the official npm tarball after its SHA-512 matched THREE_INTEGRITY.
const THREE_FILES=Object.freeze({
 'package.json':'36decc507ff2d53321e599db7d99f9c0e90b88a63802c2d53772e2159e582e2a',
 'LICENSE':'8b378ebe60e2fe500158cb0ac71cb5e8b7d92953c2abcc63a0eb90499653b5bc',
 'build/three.module.js':'e8ac51bc2f6b7eb17bc88c6540eb0a1fee872f848949373de39d55f34b5c5a8f',
 'build/three.core.js':'6a7fc83437818534d5e30ce8c8e0ce76230ca2245446ea24744bb3d88c436583'
});

function readJson(path){return JSON.parse(readFileSync(path,'utf8'));}
function regular(path){const s=lstatSync(path);if(!s.isFile()||s.isSymbolicLink()||!s.size)throw Error('Normal, boş olmayan bağımlılık dosyası gerekli: '+path);}
export function verifyThreeFiles(three){
 const dir=lstatSync(three);if(!dir.isDirectory()||dir.isSymbolicLink())throw Error('Normal Three.js dizini gerekli.');
 for(const [file,expected] of Object.entries(THREE_FILES)){const path=join(three,file);regular(path);if(createHash('sha256').update(readFileSync(path)).digest('hex')!==expected)throw Error('Three.js dosya bütünlüğü uyuşmuyor: '+file);}
}
export function verifyThree(root,three=join(root,'node_modules','three')){
 const pkg=readJson(join(root,'package.json')),lock=readJson(join(root,'package-lock.json'));
 if(Object.keys(pkg.dependencies||{}).join(',')!=='three'||pkg.dependencies.three!==THREE_VERSION||lock.lockfileVersion!==3||Object.keys(lock.packages||{}).sort().join(',')!==',node_modules/three'||lock.packages['']?.dependencies?.three!==THREE_VERSION)throw Error('Bağımlılık bildirimi veya kilit dosyası uyuşmuyor.');
 const entry=lock.packages['node_modules/three'];
 if(entry?.version!==THREE_VERSION||entry.resolved!==`https://registry.npmjs.org/three/-/three-${THREE_VERSION}.tgz`||entry.integrity!==THREE_INTEGRITY||entry.license!=='MIT')throw Error('Three.js kilit bütünlüğü veya lisansı uyuşmuyor.');
 verifyThreeFiles(three);
 const installed=readJson(join(three,'package.json')),license=readFileSync(join(three,'LICENSE'),'utf8');
 if(installed.name!=='three'||installed.version!==THREE_VERSION||installed.license!=='MIT'||installed.dependencies&&Object.keys(installed.dependencies).length||!license.startsWith('The MIT License\n')||!license.includes('Permission is hereby granted, free of charge'))throw Error('Kurulu Three.js sürümü, bağımlılıkları veya MIT lisansı uyuşmuyor.');
 return {three:THREE_VERSION,license:'MIT',integrity:THREE_INTEGRITY};
}
