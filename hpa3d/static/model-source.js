export const selectedLayout=new URLSearchParams(location.search).get('layout')==='tractor'?'tractor':'pusher';
export const selectedDesign=new URLSearchParams(location.search).get('design')==='baseline'?'baseline':'refined';
export async function loadModel(layout=selectedLayout,design=selectedDesign){
 const response=await fetch('./models/'+layout+(design==='refined'?'-refined':'')+'.json');
 if(!response.ok)throw new Error('Model request failed: '+response.status);
 return response.json();
}
