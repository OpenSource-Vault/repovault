import {createServer} from 'node:http';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import worker from '../dist/index.js';
// Run after npm run build:check. Use the compiled Worker without D1 or secrets.
let mutations=0;
const server=createServer(async(req,res)=>{
 if(req.method!=='GET'){mutations++;res.writeHead(405);res.end();return;}
 const reply=await worker.fetch(new Request("http://127.0.0.1:"+server.address().port+req.url),{});
 res.writeHead(reply.status,Object.fromEntries(reply.headers));
 res.end(Buffer.from(await reply.arrayBuffer()));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch();
try{
 const context=await browser.newContext({viewport:{width:390,height:844}});
 const page=await context.newPage();
 await page.goto(url);
 await page.waitForFunction(()=>navigator.serviceWorker.controller!==null,null,{timeout:10000});
 assert.deepEqual(await page.evaluate(()=>caches.keys()),[]);
 // Closing the listener also disconnects the service worker's network.
 // Browser emulation alone can leave its fetches online.
 const port=server.address().port;
 const closed=new Promise(r=>server.close(r));server.closeAllConnections();await closed;
 const offline=await page.reload();
 assert.equal(offline.status(),503);
 await page.getByText('当前无法连接').waitFor();
 assert.deepEqual(await page.evaluate(()=>caches.keys()),[]);
 assert.equal(await page.evaluate(async()=>{try{await fetch('/api/session');return true;}catch{return false;}}),false);
 await new Promise(r=>server.listen(port,'127.0.0.1',r));
 await page.getByText('重新连接').click();
 await page.waitForFunction(()=>document.title.indexOf('离线')<0);
 assert.equal(mutations,0);
 console.log("Chromium production bundle on localhost: controlled, offline 503, empty cache, private API bypass, manual reconnect passed");
}finally{await browser.close();server.close();}
