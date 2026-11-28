// Bounds for explicitly hypothetical design-study inputs.
export const defaults=Object.freeze({pilot:60,power:350,cadence:100,ratio:2.3,etaP:.86,etaM:.95,diameter:2.72,propMass:1.3,controlsMass:.8,wingMass:12,wingletMass:0,cd0:.014,e:.85,rolling:.02,wheelShare:.30});
export const limits={pilot:[40,120],power:[0,600],cadence:[40,120],ratio:[1,4],etaP:[.4,.95],etaM:[.6,1],diameter:[2,3.2],propMass:[.5,3],controlsMass:[.3,2],wingMass:[8,35],wingletMass:[0,3],cd0:[.008,.04],e:[.5,1],rolling:[.005,.08],wheelShare:[0,.5]};
export function parameters(values={}){const s={...defaults,...values};for(const [k,[lo,hi]] of Object.entries(limits))if(!Number.isFinite(s[k])||s[k]<lo||s[k]>hi)throw new RangeError(k);return s;}
