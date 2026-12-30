// Two explicit commands. Only "sync" can publish, after showing the changes.
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {createInterface}=require('node:readline/promises');
process.chdir(__dirname);
const config=JSON.parse(fs.readFileSync('settings.json','utf8'));
const git=(...args)=>execFileSync('git',['-c','core.quotepath=false',...args],{encoding:'utf8',maxBuffer:32*1024*1024});
const run=(...args)=>execFileSync('git',args,{stdio:'inherit'});
const fail=msg=>{throw Error(msg)};
const eq=(a,b)=>a.toLowerCase()===b.toLowerCase();

async function createColumn(ask){
  const name=(await ask('输入专栏名称，例如 SPI 或 操作系统。直接回车取消。\n> ')).trim();
  if(!name)return;
  if(name.length>60||/^[._]|[. ]$|[\x00-\x1f<>:"/\\|?*]|^(?:con|nul|prn|aux|com\d|lpt\d)(?:\.|$)/i.test(name)||name==='日常'||name==='__proto__')
    fail('请换一个有效的文件夹名称。“日常”已留给独立随笔。');
  const cols=Object.entries(config.columns);
  if(cols.some(([key,c])=>eq(name,key)||eq(name,c.title||key)))fail('专栏已存在，请直接在对应的 notes 子目录里写文章。');
  const key=fs.readdirSync('notes').find(n=>eq(n,name))||name;
  const folder=path.join('notes',key);
  if(fs.existsSync(folder)){
    if(!fs.lstatSync(folder).isDirectory())fail('同名路径不是普通目录。');
    console.log('将使用已有目录 '+folder+'。其中未标注为草稿或示例的 Markdown 文章将进入博客。');
    if((await ask('确认使用此目录？输入 Y 继续。\n> ')).trim().toUpperCase()!=='Y')return;
  }
  const prefix=name.replace(/\s+/g,'-');
  let slug=prefix;
  const taken=s=>eq(s,'journal')||cols.some(([key,c])=>eq(s,c.slug||key))||fs.existsSync(path.join('c',s));
  for(let n=2;taken(slug);n++)slug=prefix+'-'+n;
  fs.mkdirSync(folder,{recursive:true});
  if(!fs.readdirSync(folder).length)fs.writeFileSync(path.join(folder,'.gitkeep'),'');
  config.columns[key]={title:name,slug};
  fs.writeFileSync('settings.json',JSON.stringify(config,null,2)+'\n');
  console.log('已在本地添加专栏。请把 Markdown 文章和同级图片目录放在 '+path.resolve(folder));
  require('./build.cjs');
  console.log('尚未上传。双击“更新博客.cmd”可预览。');
}

async function sync(ask){
  const branch=git('branch','--show-current').trim();
  if(branch!=='main')fail('当前分支不是 main，本次没有上传。');
  if(git('diff','--cached','--name-only').trim())fail('已有暂存文件，请先用 git status 检查并处理，脚本不会替你提交其他工作。');
  const dest=git('remote','get-url','--push','origin').trim();
  if(!/^(https:\/\/github\.com\/|git@github\.com:)[\w.-]+\/[\w.-]+$/i.test(dest))
    fail('请检查 origin 是否指向自己的 GitHub 博客仓库。');
  console.log('目标仓库 '+dest+'  main');
  const {inputs,outputs,sources}=require('./build.cjs');
  run('fetch','origin','main');
  const behind=Number(git('rev-list','--count','HEAD..origin/main').trim());
  if(behind)fail('GitHub 上有新提交，请先检查本地修改，再执行 git pull --ff-only origin main，解决冲突后重试。');
  const ahead=Number(git('rev-list','--count','origin/main..HEAD').trim());
  if(ahead){
    console.log('已有尚未推送的提交，本次也会一起推送。');
    console.log(git('log','--oneline','--stat','origin/main..HEAD'));
  }
  const managed=new Set(['settings.json','.pages-manifest.json','ui/window-journal.jpg',...inputs,...outputs]);
  for(const col of sources)managed.add('notes/'+col.name+'/.gitkeep');
  const tracked=git('ls-tree','--name-only','HEAD','.pages-manifest.json').trim();
  if(tracked){
    const previous=JSON.parse(git('show','HEAD:.pages-manifest.json'));
    for(const file of Object.keys(previous))if(!fs.existsSync(file))managed.add(file);
  }
  const entries=git('status','--porcelain=v1','-z','--no-renames','--untracked-files=all').split('\0').filter(Boolean);
  const paths=[],localImages=[];
  console.log('\n将公开的改动（新增、修改或删除）');
  for(const entry of entries){
    const file=entry.slice(3);
    const removedNote=entry.startsWith(' D')&&sources.some(c=>file.startsWith('notes/'+c.name+'/'))&&/\.(md|png|jpe?g|webp|avif|bmp|svg|gif)$/i.test(file);
    if(managed.has(file)||removedNote){
      paths.push(file);console.log('  '+entry);
    }else if(entry.startsWith('?? ')&&file.startsWith('notes/')&&/\.(png|jpe?g|webp|avif|bmp|svg|gif)$/i.test(file)){
      localImages.push(file);
    }else console.log('  [跳过] '+file);
  }
  if(localImages.length){
    console.log('\n另有 '+localImages.length+' 张本地图片未被本次生成的文章按路径引用，已保留在电脑上，不会上传。');
    if(process.argv.includes('--details'))for(const file of localImages)console.log('  [未引用] '+file);
  }
  if(!paths.length&&!ahead){console.log('没有需要推送的文章改动。');return}
  console.log('\n将上传上面列出的网页、原文和图片。请检查是否包含私人资料。');
  if((await ask('确认发布到 GitHub？输入 Y 继续，直接回车取消。\n> ')).trim().toUpperCase()!=='Y'){
    console.log('已取消，没有提交或推送。');return;
  }
  if(paths.length){
    if(git('diff','--cached','--name-only').trim())fail('暂存区发生变化，请重新检查。');
    execFileSync('git',['--literal-pathspecs','add','-A','--pathspec-from-file=-','--pathspec-file-nul'],{input:paths.join('\0')+'\0',stdio:['pipe','inherit','inherit']});
    run('commit','-m','更新博客文章与专栏');
  }
  run('push','origin','main');
  console.log('推送成功。GitHub Pages 正在部署，可以到仓库的 Actions 页面查看进度。');
}

(async()=>{
  const rl=createInterface({input:process.stdin,output:process.stdout});
  try{
    const ask=text=>rl.question(text);
    if(process.argv[2]==='column')await createColumn(ask);
    else if(process.argv[2]==='sync')await sync(ask);
    else fail('请选择 column 或 sync。');
  }finally{rl.close()}
})().catch(err=>{console.error('\n操作未完成。'+err.message);process.exitCode=1});
