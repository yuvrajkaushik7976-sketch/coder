(()=>{
const make=(tag,html)=>{const n=document.createElement(tag);n.innerHTML=html;return n};
const [setup,style]=document.querySelectorAll('section');
const SECRET=['ss_key','ss_groq','ss_orouter','ss_cfpass'];
const free=[['groq','Groq','https://api.groq.com/openai/v1/chat/completions','openai/gpt-oss-120b'],['orouter','OpenRouter','https://openrouter.ai/api/v1/chat/completions','openrouter/free']];

/* Free AI first, Gemini last */
setup.querySelector('h2').textContent='1. Connect AI';
setup.querySelector('h2').after(make('div','<p><a href="https://console.groq.com/keys" target="_blank">Get a Groq key</a> or <a href="https://openrouter.ai" target="_blank">an OpenRouter key</a>. Gemini is now only the backup.</p>'+free.map(([id,name])=>`<input id="${id}" type="password" placeholder="${name} API key"><label>${name} model <input id="${id}m"></label>`).join('')));
for(const [id,,,model] of free)for(const [k,d] of [[id,''],[id+'m',model]]){$(k).value=load(k,d);$(k).oninput=()=>save(k,$(k).value)}
const gemini=ai;
ai=async(parts,json)=>{
  const pics=parts.some(p=>p.inline_data);
  let text=parts.map(p=>p.text||'').join('\n');
  if(json)text+=`\nThe canvas is ${$('tall').checked?'720x1280 vertical':'1280x720'}; lay out using W and H. ${$('fx').value?'Add this effect tastefully: '+$('fx').value+'. ':''}Creativity ${$('wild').value}/10, where 0 follows the style guide exactly. Reply with raw JSON only.`;
  const content=pics?[{type:'text',text},...parts.filter(p=>p.inline_data).map(p=>({type:'image_url',image_url:{url:`data:${p.inline_data.mime_type};base64,${p.inline_data.data}`}}))]:text;
  let err;
  for(const [id,name,url] of free){
    const key=$(id).value.trim();
    if(!key||(pics&&id=='groq'))continue;
    try{
      say(`Asking ${name}…`);
      const r=await fetch(url,{method:'POST',signal:AbortSignal.timeout(120000),headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify({model:$(id+'m').value.trim(),messages:[{role:'user',content}]})});
      const d=await r.json();
      if(!r.ok)throw Error(d.error?.message||'Request failed.');
      const t=d.choices?.[0]?.message?.content;
      if(!t)throw Error('Empty answer.');
      if(!json)return t;
      const v=JSON.parse(t.slice(t.search(/[\[{]/),Math.max(t.lastIndexOf('}'),t.lastIndexOf(']'))+1));
      const out=v.scenes||v;
      if(![out].flat().every(s=>typeof s?.code=='string'))throw Error('Bad scene data.');
      return out;
    }catch(e){err=Error(`${name}: ${e.message}`)}
  }
  if(err&&!$('key').value.trim())throw err;
  return gemini(parts,json);
};

/* Learn style from HTML files */
const RX={
  Colours:/#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})\b|(?:rgba?|hsla?)\([^)]*\)/gi,
  Fonts:/font(?:-family)?\s*:\s*[^;{}<>]+|\.font\s*=\s*['"`][^'"`]+|family=[^&:"']+/gi,
  Motion:/(?:animation|transition)(?:-timing-function|-duration)?\s*:\s*[^;{}<>]+|cubic-bezier\([^)]*\)|ease\s*:\s*['"][^'"]+/gi,
  Gradients:/(?:linear|radial|conic)-gradient\((?:[^()]|\([^()]*\))*\)|create(?:Linear|Radial)Gradient/gi,
  Shapes:/(?:border-radius|box-shadow|letter-spacing|text-transform|backdrop-filter)\s*:\s*[^;{}<>]+/gi
};
style.querySelector('h2').after(make('label','Learn from your HTML files<input type="file" id="htmls" accept=".html,.htm,text/html" multiple>'));
const top=(o,n)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,n);
$('htmls').onchange=()=>run($('htmls'),'Learning from your HTML files…',async()=>{
  const texts=await Promise.all([...$('htmls').files].slice(0,12).map(f=>f.text()));
  if(!texts.length)return;
  const all=load('htmlstats',{}),st=all[load('cur','Main')]??={};
  for(const t of texts)for(const [k,rx] of Object.entries(RX))for(const m of t.match(rx)||[]){const v=m.trim().slice(0,90);st[k]??={};st[k][v]=(st[k][v]||0)+1}
  for(const k in st)st[k]=Object.fromEntries(top(st[k],40));
  save('htmlstats',all);
  const seen=Object.entries(st).map(([k,o])=>k+': '+top(o,8).map(e=>e[0]).join(' | ')).join('\n');
  const code=texts.map(t=>(t.match(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi)||[t]).join('\n').slice(0,Math.floor(6000/texts.length))).join('\n');
  const old=$('style').value;let guide;
  try{guide=await ai([{text:`These come from HTML animations I made. Update my style guide for a canvas animator (hex colours, typography, layout, motion timing and easing, tone). Merge with the current guide, under 500 words, return only the guide.\nCurrent guide:\n${old}\nMost used, across all my uploads:\n${seen}\nCode excerpts:\n${code}`}])}
  catch{if(!seen)throw Error('No styles found, and no AI could read the files.');guide=`${old.split('\nFrom my HTML files:')[0]}\nFrom my HTML files:\n${seen}`.trim()}
  $('style').value=guide;$('style').dispatchEvent(new Event('input'));
  $('htmls').value='';
});

/* Full backup, without API keys */
$('backup').onclick=()=>{
  const data=Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('ss_')&&!SECRET.includes(k)).map(k=>[k,localStorage.getItem(k)]));
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'scene-studio',data})],{type:'application/json'}));a.download='scene-studio-backup.json';a.click();
};
const oldRestore=$('restore').onchange;
$('restore').onchange=async()=>{try{
  const b=JSON.parse(await $('restore').files[0].text());
  if(b.app!='scene-studio')return oldRestore();
  for(const [k,v] of Object.entries(b.data))if(k.startsWith('ss_')&&!SECRET.includes(k))localStorage.setItem(k,v);
  location.reload();
}catch{say('Could not restore that file.')}};

/* Recording is not restarted, and one version can be kept */
const oldPlayer=player;
player=sc=>oldPlayer(sc).replace('onmessage=e=>{',"onmessage=e=>{if(rec&&e.data=='play')return;");
const oldRender=render;
render=()=>{
  oldRender();
  document.querySelectorAll('#scenes article').forEach((a,i)=>{
    const three=[...a.querySelectorAll('button')].find(b=>b.textContent=='3 versions'),old=three.onclick;
    three.onclick=async()=>{
      const before=[...scenes];await old();
      const added=scenes.filter(s=>!before.includes(s));
      if(added.length>1){const g=Date.now();added.forEach(s=>s.group=g);save('scenes',scenes);render()}
    };
    const keep=scenes[i];
    if(keep.group){
      const b=make('button','Keep this version');
      b.onclick=()=>{scenes=scenes.filter(s=>s===keep||s.group!==keep.group);delete keep.group;save('scenes',scenes);render()};
      a.append(b);
    }
  });
};
render();
})();
