'use strict';
window.GitHubPublish=(()=>{
 const owner='shinyu-0924',repo='ShinYu.github.io',website='https://shinyu-0924.github.io/ShinYu.github.io/';
 const decoder=new TextDecoder(),encoder=new TextEncoder();
 const b64=arr=>{let s='';for(let i=0;i<arr.length;i+=32768)s+=String.fromCharCode(...arr.subarray(i,i+32768));return btoa(s)};
 const sha1=async bytes=>{
  const head=encoder.encode('blob '+bytes.length+'\0'),whole=new Uint8Array(head.length+bytes.length);
  whole.set(head);whole.set(bytes,head.length);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-1',whole))].map(b=>b.toString(16).padStart(2,'0')).join('');
 };
 const refPath=branch=>'/git/ref/heads/'+branch.split('/').map(encodeURIComponent).join('/');
 const pathsToVerify=['index.html','portfolio-data.json','portfolio.css','portfolio.js','portfolio-store.js'];
 function client(token){
  token=String(token||'').trim();if(!token)throw new Error('請輸入 GitHub 存取權杖。');
  const base='https://api.github.com/repos/'+owner+'/'+repo;
  const headers={'Accept':'application/vnd.github+json','Authorization':'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'};
  const scrub=s=>String(s||'').replaceAll(token,'[已隱藏權杖]').slice(0,350);
  return async function api(step,route,method='GET',payload){
   let r;try{r=await fetch(base+route,{method,headers,body:payload===undefined?undefined:JSON.stringify(payload),cache:'no-store',signal:AbortSignal.timeout(30000)})}catch{throw new Error(step+'：無法連線 GitHub 或連線逾時。請確認網路後再試。')}
   let j;try{j=await r.json()}catch{j={message:r.statusText}}
   if(!r.ok){
    const hint={401:'權杖無效、過期或已撤銷。',403:'GitHub 拒絕存取。請確認資源擁有者與指定儲存庫，Contents 為 Read and write、Pages 為 Read-only；提交時也須符合分支規則。',404:'找不到儲存庫、分支或 Pages；也可能是權杖未獲授權。',409:'分支狀態衝突。',422:'GitHub 無法接受此次提交，請確認分支規則或重新載入最新內容。'}[r.status]||'GitHub 回傳錯誤。';
    const required=r.headers?.get('x-accepted-github-permissions');const err=new Error(step+'：'+hint+'（HTTP '+r.status+'）'+scrub(j.message)+(required?'，端點可能需要權限：'+scrub(required):''));err.status=r.status;throw err;
   }
   return j;
  }
 }
 async function inspect({token,onProgress=()=>{}}){
  const api=client(token);
  onProgress('檢查儲存庫讀取與 Pages 權限…');
  const repoInfo=await api('讀取指定儲存庫','');
  if(String(repoInfo.full_name||'').toLowerCase()!==(owner+'/'+repo).toLowerCase())throw new Error('儲存庫身分不符，請停止發佈。');
  if(repoInfo.permissions?.push===false)throw new Error('目前授權帳戶沒有此儲存庫的寫入權限。');
  const page=await api('讀取 Pages 發佈設定（需 Pages: Read-only）','/pages');
  if(page.build_type==='workflow'||!page.source?.branch)throw new Error('此儲存庫目前使用 GitHub Actions 或未設定分支來源。請到 Settings → Pages 確認部署方式；本編輯器僅能自動發佈至分支模式，不會變更 Actions 或 Pages 設定。');
  if(!['/','/docs'].includes(page.source.path))throw new Error('無法辨識 Pages 發佈資料夾。請在 GitHub 設定核對。');
  const branch=page.source.branch,folder=page.source.path==='/docs'?'docs':'';
  const ref=await api('讀取實際發佈分支',refPath(branch));
  let build=null;try{build=await api('讀取最近 Pages 建置','/pages/builds/latest')}catch{}
  return {branch,folder,head:ref.object.sha,website:page.html_url||website,pagesStatus:page.status||'',buildStatus:build?.status||'',buildCommit:build?.commit||'',buildError:build?.error?.message||'',accountPush:repoInfo.permissions?.push===true};
 }
 async function verifyPublished(result){
  const checks=Object.entries(result?.expected||{});if(!checks.length)return {state:'unknown',detail:'沒有可比對的提交資料，請先發佈或查看 GitHub Actions。'};
  let origin;try{origin=new URL(result.website||website);if(origin.protocol!=='https:'||origin.username||origin.password)throw 0;if(!origin.pathname.endsWith('/'))origin.pathname+='/';}catch{return {state:'unknown',detail:'公開網址無效。'}}
  const stamp=Date.now();const states=await Promise.all(checks.map(async([path,hash])=>{try{const u=new URL(path,origin);u.searchParams.set('portfolio_verify',stamp);const r=await fetch(u.href,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});if(r.status===404)return 'different';if(!r.ok)return 'unknown';return (await sha1(new Uint8Array(await r.arrayBuffer())))===hash?'match':'different'}catch{return 'unknown'}}));
  if(states.every(x=>x==='match'))return {state:'live',detail:'公開網站的首頁、資料、CSS 與主要 JS 均與此次提交一致。'};
  if(states.includes('different'))return {state:'pending',detail:'公開網站仍有檔案尚未更新，可能正在建置或部署失敗。請查看 Actions，完成後重新檢查。'};
  return {state:'unknown',detail:'瀏覽器無法跨網域讀取公開網站，無法證實上架結果。請至 GitHub Actions 確認建置，並手動開啟公開網址。'};
 }
 async function publish({data,branch,folder='',token,onProgress=()=>{}}){
  // Recheck the current Pages source immediately before any writes.
  const info=await inspect({token,onProgress});
  if(info.branch!==branch||info.folder!==folder)throw new Error('發佈來源不符：GitHub Pages 實際使用 '+info.branch+' /'+info.folder+'。請先按「檢查並套用 Pages 設定」，確認後再發佈。未寫入任何檔案。');
  const api=client(token),pref=folder?folder+'/':'',head=info.head;
  const commit=await api('讀取最新提交','/git/commits/'+head);
  const existing=await api('讀取網站檔案清單','/git/trees/'+commit.tree.sha+'?recursive=1');
  const old=new Map((existing.tree||[]).filter(e=>e.type==='blob').map(e=>[e.path,e.sha]));
  onProgress('準備完整網站資料…');
  const entries=await SiteExport.collect(data,onProgress),expected={};
  for(const path of pathsToVerify)if(entries.has(path))expected[path]=await sha1(entries.get(path));
  const changes=[];let done=0;
  for(const [path,bytes] of entries){
   const target=pref+path;
   let same=false;try{same=old.get(target)===await sha1(bytes)}catch{}
   if(!same){
    if(path.endsWith('.webp')){
      const blob=await api('上傳圖片 '+path,'/git/blobs','POST',{content:b64(bytes),encoding:'base64'});
      changes.push({path:target,mode:'100644',type:'blob',sha:blob.sha});
    }else changes.push({path:target,mode:'100644',type:'blob',content:decoder.decode(bytes)});
   }
   onProgress('比較及準備檔案 '+(++done)+' / '+entries.size+'…');
  }
  let sha=head;
  if(changes.length){
   onProgress('建立網站更新提交…');
   const tree=await api('建立 Git 檔案樹','/git/trees','POST',{base_tree:commit.tree.sha,tree:changes});
   const next=await api('建立提交','/git/commits','POST',{message:'Update ShinYu portfolio website',tree:tree.sha,parents:[head]});
   onProgress('更新指定分支並確認提交…');
   const updated=await api('更新分支','/git/refs/heads/'+branch.split('/').map(encodeURIComponent).join('/'),'PATCH',{sha:next.sha,force:false});
   if(updated.object?.sha!==next.sha)throw new Error('GitHub 回覆的分支版本與此次提交不符，請到儲存庫確認提交紀錄。');
   sha=next.sha;
  }
  const result={unchanged:!changes.length,website:info.website,branch,folder,sha,commitUrl:'https://github.com/'+owner+'/'+repo+'/commit/'+sha,count:changes.length,expected};
  onProgress('GitHub 提交已確認，正在比對公開網站…');
  result.verification=await verifyPublished(result);
  return result;
 }
 return {inspect,publish,verifyPublished,owner,repo,website}
})();
