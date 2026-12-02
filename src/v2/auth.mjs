import {randomBytes,scryptSync,timingSafeEqual,createHash,randomUUID} from 'node:crypto';
export const fail=(status,message)=>Object.assign(new Error(message),{status});
export function passwordHash(value){
 if(typeof value!=='string'||value.length<12||value.length>128)throw fail(400,'Parola 12–128 karakter olmalı.');
 const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(value,salt,64).toString('hex');
}
const validHash=value=>typeof value==='string'&&value.length===161&&/^[a-f0-9]{32}:[a-f0-9]{128}$/.test(value);
export function verifyPassword(value,encoded){
 if(typeof value!=='string'||value.length<12||value.length>128||!validHash(encoded))return false;
 const [salt,hash]=encoded.split(':');const actual=scryptSync(value,salt,64);return timingSafeEqual(actual,Buffer.from(hash,'hex'));
}
const digest=s=>createHash('sha256').update(s).digest('hex');
export function initialize(db,env){
 if(db.prepare('SELECT count(*) AS n FROM users').get().n)return;
 if(!env.SYNTAGMA_ADMIN_PASSWORD)throw Error('İlk kurulum: SYNTAGMA_ADMIN_PASSWORD ortam değişkenini belirleyin (en az 12 karakter).');
 db.prepare('INSERT INTO users VALUES(?,?,?,?)').run(randomUUID(),'admin',passwordHash(env.SYNTAGMA_ADMIN_PASSWORD),'ADMIN');
}
export function createAuth(db,{now=Date.now}={}){
 const attempts=new Map(),windowMs=60000,limit=8,unknown='unknown';const dummy=passwordHash(randomBytes(24).toString('hex'));
 function token(req){return /(?:^|;\s*)syntagma_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1];}
 function current(req){const t=token(req);if(!t)return null;return db.prepare('SELECT u.id,u.name,u.role FROM sessions s JOIN users u ON s.user_id=u.id WHERE s.id=? AND s.expires>?').get(digest(t),Date.now())||null;}
 function login(req,res,body){
  const name=typeof body?.name==='string'&&body.name.length>=1&&body.name.length<=60?body.name:null;
  const user=name===null?null:db.prepare('SELECT * FROM users WHERE name=?').get(name);
  const key=user?.id??unknown,clock=now();
  for(const [id,b] of attempts)if(clock<b.start||clock-b.start>=windowMs)attempts.delete(id);
  const prior=attempts.get(key);
  const bucket=!prior||clock<prior.start||clock-prior.start>=windowMs?{start:clock,count:0}:prior;
  if(bucket.count>=limit)throw fail(429,'Çok fazla giriş denemesi. Daha sonra tekrar deneyin.');
  const validRecord=validHash(user?.password);
  if(!verifyPassword(body?.password,validRecord?user.password:dummy)||!validRecord){bucket.count++;attempts.set(key,bucket);throw fail(401,'Kullanıcı adı veya parola hatalı.');}
  const old=token(req),t=randomBytes(32).toString('hex'),issued=now();
  db.exec('BEGIN');try{
   if(old)db.prepare('DELETE FROM sessions WHERE id=?').run(digest(old));
   db.prepare('DELETE FROM sessions WHERE expires<=?').run(issued);
   db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(t),user.id,issued+8*3600000);
   db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e;}
  attempts.delete(key);res.setHeader('Set-Cookie','syntagma_session='+t+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800');
  return {id:user.id,name:user.name,role:user.role};
 }
 function logout(req,res){const t=token(req);if(t)db.prepare('DELETE FROM sessions WHERE id=?').run(digest(t));res.setHeader('Set-Cookie','syntagma_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');}
 return {current,login,logout};
}
