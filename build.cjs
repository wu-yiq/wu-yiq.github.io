/* 在项目根目录运行 node build.cjs。只读取 notes，在仓库根目录更新静态网页，脚本不联网。 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const cfg=require('./settings.json'),h=require('./lib/highlight.cjs');
const fmt=require('./lib/markdown-it.cjs')({html:false,linkify:false});
const root=__dirname, notes=path.join(root,'notes'), output=root;
const read=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enc=s=>s.split('/').map(encodeURIComponent).join('/');
const digest=d=>crypto.createHash('sha256').update(d).digest('hex');
const byName=(a,b)=>a.localeCompare(b,'zh-CN',{numeric:true});
// 只收录明确列出的专栏，保留其他笔记，不把演示文章混入索引。
const cols=Object.entries(cfg.columns).map(([name,item])=>{
  const slug=item.slug||name;
  if([slug,name].some(v=>!v||v==='.'||v==='..'||/[\\\\/:]/.test(v)))throw Error('专栏目录必须是单个文件夹名');
  return {name,title:item.title||name,dir:'c/'+slug,posts:[]};
});
// 日常文章只进首页与归档，不占用专栏菜单。
const sources=[...cols];
if(!Object.hasOwn(cfg.columns,'日常')){
  sources.push({name:'日常',title:'日常',dir:'c/journal',posts:[],standalone:true});
}
const posts=[],files=new Map(),warn=[],inputs=new Set();
function add(rel,content){
  if(files.has(rel))throw Error('输出路径重名 '+rel);
  files.set(rel,Buffer.isBuffer(content)?content:Buffer.from(content));
}
// Let markdown-it determine list indentation and code boundaries. Only extend
// inline image syntax when the normal image rule didn't recognize it.
fmt.inline.ruler.after('image','typora-image',(state,silent)=>{
  const first=state.src[state.pos];
  if(first!=='!'&&first!=='<')return false;
  const rest=state.src.slice(state.pos,state.posMax);
  let raw,src,alt;
  if(first==='!'){
    const match=rest.match(/^!\[([^\]\n]*)\]\(((?:[^()\n]|\([^()\n]*\))+)\)/);
    if(!match)return false;
    [raw,alt,src]=match;
    src=src.trim().replace(/\s+["'][^"']*["']$/,'').replace(/^<|>$/g,'');
  }else{
    const tag=rest.match(/^<img\b(?:[^<>"']|"[^"]*"|'[^']*')*>/i);
    if(!tag)return false;
    raw=tag[0];
    // Parse quoted attributes only. Never emit inline HTML, event handlers or styles.
    const attrs=new Map();
    for(const m of raw.matchAll(/\s+([^\s=<>]+)\s*=\s*(["'])(.*?)\2/gs))attrs.set(m[1].toLowerCase(),m[3]);
    src=attrs.get('src');
    alt=attrs.get('alt')??'插图';
  }
  if(!src)return false;
  const url=state.md.normalizeLink(src.replace(/\\/g,'/').replace(/&amp;/g,'&'));
  if(!state.md.validateLink(url))return false;
  if(!silent){
    const token=state.push('image','img',0);
    token.attrs=[['src',url],['alt','']];
    const text=new state.Token('text','',0);
    text.content=alt;
    token.children=[text];
    token.content=alt;
  }
  state.pos+=raw.length;
  return true;
});
function convert(p,data){
  const tokens=fmt.parse(data,{}),parent=path.join(notes,p.col.name);
  const allowed=/\.(png|jpe?g|gif|svg|webp|avif|bmp)$/i;
  // The first actual level starts at 1, even when a note begins with ##.
  const parents=[{level:0,children:0,path:[]}];
  let legacyAnchor=0;
  for(let i=0;i<tokens.length;i++){
    const t=tokens[i];
    if(t.type==='heading_open'){
      const level=Number(t.tag.slice(1));
      while(parents.at(-1).level>=level)parents.pop();
      const parent=parents.at(-1);
      const serial=[...parent.path,++parent.children];
      parents.push({level,children:0,path:serial});
      const inline=tokens[i+1];
      const title=inline.children.filter(c=>['text','code_inline','image'].includes(c.type))
        .map(c=>c.content).join('').trim()||inline.content;
      const numbered=/^(?:\d+(?:\.\d+)*(?:[、．)]|\.(?!\d)|\s)|[一二三四五六七八九十百]+、|第[一二三四五六七八九十百0-9]+[章节篇])/.test(title);
      const number=numbered?'':serial.join('.');
      // Retain existing links to h1/h2. Subheadings use their own stable paths.
      const id=level<=2?'s'+(++legacyAnchor):'s-'+serial.join('-');
      t.attrSet('id',id);
      t.meta={number};
      p.toc.push({id,title,number,depth:serial.length-1});
    }
    for (const child of t.children||[]){
      if(child.type!=='image')continue;
      const src=child.attrGet('src');
      if(/^https?:\/\//i.test(src))continue;
      let rel;
      try {rel=decodeURIComponent(src.split(/[?#]/)[0]).replace(/\\/g,'/').replace(/^(\.\/)+/,'');} catch {rel='';}
      const full=path.resolve(parent,rel);
      if(!allowed.test(rel)||rel.startsWith('/')||rel.split('/').some(s=>s==='..')||!full.startsWith(parent+path.sep)||!fs.existsSync(full)||!fs.realpathSync(full).startsWith(fs.realpathSync(parent)+path.sep)){
        warn.push(p.name+' 里的图片无法读取：'+src); continue;
      }
      rel=path.relative(parent,full).split(path.sep).join('/');
      inputs.add('notes/'+p.col.name+'/'+rel);
      child.attrSet('src',enc(rel));child.attrSet('loading','lazy');
      if(!files.has(p.col.dir+'/'+rel))add(p.col.dir+'/'+rel,fs.readFileSync(full));
    }
  }
  if(!p.summary){
    const brief=tokens.find((t,i)=>t.type==='inline'&&tokens[i-1]?.type==='paragraph_open'&&t.content.trim()&&!t.content.startsWith('!['));
    const plain=(brief?.content||'').replace(/[`*#\n]/g,'');
    p.summary=plain.slice(0,75)+(plain.length>75?'…':'');
  }
  return fmt.renderer.render(tokens,fmt.options,{});
}
fmt.renderer.rules.heading_open=(tokens,i,opts,env,self)=>{
  const n=tokens[i].meta?.number;
  return self.renderToken(tokens,i,opts)+(n?`<span class="section-no">${n}</span> `:'');
};
// Highlight the entire block first. Carry nested highlight spans over newlines
// so comments and strings spanning several lines keep their colors.
function codeRows(html){
  const spans=[];
  const newline=html.endsWith('\n')?'\n':'';
  const rows=html.replace(/\n$/,'').split('\n').map((line,n)=>{
    const start=spans.join('');
    for(const tag of line.match(/<span\b[^>]*>|<\/span>/g)||[]){
      if(tag==='</span>')spans.pop();else spans.push(tag);
    }
    return `<span class="source-row" data-line="${n+1}"><span class="source-text">${start}${line}${'</span>'.repeat(spans.length)}</span></span>`;
  });
  return {count:rows.length,body:rows.join('\n')+newline};
}
fmt.renderer.rules.code_block=fmt.renderer.rules.fence=(tokens,i)=>{
  const {content:s,info}=tokens[i],lang=info.trim().split(/\s+/)[0];
  const rendered=h.getLanguage(lang)?h.highlight(s,{language:lang,ignoreIllegals:true}).value:esc(s);
  const {count:lines,body}=codeRows(rendered);
  return `<figure class="code ${lines>24?'compact':''}" style="--digits:${Math.max(2,String(lines).length)}ch"><figcaption><span>${esc(lang.toUpperCase()||'TEXT')}　${lines} 行</span><button data-wrap>换行</button>${lines>24?'<button data-expand>展开</button>':''}<button data-copy>复制</button></figcaption><pre><code>${body}</code></pre></figure>`;
};
for(const col of sources){
  const parent=path.join(notes,col.name);
  if(!fs.existsSync(parent))continue;
  for(const name of fs.readdirSync(parent).filter(n=>/\.md$/i.test(n)).sort(byName)){
    const source=path.join(parent,name);
    if(!fs.lstatSync(source).isFile())continue;
    let content=read(source).replace(/\r\n?/g,'\n');
    const fm=content.match(/^---\n([\s\S]*?)\n---[ \t]*\n/);
    let meta={};
    if(fm&&/^\w+:\s*/m.test(fm[1])){
      content=content.slice(fm[0].length);
      fm[1].split('\n').forEach(line=>{let m=line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);if(m)meta[m[1]]=m[2].trim().replace(/^["']|["']$/g,'')});
    }
    Object.assign(meta,cfg.articles?.[col.name+'/'+name]);
    if(String(meta.demo)==='true'||String(meta.draft)==='true')continue;
    inputs.add('notes/'+col.name+'/'+name);
    const stem=name.slice(0,-3),number=stem.match(/^(\d{1,3})[\s._、-]+/);
    const title=meta.title||stem.slice(number?.[0].length||0);
    const dt=fs.statSync(source).mtime;
    const date=String(meta.date||new Date(+dt-dt.getTimezoneOffset()*60000).toISOString()).slice(0,10);
    const p={name,col,title,date,url:col.dir+'/p-'+stem+'.html',summary:meta.summary,order:Number(meta.order||meta.part||number?.[1]||9999),toc:[]};
    p.body=convert(p,content);
    col.posts.push(p);posts.push(p);
  }
  col.posts.sort((a,b)=>a.order-b.order||byName(a.name,b.name));
}
if(warn.length)throw Error(warn.join('\n')+'\n请把图片放回文章旁边的文件夹，再重新生成。');
posts.sort((a,b)=>b.date.localeCompare(a.date)||byName(a.name,b.name));
const render=require('./theme/pages.cjs')({cols,posts,cfg,esc,enc});
for(const file of ['style.css','app.js'])add('ui/'+file,fs.readFileSync(path.join(root,'theme',file)));
add('index.html',render.home());
add('archive.html',render.archive());
for(const c of sources){
  if(!c.standalone)add(c.dir+'/index.html',render.series(c));
  c.posts.forEach((p,i)=>add(p.url,render.post(p,i)));
}
const list=path.join(root,'.pages-manifest.json');
const old=fs.existsSync(list)?JSON.parse(read(list)):{};
const manifest={};
function dest(rel){
  if(!/^(?:index\.html|archive\.html|ui\/(?:style\.css|app\.js)|c\/[^/]+\/.+)$/.test(rel)
     ||rel.includes('\\')||rel.split('/').some(p=>['.','..',''].includes(p)))throw Error('输出路径错误 '+rel);
  const full=path.resolve(output,rel);
  if(!full.startsWith(output+path.sep))throw Error('输出路径错误');
  for(let p=full;p!==root;p=path.dirname(p))if(fs.existsSync(p)&&fs.lstatSync(p).isSymbolicLink())throw Error('请勿使用输出链接 '+p);
  return full;
}
for(const [rel,data] of files){
  const file=dest(rel);manifest[rel]=digest(data);
  if(fs.existsSync(file)){
    const current=digest(fs.readFileSync(file));
    if(current!==old[rel]&&current!==manifest[rel])throw Error('网页已被手动修改，请先备份并对照模板：'+rel);
  }
}
for(const [rel,data] of files){
  const file=dest(rel);fs.mkdirSync(path.dirname(file),{recursive:true});
  if(!fs.existsSync(file)||digest(fs.readFileSync(file))!==manifest[rel])fs.writeFileSync(file,data);
}
for(const [rel,hash] of Object.entries(old)){
  if(files.has(rel))continue;
  const f=dest(rel);
  if(fs.existsSync(f)&&fs.statSync(f).isFile()&&digest(fs.readFileSync(f))===hash)fs.unlinkSync(f);
}
fs.writeFileSync(list,JSON.stringify(manifest,null,2)+'\n');
console.log('生成完成。'+cols.length+' 个专栏，'+posts.length+' 篇文章。请打开本地 index.html 预览。');
module.exports={inputs,outputs:new Set(files.keys()),sources};
