module.exports=({cols,posts,cfg,esc,enc})=>{
const shapes={
 camera:'<rect x="2" y="5" width="20" height="15" rx="3"/><circle cx="12" cy="12.5" r="4.2"/><path d="M6 5l1.5-2h6L15 5m3 4h.1"/>',
 display:'<rect x="2" y="3" width="20" height="14" rx="2.5"/><path d="M8 21h8m-4-4v4M5.5 13.5l4-4 3 2 4-5"/>',
 chip:'<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6" rx=".7"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>',
 tree:'<rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="16" width="5" height="5" rx="1"/><rect x="17" y="16" width="5" height="5" rx="1"/><path d="M12 7v4m-7.5 5v-5h15v5"/>',
 book:'<path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-4-1-6-1-9 1-3-2-5-2-9-1zM12 6v14"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',up:'<path d="M6 18 18 6M6 6h12v12"/>',down:'<path d="m6 9 6 6 6-6"/>',
 list:'<path d="M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16.5 16.5 5 5"/>',
 moon:'<path d="M21 14a9 9 0 0 1-11-11A9.1 9.1 0 1 0 21 14Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>'
};
const icon=n=>`<svg class="icon ${n}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[n]||shapes.book}</svg>`;
const logo='<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="9" fill="#2654e6"/><path d="M6 12l11-6 11 6-11 6z" fill="white"/><path d="m6 17 11 6 11-6M6 22l11 6 11-6" stroke="#fff" stroke-width="2.1" stroke-linejoin="round" fill="none"/></svg>';
const label=c=>`<span class="badge ${esc(c.color)}">${icon(c.icon)}</span>`;
const seq=n=>String(n).padStart(2,'0');
const sep='<i class="sep">/</i>';
const demo=p=>p.demo?'<span class="demo">示例</span>':'';
const date=p=>`<time datetime="${esc(p.date)}">${esc(p.date.replaceAll('-','.'))}</time>`;
const link=c=>enc(c.dir+'/index.html');
const mini=(c,base,selected)=>`<a href="${base+link(c)}" class="mini ${selected===c?'chosen':''}">${label(c)}<span>${esc(c.name)}</span><small>${c.posts.length}</small></a>`;
const row=p=>`<a class="line" href="${enc(p.url)}"><span class="type ${esc(p.col.color)}">${esc(p.col.name)}</span><div><strong>${esc(p.title)}</strong>${demo(p)}</div>${date(p)}${icon('arrow')}</a>`;
function frame({page,title,body,col}){
  const base=col?'../../':'';
  const search=posts.map(p=>`<a href="${base+enc(p.url)}" data-text="${esc([p.title,p.col.name,p.col.label,p.summary,...p.toc.map(t=>t.title)].join(' ').toLowerCase())}"><span class="type ${esc(p.col.color)}">${esc(p.col.name)}</span><span>${esc(p.title)}</span></a>`).join('');
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · ${esc(cfg.siteName)}</title>
<script>try{if(localStorage.getItem('driver-skin')==='dark')document.documentElement.dataset.skin='dark'}catch{}</script>
<link rel="stylesheet" href="${base}ui/style.css"><script defer src="${base}ui/app.js"></script>
</head>
<body id="top">
<header class="top"><div class="wrap bar">
<a class="logo" href="${base}index.html">${logo}${esc(cfg.siteName)}</a>
<nav aria-label="主导航">
<a class="${page==='home'?'active':''}" href="${base}index.html">首页</a>
<div class="drop"><button class="open-cols ${col?'active':''}" aria-expanded="false" aria-controls="menu">专栏 ${icon('down')}</button>
<div id="menu" hidden><div class="menu-head">全部专栏<span>${cols.length}</span></div>
<div class="options">${cols.map(c=>mini(c,base,col)).join('')}</div>
<a href="${base}index.html#columns" class="all-cols">查看专栏索引 ${icon('arrow')}</a></div></div>
<a class="${page==='archive'?'active':''}" href="${base}archive.html">归档</a>
</nav>
<div class="tools"><button class="find" aria-label="搜索文章">${icon('search')}<span>搜索文章</span><kbd>/</kbd></button>
<button class="theme" aria-label="切换深浅主题" title="切换深浅主题">${icon('moon')}${icon('sun')}</button></div>
</div></header>
<main>${body}</main>
<footer class="wrap"><span>© ${esc(cfg.siteName)}</span><a href="#top">回到顶部 ↑</a></footer>
<dialog id="search"><div class="input">${icon('search')}<input type="search" placeholder="输入文章标题、专栏或关键词" aria-label="搜索内容"><button aria-label="关闭搜索">${icon('close')}</button></div><div class="results">${search}<p hidden>没有找到相关文章，请换个关键词。</p></div></dialog>
<dialog id="light"><button aria-label="关闭大图">${icon('close')}</button><img alt="插图原图"></dialog>
</body></html>`;
}
const home=()=>frame({page:'home',title:cfg.heading,body:`
<section class="hero"><div class="wrap billboard">
 <div class="intro"><h1>${esc(cfg.heading).replace(/^Linux /,'<b>Linux</b> ')}</h1>
 <p>${esc(cfg.intro)}</p>
 <div class="counts"><a href="#columns">${icon('grid')}<b>${cols.length}</b> 个专栏</a><i></i><a href="archive.html">${icon('book')}<b>${posts.length}</b> 篇文章</a></div></div>
 <img class="board" src="ui/board.svg" alt="">
</div></section>
<div class="wrap home">
 <section id="columns"><div class="heading"><h2>专栏索引</h2><div class="views"><button title="卡片视图" aria-label="卡片视图" aria-pressed="true">${icon('grid')}</button><button title="列表视图" aria-label="列表视图" aria-pressed="false">${icon('list')}</button></div></div>
 <div class="cards">${cols.map(c=>`<a href="${link(c)}" class="card ${esc(c.color)}">${label(c)}${icon('up')}<h3>${esc(c.name)}</h3><div>${esc(c.label)}<i>·</i>${c.posts.length} 篇</div></a>`).join('')}</div></section>
 <section class="recent"><div class="heading"><h2>最近更新</h2><a href="archive.html">全部文章 ${icon('arrow')}</a></div><div class="lines">${posts.slice(0,6).map(row).join('')}</div></section>
</div>`});
const archive=()=>frame({page:'archive',title:'文章归档',body:`<div class="wrap archive"><div class="crumb"><a href="index.html">首页</a>${sep}归档</div><h1>文章归档</h1>
<p>共 ${posts.length} 篇文章，按日期从新到旧排列。</p>
${[...new Set(posts.map(p=>p.date.slice(0,4)))].map(year=>`<h2>${esc(year)}</h2><div class="lines">${posts.filter(p=>p.date.startsWith(year)).map(row).join('')}</div>`).join('')}</div>`});
const series=c=>frame({page:'column',title:c.name+' 专栏',col:c,body:`
<div class="wrap"><div class="crumb"><a href="../../index.html">首页</a>${sep}<a href="../../index.html#columns">专栏索引</a>${sep}${esc(c.name)}</div>
<div class="split"><aside class="sidenav"><strong>全部专栏</strong>${cols.map(x=>mini(x,'../../',c)).join('')}</aside>
<div class="catalog"><div class="topic ${esc(c.color)}">${label(c)}<div><h1>${esc(c.name)}<span>${esc(c.label)}</span></h1><p>${esc(c.intro)}</p></div></div>
<div class="heading"><h2>专栏目录 <small>${c.posts.length} 篇</small></h2>${c.posts.length>1?'<button class="reverse">按顺序 ↑</button>':''}</div>
<section class="lessons">${c.posts.map((p,i)=>`<a class="lesson" href="../../${enc(p.url)}"><span class="seq">${seq(i+1)}</span><div><h3>${esc(p.title)}${demo(p)}</h3><p>${esc(p.summary)}</p>${date(p)}</div>${icon('arrow')}</a>`).join('')||'<p class="empty">本专栏暂时没有文章。</p>'}</section></div>
</div></div>`});
function post(p,n){
 const c=p.col;
 const jump=(offset,label)=>{const other=c.posts[n+offset];return other?`<a href="../../${enc(other.url)}"><small>${label}</small>${esc(other.title)}</a>`:'<span></span>'};
 return frame({page:'article',title:p.title,col:c,body:`
<div class="wrap"><div class="crumb"><a href="../../index.html#columns">专栏索引</a>${sep}<a href="index.html">${esc(c.name)}</a>${sep}第 ${n+1} 篇</div>
<div class="reader"><article>
<header class="byline"><h1>${esc(p.title)}</h1>
<div><a href="index.html" class="type ${esc(c.color)}">${esc(c.name)}</a>${date(p)}${p.demo?'<span class="demo">模板示例文章</span>':''}</div></header>
<div class="prose">${p.body}</div>
<div class="next">${jump(-1,'← 上一篇')}${jump(1,'下一篇 →')}</div><a class="back" href="index.html">返回 ${esc(c.name)} 专栏</a>
</article>
<aside class="toc"><details open><summary>本文目录</summary>${p.toc.map(x=>`<a href="#${x.id}">${esc(x.title)}</a>`).join('')||'<a href="#top">文章开头</a>'}</details>
<details open><summary>${esc(c.name)} 专栏</summary>${c.posts.map((x,i)=>`<a class="${x===p?'current':''}" href="../../${enc(x.url)}">${seq(i+1)}　${esc(x.title)}</a>`).join('')}</details></aside>
</div></div>`});
}
return {home,archive,series,post};
};
