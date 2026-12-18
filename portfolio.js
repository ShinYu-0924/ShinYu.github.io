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
 function applyTheme(raw){
  const t=S.normalizeTheme(raw),body=document.body;
  for(const k of ['preset','cases','cover','spacing'])body.dataset[k]=t[k];body.dataset.workCols=String(t.columns);
  const colors={'--bg':t.background,'--ink':t.text,'--muted':t.text,'--accent':t.accent,'--blue':t.secondary,'--card':t.surface,'--accent2':t.surface,'--line':t.secondary,'--btn':t.accent,'--btnInk':S.onColor(t.accent),'--focus':t.accent,'--accent-ink':S.onColor(t.accent),'--blue-ink':S.onColor(t.secondary),'--radius':t.radius+'px','--work-cols':String(t.columns)};
  for(const [k,v] of Object.entries(colors))body.style.setProperty(k,v);
 }
 applyTheme(d.theme);
 if(isDraft)window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===parent&&e.data?.kind==='shinyu-theme-preview')applyTheme(e.data.theme)});
 document.title=p.name+'｜個人作品集';q('.brand-name').textContent=p.english+'.';q('.brand-sub').textContent=p.name;
 const coverName=p.coverName??p.english.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase());
 const coverSubtitle=p.coverSubtitle??"I'm a passionate project manager from Keelung",coverEmphasis=p.coverEmphasis??'project manager';
 q('#cover-name').textContent=coverName;
 const hi=coverEmphasis?coverSubtitle.indexOf(coverEmphasis):-1;
 q('#cover-subtitle').innerHTML=hi>=0?esc(coverSubtitle.slice(0,hi))+'<span>'+esc(coverEmphasis)+'</span>'+esc(coverSubtitle.slice(hi+coverEmphasis.length)):esc(coverSubtitle);
 const coverArt=works.find(w=>w.featured&&S.image(w.imageData||w.image||w.thumbnail))||works.find(w=>S.image(w.imageData||w.image||w.thumbnail));
 q('#home').insertAdjacentHTML('beforeend','<div class="theme-cover-visual"><div class="cover-portrait">'+image(p.portraitData||p.photo,p.name+'個人照片')+'</div>'+(coverArt?'<div class="cover-art">'+image(coverArt.imageData||coverArt.image||coverArt.thumbnail,coverArt.title+'作品')+'</div>':'')+'</div>');
 const metric=(m,i)=>'<article class="result-metric '+(m.color==='blue'?'metric-blue':'metric-mint')+'"><div class="result-number">'+esc(m.value)+' <span>'+esc(m.unit)+'</span></div><h3>'+text(m.label)+'</h3>'+(m.note?'<p>'+text(m.note)+'</p>':'')+'</article>';
 const project=(w,i)=>'<article class="case-entry '+(i%2?'case-blue':'case-mint')+'"><h3><button type="button" class="case-heading" data-detail="'+esc(w.id)+'" aria-label="'+esc('查看'+w.title+'詳細資訊')+'">'+esc(w.title)+'</button></h3><div class="case-rule"></div><p>'+text(w.description)+'</p></article>';
 const work=(w)=>'<button type="button" class="work" data-category="'+esc(w.category)+'" data-detail="'+esc(w.id)+'"><div class="work-img">'+image(w.imageData||w.thumbnail||w.image,w.title+'作品')+'</div><div class="work-caption"><h3>'+esc(w.title)+'</h3><span>'+esc(w.category)+'</span></div></button>';
 const video=(w)=>S.safeLink(w.link)?'<a class="video-card" href="'+esc(S.safeLink(w.link))+'" target="_blank" rel="noopener noreferrer"><span class="play" aria-hidden="true">▶</span><div><h4>'+esc(w.title)+'</h4><p>'+text(w.description)+'</p><span class="video-action">觀看作品</span></div></a>':'';
 const timeline=(w,education=false)=>{
  const title=education?[w.organization,w.role].filter(Boolean).join(' '):w.role||w.organization;
  return '<article class="resume-entry"><h4>'+esc(title)+'</h4><time class="resume-date">'+esc(w.period)+'</time>'+(!education&&w.role&&w.organization?'<p class="resume-org">'+esc(w.organization)+'</p>':'')+(w.description?(education?'<p class="resume-description">'+text(w.description)+'</p>':'<ul class="resume-duties">'+S.experienceLines(w.description).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>'):'')+'</article>'
 };
 const resume='<section class="section career-section" id="resume">'+head('RESUME','學經歷')+
 '<div class="career-grid resume-grid"><section class="timeline resume-education" aria-labelledby="education-title"><h3 id="education-title">Education <span>學歷</span></h3><div class="resume-track">'+d.education.map(w=>timeline(w,true)).join('')+'</div></section>'+
 '<section class="timeline resume-experience" aria-labelledby="experience-title"><h3 id="experience-title">Professional Experience <span>工作經歷</span></h3><div class="resume-track">'+d.experience.map(w=>timeline(w,false)).join('')+'</div></section>'+
 '</div></section>';
 const qualification='<div class="resume-qualifications about-qualifications">'+((p.skills||[]).length?'<section class="skills-panel resume-skills" aria-label="專業技能"><h3>專業技能</h3><div class="core-skills resume-tags">'+(p.skills||[]).map((x,i)=>'<span class="'+(i%2?'skill-blue':'skill-mint')+'">'+esc(x)+'</span>').join('')+'</div></section>':'')+((p.certificates||[]).length?'<section class="resume-credentials"><h3>專業證照</h3><ul class="resume-certificates">'+(p.certificates||[]).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></section>':'')+'</div>';
 const cats=[...new Set(works.map(w=>w.category).filter(Boolean))];
 const headlineParts=String(p.headline||'').split(/(?<=，|\n)/);const headline= headlineParts.length>1?esc(headlineParts.shift())+'<span>'+text(headlineParts.join(''))+'</span>':text(p.headline);
 const about='<section class="section about-page" id="about">'+head('ABOUT ME','關於我')+'<div class="about-layout"><div class="portrait-frame">'+image(p.portraitData||p.photo,p.name+'個人照片')+'<div class="portrait-caption"><h3>'+esc(p.name)+'　'+esc(p.english)+'</h3><p>'+esc(p.tagline)+'</p></div></div><div class="profile-copy"><h2 class="profile-headline">'+headline+'</h2>'+(p.affiliation?'<p class="affiliation">'+esc(p.affiliation)+'</p>':'')+'<p class="profile-intro">'+text(p.intro)+'</p>'+((p.coreSkills||[]).length?'<h3 class="core-title">核心專長</h3><div class="core-skills">'+p.coreSkills.map((skill,i)=>'<span class="'+(i%2?'skill-blue':'skill-mint')+'">'+esc(skill)+'</span>').join('')+'</div>':'')+'</div></div>'+qualification+'</section>';
 const projectsPage='<section class="section projects-page" id="projects">'+head('PROJECTS',page.title,page.subtitle)+'<div class="results-grid">'+metrics.map(metric).join('')+'</div>'+(projects.length?'<section class="case-section" aria-label="'+esc(page.caseTitle)+'"><h3 class="cases-title">'+esc(page.caseTitle)+'</h3><div class="case-grid">'+projects.map(project).join('')+'</div></section>':'')+(page.note?'<p class="data-note">'+text(page.note)+'</p>':'')+'</section>';
 const c=d.contact,validEmail=/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email||'');
 const contact='<footer id="contact"><div class="contact-page"><div class="contact-copy"><span class="section-kicker">CONTACT</span><h2>'+esc(c.title)+'</h2>'+(c.intro?'<p class="contact-intro">'+text(c.intro)+'</p>':'')+(c.location?'<p class="contact-location">'+esc(c.location)+'</p>':'')+'</div><div class="contact-options">'+(c.showEmail&&validEmail?'<a class="contact-option" href="mailto:'+esc(p.email)+'"><strong>'+esc(c.emailLabel||'電子郵件聯繫')+'</strong>'+(c.displayEmail?'<span>'+esc(p.email)+'</span>':'')+'</a>':'')+(c.phone?'<a class="contact-option" href="tel:'+esc(c.phone.replace(/[^+0-9]/g,''))+'"><strong>電話聯繫</strong><span>'+esc(c.phone)+'</span></a>':'')+c.links.map(l=>'<a class="contact-option" href="'+esc(S.safeLink(l.url))+'" target="_blank" rel="noopener noreferrer"><strong>'+esc(l.label)+'</strong></a>').join('')+'<a class="textlink contact-home" href="#home">返回首頁</a></div></div><div class="footer-bottom"><span>© '+esc(p.name)+' '+esc(p.english)+'</span></div></footer>';
 root.innerHTML=about+projectsPage+resume+'<section class="section works-section" id="portfolio">'+head('PORTFOLIO','精選作品','平面設計、節慶設計、數位應用與多媒體案例。')+'<div class="portfolio-toolbar"><div class="filters" aria-label="作品分類"><button type="button" class="filter active" data-filter="all" aria-pressed="true">全部作品</button>'+cats.map(c=>'<button type="button" class="filter" data-filter="'+esc(c)+'" aria-pressed="false">'+esc(c)+'</button>').join('')+'</div><button type="button" class="slideshow-launch" id="slideshow-launch"><span aria-hidden="true">▶</span> 播放幻燈片</button></div><div class="work-grid">'+(works.length?works.map(work).join(''):'<p class="empty">目前尚無作品</p>')+'</div><div class="media-head"><h3>數位與多媒體案例</h3><span>影片作品</span></div><div class="video-grid">'+d.videos.map(video).join('')+'</div></section>'+contact;
 const pageIds=['home','about','resume','projects','portfolio','contact'];
 function showPage(){
  const requested=location.hash.slice(1);const active=pageIds.includes(requested)?requested:'home';
  q('#home').hidden=active!=='home';q('.mainnav').hidden=active==='home';root.hidden=active==='home';
  for(const id of pageIds.slice(1)){const el=document.getElementById(id);if(el)el.hidden=id!==active}
  document.querySelectorAll('.mainnav a[href^="#"],.cover-nav a[href^="#"]').forEach(a=>{if(a.getAttribute('href')==='#'+active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  window.scrollTo({top:0,behavior:'instant'});
 }
 window.addEventListener('hashchange',showPage);showPage();if(isDraft&&parent!==window)parent.postMessage({kind:'shinyu-theme-ready'},location.origin);
 const all=[...projects,...works];const dialog=q('#detail-dialog');let priorFocus;
 function openDetail(id){let w=all.find(x=>x.id===id);if(!w)return;priorFocus=document.activeElement;let body=q('#dialog-body');body.innerHTML='<span class="section-kicker">'+esc(w.category)+'</span><h2 id="dialog-title">'+esc(w.title)+'</h2>'+(w.value?'<p class="detail-result"><strong>'+esc(w.value)+'</strong> '+esc(w.label)+'</p>':'')+'<p>'+text(w.description)+'</p>'+(w.image||w.imageData?image(w.imageData||w.image,w.title+'完整作品','dialog-img'):'')+(Array.isArray(w.facts)?'<ul>'+w.facts.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+(w.detail?'<p>'+text(w.detail)+'</p>':'')+(S.safeLink(w.link)?'<p><a class="textlink" target="_blank" rel="noopener noreferrer" href="'+esc(S.safeLink(w.link))+'">查看相關連結</a></p>':'');dialog.showModal();dialog.querySelector('.close').focus()}
 const gallery=q('#gallery-dialog'),stage=q('#gallery-stage'),thumbs=q('#gallery-thumbs');
 const photo=w=>S.image(w.imageData||w.image||w.thumbnail);
 let category='all',slides=[],slideIndex=0,timer=null,playing=false,galleryFocus=null,touchStart=null;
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
  slideIndex=(n+slides.length)%slides.length;const w=slides[slideIndex];
  q('#gallery-title').textContent=w.title;
  q('#gallery-category').textContent=w.category||'作品';
  q('#gallery-counter').textContent=(slideIndex+1)+' / '+slides.length;
  const img=q('#gallery-image');img.alt=w.title+'完整作品';img.src=photo(w);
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
  stopPlay();gallery.showModal();document.body.classList.add('gallery-is-open');renderSlide(idx);q('#gallery-close').focus({preventScroll:true});if(autoplay)startPlay();return true;
 }
 function manualSlide(i){stopPlay();renderSlide(i)}
 q('#gallery-prev').onclick=()=>manualSlide(slideIndex-1);
 q('#gallery-next').onclick=()=>manualSlide(slideIndex+1);
 q('#gallery-play').onclick=()=>playing?stopPlay():startPlay();
 q('#gallery-close').onclick=()=>gallery.close();
 q('#slideshow-launch').onclick=()=>openGallery(null,true);
 thumbs.addEventListener('click',e=>{const b=e.target.closest('[data-slide-index]');if(b)manualSlide(Number(b.dataset.slideIndex))});
 gallery.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();manualSlide(slideIndex-1)}else if(e.key==='ArrowRight'){e.preventDefault();manualSlide(slideIndex+1)}else if(e.key==='Home'){e.preventDefault();manualSlide(0)}else if(e.key==='End'){e.preventDefault();manualSlide(slides.length-1)}});
 stage.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!e.target.closest('button'))touchStart={x:e.clientX,y:e.clientY}});
 stage.addEventListener('pointerup',e=>{if(touchStart){const dx=e.clientX-touchStart.x,dy=e.clientY-touchStart.y;touchStart=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.3)manualSlide(slideIndex+(dx<0?1:-1))}});
 stage.addEventListener('pointercancel',()=>touchStart=null);
 gallery.addEventListener('click',e=>{if(e.target===gallery)gallery.close()});
 gallery.addEventListener('close',()=>{stopPlay();document.body.classList.remove('gallery-is-open');galleryFocus?.focus({preventScroll:true})});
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
