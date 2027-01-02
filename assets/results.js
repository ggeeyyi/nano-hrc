(function () {
 'use strict';
 const plate = document.querySelector('.plate');
 if (!plate) return;
 const slider = plate.querySelector('input');
 const adjust = () => {
   plate.style.setProperty('--cut',slider.value+'%');
   slider.setAttribute('aria-valuetext','原始布景 '+slider.value+'%');
 };
 slider.addEventListener('input',adjust);adjust();
 const scenes={bench:'怀表齿轮与工具握柄',yard:'桶口、雨靴和石板缝',kitchen:'面包切面与桌面木纹',quay:'缆绳、铁柱和木板接缝'};
 let seq=0;
 const buttons=[...document.querySelectorAll('button[data-room]')];
 buttons.forEach(button=>button.addEventListener('click',async()=>{
   const k=button.dataset.room,n=++seq;
   const guide=document.querySelector('#guide');
   const name=button.textContent;
   try {
     const pair=await Promise.all(['base','both'].map(async key=>{
       const im=new Image();
       im.src='compare/media/'+k+'-0-'+key+'.webp';await im.decode();return im;
     }));
     if(n!==seq)return;
     ['pre','post'].forEach((c,i)=>{
       const im=plate.querySelector('.'+c);im.src=pair[i].src;im.alt=name+(i?'，加上尺度提示与焦内检查':'，原始布景');
     });
     buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
     guide.textContent='拖动竖线，看'+scenes[k]+'。';
     slider.value=50;adjust();
   } catch(e) {if(n===seq) guide.textContent='这组图未能载入，请重试。';}
 }));
 const group = document.querySelector('.reading-buttons');
 const readings = [...document.querySelectorAll('.reading-view')];
 const set=(btn)=>{
   for(const b of group.children)b.setAttribute('aria-pressed',String(b===btn));
   for(const r of readings)r.hidden=r.id!==btn.getAttribute('aria-controls');
 };
 Array.from(group.children).forEach(b=>b.addEventListener('click',()=>set(b)));
 set(group.firstElementChild);
})();
