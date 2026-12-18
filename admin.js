'use strict';
(async()=>{
const S=window.PortfolioStore, Export=window.SiteExport, GH=window.GitHubPublish;
const q=s=>document.querySelector(s),panel=q('#panel'),status=q('#save-status'),edit=q('#edit-dialog'),pub=q('#publish-dialog');
const escape=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
let data,tab='overview',filter='',category='all',queue=Promise.resolve(),editing=null,uploaded=null,exporting=false,publishing=false,publishResult=null;
let settings={branch:"master",folder:""},checkedSource=null,checking=false;
try{const saved=JSON.parse(localStorage.getItem('shinyu-github-settings')||'null');if(saved&&typeof saved.branch==='string'&&['','docs'].includes(saved.folder))settings=saved;publishResult=JSON.parse(localStorage.getItem('shinyu-last-publish')||'null')}catch{}
const persistSettings=()=>{try{localStorage.setItem('shinyu-github-settings',JSON.stringify(settings))}catch{}};
const persistResult=()=>{try{localStorage.setItem('shinyu-last-publish',JSON.stringify(publishResult))}catch{}};
let baseline;let themeReadyHandler;
try{baseline=await S.baseline();data=S.validate((await S.read())||baseline)}catch(e){panel.innerHTML='<h1>無法載入資料</h1><p>'+escape(e.message)+'</p>';status.textContent='載入失敗';return}
function save(){status.textContent='儲存中…';const snapshot=S.clone(data);queue=queue.catch(()=>{}).then(()=>S.write(snapshot));queue.then(()=>status.textContent='本機草稿已儲存',e=>status.textContent='草稿儲存失敗：'+e.message);return queue}
await save();
const btn=(label,action,cls='secondary',attr='')=>'<button type="button" class="btn '+cls+'" data-action="'+action+'" '+attr+'>'+label+'</button>';
const field=(label,key,value='',type='text',placeholder='')=>'<div class="field"><label for="f-'+key+'">'+label+'</label>'+(type==='textarea'?'<textarea id="f-'+key+'" name="'+key+'" placeholder="'+escape(placeholder)+'">'+escape(value)+'</textarea>':'<input id="f-'+key+'" name="'+key+'" type="'+type+'" value="'+escape(value)+'" placeholder="'+escape(placeholder)+'">')+'</div>';
const pageField=(label,key,value,type='text')=>field(label,key,value,type).replaceAll('f-'+key,'page-'+key);
const imageField=(source)=>'<div class="field"><label for="f-image">選擇作品圖片（選填）</label><input id="f-image" type="file" name="image" accept="image/jpeg,image/png,image/webp"><small>可上傳 JPG、PNG、WebP；自動產生網頁用圖片，保留原檔不變。</small><div id="image-preview" class="image-preview">'+(S.image(source)?'<img src="'+escape(source)+'" alt="目前圖片預覽">':'<span>尚無圖片</span>')+'</div></div>';
function title(h,desc,actions=''){return '<div class="panel-title"><div><h1>'+h+'</h1><p>'+desc+'</p></div><div class="panel-actions">'+actions+'</div></div>'}
const controls=(type,i,len)=>'<div class="work-controls">'+btn('編輯','edit','small secondary','data-type="'+type+'" data-index="'+i+'"')+btn('上移','move','small secondary','data-type="'+type+'" data-index="'+i+'" data-direction="-1" '+(!i?'disabled':''))+btn('下移','move','small secondary','data-type="'+type+'" data-index="'+i+'" data-direction="1" '+(i===len-1?'disabled':''))+btn('移除','remove','small danger','data-type="'+type+'" data-index="'+i+'"')+'</div>';
const profileLists=new Set(['skills','certificates']);
const getList=type=>profileLists.has(type)?(data.profile[type]??=[]):data[type];
function qualificationsAdmin(){return '<div class="panel-title admin-section-title"><div><h2>專業技能</h2><p>依此順序在 About 頁面顯示交替配色的標籤。</p></div>'+btn('＋ 新增技能','new','primary','data-type="skills"')+'</div><div class="list resume-admin-list">'+rows('skills')+'</div>'+
  '<div class="panel-title admin-section-title"><h2>專業證照</h2>'+btn('＋ 新增證照','new','primary','data-type="certificates"')+'</div><div class="list resume-admin-list">'+rows('certificates')+'</div>'}
const themePresets=[['h','H 版｜青綠湖藍','雙色簡約・非卡片式專案版面'],['b','B 版｜科技卡片風','深藍底色・圓角區塊／卡片'],['c','C 版｜文創藝廊風','米白暖色・編輯式展覽排版']];
const colors=[['background','背景色'],['text','文字色'],['accent','主色'],['secondary','第二色'],['surface','卡片底色']];
const themeControls=[['radius','卡片圓角',[[0,'直角'],[2,'微圓角'],[8,'小圓角'],[14,'適中'],[18,'大圓角'],[24,'柔和大圓角']]],['columns','作品欄數（桌面）',[[2,'兩欄'],[3,'三欄'],[4,'四欄']]],['cases','專案案例排版',[['lines','雙欄編輯式'],['cards','雙欄卡片式'],['list','直式清單']]],['cover','首頁封面',[['original','原版黑底青綠封面（H／B）'],['brush','主題配色筆刷封面'],['theme','依主題展示照片及作品']]],['spacing','頁面留白',[['compact','緊湊'],['balanced','標準'],['airy','寬敞']]]];
function themePanel(){
  let draft=S.normalizeTheme(data.theme);
  panel.innerHTML=title('頁面風格設定','選擇預設風格或自行調整配色、欄數、圓角與版面。右側預覽不會直接修改公開網站。')+
  '<div class="theme-editor"><div class="card theme-setting"><h2>網站風格</h2><div class="theme-presets">'+themePresets.map(([key,name,desc])=>{const t=S.themeDefaults(key);return '<button type="button" class="theme-choice" data-preset-choice="'+key+'" aria-pressed="'+(draft.preset===key)+'"><div class="theme-mini" style="--mini-bg:'+t.background+';--mini-ink:'+t.text+';--mini-accent:'+t.accent+';--mini-secondary:'+t.secondary+';--mini-surface:'+t.surface+';--mini-radius:'+t.radius+'px"><i></i><div class="theme-mini-body"><div><b></b><small></small><small></small></div><div><b></b><b></b></div></div><div class="theme-mini-works"><i></i><i></i><i></i></div></div><strong>'+name+'</strong><span>'+desc+'</span></button>'}).join('')+'</div><form id="theme-form"><h2>自訂配色</h2><div class="theme-colors">'+colors.map(([key,label])=>'<div class="color-field"><label for="theme-'+key+'">'+label+'</label><div><input type="color" id="theme-'+key+'" data-color="'+key+'" value="'+draft[key]+'"><input aria-label="'+label+'十六進位色碼" data-hex="'+key+'" value="'+draft[key]+'" maxlength="7" spellcheck="false"></div></div>').join('')+'</div><p id="theme-contrast" role="status" class="theme-contrast"></p><h2>版面與展示</h2><p class="preview-note">主題配色筆刷封面沿用原版構圖，並依背景色、主色、第二色與文字色變換；C 版預設使用此模式。</p><div class="theme-layout-fields">'+themeControls.map(([key,label,opts])=>'<div class="field"><label for="theme-'+key+'">'+label+'</label><select id="theme-'+key+'" name="'+key+'">'+opts.map(([v,n])=>'<option value="'+v+'" '+(draft[key]===v?'selected':'')+'>'+n+'</option>').join('')+'</select></div>').join('')+'</div><div class="theme-save-actions"><button type="submit" class="btn primary">儲存風格草稿</button><button type="button" class="btn secondary" id="theme-reset">還原所選風格預設值</button></div><p id="theme-save-note" role="status" class="preview-note"></p></form></div><div class="card theme-preview"><div class="theme-preview-head"><div><h2>即時預覽</h2><p>使用目前網站草稿內容，可預覽不同頁面。</p></div><a class="btn secondary small" href="index.html?draft=1" target="_blank" rel="noopener" id="theme-open">開啟已儲存草稿</a></div><div class="theme-preview-tabs" aria-label="預覽頁面">'+[['home','Home'],['about','About'],['resume','Resume'],['projects','Projects'],['portfolio','Portfolio'],['contact','Contact']].map(([id,n])=>'<button type="button" data-preview-page="'+id+'" aria-pressed="'+(id==='about')+'">'+n+'</button>').join('')+'</div><iframe id="theme-frame" src="index.html?draft=1#about" title="作品集風格即時預覽"></iframe></div></div>';
 const frame=q('#theme-frame'),form=q('#theme-form');let page='about';
 const send=()=>{frame.contentWindow?.postMessage({kind:'shinyu-theme-preview',theme:draft},location.origin);const ratio=S.contrast(draft.background,draft.text),cardRatio=S.contrast(draft.surface,draft.text),accentRatio=S.contrast(draft.background,draft.accent);const warning=ratio<4.5||cardRatio<4.5||accentRatio<4.5;const el=q('#theme-contrast');el.textContent=warning?'目前部分文字或強調色對比偏低，建議提高對比（一般文字至少 4.5:1）。':'文字及主色對比良好。';el.classList.toggle('low',warning)};
 const sync=()=>{document.querySelectorAll('[data-preset-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.presetChoice===draft.preset)));for(const [k] of colors){q('[data-color="'+k+'"]').value=draft[k];q('[data-hex="'+k+'"]').value=draft[k]}for(const [k] of themeControls)q('#theme-'+k).value=String(draft[k]);q('#theme-cover option[value=original]').disabled=draft.preset==='c';send()};
 frame.onload=send;
 // The frame may finish loading while its data is still loading; it receives a second update via a short ready message.
 const ready=e=>{if(e.origin===location.origin&&e.source===frame.contentWindow&&e.data?.kind==='shinyu-theme-ready')send()};
 themeReadyHandler=ready;window.addEventListener('message',ready);
 document.querySelectorAll('[data-preset-choice]').forEach(b=>b.onclick=()=>{draft=S.themeDefaults(b.dataset.presetChoice);q('#theme-save-note').textContent='已套用預設值，尚未儲存。';sync()});
 form.querySelectorAll('[data-color]').forEach(el=>el.oninput=()=>{const k=el.dataset.color;draft[k]=el.value.toUpperCase();q('[data-hex="'+k+'"]').value=draft[k];q('#theme-save-note').textContent='尚未儲存';send()});
 form.querySelectorAll('[data-hex]').forEach(el=>{el.oninput=()=>{const k=el.dataset.hex;if(/^#[0-9a-f]{6}$/i.test(el.value)){draft[k]=el.value.toUpperCase();q('[data-color="'+k+'"]').value=draft[k];q('#theme-save-note').textContent='尚未儲存';send()}};el.onblur=()=>{el.value=draft[el.dataset.hex]}});
 for(const [k] of themeControls)q('#theme-'+k).onchange=e=>{draft[k]=['radius','columns'].includes(k)?Number(e.target.value):e.target.value;q('#theme-save-note').textContent='尚未儲存';send()};
 q('#theme-reset').onclick=()=>{draft=S.themeDefaults(draft.preset);q('#theme-save-note').textContent='已還原預設值，尚未儲存。';sync()};
 document.querySelectorAll('[data-preview-page]').forEach(b=>b.onclick=()=>{page=b.dataset.previewPage;document.querySelectorAll('[data-preview-page]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));frame.src='index.html?draft=1&stylepreview='+Date.now()+'#'+page;q('#theme-open').href='index.html?draft=1#'+page});
 form.onsubmit=async e=>{e.preventDefault();data.theme=S.normalizeTheme(draft);await save();q('#theme-save-note').textContent='風格草稿已儲存。可使用上方預覽或至發佈／下載與備份。';q('#theme-open').href='index.html?draft=1#'+page;send()};
 sync();
}
function contactPanel(){
 const c=data.contact,p=data.profile;
 panel.innerHTML=title('聯絡頁面 Contact','自訂聯繫標題、說明及聯絡方式。僅填寫願意公開給 HR 與訪客的資料。',btn('預覽聯絡頁草稿','preview','secondary','data-section="contact"'))+
 '<div class="card form-card"><form id="contact-form"><h2>頁面文字</h2>'+field('頁面標題','title',c.title)+field('聯繫說明','intro',c.intro,'textarea')+field('地區／所在地（選填）','location',c.location)+'<h2>聯絡方式</h2>'+field('電子郵件','email',p.email,'email')+field('Email 按鈕文字','emailLabel',c.emailLabel)+'<label class="check"><input type="checkbox" name="showEmail" '+(c.showEmail?'checked':'')+'>顯示 Email 聯繫按鈕</label><label class="check"><input type="checkbox" name="displayEmail" '+(c.displayEmail?'checked':'')+'>在頁面直接顯示 Email 地址</label>'+field('公開聯絡電話（選填）','phone',c.phone,'tel')+'<h2>相關連結（選填）</h2><p class="preview-note">可新增至多 5 組公開連結，例如 LinkedIn、個人社群或履歷 PDF。留空即不顯示。</p><div id="contact-links">'+Array.from({length:5},(_,i)=>{const link=c.links[i]||{};return '<div class="field-row">'+field('連結名稱 '+(i+1),'label'+i,link.label||'')+field('網址 '+(i+1),'url'+i,link.url||'','url')+'</div>'}).join('')+'</div><div id="contact-error" role="alert"></div><button type="submit" class="btn primary">儲存聯絡頁草稿</button></form></div>';
 q('#contact-form').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),next={};for(const k of ['title','intro','emailLabel','location','phone'])next[k]=String(f.get(k)||'').trim();next.showEmail=f.has('showEmail');next.displayEmail=f.has('displayEmail');next.links=[];const err=q('#contact-error');err.textContent='';if(!next.title){err.textContent='請填寫頁面標題。';return}const email=String(f.get('email')||'').trim();if(next.showEmail&&!email){err.textContent='如需顯示 Email 按鈕，請填寫電子郵件。';return}if(next.phone&&!/^\+?[0-9 ()-]{5,25}$/.test(next.phone)){err.textContent='請填寫有效的聯絡電話或留空。';return}for(let i=0;i<5;i++){const label=String(f.get('label'+i)||'').trim(),url=String(f.get('url'+i)||'').trim();if(label||url){if(!label||!S.safeLink(url)){err.textContent='連結 '+(i+1)+' 請同時填寫名稱與有效的 http / https 網址。';return}next.links.push({label,url:S.safeLink(url)})}}data.contact=S.normalizeContact(next);data.profile.email=email;await save();err.textContent='聯絡頁草稿已儲存。';err.style.color='#246457'};
}
function render(){
 if(themeReadyHandler){window.removeEventListener('message',themeReadyHandler);themeReadyHandler=null}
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
  panel.innerHTML=title('關於我／專業能力','編輯首頁姓名、個人簡介、專業技能及證照。',btn('預覽草稿','preview','secondary'))+'<div class="card form-card"><form id="profile-form"><h2>基本資料</h2><div class="field-row">'+field('中文姓名','name',p.name)+field('英文顯示名稱','english',p.english)+'</div>'+field('封面名稱','coverName',p.coverName??p.english.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()))+field('封面英文標語','coverSubtitle',p.coverSubtitle??"I'm a passionate project manager from Keelung")+field('封面標語強調文字','coverEmphasis',p.coverEmphasis??'project manager')+field('關於我主標語','headline',p.headline,'textarea')+field('專業定位','tagline',p.tagline)+field('現職單位','affiliation',p.affiliation)+field('核心專長（關於我頁，每行一項）','coreSkills',(p.coreSkills||[]).join('\n'),'textarea')+field('關於我','intro',p.intro,'textarea')+imageField(p.portraitData||p.photo)+'<button type="submit" class="btn primary">儲存個人資料</button></form></div>'+qualificationsAdmin();
  const form=q('#profile-form');let newPortrait=null;bindImage(form.querySelector('#f-image'),v=>{newPortrait=v});
  form.onsubmit=async e=>{e.preventDefault();const f=new FormData(form);for(let k of ['name','english','coverName','coverSubtitle','coverEmphasis','headline','tagline','affiliation','intro'])p[k]=String(f.get(k)||'').trim();p.coreSkills=lines(f.get('coreSkills'));if(newPortrait){p.portraitData=newPortrait;p.photo='portfolio-assets/uploads/portrait-'+S.id()+'.webp'}await save();render();alert('個人資料已儲存為本機草稿。')};
 }else if(tab==='resume'){
 panel.innerHTML=title('學經歷與履歷','新增、編輯或調整順序，工作內容每行一項，前台自動顯示條列。',btn('預覽履歷草稿','preview','secondary','data-section="resume"'))+
  '<div class="panel-title"><h2>學歷</h2>'+btn('＋ 新增學歷','new','primary','data-type="education"')+'</div><div class="list">'+rows('education')+'</div>'+
  '<div class="panel-title admin-section-title"><h2>工作經歷</h2>'+btn('＋ 新增工作經歷','new','primary','data-type="experience"')+'</div><div class="list">'+rows('experience')+'</div>';
 }else if(tab==='theme'){themePanel();
 }else if(tab==='contact'){contactPanel();
 }else if(tab==='projects'||tab==='metrics'){
  tab='projects';
  const page=data.projectPage;
  panel.innerHTML=title('專案成果管理','設定執行成果頁的標題、小字、量化卡片與下方專案案例。',btn('預覽成果頁','preview','secondary','data-section="projects"'))+
  '<div class="card form-card project-page-settings"><form id="project-page-form"><h2>頁首設定</h2>'+pageField('主標題','title',page.title)+pageField('計畫名稱／小字','subtitle',page.subtitle)+pageField('案例區標題','caseTitle',page.caseTitle)+pageField('頁面備註（選填）','note',page.note,'textarea')+'<button type="submit" class="btn primary">儲存頁面設定</button></form></div>'+
  '<div class="panel-title admin-section-title"><div><h2>量化成果卡片</h2><p>可編輯數字、單位、名稱及說明，選擇兩種固定色票，或調整卡片順序。</p></div>'+btn('＋ 新增卡片','new','primary','data-type="metrics"')+'</div><div class="metric-admin-list">'+rows('metrics')+'</div>'+
  '<div class="panel-title admin-section-title"><div><h2>專案執行案例</h2><p>前台可依風格設定顯示為雙欄編輯式、卡片式或直式清單。展開案例可瀏覽詳細經驗。</p></div>'+btn('＋ 新增案例','new','primary','data-type="projects"')+'</div><div class="list">'+rows('projects')+'</div>';
  q('#project-page-form').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const next={};for(const k of ['title','subtitle','caseTitle','note'])next[k]=String(f.get(k)||'').trim();if(!next.title||!next.caseTitle){alert('請填寫主標題與案例區標題。');return}data.projectPage=next;await save();render()};
 }else if(tab==='videos'){
 panel.innerHTML=title('影音作品','新增 YouTube 或其他公開影音連結，包含互動儀表板與多媒體案例。',btn('＋ 新增影音','new','primary','data-type="videos"'))+'<div class="list">'+rows('videos')+'</div>';
 }else if(tab==='publish'){
  panel.innerHTML=title('發佈、下載與備份','兩種方式皆使用目前已儲存的草稿與完整網站素材。')+
  '<div class="publish-grid dual-publish"><div class="card"><h2>GitHub 授權發佈</h2><p>使用專屬權杖提交網站全部更新，不必自行上傳檔案。</p><div class="field"><label for="repo">儲存庫</label><input id="repo" value="shinyu-0924/ShinYu.github.io" readonly></div><div class="field-row"><div class="field"><label for="branch">分支</label><input id="branch" value="'+escape(settings.branch)+'" placeholder="master 或 main"></div><div class="field"><label for="folder">Pages 發佈資料夾</label><select id="folder"><option value="" '+(!settings.folder?'selected':'')+'>根目錄 /</option><option value="docs" '+(settings.folder==='docs'?'selected':'')+'>/docs</option></select></div></div><p class="preview-note">權杖設定：僅選取 ShinYu.github.io，Contents 為 Read and write；Pages 為 Read-only。<br>發佈前會核對實際分支與位置；提交完成後另外比對公開網站。此功能更新 GitHub Pages，不會更新目前的 ChatGPT 網址。</p><p><a href="https://github.com/settings/personal-access-tokens/new?name=ShinYu%20Portfolio&amp;target_name=shinyu-0924&amp;expires_in=90&amp;contents=write&amp;pages=read" target="_blank" rel="noopener">建立或設定細粒度權杖</a></p><p><a href="https://github.com/shinyu-0924/ShinYu.github.io/settings/pages" target="_blank" rel="noopener">確認 GitHub Pages 分支及資料夾</a></p>'+btn('設定權杖並發佈','publish','primary')+publishResultHtml()+'</div>'+
  '<div class="card"><h2>下載完整網站 ZIP</h2><p>不需要 GitHub 權杖。包含目前草稿的文字、圖片、index.html、CSS、JavaScript、作品集資料與完整管理後台。</p>'+btn('下載完整網站 ZIP','download-site','primary')+'<p id="export-progress" class="preview-note" role="status"></p><h3>自行上傳 GitHub</h3><ol class="manual-upload"><li>先下載原網站備份。</li><li>確認 GitHub Settings → Pages 的 Branch 與 /(root) 或 /docs。</li><li>解壓縮 ZIP（不要直接上傳 ZIP）。進入對應的 Branch 與資料夾，選 Add file → Upload files。</li><li>拖曳解壓縮後的全部檔案及 portfolio-assets 資料夾（包含 .nojekyll），不要上傳外層 ZIP 資料夾。</li><li>按 Commit changes；至 Actions 確認 Pages 建置成功，再開啟公開網站。</li></ol><p><a href="https://github.com/shinyu-0924/ShinYu.github.io" target="_blank" rel="noopener">開啟 GitHub 儲存庫</a> · <a href="GITHUB-PAGES-GUIDE.md" target="_blank" rel="noopener">完整上架教學</a></p></div></div>'+
  '<div class="card dual-backup"><h2>草稿備份與復原</h2><p>JSON 備份用於跨裝置繼續編輯；它不是完整網站。草稿只存在目前瀏覽器。</p>'+btn('下載草稿備份 JSON','export','secondary')+btn('匯入草稿備份','import','secondary')+btn('還原為網站原有資料','reset','danger')+'</div>';
  q('#branch').oninput=e=>{settings.branch=e.target.value;persistSettings()};
  q('#folder').onchange=e=>{settings.folder=e.target.value;persistSettings()};

 }
}
function rows(type){
 let list=getList(type);if(!list.length)return '<div class="empty-state">尚無資料，請新增。</div>';
 if(profileLists.has(type))return list.map((v,i)=>'<article class="row-card resume-string-row"><h3>'+escape(v)+'</h3>'+controls(type,i,list.length)+'</article>').join('');
 if(type==='experience')return list.map((v,i)=>'<article class="row-card"><div><div class="meta">'+escape(v.period)+'</div><h3>'+escape(v.organization)+'</h3><p>'+escape(v.role)+'</p><ul class="admin-duty-list">'+S.experienceLines(v.description).map(x=>'<li>'+escape(x)+'</li>').join('')+'</ul></div>'+controls(type,i,list.length)+'</article>').join('');
 if(type==='metrics')return list.map((v,i)=>'<article class="metric-admin-row"><div class="metric-admin-preview '+(v.color==='blue'?'metric-blue':'metric-mint')+'"><div class="metric-amount">'+escape(v.value)+' <small>'+escape(v.unit)+'</small></div><strong>'+escape(v.label)+'</strong><p>'+escape(v.note)+'</p></div><div class="metric-admin-controls"><span class="color-code">'+(v.color==='blue'?'湖藍 #A4CCE7':'青綠 #A6DFCB')+'</span>'+controls(type,i,list.length)+'</div></article>').join('');
 return list.map((v,i)=>'<article class="row-card"><div><div class="meta">'+escape(v.category||v.period||v.unit||'量化指標')+'</div><h3>'+escape(v.title||v.organization||v.label)+'</h3>'+(v.value?'<span class="row-value">'+escape(v.value)+' '+escape(v.unit||v.label||'')+'</span>':'')+'<p>'+escape(v.role||v.description||v.note||'')+'</p></div>'+controls(type,i,list.length)+'</article>').join('');
}
const lines=v=>String(v||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
function switchTab(t){tab=t==='metrics'?'projects':t;const dest={projects:'projects',profile:'about',resume:'resume',works:'portfolio',videos:'portfolio',contact:'contact',theme:'about'}[tab];q('#draft-link').href='index.html?draft=1'+(dest?'#'+dest:'');render();window.scrollTo({top:0,behavior:'instant'})}
function bindImage(input,callback){if(!input)return;input.onchange=async()=>{const file=input.files[0];if(!file)return;let box=input.parentElement.querySelector('#image-preview');try{box.textContent='處理圖片中…';let compressed=await S.compress(file);box.innerHTML='<img src="'+escape(compressed)+'" alt="新圖片預覽">';callback(compressed)}catch(e){box.textContent=e.message;input.value=''}}}
function openEditor(type,index=-1){
 let value=index>=0?getList(type)[index]:profileLists.has(type)?'':{};editing={type,index,value:S.clone(value)};uploaded=null;
 const labels={works:'作品',projects:'專案',experience:'工作經歷',education:'學歷',metrics:'指標',videos:'影音作品',skills:'技能',certificates:'證照'};
 q('#editor-title').textContent=(index>=0?'編輯':'新增')+labels[type];
 q('#editor-error').textContent='';
 let fields='';
 if(profileLists.has(type)){fields=field(type==='skills'?'技能名稱':'證照名稱','name',value)}
 else if(type==='works'){fields=field('作品名稱','title',value.title)+field('作品分類','category',value.category||'平面設計')+field('作品說明','description',value.description,'textarea')+imageField(value.imageData||value.image)+field('相關網址（選填）','link',value.link,'url')+'<label class="check"><input type="checkbox" name="featured" '+(value.featured?'checked':'')+'>作為首頁精選作品</label>'}
 else if(type==='projects'){fields=field('專案名稱','title',value.title)+ '<div class="field-row">'+field('專案分類','category',value.category)+field('執行年度','period',value.period)+'</div><div class="field-row">'+field('量化成果','value',value.value)+field('數據說明','label',value.label)+'</div>'+field('前台案例內容（標題與分隔線下方）','description',value.description,'textarea')+field('執行經驗與作法','detail',value.detail,'textarea')+field('成果亮點（每行一項）','facts',(value.facts||[]).join('\n'),'textarea')+imageField(value.imageData||value.image)}
 else if(type==='metrics'){fields='<div class="field-row">'+field('數字或金額','value',value.value)+field('單位','unit',value.unit)+'</div>'+field('指標名稱','label',value.label)+field('說明','note',value.note,'textarea')+'<div class="field"><label for="f-color">卡片顏色</label><select name="color" id="f-color"><option value="mint" '+(value.color!=='blue'?'selected':'')+'>青綠 #A6DFCB</option><option value="blue" '+(value.color==='blue'?'selected':'')+'>湖藍 #A4CCE7</option></select></div>'}
 else if(type==='videos'){fields=field('影音名稱','title',value.title)+field('分類','category',value.category||'多媒體應用')+field('說明','description',value.description,'textarea')+field('公開影音網址','link',value.link,'url')}
 else {fields=field(type==='experience'?'任職單位':'學校與系所','organization',value.organization)+field('職稱／學位','role',value.role)+field('期間','period',value.period)+(type==='experience'?field('工作內容（每行一項，自動轉為條列）','description',S.experienceLines(value.description).join('\n'),'textarea','每行輸入一項工作職責，不需輸入項目符號') : field('說明','description',value.description,'textarea'))}
 q('#edit-fields').innerHTML=fields;
 bindImage(q('#edit-fields #f-image'),v=>uploaded=v);
 edit.showModal();
}
q('#edit-form').onsubmit=async e=>{
 e.preventDefault();if(!editing)return;
 const {type,index,value}=editing,f=new FormData(e.target);
 if(profileLists.has(type)){const name=String(f.get('name')||'').trim();if(!name)return q('#editor-error').textContent='請填寫名稱。';const list=getList(type);if(index<0)list.push(name);else list[index]=name;await save();edit.close();editing=null;render();return}
 const v={...value,id:value.id||S.id()};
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
 if(type==='experience')v.description=S.experienceLines(v.description).join('\n');
 if(index<0)getList(type).unshift(v);else getList(type)[index]=v;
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
function publishResultHtml(){
 if(!publishResult)return '';
 const p=publishResult,v=p.verification||{state:'unknown',detail:'尚未核對公開網站。'};
 return '<div class="notice"><strong>'+escape(v.state==='live'?'公開網站已驗證更新':v.state==='pending'?'已提交・公開網站尚未同步':'已提交・公開狀態未確認')+'</strong><p>'+escape(p.unchanged?'GitHub 檔案已是相同版本。':'已確認 '+p.count+' 個檔案變更提交。')+'</p><p>'+escape(v.detail)+'</p><p>發佈位置：'+escape(p.branch||'')+' /'+escape(p.folder||'')+'</p><p><a href="'+escape(p.commitUrl)+'" target="_blank" rel="noopener">查看提交紀錄</a> · <a href="https://github.com/shinyu-0924/ShinYu.github.io/actions" target="_blank" rel="noopener">查看 Pages 建置</a> · <a href="'+escape(p.website)+'" target="_blank" rel="noopener">GitHub 公開作品集</a></p>'+btn('重新檢查公開網站','verify-live','secondary')+'</div>';
}
function updatePublishSummary(){
 q('#pub-summary').textContent='儲存庫：'+GH.owner+'/'+GH.repo+'\n分支：'+settings.branch+'　資料夾：/'+settings.folder+'\n模式：完整網站更新（同名檔案覆蓋、保留其他檔案與歷史）。';
}
function openPublish(){
 if(publishing||exporting||checking)return;
 checkedSource=null;updatePublishSummary();
 q('#token').value='';q('#confirm-publish').checked=false;q('#publish-progress').textContent='';
 q('#check-status').textContent='先檢查實際發佈來源，再確認提交。檢查不會寫入 GitHub。';
 q('#publish-confirm').disabled=true;pub.showModal();
}
q('#token').addEventListener('input',()=>{checkedSource=null;q('#confirm-publish').checked=false;q('#publish-confirm').disabled=true;q('#check-status').textContent='權杖已更改，請重新檢查。'});
q('#confirm-publish').addEventListener('change',()=>q('#publish-confirm').disabled=!checkedSource||!q('#confirm-publish').checked||checking||publishing);
q('#check-pages').onclick=async()=>{
 if(checking||publishing)return;
 const token=q('#token').value.trim();if(!token){q('#check-status').textContent='請先輸入 GitHub 權杖。';return}
 checking=true;checkedSource=null;q('#check-pages').disabled=true;q('#publish-confirm').disabled=true;q('#token').readOnly=true;q('#confirm-publish').checked=false;
 const msg=q('#check-status');msg.textContent='正在檢查…';
 try{
  const info=await GH.inspect({token,onProgress:x=>msg.textContent=x});
  settings={branch:info.branch,folder:info.folder};persistSettings();checkedSource=info;updatePublishSummary();
  const latest=info.buildStatus?' 最近建置：'+info.buildStatus+'。':'';
  msg.textContent='已驗證儲存庫與 Pages 讀取權限，並套用實際發佈來源：'+info.branch+' /'+info.folder+'。'+latest+(info.buildError?' 建置訊息：'+info.buildError:'')+' 寫入權限須在實際提交時確認。';
  if(q('#branch'))q('#branch').value=info.branch;if(q('#folder'))q('#folder').value=info.folder;
 }catch(err){msg.textContent=err.message+'。尚未寫入 GitHub。'}
 finally{checking=false;q('#check-pages').disabled=false;q('#token').readOnly=false;q('#publish-confirm').disabled=!checkedSource||!q('#confirm-publish').checked}
};
q('#publish-form').onsubmit=async e=>{
 e.preventDefault();if(publishing||exporting||checking||!checkedSource||!q('#confirm-publish').checked||!q('#token').value.trim())return;
 publishing=true;const token=q('#token').value,submit=q('#publish-confirm');submit.disabled=true;submit.textContent='發佈中…';q('#token').readOnly=true;q('#check-pages').disabled=true;q('#publish-progress').classList.remove('error');
 try{await save();publishResult=await GH.publish({data:S.clone(data),branch:settings.branch,folder:settings.folder,token,onProgress:msg=>q('#publish-progress').textContent=msg});persistResult();pub.close();switchTab('publish')}
 catch(err){q('#publish-progress').textContent=err.message+'。可改為下載 ZIP 自行上傳。';q('#publish-progress').classList.add('error')}
 finally{checkedSource=null;q('#token').value='';q('#token').readOnly=false;submit.disabled=true;submit.textContent='確認並發佈';q('#check-pages').disabled=false;q('#confirm-publish').checked=false;publishing=false}
};
pub.addEventListener('cancel',e=>{if(publishing||checking)e.preventDefault();else q('#token').value=''});
edit.addEventListener('cancel',()=>{editing=null});
document.addEventListener('click',async e=>{const tabBtn=e.target.closest('[data-tab]');if(tabBtn){switchTab(tabBtn.dataset.tab);return}const close=e.target.closest('[data-close]');if(close){edit.close();editing=null;return}if(e.target.closest('[data-pub-close]')){if(!publishing&&!checking){q('#token').value='';pub.close()}return}const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action,t=b.dataset.type,i=Number(b.dataset.index);
 if(a==='new')openEditor(t);
 if(a==='edit')openEditor(t,i);
 if(a==='goto')switchTab(b.dataset.section);
 if(a==='preview'){await save();window.open('index.html?draft=1'+(b.dataset.section?'#'+b.dataset.section:tab==='projects'?'#projects':tab==='profile'?'#about':tab==='resume'?'#resume':tab==='contact'?'#contact':tab==='theme'?'#about':''),'_blank','noopener')}
 if(a==='move'){const list=getList(t);let n=i+Number(b.dataset.direction);if(n>=0&&n<list.length){[list[i],list[n]]=[list[n],list[i]];await save();render()}}
 if(a==='remove'&&confirm('從目前草稿移除這筆資料？正式網站只有在發佈後才會更新。')){getList(t).splice(i,1);await save();render()}
 if(a==='batch')q('#batch-input').click();
 if(a==='export')download();
 if(a==='import')q('#backup-input').click();
 if(a==='reset'&&confirm('將本機草稿還原為目前網站版本？未發佈的修改會被清除。請先下載備份。')){data=S.validate(S.clone(await S.baseline()));await save();render()}
 if(a==='download-site')await downloadSite();
 if(a==='publish')openPublish();
 if(a==='verify-live'&&publishResult){b.disabled=true;b.textContent='檢查中…';try{publishResult.verification=await GH.verifyPublished(publishResult);persistResult();render()}catch(err){b.disabled=false;b.textContent='重新檢查公開網站';alert(err.message)}}
});
const initialTab=new URLSearchParams(location.search).get('tab');if(['overview','works','projects','profile','resume','videos','contact','theme','publish'].includes(initialTab))switchTab(initialTab);else render();
})();
