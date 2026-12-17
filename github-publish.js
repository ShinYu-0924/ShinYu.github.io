'use strict';
window.GitHubPublish=(()=>{
const owner='shinyu-0924',repo='ShinYu.github.io';
const toBase64=buf=>{const arr=new Uint8Array(buf);let s='';for(let i=0;i<arr.length;i+=32768)s+=String.fromCharCode(...arr.subarray(i,i+32768));return btoa(s)};
function prepare(d){
 const data=PortfolioStore.clone(d),images=new Map();
 function asset(o,field,pathField,id){
  if(!o[field])return;
  const value=PortfolioStore.image(o[field]);if(!value.startsWith('data:image/webp;base64,'))throw new Error('圖片格式異常，請重新選擇圖片。');
  let path=o[pathField];
  if(!/^portfolio-assets\/uploads\/[A-Za-z0-9_-]+\.webp$/.test(path||''))path='portfolio-assets/uploads/'+id.replace(/[^a-zA-Z0-9_-]/g,'-')+'-'+PortfolioStore.id()+'.webp';
  images.set(path,value.split(',')[1]);o[pathField]=path;delete o[field];return path;
 }
 asset(data.profile,'portraitData','photo','portrait');
 for(const list of [data.works,data.projects])for(const w of list){const path=asset(w,'imageData','image',w.id);if(path)w.thumbnail=path}
 return {data,images};
}
 async function publish({data,branch='master',folder='',install=false,token,onProgress=()=>{}}){
 if(!token.trim())throw new Error('請輸入本次發佈的 GitHub 權杖。');
 if(!branch||branch.includes('..')||!/^[-\w./]+$/.test(branch))throw new Error('請確認 GitHub 分支名稱。');
 if(!['','docs'].includes(folder))throw new Error('發佈資料夾無效。');
 const base='https://api.github.com/repos/'+owner+'/'+repo;
 const headers={'Accept':'application/vnd.github+json','Authorization':'Bearer '+token.trim(),'X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'};
 async function api(path,method='GET',payload,allow404=false){
  const r=await fetch(base+path,{method,headers,body:payload?JSON.stringify(payload):undefined,cache:'no-store'});
  if(r.status===404&&allow404)return null;
  let j;try{j=await r.json()}catch{j={message:r.statusText}}
  if(!r.ok){let explanation={401:'權杖無效或過期，請重新建立。',403:'GitHub 拒絕寫入。請確認權杖限於此儲存庫，Contents 為 Read and write，且分支允許提交。',404:'找不到指定儲存庫、分支，或權杖未獲授權。',409:'分支狀態衝突，請稍後重試。',422:'GitHub 無法接受這次提交，請檢查分支規則與資料。'}[r.status]||'GitHub API 回傳錯誤 '+r.status;throw new Error(explanation+'（HTTP '+r.status+'） '+(j.message||''))}
  return j;
 }
 const pref=folder?folder+'/':'';
 const refPath='/git/ref/heads/'+branch.split('/').map(encodeURIComponent).join('/');
 onProgress('正在確認儲存庫與分支…');
 const ref=await api(refPath),head=ref.object.sha,commit=await api('/git/commits/'+head);
 if(!install){
  const marker=await api('/contents/'+pref+'studio-manifest.json?ref='+encodeURIComponent(branch),'GET',undefined,true);
  if(!marker)throw new Error('尚未在所選分支與資料夾安裝新版作品集。請選擇「首次安裝／全站更新」後再發佈。');
  let remoteVersion=0;
  try{remoteVersion=JSON.parse(atob(marker.content.replace(/\s/g,''))).version||0}catch{}
  if(remoteVersion<3)throw new Error('GitHub 網站仍為舊版版型。請先勾選「首次安裝／全站更新」，才能套用新版執行成果頁及管理功能。');
 }
 const {data:clean,images}=prepare(data);
 const entries=[];const addText=(path,content)=>entries.push({path:pref+path,mode:'100644',type:'blob',content});
 const addBinary=async(path,content)=>{const blob=await api('/git/blobs','POST',{content,encoding:'base64'});entries.push({path:pref+path,mode:'100644',type:'blob',sha:blob.sha})};
 if(install){
   onProgress('正在準備新版網站檔案…');
   let manifest=await fetch('studio-manifest.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('無法下載安裝清單');return r.json()});
   let files=manifest.files.filter(f=>f!=='portfolio-data.json');
   for(let i=0;i<files.length;i++){
    const f=files[i];if(!/^[\w./-]+$/.test(f)||f.includes('..'))throw new Error('安裝清單中的路徑不正確');
    const result=await fetch(f);if(!result.ok)throw new Error('無法讀取安裝檔案：'+f);
    if(f.endsWith('.webp'))await addBinary(f,toBase64(await result.arrayBuffer()));else addText(f,await result.text());
    onProgress('正在準備安裝檔案 '+(i+1)+' / '+files.length+'…');
   }
 }
 let count=0;
 for(const [path,content] of images){await addBinary(path,content);onProgress('正在上傳新增作品圖片 '+(++count)+' / '+images.size+'…')}
 addText('portfolio-data.json',JSON.stringify(clean,null,2)+'\n');
 onProgress('建立同一筆 GitHub 提交，保留原本未變更檔案…');
 const tree=await api('/git/trees','POST',{base_tree:commit.tree.sha,tree:entries});
 const next=await api('/git/commits','POST',{message:install?'Install ShinYu portfolio studio':'Update ShinYu portfolio content',tree:tree.sha,parents:[head]});
 // Do not force updates; remote concurrent changes must fail rather than be overwritten.
 await api('/git/refs/heads/'+branch.split('/').map(encodeURIComponent).join('/'),'PATCH',{sha:next.sha,force:false});
 onProgress('GitHub 提交成功。Pages 網站將依目前發佈設定重新部署。');
 return {sha:next.sha,commitUrl:'https://github.com/'+owner+'/'+repo+'/commit/'+next.sha,clean,website:'https://shinyu-0924.github.io/ShinYu.github.io/'};
 }
 return {publish,prepare,owner,repo};
})();
