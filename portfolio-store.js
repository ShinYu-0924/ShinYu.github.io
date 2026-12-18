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
 const THEMES={
  h:{preset:'h',background:'#101D22',text:'#F5FAF9',accent:'#A6DFCB',secondary:'#A4CCE7',surface:'#101D22',radius:14,columns:4,cases:'lines',cover:'original',spacing:'balanced'},
  b:{preset:'b',background:'#121C2C',text:'#EEF5F7',accent:'#B5E8D0',secondary:'#A4CCE7',surface:'#1B2A3D',radius:18,columns:4,cases:'cards',cover:'original',spacing:'balanced'},
  c:{preset:'c',background:'#F8F5EE',text:'#2D2B2A',accent:'#9B5744',secondary:'#E5D7C5',surface:'#FCFAF4',radius:2,columns:3,cases:'lines',cover:'brush',spacing:'airy'}
 };
 const CONTACT={title:'保持聯繫',intro:'歡迎交流高等教育行政、專案管理與數位設計。',emailLabel:'電子郵件聯繫',showEmail:true,displayEmail:false,phone:'',location:'',links:[]};
 const hex=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
 function themeDefaults(preset='h'){return clone(THEMES[preset]||THEMES.h)}
 function normalizeTheme(raw){
  const source=raw&&typeof raw==='object'?raw:{};
  const preset=Object.hasOwn(THEMES,source.preset)?source.preset:'h',base=themeDefaults(preset);
  for(const key of ['background','text','accent','secondary','surface'])if(hex(source[key]))base[key]=source[key].toUpperCase();
  for(const [k,values] of Object.entries({radius:[0,2,8,14,18,24],columns:[2,3,4],cases:['lines','cards','list'],cover:['original','brush','theme'],spacing:['compact','balanced','airy']}))if(values.includes(source[k]))base[k]=source[k];
  if(preset==='c'&&base.cover==='original')base.cover='brush';
  return base
 }
 function luminance(color){const c=color.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]}
 function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
 function onColor(color){return contrast(color,'#101D22')>=4.5?'#101D22':contrast(color,'#FFFFFF')>=4.5?'#FFFFFF':'#000000'}
 function normalizeContact(raw){const out={...CONTACT,...(raw&&typeof raw==='object'?raw:{})};
  for(const k of ['title','intro','emailLabel','phone','location'])if(typeof out[k]!=='string')out[k]=CONTACT[k];
  for(const k of ['showEmail','displayEmail'])out[k]=typeof out[k]==='boolean'?out[k]:CONTACT[k];
  out.links=Array.isArray(out.links)?out.links.filter(l=>l&&typeof l.label==='string'&&l.label.trim()&&safeLink(l.url)).slice(0,5).map(l=>({label:l.label.trim(),url:safeLink(l.url)})):[];
  return out
 }
 function validate(v){
   if(!v||v.schema!==2||!v.profile||!Array.isArray(v.metrics)||!Array.isArray(v.works)||!Array.isArray(v.projects)||!Array.isArray(v.experience)||!Array.isArray(v.education)||!Array.isArray(v.videos))throw new Error('這不是適用於新版作品集的備份資料。');
   for(const k of ['works','projects','experience','education','videos','metrics'])if(v[k].length>500)throw new Error('資料超過可匯入筆數。');
   const defaults={title:'執行成果',subtitle:'111-115年度教育部教學實踐研究計畫北區基地計畫',caseTitle:'專案執行案例',note:'量化數據為北部區域基地整體執行成果。'};
   v.projectPage={...defaults,...(v.projectPage||{})};
   for(const k of Object.keys(defaults))if(typeof v.projectPage[k]!=='string')v.projectPage[k]=defaults[k];
   v.theme=normalizeTheme(v.theme);v.contact=normalizeContact(v.contact);
   for(const key of ['skills','certificates'])if(!Array.isArray(v.profile[key]))v.profile[key]=[];
   v.profile.affiliation??='國立臺北教育大學｜研究發展處綜合企劃組';
   if(!Array.isArray(v.profile.coreSkills))v.profile.coreSkills=['專案管理','跨校協調','數位行政','視覺設計'];
   v.metrics.forEach((m,i)=>{if(!['mint','blue'].includes(m.color))m.color=i%2?'blue':'mint'});
   return v;
 }
 const legacyExperience={"教學實踐研究計畫北部區域基地專責執行窗口，負責計畫書撰擬、成果報告、教師支持、跨校社群及活動行政。": "擔任教育部教學實踐研究計畫北部區域基地專責執行窗口\n撰擬年度計畫書、彙整成果報告與控管執行進度\n規劃教師專業成長活動、辦理跨校合作與個別諮詢媒合\n管理跨校教師社群徵件、外部審查及經費核銷\n協辦全國性學門成果交流會，協調人力與行政支援\n維護網站、製作宣傳文宣並支援校級及處級評鑑", "中央及地方政府就業相關專案規劃、量化研究、測驗編制、品質控管與成果分析。": "規劃及執行中央與地方政府就業相關專案\n辦理量化研究、測驗編制與成果分析\n控管專案進度與品質，協調跨單位合作", "遊戲企劃、跨團隊合作與品質測試。": "遊戲企劃與包裝構想撰寫\n與美術、程式等團隊跨部門溝通協作\n執行品質測試（QA），回報漏洞與錯誤"};
 function experienceLines(value){const raw=String(value??"");return (legacyExperience[raw]||raw).split(/\r?\n|[；;]|(?<=。)(?=\S)/).map(x=>x.trim().replace(/^(?:[•●▪・]|[-*]\s|\d+[.、)）]\s*)\s*/,"").trim()).filter(Boolean)}
 const image=(v)=>typeof v==='string'&&(/^(portfolio-assets\/[a-zA-Z0-9_./-]+\.webp)$/.test(v)&&!v.includes('..')||/^data:image\/webp;base64,[a-zA-Z0-9+/=]+$/.test(v))?v:'';
 const safeLink=(s)=>{try{const u=new URL(s);return u.protocol==='https:'||u.protocol==='http:'?u.href:''}catch{return ''}};
 const id=()=>typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
 async function compress(file){if(!file||!file.type.startsWith('image/')||file.type==='image/svg+xml')throw new Error('請選擇 JPG、PNG 或 WebP 圖片。');if(file.size>30*1024*1024)throw new Error('單張圖片請小於 30 MB。');const obj=URL.createObjectURL(file);try{const im=await new Promise((res,rej)=>{let i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('無法讀取圖片'));i.src=obj});const scale=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*scale);c.height=Math.round(im.naturalHeight*scale);const ctx=c.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);const result=c.toDataURL('image/webp',.88);if(!result.startsWith('data:image/webp;'))throw new Error('瀏覽器不支援 WebP，請使用 Chrome 或 Edge。');return result}finally{URL.revokeObjectURL(obj)}}
 return {read,write,clear,baseline,clone,validate,image,safeLink,id,compress,experienceLines,themeDefaults,normalizeTheme,normalizeContact,contrast,onColor}
})();
