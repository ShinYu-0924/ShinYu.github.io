'use strict';
window.PortfolioStore=(()=> {
 const NAME='shinyu-portfolio-studio-v2';
 let dbPromise;
 function db(){if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{const req=indexedDB.open(NAME,1);req.onupgradeneeded=()=>req.result.createObjectStore('drafts');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});return dbPromise}
 async function read(){const d=await db();return new Promise((res,rej)=>{let r=d.transaction('drafts','readonly').objectStore('drafts').get('current');r.onsuccess=()=>res(r.result||null);r.onerror=()=>rej(r.error)})}
 async function write(data){const d=await db();return new Promise((res,rej)=>{let t=d.transaction('drafts','readwrite');t.objectStore('drafts').put(data,'current');t.oncomplete=()=>res();t.onerror=()=>rej(t.error)})}
 async function clear(){const d=await db();return new Promise((res,rej)=>{let t=d.transaction('drafts','readwrite');t.objectStore('drafts').delete('current');t.oncomplete=()=>res();t.onerror=()=>rej(t.error)})}
 async function baseline(){let r=await fetch('portfolio-data.json',{cache:'no-store'});if(!r.ok)throw new Error('無法載入作品集資料：'+r.status);return r.json()}
 function clone(v){return JSON.parse(JSON.stringify(v))}
 function validate(v){
   if(!v||v.schema!==2||!v.profile||!Array.isArray(v.metrics)||!Array.isArray(v.works)||!Array.isArray(v.projects)||!Array.isArray(v.experience)||!Array.isArray(v.education)||!Array.isArray(v.videos))throw new Error('這不是適用於新版作品集的備份資料。');
   for(const k of ['works','projects','experience','education','videos','metrics'])if(v[k].length>500)throw new Error('資料超過可匯入筆數。');
   const defaults={title:'執行成果',subtitle:'111-115年度教育部教學實踐研究計畫北區基地計畫',caseTitle:'專案執行案例',note:'量化數據為北部區域基地整體執行成果。'};
   v.projectPage={...defaults,...(v.projectPage||{})};
   for(const k of Object.keys(defaults))if(typeof v.projectPage[k]!=='string')v.projectPage[k]=defaults[k];
   v.profile.affiliation??='國立臺北教育大學｜研究發展處綜合企劃組';
   if(!Array.isArray(v.profile.coreSkills))v.profile.coreSkills=['專案管理','跨校協調','數位行政','視覺設計'];
   v.metrics.forEach((m,i)=>{if(!['mint','blue'].includes(m.color))m.color=i%2?'blue':'mint'});
   return v;
 }
 const image=(v)=>typeof v==='string'&&(/^(portfolio-assets\/[a-zA-Z0-9_./-]+\.webp)$/.test(v)&&!v.includes('..')||/^data:image\/webp;base64,[a-zA-Z0-9+/=]+$/.test(v))?v:'';
 const safeLink=(s)=>{try{const u=new URL(s);return u.protocol==='https:'||u.protocol==='http:'?u.href:''}catch{return ''}};
 const id=()=>typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
 async function compress(file){if(!file||!file.type.startsWith('image/')||file.type==='image/svg+xml')throw new Error('請選擇 JPG、PNG 或 WebP 圖片。');if(file.size>30*1024*1024)throw new Error('單張圖片請小於 30 MB。');const obj=URL.createObjectURL(file);try{const im=await new Promise((res,rej)=>{let i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('無法讀取圖片'));i.src=obj});const scale=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*scale);c.height=Math.round(im.naturalHeight*scale);const ctx=c.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);const result=c.toDataURL('image/webp',.88);if(!result.startsWith('data:image/webp;'))throw new Error('瀏覽器不支援 WebP，請使用 Chrome 或 Edge。');return result}finally{URL.revokeObjectURL(obj)}}
 return {read,write,clear,baseline,clone,validate,image,safeLink,id,compress}
})();
