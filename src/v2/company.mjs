import {randomUUID,createHash} from 'node:crypto';
import {fail} from './auth.mjs';
import {saveObject,saveRoom,saveAgent} from './registry.mjs';
import {DEFAULT_OFFICE_ID} from './office-migration.mjs';
import {geometryIssue,furnitureRect,overlaps} from '../../public/v2/room-geometry.js';
import {layoutIssue} from '../../public/v2/navigation.js';
const profile=(id,name,description,room,workers,example)=>({id,name,description,room,example,team:[{title:'CEO',role:'planner',department:'Yönetim',brief:'Hedefi ve teslim kriterlerini tanımla; işi uzmanlara böl.'},...workers.map(([title,department,brief])=>({title,role:'maker',department,brief})),{title:'Kalite Denetçisi',role:'reviewer',department:'Kalite',brief:'Teslimleri kapsam, kanıt, tutarlılık ve risk açısından değerlendir.'}]});
const catalog=[
 profile('software','Software Agency','Yazılım ürünü, mimari ve test planları','Ürün stüdyosu',[['Yazılım Mimarı','Mühendislik','Modüler mimari ve teknik tasarım üret.'],['Geliştirme Uzmanı','Geliştirme','Uygulanabilir kod taslağı ve test senaryoları üret.']],'Bir SaaS ürünü için mimari ve geliştirme planı hazırla.'),
 profile('marketing','Marketing Agency','Kampanya, içerik ve ölçüm stratejisi','Kampanya stüdyosu',[['Strateji Uzmanı','Pazarlama','Hedef kitle, konumlandırma ve kanal planı hazırla.'],['İçerik Uzmanı','Kreatif','Kampanya metni ve ölçülebilir içerik planı üret.']],'Yeni ürün için dört haftalık lansman planı hazırla.'),
 profile('technical','Technical Office','Teknik ofis, metraj ve sözleşme kontrolü','Teknik çalışma odası',[['Metraj Uzmanı','Teknik Ofis','Verilen metrajları kontrol et; eksik veri ve varsayımları ayır.'],['Planlama Uzmanı','Proje Kontrol','İş programı, risk ve kontrol listesi hazırla.']],'Renovasyon projesi için teslim ve kontrol planı hazırla.'),
 profile('content','Content Studio','İçerik üretimi ve yayın planları','İçerik stüdyosu',[['Senaryo Uzmanı','Editoryal','Hedef kitleye uygun özgün senaryo ve sahne akışı üret.'],['Yayın Uzmanı','Prodüksiyon','Yayın takvimi ve üretim kontrol listesi hazırla.']],'Bir eğitim videosu serisi için üretim planı hazırla.'),
 profile('commerce','E-Commerce','Katalog, ürün iletişimi ve operasyon','Ticaret stüdyosu',[['Katalog Uzmanı','Ürün','Verilen ürün bilgileriyle katalog ve açıklama taslakları üret.'],['Operasyon Uzmanı','Ticaret','Sipariş süreci, stok riskleri ve KPI taslağı oluştur.']],'Yeni bir mağaza için ürün yayına alma planı hazırla.'),
 profile('consulting','Consulting Agency','İş analizi ve yönetim danışmanlığı','Danışmanlık odası',[['İş Analisti','Analiz','Verilen verileri analiz et; kanıtları varsayımlardan ayır.'],['Danışman','Strateji','Alternatifleri, riskleri ve uygulanabilir önerileri hazırla.']],'Bir iş süreci için iyileştirme ve karar raporu hazırla.')
];
export function templates(){return structuredClone(catalog);}
export function companySnapshot(db,officeId=DEFAULT_OFFICE_ID){return db.prepare('SELECT id,name,template_id,created,office_id FROM companies WHERE office_id=? ORDER BY created,id').all(officeId).map(c=>({...c,members:db.prepare('SELECT agent_id,title,brief FROM company_members WHERE company_id=? AND office_id=? ORDER BY position').all(c.id,officeId)}));}
const cleanName=v=>{if(typeof v!=='string'||!v.trim()||v.trim().length>40)throw fail(400,'Şirket adı 1–40 karakter olmalı.');return v.trim();};
function candidateObjects(){const cells=[];for(const z of [4,-5,6,-3,3,-6,5,-4,2,-2])for(const x of [6,-5,3,-3,8,-8,0,5,-6,2,-2,7,-7,1,-1,4,-4,9,-9])for(const rotation of [0,180,90,270])cells.push({x,z,rotation});return cells;}
function tryDesk(objects,rooms,inside){for(const p of candidateObjects()){
 const o={type:'desk',...p};if(Math.abs(o.x)+1>10||Math.abs(o.z)+1>8||Math.abs(o.z)-1<1)continue;
 if(inside&&(Math.abs(o.x-inside.x)+1.3>inside.width/2||Math.abs(o.z-inside.z)+1.3>inside.depth/2))continue;
 if(objects.some(a=>overlaps(furnitureRect(o),furnitureRect(a),.5)))continue;
 if(!geometryIssue(rooms,[...objects,o])&&!layoutIssue(rooms,[...objects,o]))return o;
 }return null;}
