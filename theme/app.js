(()=>{
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
// Only overflowed lists need a keyboard stop and independent wheel scrolling.
for(const list of all('.scroll-list')){
  const rows=list.getElementsByClassName('line');
  const position=document.createElement('small');
  position.className='list-position';
  position.setAttribute('aria-hidden','true');
  document.getElementById(list.getAttribute('aria-labelledby')).append(position);
  const showRange=()=>{
    if(position.hidden||!rows.length)return;
    const top=list.scrollTop,bottom=top+list.clientHeight;
    const middle=row=>row.offsetTop+row.offsetHeight/2;
    let first=0,last=rows.length-1;
    while(first<last&&middle(rows[first])<top)first++;
    while(last>first&&middle(rows[last])>bottom)last--;
    position.textContent=(first+1)+(first===last?'':'–'+(last+1))+' / '+rows.length;
  };
  const update=()=>{
    const overflow=list.scrollHeight>list.clientHeight+1;
    if(overflow)list.tabIndex=0;else list.removeAttribute('tabindex');
    position.hidden=!overflow;
    showRange();
  };
  update();
  list.addEventListener('scroll',showRange,{passive:true});
  if('ResizeObserver' in window)new ResizeObserver(update).observe(list);
  else window.addEventListener('resize',update);
  document.fonts?.ready.then(update);
}
const drop=$('.drop'), opener=$('.open-cols'),menu=$('#menu');
function expand(value){opener.setAttribute('aria-expanded',String(value));menu.hidden=!value}
opener.onclick=()=>expand(menu.hidden);
document.addEventListener('click',e=>{if(!drop.contains(e.target)||e.target.closest('#menu a'))expand(false)});
document.addEventListener('focusin',e=>{if(!drop.contains(e.target))expand(false)});
$('.theme').onclick=()=>{
  const d=document.documentElement.dataset;
  d.skin=d.skin==='dark'?'light':'dark';
  try{localStorage.setItem('driver-skin',d.skin)}catch{}
};
const search=$('#search'),query=search.querySelector('input'),items=all('.results a');
function filter(){
  const words=query.value.trim().toLowerCase().split(/\s+/);
  for(const a of items)a.hidden=!words.every(w=>a.dataset.text.includes(w));
  $('.results p').hidden=items.some(a=>!a.hidden);
}
function show(){expand(false);query.value='';filter();search.showModal();query.focus()}
query.oninput=filter;
query.onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();search.close()}
  if(e.key==='Enter')items.find(a=>!a.hidden)?.click();
};
$('.find').onclick=show;
$('.input button').onclick=()=>search.close();
search.onclick=e=>{if(e.target===search)search.close()};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!menu.hidden){expand(false);opener.focus()}
  if((e.key==='/'||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'))&&!$('dialog[open]')){e.preventDefault();show()}
});
window.addEventListener('pageshow',()=>{expand(false);search.close()});
const reverse=$('.reverse');
if(reverse)reverse.onclick=()=>{
 const list=$('.lessons');
 list.append(...[...list.children].reverse());
 reverse.textContent=reverse.textContent==='倒序排列'?'正序排列':'倒序排列';
};
if(matchMedia('(max-width:760px)').matches)all('.toc details').forEach(d=>{d.open=false});
all('.toc a').forEach(a=>a.onclick=()=>{if(innerWidth<=760)a.closest('details').open=false});
const outline=$('.outline'),pane=$('.toc');
const sections=all('.outline a[href^="#s"]').map(link=>({link,heading:document.getElementById(link.hash.slice(1))})).filter(x=>x.heading);
let active;
function mark(){
  const edge=innerWidth<=600?40:116;
  let hit=sections[0];
  for(const s of sections){if(s.heading.getBoundingClientRect().top>edge)break;hit=s}
  if(active===hit.link)return;
  active?.classList.remove('on');active?.removeAttribute('aria-current');
  active=hit.link;active.classList.add('on');active.setAttribute('aria-current','location');
  if(innerWidth<=760||!outline.open)return;
  const panel=pane.getBoundingClientRect(),box=active.getBoundingClientRect();
  const above=outline.querySelector('summary').getBoundingClientRect().bottom;
  if(box.top<above||box.bottom>panel.bottom-8)pane.scrollTop+=box.top-panel.top-panel.height*.34;
}
if(sections.length){
  mark();window.addEventListener('scroll',mark,{passive:true});
  window.addEventListener('load',mark);window.addEventListener('resize',mark);
  outline.addEventListener('toggle',()=>{if(outline.open){active?.classList.remove('on');active?.removeAttribute('aria-current');active=null;mark()}});
}
const light=$('#light');
all('.prose img').forEach(img=>{
  img.tabIndex=0; img.setAttribute('role','button');
  img.onclick=()=>{light.querySelector('img').src=img.src;light.showModal();light.scrollTo(0,0)};
  img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click()}};
});
light.onclick=()=>light.close();
all('.code').forEach(el=>{
 const more=el.querySelector('[data-expand]'),wrap=el.querySelector('[data-wrap]'),copy=el.querySelector('[data-copy]');
 if(more)more.onclick=()=>more.textContent=el.classList.toggle('compact')?'展开':'收起';
 wrap.onclick=()=>wrap.textContent=el.classList.toggle('wrapped')?'不换行':'换行';
 copy.onclick=async()=>{
   const code=el.querySelector('code');
   try{await navigator.clipboard.writeText(code.textContent);copy.textContent='已复制'}
   catch{window.getSelection().selectAllChildren(code);copy.textContent='请复制选区'}
   setTimeout(()=>copy.textContent='复制',1800);
 };
});
})();
