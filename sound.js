(()=>{
const el=(tag,html)=>{const n=document.createElement(tag);n.innerHTML=html;return n};
const view=$('scenes').closest('section');
document.head.insertAdjacentHTML('beforeend',`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@800&display=swap"><style>
#hframe{max-height:36vh}
#sndCard h3{margin:16px 0 8px}
#sndText{font-size:1.25rem;line-height:1.6;max-height:40vh;overflow:auto;padding:12px;border:1px solid var(--line);border-radius:14px}
#sndResult video{width:100%;max-height:50vh;border-radius:14px;background:#000}
.stage{position:fixed;inset:0;z-index:100;background:#000;display:flex;align-items:center;justify-content:center}
.stage canvas{max-width:100%;max-height:100%;min-height:0}
.stage button{position:absolute;right:12px;top:calc(10px + env(safe-area-inset-top));margin:0;min-height:36px;background:#fff;color:#000}
</style>`);

/* messages clear themselves */
let clearer,since=0;
new MutationObserver(()=>{clearTimeout(clearer);since=Date.now();const t=$('msg').textContent;if(t&&!t.endsWith('…'))clearer=setTimeout(()=>say(''),3500+t.length*40)}).observe($('msg'),{childList:true});
addEventListener('hashchange',()=>{if(Date.now()-since>500&&!$('msg').textContent.endsWith('…'))say('')});

/* 9:16 or 16:9 */
const mark=()=>document.querySelectorAll('.ratio').forEach(s=>[...s.children].forEach((b,i)=>b.classList.toggle('on',i!==+$('tall').checked)));
const ratio=()=>{const s=el('div','<button>9:16 Shorts</button><button>16:9 Wide</button>');s.className='seg ratio';[...s.children].forEach((b,i)=>b.onclick=()=>{$('tall').checked=!i;$('tall').onchange();mark()});return s};
$('tall').parentElement.hidden=true;$('tall').parentElement.after(ratio());

const card=el('div',`<h3>Sound and export</h3>
<button id="sndRec">Record voiceover</button><p id="sndText" hidden></p>
<label>Or upload your voice<input type="file" id="sndVoice" accept="audio/*"></label>
<label>Background music<input type="file" id="sndMusic" accept="audio/*"></label>
<label><input type="checkbox" id="sndFx" checked style="width:auto"> Whoosh and pop effects</label>
<button id="sndPlay">Preview with sound</button><button id="sndOut" class="primary">Export video</button><div id="sndResult"></div>`);
card.id='sndCard';$('scenes').after(card);card.querySelector('h3').after(ratio());

let voice=null,music=null,mic=null,stopStage=null,lastLines;
const scene=()=>scenes.find(s=>s.motion);
$('sndRec').onclick=async()=>{
  if(mic)return mic.stop();
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:true}),bits=[];
    mic=new MediaRecorder(stream);
    mic.ondataavailable=e=>bits.push(e.data);
    mic.onstop=()=>{voice=new Blob(bits,{type:mic.mimeType});mic=null;stream.getTracks().forEach(t=>t.stop());$('sndText').hidden=true;$('sndRec').textContent='Voiceover ready. Record again'};
    mic.start();
    $('sndRec').textContent='Stop recording';
    $('sndText').textContent=scene().motion.flatMap(g=>g.lines).join(' ');$('sndText').hidden=false;
  }catch{say('Allow microphone access to record your voice.')}
};
$('sndVoice').onchange=()=>voice=$('sndVoice').files[0]||null;
$('sndMusic').onchange=()=>music=$('sndMusic').files[0]||null;

