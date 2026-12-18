'use strict';
window.GitHubPublish=(()=>{
 const owner='shinyu-0924',repo='ShinYu.github.io';
 const decoder=new TextDecoder(),encoder=new TextEncoder();
 const b64=arr=>{let s='';for(let i=0;i<arr.length;i+=32768)s+=String.fromCharCode(...arr.subarray(i,i+32768));return btoa(s)};
 const sha1=async bytes=>{
  const head=encoder.encode('blob '+bytes.length+'\0'),whole=new Uint8Array(head.length+bytes.length);
  whole.set(head);whole.set(bytes,head.length);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-1',whole))].map(b=>b.toString(16).padStart(2,'0')).join('');
 };
 async function publish({data,branch='master',folder='',token,onProgress=()=>{}}){
  token=String(token||'').trim();branch=String(branch||'').trim();
  if(!token)throw new Error('請輸入 GitHub 存取權杖。');
  if(!branch||branch.includes('..')||!/^[-\w./]+$/.test(branch))throw new Error('請確認 GitHub 分支名稱。');
  if(!['','docs'].includes(folder))throw new Error('發佈資料夾無效。');
  const pref=folder?folder+'/':'',base='https://api.github.com/repos/'+owner+'/'+repo;
  const headers={'Accept':'application/vnd.github+json','Authorization':'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'};
  const scrub=s=>String(s||'').replaceAll(token,'[已隱藏權杖]').slice(0,350);
  async function api(step,route,method='GET',payload){
   let r;try{r=await fetch(base+route,{method,headers,body:payload?JSON.stringify(payload):undefined,cache:'no-store'})}catch{throw new Error(step+'：無法連線 GitHub，請確認網路連線。')}
   let j;try{j=await r.json()}catch{j={message:r.statusText}}
   if(!r.ok){
    let hint={401:'權杖無效、過期或已撤銷。',403:'GitHub 拒絕存取，請確認權杖擁有者為 shinyu-0924、選取 ShinYu.github.io，Contents 設為 Read and write。若權限正確，請確認分支規則。',404:'找不到儲存庫或分支，或權杖未獲授權。',409:'分支狀態衝突。',422:'GitHub 無法接受此次提交，請確認分支規則或重新載入最新內容。'}[r.status]||'GitHub 回傳錯誤。';
    const required=r.headers?.get('x-accepted-github-permissions');throw new Error(step+'：'+hint+'（HTTP '+r.status+'）'+scrub(j.message)+(required?'，端點可能需要權限：'+scrub(required):''));
   }
   return j;
  }
  onProgress('確認 GitHub 儲存庫與分支…');
  const refPath='/git/ref/heads/'+branch.split('/').map(encodeURIComponent).join('/');
  const ref=await api('讀取分支',refPath),head=ref.object.sha;
  const commit=await api('讀取最新提交','/git/commits/'+head);
  const existing=await api('讀取網站檔案清單','/git/trees/'+commit.tree.sha+'?recursive=1');
  const old=new Map((existing.tree||[]).filter(e=>e.type==='blob').map(e=>[e.path,e.sha]));
  onProgress('準備完整網站資料…');
  const entries=await SiteExport.collect(data,onProgress);
  const changes=[];let done=0;
  for(const [path,bytes] of entries){
   const target=pref+path;
   // Hash only for skipping unchanged Git blobs, not for security/authentication.
   let same=false;try{same=old.get(target)===await sha1(bytes)}catch{}
   if(!same){
    if(path.endsWith('.webp')){
      const blob=await api('上傳圖片 '+path,'/git/blobs','POST',{content:b64(bytes),encoding:'base64'});
      changes.push({path:target,mode:'100644',type:'blob',sha:blob.sha});
    }else changes.push({path:target,mode:'100644',type:'blob',content:decoder.decode(bytes)});
   }
   onProgress('比較及準備檔案 '+(++done)+' / '+entries.size+'…');
  }
  const website='https://shinyu-0924.github.io/ShinYu.github.io/';
  if(!changes.length)return {unchanged:true,website,commitUrl:'https://github.com/'+owner+'/'+repo+'/commit/'+head,count:0};
  onProgress('建立網站更新提交…');
  const tree=await api('建立 Git 檔案樹','/git/trees','POST',{base_tree:commit.tree.sha,tree:changes});
  const next=await api('建立提交','/git/commits','POST',{message:'Update ShinYu portfolio website',tree:tree.sha,parents:[head]});
  onProgress('更新指定分支…');
  await api('更新分支','/git/refs/heads/'+branch.split('/').map(encodeURIComponent).join('/'),'PATCH',{sha:next.sha,force:false});
  return {unchanged:false,website,commitUrl:'https://github.com/'+owner+'/'+repo+'/commit/'+next.sha,count:changes.length};
 }
 return {publish,owner,repo}
})();
