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
   // Missing fields in earlier backups are filled without removing old work, images or timeline data.
   const contactDefaults={title:'保持聯繫',intro:'歡迎交流高等教育行政、專案管理與視覺設計。',email:v.profile.email||'dushinyu@gmail.com',phone:'',location:'',showEmail:true,links:[]};
   v.contact={...contactDefaults,...(v.contact||{})};
   if(!Array.isArray(v.contact.links))v.contact.links=[];
   const defaultThemes={
    h:{background:'#101D22',ink:'#F0F7F5',muted:'#C0D6D3',accent:'#A6DFCB',second:'#A4CCE7',card:'#17272C',coverBg:'#101D22',coverBrush:'#A6DFCB',coverInk:'#FFFFFF',radius:14,columns:3,cases:'editorial',coverMode:'original'},
    b:{background:'#121C2C',ink:'#EEF5F7',muted:'#B6C5D3',accent:'#B5E8D0',second:'#A4CCE7',card:'#1B2A3D',coverBg:'#121C2C',coverBrush:'#B5E8D0',coverInk:'#FFFFFF',radius:20,columns:3,cases:'cards',coverMode:'original'},
    c:{background:'#F8F5EE',ink:'#2D2B2A',muted:'#635852',accent:'#9B5744',second:'#E5D7C5',card:'#FFFFFF',coverBg:'#F8F5EE',coverBrush:'#9B5744',coverInk:'#2D2B2A',radius:6,columns:2,cases:'editorial',coverMode:'themed'}
   };
   const chosen=['h','b','c'].includes(v.theme?.preset)?v.theme.preset:'h';
   v.theme={...defaultThemes[chosen],...(v.theme||{}),preset:chosen};
   for(const k of ['background','ink','muted','accent','second','card','coverBg','coverBrush','coverInk'])if(!/^#[0-9a-fA-F]{6}$/.test(String(v.theme[k])))v.theme[k]=defaultThemes[chosen][k];
   if(!['original','themed','photo'].includes(v.theme.coverMode))v.theme.coverMode=defaultThemes[chosen].coverMode;
   if(!['editorial','cards','list'].includes(v.theme.cases))v.theme.cases=defaultThemes[chosen].cases;
   if(![2,3,4].includes(Number(v.theme.columns)))v.theme.columns=3;
   v.theme.radius=Math.min(32,Math.max(0,Number(v.theme.radius)||0));
   if(typeof v.theme.coverImageData!=='string')v.theme.coverImageData='';

   if(!['right-stack','right-grid','bottom-grid'].includes(v.profile.aboutLayout))v.profile.aboutLayout='right-stack';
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
