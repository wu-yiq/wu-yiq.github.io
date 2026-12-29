(()=>{
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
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
query.onkeydown=e=>{if(e.key==='Enter')items.find(a=>!a.hidden)?.click()};
$('.find').onclick=show;
$('.input button').onclick=()=>search.close();
search.onclick=e=>{if(e.target===search)search.close()};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!menu.hidden){expand(false);opener.focus()}
  if((e.key==='/'||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'))&&!$('dialog[open]')){e.preventDefault();show()}
});
window.addEventListener('pageshow',()=>{expand(false);search.close()});
const views=all('.views button');
function view(i){
  $('.cards').classList.toggle('as-list',i===1);
  views.forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)));
  try{localStorage.setItem('driver-view',String(i))}catch{}
}
views.forEach((b,i)=>b.onclick=()=>view(i));
if(views.length)try{view(Number(localStorage.getItem('driver-view')||0))}catch{}
const reverse=$('.reverse');
if(reverse)reverse.onclick=()=>{
 const list=$('.lessons');
 list.append(...[...list.children].reverse());
 reverse.textContent=reverse.textContent.includes('↑')?'倒序 ↓':'按顺序 ↑';
};
if(matchMedia('(max-width:760px)').matches)all('.toc details').forEach(d=>{d.open=false});
all('.toc a').forEach(a=>a.onclick=()=>{if(innerWidth<=760)a.closest('details').open=false});
const sections=all('.toc a[href^="#s"]');
let active;
function mark(){
  const hit=sections.filter(a=>$(a.hash).getBoundingClientRect().top<125).pop()||sections[0];
  if(active===hit)return;
  active?.classList.remove('on');hit?.classList.add('on');active=hit;
}
if(sections.length){mark();window.addEventListener('scroll',mark,{passive:true})}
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
