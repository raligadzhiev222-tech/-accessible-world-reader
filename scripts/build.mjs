import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
await mkdir('dist/vendor',{recursive:true});
await cp('src','dist',{recursive:true});
await cp('node_modules/pdfjs-dist/build/pdf.mjs','dist/vendor/pdf.mjs');
await cp('node_modules/pdfjs-dist/build/pdf.worker.mjs','dist/vendor/pdf.worker.mjs');
for(const folder of ['cmaps','standard_fonts','wasm'])await cp('node_modules/pdfjs-dist/'+folder,'dist/vendor/'+folder,{recursive:true});
await cp('node_modules/pdfjs-dist/LICENSE','dist/vendor/LICENSE-PDFJS.txt');
await cp('node_modules/fflate/esm/browser.js','dist/vendor/fflate.mjs');
await cp('node_modules/fflate/LICENSE','dist/vendor/LICENSE-FFLATE.txt');
console.log('Build complete.');
const spell='node_modules/@spelling-creator/spellophone';
const target='dist/vendor/spellophone';
await mkdir(target,{recursive:true});
for(const folder of ['dist','wasm'])await cp(spell+'/'+folder,target+'/'+folder,{recursive:true});
await mkdir(target+'/espeak-ng-data',{recursive:true});
for(const f of ['manifest.json','core.bin.gz','ru_dict.gz','en_dict.gz'])await cp(spell+'/espeak-ng-data/'+f,target+'/espeak-ng-data/'+f);
await cp(spell+'/LICENSE',target+'/LICENSE.txt');
// Bundle application source using pinned fflate, on Windows or Linux.
import { zipSync } from 'fflate';
import { readdir, stat } from 'node:fs/promises';
const sourceFiles = {};
async function addPath(path) {
  const info = await stat(path);
  if (info.isDirectory()) {
    for (const name of await readdir(path)) await addPath(path+'/'+name);
  } else sourceFiles[path] = new Uint8Array(await readFile(path));
}
for (const path of ['src','scripts','tests','package.json','package-lock.json','README.md','CONTRIBUTING.md','LICENSE','THIRD_PARTY_NOTICES.md','.gitignore']) await addPath(path);
await writeFile('dist/source.zip',zipSync(sourceFiles,{level:6}));
