'use strict';
const $ = (selector, parent=document) => parent.querySelector(selector);
const $$ = (selector, parent=document) => [...parent.querySelectorAll(selector)];
let saved = new Set();
try { const value=JSON.parse(localStorage.getItem('secaipai-saved')||'[]'); if(Array.isArray(value))saved=new Set(value.filter(id=>notes.some(note=>note.id===id))); } catch {}
let activeFilter='all', currentArticle=null, toastTimeout, originFocus=null;
const dialog=$('#article-dialog');

function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('#toast').classList.remove('visible'),2600);}
function persistSaved(){try{localStorage.setItem('secaipai-saved',JSON.stringify([...saved]));return true;}catch{toast('当前浏览器无法保存收藏；本次浏览仍可使用。');return false;}}
function toggleSaved(id){if(saved.has(id)){saved.delete(id);toast('已移出收藏');}else{saved.add(id);toast('已收藏到当前浏览器');}persistSaved();renderNotes();updateSaveButton();}
function updateSaveButton(){if(!currentArticle||currentArticle.id==='sources')return;$('#save-note').textContent=saved.has(currentArticle.id)?'★ 已收藏':'☆ 收藏笔记';$('#save-note').setAttribute('aria-pressed',String(saved.has(currentArticle.id)));}

function renderNotes(){
  const focused=document.activeElement;
  const focusSelector=focused?.dataset.save?`[data-save="${focused.dataset.save}"]`:focused?.dataset.article&&focused.closest('#notes-grid')?`.card-open[data-article="${focused.dataset.article}"]`:null;
  const query=$('#note-search').value.trim().toLowerCase();
  const filtered=notes.filter(n=>(activeFilter==='all'||(activeFilter==='saved'?saved.has(n.id):n.category===activeFilter))&&[n.title,n.summary,n.category,n.body].join(' ').toLowerCase().includes(query));
  $('#notes-grid').innerHTML=filtered.map(n=>`<article class="note-card"><button class="card-open" data-article="${n.id}" aria-label="阅读：${n.title}"><div class="card-art" style="background:${n.artBg};color:${n.artText||'#313a2d'}">${diagram(n.id)}<span class="art-label">${n.artLabel}</span><span class="art-number">0${notes.indexOf(n)+1}</span></div><div class="card-meta"><span class="tag">${n.category}</span><span>${n.time}阅读</span></div><h3>${n.title}</h3><p>${n.summary}</p></button><div class="card-footer"><button class="card-read" data-article="${n.id}">阅读笔记 <span>↗</span></button><button class="bookmark" data-save="${n.id}" aria-pressed="${saved.has(n.id)}" aria-label="${saved.has(n.id)?'取消收藏':'收藏'}：${n.title}">${saved.has(n.id)?'★':'☆'}</button></div></article>`).join('');
  $('#empty-state').hidden=filtered.length>0;
  const noSaved=activeFilter==='saved'&&saved.size===0;
  $('#empty-title').textContent=noSaved?'把感兴趣的笔记留在这里':'还没有找到这条笔记';
  $('#empty-desc').textContent=noSaved?'点击笔记右下角的 ☆，下次从当前浏览器继续阅读。':'试试「三原色」「光源」或「明度」。';
  $('#results-info').textContent=`显示 ${filtered.length} 篇笔记`;
  if(focusSelector)($(focusSelector)||$('.filter.active')).focus({preventScroll:true});
}

function setFilter(value){activeFilter=value;$$('.filter').forEach(b=>{const selected=b.dataset.filter===value;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected));});renderNotes();}
$$('.filter').forEach(b=>b.addEventListener('click',()=>setFilter(b.dataset.filter)));
$('#note-search').addEventListener('input',renderNotes);
$('#clear-filters').addEventListener('click',()=>{$('#note-search').value='';setFilter('all');});

function articleHTML(n){return `<p class="eyebrow">${n.series} / ${n.category} · ${n.time}${n.id==='sources'?'':'阅读'}</p><h1 id="article-title">${n.title}</h1><p class="article-deck">${n.deck}</p>${n.id==='sources'?'':`<div class="article-diagram" style="background:${n.artBg}" role="img" aria-label="${n.id==='metamerism'?'两条不同形状光谱的概念示意，非实测数据':n.title+' 主题示意'}">${diagram(n.id)}</div>`}${n.body}${n.lab?`<button class="button primary article-lab-button" data-open-lab="${n.lab}">动手验证：${{rgb:'RGB 混光',contrast:'同时对比',lightness:'明度结构'}[n.lab]} <span>↗</span></button>`:''}<div class="source-list"><h2>继续查证 · 参考资料</h2><ul>${n.sources.map(s=>`<li><a href="${s[1]}" target="_blank" rel="noopener noreferrer">${s[0]} ↗</a></li>`).join('')}</ul><p>主题笔记 · 色彩一派。原理解释与设计建议请结合文中所述条件理解。</p></div>`;}

