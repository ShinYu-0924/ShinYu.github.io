'use strict';
(async()=>{
 const S=window.PortfolioStore;
 const q=s=>document.querySelector(s);const root=q('#site');
 const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 const image=(url,alt,cl='')=>S.image(url)?'<img class="'+cl+'" src="'+esc(S.image(url))+'" alt="'+esc(alt)+'" loading="lazy">':'<div class="empty">尚無圖片</div>';
 const text=(v)=>esc(v).replace(/\n/g,'<br>');
 const head=(k,t,d='')=>'<div class="section-head"><div><span class="section-kicker">'+esc(k)+'</span><h2>'+esc(t)+'</h2></div>'+(d?'<p>'+esc(d)+'</p>':'')+'</div>';
 const datum=await S.baseline().catch(e=>{root.innerHTML='<div class="public-error">'+esc(e.message)+'</div>';return null});if(!datum)return;
 let d=datum;const isDraft=new URLSearchParams(location.search).get('draft')==='1';if(isDraft){try{d=(await S.read())||datum}catch{}q('#draftnotice').innerHTML='<div class="draft-bar">本機草稿預覽（未公開）</div>';}
 try{S.validate(d)}catch(e){root.innerHTML='<div class="public-error">'+esc(e.message)+'</div>';return}
 const p=d.profile,metrics=d.metrics||[],projects=d.projects||[],works=d.works||[],page=d.projectPage;

 // Theme comes from validated site data: the same content works across all three styles.
 const th=d.theme||{};
 document.body.classList.remove('theme-h','theme-b','theme-c','cover-original','cover-themed','cover-photo');
 document.body.classList.add('theme-'+th.preset,'cover-'+th.coverMode,'cases-'+th.cases);
 for(const [key,val] of Object.entries({'--bg':th.background,'--ink':th.ink,'--muted':th.muted,'--accent':th.accent,'--blue':th.second,'--line':th.preset==='c'?'#DDD3C7':'#3E5860','--card':th.card,'--coverBg':th.coverBg,'--coverBrush':th.coverBrush,'--coverInk':th.coverInk,'--radius':th.radius+'px'}))document.body.style.setProperty(key,val);
 document.body.style.setProperty('--portfolio-columns',String(th.columns));
 const coverEl=q('.original-cover');if(th.coverMode==='photo'&&S.image(th.coverImageData||th.coverImage))coverEl.style.backgroundImage='linear-gradient(90deg,rgba(4,13,17,.67),rgba(4,13,17,.12)),url("'+S.image(th.coverImageData||th.coverImage)+'")';

 document.title=p.name+'｜個人作品集';q('.brand-name').textContent=p.english+'.';q('.brand-sub').textContent=p.name;
 const coverName=p.coverName??p.english.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase());
 const coverSubtitle=p.coverSubtitle??"I'm a passionate project manager from Keelung",coverEmphasis=p.coverEmphasis??'project manager';
 q('#cover-name').textContent=coverName;
 const hi=coverEmphasis?coverSubtitle.indexOf(coverEmphasis):-1;
 q('#cover-subtitle').innerHTML=hi>=0?esc(coverSubtitle.slice(0,hi))+'<span>'+esc(coverEmphasis)+'</span>'+esc(coverSubtitle.slice(hi+coverEmphasis.length)):esc(coverSubtitle);
 const metric=(m,i)=>'<article class="result-metric '+(m.color==='blue'?'metric-blue':'metric-mint')+'"><div class="result-number">'+esc(m.value)+' <span>'+esc(m.unit)+'</span></div><h3>'+text(m.label)+'</h3>'+(m.note?'<p>'+text(m.note)+'</p>':'')+'</article>';
 const project=(w,i)=>'<article class="case-entry '+(i%2?'case-blue':'case-mint')+'"><h3><button type="button" class="case-heading" data-detail="'+esc(w.id)+'" aria-label="'+esc('查看'+w.title+'詳細資訊')+'">'+esc(w.title)+'</button></h3><div class="case-rule"></div><p>'+text(w.description)+'</p></article>';
 const work=(w)=>'<button type="button" class="work" data-category="'+esc(w.category)+'" data-detail="'+esc(w.id)+'" aria-label="查看 '+esc(w.title)+' 完整作品與縮放檢視"><div class="work-img">'+image(w.imageData||w.thumbnail||w.image,w.title+'作品')+'<span class="work-zoom-hint" aria-hidden="true">⤢ 查看細節</span></div><div class="work-caption"><h3>'+esc(w.title)+'</h3><span>'+esc(w.category)+'</span></div></button>';
 const video=(w)=>S.safeLink(w.link)?'<a class="video-card" href="'+esc(S.safeLink(w.link))+'" target="_blank" rel="noopener noreferrer"><span class="play" aria-hidden="true">▶</span><div><h4>'+esc(w.title)+'</h4><p>'+text(w.description)+'</p><span class="video-action">觀看作品</span></div></a>':'';
 const timeline=(w,education=false)=>{
  const title=education?[w.organization,w.role].filter(Boolean).join(' '):w.role||w.organization;
  return '<article class="resume-entry"><h4>'+esc(title)+'</h4><time class="resume-date">'+esc(w.period)+'</time>'+(!education&&w.role&&w.organization?'<p class="resume-org">'+esc(w.organization)+'</p>':'')+(w.description?(education?'<p class="resume-description">'+text(w.description)+'</p>':'<ul class="resume-bullets">'+String(w.description).split(/\r?\n/).filter(Boolean).map(x=>'<li>'+esc(x.replace(/^[•・-]\s*/,''))+'</li>').join('')+'</ul>'):'')+'</article>'
 };
 const resume='<section class="section career-section" id="resume">'+head('RESUME','學經歷')+
 '<div class="career-grid resume-grid"><section class="timeline resume-education" aria-labelledby="education-title"><h3 id="education-title">Education <span>學歷</span></h3><div class="resume-track">'+d.education.map(w=>timeline(w,true)).join('')+'</div></section>'+
 '<section class="timeline resume-experience" aria-labelledby="experience-title"><h3 id="experience-title">Professional Experience <span>工作經歷</span></h3><div class="resume-track">'+d.experience.map(w=>timeline(w,false)).join('')+'</div></section>'+
 '</div></section>';
 const cats=[...new Set(works.map(w=>w.category).filter(Boolean))];
 const headlineParts=String(p.headline||'').split(/(?<=，|\n)/);const headline= headlineParts.length>1?esc(headlineParts.shift())+'<span>'+text(headlineParts.join(''))+'</span>':text(p.headline);
 const aboutMode=['right-stack','right-grid','bottom-grid'].includes(p.aboutLayout)?p.aboutLayout:'right-stack';
 const aboutSkills=(p.skills||[]).length?'<section class="about-detail-group" aria-labelledby="about-skills-title"><h3 id="about-skills-title" class="about-detail-heading">專業技能</h3><div class="core-skills about-skills">'+p.skills.map((skill,i)=>'<span class="'+(i%2?'skill-blue':'skill-mint')+'">'+esc(skill)+'</span>').join('')+'</div></section>':'';
 const aboutCerts=(p.certificates||[]).length?'<section class="about-detail-group" aria-labelledby="about-certs-title"><h3 id="about-certs-title" class="about-detail-heading">專業證照</h3><ul class="about-certificates">'+p.certificates.map(cert=>'<li>'+esc(cert)+'</li>').join('')+'</ul></section>':'';
 const aboutDetails=aboutSkills||aboutCerts?'<div class="about-detail-container">'+aboutSkills+aboutCerts+'</div>':'';
 const about='<section class="section about-page about-mode-'+aboutMode+'" id="about">'+head('ABOUT ME','關於我')+'<div class="about-layout"><div class="portrait-frame">'+image(p.portraitData||p.photo,p.name+'個人照片')+'<div class="portrait-caption"><h3>'+esc(p.name)+'　'+esc(p.english)+'</h3><p>'+esc(p.tagline)+'</p></div></div><div class="profile-copy"><h2 class="profile-headline">'+headline+'</h2>'+(p.affiliation?'<p class="affiliation">'+esc(p.affiliation)+'</p>':'')+'<p class="profile-intro">'+text(p.intro)+'</p>'+((p.coreSkills||[]).length?'<h3 class="core-title">核心專長</h3><div class="core-skills">'+p.coreSkills.map((skill,i)=>'<span class="'+(i%2?'skill-blue':'skill-mint')+'">'+esc(skill)+'</span>').join('')+'</div>':'')+(aboutMode==='bottom-grid'?'':aboutDetails)+'</div></div>'+(aboutMode==='bottom-grid'&&aboutDetails?'<div class="about-below-content">'+aboutSkills+aboutCerts+'</div>':'')+'</section>';
 const projectsPage='<section class="section projects-page" id="projects">'+head('PROJECTS',page.title,page.subtitle)+'<div class="results-grid">'+metrics.map(metric).join('')+'</div>'+(projects.length?'<section class="case-section" aria-label="'+esc(page.caseTitle)+'"><h3 class="cases-title">'+esc(page.caseTitle)+'</h3><div class="case-grid">'+projects.map(project).join('')+'</div></section>':'')+(page.note?'<p class="data-note">'+text(page.note)+'</p>':'')+'</section>';
 root.innerHTML=about+projectsPage+resume+'<section class="section works-section" id="portfolio">'+head('PORTFOLIO','精選作品','平面設計、節慶設計、數位應用與多媒體案例。')+'<div class="portfolio-toolbar"><div class="filters" aria-label="作品分類"><button type="button" class="filter active" data-filter="all" aria-pressed="true">全部作品</button>'+cats.map(c=>'<button type="button" class="filter" data-filter="'+esc(c)+'" aria-pressed="false">'+esc(c)+'</button>').join('')+'</div><button type="button" class="slideshow-launch" id="slideshow-launch"><span aria-hidden="true">▶</span> 播放幻燈片</button></div><div class="work-grid">'+(works.length?works.map(work).join(''):'<p class="empty">目前尚無作品</p>')+'</div><div class="media-head"><h3>數位與多媒體案例</h3><span>影片作品</span></div><div class="video-grid">'+d.videos.map(video).join('')+'</div></section><footer id="contact"><div class="footer-inner"><div><span class="section-kicker">CONTACT</span><h2>'+esc(d.contact.title)+'</h2><p>'+text(d.contact.intro)+'</p>'+(d.contact.location?'<p class="contact-extra">'+esc(d.contact.location)+'</p>':'')+(d.contact.phone?'<p class="contact-extra">'+esc(d.contact.phone)+'</p>':'')+'</div><div class="footer-cta">'+(d.contact.showEmail&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.contact.email)?'<a class="primary-btn" href="mailto:'+esc(d.contact.email)+'">電子郵件聯繫</a>':'')+(d.contact.links||[]).filter(x=>S.safeLink(x.url)).map(x=>'<a class="textlink" href="'+esc(S.safeLink(x.url))+'" target="_blank" rel="noopener noreferrer">'+esc(x.label)+'</a>').join('')+'<a class="textlink" href="#home">返回首頁</a></div></div><div class="footer-bottom"><span>© '+esc(p.name)+' '+esc(p.english)+'</span></div></footer>';
 const pageIds=['home','about','resume','projects','portfolio','contact'];
 function showPage(){
  const requested=location.hash.slice(1);const active=pageIds.includes(requested)?requested:'home';
  q('#home').hidden=active!=='home';q('.mainnav').hidden=active==='home';root.hidden=active==='home';
  for(const id of pageIds.slice(1)){const el=document.getElementById(id);if(el)el.hidden=id!==active}
  document.querySelectorAll('.mainnav a[href^="#"],.cover-nav a[href^="#"]').forEach(a=>{if(a.getAttribute('href')==='#'+active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  window.scrollTo({top:0,behavior:'instant'});
 }
 window.addEventListener('hashchange',showPage);showPage();
 const all=[...projects,...works];const dialog=q('#detail-dialog');let priorFocus;
 function openDetail(id){let w=all.find(x=>x.id===id);if(!w)return;priorFocus=document.activeElement;let body=q('#dialog-body');body.innerHTML='<span class="section-kicker">'+esc(w.category)+'</span><h2 id="dialog-title">'+esc(w.title)+'</h2>'+(w.value?'<p class="detail-result"><strong>'+esc(w.value)+'</strong> '+esc(w.label)+'</p>':'')+'<p>'+text(w.description)+'</p>'+(w.image||w.imageData?image(w.imageData||w.image,w.title+'完整作品','dialog-img'):'')+(Array.isArray(w.facts)?'<ul>'+w.facts.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+(w.detail?'<p>'+text(w.detail)+'</p>':'')+(S.safeLink(w.link)?'<p><a class="textlink" target="_blank" rel="noopener noreferrer" href="'+esc(S.safeLink(w.link))+'">查看相關連結</a></p>':'');dialog.showModal();dialog.querySelector('.close').focus()}
 const gallery=q('#gallery-dialog'),stage=q('#gallery-stage'),thumbs=q('#gallery-thumbs'),picture=q('#gallery-picture'),viewedImg=q('#gallery-image');
 const photo=w=>S.image(w.imageData||w.image||w.thumbnail);
 let category='all',slides=[],slideIndex=0,timer=null,playing=false,galleryFocus=null;
 // The image remains inside its existing <dialog>; only its magnification/pan changes.
 // Clamps keep panning focused on actual picture content, not empty margins.
 const MIN_ZOOM=1,MAX_ZOOM=5;
 let zoom=1,panX=0,panY=0,lastDragMoved=false,preventNextTap=false;
 const pointers=new Map();let dragStart=null,pinchStart=null;
 function clampPan(){
  if(zoom<=1){panX=0;panY=0;return}
  const w=picture.clientWidth,h=picture.clientHeight;
  if(!w||!h||!viewedImg.naturalWidth||!viewedImg.naturalHeight)return;
  const scale=Math.min(w/viewedImg.naturalWidth,h/viewedImg.naturalHeight);
  const visibleW=viewedImg.naturalWidth*scale,visibleH=viewedImg.naturalHeight*scale;
  const mx=Math.max(0,(visibleW*zoom-w)/2),my=Math.max(0,(visibleH*zoom-h)/2);
  panX=Math.max(-mx,Math.min(mx,panX));panY=Math.max(-my,Math.min(my,panY));
 }
 function applyZoom(){
  clampPan();
  viewedImg.style.transform='translate('+panX+'px,'+panY+'px) scale('+zoom+')';
  picture.classList.toggle('is-zoomed',zoom>1);
  q('#gallery-zoom-level').textContent=Math.round(zoom*100)+'%';
  q('#gallery-zoom-out').disabled=zoom<=MIN_ZOOM;
  q('#gallery-zoom-in').disabled=zoom>=MAX_ZOOM;
  q('#gallery-reset').disabled=zoom===1;
 }
 function setZoom(value,manual=true){
  if(manual)stopPlay();
  zoom=Math.max(MIN_ZOOM,Math.min(MAX_ZOOM,Math.round(value*4)/4));
  applyZoom();
 }
 function resetZoom(){zoom=1;panX=panY=0;pointers.clear();dragStart=pinchStart=null;applyZoom()}
 function syncFullscreen(){
  const on=document.fullscreenElement===gallery||gallery.classList.contains('gallery-fullscreen-fallback');
  const button=q('#gallery-fullscreen');button.setAttribute('aria-pressed',String(on));
  button.textContent=on?'⛶ 離開全螢幕':'⛶ 全螢幕';
  requestAnimationFrame(applyZoom);
 }
 async function toggleFullscreen(){
  if(document.fullscreenElement===gallery){await document.exitFullscreen();return}
  if(gallery.classList.contains('gallery-fullscreen-fallback')){gallery.classList.remove('gallery-fullscreen-fallback');syncFullscreen();return}
  if(gallery.requestFullscreen){try{await gallery.requestFullscreen();syncFullscreen();return}catch(e){/* In-app browsers may deny Fullscreen API. */}}
  gallery.classList.add('gallery-fullscreen-fallback');syncFullscreen();
 }
 document.addEventListener('fullscreenchange',syncFullscreen);
 q('#gallery-zoom-in').onclick=()=>setZoom(zoom+.5);
 q('#gallery-zoom-out').onclick=()=>setZoom(zoom-.5);
 q('#gallery-reset').onclick=()=>{stopPlay();resetZoom()};
 q('#gallery-fullscreen').onclick=toggleFullscreen;
 q('#gallery-focus').onclick=()=>{
  const next=gallery.classList.toggle('gallery-focus');
  q('#gallery-focus').setAttribute('aria-pressed',String(next));
  q('#gallery-focus').textContent=next?'顯示說明':'專注檢視';
  requestAnimationFrame(applyZoom);
 };
 viewedImg.addEventListener('load',applyZoom);
 window.addEventListener('resize',()=>{if(gallery.open)applyZoom()});
 // Scroll to zoom, drag to pan, pinch on touch, and tap/double-click to magnify.
 picture.addEventListener('wheel',e=>{if(!gallery.open)return;e.preventDefault();setZoom(zoom+(e.deltaY<0?.5:-.5))},{passive:false});
 picture.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  picture.setPointerCapture?.(e.pointerId);
  if(pointers.size===1){dragStart={x:e.clientX,y:e.clientY,panX,panY};lastDragMoved=false;preventNextTap=false}
  if(pointers.size===2){
   const pts=[...pointers.values()];pinchStart={distance:Math.hypot(pts[1].x-pts[0].x,pts[1].y-pts[0].y)||1,zoom};
   preventNextTap=true;stopPlay()
  }
 });
 picture.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===2&&pinchStart){
   const pts=[...pointers.values()],distance=Math.hypot(pts[1].x-pts[0].x,pts[1].y-pts[0].y)||1;
   setZoom(pinchStart.zoom*distance/pinchStart.distance);return
  }
  if(zoom>1&&dragStart){
   const dx=e.clientX-dragStart.x,dy=e.clientY-dragStart.y;
   if(Math.hypot(dx,dy)>7){lastDragMoved=true;preventNextTap=true}
   panX=dragStart.panX+dx;panY=dragStart.panY+dy;applyZoom()
  }
 });
 function endPointer(e){
  const start=dragStart;const wasSingle=pointers.size===1;
  pointers.delete(e.pointerId);
  if(wasSingle&&zoom===1&&e.pointerType==='touch'&&start&&!preventNextTap){
   const dx=e.clientX-start.x,dy=e.clientY-start.y;
   if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.3){preventNextTap=true;manualSlide(slideIndex+(dx<0?1:-1))}
  }
  if(pointers.size<2)pinchStart=null;
  if(!pointers.size)dragStart=null;
 }
 picture.addEventListener('pointerup',endPointer);
 picture.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);pinchStart=null;dragStart=null;preventNextTap=true});
 picture.addEventListener('click',()=>{if(preventNextTap||lastDragMoved){preventNextTap=lastDragMoved=false;return}setZoom(zoom===1?2:1)});

 const filtered=()=>works.filter(w=>(category==='all'||w.category===category)&&photo(w));
 function syncLaunch(){const launch=q('#slideshow-launch');launch.disabled=!filtered().length}
 function updatePlay(){
  q('#gallery-play-icon').textContent=playing?'Ⅱ':'▶';
  q('#gallery-play-label').textContent=playing?'暫停':'播放';
  q('#gallery-play').setAttribute('aria-label',playing?'暫停自動播放':'自動播放');
  q('#gallery-play').disabled=slides.length<2;
 }
 function stopPlay(){if(timer!==null){clearInterval(timer);timer=null}playing=false;updatePlay()}
 function startPlay(){if(slides.length<2)return;stopPlay();playing=true;updatePlay();timer=setInterval(()=>renderSlide(slideIndex+1),4000)}
 function renderSlide(n){
  if(!slides.length)return;
  slideIndex=(n+slides.length)%slides.length;const w=slides[slideIndex];resetZoom();
  q('#gallery-title').textContent=w.title;
  q('#gallery-category').textContent=w.category||'作品';
  q('#gallery-counter').textContent=(slideIndex+1)+' / '+slides.length;
  const img=q('#gallery-image');img.alt=w.title+'完整作品';img.src=photo(w);
  const orig=q('#gallery-original'),full=photo(w);
  orig.hidden=!full||full.startsWith('data:');
  if(!orig.hidden)orig.href=full;else orig.removeAttribute('href');
  q('#gallery-description').textContent=w.description||'';
  const link=q('#gallery-link'),href=S.safeLink(w.link);link.hidden=!href;if(href)link.href=href;else link.removeAttribute('href');
  q('#gallery-prev').disabled=q('#gallery-next').disabled=slides.length<2;
  thumbs.querySelectorAll('button').forEach((b,i)=>{b.classList.toggle('selected',i===slideIndex);b.setAttribute('aria-current',i===slideIndex?'true':'false')});
  const current=thumbs.querySelectorAll('button')[slideIndex];
  if(current)thumbs.scrollLeft=current.offsetLeft-thumbs.offsetLeft-(thumbs.clientWidth-current.offsetWidth)/2;
  if(slides.length>1){const preload=new Image();preload.src=photo(slides[(slideIndex+1)%slides.length])}
 }
 function openGallery(id,autoplay=false,allCategories=false){
  slides=allCategories?works.filter(photo):filtered();if(!slides.length)return false;
  const idx=id===null?0:slides.findIndex(w=>w.id===id);if(idx<0)return false;
  galleryFocus=document.activeElement;
  thumbs.innerHTML=slides.map((w,i)=>'<button type="button" class="gallery-thumb" data-slide-index="'+i+'" aria-label="瀏覽 '+esc(w.title)+'">'+image(w.imageData||w.thumbnail||w.image,w.title+'縮圖')+'</button>').join('');
  stopPlay();gallery.showModal();document.body.classList.add('gallery-is-open');gallery.classList.remove('gallery-focus');q('#gallery-focus').setAttribute('aria-pressed','false');q('#gallery-focus').textContent='專注檢視';renderSlide(idx);q('#gallery-close').focus({preventScroll:true});if(autoplay)startPlay();return true;
 }
 function manualSlide(i){stopPlay();renderSlide(i)}
 q('#gallery-prev').onclick=()=>manualSlide(slideIndex-1);
 q('#gallery-next').onclick=()=>manualSlide(slideIndex+1);
 q('#gallery-play').onclick=()=>playing?stopPlay():startPlay();
 q('#gallery-close').onclick=()=>gallery.close();
 q('#slideshow-launch').onclick=()=>openGallery(null,true);
 thumbs.addEventListener('click',e=>{const b=e.target.closest('[data-slide-index]');if(b)manualSlide(Number(b.dataset.slideIndex))});
 gallery.addEventListener('keydown',e=>{
  if(e.target.matches('input,textarea,select'))return;
  if(e.key==='ArrowLeft'){e.preventDefault();manualSlide(slideIndex-1)}
  else if(e.key==='ArrowRight'){e.preventDefault();manualSlide(slideIndex+1)}
  else if(e.key==='Home'){e.preventDefault();manualSlide(0)}
  else if(e.key==='End'){e.preventDefault();manualSlide(slides.length-1)}
  else if(e.key==='+'||e.key==='='||e.code==='NumpadAdd'){e.preventDefault();setZoom(zoom+.5)}
  else if(e.key==='-'||e.code==='NumpadSubtract'){e.preventDefault();setZoom(zoom-.5)}
  else if(e.key==='0'){e.preventDefault();stopPlay();resetZoom()}
  else if(e.key.toLowerCase()==='f'){e.preventDefault();toggleFullscreen()}
 });

 gallery.addEventListener('click',e=>{if(e.target===gallery)gallery.close()});
 gallery.addEventListener('close',()=>{stopPlay();resetZoom();gallery.classList.remove('gallery-focus','gallery-fullscreen-fallback');if(document.fullscreenElement===gallery)document.exitFullscreen().catch(()=>{});document.body.classList.remove('gallery-is-open');galleryFocus?.focus({preventScroll:true})});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&gallery.open)stopPlay()});
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-detail]');
  if(b){const w=works.find(x=>x.id===b.dataset.detail);if(!(w&&photo(w)&&openGallery(w.id,false,b.classList.contains('b-art'))))openDetail(b.dataset.detail)}
  const f=e.target.closest('[data-filter]');
  if(f){category=f.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>{x.classList.toggle('active',x===f);x.setAttribute('aria-pressed',x===f?'true':'false')});document.querySelectorAll('.work[data-category]').forEach(x=>x.hidden=category!=='all'&&category!==x.dataset.category);syncLaunch()}
 });
 syncLaunch();
 dialog.querySelector('.close').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});dialog.addEventListener('close',()=>priorFocus?.focus())
})();