/* drawn and mixed in one place, on one clock, so sound stays in step */
const stage=async record=>{
  const sc=scene();if(!sc||stopStage)return;stopStage=()=>{};
  const tall=$('tall').checked,W=tall?1080:1920,H=tall?1920:1080,ac=new AudioContext();
  let v,m,lock;
  try{const decode=async b=>b&&ac.decodeAudioData(await b.arrayBuffer());const mood=$('sndMood')?.value;[v,m]=await Promise.all([decode(voice),mood?composeMusic(mood):decode(music)])}
  catch{ac.close();stopStage=null;return say('That audio file could not be read.')}
  try{await document.fonts.load('800 40px "Baloo 2"')}catch{}
  try{lock=await navigator.wakeLock.request('screen')}catch{}
  const total=v?v.duration+.6:+sc.seconds;
  const data=v?await syncCaptions(v,voice,sc.motion,total):sc.motion;
  const out=ac.createMediaStreamDestination(),t0=ac.currentTime+.3;
  const wire=node=>{node.connect(out);node.connect(ac.destination)};
  const sound=(buffer,level,when,loop=false)=>{const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buffer;s.loop=loop;g.gain.value=level;s.connect(g);wire(g);s.start(when);return s};
  const tone=(when,from,to,len,level)=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(from,when);o.frequency.exponentialRampToValueAtTime(to,when+len);g.gain.setValueAtTime(level,when);g.gain.exponentialRampToValueAtTime(.001,when+len);o.connect(g);wire(g);o.start(when);o.stop(when+len)};
  if($('sndFx').checked){
    const noise=ac.createBuffer(1,ac.sampleRate*.4,ac.sampleRate),d=noise.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/d.length);
    const k=total/data.reduce((a,g)=>a+g.dur,0);let o=0;
    data.forEach((g,i)=>{
      const at=s=>t0+(o+s)*k;
      if(i){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),level=ac.createGain();s.buffer=noise;f.type='bandpass';f.frequency.setValueAtTime(300,at(0));f.frequency.exponentialRampToValueAtTime(3500,at(0)+.4);level.gain.value=.35;s.connect(f);f.connect(level);wire(level);s.start(at(0))}
      if(g.type!='meter')g.items.forEach((_,j)=>tone(at(.6+j*g.dur*.5/g.items.length),700,250,.12,.25));
      if(g.type=='versus'&&g.items.length)tone(at(g.dur*.65),880,1320,.35,.2);
      o+=g.dur;
    });
  }
  if(v){const s=ac.createBufferSource(),rumble=ac.createBiquadFilter(),even=ac.createDynamicsCompressor();s.buffer=v;rumble.type='highpass';rumble.frequency.value=90;s.connect(rumble);rumble.connect(even);wire(even);s.start(t0)}
  if(m)sound(m,v?.14:.5,t0,true);

  const box=el('div',`<canvas></canvas><button>${record?'Cancel':'Close'}</button>`);box.className='stage';document.body.append(box);
  const cv=box.firstChild;cv.width=W;cv.height=H;
  const x=cv.getContext('2d'),src=load('logo',''),logo=src&&Object.assign(new Image(),{src});
  let raf,rec,over=false;const bits=[];
  const finish=done=>{
    if(over)return;over=true;stopStage=null;cancelAnimationFrame(raf);
    if(rec){if(!done)rec.onstop=null;rec.stop()}
    box.remove();lock?.release();setTimeout(()=>ac.close(),500);
  };
  stopStage=finish;box.lastChild.onclick=()=>finish(false);
  if(record){
    const type=['video/mp4','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
    rec=new MediaRecorder(new MediaStream([...cv.captureStream(30).getVideoTracks(),...out.stream.getAudioTracks()]),{mimeType:type,videoBitsPerSecond:1e7});
    rec.ondataavailable=e=>bits.push(e.data);
    rec.onstop=()=>{
      const url=URL.createObjectURL(new Blob(bits,{type}));
      $('sndResult').innerHTML='<video controls playsinline></video><a class="primary">Save video</a>';
      $('sndResult').firstChild.src=url;
      Object.assign($('sndResult').lastChild,{href:url,download:`video-${tall?'9x16':'16x9'}.${type.includes('mp4')?'mp4':'webm'}`});
      say('Video ready. Tap "Save video".');
    };
  }
  const frame=()=>{
    const now=ac.currentTime-t0;
    x.setTransform(1,0,0,1,0,0);
    motionEngine(x,Math.max(0,Math.min(now,total)),W,H,data,total);
    x.setTransform(1,0,0,1,0,0);
    if(logo?.naturalWidth)x.drawImage(logo,W-230,70,190,190*logo.naturalHeight/logo.naturalWidth);
    if(now<total)raf=requestAnimationFrame(frame);else finish(true);
  };
  frame();rec?.start();
};
$('sndPlay').onclick=()=>stage(false);
$('sndOut').onclick=()=>stage(true);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&stopStage){stopStage(false);say('Stopped because you left the app.')}});

const fit=[...view.querySelectorAll('label')].find(n=>n.textContent.includes('Fit timing'));
const prevRender=render;
render=()=>{
  prevRender();
  const sc=scene(),lines=JSON.stringify(sc?.motion.map(g=>g.lines));
  card.hidden=!sc;if(fit)fit.hidden=!!sc;
  if(lines!==lastLines){lastLines=lines;voice=null;$('sndVoice').value='';$('sndRec').textContent='Record voiceover';$('sndResult').replaceChildren()}
  document.querySelectorAll('#scenes article').forEach((a,i)=>{
    if(scenes[i].motion)[...a.querySelectorAll('button')].find(b=>b.textContent==='Record video').hidden=true;
  });
};
if(!load('ratioSet',false)){$('tall').checked=true;$('tall').onchange();save('ratioSet',true)}
mark();render();
})();
