import fs from 'node:fs/promises';
import {PresentationFile,FileBlob} from '@oai/artifact-tool';
import {FontLibrary} from '/Users/amirtaha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/@oai/artifact-tool/node_modules/skia-canvas/lib/index.mjs';
FontLibrary.use('B Nazanin',['/Users/amirtaha/Library/Fonts/B-NAZANIN.TTF']);
const root='/Users/amirtaha/Documents/New project';
const deck=await PresentationFile.importPptx(await FileBlob.load(root+'/output/hpa_presentation/HPA_Design_Rev2.pptx'));
await fs.mkdir(root+'/tmp/hpa_presentation_rev2/final_previews',{recursive:true});
for(const [i,s]of deck.slides.items.entries()){
 const b=await deck.export({slide:s,format:'png',scale:1.5});
 await fs.writeFile(root+`/tmp/hpa_presentation_rev2/final_previews/slide-${i+1}.png`,new Uint8Array(await b.arrayBuffer()));
}
console.log('Verified render of',deck.slides.items.length,'slides');
