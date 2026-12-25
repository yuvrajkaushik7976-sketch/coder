(()=>{
const add=(html,box,before)=>{const d=document.createElement('div');d.innerHTML=html;box.insertBefore(d,before||null)};
const [,styleBox,makeBox]=document.querySelectorAll('section');
document.head.insertAdjacentHTML('beforeend','<style>select{width:100%;font:inherit;color:inherit;background:var(--bg);border:2px solid var(--line);border-radius:12px;padding:12px;margin:6px 0}body.tall iframe{aspect-ratio:9/16}.sw{display:inline-block;width:34px;height:34px;border-radius:10px;margin:4px;border:1px solid var(--line)}#review{white-space:pre-wrap}</style>');
add('<div id="dna"></div><label>Or learn from one of your videos<input type="file" id="vid" accept="video/*"></label><button id="backup">Download backup</button><label>Restore backup<input type="file" id="restore" accept=".json"></label>',styleBox);
add('<select id="lang"><option value="hi-IN">Hindi</option><option value="en-IN">English</option></select><button id="mic">🎤 Speak script</button>',makeBox,$('script'));
add('<label><input type="checkbox" id="tall" style="width:auto"> Shorts (9:16)</label><select id="fx"><option value="">No extra effect</option><option>glitch</option><option>neon glow</option><option>particles</option><option>3D camera moves</option></select><label>My style ↔ surprise me<input type="range" id="wild" min="0" max="10" value="2"></label><button id="board">Storyboard first</button><textarea id="plan" rows="6" placeholder="Your storyboard appears here. Edit it, then build."></textarea><button id="build">Build this storyboard</button>',makeBox,$('make'));
add('<div id="full"></div><button id="join">Make full video</button><button id="director">Rate my hook</button><p id="review"></p>',makeBox,$('learn'));

const base=ai;
ai=async(parts,json)=>{
  if(json)parts=[...parts,{text:`The canvas is ${$('tall').checked?'720x1280 vertical':'1280x720'}; lay out using W and H. ${$('fx').value?'Add this effect tastefully: '+$('fx').value+'. ':''}Creativity ${$('wild').value}/10, where 0 follows the style guide exactly.`}];
  const chosen=$('model').value;let err;
  for(const m of [chosen,chosen,'gemini-3.5-flash-lite','gemini-3.1-flash-lite']){
    $('model').value=m;const p=base(parts,json);$('model').value=chosen;
    try{return await p}catch(e){err=e;if(!/demand|overload|unavailable|limit|JSON/i.test(e.message))throw e}
    say('Gemini is busy. Trying again…');await new Promise(r=>setTimeout(r,4000));
  }
  throw err;
};

const dna=()=>$('dna').innerHTML=[...new Set($('style').value.match(/#[0-9a-f]{6}\b/gi)||[])].slice(0,8).map(c=>`<span class="sw" style="background:${c}" title="${c}"></span>`).join('');
$('style').addEventListener('input',dna);
for(const id of ['analyze','learn']){const old=$(id).onclick;$(id).onclick=async e=>{await old(e);dna()}}

$('vid').onchange=()=>run($('vid'),'Studying your video…',async()=>{
  const v=document.createElement('video');v.muted=true;v.preload='auto';v.src=URL.createObjectURL($('vid').files[0]);
  const wait=n=>new Promise((ok,no)=>{v.addEventListener(n,ok,{once:true});v.addEventListener('error',()=>no(Error('Could not read that video.')),{once:true})});
  await wait('loadeddata');
  const s=Math.min(1,1024/Math.max(v.videoWidth,v.videoHeight)),c=document.createElement('canvas'),parts=[];
  c.width=v.videoWidth*s;c.height=v.videoHeight*s;
  for(let i=0;i<12;i++){const done=wait('seeked');v.currentTime=v.duration*(i+.5)/12;await done;c.getContext('2d').drawImage(v,0,0,c.width,c.height);parts.push({inline_data:{mime_type:'image/jpeg',data:c.toDataURL('image/jpeg',.8).split(',')[1]}})}
  URL.revokeObjectURL(v.src);
  parts.push({text:'These frames are from my video. Write a short style guide (hex colours, typography, layout, motion, tone) for a canvas animator. Ignore platform interface and subtitles. Merge with my current guide:\n'+$('style').value});
  $('style').value=await ai(parts);save('style',$('style').value);dna();
});

$('backup').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({style:$('style').value,notes,count,scenes})],{type:'application/json'}));a.download='scene-studio-backup.json';a.click()};
$('restore').onchange=async()=>{try{
  const b=JSON.parse(await $('restore').files[0].text());
  if(typeof b.style!='string')throw 0;
  $('style').value=b.style;notes=b.notes||[];count=b.count||0;scenes=b.scenes||[];
  save('style',b.style);save('notes',notes);save('count',count);save('scenes',scenes);
  $('count').textContent=count;render();dna();say('Backup restored.');
}catch{say('That file is not a backup.')}};

$('mic').onclick=()=>{
  const R=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!R)return say('Voice typing is not supported here.');
  const r=new R();r.lang=$('lang').value;
  r.onresult=e=>{$('script').value+=' '+e.results[0][0].transcript;save('script',$('script').value)};
  r.onerror=()=>say('Could not hear you. Allow the microphone and try again.');
  r.onend=()=>$('mic').textContent='🎤 Speak script';
  $('mic').textContent='Listening…';r.start();
};

