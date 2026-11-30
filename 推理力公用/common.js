(function(){
'use strict';
const base=new URL('./',document.currentScript.src);let config={},started=false,muted=false,bgm=null,lastEffect=0,hand=null,handTarget=null,handFrame=0,toastTimer=0;
const asset=n=>new URL('assets/'+n,base).href;
const storage={get(k,f){try{return JSON.parse(localStorage.getItem('office.reasoning.'+k))??f;}catch{return f;}},set(k,v){try{localStorage.setItem('office.reasoning.'+k,JSON.stringify(v));}catch{}}};
muted=storage.get('muted',false);
function el(tag,cls,text){const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;}
function sound(kind){if(!started||muted||document.hidden)return;const now=performance.now();if(now-lastEffect<90)return;lastEffect=now;const names={tap:'tap.wav',success:'success.wav',error:'tap.wav',win:'win.wav'};const a=new Audio(asset(names[kind]||names.tap));a.volume=kind==='win'?.80:kind==='success'?.70:kind==='error'?.42:.55;a.play().catch(()=>{});}
function playMusic(){if(!bgm){bgm=document.createElement('audio');bgm.id='office-bgm';bgm.src=asset('bgm.mp3');bgm.loop=true;bgm.preload='auto';bgm.volume=.14;document.body.appendChild(bgm);}if(!muted&&started&&!document.hidden)bgm.play().catch(()=>{toast('音乐未能启动，可点击右上角声音按钮重试。');});}
function updateAudioButton(){const b=document.getElementById('office-audio');if(b){b.textContent=muted?'声音 关':'声音 开';b.setAttribute('aria-pressed',String(!muted));}}
function setInert(value){document.querySelectorAll('body > main, body > .office-header').forEach(n=>n.inert=value);}
function difficultyPicker(){
  const settings=config.difficultyPicker;
  if(!settings||!Array.isArray(settings.options)||!settings.options.length)return null;
  const box=el('fieldset','office-difficulty');
  box.append(el('legend','','选择难度'));
  const grid=el('div','office-difficulty-grid');
  let selected=settings.options.some(o=>o.value===settings.value)?settings.value:settings.options[0].value;
  settings.value=selected;
  for(const option of settings.options){
    const button=el('button','office-difficulty-option');
    button.type='button';button.dataset.difficulty=option.value;
    button.setAttribute('aria-pressed',String(option.value===selected));
    button.classList.toggle('is-selected',option.value===selected);
    button.append(el('strong','',option.label));
    if(option.description)button.append(el('small','',option.description));
    button.addEventListener('click',()=>{
      if(selected===option.value)return;
      selected=option.value;settings.value=selected;
      grid.querySelectorAll('button').forEach(b=>{const active=b.dataset.difficulty===selected;b.setAttribute('aria-pressed',String(active));b.classList.toggle('is-selected',active);});
      settings.onChange?.(selected);
    });
    grid.append(button);
  }
  box.append(grid);return box;
}
function modal(options,isStart){clearHint();document.querySelector('.office-modal')?.remove();const overlay=el('div','office-modal');overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','office-modal-title');const card=el('div','office-modal-card');if(isStart){const img=el('img','office-art');img.src=asset('office-title.png');img.alt='项目组办公室';card.append(img);}card.append(el('div','eyebrow',isStart?(config.kicker||'推理力 · 动态挑战'):'挑战记录已更新'));const title=el('h1','',options.title);title.id='office-modal-title';card.append(title,el('p','office-intro',options.text));if(isStart){const picker=difficultyPicker();if(picker){card.classList.add('has-difficulty');card.append(picker);}const list=el('ol','office-steps');(config.steps||[]).forEach((step,i)=>{const li=el('li');li.append(el('b','',String(i+1).padStart(2,'0')),el('span','',step));list.append(li);});card.append(list);}else if(Number.isFinite(options.score)){card.append(el('div','office-score',String(Math.round(options.score))));}const btn=el('button','primary',isStart?'开始挑战':options.nextLabel||'继续挑战');btn.id=isStart?'office-start':'office-next';btn.type='button';btn.addEventListener('click',()=>{overlay.remove();setInert(false);if(isStart){started=true;playMusic();sound('tap');config.onStart?.();}else options.onNext?.();});card.append(btn);if(isStart)card.append(el('p','office-note','每一步都改变局面 · 随时撤销 · 按你的节奏推演'));else{const link=el('a','muted','返回开始页');link.href='./index.html';link.style.cssText='display:block;margin-top:18px;font-size:12px';card.append(link);}overlay.append(card);document.body.append(overlay);setInert(true);btn.focus();overlay.addEventListener('keydown',e=>{if(e.key==='Tab'){const nodes=Array.from(card.querySelectorAll('button,a'));if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0].focus();}}});}
function init(opts){config=opts;document.title=opts.title+' · 项目组办公室';const header=el('header','office-header');const brand=el('a','office-brand');brand.href='./index.html';brand.setAttribute('aria-label','项目组办公室，返回开始页');brand.append(el('span','office-symbol'));const labels=el('div');labels.append(el('div','office-name','项目组办公室'),el('div','office-channel','推理力 / 数学与空间'));brand.append(labels);const nav=el('nav','office-nav');const level=el('span','office-level','准备就绪');level.id='office-level';const back=el('a','','返回开始页');back.href='./index.html';const audio=el('button','office-audio');audio.id='office-audio';audio.type='button';audio.addEventListener('click',()=>{muted=!muted;storage.set('muted',muted);updateAudioButton();if(muted)bgm?.pause();else playMusic();});nav.append(level,back,audio);header.append(brand,nav);document.body.prepend(header);updateAudioButton();modal({title:opts.title,text:opts.intro},true);}
function toast(text,type){clearTimeout(toastTimer);document.querySelector('.office-toast')?.remove();const n=el('div','office-toast '+(type||''),text);n.setAttribute('role','status');document.body.append(n);toastTimer=setTimeout(()=>n.remove(),4200);}
function clearHint(){cancelAnimationFrame(handFrame);hand?.remove();hand=null;handTarget=null;}
function hint(target){clearHint();if(typeof target==='string')target=document.querySelector(target);if(!target)return;handTarget=target;hand=el('div','office-hand');hand.setAttribute('aria-hidden','true');hand.innerHTML='<svg viewBox="0 0 36 45" fill="none"><path d="M17 40V23l-4 5c-3 3-7 0-4-4l8-10V6c0-5 6-5 6 0v15l2-2c2-2 5 0 5 2v11c0 4-3 6-5 8" fill="#e9f6ff" stroke="#0f5275" stroke-width="1.5"/><path d="M13 43h15" stroke="#00b2ff" stroke-width="3"/></svg>';document.body.append(hand);function place(){if(!hand||!handTarget?.isConnected)return clearHint();const r=handTarget.getBoundingClientRect();hand.style.left=(r.left+r.width/2)+'px';hand.style.top=Math.max(45,r.top+5)+'px';handFrame=requestAnimationFrame(place);}place();}
document.addEventListener('pointerdown',e=>{if(hand&&handTarget?.contains(e.target))clearHint();},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)bgm?.pause();else if(started&&!muted)playMusic();});
window.OfficeGame={init,setLevel(n,total){const node=document.getElementById('office-level');if(node)node.textContent='关卡 '+String(n).padStart(2,'0')+' / '+String(total).padStart(2,'0');},sound,hint,clearHint,toast,complete(opts){sound('win');modal(opts,false);},saveBest(value){const key=(config.id||config.title)+'.best';const best=Math.max(Number(storage.get(key,0))||0,Number(value)||0);storage.set(key,best);return best;},getBest(id){return storage.get(id+'.best',0);}};
})();
