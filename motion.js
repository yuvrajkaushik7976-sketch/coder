(()=>{
/* One continuous video, styled on short-01-v3. Must stay self-contained: it is copied into the player. */
function engine(ctx,t,W,H,D,total){
const tall=H>W,VW=tall?1080:1920,VH=tall?1920:1080,cx=VW/2;
ctx.scale(W/VW,H/VH);
const cl=v=>Math.max(0,Math.min(1,v)),pop=v=>{v=cl(v);return Math.max(0,1+2.7*(v-1)**3+1.7*(v-1)**2)};
const font=n=>ctx.font=`800 ${n}px "Baloo 2",system-ui,sans-serif`;
const text=(str,x,y,n,col='#fff',max=VW-140)=>{font(n);ctx.fillStyle=col;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(str,x,y,max)};
const box=(x,y,w,h,r,fill,line)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(line){ctx.strokeStyle=line;ctx.lineWidth=7;ctx.stroke()}};
const dot=(x,y,r,col)=>{ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=col;ctx.fill()};
const at=(x,y,k,fn,rot=0)=>{if(k<=0)return;ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.rotate(rot);fn();ctx.restore()};
const k=total/D.reduce((a,g)=>a+g.dur,0);
let s=Math.min(t,total-.01)/k,i=0;while(i<D.length-1&&s>=D[i].dur)s-=D[i++].dur;
const g=D[i],p=s/g.dur,hue=(i*97+250)%360,col=['#ffe14d','#3df0ff','#4dffa6','#ff9a3d','#ff4fa3'][i%5];

const bg=ctx.createLinearGradient(0,0,VW,VH);bg.addColorStop(0,`hsl(${hue} 75% 17%)`);bg.addColorStop(.55,`hsl(${hue+45} 70% 9%)`);bg.addColorStop(1,`hsl(${hue+90} 75% 14%)`);
ctx.fillStyle=bg;ctx.fillRect(0,0,VW,VH);
ctx.globalCompositeOperation='lighter';
[0,140,260].forEach((h,j)=>{const x=cx+Math.sin(t*.5+j*2)*VW*.4,y=VH*(.1+j*.4)+Math.cos(t*.4+j)*160,r=ctx.createRadialGradient(x,y,0,x,y,520);r.addColorStop(0,`hsla(${hue+h},100%,55%,.28)`);r.addColorStop(1,'transparent');ctx.fillStyle=r;ctx.fillRect(0,0,VW,VH)});
ctx.strokeStyle=`hsla(${hue+160},100%,65%,.18)`;ctx.lineWidth=3;
for(let j=-6;j<=6;j++){ctx.beginPath();ctx.moveTo(cx+j*40,VH*.7);ctx.lineTo(cx+j*260,VH);ctx.stroke()}
for(let j=0;j<9;j++){const y=VH*.7+((j/9+t*.08)%1)**2*VH*.3;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(VW,y);ctx.stroke()}
for(let j=0;j<70;j++)dot(j*397%VW+Math.sin(t+j)*20,VH-(j*211+t*(30+j%5*22))%VH,2+j%4*2,`hsla(${hue+j*9},100%,72%,.6)`);
ctx.globalCompositeOperation='source-over';

ctx.save();
const zoom=1+.05*p;
ctx.translate(cx+(i?(1-cl(s/.5))**3*VW:0),VH/2);ctx.scale(zoom,zoom);ctx.translate(-cx,-VH/2);
at(cx,tall?260:130,pop(s*2),()=>{font(70);const w=Math.min(VW-100,ctx.measureText(g.title).width+90);ctx.shadowColor=col;ctx.shadowBlur=40;box(-w/2,-60,w,120,60,col);ctx.shadowBlur=0;text(g.title,0,6,70,'#0b0b26',w-60)});
const n=g.items.length,big=n?1:1.5,hx=tall||!n?cx:470,hy=tall?(n?590:950):530;
at(hx,hy+Math.sin(t*2)*22,pop(s*1.6)*big,()=>{ctx.strokeStyle=col;ctx.lineWidth=8;ctx.setLineDash([40,30]);ctx.lineDashOffset=-t*80;ctx.beginPath();ctx.arc(0,0,175,0,7);ctx.stroke();ctx.setLineDash([]);text(g.emoji,0,10,200)},Math.sin(t*1.3)*.08);
for(let j=0;j<6;j++){const a=t*1.2+j*1.047;dot(hx+Math.cos(a)*225*big,hy+Math.sin(a)*225*big,10*pop(s),col)}

const x=tall?cx:1280,y0=tall?860:250,step=(tall?620:580)/Math.max(1,n),w=tall?940:960;
g.items.forEach((label,j)=>{
  if(g.type=='meter'){const v=cl((s-.6)/(g.dur*.7)),m=y0+step/2;box(x-w/2,m-60,w,120,60,'#10103aee',col);box(x-w/2+12,m-48,Math.max(96,(w-24)*v),96,48,col);text(Math.round(v*100)+'%',x,m-160,120,col);text(label,x,m+150,60);return}
  const a=s-.6-j*g.dur*.5/n,y=y0+step*(j+.5),h=Math.min(170,step-(g.type=='flow'?90:34)),cta=g.type=='cta',judge=g.type=='versus'&&p>.65,win=j==n-1;
  if(a<=0)return;
  if(g.type=='flow'&&j){const from=y-step+h/2,to=y-h/2;ctx.strokeStyle=col;ctx.lineWidth=12;ctx.setLineDash([18,14]);ctx.lineDashOffset=-t*90;ctx.beginPath();ctx.moveTo(x,from);ctx.lineTo(x,to);ctx.stroke();ctx.setLineDash([]);dot(x,from+(t*1.4%1)*(to-from),18,'#fff')}
  ctx.globalAlpha=judge&&!win?.4:1;
  at(x+(1-cl(a*2.5))**2*(j%2?700:-700),y+Math.sin(t*2.5+j)*6,pop(a*2)*(cta?1+.04*Math.sin(t*6):1),()=>{
    box(-w/2,-h/2,w,h,cta?h/2:40,cta?'#d6246e':'#10103aee',col);
    if(!cta){dot(-w/2+85,0,Math.min(50,h*.36),col);text(g.type=='versus'?String.fromCharCode(65+j):j+1,-w/2+85,4,52,'#0b0b26')}
    text((cta?'▶ ':'')+label,cta?0:50,4,60,'#fff',w-260);
    if(judge)text(win?'✅':'❌',w/2-80,4,70);
  });
  ctx.globalAlpha=1;
});
ctx.restore();

/* captions with the spoken word highlighted */
let c=p*g.lines.join('').length,m=0,q=g.t?Math.max(0,g.t.filter(v=>v<=s).length-1):0;
if(g.t)while(m<g.lines.length-1&&q>=g.lines[m].split(' ').length)q-=g.lines[m++].split(' ').length;
else while(m<g.lines.length-1&&c>=g.lines[m].length)c-=g.lines[m++].length;
const words=g.lines[m].split(' '),now=g.t?q:Math.floor(c/g.lines[m].length*words.length),rows=[[]];
font(56);ctx.textBaseline='middle';ctx.textAlign='left';
let used=0;words.forEach((word,q)=>{const ww=ctx.measureText(word+' ').width;if(used+ww>VW-200&&used){rows.push([]);used=0}rows.at(-1).push([word,q,ww]);used+=ww});
const mid=tall?1660:940;
box(60,mid-rows.length*37-20,VW-120,rows.length*74+40,34,'#000b');
rows.forEach((row,r)=>{let px=cx-row.reduce((a,v)=>a+v[2],0)/2;for(const [word,q,ww] of row){ctx.fillStyle=q==now?'#ffe14d':'#fff';ctx.fillText(word,px,mid+(r-(rows.length-1)/2)*74);px+=ww}});
box(50,40,(VW-100)*Math.max(.02,Math.min(1,t/total)),14,7,'#3df0ff');
if(i&&s<.2){ctx.fillStyle=`rgba(255,255,255,${.6*(1-s*5)})`;ctx.fillRect(0,0,VW,VH)}
}

window.motionEngine=engine;
const total=d=>Math.round(d.reduce((a,g)=>a+g.dur,0)*10)/10;
const clean=a=>a.map(g=>({title:String(g.title||'').slice(0,34),emoji:String(g.emoji||'✨'),type:g.type,items:[g.items||[]].flat().slice(0,3).map(String),lines:[g.lines||[]].flat().map(String).filter(l=>l.trim())})).filter(g=>g.lines.length).map(g=>{if(g.type=='meter')g.items=[g.items[0]||''];g.dur=Math.max(3.5,g.lines.join(' ').split(/\s+/).length/2.4+.8);return g});

/* works with no AI at all */
const EMOJI=[[/sleep/i,'😴'],[/test|quiz|exam/i,'📝'],[/stud|learn|read|book|revis/i,'📚'],[/money|earn|rupee/i,'💰'],[/brain|mind|think/i,'🧠'],[/batter|electric|power/i,'🔋'],[/phone/i,'📱'],[/habit|goal/i,'🎯'],[/time|day|hour/i,'⏰'],[/code|\bAI\b|app/i,'💻']];
const short=l=>l.split(' ').slice(0,4).join(' ').replace(/[.,!?:।]+$/,'');
const plain=s=>{const l=(s.match(/[^.!?।\n]+[.!?।]*/g)||[s]).map(v=>v.trim()).filter(Boolean),out=[];for(let i=0;i<l.length;i+=2){const lines=l.slice(i,i+2);out.push({title:short(lines[0]),emoji:(EMOJI.find(([r])=>r.test(lines.join(' ')))||[0,'✨'])[1],type:i&&i+2>=l.length?'cta':'cards',items:i&&i+2>=l.length?['Follow for more']:[],lines})}return out};

const board=async ask=>{
  const r=await ai([{text:`Storyboard one continuous animated video. Return only a JSON array of 4 to 8 segments, each {"title":"max 4 words","emoji":"one emoji","type":"cards|flow|versus|meter|cta","items":["up to 3 labels, max 3 words each"],"lines":["script sentences spoken in this segment, copied word for word"]}. Together the lines cover the whole script in order. flow = steps, versus = wrong answer then right one, meter = something filling up, cta = ending only.\n${ask}`}]);
  const d=clean(JSON.parse(r.slice(r.indexOf('['),r.lastIndexOf(']')+1)));
  if(!d.length)throw Error('Empty storyboard.');
  return d;
};

$('make').textContent='Make moving video';
$('make').onclick=async()=>{
  let why='';
  await run($('make'),'Planning your video…',async()=>{
    const s=$('script').value.trim();if(!s)throw Error('Add your script first.');
    let d;try{d=await board('Script:\n'+s)}catch(e){why=e.message;d=clean(plain(s))}
    scenes=[{title:'Moving video',seconds:total(d),motion:d}];save('scenes',scenes);render();
    [...document.querySelectorAll('#tabs button')].find(b=>b.textContent=='Scenes')?.click();
  });
  if(why)say('Made without AI: '+why);
};

const prevPlayer=player;
player=sc=>(sc.motion?prevPlayer({...sc,code:`(${engine})(ctx,t,W,H,${JSON.stringify(sc.motion)},${+sc.seconds})`})
  .replace("style-src 'unsafe-inline'","style-src 'unsafe-inline' https://fonts.googleapis.com;font-src https://fonts.gstatic.com")
  .replace('<style>',`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@800&display=swap"><script>document.fonts.load('800 40px "Baloo 2"')<\/script><style>`):prevPlayer(sc)).replace('function paint(t){','function paint(t){x.setTransform(1,0,0,1,0,0);');

const prevRender=render;
render=()=>{
  prevRender();
  $('join').hidden=scenes.some(s=>s.motion);
  document.querySelectorAll('#scenes article').forEach((a,i)=>{
    if(!scenes[i].motion)return;
    const all=[...a.querySelectorAll('button')],find=name=>all.find(b=>b.textContent==name),fix=find('Fix scene'),inp=a.querySelector('input');
    find('3 versions').hidden=true;
    fix.textContent='Change video';
    fix.onclick=()=>run(fix,'Changing your video…',async()=>{
      if(!inp.value.trim())throw Error('Write what should change.');
      const d=await board(`Current storyboard:\n${JSON.stringify(scenes[i].motion)}\nChange this: ${inp.value}`);
      scenes[i]={...scenes[i],motion:d,seconds:total(d)};save('scenes',scenes);render();
    });
  });
};
/* while recording: full screen and phone awake, so drawing is not paused */
let lock,busy,spoiled,timer;
const FULL='position:fixed;inset:0;width:100%;height:100%;aspect-ratio:auto;z-index:99;border-radius:0';
const done=()=>{busy=false;clearTimeout(timer);document.querySelectorAll('iframe').forEach(f=>f.style.cssText='');lock?.release();lock=null};
const innerRender=render;
render=()=>{
  innerRender();
  document.querySelectorAll('#scenes article').forEach((a,i)=>{
    const f=a.querySelector('iframe'),b=[...a.querySelectorAll('button')].find(n=>n.textContent=='Record video'),old=b.onclick;
    b.onclick=async()=>{
      done();busy=true;spoiled=false;f.style.cssText=FULL;
      try{lock=await navigator.wakeLock.request('screen')}catch{}
      old();timer=setTimeout(done,(+scenes[i].seconds+8)*1000);
    };
  });
};
const prevMessage=onmessage;
onmessage=e=>{prevMessage(e);if(e.data instanceof Blob){done();if(spoiled)say('You left the app while recording, so the video may be cut short. Record again.')}};
document.addEventListener('visibilitychange',()=>{if(busy&&document.hidden)spoiled=true});
render();
})();
