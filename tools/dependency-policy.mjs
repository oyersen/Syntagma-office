import {lstatSync,readFileSync} from 'node:fs';
import {join} from 'node:path';

export const THREE_VERSION='0.183.2';
export const THREE_INTEGRITY='sha512-di3BsL2FEQ1PA7Hcvn4fyJOlxRRgFYBpMTcyOgkwJIaDOdJMebEFPA+t98EvjuljDx4hNulAGwF6KIjtwI5jgQ==';

function readJson(path){return JSON.parse(readFileSync(path,'utf8'));}
function regular(path){const s=lstatSync(path);if(!s.isFile()||s.isSymbolicLink()||!s.size)throw Error('Normal, boş olmayan bağımlılık dosyası gerekli: '+path);}
export function verifyThree(root,three=join(root,'node_modules','three')){
 const pkg=readJson(join(root,'package.json')),lock=readJson(join(root,'package-lock.json'));
 if(Object.keys(pkg.dependencies||{}).join(',')!=='three'||pkg.dependencies.three!==THREE_VERSION||lock.lockfileVersion!==3||Object.keys(lock.packages||{}).sort().join(',')!==',node_modules/three'||lock.packages['']?.dependencies?.three!==THREE_VERSION)throw Error('Bağımlılık bildirimi veya kilit dosyası uyuşmuyor.');
 const entry=lock.packages['node_modules/three'];
 if(entry?.version!==THREE_VERSION||entry.resolved!==`https://registry.npmjs.org/three/-/three-${THREE_VERSION}.tgz`||entry.integrity!==THREE_INTEGRITY||entry.license!=='MIT')throw Error('Three.js kilit bütünlüğü veya lisansı uyuşmuyor.');
 const dir=lstatSync(three);if(!dir.isDirectory()||dir.isSymbolicLink())throw Error('Normal Three.js dizini gerekli.');
 for(const file of ['package.json','LICENSE','build/three.module.js','build/three.core.js'])regular(join(three,file));
 const installed=readJson(join(three,'package.json')),license=readFileSync(join(three,'LICENSE'),'utf8');
 if(installed.name!=='three'||installed.version!==THREE_VERSION||installed.license!=='MIT'||installed.dependencies&&Object.keys(installed.dependencies).length||!license.startsWith('The MIT License\n')||!license.includes('Permission is hereby granted, free of charge'))throw Error('Kurulu Three.js sürümü, bağımlılıkları veya MIT lisansı uyuşmuyor.');
 return {three:THREE_VERSION,license:'MIT',integrity:THREE_INTEGRITY};
}
