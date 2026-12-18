/* ShinYu Cloud Drafts v1.0 — private GitHub repository, opt-in cloud backup.
 * Token lives in memory only; no unapproved upload and no silent overwrites.
 */
'use strict';
(()=>{
  const S=window.PortfolioStore;
  if(!S||!window.indexedDB||!window.crypto){console.warn('Cloud drafts: dependencies unavailable');return;}
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const storeWrite=S.write.bind(S);
  const draftPath='.studio/portfolio-draft.json';
  let token='', owner='shinyu-0924', repo='ShinYu-Portfolio-Drafts', branch='main';
  let remoteSha=null, verified=false, auto=false, working=false, timer=null, pending=false;
  const $=s=>document.querySelector(s);
  const apiBase=()=>`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const headers=()=>({'Accept':'application/vnd.github+json','Authorization':'Bearer '+token});
  function status(msg,isError=false){const e=$('#shinyu-cloud-status');if(e){e.textContent=msg;e.style.color=isError?'#B43737':'#1E7464';}const badge=$('#shinyu-cloud-chip');if(badge)badge.textContent=msg;}
  function uiBusy(b){working=b;document.querySelectorAll('#shinyu-cloud-dialog button:not([data-cloud-close])').forEach(x=>x.disabled=b)}
  async function api(path,method='GET',payload){
    const h=headers();if(payload)h['Content-Type']='application/json';
    let response;try{response=await fetch(apiBase()+path,{method,headers:h,body:payload?JSON.stringify(payload):undefined,cache:'no-store'});}catch{throw Error('無法連線 GitHub。請確認網路狀態。')}
    let json;try{json=await response.json()}catch{json={}};
    if(response.status===404)return {missing:true};
    if(!response.ok){const hints={401:'權杖無效或已過期。',403:'請確認權杖已授權此私人儲存庫，且 Contents 權限為 Read and write。',409:'雲端已被其他裝置更新，已停止覆蓋。',422:'遠端版本不一致或檔案過大。請先讀取雲端版本。'};throw Error((hints[response.status]||'GitHub 請求失敗。')+' HTTP '+response.status)}
    return json;
  }
  const strToB64=str=>{const arr=new TextEncoder().encode(str);let s='';for(let i=0;i<arr.length;i+=8192)s+=String.fromCharCode(...arr.subarray(i,i+8192));return btoa(s)};
  const b64ToStr=str=>{const clean=str.replace(/\s/g,'');const raw=atob(clean);const a=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)a[i]=raw.charCodeAt(i);return new TextDecoder().decode(a)};
  function account(){
    owner=$('#cloud-owner').value.trim();repo=$('#cloud-repo').value.trim();branch=$('#cloud-branch').value.trim();token=$('#cloud-token').value.trim();
    if(!/^[\w-]{1,80}$/.test(owner)||!/^[\w.-]{1,100}$/.test(repo)||!/^[\w./-]{1,120}$/.test(branch)||branch.includes('..'))throw Error('請檢查儲存庫擁有者、名稱與分支。');
    if(!token)throw Error('請輸入 GitHub 存取權杖；權杖不會保存在電腦或 ZIP。');
  }
  async function connect(){
    account();
    const info=await api('');
    if(info.missing)throw Error('找不到儲存庫。請先在 GitHub 建立 PRIVATE 私人儲存庫：'+owner+'/'+repo);
    if(info.private!==true)throw Error('此儲存庫不是私人儲存庫。為避免洩露尚未公開的圖片及草稿，雲端草稿功能不允許公開儲存庫。');
    const b=await api('/branches/'+branch.split('/').map(encodeURIComponent).join('/'));
    if(b.missing)throw Error('找不到 '+branch+' 分支。請先建立 README 或確認分支名稱。');
    verified=true;
    return true;
  }
  async function fetchRemote(){
    const path='/contents/'+draftPath.split('/').map(encodeURIComponent).join('/')+'?ref='+encodeURIComponent(branch);
    const file=await api(path);
    if(file.missing){return {missing:true,sha:null,data:null}}
    if(!file.sha)throw Error('雲端草稿不是有效的檔案。');
    let body=file.content;
    if(!body||file.encoding!=='base64'){
      const blob=await api('/git/blobs/'+encodeURIComponent(file.sha));
      if(blob.missing||blob.encoding!=='base64'||!blob.content)throw Error('雲端草稿過大或無法讀取，請從電腦 ZIP 備份復原。');
      body=blob.content;
    }
    let data;try{data=S.validate(JSON.parse(b64ToStr(body)))}catch{throw Error('雲端草稿格式無效，已停止讀取以保護現有本機草稿。')}
    return {missing:false,sha:file.sha,data};
  }
  function backup(data,label){
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download=label+'-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);
  }
  async function upload(manual=false){
    if(working){pending=true;return}
    if(!verified)throw Error('請先按「連線檢查」，確認私有雲端儲存庫。');
    uiBusy(true);
    try{
      status('正在檢查雲端版本…');
      const remote=await fetchRemote();
      if(remote.sha!==remoteSha){auto=false;$('#cloud-auto').checked=false;throw Error('雲端已有其他版本或已被另一台電腦修改。為防止覆蓋，請先下載本機備份，再選擇從雲端讀取。')}
      const local=await S.read();if(!local)throw Error('找不到本機草稿。請在後台先儲存編輯內容。');
      const data=S.validate(S.clone(local));
      const serialized=JSON.stringify(data,null,2);
      if(new TextEncoder().encode(serialized).length>28*1024*1024)throw Error('含圖片的草稿已超過 28 MB，請改用完整 ZIP 備份或減少圖片尺寸。');
      status('正在上傳雲端草稿…');
      const body={message:'Back up ShinYu portfolio editor draft',branch,content:strToB64(serialized)};
      if(remote.sha)body.sha=remote.sha;
      const result=await api('/contents/'+draftPath.split('/').map(encodeURIComponent).join('/'),'PUT',body);
      remoteSha=result.content?.sha||null;
      if(!remoteSha)throw Error('GitHub 未回傳雲端檔案版本；請手動核對。');
      $('#cloud-auto').disabled=false;
      status('已同步至私人雲端｜'+new Date().toLocaleTimeString('zh-TW'));
    }catch(error){status('雲端儲存失敗：'+error.message,true);throw error;}
    finally{uiBusy(false);if(pending&&auto){pending=false;schedule()}}
  }
  function schedule(){if(!auto||!verified)return;clearTimeout(timer);timer=setTimeout(()=>{upload().catch(()=>{})},3000)}
  S.write=async function(v){await storeWrite(v);schedule();};
  function inject(){
    const nav=$('.sidebar nav')||$('.sidebar');
    const trigger=document.createElement('button');trigger.type='button';trigger.id='shinyu-cloud-open';trigger.textContent='☁ 雲端草稿同步';trigger.style.cssText='display:block;width:100%;padding:12px;text-align:left;cursor:pointer;margin-top:10px;border:1px solid #7abfad;border-radius:9px;background:#ddf6ed;color:#124d40;font-weight:700;';
    (nav||document.body).appendChild(trigger);
    const d=document.createElement('dialog');d.id='shinyu-cloud-dialog';d.setAttribute('aria-labelledby','shinyu-cloud-title');
    d.innerHTML=`<style>
#shinyu-cloud-dialog{box-sizing:border-box;width:min(96vw,640px);max-height:90vh;overflow-y:auto;border:1px solid #aecfc3;border-radius:18px;padding:22px;color:#192f29;background:#fff;box-shadow:0 22px 80px #0004}
#shinyu-cloud-dialog::backdrop{background:#152525aa}
#shinyu-cloud-dialog h2{font-size:23px;margin:0 0 8px}
#shinyu-cloud-dialog p,#shinyu-cloud-dialog small{line-height:1.55;color:#52625d}
#shinyu-cloud-dialog label{display:block;margin:10px 0 4px;font-weight:600}
#shinyu-cloud-dialog input[type=text],#shinyu-cloud-dialog input[type=password]{box-sizing:border-box;width:100%;padding:10px;border:1px solid #b4c8c0;border-radius:8px}
#shinyu-cloud-dialog .cloud-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#shinyu-cloud-dialog .cloud-buttons{display:flex;gap:8px;flex-wrap:wrap;margin-top:18px}
#shinyu-cloud-dialog button{border:1px solid #acd3c6;border-radius:9px;padding:10px 14px;background:#dff4eb;color:#153d30;cursor:pointer;font-size:14px;font-weight:600}
#shinyu-cloud-dialog button.cloud-primary{background:#16725d;color:white;border-color:#16725d}
#shinyu-cloud-dialog button:disabled{opacity:.6;cursor:wait}
#shinyu-cloud-dialog .cloud-tip{background:#f3f8f5;border-radius:9px;padding:10px 12px}
#shinyu-cloud-dialog #shinyu-cloud-status{margin-top:14px;font-weight:700;min-height:24px;overflow-wrap:anywhere}
@media(max-width:540px){#shinyu-cloud-dialog .cloud-row{grid-template-columns:1fr}}
</style>
<div style="display:flex;justify-content:space-between;gap:12px;align-items:start"><h2 id="shinyu-cloud-title">☁ 私人雲端草稿同步</h2><button type="button" data-cloud-close aria-label="關閉雲端同步視窗">關閉</button></div>
<p>目前草稿保留在這台電腦。雲端同步需要你自己的 <strong>GitHub 私人儲存庫</strong>，與 HR 瀏覽的公開網站分開，不會自動發佈前台。</p>
<div class="cloud-tip"><b>第一次使用：</b>先建立私人儲存庫 <code>ShinYu-Portfolio-Drafts</code>（加入 README 產生 main 分支），再建立僅能存取該庫、Contents: Read and write 的細粒度權杖。舊電腦先「上傳」，新電腦再「讀取」。</div>
<div class="cloud-row"><div><label for="cloud-owner">GitHub 使用者名稱</label><input id="cloud-owner" type="text" value="shinyu-0924" spellcheck="false"></div><div><label for="cloud-repo">私有儲存庫名稱</label><input id="cloud-repo" type="text" value="ShinYu-Portfolio-Drafts" spellcheck="false"></div></div>
<label for="cloud-branch">儲存庫分支</label><input id="cloud-branch" type="text" value="main" spellcheck="false">
<label for="cloud-token">GitHub 細粒度存取權杖（僅此視窗記憶體使用，不儲存）</label><input id="cloud-token" type="password" autocomplete="off" placeholder="github_pat_…" spellcheck="false">
<div class="cloud-buttons"><button type="button" id="cloud-connect">① 連線檢查</button><button type="button" id="cloud-upload" class="cloud-primary">② 上傳這台電腦的草稿</button><button type="button" id="cloud-download">③ 從雲端讀取草稿</button><button type="button" id="cloud-local-backup">下載本機 JSON 備份</button></div>
<label style="margin-top:18px"><input id="cloud-auto" type="checkbox" disabled> 此頁面開啟期間，自動同步後續修改（3 秒後備份）</label>
<p style="font-size:13px">注意：更換電腦需要重新輸入權杖。為安全起見，不將權杖寫進網站、草稿或瀏覽器儲存空間。若兩台電腦同時編輯，會停止自動同步，避免覆蓋。</p>
<div id="shinyu-cloud-status" role="status">尚未連線｜本機草稿不會自行跨電腦同步</div>`;
    document.body.appendChild(d);
    trigger.addEventListener('click',()=>d.showModal());
    d.querySelector('[data-cloud-close]').onclick=()=>d.close();
    $('#cloud-auto').onchange=e=>{auto=e.target.checked;if(auto){status('自動備份已啟用；後續修改將同步至私人雲端。');schedule()}else clearTimeout(timer)};
    $('#cloud-local-backup').onclick=async()=>{const local=await S.read();if(!local)return status('尚無本機草稿',true);backup(local,'ShinYu-local-backup');status('已下載本機 JSON 備份。')};
    $('#cloud-connect').onclick=async()=>{
      uiBusy(true);verified=false;auto=false;$('#cloud-auto').checked=false;$('#cloud-auto').disabled=true;clearTimeout(timer);
      try{await connect();const remote=await fetchRemote();remoteSha=remote.sha;const local=await S.read();const same=!remote.missing&&local&&JSON.stringify(S.validate(S.clone(local)))===JSON.stringify(remote.data);$('#cloud-auto').disabled=!same;status(remote.missing?'連線成功｜雲端尚無草稿，請先從原電腦上傳。':same?'連線成功｜本機與雲端版本一致，可啟用自動同步。':'連線成功｜雲端與本機內容不同，請先確認並手動上傳或讀取，避免誤覆蓋。')}
      catch(e){status('連線失敗：'+e.message,true)}finally{uiBusy(false)}
    };
    $('#cloud-upload').onclick=async()=>{
      if(!verified)return status('請先按「連線檢查」。',true);
      const local=await S.read();if(!local)return status('此電腦尚無草稿。',true);
      if(!confirm('將此電腦的「全部草稿（含圖片）」備份到 GitHub 私有儲存庫。若有另一台電腦的新修改，必須先讀取，避免覆蓋。是否繼續？'))return;
      try{await upload(true)}catch{}
    };
    $('#cloud-download').onclick=async()=>{
      if(!verified)return status('請先按「連線檢查」。',true);
      uiBusy(true);
      try{
        const remote=await fetchRemote();if(remote.missing)throw Error('雲端尚無草稿，請先從原電腦上傳。');
        if(!confirm('從雲端讀取會取代此電腦目前的本機草稿。程式會先幫你下載這台電腦的 JSON 備份。確定繼續？'))return;
        auto=false;clearTimeout(timer);$('#cloud-auto').checked=false;
        const local=await S.read();if(local)backup(local,'ShinYu-before-cloud-restore');
        await storeWrite(remote.data);remoteSha=remote.sha;
        status('雲端草稿已讀取，正在重新整理後台…');
        location.reload();
      }catch(e){status('讀取失敗：'+e.message,true)}finally{uiBusy(false)}
    };
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',inject,{once:true});else inject();
})();