$('board').onclick=()=>run($('board'),'Planning scenes…',async()=>{
  const s=$('script').value.trim();if(!s)throw Error('Add your script first.');
  $('plan').value=await ai([{text:`Plan at most 6 animated scenes for this YouTube script. One line per scene: title | what we see | seconds. No other text.\nStyle guide:\n${$('style').value}\nScript:\n${s}`}]);
});
$('build').onclick=()=>run($('build'),'Building scenes… this can take a minute.',async()=>{
  if(!$('plan').value.trim())throw Error('Make a storyboard first.');
  const out=await ai([{text:`Build each storyboard line as a scene and return a JSON array. ${RULES}\nStyle guide:\n${$('style').value}\nStoryboard:\n${$('plan').value}\nScript:\n${$('script').value}`}],true);
  scenes=[out.scenes||out].flat();save('scenes',scenes);render();
});

const oldPlayer=player;
player=sc=>$('tall').checked?oldPlayer(sc).replace('width="1280" height="720"','width="720" height="1280"').replace('draw(x,t,1280,720)','draw(x,t,720,1280)'):oldPlayer(sc);
const shape=()=>document.body.classList.toggle('tall',$('tall').checked);
$('tall').checked=load('tall',false);shape();
$('tall').onchange=()=>{save('tall',$('tall').checked);shape();render()};

const oldRender=render;
render=()=>{
  oldRender();$('full').replaceChildren();
  document.querySelectorAll('#scenes article').forEach((a,i)=>{
    const btn=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;a.append(b)};
    btn('Not my style',()=>{notes.push('Disliked scene: '+scenes[i].title+'. '+a.querySelector('input').value);save('notes',notes);say('Noted. It counts when you finish the video.')});
    btn('Move up',()=>{if(!i)return;[scenes[i-1],scenes[i]]=[scenes[i],scenes[i-1]];save('scenes',scenes);render()});
    btn('Delete',()=>{if(!confirm('Delete this scene?'))return;scenes.splice(i,1);save('scenes',scenes);render()});
  });
};

$('join').onclick=()=>{
  if(!scenes.length)return say('Make scenes first.');
  const L=scenes.map(s=>[+s.seconds||6,String(s.code)]);
  const code=`const L=${JSON.stringify(L)};let i=0;while(i<L.length-1&&t>=L[i][0])t-=L[i++][0];ctx._f??=[];ctx._f[i]??=new Function('ctx','t','W','H',L[i][1]);ctx._f[i](ctx,t,W,H)`;
  const a=document.createElement('article');
  a.innerHTML='<h2>Full video</h2><iframe sandbox="allow-scripts"></iframe><button>Record full video</button><a></a>';
  const f=a.querySelector('iframe');
  f.srcdoc=player({code,seconds:L.reduce((n,s)=>n+s[0],0)});
  a.querySelector('button').onclick=()=>{say('Recording… keep the video on screen until it finishes.');f.contentWindow.postMessage('record','*')};
  $('full').replaceChildren(a);
};

$('director').onclick=()=>run($('director'),'Reviewing your opening…',async()=>{
  if(!scenes.length)throw Error('Make scenes first.');
  $('review').textContent=await ai([{text:`Act as a YouTube director. Rate the hook in the first 3 seconds out of 10 and give 3 short visual improvements in plain text.\nScript:\n${$('script').value}\nFirst scene:\n${JSON.stringify(scenes[0])}`}]);
});

render();dna();
})();
