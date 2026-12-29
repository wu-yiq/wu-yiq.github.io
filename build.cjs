/* 在项目根目录运行 node build.cjs。只读取 notes，输出静态网页到 site。 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const cfg=require('./settings.json'),h=require('./lib/highlight.cjs');
const fmt=require('./lib/markdown-it.cjs')({html:false,linkify:false});
const isPublish=process.argv.includes('--no-examples');
const target=isPublish?'publish':'site';
const root=__dirname, notes=path.join(root,'notes'), output=path.join(root,target);
const read=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enc=s=>s.split('/').map(encodeURIComponent).join('/');
const digest=d=>crypto.createHash('sha256').update(d).digest('hex');
const byName=(a,b)=>a.localeCompare(b,'zh-CN',{numeric:true});
const dirs=fs.readdirSync(notes,{withFileTypes:true}).filter(f=>f.isDirectory()&&!f.name.startsWith('.')).map(f=>f.name);
const names=[...new Set([...Object.keys(cfg.columns).filter(n=>dirs.includes(n)),...dirs.sort(byName)])];
const cols=names.map((name,i)=>({name,label:'驱动笔记',color:['blue','purple','teal','orange'][i%4],icon:'book',intro:'',...cfg.columns[name],dir:'c/'+name,posts:[]}));
const posts=[],files=new Map(),warn=[];
function add(rel,content){
  if(files.has(rel))throw Error('输出路径重名 '+rel);
  files.set(rel,Buffer.isBuffer(content)?content:Buffer.from(content));
}
function prepareImages(text){
  let fence='';
  return text.split('\n').map(line=>{
    const m=line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if(m){if(!fence)fence=m[1];else if(m[1][0]===fence[0]&&m[1].length>=fence.length)fence='';return line;}
    if(fence||/^(\t|    )/.test(line))return line;
    const image=(alt,src)=>{
      src=src.trim().replace(/\\/g,'/').replace(/^<|>$/g,'').replace(/&amp;/g,'&');
      return '!['+alt.replace(/[[\]]/g,'')+'](<'+src.replace(/ /g,'%20').replace(/>/g,'%3E')+'>)';
    };
    return line.replace(/!\[([^\]]*)\]\(((?:[^()]|\([^()]*\))+)\)/g,(m,a,u)=>image(a,u.replace(/\s+["'][^"']*["']$/,'')))
      .replace(/<img\b[^>]*>/gi,m=>{const src=m.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
        return src?image(m.match(/\balt\s*=\s*["']([^"']*)["']/i)?.[1]||'插图',src[1]):m;});
  }).join('\n');
}
function convert(p,data){
  const tokens=fmt.parse(prepareImages(data),{}),parent=path.join(notes,p.col.name);
  const allowed=/\.(png|jpe?g|gif|svg|webp|avif|bmp)$/i;
  for(let i=0;i<tokens.length;i++){
    const t=tokens[i];
    if(t.type==='heading_open'&&['h1','h2'].includes(t.tag)){
      const id='s'+(p.toc.length+1),title=tokens[i+1].content.replace(/[*`]/g,'');
      p.toc.push({id,title}); t.attrSet('id',id);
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
fmt.renderer.rules.fence=(tokens,i)=>{
  let {content:s,info}=tokens[i],lang=info.trim().split(/\s+/)[0];
  const lines=s.replace(/\n$/,'').split('\n').length;
  const rendered=h.getLanguage(lang)?h.highlight(s,{language:lang,ignoreIllegals:true}).value:esc(s);
  return `<figure class="code ${lines>24?'compact':''}"><figcaption><span>${esc(lang.toUpperCase()||'TEXT')}　${lines} 行</span><button data-wrap>换行</button>${lines>24?'<button data-expand>展开</button>':''}<button data-copy>复制</button></figcaption><pre><code>${rendered}</code></pre></figure>`;
};
for(const col of cols){
  const parent=path.join(notes,col.name);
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
    const demo=String(meta.demo)==='true';
    if(demo&&(cfg.showExamples===false||isPublish))continue;
    const stem=name.slice(0,-3),number=stem.match(/^(\d{1,3})[\s._、-]+/);
    const title=meta.title||stem.slice(number?.[0].length||0);
    const dt=fs.statSync(source).mtime;
    const date=String(meta.date||new Date(+dt-dt.getTimezoneOffset()*60000).toISOString()).slice(0,10);
    const p={name,col,title,date,demo,url:col.dir+'/p-'+stem+'.html',summary:meta.summary,order:Number(meta.order||meta.part||number?.[1]||9999),toc:[]};
    p.body=convert(p,content);
    col.posts.push(p);posts.push(p);
  }
  col.posts.sort((a,b)=>a.order-b.order||byName(a.name,b.name));
}
if(warn.length)throw Error(warn.join('\n')+'\n请把图片放回文章旁边的文件夹，再重新生成。');
posts.sort((a,b)=>b.date.localeCompare(a.date)||byName(a.name,b.name));
const render=require('./theme/pages.cjs')({cols,posts,cfg,esc,enc});
for(const file of ['style.css','app.js','board.svg'])add('ui/'+file,fs.readFileSync(path.join(root,'theme',file)));
add('index.html',render.home());
add('archive.html',render.archive());
for(const c of cols){
  add(c.dir+'/index.html',render.series(c));
  c.posts.forEach((p,i)=>add(p.url,render.post(p,i)));
}
const list=path.join(root,'.'+target+'-manifest.json');
const old=fs.existsSync(list)?JSON.parse(read(list)):{};
const manifest={};
function dest(rel){
  const full=path.resolve(output,rel);
  if(!full.startsWith(output+path.sep))throw Error('输出路径错误');
  for(let p=full;p!==root;p=path.dirname(p))if(fs.existsSync(p)&&fs.lstatSync(p).isSymbolicLink())throw Error('请勿使用输出链接 '+p);
  return full;
}
for(const [rel,data] of files){
  const file=dest(rel);manifest[rel]=digest(data);
  if(fs.existsSync(file)){
    const current=digest(fs.readFileSync(file));
    if(current!==old[rel]&&current!==manifest[rel])throw Error('输出文件有手动修改，请先备份后移出 '+target+'：'+rel);
  }
}
for(const [rel,data] of files){
  const file=dest(rel);fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,data);
}
for(const [rel,hash] of Object.entries(old)){
  if(files.has(rel))continue;
  const f=dest(rel);
  if(fs.existsSync(f)&&fs.statSync(f).isFile()&&digest(fs.readFileSync(f))===hash)fs.unlinkSync(f);
}
fs.writeFileSync(list,JSON.stringify(manifest,null,2));
console.log('生成完成。'+cols.length+' 个专栏，'+posts.length+' 篇文章。请打开 '+target+'/index.html。');
