'use strict';
window.SiteExport=(()=>{
 const encoder=new TextEncoder();
 const text=s=>encoder.encode(s);
 const table=new Uint32Array(256);
 for(let n=0;n<256;n++){let c=n;for(let j=0;j<8;j++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);table[n]=c>>>0}
 function crc32(bytes){let c=0xffffffff;for(let i=0;i<bytes.length;i++)c=table[(c^bytes[i])&255]^(c>>>8);return(c^0xffffffff)>>>0}
 function fromBase64(b64){const bin=atob(b64),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return a}
 // ZIP32 with stored entries: existing WebP images are already compressed.
 function zip(entries){
  const local=[],central=[];let offset=0,dirSize=0;
  const now=new Date(),year=Math.min(2107,Math.max(1980,now.getFullYear()));
  const dosDate=((year-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate(),dosTime=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1);
  if(entries.size>65535)throw new Error('網站檔案數量超過 ZIP 容量限制。');
  for(const [path,bytes] of entries){
   const name=text(path),size=bytes.byteLength,crc=crc32(bytes);
   if(size>0xffffffff||name.length>65535||offset+size+30+name.length>0xffffffff)throw new Error('網站檔案過大，請減少圖片後重新下載。');
   const lh=new Uint8Array(30),l=new DataView(lh.buffer);
   l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x0800,true);l.setUint16(10,dosTime,true);l.setUint16(12,dosDate,true);l.setUint32(14,crc,true);l.setUint32(18,size,true);l.setUint32(22,size,true);l.setUint16(26,name.length,true);
   local.push(lh,name,bytes);
   const ch=new Uint8Array(46),c=new DataView(ch.buffer);
   c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(12,dosTime,true);c.setUint16(14,dosDate,true);c.setUint32(16,crc,true);c.setUint32(20,size,true);c.setUint32(24,size,true);c.setUint16(28,name.length,true);c.setUint32(42,offset,true);
   central.push(ch,name);offset+=30+name.length+size;dirSize+=46+name.length;
  }
  if(offset+dirSize+22>0xffffffff)throw new Error('網站壓縮檔超過 ZIP 容量限制。');
  const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,entries.size,true);e.setUint16(10,entries.size,true);e.setUint32(12,dirSize,true);e.setUint32(16,offset,true);
  return new Blob([...local,...central,end],{type:'application/zip'});
 }
 const scripts=['index.html','portfolio.css','portfolio.js','portfolio-store.js','admin.html','admin.css','admin.js','site-export.js','github-publish.js','cloud-drafts.js'];
 const validAsset=p=>typeof p==='string'&&/^portfolio-assets\/[a-zA-Z0-9_./-]+\.webp$/.test(p)&&!p.includes('..');
 // Convert draft images into real image files, so index.html works after upload.
 function prepare(source){
  const data=PortfolioStore.validate(PortfolioStore.clone(source)),images=new Map();
  function extract(obj,dataKey,pathKey,id){
   if(!obj[dataKey])return null;
   const img=PortfolioStore.image(obj[dataKey]);
   if(!img.startsWith('data:image/webp;base64,'))throw new Error('草稿圖片格式異常，請重新上傳圖片。');
   let path=obj[pathKey];
   if(!/^portfolio-assets\/uploads\/[a-zA-Z0-9_-]+\.webp$/.test(path||''))path='portfolio-assets/uploads/'+String(id||'photo').replace(/[^a-zA-Z0-9_-]/g,'-')+'-'+PortfolioStore.id()+'.webp';
   const bytes=fromBase64(img.split(',')[1]);
   // A stale imported draft may repeat file paths; never overwrite distinct images.
   if(images.has(path)){path='portfolio-assets/uploads/'+PortfolioStore.id()+'.webp'}
   images.set(path,bytes);obj[pathKey]=path;delete obj[dataKey];return path;
  }
  extract(data.profile,'portraitData','photo','portrait');
  if(data.theme)extract(data.theme,'coverImageData','coverImage','cover');
  for(const list of [data.works,data.projects])for(const w of list){const path=extract(w,'imageData','image',w.id);if(path)w.thumbnail=path}
  return {data,images}
 }
 async function collect(source,onProgress=()=>{}){
  const {data,images}=prepare(source),entries=new Map();
  const res=await fetch('studio-manifest.json',{cache:'no-store'});if(!res.ok)throw new Error('無法讀取網站安裝清單。');
  const manifest=await res.json();
  const baseAssets=(manifest.files||[]).filter(p=>validAsset(p)&&!p.startsWith('portfolio-assets/uploads/'));
  const references=new Set([...baseAssets,'portfolio-assets/original-cover.webp','portfolio-assets/brush-alpha.webp']);
  function reference(p){if(validAsset(p))references.add(p)}
  reference(data.profile.photo);
  for(const list of [data.works,data.projects])for(const w of list){reference(w.image);reference(w.thumbnail)}
  const paths=[...new Set([...scripts,...references])];
  const total=paths.length;let done=0;
  for(const path of paths){
   if(images.has(path))entries.set(path,images.get(path));
   else {
    let r;try{r=await fetch(path,{cache:'no-store'})}catch{throw new Error('無法下載網站檔案：'+path+'。請確認網路與圖片來源。')}
    if(!r.ok)throw new Error('找不到網站檔案：'+path+'。請先在作品或個人資料中重新上傳缺少的圖片。');
    if(path.endsWith('.webp')&&(r.headers.get('content-type')||'').includes('text/html'))throw new Error('圖片檔案無法讀取：'+path+'。請重新上傳。');
    entries.set(path,new Uint8Array(await r.arrayBuffer()))
   }
   onProgress('正在準備網站檔案 '+(++done)+' / '+total+'…');
  }
  for(const [path,bytes] of images)entries.set(path,bytes);
  entries.set('portfolio-data.json',text(JSON.stringify(data,null,2)+'\n'));
  entries.set('.nojekyll',new Uint8Array());
  entries.set('studio-manifest.json',text(JSON.stringify({version:5,files:[...entries.keys(),'studio-manifest.json'].sort()},null,2)+'\n'));
  return entries
 }
 async function create(source,onProgress=()=>{}){
  const entries=await collect(source,onProgress);
  onProgress('正在建立完整 ZIP…');
  return {blob:zip(entries),count:entries.size}
 }
 return {create,collect,prepare,zip}
})();