function tryRoom(objects,rooms,name){for(const z of [4,-4,5,-5])for(const x of [6,-6,0,3,-3,5,-5,7,-7,2,-2])for(const doorSide of ['north','south','east','west'])for(const doorOffset of [0,-1,1]){
 const r={name,x,z,width:4,depth:4,doorSide,doorOffset};if(!geometryIssue([...rooms,r],objects)&&!layoutIssue([...rooms,r],objects))return r;
 }return null;}
function plan(db,input,officeId=DEFAULT_OFFICE_ID){
 const t=catalog.find(t=>t.id===input?.templateId);if(!t)throw fail(400,'Şablon bulunamadı.');const name=cleanName(input.name);
 const state={objects:db.prepare('SELECT * FROM objects WHERE office_id=? ORDER BY id').all(officeId),rooms:db.prepare('SELECT * FROM rooms WHERE office_id=? ORDER BY id').all(officeId),agents:db.prepare('SELECT * FROM agents WHERE office_id=? ORDER BY id').all(officeId),companies:companySnapshot(db,officeId)};
 if(state.companies.some(c=>c.name.toLocaleLowerCase('tr')===name.toLocaleLowerCase('tr')))throw fail(409,'Şirket adı kullanımda.');
 if(state.agents.length+t.team.length>12||state.rooms.length>=8||state.objects.length+t.team.length+1>40)throw fail(409,'Mevcut ofis kapasitesi yetersiz.');
 if(!state.objects.some(o=>o.type==='meeting'))throw fail(409,'Şirket kurulumu için mevcut ofise toplantı masası ekleyin.');
 const room=tryRoom(state.objects,state.rooms,name+' · '+t.room);if(!room)throw fail(409,'Yeni oda için boş alan bulunamadı.');
 const objects=[...state.objects],rooms=[...state.rooms,room],desks=[];
 const decor=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([dx,dz])=>({type:'plant',name:name+' · Bitki',x:room.x+dx,z:room.z+dz,rotation:0})).find(o=>!objects.some(a=>overlaps(furnitureRect(o),furnitureRect(a),.5))&&!layoutIssue(rooms,[...objects,o]));
 if(!decor)throw fail(409,'Oda için mobilya yerleşimi bulunamadı.');objects.push(decor);
 for(const member of t.team){const desk=tryDesk(objects,rooms,desks.length===0?room:null)||tryDesk(objects,rooms,null);if(!desk)throw fail(409,'Ajan masaları için yeterli güvenli alan yok.');desk.name=name+' · '+member.title;objects.push(desk);desks.push(desk);}
 const result={name,templateId:t.id,room,decor,desks,team:structuredClone(t.team),example:t.example};
 const fingerprint=createHash('sha256').update(JSON.stringify({officeId,state,result})).digest('hex');return {...result,fingerprint};
}
export function previewCompany(db,input,officeId=DEFAULT_OFFICE_ID){return plan(db,input,officeId);}
export function installCompany(db,input,providers,actor,officeId=DEFAULT_OFFICE_ID){
 if(typeof input?.fingerprint!=='string'||input.confirm!==true)throw fail(400,'Kurulum önizlemesi ve açık onay gerekli.');
 db.exec('BEGIN IMMEDIATE');try{
 const p=plan(db,input,officeId);if(p.fingerprint!==input.fingerprint)throw fail(409,'Ofis değişti. Yeni önizleme oluşturun.');
 const id=randomUUID();db.prepare('INSERT INTO companies(id,name,name_key,template_id,created,office_id) VALUES(?,?,?,?,?,?)').run(id,p.name,p.name.toLocaleLowerCase('tr'),p.templateId,Date.now(),officeId);
 saveRoom(db,p.room,undefined,officeId);saveObject(db,p.decor,undefined,officeId);const add=db.prepare('INSERT INTO company_members(company_id,agent_id,title,brief,position,office_id) VALUES(?,?,?,?,?,?)');
 for(let i=0;i<p.team.length;i++){const m=p.team[i],desk=saveObject(db,p.desks[i],undefined,officeId),agent=saveAgent(db,{name:p.name+' · '+m.title,role:m.role,department:m.department,provider:'demo',desk},undefined,providers,officeId);add.run(id,agent,m.title,m.brief,i,officeId);}
 db.prepare('INSERT INTO audit(actor,action,created,office_id) VALUES(?,?,?,?)').run(actor,'company.install:'+id,Date.now(),officeId);db.exec('COMMIT');return {id};
 }catch(e){db.exec('ROLLBACK');throw e;}
}