function openArticle(id,updateURL=true){
  const n=id==='sources'?sourcesPage:notes.find(n=>n.id===id);if(!n)return;
  if(!dialog.open)originFocus=document.activeElement;
  currentArticle=n;$('#article-body').innerHTML=articleHTML(n);
  $('#save-note').hidden=id==='sources';$('#next-note').hidden=id==='sources';updateSaveButton();
  if(!dialog.open){dialog.showModal();document.body.classList.add('dialog-open');}
  dialog.scrollTop=0;$('#reading-progress').style.width='0%';
  if(updateURL)history.pushState({article:id},'',`#note/${id}`);
  $('#close-article').focus({preventScroll:true});
}
function closeArticle(updateURL=true){
  if(dialog.open)dialog.close();document.body.classList.remove('dialog-open');
  if(updateURL&&location.hash.startsWith('#note/'))history.replaceState(null,'','#notes');
  const fallback=originFocus?.dataset.article?$(`.card-open[data-article="${originFocus.dataset.article}"]`):null;
  if(originFocus?.isConnected)originFocus.focus({preventScroll:true});else if(fallback)fallback.focus({preventScroll:true});else $('#notes-title').scrollIntoView({block:'nearest'});
}
$('#close-article').addEventListener('click',()=>closeArticle());
$('#dialog-home').addEventListener('click',e=>{e.preventDefault();closeArticle();$('#notes').scrollIntoView({behavior:'smooth'});});
dialog.addEventListener('cancel',e=>{e.preventDefault();closeArticle();});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeArticle();}});
dialog.addEventListener('scroll',()=>{const total=dialog.scrollHeight-dialog.clientHeight;$('#reading-progress').style.width=`${total>0?Math.min(100,dialog.scrollTop/total*100):100}%`;},{passive:true});
$('#save-note').addEventListener('click',()=>{if(currentArticle)toggleSaved(currentArticle.id);});
$('#next-note').addEventListener('click',()=>{const index=notes.findIndex(n=>n.id===currentArticle?.id);openArticle(notes[(index+1)%notes.length].id);});
async function copyText(text,message){try{await navigator.clipboard.writeText(text);toast(message);}catch{toast('复制未完成，请从地址栏复制链接。');}}
$('#copy-note').addEventListener('click',()=>copyText(location.origin+location.pathname+`#note/${currentArticle.id}`,'已复制笔记链接'));
$('#copy-wechat').addEventListener('click',()=>copyText('色彩一派','已复制：色彩一派'));
$('#open-sources').addEventListener('click',()=>openArticle('sources'));
document.addEventListener('click',e=>{
  const article=e.target.closest('[data-article]');if(article)openArticle(article.dataset.article);
  const bookmark=e.target.closest('[data-save]');if(bookmark)toggleSaved(bookmark.dataset.save);
  const lab=e.target.closest('[data-open-lab]');if(lab){const tab=lab.dataset.openLab;closeArticle(false);history.replaceState(null,'','#lab');activateTab(tab);$('#lab').scrollIntoView({behavior:'smooth'});}
});
function syncHash(){if(location.hash.startsWith('#note/'))openArticle(decodeURIComponent(location.hash.slice(6)),false);else if(dialog.open)closeArticle(false);}
window.addEventListener('hashchange',syncHash);
window.addEventListener('popstate',syncHash);

