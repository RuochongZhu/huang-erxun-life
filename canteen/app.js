const $=q=>document.querySelector(q)
const ico=(name,size=18)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`
document.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=ico(i.dataset.icon))
let page='discover',savedOnly=false,hall=0,query='',sort='default',filters=[],rank='好评榜',list=[],timer
const modal=$('#sheet')
function toast(msg){
 const el=$('#toast')
 if(el.parentElement!==(modal.open?modal:document.body))(modal.open?modal:document.body).append(el)
 el.textContent=msg;el.hidden=false;clearTimeout(timer)
 timer=setTimeout(()=>el.hidden=true,1800)
}
function escapeText(t){const el=document.createElement('div');el.textContent=t;return el.innerHTML}
function favorite(d){
 const on=state.saved.includes(d.id)
 return `<button class="fav ${on?'liked':''}" aria-label="${on?'取消收藏':'收藏'}${d.name}" aria-pressed="${on}" data-fav="${d.id}">${ico('Heart',20)}</button>`
}
function meta(d){
 return `<div class="meta"><b>${ico('Star',16)}${score(d)}</b><span>${count(d)} 条点评</span><span class="time" data-time="${d.wait}分钟">${ico('Clock3',14)}约 ${d.wait} 分钟</span></div>
 <div class="place">${ico('MapPin',15)}${d.place}</div>`
}
function title(d){return `<div class="title"><h3>${d.name}</h3><strong><small>¥</small>${d.price}</strong></div>`}
const clips={12:'dumpling',13:'rice',14:'noodles',15:'buns'}
const cover=d=>'dining/'+(clips[d.id]||d.id)+'.webp'
function dishImage(d,expanded=false){
 const clip=clips[d.id]
 if(expanded&&clip)return '<video src="dining/'+clip+'.mp4" poster="'+cover(d)+'" muted playsinline controls '+(reduce.matches?'':'autoplay loop')+' aria-label="'+d.name+'实拍"></video>'
 return '<img class="food food'+d.id+'" alt="'+(expanded?d.name:'')+'" src="'+cover(d)+'">'+(clip?'<span class="clip"><svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor"><path d="M2 1L11 6L2 11Z"/></svg> 实拍</span>':'')
}
function card(d,i){
 const warning=score(d)<4
 let tag=page==='rank'?`<b class="ribbon ${rank==='避雷榜'?'warn':''}">NO. ${i+1}</b>`:warning?'<b class="ribbon warn">留意差评</b>':d.fresh?'<b class="ribbon new">本周上新</b>':''
 return `<article><button class="card" data-detail="${d.id}"><div class="photo">${dishImage(d)}${tag}</div><div class="info">${title(d)}${meta(d)}
 ${page==='rank'?`<p class="quote">${rank==='避雷榜'?d.bad:d.good}</p>`:''}</div></button>${favorite(d)}</article>`
}
function render(){
 $('#hero').hidden=page!=='discover'
 $('#sortBox').hidden=page==='rank'
 $('#heading').textContent=({discover:'食堂精选',rank:'口碑榜',saved:'我的收藏'})[page]
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.page===page?'page':'false'))
 const pills=page==='rank'?['好评榜','避雷榜']:['全部',...Object.keys(tests)]
 const names=['Soup','Sparkles','Video','Wallet','Zap','Leaf','Star','Flame']
 $('#filters').innerHTML=pills.map((k,i)=>{
 const active=page==='rank'?rank===k:i===0?!filters.length:filters.includes(k)
 const label=({'十元以内':'10 元以内','不用久等':'5 分钟出餐'})[k]||k
 return `<button data-filter="${k}" aria-pressed="${active}">${ico(page==='rank'?['Trophy','TriangleAlert'][i]:names[i],18)}${label}</button>`
 }).join('')
 list=[0,1,12,4,9,13,2,6,3,15,5,7,14,10,8,11].map(i=>menu[i]).filter(match)
 if(page==='rank')list=list.filter(d=>rank==='避雷榜'?score(d)<4:score(d)>=4).sort((a,b)=>(score(b)-score(a))*(rank==='避雷榜'?-1:1)||count(b)-count(a))
 else if(sort!=='default')list.sort(({score:(a,b)=>score(b)-score(a),count:(a,b)=>count(b)-count(a),cheap:(a,b)=>a.price-b.price,quick:(a,b)=>a.wait-b.wait})[sort])
 const narrowed=hall||query||filters.length
 const available=list.filter(d=>score(d)>=4).length
 $('#rollHint').textContent=narrowed?(available?'符合条件的有 '+available+' 道，已跳过低分菜。':'没有合适的菜，换个条件试试。'):'选好口味和预算，交给饭搭子挑。'
 $('#roll').disabled=!available
 $('#results').innerHTML=page==='rank'?`<p>${rank==='避雷榜'?'评分低于 4.0 的菜品，看看同学们在意什么。':'按同学评分从高到低排列，同分时优先展示点评更多的菜。'}</p>`:narrowed&&list.length?`<p>找到 ${list.length} 道菜 <button data-reset>重置筛选</button></p>`:''
 $('#grid').innerHTML=list.map(card).join('')||`<div class="empty">${ico(savedOnly?'Heart':'Search',36)}<h3>${savedOnly&&!state.saved.length?'还没有收藏的菜':'没有找到符合条件的菜品'}</h3><p>${savedOnly&&!state.saved.length?'点一下菜品右上角的爱心，下次就能在这里找到它。':'换个关键词，或者放宽筛选条件试试。'}</p><button class="primary" ${narrowed?'data-reset':'data-page="discover"'}>${narrowed?'重置筛选':'去发现美食'}</button></div>`
}
function reset(){
 query=$('#search').value='';filters=[];hall=0;$('#hall').value='0';sort=$('#sort').value='default';render()
}
function go(p){
 page=p;savedOnly=p==='saved';rank='好评榜';reset();window.scrollTo(0,0);$('#filters').scrollLeft=0
}
$('#search').oninput=e=>{query=e.target.value.trim();render()}
$('#search').onkeydown=e=>{if(e.key==='Enter'){e.target.blur();$('#browse').scrollIntoView({block:'start'})}}
$('#hall').onchange=e=>{hall=+e.target.value;render()}
$('#sort').onchange=e=>{sort=e.target.value;render()}
function show(html){
 if($('#toast')){document.body.append($('#toast'));$('#toast').hidden=true}
 modal.innerHTML=`<button class="close" aria-label="关闭" data-close>${ico('X',20)}</button>`+html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
modal.addEventListener('click',e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}})
modal.addEventListener('close',()=>{modal.querySelector('video')?.pause();if(modal.querySelector('#toast'))document.body.append($('#toast'))})
function randomDish(prev=-1){
 if(!list.length){toast('当前没有可选的菜，试试重置筛选');return}
 let pool=list.filter(d=>score(d)>=4)
 if(!pool.length){toast('这些菜评分都低于 4 分，换个条件再试试');return}
 if(pool.length>1)pool=pool.filter(d=>d.id!==prev)
 detail(pool[Math.floor(Math.random()*pool.length)],true)
}
$('#roll').onclick=()=>randomDish()
function detail(d,random=false){
 const own=state.reviews[d.id]
 const more=list.filter(x=>score(x)>=4).length>1
 const students=['小满','橘子汽水','阿远','不吃香菜','小禾','卷卷','七七','晚风','周同学','米粒','阿树','小林','小夏','阿南','三文','周末']
 show(`<div class="cover">${dishImage(d,true)}${favorite(d)}${random?'<b class="ribbon">'+ico('Dices')+' 今天就吃它！</b>':''}</div>
 <div class="content"><div id="dialogTitle">${title(d)}</div>${meta(d)}
 <div class="tags">${d.tags.split(' ').map(s=>'<span>'+s+'</span>').join('')}</div>
 <div class="notice">${ico('Info')}<div><b>点餐提醒</b><p>${tips[d.id]}</p></div></div>
 <h4>同学点评 <small>精选</small></h4>
 ${own?`<div class="review"><b>我 · ${own.stars} 星</b><button data-edit="${d.id}">编辑</button><p>${escapeText(own.text)}</p></div>`:''}
 <div class="review"><b>${students[d.id]} · ${d.rating<4?4:5} 星</b><p>${d.good}</p></div>
 <div class="review"><b>${students[(d.id+5)%12]} · ${d.rating<4?2:4} 星</b><p>${d.bad}</p></div></div>
 <div class="actions">${random&&more?'<button class="outline" data-again="'+d.id+'">'+ico('Shuffle')+'换一道</button>':''}<button class="primary" data-edit="${d.id}">${ico('PencilLine')}${own?'修改点评':'写点评'}</button></div>`)
}
function review(id=-1){
 let own=state.reviews[id],stars=own?.stars||0
 show(`<form><div class="content"><h2 id="dialogTitle">${own?'修改点评':'写点评'}</h2>
 <label class="field">点评哪道菜？<select id="dish" required><option value="">选择菜品和窗口</option>${menu.map(d=>`<option value="${d.id}" ${d.id===id?'selected':''}>${d.name} · ${d.place}</option>`).join('')}</select></label>
 <div class="field">这顿吃得怎么样？<div class="stars">${[1,2,3,4,5].map(v=>`<button type="button" data-star="${v}" aria-label="${v} 星">${ico('Star',30)}</button>`).join('')}<span id="mood"></span></div></div>
 <label class="field">说说你的感受<textarea id="words" required maxlength="200" placeholder="味道、分量、排队时间，有什么点餐建议？"></textarea></label>
 <p class="hint">体验版 · 点评仅保存在当前浏览器。</p><p role="alert" id="error"></p></div>
 <div class="actions"><button class="primary">保存点评</button></div></form>`)
 function rate(v){stars=v;modal.querySelectorAll('[data-star]').forEach(b=>{b.classList.toggle('lit',+b.dataset.star<=v);b.setAttribute('aria-pressed',+b.dataset.star===v)});$('#mood').textContent=['点击评分','踩雷了','有点失望','一般般','值得吃','强烈推荐'][v];$('#error').textContent=''}
 function fill(){rate(own?.stars||0);$('#words').value=own?.text||'';$('#dialogTitle').textContent=own?'修改点评':'写点评'}
 fill()
 $('#dish').onchange=e=>{id=+e.target.value;own=state.reviews[e.target.value];fill()}
 modal.querySelectorAll('[data-star]').forEach(b=>b.onclick=()=>rate(+b.dataset.star))
 $('#words').oninput=()=>$('#error').textContent=''
 modal.querySelector('form').onsubmit=e=>{
 e.preventDefault()
 if(!stars||!$('#words').value.trim()){$('#error').textContent=!stars?'请先点亮星星评分':'请写下你的感受';return}
 state.reviews[id]={stars,text:$('#words').value.trim()}
 const ok=persist();render();detail(menu[id]);toast(ok?'点评已保存':'浏览器存储不可用，仅本次有效')
 }
}
$('#post').onclick=()=>review()
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 const a=b.dataset
 if(a.page)go(a.page)
 else if('reset' in a)reset()
 else if(a.filter){
 const k=a.filter
 if(page==='rank')rank=k
 else if(k==='全部')filters=[]
 else if(filters.includes(k))filters=filters.filter(f=>f!==k)
 else{if(['不吃辣','香辣过瘾'].includes(k))filters=filters.filter(f=>!['不吃辣','香辣过瘾'].includes(f));filters.push(k)}
 render()
 }else if('fav' in a){
 const id=+a.fav,del=state.saved.includes(id)
 state.saved=del?state.saved.filter(n=>n!==id):[id,...state.saved]
 const ok=persist()
 if(modal.open)b.outerHTML=favorite(menu[id])
 render();toast(!ok?'浏览器存储不可用，仅本次有效':del?'已取消收藏':'已加入我的收藏')
 }else if('detail' in a)detail(menu[a.detail])
 else if('close' in a)modal.close()
 else if('again' in a)randomDish(+a.again)
 else if('edit' in a)review(+a.edit)
})
const meal=$('#meal'), play=$('#play'), reduce=matchMedia('(prefers-reduced-motion: reduce)')
let userPaused=reduce.matches||!!navigator.connection?.saveData, visible=false
function updatePlayback(){
 const paused=meal.paused
 play.innerHTML=paused?'<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M6 3L21 12L6 21Z"/></svg>':'<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><rect x="5" y="4" width="5" height="16" rx="1"/><rect x="14" y="4" width="5" height="16" rx="1"/></svg>'
 play.setAttribute('aria-label',paused?'播放视频':'暂停视频')
}
function syncPlayback(){
 if(userPaused||modal.open||!visible||document.hidden)meal.pause()
 else meal.play().catch(updatePlayback)
}
play.onclick=()=>{userPaused=!meal.paused;syncPlayback()}
meal.onplay=meal.onpause=updatePlayback
meal.onerror=()=>{play.hidden=true;meal.style.visibility='hidden';$('#hero').classList.add('still')}
reduce.addEventListener('change',()=>{userPaused=reduce.matches;syncPlayback()})
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;syncPlayback()}).observe(meal)
new MutationObserver(syncPlayback).observe(modal,{attributes:true,attributeFilter:['open']})
document.addEventListener('visibilitychange',syncPlayback)
$('#sources').onclick=async()=>{
 const credits=await fetch('dining/credits.json').then(r=>r.json()).catch(()=>null)
 if(!credits){toast('暂时无法获取影像来源，请稍后重试');return}
 show(`<div class="content credits"><h2 id="dialogTitle">影像来源</h2><p>照片和短片来自 <a target="_blank" rel="noopener" href="${credits.license}">Pexels</a>，用作菜品示意。菜单和点评均为演示数据。</p><ul>${credits.items.map(({id,url})=>`<li><a href="${url}" target="_blank" rel="noopener">${menu[id].name} · ${clips[id]?'短片':'照片'} ${ico('ArrowRight',14)}</a></li>`).join('')}</ul></div>`)
}
updatePlayback()
render()
