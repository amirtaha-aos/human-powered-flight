import {fullStudy} from './flight-sizing.mjs';
self.onmessage=({data})=>{try{self.postMessage({result:fullStudy(data.ledger,data.changes)});}catch(e){self.postMessage({error:e.message});}};
