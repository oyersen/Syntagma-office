import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createStore} from './store.mjs';
import {createOffice} from './office.mjs';
import {createProviders} from './providers.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const files={'/':['index.html','text/html'],'/app.js':['app.js','text/javascript'],'/style.css':['style.css','text/css']};
export function buildServer({file=resolve(root,'data/tasks.json'),providers=createProviders(),port=4173}={}){
  const office=createOffice(createStore(file),providers);
  const server=createServer(async(req,res)=>{
    const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    res.setHeader('Referrer-Policy','no-referrer');
    try{
      const actual=server.address()?.port||port;
      const allowed=['127.0.0.1:'+actual,'localhost:'+actual];
      if(!allowed.includes(req.headers.host)|| (req.headers.origin && !allowed.map(h=>'http://'+h).includes(req.headers.origin))) return send(403,{error:'Yalnızca yerel kaynak erişebilir.'});
      const path=new URL(req.url,'http://localhost').pathname;
      if(req.method==='GET'&&path==='/api/state') return send(200,office.snapshot());
      if(req.method==='GET'&&path==='/health') return send(200,{ok:true});
      if(req.method==='POST'&&path==='/api/tasks'){
        if(!req.headers['content-type']?.startsWith('application/json')) return send(415,{error:'JSON gerekli.'});
        let size=0;const chunks=[];
        for await(const chunk of req){size+=chunk.length;if(size>32768){return send(413,{error:'İstek çok büyük.'});}chunks.push(chunk);}
        let input;try{input=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return send(400,{error:'Geçersiz JSON.'});}
        const {job,done}=office.submit(input);done.catch(()=>console.error('Görev durumu diske yazılamadı.'));
        return send(202,{id:job.id});
      }
      if(req.method==='GET'&&Object.hasOwn(files,path)){
        const [name,type]=files[path];const data=await readFile(resolve(root,'public',name));res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});return res.end(data);
      }
      return send(404,{error:'Bulunamadı.'});
    }catch(e){return send(e.status||500,{error:e.status?e.message:'Sunucu hatası.'});}
  });
  return server;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const port=Number(process.env.PORT||4173);
  buildServer({port}).listen(port,'127.0.0.1',()=>console.log('SYNTAGMA • http://127.0.0.1:'+port));
}
