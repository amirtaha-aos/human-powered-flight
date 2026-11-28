// Loopback-only review server. Uses the generated private worker and a separate local DB.
import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
const root=fileURLToPath(new URL('../../',import.meta.url)),dist=path.join(root,'output/hpa_private_site/dist');
const worker=(await import('data:text/javascript;base64,'+Buffer.from(await readFile(path.join(dist,'_worker.js'))).toString('base64'))).default;
const sqlite=new DatabaseSync(path.join(root,'tmp/hpa-auth-preview.sqlite'));
const statement=(sql,args=[])=>({bind:(...a)=>statement(sql,a),first:async()=>sqlite.prepare(sql).get(...args)||null,all:async()=>({results:sqlite.prepare(sql).all(...args)}),run:async()=>/RETURNING/i.test(sql)?{results:sqlite.prepare(sql).all(...args)}:{results:[],meta:sqlite.prepare(sql).run(...args)}});
const AUTH_DB={prepare:statement,batch:async q=>{sqlite.exec('BEGIN');try{const r=[];for(const x of q)r.push(await x.run());sqlite.exec('COMMIT');return r;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.woff2':'font/woff2','.pdf':'application/pdf','.svg':'image/svg+xml','.png':'image/png'};
const ASSETS={fetch:async request=>{let name=decodeURIComponent(new URL(request.url).pathname);if(name==='/')name='/index.html';if(!path.extname(name))name+='.html';const file=path.resolve(dist,'.'+name);if(!file.startsWith(dist+path.sep))return new Response('',{status:404});try{return new Response(await readFile(file),{headers:{'Content-Type':types[path.extname(file)]||'application/octet-stream'}});}catch{return new Response('Not found',{status:404});}}};
http.createServer(async(req,res)=>{try{const fixture=/^\/__review-admin-(fa|en)$/.exec(req.url);if(fixture){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(await readFile(path.join(root,'tmp/hpa-admin-preview-'+fixture[1]+'.html')));return;}const parts=[];for await(const b of req)parts.push(b);const body=Buffer.concat(parts),r=await worker.fetch(new Request('http://'+req.headers.host+req.url,{method:req.method,headers:req.headers,...(body.length?{body}: {})}),{AUTH_DB,ASSETS},{});res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));}catch(e){console.error(e.message);res.writeHead(500);res.end('Preview unavailable');}}).listen(8782,'127.0.0.1',()=>console.log('Private preview at http://localhost:8782'));
