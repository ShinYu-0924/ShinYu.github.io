'use strict';
(async()=>{
const S=window.PortfolioStore, Export=window.SiteExport, GH=window.GitHubPublish;
const q=s=>document.querySelector(s),panel=q('#panel'),status=q('#save-status'),edit=q('#edit-dialog'),pub=q('#publish-dialog');
const escape=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
let data,tab='overview',filter='',category='all',queue=Promise.resolve(),editing=null,uploaded=null,exporting=false,publishing=false,publishResult=null;
let settings={branch:"master",folder:""};
let baseline;
try{baseline=await S.baseline();data=S.validate((await S.read())||baseline)}catch(e){panel.innerHTML='<h1>無法載入資料</h1><p>'+escape(e.message)+'</p>';status.textContent='載入失敗';return}
function save(){status.textContent='儲存中…';const snapshot=S.clone(data);queue=queue.catch(()=>{}).then(()=>S.write(snapshot));queue.then(()=>status.textContent='本機草稿已儲存',e=>status.textContent='草稿儲存失敗：'+e.message);return queue}
await save();
const btn=(label,action,cls='secondary',attr='')=>'<button type="button" class="btn '+cls+'" data-action="'+action+'" '+attr+'>'+label+'</button>';
const field=(label,key,value='',type='text',placeholder='')=>'<div class="field"><label for="f-'+key+'">'+label+'</label>'+(type==='textarea'?'<textarea id="f-'+key+'" name="'+key+'" placeholder="'+escape(placeholder)+'">'+escape(value)+'</textarea>':'<input id="f-'+key+'" name="'+key+'" type="'+type+'" value="'+escape(value)+'" placeholder="'+escape(placeholder)+'">')+'</div>';
const pageField=(label,key,value,type='text')=>field(label,key,value,type).replaceAll('f-'+key,'page-'+key);
const imageField=(source)=>'<div class="field"><label for="f-image">選擇作品圖片（選填）</label><input id="f-image" type="file" name="image" accept="image/jpeg,image/png,image/webp"><small>可上傳 JPG、PNG、WebP；自動產生網頁用圖片，保留原檔不變。</small><div id="image-preview" class="image-preview">'+(S.image(source)?'<img src="'+escape(source)+'" alt="目前圖片預覽">':'<span>尚無圖片</span>')+'</div></div>';
function title(h,desc,actions=''){return '<div class="panel-title"><div><h1>'+h+'</h1><p>'+desc+'</p></div><div class="panel-actions">'+actions+'</div></div>'}
const controls=(type,i,len)=>'<div class="work-controls">'+btn('編輯','edit','small secondary','data-type="'+type+'" data-index="'+i+'"')+btn('上移','move','small secondary','data-type="'+type+'" data-index="'+i+'" data-direction="-1" '+(!i?'disabled':''))+btn('下移','move','small secondary','data-type="'+type+'" data-index="'+i+'" data-direction="1" '+(i===len-1?'disabled':''))+btn('移除','remove','small danger','data-type="'+type+'" data-index="'+i+'"')+'</div>';
function render(){
 document.querySelectorAll('.sidebar [data-tab]').forEach(b=>{b.classList.toggle('selected',b.dataset.tab===tab);if(b.dataset.tab===tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 if(tab==='overview'){
 panel.innerHTML=title('作品集總覽','從此處管理首頁、履歷、專案及作品，不需要編寫程式碼。',btn('＋ 新增作品','new','primary','data-type="works"'))+'<div class="summary">'+[['作品',data.works.length,'張圖片作品'],['專案成果',data.projects.length,'件專案案例'],['影音案例',data.videos.length,'部影片與數位作品'],['量化成果',data.metrics.length,'項關鍵指標']].map(m=>'<div class="card stat-card"><span>'+m[0]+'</span><strong>'+m[1]+'</strong><p>'+m[2]+'</p></div>').join('')+'</div><div class="intro-box"><div class="guide"><h2>今天想更新什麼？</h2><p>上傳一張海報、填寫作品名稱與說明，即可加入本機草稿。確認預覽後，可一鍵發佈 GitHub 或下載完整網站 ZIP。</p>'+btn('＋ 新增一件作品','new','primary','data-type="works"')+'</div><div class="card"><h2>更新流程</h2><ol class="steps"><li><b>1. 編輯</b><p>以表單更新內容及照片。</p></li><li><b>2. 預覽</b><p>在獨立頁面查看本機草稿。</p></li><li><b>3. 上架</b><p>選擇 GitHub 授權發佈或下載 ZIP。</p></li></ol></div></div><div class="card"><h2>目前個人定位</h2><h3>'+escape(data.profile.name)+' ｜ '+escape(data.profile.headline)+'</h3><p>'+escape(data.profile.tagline)+'</p><div class="notice">這個編輯器只儲存目前瀏覽器的草稿；下載完整網站 ZIP 不需要 GitHub 權杖，也不會直接修改正式網站。</div>'+btn('編輯個人資料','goto','secondary','data-section="profile"')+'</div>';
 }else if(tab==='works'){
  const cats=[...new Set(data.works.map(w=>w.category).filter(Boolean))];
  const visible=data.works.map((w,i)=>({w,i})).filter(({w})=>(category==='all'||w.category===category)&&(!filter||[w.title,w.category,w.description].some(x=>String(x).toLowerCase().includes(filter.toLowerCase()))));
  panel.innerHTML=title('作品管理','新增、替換圖片、分類及排序作品，可先預覽再正式發佈。',btn('批次上傳圖片','batch','secondary')+btn('＋ 新增作品','new','primary','data-type="works"'))+'<div class="toolbar"><label for="search-works">搜尋</label><input id="search-works" placeholder="作品名稱、分類或說明" value="'+escape(filter)+'"><label for="filter-cat">分類</label><select id="filter-cat"><option value="all">全部</option>'+cats.map(c=>'<option '+(c===category?'selected':'')+' value="'+escape(c)+'">'+escape(c)+'</option>').join('')+'</select><span>'+visible.length+' / '+data.works.length+' 件</span></div><div class="work-list">'+(visible.length?visible.map(({w,i})=>'<article class="work-card">'+(S.image(w.imageData||w.thumbnail||w.image)?'<img src="'+escape(S.image(w.imageData||w.thumbnail||w.image))+'" alt="'+escape(w.title)+'">':'<div class="missing">尚無圖片</div>')+'<div class="work-content"><span class="mini-label">'+escape(w.category)+'</span>'+(w.featured?'<span class="featured">首頁精選</span>':'')+'<h3>'+escape(w.title)+'</h3><p>'+escape(w.description)+'</p></div>'+controls('works',i,data.works.length)+'</article>').join(''):'<div class="empty-state">找不到符合條件的作品。</div>')+'</div>';
  q('#filter-cat').onchange=e=>{category=e.target.value;render()};
  q('#search-works').oninput=e=>{filter=e.target.value;render();q('#search-works').focus();q('#search-works').setSelectionRange(filter.length,filter.length)};
 }else if(tab==='profile'){
  const p=data.profile;
  panel.innerHTML=title('個人資料','編輯首頁姓名、個人簡介與專業技能。',btn('預覽草稿','preview','secondary'))+'<div class="card form-card"><form id="profile-form"><h2>基本資料</h2><div class="field-row">'+field('中文姓名','name',p.name)+field('英文顯示名稱','english',p.english)+'</div>'+field('封面名稱','coverName',p.coverName??p.english.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()))+field('封面英文標語','coverSubtitle',p.coverSubtitle??"I'm a passionate project manager from Keelung")+field('封面標語強調文字','coverEmphasis',p.coverEmphasis??'project manager')+field('關於我主標語','headline',p.headline,'textarea')+field('專業定位','tagline',p.tagline)+field('現職單位','affiliation',p.affiliation)+field('核心專長（關於我頁，每行一項）','coreSkills',(p.coreSkills||[]).join('\n'),'textarea')+field('關於我','intro',p.intro,'textarea')+field('聯絡電子郵件','email',p.email,'email')+imageField(p.portraitData||p.photo)+'<h2>專業資訊</h2>'+field('專業技能（每行一項）','skills',(p.skills||[]).join('\n'),'textarea')+field('證照（每行一項）','certificates',(p.certificates||[]).join('\n'),'textarea')+'<button type="submit" class="btn primary">儲存個人資料</button></form></div>';
  const form=q('#profile-form');let newPortrait=null;bindImage(form.querySelector('#f-image'),v=>{newPortrait=v});
  form.onsubmit=async e=>{e.preventDefault();const f=new FormData(form);for(let k of ['name','english','coverName','coverSubtitle','coverEmphasis','headline','tagline','affiliation','intro','email'])p[k]=String(f.get(k)||'').trim();p.coreSkills=lines(f.get('coreSkills'));p.skills=lines(f.get('skills'));p.certificates=lines(f.get('certificates'));if(newPortrait){p.portraitData=newPortrait;p.photo='portfolio-assets/uploads/portrait-'+S.id()+'.webp'}await save();render();alert('個人資料已儲存為本機草稿。')};
 }else if(tab==='resume'){
 panel.innerHTML=title('學經歷與履歷','新增、編輯或調整經歷順序，儲存後即可在瀏覽器預覽。')+'<div class="panel-title"><h2>工作經歷</h2>'+btn('＋ 新增工作經歷','new','primary','data-type="experience"')+'</div><div class="list">'+rows('experience')+'</div><div class="panel-title" style="margin-top:30px"><h2>學歷</h2>'+btn('＋ 新增學歷','new','primary','data-type="education"')+'</div><div class="list">'+rows('education')+'</div>';
 }else if(tab==='projects'||tab==='metrics'){
  tab='projects';
  const page=data.projectPage;
  panel.innerHTML=title('專案成果管理','設定執行成果頁的標題、小字、量化卡片與下方專案案例。',btn('預覽成果頁','preview','secondary','data-section="projects"'))+
  '<div class="card form-card project-page-settings"><form id="project-page-form"><h2>頁首設定</h2>'+pageField('主標題','title',page.title)+pageField('計畫名稱／小字','subtitle',page.subtitle)+pageField('案例區標題','caseTitle',page.caseTitle)+pageField('頁面備註（選填）','note',page.note,'textarea')+'<button type="submit" class="btn primary">儲存頁面設定</button></form></div>'+
  '<div class="panel-title admin-section-title"><div><h2>量化成果卡片</h2><p>可編輯數字、單位、名稱及說明，選擇兩種固定色票，或調整卡片順序。</p></div>'+btn('＋ 新增卡片','new','primary','data-type="metrics"')+'</div><div class="metric-admin-list">'+rows('metrics')+'</div>'+
  '<div class="panel-title admin-section-title"><div><h2>專案執行案例</h2><p>前台排列為標題、分隔線、內容；不使用卡片。展開案例可瀏覽詳細經驗。</p></div>'+btn('＋ 新增案例','new','primary','data-type="projects"')+'</div><div class="list">'+rows('projects')+'</div>';
  q('#project-page-form').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const next={};for(const k of ['title','subtitle','caseTitle','note'])next[k]=String(f.get(k)||'').trim();if(!next.title||!next.caseTitle){alert('請填寫主標題與案例區標題。');return}data.projectPage=next;await save();render()};
 }else if(tab==='videos'){
 panel.innerHTML=title('影音作品','新增 YouTube 或其他公開影音連結，包含互動儀表板與多媒體案例。',btn('＋ 新增影音','new','primary','data-type="videos"'))+'<div class="list">'+rows('videos')+'</div>';
 }else if(tab==='publish'){
  panel.innerHTML=title('發佈、下載與備份','兩種方式皆使用目前已儲存的草稿與完整網站素材。')+
  '<div class="publish-grid dual-publish"><div class="card"><h2>GitHub 授權發佈</h2><p>使用專屬權杖提交網站全部更新，不必自行上傳檔案。</p><div class="field"><label for="repo">儲存庫</label><input id="repo" value="shinyu-0924/ShinYu.github.io" readonly></div><div class="field-row"><div class="field"><label for="branch">分支</label><input id="branch" value="'+escape(settings.branch)+'" placeholder="master 或 main"></div><div class="field"><label for="folder">Pages 發佈資料夾</label><select id="folder"><option value="" '+(!settings.folder?'selected':'')+'>根目錄 /</option><option value="docs" '+(settings.folder==='docs'?'selected':'')+'>/docs</option></select></div></div><p class="preview-note">權杖設定：只選取 ShinYu.github.io、Contents 為 Read and write。<br>完整更新會覆蓋同名檔案，保留其他既有檔案及 Git 歷史。</p><p><a href="https://github.com/settings/personal-access-tokens/new?name=ShinYu%20Portfolio&amp;target_name=shinyu-0924&amp;expires_in=90&amp;contents=write" target="_blank" rel="noopener">建立或設定細粒度權杖</a></p><p><a href="https://github.com/shinyu-0924/ShinYu.github.io/settings/pages" target="_blank" rel="noopener">確認 GitHub Pages 分支及資料夾</a></p>'+btn('設定權杖並發佈','publish','primary')+(publishResult?'<div class="notice">'+(publishResult.unchanged?'GitHub 檔案已是相同版本。':'GitHub 已成功提交 '+publishResult.count+' 個變更檔案。')+'<p><a href="'+escape(publishResult.commitUrl)+'" target="_blank" rel="noopener">查看提交紀錄</a> · <a href="'+escape(publishResult.website)+'" target="_blank" rel="noopener">公開作品集</a></p></div>':'')+'</div>'+
  '<div class="card"><h2>下載完整網站 ZIP</h2><p>不需要 GitHub 權杖。包含目前草稿的文字、圖片、index.html、CSS、JavaScript、作品集資料與完整管理後台。</p>'+btn('下載完整網站 ZIP','download-site','primary')+'<p id="export-progress" class="preview-note" role="status"></p><h3>自行上傳 GitHub</h3><ol class="manual-upload"><li>先下載原網站備份。</li><li>解壓縮 ZIP，將所有檔案及 portfolio-assets 資料夾上傳至 Pages 的指定分支與資料夾。</li><li>覆蓋同名檔案，提交變更，等待 GitHub Pages 更新。</li></ol><p><a href="https://github.com/shinyu-0924/ShinYu.github.io" target="_blank" rel="noopener">開啟 GitHub 儲存庫</a></p></div></div>'+
  '<div class="card dual-backup"><h2>草稿備份與復原</h2><p>JSON 備份用於跨裝置繼續編輯；它不是完整網站。草稿只存在目前瀏覽器。</p>'+btn('下載草稿備份 JSON','export','secondary')+btn('匯入草稿備份','import','secondary')+btn('還原為網站原有資料','reset','danger')+'</div>';
  q('#branch').oninput=e=>settings.branch=e.target.value;
  q('#folder').onchange=e=>settings.folder=e.target.value;

 }
}
function rows(type){
 let list=data[type];if(!list.length)return '<div class="empty-state">尚無資料，請新增。</div>';
 if(type==='metrics')return list.map((v,i)=>'<article class="metric-admin-row"><div class="metric-admin-preview '+(v.color==='blue'?'metric-blue':'metric-mint')+'"><div class="metric-amount">'+escape(v.value)+' <small>'+escape(v.unit)+'</small></div><strong>'+escape(v.label)+'</strong><p>'+escape(v.note)+'</p></div><div class="metric-admin-controls"><span class="color-code">'+(v.color==='blue'?'湖藍 #A4CCE7':'青綠 #A6DFCB')+'</span>'+controls(type,i,list.length)+'</div></article>').join('');
 return list.map((v,i)=>'<article class="row-card"><div><div class="meta">'+escape(v.category||v.period||v.unit||'量化指標')+'</div><h3>'+escape(v.title||v.organization||v.label)+'</h3>'+(v.value?'<span class="row-value">'+escape(v.value)+' '+escape(v.unit||v.label||'')+'</span>':'')+'<p>'+escape(v.role||v.description||v.note||'')+'</p></div>'+controls(type,i,list.length)+'</article>').join('');
}
const lines=v=>String(v||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
function switchTab(t){tab=t==='metrics'?'projects':t;const dest={projects:'projects',profile:'about',resume:'resume',works:'portfolio',videos:'portfolio'}[tab];q('#draft-link').href='index.html?draft=1'+(dest?'#'+dest:'');render();window.scrollTo({top:0,behavior:'instant'})}
function bindImage(input,callback){if(!input)return;input.onchange=async()=>{const file=input.files[0];if(!file)return;let box=input.parentElement.querySelector('#image-preview');try{box.textContent='處理圖片中…';let compressed=await S.compress(file);box.innerHTML='<img src="'+escape(compressed)+'" alt="新圖片預覽">';callback(compressed)}catch(e){box.textContent=e.message;input.value=''}}}
function openEditor(type,index=-1){
 let value=index>=0?data[type][index]:{};editing={type,index,value:S.clone(value)};uploaded=null;
 const labels={works:'作品',projects:'專案',experience:'工作經歷',education:'學歷',metrics:'指標',videos:'影音作品'};
 q('#editor-title').textContent=(index>=0?'編輯':'新增')+labels[type];
 q('#editor-error').textContent='';
 let fields='';
 if(type==='works'){fields=field('作品名稱','title',value.title)+field('作品分類','category',value.category||'平面設計')+field('作品說明','description',value.description,'textarea')+imageField(value.imageData||value.image)+field('相關網址（選填）','link',value.link,'url')+'<label class="check"><input type="checkbox" name="featured" '+(value.featured?'checked':'')+'>作為首頁精選作品</label>'}
 else if(type==='projects'){fields=field('專案名稱','title',value.title)+ '<div class="field-row">'+field('專案分類','category',value.category)+field('執行年度','period',value.period)+'</div><div class="field-row">'+field('量化成果','value',value.value)+field('數據說明','label',value.label)+'</div>'+field('前台案例內容（標題與分隔線下方）','description',value.description,'textarea')+field('執行經驗與作法','detail',value.detail,'textarea')+field('成果亮點（每行一項）','facts',(value.facts||[]).join('\n'),'textarea')+imageField(value.imageData||value.image)}
 else if(type==='metrics'){fields='<div class="field-row">'+field('數字或金額','value',value.value)+field('單位','unit',value.unit)+'</div>'+field('指標名稱','label',value.label)+field('說明','note',value.note,'textarea')+'<div class="field"><label for="f-color">卡片顏色</label><select name="color" id="f-color"><option value="mint" '+(value.color!=='blue'?'selected':'')+'>青綠 #A6DFCB</option><option value="blue" '+(value.color==='blue'?'selected':'')+'>湖藍 #A4CCE7</option></select></div>'}
 else if(type==='videos'){fields=field('影音名稱','title',value.title)+field('分類','category',value.category||'多媒體應用')+field('說明','description',value.description,'textarea')+field('公開影音網址','link',value.link,'url')}
 else {fields=field(type==='experience'?'任職單位':'學校與系所','organization',value.organization)+field('職稱／學位','role',value.role)+field('期間','period',value.period)+field('職責與說明','description',value.description,'textarea')}
 q('#edit-fields').innerHTML=fields;
 bindImage(q('#edit-fields #f-image'),v=>uploaded=v);
 edit.showModal();
}
q('#edit-form').onsubmit=async e=>{
 e.preventDefault();if(!editing)return;
 const {type,index,value}=editing,f=new FormData(e.target),v={...value,id:value.id||S.id()};
 for(const [k,val] of f.entries())if(typeof val==='string')v[k]=val.trim();
 if(type==='works'||type==='projects'||type==='videos'){if(!v.title)return q('#editor-error').textContent='請填寫作品或專案名稱。'}
 if(type==='works'){
  v.featured=f.has('featured');
  if(v.link&&!S.safeLink(v.link))return q('#editor-error').textContent='請輸入有效的公開網址。';
  if(v.featured)data.works.forEach(w=>w.featured=false)
 }
 if(type==='projects')v.facts=lines(f.get('facts'));
 if(type==='metrics'&&(!v.value||!v.label))return q('#editor-error').textContent='請輸入數字與指標名稱。';
 if(type==='videos'&&!S.safeLink(v.link))return q('#editor-error').textContent='請填寫有效的影音網址。';
 if(['experience','education'].includes(type)&&!v.organization)return q('#editor-error').textContent='請填寫單位或學校。';
 if(uploaded){v.imageData=uploaded;v.image='portfolio-assets/uploads/'+v.id+'-'+S.id()+'.webp';v.thumbnail=v.image}
 if(index<0)data[type].unshift(v);else data[type][index]=v;
 await save();edit.close();editing=null;render();if(tab==='overview')switchTab('works')
};
q('#batch-input').onchange=async e=>{
 const files=[...e.target.files];if(!files.length)return;
 status.textContent='處理批次圖片…';let newWorks=[],failed=[];
 for(const f of files){try{const img=await S.compress(f);const id=S.id();newWorks.push({id,title:f.name.replace(/\.[^.]+$/,''),category:'平面設計',description:'',image:'portfolio-assets/uploads/'+id+'.webp',thumbnail:'portfolio-assets/uploads/'+id+'.webp',imageData:img,link:'',featured:false})}catch(error){failed.push(f.name+'：'+error.message)}}
 data.works.unshift(...newWorks);await save();e.target.value='';switchTab('works');alert('已新增 '+newWorks.length+' 件草稿作品。請點「編輯」補上作品名稱、分類及說明。'+(failed.length?'\n未成功：'+failed.join('\n'):''))
};
q('#backup-input').onchange=async e=>{let file=e.target.files[0];if(!file)return;try{let next=S.validate(JSON.parse(await file.text()));if(confirm('匯入備份會取代此瀏覽器現有草稿，不會直接修改 GitHub。繼續嗎？')){data=next;await save();render()}}catch(err){alert(err.message)}e.target.value=''};
function download(){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});let url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ShinYu-portfolio-draft-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
async function downloadSite(){
 if(exporting||publishing)return;exporting=true;
 const buttons=[...document.querySelectorAll('[data-action="download-site"]')];
 buttons.forEach(b=>{b.disabled=true;b.dataset.originalLabel=b.textContent;b.textContent='打包中…'});
 const update=msg=>{status.textContent=msg;const box=q('#export-progress');if(box)box.textContent=msg};
 try{
  await save();const snapshot=S.clone(data);
  const result=await Export.create(snapshot,update);
  const url=URL.createObjectURL(result.blob),a=document.createElement('a');
  a.href=url;a.download='ShinYu-website-'+new Date().toISOString().slice(0,10)+'.zip';document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  update('網站 ZIP 已產生（'+result.count+' 個檔案）。請解壓縮後上傳至 GitHub。');
 }catch(err){update('打包失敗：'+err.message);alert('打包失敗：'+err.message)}
 finally{exporting=false;buttons.forEach(b=>{b.disabled=false;b.textContent=b.dataset.originalLabel})}
}
function openPublish(){
 if(publishing||exporting)return;
 if(!settings.branch.trim()){alert('請確認 GitHub 分支名稱。');return}
 q('#pub-summary').textContent='儲存庫：'+GH.owner+'/'+GH.repo+'\n分支：'+settings.branch+'　資料夾：/'+settings.folder+'\n模式：完整網站更新（同名檔案覆蓋、保留其他檔案及 Git 歷史）。';
 q('#token').value='';q('#confirm-publish').checked=false;q('#publish-progress').textContent='';pub.showModal();
}
q('#publish-form').onsubmit=async e=>{
 e.preventDefault();if(publishing||exporting||!q('#confirm-publish').checked||!q('#token').value.trim())return;
 publishing=true;const token=q('#token').value,submit=q('#publish-confirm');submit.disabled=true;submit.textContent='發佈中…';q('#publish-progress').classList.remove('error');
 try{await save();publishResult=await GH.publish({data:S.clone(data),branch:settings.branch,folder:settings.folder,token,onProgress:msg=>q('#publish-progress').textContent=msg});pub.close();render()}
 catch(err){q('#publish-progress').textContent=err.message+'。也可以改為下載 ZIP 自行上傳。';q('#publish-progress').classList.add('error')}
 finally{q('#token').value='';submit.disabled=false;submit.textContent='確認並發佈';publishing=false}
};
pub.addEventListener('cancel',e=>{if(publishing)e.preventDefault();else q('#token').value=''});
edit.addEventListener('cancel',()=>{editing=null});
document.addEventListener('click',async e=>{const tabBtn=e.target.closest('[data-tab]');if(tabBtn){switchTab(tabBtn.dataset.tab);return}const close=e.target.closest('[data-close]');if(close){edit.close();editing=null;return}if(e.target.closest('[data-pub-close]')){if(!publishing){q('#token').value='';pub.close()}return}const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action,t=b.dataset.type,i=Number(b.dataset.index);
 if(a==='new')openEditor(t);
 if(a==='edit')openEditor(t,i);
 if(a==='goto')switchTab(b.dataset.section);
 if(a==='preview'){await save();window.open('index.html?draft=1'+(b.dataset.section?'#'+b.dataset.section:tab==='projects'?'#projects':tab==='profile'?'#about':''),'_blank','noopener')}
 if(a==='move'){let n=i+Number(b.dataset.direction);if(n>=0&&n<data[t].length){[data[t][i],data[t][n]]=[data[t][n],data[t][i]];await save();render()}}
 if(a==='remove'&&confirm('從目前草稿移除這筆資料？正式網站只有在發佈後才會更新。')){data[t].splice(i,1);await save();render()}
 if(a==='batch')q('#batch-input').click();
 if(a==='export')download();
 if(a==='import')q('#backup-input').click();
 if(a==='reset'&&confirm('將本機草稿還原為目前網站版本？未發佈的修改會被清除。請先下載備份。')){data=S.validate(S.clone(await S.baseline()));await save();render()}
 if(a==='download-site')await downloadSite();
 if(a==='publish')openPublish();
});
const initialTab=new URLSearchParams(location.search).get('tab');if(['overview','works','projects','profile','resume','videos','publish'].includes(initialTab))switchTab(initialTab);else render();
})();
