import {refinementStudy} from './refinement-study.mjs';
onmessage=({data})=>{try{postMessage({result:refinementStudy(data.baseline,data.refined)});}catch(e){postMessage({error:e.message});}};
