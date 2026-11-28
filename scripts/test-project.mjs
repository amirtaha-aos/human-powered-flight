import {spawnSync} from 'node:child_process';
import {readdirSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const python=process.env.PYTHON||'python3';
const steps=[
 [python,['-B','-m','unittest','discover','-s','hpa3d','-p','test_*.py']],
 [python,['-B','hpa3d/export_web.py','--output','output/hpa_free_site/dist']],
 [python,['-B','hpa3d/web-auth/build.py']],
 ...readdirSync(new URL('../hpa3d/static/',import.meta.url)).filter(n=>/^test-.*\.mjs$/.test(n)).sort().map(n=>[process.execPath,['hpa3d/static/'+n]]),
 ...['test_business.mjs','test_build_cost.mjs'].map(n=>[process.execPath,['hpa3d/'+n]]),
 ...['test.mjs','test-activity.mjs','test-feedback.mjs'].map(n=>[process.execPath,['hpa3d/web-auth/'+n]])
];
mkdirSync(new URL('../tmp/',import.meta.url),{recursive:true});
for(const [cmd,args] of steps){
 console.log('\nRUN',cmd,...args);
 const r=spawnSync(cmd,args,{cwd:root,stdio:'inherit',env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'}});
 if(r.error)throw r.error;
 if(r.status!==0)process.exit(r.status||1);
}
console.log(`\nPASS: ${steps.length} local test/build steps. No live-service requests.`);
