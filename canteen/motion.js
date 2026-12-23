const examples=[
 ['滚动绑定',1,'互动栏随阅读区域贴底。这里拖动时间线，让饭团沿进度线走。'],
 ['粒子聚合',0,'米粒汇聚适合短暂开场，放在信息流会挡住菜。'],
 ['遮罩揭示',1,'选中页签时划出一笔，标签本身不用等。'],
 ['液态扭曲',0,'只在这里试水波，真实餐照保留原貌。'],
 ['滚动叙事',0,'拖动查看早午晚三顿。发现页可以直接读任意一帖。'],
 ['卡片堆叠',0,'点一下翻看下一张。主列表要同时比较两份饭。'],
 ['共享元素转场',0,'照片从缩略图放大。主站短片与长图比例不同，直接打开更稳。'],
 ['无限画廊',0,'滑动循环看菜。正式列表不重复同一位同学的分享。'],
 ['物理掉落',1,'抽餐时饭团轻轻落地。这里放大每次反弹。'],
 ['横向滚动',1,'发现话题条与多图帖左右滑，不影响竖向阅读。'],
 ['页面转场',1,'详情从下方短距离淡入，返回时保留阅读位置。'],
 ['光标跟随',0,'移动鼠标或手指让饭团跟着走。看帖时避免遮挡。'],
 ['悬停预览',1,'鼠标移入轻放大，触屏点一下体验。翻卡由单独按钮控制。'],
 ['视差滚动',0,'菜与饭团移动速度不同。列表中的文字和照片保持对齐。'],
 ['乱码解码',0,'趣味字效只在这里玩，价格和菜名直接读。'],
 ['磁吸按钮',0,'靠近时按钮偏向指尖。点赞和收藏位置保持固定。'],
 ['布局动画',1,'筛选后新卡入场。这里对比完整换位的效果。'],
 ['错峰动画',1,'发现页各列短暂错开，避免所有内容一起跳动。'],
 ['弹性动画',1,'点赞、收藏时轻弹，直接确认操作。'],
 ['缓动',1,'详情快速出现，再减速停下。'],
 ['数字跳动',1,'点赞计数随图标轻跳，正式价格不滚动。'],
 ['跑马灯',0,'标题保持静止，阅读速度由同学自己决定。'],
 ['打字机',0,'评论一次显示完整，省去等待。'],
 ['依次出场',1,'复用首屏错峰节奏，让后续内容尽快出现。'],
 ['悬浮浮起',1,'桌面指向帖子时抬起一点，用阴影区分前后。'],
 ['形状变形',0,'形状实验留在手账，照片与按钮的边界保持稳定。'],
 ['缓动曲线',1,'比较匀速和减速。详情与翻卡都采用先快后慢的曲线。'],
 ['水波纹',0,'点画面扩散。主页面已有按下态和颜色反馈。'],
 ['翻牌卡片',1,'点照片角落的折纸看热评和价格，再点翻回。']
]
const main=document.querySelector('main'),reduce=matchMedia('(prefers-reduced-motion: reduce)')
const food=n=>`<img src="dining/${[9,0,6,1][n%4]}.webp" alt="">`
const rice='<i class="rice"></i>',label=t=>'<b>'+t+'</b>',seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const clamp=t=>Math.min(1,Math.max(t,0)),ease=t=>1-(1-t)**3
const belt=(n,f)=>'<span class="belt">'+seq(n,f)+'</span>'
const terms=['早餐打卡','午饭吃什么','晚饭时间','干饭日常']
const modes=[
 '<i class="track"></i>'+rice,seq(28,()=>'<i class="crumb"></i>')+rice,
 '<b class="message">推荐</b><i class="track"></i>',food(3).replace('img','img class="mask"'),seq(3,food)+'<span class="note"></span>',seq(3,food),
 food(0),belt(8,food),rice,belt(4,i=>label('#'+terms[i])),food(3)+label('窗口菜单'),rice,food(1),food(2).replace('img','img class="back"')+rice,
 label('今天吃什么'),'<b class="cta">＋ 晒饭</b>',seq(3,food),seq(3,food),label('♡ 点赞'),rice,label('♡ 36'),
 '<b class="ticker">今天吃什么？　鸡腿饭 · 盖浇饭 · 牛肉面　今天吃什么？</b>',label('今天吃什么？'),seq(3,i=>label(['晒饭','讨论','收藏'][i])),food(0),'<i class="spot"></i>',seq(2,()=>'<i class="track"></i><i class="dot"></i>'),
 seq(3,()=>'<i class="circle"></i>'),food(1)+'<span class="ticket">照烧鸡腿饭<strong>¥13</strong>酱汁半勺</span>'
]
const stop=new Map()
function frame(stage,n,t,xy){
 const els=[...stage.children],a=els[0],b=els[1],u=ease(t),w=stage.clientWidth
 const to=(el,x=0,y=0,scale=1,r=0)=>el.style.transform=`translate(${x}px,${y}px) scale(${scale}) rotate(${r}deg)`
 switch(n){
 case 0: to(b,(t-.5)*w*.69,0,.64);b.style.backgroundPosition=Math.round(t*15)/15*100+'% center';break
 case 1: els.slice(0,-1).forEach((e,i)=>{to(e,Math.cos(i*5.5)*(113-i)*(1-u),Math.sin(i*5.5)*72*(1-u),1,260*t+i*35);e.style.opacity=1-clamp(t*2-1)});els.at(-1).style.opacity=clamp(t*2-1);break
 case 2: b.style.width='52px';b.style.height='6px';b.style.background='#f2974e';b.style.transformOrigin='left';to(b,0,15,1,-4);b.style.clipPath='inset(0 '+(100-100*u)+'% 0 0)';break
 case 3: document.querySelector('feDisplacementMap').setAttribute('scale',48*Math.sin(t*Math.PI));break
 case 4:{const ix=Math.min(2,Math.floor(3*t));els.slice(0,3).forEach((e,i)=>{e.style.opacity=i===ix?1:0;to(e,0,10-14*(3*t-i))});els[3].textContent=['07:30　早八的小笼包','12:10　鸡腿饭','18:00　轻食沙拉'][ix];break}
 case 5: els.forEach((e,i)=>{const top=i===2;to(e,top?Math.sin(t*Math.PI)*111:(i-1)*13,-(i-1)*5,1,top?36*Math.sin(t*Math.PI):(i-1)*9);e.style.zIndex=top&&t>.5?-1:i});break
 case 6:to(a,(1-u)*-90,(1-u)*38,.45+1.02*u);break
 case 7:to(a,-472*t);break
 case 8:{let y=24-125*Math.max(0,1-(t/.4)**2);if(t>.4)y=24-50*Math.abs(Math.sin((t-.4)*Math.PI*5))*(1-t)/.6;to(a,0,y,.87);break}
 case 9:to(a,-Math.max(0,a.scrollWidth-w+14)*t);break
 case 10:to(a,-58,0,.8);to(b,24,30*(1-u));b.style.opacity=u;break
 case 11:case 15:{let [x,y]=xy||[(t-.5)*w*.65,-Math.sin(t*6.28)*34],z=n===15?.27:1;to(a,x*z,y*z,n===15?1:.68);break}
 case 12:to(a,0,0,1+.28*Math.sin(t*Math.PI));break
 case 13:to(a,(.5-t)*36,0,1.26);to(b,(.5-t)*148,0,.72);break
 case 14:a.textContent=Array.from('今天吃什么？',(c,i)=>t*7>i?c:'▒✳∗'[Math.floor(t*30+i)%3]).join('');break
 case 16:els.forEach((e,i)=>to(e,(i-1)*(1-2*u)*82,(i-1)*Math.sin(u*Math.PI)*38,.68));break
 case 17:case 23:els.forEach((e,i)=>{const q=ease(clamp(t*1.75-i*.32));to(e,(i-1)*Math.min(78,w*.29),34*(1-q),n===17?.67:.79);e.style.opacity=q});break
 case 18:to(a,0,0,1+.5*Math.sin(13*t)*(1-t)**2);a.textContent=t>.08?'♥ 已赞':'♡ 点赞';break
 case 19:to(a,(u-.5)*w*.6,0,.88);break
 case 20:a.textContent=t>.16?'♥ 37':'♡ 36';to(a,0,-23*Math.sin(t*Math.PI),1+.13*Math.sin(t*Math.PI));break
 case 21:to(a,-(a.scrollWidth-w+100)*t);break
 case 22:a.textContent='和同学一起去吃饭吧！'.slice(0,Math.floor(t*10))+(t<1?'▏':'');break
 case 24:{const q=Math.sin(t*Math.PI);to(a,0,-14*q);a.style.boxShadow=`3px ${5+12*q}px ${4+12*q}px #76482e4d`;break}
 case 25:{const q=Math.sin(t*Math.PI);a.style.width=82+102*q+'px';a.style.height=82-27*q+'px';a.style.borderRadius=(50-40*q)+'%';break}
 case 26:els.forEach((e,i)=>{const y=i<2?-27:27;to(e,i%2?((i===1?t:u)-.5)*w*.65:0,y);if(i===3)e.style.background='#52713a'});break
 case 27:els.forEach((e,i)=>{const q=clamp(t*1.5-i*.25);to(e,xy?.[0],xy?.[1],q*2.1);e.style.opacity=1-q});break
 case 28:a.style.backfaceVisibility='hidden';a.style.transform='rotateY('+180*t+'deg)';b.style.transform='rotateY('+(180+180*t)+'deg)';break
 }
}
examples.forEach(([name,on,desc],n)=>{
 const el=document.createElement('article')
 el.dataset.active=on
 el.innerHTML=`<h2><span>${String(n+1).padStart(2,'0')}</span>${name}<small class="${on?'on':''}">${on?'站内使用':'仅预览'}</small></h2><button class="stage" aria-label="体验${name}">${modes[n]}</button><footer><input aria-label="${name}进度" type="range" min="0" max="100" value="0"><button class="replay">↻ 重播</button></footer><p>${desc}</p>`
 main.append(el)
 const stage=el.querySelector('.stage'),range=el.querySelector('input'),replay=el.querySelector('.replay')
 const cancel=()=>cancelAnimationFrame(stop.get(el))
 const set=(t,xy)=>{range.value=Math.round(t*100);frame(stage,n,t,xy)}
 let lastTouch
 function play(e){
  cancel()
  const r=stage.getBoundingClientRect(),xy=n===27&&e.currentTarget===stage&&e.detail?[e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2]:null
  const reverse=n===28&&range.value>50
  if(reduce.matches){set(range.value>45?.1:.64,xy);return}
  const start=performance.now()
  function step(time){
   const t=clamp((time-start)/(n===21?3000:n===28?700:1490))
   set(reverse?1-t:t,xy)
   if(t<1)stop.set(el,requestAnimationFrame(step))
  }
  stop.set(el,requestAnimationFrame(step))
 }
 range.oninput=()=>{cancel();set(range.value/100)}
 stage.onclick=replay.onclick=play
 if(n===11||n===15)stage.onpointermove=e=>{if(reduce.matches)return;cancel();const r=stage.getBoundingClientRect();set(clamp((e.clientX-r.left)/r.width),[e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2])}
 if(n===12||n===24)stage.onpointerenter=e=>{if(e.pointerType==='mouse'&&!reduce.matches)play(e)}
 if([0,4,7,9,13].includes(n)){
  stage.onwheel=e=>{if(reduce.matches)return;const val=+range.value,delta=e.deltaY+e.deltaX;if(val===100&&delta>0||!val&&delta<0)return;e.preventDefault();cancel();set(clamp(val/100+delta/450))}
  stage.onpointerdown=e=>{lastTouch=[e.clientX,+range.value/100]}
  stage.onpointermove=e=>{if(lastTouch&&e.buttons&&!reduce.matches){cancel();set(clamp(lastTouch[1]+(lastTouch[0]-e.clientX)/150))}}
  stage.onpointerup=stage.onpointercancel=()=>lastTouch=null
 }
 set([1,2,4,6,8,10,14,17,22,23,27].includes(n)?.55:0)
})
function preferences(){
 for(const [el,id] of stop)cancelAnimationFrame(id)
 document.querySelector('#help').textContent=reduce.matches?'已减少动态，点画面切换静帧，也能手动拖动进度。':'点画面试一试，或拖动铅笔线查看每一帧。'
 document.querySelectorAll('.replay').forEach(b=>b.textContent=reduce.matches?'换一帧':'↻ 重播')
}
preferences()
reduce.addEventListener('change',preferences)
document.querySelectorAll('nav button').forEach((button,i,all)=>button.onclick=()=>{
 all.forEach(b=>b.setAttribute('aria-pressed',button===b))
 document.querySelectorAll('article').forEach(el=>{
  el.hidden=i!==0&&Number(el.dataset.active)!==2-i
  if(!el.hidden)el.querySelector('input').oninput()
 })
 window.scrollTo(0,0)
})
