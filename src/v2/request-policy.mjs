import {fail} from './auth.mjs';
// Local HTTP boundary; does not replace authentication or server-side roles.
export function validateLocalRequest(headers,port){
 const hosts=['127.0.0.1:'+port,'localhost:'+port];
 if(!hosts.includes(headers.host)||headers.origin!==undefined&&headers.origin!=='http://'+headers.host||headers['sec-fetch-site']==='cross-site')throw fail(403,'Yerel kaynak gerekli.');
}
export function validateJsonRequest(headers){
 const type=headers['content-type'];
 if(typeof type!=='string'||type.split(';')[0].trim().toLowerCase()!=='application/json'||headers['x-syntagma-request']!=='1')throw fail(403,'JSON ve CSRF başlığı gerekli.');
}
