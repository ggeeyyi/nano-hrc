'use strict';
const $ = s => document.querySelector(s);
const work = $('#work');
const sceneNames = ['修表台','雨后院阶','早餐桌','码头'];
const sceneFiles = ['bench','yard','kitchen','quay'];
const sceneNotes = [
  '先看怀表的齿轮和螺丝，再看右侧工具的握柄。垫子表面的磨损也变了。',
  '沿着桶口、雨靴上的泥点和石板缝来回拖动，留意水面反光的变化。',
  '比较面包的切面和碎屑，再看木板与桌面。细节增多的同时，面包轮廓和木纹也会改变。',
  '比较缆绳的绞纹、铁柱的掉漆和木板上的积水。绳结与浮子的摆放也有变化。'
];
const faces = ['39 岁男性','27 岁女性','82 岁男性','87 岁女性'];
const views = ['正面','侧转','说话正面','说话侧转','嘴部特写'];
const faceNotes = [
  '题目要求浓眉、深眼窝和短黑发。试着从正面切到侧转，观察眉骨下的阴影、眼角和胡茬。',
  '题目要求椭圆长脸、高额头和贴头短发。对照两边的发际线、眼白亮度和嘴唇轮廓。',
  '题目要求稀疏白发、宽颧骨和深皱纹。比较额头的纹路，再看鼻翼到嘴角的折痕。',
  '题目要求厚下颌、白发和明显的年龄斑。注意两侧脸颊与前额，实验版在一些地方反而更平滑。'
];
const cuts = {"pair": [[100, 56, 78, 102], [40, 88, 54, 68, 86]], "place": [[96, 56, 56, 80], [56, 88, 84, 60]], "story": [[54, 60, 96, 90, 60], [56, 52, 116, 76, 60]], "face": [[40, 104, 144], [44, 100, 144]]};
const films = [
  ['pair','两杯茶','单方案从端茶进屋开始。中选稿先拍拼不上去的那一块，结尾再拍递出拼图的手，四镜变五镜。'],
  ['place','雨后','单方案从厨房全景走向院子。中选稿从早餐桌拉开，先出门，再用桶里的落叶和水纹收尾。'],
  ['story','红手套','两边各有五镜。看第三镜，站台熄灯的段落在中选稿里多了 20 帧，随后等车折返的镜头缩短。'],
  ['face','搬家第一晚','两边都用最后六秒拍面部。先看搬箱子的构图，再看近景里眼睛和嘴角怎样变化。']
];
const intros = {
  faces:['人脸建模','按同一人物描述分别建模，切换视角看五官、皮肤和口型。','四位虚构人物均由 Astra 按同一轮题目制作。两侧独立建模，脸形和发型也可能改变。棚拍静帧只能展示局部外观，无法判断连续表演。'],
  scenes:['场景精细度','同一机位，拖动分界线查看差异。也可以聚焦画面后按左右方向键。','每组共用起始布局和相机。两种实验设置都放宽了建模预算，并给出物件尺度提示。第二种还标出焦点范围内细节较少的区域。画面来自不同批次，不能把差异归因于单一改动，也不能据此推断整片更真实。'],
  plans:['多方案分镜','同题同步播放。点时间轴上的任一镜头，可让两边跳到同一时刻。','两边均由 Astra 策划。中选稿从三份独立分镜中选出。方块预演用于看构图、动作和剪辑节奏。候选的创作要求也有变化，无法单独判断挑选的作用或成片质量。']
};
let section, dispose = () => {};
const state = {person:0, angle:0, room:0, author:0, method:0, crop:0, film:0};
function options(key, title, values) {
  return '<div class="options" role="group" aria-label="'+title+'">'+values.map((v,i)=>
    '<button data-key="'+key+'" data-n="'+i+'" aria-pressed="'+(state[key]===i)+'">'+v+'</button>').join('')+'</div>';
}
function caption(a,b) {
  return '<div class="captions"><b>'+a+'</b><b>'+b+'</b></div>';
}
function zoomButton(url,label) {
  return '<button class="zoom" data-image="'+url+'" aria-label="放大查看'+label+'"><img alt="'+label+'" src="'+url+'"><span>放大</span></button>';
}
function showFaces() {
  const {person,angle}=state;
  const file='media/portrait-'+person+'-'+angle+'-';
  const title=faces[person]+' · '+views[angle]+' · ';
  work.innerHTML='<div class="toolbar">'+options('person','选择人物',faces)+options('angle','选择视角',views)+'</div>'+
    '<div class="portraits '+(angle===4?'mouth':'')+'">'+caption('前 · 基础建模','后 · 加入人脸与皮肤工具')+
    '<div class="pair">'+zoomButton(file+'a.webp',title+'基础建模')+zoomButton(file+'b.webp',title+'使用工具')+'</div></div>'+
    '<p class="look">'+faceNotes[person]+'</p>';
}
function showScenes() {
  const {room,author,method,crop}=state;
  const prefix='media/'+sceneFiles[room]+'-'+author+'-';
  const methodName=method?'尺度提示 + 焦内检查':'尺度提示';
  const paths=[prefix+'base',prefix+(method?'both':'scale')];
  work.innerHTML='<div class="toolbar">'+options('room','选择布景',sceneNames)+options('author','作者',['Astra','Opus'])+options('method','实验设置',['尺度提示','尺度提示 + 焦内检查'])+'</div>'+
    '<div class="scenery">'+caption('前 · 基线','后 · '+methodName)+
    '<div class="wipe" style="--split:50%;--pos:'+(['50%','12.5%','50%','87.5%'][crop])+'">'+
    paths.map((p,i)=>'<div class="layer '+(crop?'detail':'')+'"><img alt="'+sceneNames[room]+' · '+(i?methodName:'基线')+'" src="'+p+(crop?'-4k':'')+'.webp"></div>').join('')+
    '<i aria-hidden="true"><svg viewBox="0 0 36 36"><path d="M14 12l-6 6 6 6M22 12l6 6-6 6"/></svg></i>'+
    '<input type="range" min="0" max="100" step="1" value="50" aria-label="基线画面占比" aria-valuetext="基线 50%"></div>'+
    '<div class="toolbar low">'+options('crop','放大局部',['全景','左部 4K','中部 4K','右部 4K'])+
    '<div class="full">'+paths.map((p,i)=>'<button data-image="'+p+'-4k.webp" aria-label="'+sceneNames[room]+' · '+(i?methodName:'基线')+' · 3840 × 2160">'+(i?'后':'前')+' · 4K 大图</button>').join('')+'</div></div></div>'+
    '<p class="look">'+sceneNotes[room]+' <span>4K 大图保留原始分辨率，使用 WebP 压缩。</span></p>';
  const slider=$('.wipe input');
  slider.oninput=()=>{
    slider.parentNode.style.setProperty('--split',slider.value+'%');
    slider.setAttribute('aria-valuetext','基线 '+slider.value+'%');
  };
}
function showPlans() {
  const [id,name,note]=films[state.film];
  const rows=cuts[id];
  const total=rows[0].reduce((a,b)=>a+b);
  const labels=['前 · 单方案','后 · 三选一中选稿'];
  const times=rows.map((row,i)=>{
    let start=0;
    return '<div class="track"><b>'+(i?'中选':'单方案')+'</b><div class="strip">'+row.map((len,n)=>{
      const at=start;
      start+=len;
      return '<button style="flex:'+len+'" data-frame="'+at+'" aria-label="'+labels[i]+'，镜头 '+(n+1)+'，从 '+(at/24).toFixed(2)+' 秒开始">'+(n+1)+'</button>';
    }).join('')+'<i></i></div></div>';
  }).join('');
  work.innerHTML='<div class="toolbar">'+options('film','选择题目',films.map(f=>f[1]))+'<span class="format">方块预演 · 无声 · 24 帧/秒</span></div>'+
    '<div class="reels">'+['solo','selected'].map((kind,i)=>{
      const src='media/'+id+'-'+kind;
      return '<figure><figcaption><b>'+labels[i]+'</b><span></span></figcaption><video aria-label="'+name+'，'+labels[i]+'" muted playsinline preload="none" poster="'+src+'.webp" src="'+src+'.mp4"></video></figure>';
    }).join('')+'</div>'+
    '<div class="transport"><button id="play">同步播放</button><button id="reset">重播</button>'+
    '<input type="range" aria-label="同步进度" min="0" max="'+(total-1)+'" step="1" value="0"><output></output></div>'+
    '<div class="tracks">'+times+'</div><p class="look">'+note+'</p>';
  const videos=[...work.querySelectorAll('video')];
  const [lead,follow]=videos;
  const tracks=[...work.querySelectorAll('.strip')];
  const markers=[...work.querySelectorAll('figcaption span')];
  const play=$('#play'), seek=$('.transport input');
  let waiting=false, running=false, frame=0, raf=0, active=true, ended=false;
  function paint(f) {
    frame=Math.min(total-1,Math.max(0,f));
    seek.value=frame;
    const seconds=(ended?total:frame)/24;
    $('output').textContent=seconds.toFixed(1)+' / '+total/24+' s';
    seek.setAttribute('aria-valuetext',seconds.toFixed(2)+' 秒');
    tracks.forEach((bar,i)=>{
      bar.style.setProperty('--time',(ended?100:frame/total*100)+'%');
      let current=1;
      for(const button of bar.querySelectorAll('button')) {
        if(+button.dataset.frame<=frame)current=+button.textContent;
      }
      if(bar.dataset.shot!==String(current)) {
        bar.dataset.shot=current;
        markers[i].textContent='第 '+current+' / '+rows[i].length+' 镜';
        for(const b of bar.querySelectorAll('button')) b.classList.toggle('now',+b.textContent===current);
      }
    });
  }
  function stop() {
    running=false;
    waiting=false;
    cancelAnimationFrame(raf);
    videos.forEach(v=>v.pause());
    play.textContent='同步播放';
  }
  function jump(f) {
    stop();
    ended=f>=total-1;
    if(ended)play.textContent='重新播放';
    paint(f);
    videos.forEach(v=>{
      v.preload='auto';
      if(v.readyState===0 && v.networkState!==2)v.load();
      if(v.readyState>0)v.currentTime=(frame+0.1)/24;
    });
  }
  function tick() {
    if(!running)return;
    if(!waiting && videos.some(v=>v.readyState<3 && !v.ended && !v.seeking)) {
      videos.forEach(v=>v.pause());
      waiting=true;
      play.textContent='加载中';
    }
    if(waiting && videos.every(v=>v.readyState>=3 && !v.seeking)){
      waiting=false;
      if(Math.abs(lead.currentTime-follow.currentTime)>.04)follow.currentTime=lead.currentTime;
      play.textContent='暂停';
      Promise.all(videos.map(v=>v.play())).catch(e=>{if(running && e.name!=='AbortError')failure()});
    }
    if(!waiting && !lead.seeking && !follow.seeking && lead.readyState>=2 && follow.readyState>=2) {
      const delta=lead.currentTime-follow.currentTime;
      if(Math.abs(delta)>.075)follow.currentTime=lead.currentTime;
      const next=Math.floor(lead.currentTime*24);
      if(next!==frame)paint(next);
    }
    raf=requestAnimationFrame(tick);
  }
  function failure(){
    if(!active)return;
    stop();
    $('.notice').textContent='预演未能加载，请检查网络后重新播放。';
  }
  function start() {
    if(ended)jump(0);
    $('.notice').textContent='';
    running=true;
    waiting=true;
    play.textContent='加载中';
    videos.forEach(v=>{
      v.preload='auto';
      if(v.error || (v.readyState===0 && v.networkState!==2))v.load();
    });
    raf=requestAnimationFrame(tick);
  }
  videos.forEach(v=>{
    v.onloadedmetadata=()=>{if(frame)v.currentTime=(frame+0.1)/24};
    v.onerror=failure;
  });
  lead.onended=()=>{
    stop(); ended=true;
    follow.currentTime=(total-.5)/24;
    paint(total-1);
    play.textContent='重新播放';
  };
  play.onclick=()=>running?stop():start();
  $('#reset').onclick=()=>{jump(0);start()};
  seek.oninput=()=>jump(+seek.value);
  work.querySelectorAll('[data-frame]').forEach(b=>b.onclick=()=>jump(+b.dataset.frame));
  const suspend=()=>{if(document.hidden)stop()};
  document.addEventListener('visibilitychange',suspend);
  dispose=()=>{
    active=false;
    stop();
    document.removeEventListener('visibilitychange',suspend);
    videos.forEach(v=>{v.onerror=v.onended=v.onloadedmetadata=null;v.removeAttribute('src');v.load()});
  };
  paint(0);
}
function render(){
  dispose(); dispose=()=>{};
  $('.notice').textContent='';
  ({faces:showFaces,scenes:showScenes,plans:showPlans})[section]();
}
function route(){
  const target=location.hash.slice(1);
  section=Object.hasOwn(intros,target)?target:'faces';
  const [title,desc,limit]=intros[section];
  document.title=title+' · 优化前后对比 · HRC';
  $('h1').textContent=title;
  $('#summary').textContent=desc;
  $('.limits p').textContent=limit;
  document.querySelectorAll('.top nav a').forEach(a=>{
    const here=a.hash==='#'+section;
    a.classList.toggle('on',here);
    if(here)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
  render();
  window.scrollTo({top:0,behavior:'instant'});
}
const dialog=$('#viewer'), large=$('.pan img'), pan=$('.pan');
function zoom(on){
  pan.classList.toggle('actual',on);
  $('#pixel').textContent=on?'适应屏幕':'原始尺寸';
  pan.scrollTo((pan.scrollWidth-pan.clientWidth)/2,(pan.scrollHeight-pan.clientHeight)/2);
}
$('#pixel').onclick=large.onclick=()=>zoom(!pan.classList.contains('actual'));
$('#close').onclick=()=>dialog.close();
dialog.onclose=()=>{large.removeAttribute('src');document.body.classList.remove('locking')};
work.addEventListener('click',e=>{
  const btn=e.target.closest('button');
  if(!btn)return;
  if(btn.dataset.key){
    const {key,n}=btn.dataset;
    if(state[key]===+n)return;
    state[key]=+n;
    render();
    work.querySelector('[data-key="'+key+'"][data-n="'+n+'"]').focus({preventScroll:true});
  }else if(btn.dataset.image){
    $('#viewTitle').textContent=large.alt=btn.getAttribute('aria-label').replace('放大查看','');
    large.src=btn.dataset.image;
    document.body.classList.add('locking');
    dialog.showModal();
    zoom(false);
  }
});
document.addEventListener('error',e=>{
  if(e.target.tagName==='IMG')$('.notice').textContent='图片加载失败，请刷新后重试。';
},true);
window.addEventListener('hashchange',route);
route();