const menu=$('.menu-toggle');menu.addEventListener('click',()=>{const expanded=menu.getAttribute('aria-expanded')==='true';menu.setAttribute('aria-expanded',String(!expanded));menu.setAttribute('aria-label',expanded?'展开导航':'收起导航');$('#mobile-nav').hidden=expanded;});
$$('#mobile-nav a').forEach(a=>a.addEventListener('click',()=>{menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','展开导航');$('#mobile-nav').hidden=true;}));

$('#hero-reveal').addEventListener('click',()=>{const revealed=$('#hero-art').classList.toggle('revealed');$('#hero-reveal').setAttribute('aria-pressed',String(revealed));$('#hero-reveal').setAttribute('aria-label',revealed?'恢复深浅背景':'揭晓两个中央色块是否相同');$('#hero-reveal').textContent=revealed?'↺':'↗';$('#hero-result').textContent=revealed?'完全相同：两块中央色的数值都是 #969696。':'先相信你的眼睛，再验证你的判断。';});

function activateTab(name,focus=false){$$('[role=tab]').forEach(t=>{const active=t.dataset.tab===name;t.setAttribute('aria-selected',String(active));t.tabIndex=active?0:-1;$('#panel-'+t.dataset.tab).hidden=!active;if(active&&focus)t.focus();});}
$$('[role=tab]').forEach((t,index)=>{t.addEventListener('click',()=>activateTab(t.dataset.tab));t.addEventListener('keydown',e=>{const tabs=$$('[role=tab]');let next;if(e.key==='ArrowRight')next=(index+1)%tabs.length;if(e.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;if(e.key==='Home')next=0;if(e.key==='End')next=tabs.length-1;if(next!==undefined){e.preventDefault();activateTab(tabs[next].dataset.tab,true);}});});

function encodeSRGB(v){return v<=0.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-0.055;}
function decodeSRGB(v){return v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4);}
function byteHex(v){return Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0').toUpperCase();}
function hexRGB(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
function relativeY(hex){return hexRGB(hex).map(v=>decodeSRGB(v/255)).reduce((v,c,i)=>v+c*[0.2126,0.7152,0.0722][i],0);}
function labLightness(y){return y>216/24389?116*Math.cbrt(y)-16:(24389/27)*y;}
const canvas=$('#rgb-canvas');const ctx=canvas.getContext('2d',{alpha:false});
const rgbMask=new Float32Array(canvas.width*canvas.height*3);
for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
  [[117,91],[213,91],[164,174]].forEach((c,i)=>{rgbMask[(y*canvas.width+x)*3+i]=Math.max(0,Math.min(1,91.25-Math.hypot((x+.5)/2-c[0],(y+.5)/2-c[1])));});
}
const rgbImage=ctx.createImageData(canvas.width,canvas.height);
let rgbFrame=0;
function renderRGB(){
  const values=['r','g','b'].map(c=>Number($('#range-'+c).value)/100);
  ['r','g','b'].forEach((c,i)=>{$('#out-'+c).textContent=Math.round(values[i]*100)+'%';});
  for(let pixel=0;pixel<canvas.width*canvas.height;pixel++){
    for(let channel=0;channel<3;channel++)rgbImage.data[pixel*4+channel]=Math.round(encodeSRGB(rgbMask[pixel*3+channel]*values[channel])*255);
    rgbImage.data[pixel*4+3]=255;
  }
  ctx.putImageData(rgbImage,0,0);
  const hex='#'+values.map(v=>byteHex(encodeSRGB(v)*255)).join('');
  $('#mix-hex').textContent=hex;$('#mix-swatch').style.background=hex;
  canvas.setAttribute('aria-label',`红光 ${values[0]*100}%，绿光 ${values[1]*100}%，蓝光 ${values[2]*100}%；交叠结果 ${hex}`);
}
['r','g','b'].forEach(c=>$('#range-'+c).addEventListener('input',()=>{cancelAnimationFrame(rgbFrame);rgbFrame=requestAnimationFrame(renderRGB);}));
$('#reset-rgb').addEventListener('click',()=>{['r','g','b'].forEach(c=>$('#range-'+c).value=100);renderRGB();});

$('#contrast-color').addEventListener('input',e=>{const hex=e.target.value.toUpperCase();$('#lab-contrast-art').style.setProperty('--target-color',hex);$('#contrast-value').textContent=hex;});
$('#contrast-toggle').addEventListener('click',()=>{const revealed=$('#lab-contrast-art').classList.toggle('revealed');$('#contrast-toggle').setAttribute('aria-pressed',String(revealed));$('#contrast-toggle').textContent=revealed?'恢复深浅背景':'统一背景，核对色块';$('#contrast-insight').textContent=revealed?'现在背景相同，连接色带也使用相同的色值。中央色块从未改变。':'观察两侧中央色块，你觉得哪一块更亮？个体感受与观看环境可能影响效果。';});

const initialPalette=['#D9D5BE','#8D9A73','#2C3D35','#BB6F4E','#2B3EE3'];let palette=[...initialPalette];
function renderPalette(){const gray=$('#grayscale-toggle').checked;$('#palette-display').innerHTML=palette.map((hex,i)=>{const y=relativeY(hex),lightness=labLightness(y),g=byteHex(encodeSRGB(y)*255);return `<div class="palette-item" style="background:${gray?'#'+g+g+g:hex};color:${y>.35?'#252a22':'#fff'}" aria-label="色块 ${i+1}，${hex}，明度 L* ${lightness.toFixed(1)}"><span>L* ${Math.round(lightness)}</span></div>`;}).join('');$$('.palette-editor>span').forEach((el,i)=>el.textContent='L* '+labLightness(relativeY(palette[i])).toFixed(1));}
$('#palette-editors').innerHTML=palette.map((hex,i)=>`<label class="palette-editor"><input type="color" value="${hex}" data-palette="${i}" aria-label="修改配色 ${i+1}"><span></span></label>`).join('');
$$('[data-palette]').forEach(input=>input.addEventListener('input',()=>{palette[Number(input.dataset.palette)]=input.value.toUpperCase();renderPalette();}));
$('#grayscale-toggle').addEventListener('change',renderPalette);
$('#reset-palette').addEventListener('click',()=>{palette=[...initialPalette];$$('[data-palette]').forEach((input,i)=>input.value=palette[i]);$('#grayscale-toggle').checked=false;renderPalette();});

renderNotes();renderRGB();renderPalette();syncHash();
