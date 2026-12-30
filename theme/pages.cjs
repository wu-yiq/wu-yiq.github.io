module.exports=({cols,posts,cfg,esc,enc})=>{
const shapes={
 down:'<path d="m6 9 6 6 6-6"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16.5 16.5 5 5"/>',
 moon:'<path d="M21 14a9 9 0 0 1-11-11A9.1 9.1 0 1 0 21 14Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>'
};
const icon=n=>`<svg class="icon ${n}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[n]}</svg>`;
const seq=n=>String(n).padStart(2,'0');
const sep='<i class="sep">/</i>';
const date=p=>`<time datetime="${esc(p.date)}">${esc(p.date.replaceAll('-','.'))}</time>`;
const link=c=>enc(c.dir+'/index.html');
const mini=(c,base,selected)=>`<a href="${base+link(c)}" class="mini"${selected===c?' aria-current="page"':''}>${esc(c.title)}</a>`;
const row=p=>`<a class="line" href="${enc(p.url)}"><span>${esc(p.title)}</span>${date(p)}</a>`;
function frame({page,title,body,col}){
  const base=col?'../../':'';
  const brand=`<a class="logo" href="${base}index.html">${esc(cfg.siteName)}</a>`;
  const search=posts.map(p=>`<a href="${base+enc(p.url)}" data-text="${esc([p.title,p.col.name,p.col.title,p.summary,...p.toc.map(t=>t.title)].join(' ').toLowerCase())}"><small>${esc(p.col.title)}</small><span>${esc(p.title)}</span></a>`).join('');
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title?esc(title)+' · ':''}${esc(cfg.siteName)}</title>
<script>try{if(localStorage.getItem('driver-skin')==='dark')document.documentElement.dataset.skin='dark'}catch{}</script>
<link rel="stylesheet" href="${base}ui/style.css"><script defer src="${base}ui/app.js"></script>
</head>
<body id="top">
<header class="top"><div class="wrap bar">
${page==='home'?`<h1 class="brand-title">${brand}</h1>`:brand}
<nav aria-label="主导航">
<a class="${page==='home'?'active':''}" href="${base}index.html">首页</a>
<div class="drop"><button class="open-cols ${col&&!col.standalone?'active':''}" aria-expanded="false" aria-controls="menu">专栏 ${icon('down')}</button>
<div id="menu" hidden>${cols.map(c=>mini(c,base,col)).join('')}</div></div>
<a class="${page==='archive'||col?.standalone?'active':''}" href="${base}archive.html">归档</a>
</nav>
<div class="tools"><button class="find" aria-label="搜索文章">${icon('search')}<span>搜索文章</span><kbd>/</kbd></button>
<button class="theme" aria-label="切换深浅主题" title="切换深浅主题">${icon('moon')}${icon('sun')}</button></div>
</div></header>
<main>${body}</main>
<footer class="wrap"><span>© ${esc(cfg.author||cfg.siteName)}</span><a href="#top">回到顶部 ↑</a></footer>
<dialog id="search"><div class="input">${icon('search')}<input type="search" placeholder="输入文章标题、专栏或关键词" aria-label="搜索内容"><button aria-label="关闭搜索">${icon('close')}</button></div><div class="results">${search}<p hidden>没有找到相关文章，请换个关键词。</p></div></dialog>
<dialog id="light"><button aria-label="关闭大图">${icon('close')}</button><img alt="插图原图"></dialog>
</body></html>`;
}
const home=()=>frame({page:'home',body:`
<div class="hero" aria-hidden="true"></div>
<div class="wrap home">
  <section id="columns" class="journal-box" aria-labelledby="column-title">
    <h2 id="column-title">专栏索引</h2>
    <div class="lines scroll-list" role="group" aria-labelledby="column-title">${cols.map(c=>`<a href="${link(c)}" class="line column-link"><span>${esc(c.title)}</span><small>${c.posts.length} 篇</small></a>`).join('')}</div>
  </section>
  <section class="recent journal-box" aria-labelledby="recent-title">
    <div class="heading"><h2 id="recent-title">最近发表</h2><a href="archive.html">全部文章</a></div>
    <div class="lines scroll-list" role="group" aria-labelledby="recent-title">${posts.map(row).join('')||'<p class="empty">还没有文章。</p>'}</div>
  </section>
</div>`});
const archive=()=>frame({page:'archive',title:'文章归档',body:`<div class="wrap narrow archive">
<div class="crumb"><a href="index.html">首页</a>${sep}归档</div><h1>文章归档</h1>
${[...new Set(posts.map(p=>p.date.slice(0,4)))].map(year=>`<h2>${esc(year)}</h2><div class="lines">${posts.filter(p=>p.date.startsWith(year)).map(row).join('')}</div>`).join('')||'<p class="empty">还没有文章。</p>'}</div>`});
const series=c=>frame({page:'column',title:c.title,col:c,body:`
<div class="wrap narrow catalog">
  <div class="crumb"><a href="../../index.html">首页</a>${sep}<a href="../../index.html#columns">专栏索引</a></div>
  <div class="heading"><h1>${esc(c.title)}</h1>${c.posts.length>1?'<button class="reverse">倒序排列</button>':''}</div>
  <section class="lessons">${c.posts.map((p,i)=>`<a class="line lesson" href="../../${enc(p.url)}"><span><b>${seq(i+1)}</b>${esc(p.title)}</span>${date(p)}</a>`).join('')||'<p class="empty">这个专栏还没有文章。</p>'}</section>
</div>`});
function post(p,n){
 const c=p.col;
 const back=c.standalone?'../../archive.html':'index.html';
 const crumb=c.standalone
  ?`<a href="../../index.html">首页</a>${sep}<a href="../../archive.html">归档</a>${sep}日常`
  :`<a href="../../index.html#columns">专栏索引</a>${sep}<a href="index.html">${esc(c.title)}</a>${sep}第 ${n+1} 篇`;
 const jump=(offset,label)=>{const other=c.posts[n+offset];return other?`<a href="../../${enc(other.url)}"><small>${label}</small>${esc(other.title)}</a>`:'<span></span>'};
 return frame({page:'article',title:p.title,col:c,body:`
<div class="wrap"><div class="crumb">${crumb}</div>
<div class="reader"><article>
<header class="byline"><h1>${esc(p.title)}</h1>
<div><a href="${back}">${esc(c.title)}</a>${date(p)}</div></header>
<div class="prose">${p.body}</div>
<div class="next"${c.posts.length<2?' hidden':''}>${jump(-1,'← 上一篇')}${jump(1,'下一篇 →')}</div><a class="back" href="${back}">返回${c.standalone?'文章归档':' '+esc(c.title)+' 专栏'}</a>
</article>
<aside class="toc" aria-label="文章导航"><details class="outline" open><summary>本文目录</summary>${p.toc.map(x=>`<a href="#${x.id}" data-depth="${x.depth}" style="--depth:${x.depth}">${x.number?`<span class="toc-no">${x.number}</span> `:''}<span>${esc(x.title)}</span></a>`).join('')||'<a href="#top">文章开头</a>'}</details>
${c.standalone?'':`<details open><summary>${esc(c.title)} 专栏</summary>${c.posts.map((x,i)=>`<a class="${x===p?'current':''}" href="../../${enc(x.url)}">${seq(i+1)}　${esc(x.title)}</a>`).join('')}</details>`}</aside>
</div></div>`});
}
return {home,archive,series,post};
};
