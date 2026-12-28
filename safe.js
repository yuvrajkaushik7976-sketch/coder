(()=>{
const el=(tag,html)=>{const n=document.createElement(tag);n.innerHTML=html;return n};

/* your own Cloudflare AI */
$('key').closest('section').querySelector('h2').after(el('div','<h3>Your Cloudflare AI (free)</h3><input id="cfurl" placeholder="Worker URL (https://….workers.dev)"><input id="cfpass" type="password" placeholder="Worker password">'));
for(const id of ['cfurl','cfpass']){$(id).value=load(id,'');$(id).oninput=()=>save(id,$(id).value.trim())}
const call=async body=>{
  const r=await fetch($('cfurl').value.trim(),{method:'POST',headers:{'content-type':'application/json','x-key':$('cfpass').value.trim()},body:JSON.stringify(body),signal:AbortSignal.timeout(90000)});
  const d=await r.json();
  if(!r.ok)throw Error(d.error||'Request failed.');
  return d;
};
const prevAi=ai;
ai=async(parts,json)=>{
  if($('cfurl').value.trim()&&!json&&parts.every(p=>p.text)){
    try{say('Asking your Cloudflare AI…');const {text}=await call({prompt:parts.map(p=>p.text).join('\n')});if(text)return text}
    catch(e){say('Cloudflare: '+e.message)}
  }
  return prevAi(parts,json);
};

/* captions timed to your real voice */
const wav=async buffer=>{
  const rate=16000,oc=new OfflineAudioContext(1,Math.ceil(buffer.duration*rate),rate),s=oc.createBufferSource();
  s.buffer=buffer;s.connect(oc.destination);s.start();
  const d=(await oc.startRendering()).getChannelData(0),v=new DataView(new ArrayBuffer(44+d.length*2));
  const text=(at,t)=>[...t].forEach((c,i)=>v.setUint8(at+i,c.charCodeAt(0)));
  const long=(at,n)=>v.setUint32(at,n,true),short=(at,n)=>v.setUint16(at,n,true);
  text(0,'RIFF');long(4,36+d.length*2);text(8,'WAVEfmt ');long(16,16);short(20,1);short(22,1);long(24,rate);long(28,rate*2);short(32,2);short(34,16);text(36,'data');long(40,d.length*2);
  d.forEach((x,i)=>v.setInt16(44+i*2,Math.max(-1,Math.min(1,x))*32767,true));
  return new Promise(done=>{const r=new FileReader();r.onload=()=>done(r.result.split(',')[1]);r.readAsDataURL(new Blob([v]))});
};
const heard=new WeakMap();
window.syncCaptions=async(buffer,blob,motion,total)=>{
  if(!$('cfurl').value.trim())return motion;
  try{
    say('Matching captions to your voice…');
    if(!heard.has(blob))heard.set(blob,(await call({audio:await wav(buffer)})).words);
    const words=heard.get(blob);if(!words?.length)throw 0;
    const counts=motion.map(g=>g.lines.join(' ').split(' ').length),all=counts.reduce((a,n)=>a+n,0);
    const time=i=>words[Math.min(words.length-1,Math.round(i*words.length/all))].start;
    let used=0;
    const data=motion.map((g,i)=>{
      const from=used;used+=counts[i];
      const a=i?time(from):0,b=i<motion.length-1?time(used):total;
      return{...g,dur:Math.max(.5,b-a),t:Array.from({length:counts[i]},(_,j)=>time(from+j)-a)};
    });
    say('');return data;
  }catch{say('Could not match captions, so their timing is estimated.');return motion}
};

/* music made by the app itself: nothing borrowed from anyone */
const MOODS={Calm:[72,[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],false],Upbeat:[112,[[48,52,55],[55,59,62],[57,60,64],[53,57,60]],true],Mystery:[84,[[57,60,64],[56,59,64],[55,58,62],[53,57,60]],false]};
window.composeMusic=mood=>{
  const [bpm,chords,drums]=MOODS[mood],beat=60/bpm,oc=new OfflineAudioContext(1,Math.round(beat*16*44100),44100);
  const note=(midi,at,len,level,type='sine',slide)=>{
    const o=oc.createOscillator(),g=oc.createGain();o.type=type;
    o.frequency.setValueAtTime(440*2**((midi-69)/12),at);if(slide)o.frequency.exponentialRampToValueAtTime(slide,at+len);
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(level,at+.02);g.gain.linearRampToValueAtTime(0,at+len);
    o.connect(g);g.connect(oc.destination);o.start(at);o.stop(at+len);
  };
  chords.forEach((chord,i)=>{
    const bar=i*4*beat;
    chord.forEach(n=>note(n,bar,4*beat,.1));
    for(let j=0;j<8;j++)note(chord[[0,1,2,1][j%4]]+12,bar+j*beat/2,beat*.45,.1,'triangle');
    if(drums)for(let j=0;j<4;j++)note(50,bar+j*beat,.18,.5,'sine',45);
  });
  return oc.startRendering();
};
const upload=$('sndMusic').parentElement;
upload.firstChild.textContent='Or your own music (only if you made it or have a licence)';
upload.before(el('label',`Safe music, made by the app<select id="sndMood"><option value="">None</option>${Object.keys(MOODS).map(m=>`<option>${m}</option>`).join('')}</select>`));
})();
