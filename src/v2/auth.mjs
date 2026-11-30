import {randomBytes,scryptSync,timingSafeEqual,createHash,randomUUID} from 'node:crypto';
export const fail=(status,message)=>Object.assign(new Error(message),{status});
export function passwordHash(value){
 if(typeof value!=='string'||value.length<12||value.length>128)throw fail(400,'Parola 12–128 karakter olmalı.');
 const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(value,salt,64).toString('hex');
}
export function verifyPassword(value,encoded){
 if(typeof value!=='string'||value.length>128)return false;
 const [salt,hash]=encoded.split(':');const actual=scryptSync(value,salt,64);return timingSafeEqual(actual,Buffer.from(hash,'hex'));
}
const digest=s=>createHash('sha256').update(s).digest('hex');
export function initialize(db,env){
 if(db.prepare('SELECT count(*) AS n FROM users').get().n)return;
 if(!env.SYNTAGMA_ADMIN_PASSWORD)throw Error('İlk kurulum: SYNTAGMA_ADMIN_PASSWORD ortam değişkenini belirleyin (en az 12 karakter).');
 db.prepare('INSERT INTO users VALUES(?,?,?,?)').run(randomUUID(),'admin',passwordHash(env.SYNTAGMA_ADMIN_PASSWORD),'ADMIN');
}
export function createAuth(db){
 let failures=0,windowStart=0;const dummy=passwordHash(randomBytes(24).toString('hex'));
 function token(req){return /(?:^|;\s*)syntagma_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1];}
 function current(req){const t=token(req);if(!t)return null;return db.prepare('SELECT u.id,u.name,u.role FROM sessions s JOIN users u ON s.user_id=u.id WHERE s.id=? AND s.expires>?').get(digest(t),Date.now())||null;}
 function login(req,res,body){
  if(Date.now()-windowStart>60000){windowStart=Date.now();failures=0;}
  if(failures>=8)throw fail(429,'Çok fazla giriş denemesi. Daha sonra tekrar deneyin.');
  const name=typeof body?.name==='string'?body.name.slice(0,80):'';
  const user=db.prepare('SELECT * FROM users WHERE name=?').get(name);
  if(!verifyPassword(body?.password,user?.password||dummy)||!user){failures++;throw fail(401,'Kullanıcı adı veya parola hatalı.');}
  failures=0;const old=token(req);if(old)db.prepare('DELETE FROM sessions WHERE id=?').run(digest(old));
  db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());
  const t=randomBytes(32).toString('hex');db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(t),user.id,Date.now()+8*3600000);
  res.setHeader('Set-Cookie','syntagma_session='+t+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800');
  return {id:user.id,name:user.name,role:user.role};
 }
 function logout(req,res){const t=token(req);if(t)db.prepare('DELETE FROM sessions WHERE id=?').run(digest(t));res.setHeader('Set-Cookie','syntagma_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');}
 return {current,login,logout};
}
