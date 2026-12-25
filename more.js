(()=>{
const make=(tag,html)=>{const n=document.createElement(tag);n.innerHTML=html;return n};
const main=document.querySelector('main');
const [setup,style,create]=document.querySelectorAll('section');
const view=make('section','<h2>4. Your scenes</h2><label>Fit timing to your voiceover<input type="file" id="voice" accept="audio/*"></label>');
const extras=make('section','<h2>Thumbnail maker</h2><input id="ttitle" placeholder="Thumbnail text and idea"><button id="tmake">Make thumbnail</button><div id="thumb"></div><h2>Project library</h2><input id="pname" placeholder="Project name"><button id="psave">Save project</button><select id="plist"></select><button id="popen">Open</button><button id="pdel">Delete</button>');
main.insertBefore(view,$('msg'));main.insertBefore(extras,$('msg'));
view.append($('scenes'),$('full').parentElement,$('learn'));
setup.append($('backup'),$('restore').parentElement);
style.querySelector('h2').after(make('div','<select id="series"></select><button id="newseries">New series</button>'));
style.append(make('label','Your logo or character (PNG)<input type="file" id="logo" accept="image/*">'),make('button','Remove logo'));
const unlogo=style.lastChild;

document.head.insertAdjacentHTML('beforeend','<style>body{padding-bottom:calc(90px + env(safe-area-inset-bottom))}h1{font-size:2rem;margin-top:16px}h1+p{display:none}#tabs{position:fixed;left:0;right:0;bottom:0;display:flex;background:var(--card);border-top:1px solid var(--line);padding:6px 4px calc(6px + env(safe-area-inset-bottom));z-index:5}#tabs button{flex:1;margin:0 2px;padding:10px 0;font-size:.8rem;background:none}#tabs button.on{background:#7b4dff;color:#fff}#msg{position:fixed;left:12px;right:12px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:6}</style>');
const pages={Setup:setup,Style:style,Create:create,Scenes:view,Extras:extras};
const tabs=make('nav','');tabs.id='tabs';document.body.append(tabs);
const show=name=>{
  for(const [k,p] of Object.entries(pages))p.hidden=k!==name;
  [...tabs.children].forEach(b=>b.classList.toggle('on',b.textContent===name));
  save('tab',name);scrollTo(0,0);
  pages[name].querySelectorAll('iframe').forEach(f=>f.contentWindow.postMessage('play','*'));
};
for(const k in pages){const b=make('button',k);b.onclick=()=>show(k);tabs.append(b)}
$('msg').onclick=()=>say('');
for(const id of ['make','build']){const old=$(id).onclick;$(id).onclick=async e=>{const before=scenes;await old(e);if(scenes!==before)show('Scenes')}}

let all=load('allstyles',{Main:$('style').value}),cur=load('cur','Main');
const list=()=>{$('series').replaceChildren(...Object.keys(all).map(k=>new Option(k,k,false,k===cur)))};
const swap=name=>{all[cur]=$('style').value;cur=name;$('style').value=all[cur]||'';$('style').dispatchEvent(new Event('input'));save('allstyles',all);save('cur',cur);list()};
$('series').onchange=()=>swap($('series').value);
$('newseries').onclick=()=>{const n=(prompt('Series name?')||'').trim();if(n)swap(n)};
list();

let logo=load('logo','');
$('logo').onchange=async()=>{
  const b=await createImageBitmap($('logo').files[0]),s=Math.min(1,300/Math.max(b.width,b.height)),c=document.createElement('canvas');
  c.width=b.width*s;c.height=b.height*s;c.getContext('2d').drawImage(b,0,0,c.width,c.height);
  logo=c.toDataURL('image/png');save('logo',logo);render();say('Logo added to your scenes.');
};
unlogo.onclick=()=>{logo='';save('logo','');render();say('Logo removed.')};

const oldPlayer=player;
player=sc=>{
  let h=oldPlayer(sc).replace('onmessage=e=>{',"onmessage=e=>{if(e.data=='png'){c.toBlob(b=>parent.postMessage(b,'*'));return}");
  if(logo&&!sc.thumb)h=h.replace("default-src 'none';","default-src 'none';img-src data:;")
    .replace('let draw,start,rec,raf;',()=>`let draw,start,rec,raf;const logo=new Image();logo.src='${logo}';`)
    .replace('x.restore()}\nfunction frame','x.restore();if(logo.complete&&logo.naturalWidth)x.drawImage(logo,c.width-180,30,150,150*logo.naturalHeight/logo.naturalWidth)}\nfunction frame');
  return h;
};
const oldMessage=onmessage;
onmessage=e=>{
  oldMessage(e);
  if(e.data?.type==='image/png'){const a=$('thumb').querySelector('a');if(a){a.download='thumbnail.png';a.textContent='Download PNG';say('Thumbnail ready.')}}
};

const oldRender=render;
render=()=>{
  oldRender();
  document.querySelectorAll('#scenes article').forEach((a,i)=>{
    const three=make('button','3 versions'),len=make('button','Set length');
    three.onclick=()=>run(three,'Making 3 versions…',async()=>{
      const out=await ai([{text:`Make 3 clearly different versions of this scene and return a JSON array. ${RULES}\nStyle guide:\n${$('style').value}\nScene:\n${JSON.stringify(scenes[i])}`}],true);
      scenes.splice(i,1,...[out.scenes||out].flat());save('scenes',scenes);render();
    });
    len.onclick=()=>{const n=+prompt('Length in seconds?',scenes[i].seconds);if(n>0){scenes[i].seconds=n;save('scenes',scenes);render()}};
    a.append(three,len);
  });
};

$('voice').onchange=()=>{
  if(!scenes.length)return say('Make scenes first.');
  const au=new Audio(URL.createObjectURL($('voice').files[0]));
  au.onloadedmetadata=()=>{
    const k=au.duration/scenes.reduce((n,s)=>n+(+s.seconds||6),0);
    if(!isFinite(k))return say('Could not read the audio length.');
    scenes.forEach(s=>s.seconds=Math.round((+s.seconds||6)*k*10)/10);
    save('scenes',scenes);render();say('Scene timing now matches your voiceover length.');
  };
};

$('tmake').onclick=()=>run($('tmake'),'Designing your thumbnail…',async()=>{
  const t=$('ttitle').value.trim();if(!t)throw Error('Write the thumbnail text first.');
  const out=await ai([{text:`Design one bold, static YouTube thumbnail about: ${t}. Return one scene as JSON. ${RULES}\nStyle guide:\n${$('style').value}`}],true);
  const a=make('article','<h2>Thumbnail</h2><iframe sandbox="allow-scripts"></iframe><button>Save PNG</button><a></a>');
  const f=a.querySelector('iframe');f.srcdoc=player({...[out.scenes||out].flat()[0],seconds:1,thumb:true});
  a.querySelector('button').onclick=()=>f.contentWindow.postMessage('png','*');
  $('thumb').replaceChildren(a);
});

let lib=load('lib',{});
const plist=()=>$('plist').replaceChildren(...Object.keys(lib).map(k=>new Option(k)));
$('psave').onclick=()=>{const n=$('pname').value.trim();if(!n)return say('Name the project first.');lib[n]={scenes,script:$('script').value};save('lib',lib);plist();say('Project saved.')};
$('popen').onclick=()=>{const p=lib[$('plist').value];if(!p)return;scenes=[...p.scenes];$('script').value=p.script;save('scenes',scenes);save('script',p.script);render();show('Scenes')};
$('pdel').onclick=()=>{const n=$('plist').value;if(n&&confirm('Delete '+n+'?')){delete lib[n];save('lib',lib);plist()}};
plist();
render();show(load('tab',$('key').value?'Create':'Setup'));
})();
