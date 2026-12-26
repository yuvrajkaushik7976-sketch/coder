(()=>{
const el=(tag,html,id)=>{const n=document.createElement(tag);n.innerHTML=html;if(id)n.id=id;return n};
const main=document.querySelector('main');
const [setup,style,create,view,extras]=main.querySelectorAll(':scope>section');

document.head.insertAdjacentHTML('beforeend',`<style>
[hidden]{display:none!important}
body{padding-bottom:calc(110px + env(safe-area-inset-bottom))}
section{border-radius:24px;padding:20px}
h2{font-size:1.3rem}
button{min-height:48px;border-radius:14px}
input[type=file]{border-style:dashed;padding:16px}
.sub{color:var(--mute);margin-bottom:16px}
#make,#build,#analyze,#learn,.primary,article a[href]{display:block;width:100%;min-height:56px;text-align:center;border-radius:14px;text-decoration:none;background:linear-gradient(100deg,#6a3df5,#d6246e);color:#fff}
a.primary,article a[href]{padding:16px;margin:8px 0}
#home{background:none;border:0;padding:0}
#home h1{font-size:2.2rem;margin:28px 0 4px}
#home button{display:block;width:100%;text-align:left;margin:0;padding:20px;border-radius:22px;background:var(--card);border:1px solid var(--line)}
#home small{display:block;font-weight:500;opacity:.85}
#home .hero{margin-bottom:12px;min-height:112px}
#home .lead{min-height:156px;font-size:1.3rem;border:0;color:#fff;background:linear-gradient(120deg,#6a3df5,#d6246e 60%,#c2560c)}
.tiles{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#tabs{left:12px;right:12px;bottom:calc(10px + env(safe-area-inset-bottom));padding:6px;border:1px solid var(--line);border-radius:22px}
#tabs button{display:flex;flex-direction:column;align-items:center;gap:2px;font-size:.7rem;color:var(--mute);padding:6px 0}
#tabs button.on{background:#6a3df5;color:#fff}
#tabs svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2}
#msg{bottom:calc(92px + env(safe-area-inset-bottom))}
.seg{display:flex;gap:4px;background:var(--bg);padding:4px;border-radius:16px;margin-bottom:12px}
.seg button{flex:1;margin:0;background:none}
.seg button.on{background:var(--line)}
#hframe{aspect-ratio:9/16;max-height:60vh}
#hout video{width:100%;max-height:60vh;border-radius:14px;background:#000}
#hpill{position:fixed;top:calc(10px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:100;display:flex;gap:12px;align-items:center;white-space:nowrap;background:#000d;color:#fff;padding:4px 4px 4px 16px;border-radius:99px}
#hpill button{margin:0;min-height:36px;background:#fff;color:#000}
</style>`);

/* pages */
const home=el('section',`<div class="sub">What are you making today?</div>
<button class="hero lead" data-go="Create">Script to video<small>Paste a script, get a moving video</small></button>
<button class="hero" data-go="Record">HTML to video<small>Upload an animation, download the video</small></button>
<div class="tiles"><button data-go="Style">My style</button><button data-go="Thumbnail">Thumbnail</button><button data-go="Projects">Projects</button><button data-go="Scenes">Last video</button></div>`,'home');
main.querySelector('h1+p')?.remove();
home.prepend(main.querySelector('h1'));
const thumbs=el('section','');
thumbs.append(extras.querySelector('h2'),$('ttitle'),$('tmake'),$('thumb'));
const rec=el('section',`<h2>HTML to video</h2><div class="sub">Upload a canvas animation and record it as it plays.</div>
<input type="file" id="hfile" accept=".html,.htm,text/html">
<div id="hstage" hidden><iframe id="hframe" sandbox="allow-scripts"></iframe>
<label>Length in seconds<input id="hsecs" type="number" inputmode="numeric" min="1" value="30"></label>
<label><input type="checkbox" id="htap" style="width:auto"> It starts with a tap</label>
<button id="hrec" class="primary">Record video</button></div><div id="hout"></div>`);
main.prepend(home);main.insertBefore(rec,$('msg'));main.insertBefore(thumbs,$('msg'));
for(const [p,t] of [[setup,'Settings'],[style,'Your style'],[create,'Script to video'],[view,'Your video']])p.querySelector('h2').textContent=t;

/* navigation: the phone's back button works too */
const ICON={Home:'M3 11l9-8 9 8v10h-6v-6H9v6H3z',Create:'M4 20h4L19 9l-4-4L4 16z',Record:'M12 4a8 8 0 100 16 8 8 0 000-16zm0 5a3 3 0 110 6 3 3 0 010-6z',Scenes:'M6 4l13 8-13 8z',Settings:'M4 7h10m4 0h2M4 17h2m4 0h10M16 4v6M8 14v6'};
$('tabs').remove();
const nav=el('nav',Object.entries(ICON).map(([k,d])=>`<button><svg viewBox="0 0 24 24"><path d="${d}"/></svg>${k}</button>`).join(''),'tabs');
document.body.append(nav);
const pages={Home:home,Create:create,Record:rec,Scenes:view,Settings:setup,Style:style,Thumbnail:thumbs,Projects:extras};
const show=name=>{
  if(!pages[name])name='Home';
  for(const k in pages)pages[k].hidden=k!==name;
  [...nav.children].forEach(b=>b.classList.toggle('on',b.textContent===name));
  scrollTo(0,0);
  if(name==='Scenes')view.querySelectorAll('iframe').forEach(f=>f.contentWindow.postMessage('play','*'));
};
const go=name=>location.hash.slice(1)===name?show(name):location.hash=name;
onhashchange=()=>show(location.hash.slice(1));
[...nav.children].forEach(b=>b.onclick=()=>go(b.textContent));
home.onclick=e=>{const b=e.target.closest('[data-go]');if(b)go(b.dataset.go)};
for(const id of ['build','popen']){const old=$(id).onclick;$(id).onclick=async e=>{const before=scenes;await old(e);if(scenes!==before)go('Scenes')}}

/* two modes on the Create page */
const seg=el('div','<button>Moving video</button><button>Scene by scene</button>');seg.className='seg';
create.querySelector('h2').after(seg);
const mode=multi=>{
  for(const n of [$('fx'),$('wild').parentElement,$('board'),$('plan'),$('build')])n.hidden=!multi;
  $('make').hidden=multi;
  [...seg.children].forEach((b,i)=>b.classList.toggle('on',i==+multi));
  save('mode',multi);
};
seg.children[0].onclick=()=>mode(false);seg.children[1].onclick=()=>mode(true);
mode(load('mode',false));

/* HTML to video */
const RECORDER=`<script>addEventListener('load',()=>{
const c=[...document.querySelectorAll('canvas')].sort((a,b)=>b.width*b.height-a.width*a.height)[0];
const send=m=>parent.postMessage(m,'*');
addEventListener('message',e=>{if(!e.data.record)return;try{
const type=['video/mp4','video/webm'].find(m=>MediaRecorder.isTypeSupported(m)),bits=[],r=new MediaRecorder(c.captureStream(30),{mimeType:type,videoBitsPerSecond:1e7});
r.ondataavailable=v=>bits.push(v.data);r.onstop=()=>send({video:new Blob(bits,{type})});
r.start();if(e.data.tap)c.click();setTimeout(()=>r.stop(),e.data.seconds*1000);
}catch(x){send({error:x.message})}});
document.fonts.ready.then(()=>{let len=0;try{len=+total||0}catch{}send(c?{w:c.width,h:c.height,len}:{error:'This file has no canvas, so it cannot be recorded.'})});
})<\/script>`;
const inject=h=>{const i=h.lastIndexOf('</body>');return i<0?h+RECORDER:h.slice(0,i)+RECORDER+h.slice(i)};
const f=$('hframe'),pill=el('div','<span></span><button>Cancel</button>','hpill');
pill.hidden=true;document.body.append(pill);
const label=pill.firstChild;
let page='',name='video',ratio='9/16',pending=false,timer=0,lock;
const fresh=()=>f.srcdoc=inject(page);
const stop=()=>{pending=false;clearInterval(timer);timer=0;pill.hidden=true;f.style.cssText='';f.style.aspectRatio=ratio;lock?.release();lock=null};
$('hfile').onchange=async()=>{
  const file=$('hfile').files[0];if(!file)return;
  stop();name=file.name.replace(/\.html?$/i,'');page=await file.text();
  $('htap').checked=/tap to|onclick|['"]click['"]/i.test(page);
  $('hstage').hidden=false;$('hout').replaceChildren();fresh();
};
$('hrec').onclick=async()=>{
  stop();pending=true;pill.hidden=false;label.textContent='Starting…';
  f.style.cssText='position:fixed;inset:0;width:100%;height:100%;aspect-ratio:auto;max-height:none;z-index:99;border-radius:0';
  try{lock=await navigator.wakeLock.request('screen')}catch{}
  fresh();
};
const cancel=why=>{stop();fresh();say(why)};
pill.lastChild.onclick=()=>cancel('Recording cancelled.');
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(timer||pending))cancel('You left the app, so recording was cancelled. Keep it open and record again.')});
addEventListener('message',e=>{
  const m=e.data;if(e.source!==f.contentWindow||!m)return;
  if(m.error){stop();say(m.error)}
  else if(m.video){
    stop();
    const url=URL.createObjectURL(m.video);
    $('hout').innerHTML='<video controls playsinline></video><a class="primary">Save video</a>';
    $('hout').firstChild.src=url;
    Object.assign($('hout').lastChild,{href:url,download:name+(m.video.type.includes('mp4')?'.mp4':'.webm')});
    say('Video ready. Tap "Save video".');
  }else if(m.w){
    ratio=m.w+'/'+m.h;
    if(!pending){f.style.aspectRatio=ratio;if(m.len)$('hsecs').value=Math.ceil(m.len)+1;return}
    pending=false;
    const seconds=Math.max(1,+$('hsecs').value||30);let done=0;
    f.contentWindow.postMessage({record:1,seconds,tap:$('htap').checked},'*');
    const tick=()=>label.textContent=`Recording ${done} / ${seconds} s`;tick();
    timer=setInterval(()=>{done=Math.min(done+1,seconds);tick()},1000);
  }
});
show(location.hash.slice(1));
})();
