const $=(s,root=document)=>root.querySelector(s)
const $$=(s,root=document)=>[...root.querySelectorAll(s)]
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=(key,size=19)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${icons[key]}</svg>`
$$('[data-icon]').forEach(e=>e.outerHTML=icon(e.dataset.icon))
const root=$('#main'),layer=$('#layer'),input=$('#search'),suggest=$('#suggest'),motion=matchMedia('(prefers-reduced-motion:reduce)')
const navigation=[['discover','Compass','发现美食'],['rank','Trophy','口碑榜'],['new','Plus','发帖'],['saved','Bookmark','我的收藏'],['mine','UserRound','我的主页']]
const topics=['本周上新','10元以内','早餐打卡','轻食健身','无辣不欢','赶课吃什么','避雷笔记','肉食快乐','暖胃面食','干饭日常']
const defaults={page:'discover',hall:0,tag:'',query:'',tab:'推荐',price:0,quick:false,spice:'',sort:'score',asc:false,saved:'帖子',mine:'发布',modal:'',id:'',scroll:0,inside:0}
let s={...defaults},timer,reply=null,draft=null
const here=()=>location.pathname+location.search
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7)
function toast(message){
 const el=$('#toast');(layer.open?layer:document.body).append(el);el.textContent=message;el.hidden=false;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,1900)
}
function commit(){
 try{localStorage.setItem(appKey,JSON.stringify(db));return true}catch{toast('浏览器空间不足，请减少照片后重试');return false}
}
function toggle(list,k){
 const i=list.indexOf(k)
 if(i===-1)list.unshift(k);else list.splice(i,1)
 return i===-1
}
function ago(x){
 const m=typeof x==='number'?x:Math.floor((Date.now()-new Date(x).getTime())/60000)
 return m<1?'刚刚':m<60?m+' 分钟前':m<1440?Math.floor(m/60)+' 小时前':Math.floor(m/1440)+' 天前'
}
function avatar(n,size=24){
 const bg=['#ffdeb1','#bcd5b5','#b8d4ef','#f7c4aa','#e6d7bb','#ffdd91','#b7dcde','#ffccbf','#ceced9','#bed8e6','#eacfaa','#ffd796','#cce3c0','#d5caef','#e7d1bf','#c0dfc6','#ffdfca'][n]
 const fill=['#fff9ef','#453e3b','#fff5d6','#df8644','#fefefe'][n%5],ink=n%5===1?'#fff':'#342622'
 const ears=['M5 16L6 5L15 12M17 12L26 5L27 16','M7 17Q-1 6 9 7Q14 8 12 14M20 14Q20 3 28 8Q32 12 25 18','M10 16C0 -2 13 -2 15 13M18 14C19 -2 31 0 23 16'][n%3]
 return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 32 32" class="avatar"><circle cx="16" cy="16" r="16" fill="${bg}"/><g transform="rotate(${n%2?9:-7} 16 16)"><path d="${ears}" fill="${fill}"/><ellipse cx="16" cy="19" rx="12" ry="10.4" fill="${fill}"/><g fill="${ink}"><ellipse cx="11" cy="18" rx="1.35" ry="1.8"/><ellipse cx="21" cy="18" rx="1.35" ry="1.8"/><path d="M14 21Q16 ${n%4?25:19} 18 21" stroke="${ink}" fill="none" stroke-width="1.4" stroke-linecap="round"/></g><path d="M7 21h2M23 21h2" stroke="#f68c7a" stroke-width="2" stroke-linecap="round"/></g></svg>`
}
function routeURL(){
 if(['post','shop'].includes(s.modal))return '#'+s.modal+'/'+s.id
 const q=new URLSearchParams()
 if(s.page!=='discover')q.set('page',s.page)
 for(const k of ['tag','query','hall'])if(s[k])q.set(k,s[k])
 return q.size?'#'+q:here()
}
function capture(){
 s.scroll=window.scrollY
 s.inside=layer.scrollTop||$(".reader",layer)?.scrollTop||0
 if(!s.modal)s.flipIds=$$('.flipped').map(el=>el.closest('article').dataset.note)
 s.expanded=!!$('.topics.expanded')
 s.strip=$('.topics')?.scrollLeft||0
 s.moreHits=!!$('.expandHits+div:not([hidden])')
 history.replaceState(s,'',routeURL())
}
function go(delta,replace=false){
 if(!replace)capture()
 s={...s,modal:'',id:'',inside:0,...(delta.modal?{}:{flipIds:[],expanded:false,strip:0,moreHits:false}),scroll:delta.modal?s.scroll:0,...delta,depth:(s.depth||0)+(replace?0:1)}
 history[replace?'replaceState':'pushState'](s,'',routeURL())
 paint()
}
function back(){if(s.depth>0)history.back();else go({page:'discover'},true)}
function page(key){go({...defaults,page:key,hall:s.hall,scroll:0})}
function launch(modal,id='',extra={}){go({modal,id,...extra})}
function init(){
 const hash=location.hash.slice(1),[kind,id]=hash.split('/'),q=new URLSearchParams(hash)
 if(history.state?.page)s={...defaults,...history.state}
 else if((kind==='post'&&findPost(id))||(kind==='shop'&&menu[+id]))s={...s,modal:kind,id}
 else{
  if(['rank','mine','saved'].includes(q.get('page')))s.page=q.get('page')
  s.tag=q.get('tag')||'';s.query=q.get('query')||'';s.hall=[1,2,3].includes(+q.get('hall'))?+q.get('hall'):0
 }
 if((s.query||s.tag)&&s.tab==='推荐')s.tab='综合';history.scrollRestoration='manual';history.replaceState(s,'',routeURL());paint()
}
addEventListener('popstate',e=>{if(!e.state?.page){s={...defaults};init();return}s={...defaults,...e.state};paint()})
function matching(d,f=s){
 return (!f.hall||f.hall===d.h)&&(!f.price||d.price<=f.price)&&(!f.quick||d.wait<=5)&&(!f.spice||d.tags.includes('不辣')===(f.spice==='不辣'))
}
function norm(x){return String(x).normalize('NFKC').toLowerCase().replace(/[\s#·]/g,'').replace(/第([一二三])食堂/g,'$1食堂').replace(/([123])食堂/g,(_,n)=>places[+n-1]).replace(/0(\d)号/g,'$1号')}
function contains(x,q=s.query){return q.trim().split(/\s+/).every(k=>norm(x).includes(norm(k)))}
const keywords=d=>[d.shop,d.name,d.place,d.category,d.tags,...d.items.map(a=>a[0])].join(' ')
function posts(){
 const list=allPosts().filter(p=>{
  const d=menu[p.dish]
  if(s.page==='saved')return db.bookmarks.includes(p.id)
  if(s.page==='mine')return s.mine==='发布'?p.who===16:s.mine==='点赞'?db.likes.includes(p.id):db.following.includes(p.who)
  return matching(d)&&(!s.tag||p.tags.some(t=>norm(t)===norm(s.tag)))&&
  (s.query.startsWith('#')?p.tags.some(t=>norm(t)===norm(s.query)):contains([p.title,p.body,...p.tags,people[p.who],keywords(d)].join(' ')))&&
  (s.tab!=='关注'||db.following.includes(p.who))&&(s.tab!=='视频'||p.clip)
 })
 if(s.page==='saved')list.sort((a,b)=>db.bookmarks.indexOf(a.id)-db.bookmarks.indexOf(b.id))
 if(s.tab==='最新')list.sort((a,b)=>age(a)-age(b))
 if(s.tab==='最热')list.sort((a,b)=>b.likes+db.likes.includes(b.id)-a.likes-db.likes.includes(a.id))
 return list
}
function age(p){return typeof p.time==='number'?p.time:(Date.now()-Date.parse(p.time))/60000}
function tags(p,limit=10){return p.tags.slice(0,limit).map(t=>`<button data-tag="${h(t)}">#${h(t)}</button>`).join('')}
function reaction(p,kind,svg,label,n){
 const on=db[kind].includes(p.id)
 return `<button type="button" data-react="${kind}" data-pid="${p.id}" class="${kind}" aria-pressed="${on}" aria-label="${on?'取消':''}${label}">${icon(svg)}<span>${n+Number(on)}</span></button>`
}
function actions(p){
 return `<div class="actions">${reaction(p,'likes','Heart','点赞',p.likes)}<button type="button" data-chat="${p.id}" aria-label="评论">${icon('MessageCircle')}<span>${thread(p).length}</span></button>${reaction(p,'bookmarks','Bookmark','收藏帖子',p.stars)}</div>`
}
function image(p){return `<img src="${h(p.img)}" class="dish d${p.dish}" alt="${menu[p.dish].name}">`}
const likes=c=>c.likes+Number(db.hearts.includes(c.id))
function flipInfo(p){
 const d=menu[p.dish],[kcal,protein,carbs,fat]=nutrition(d),hot=thread(p).sort((a,b)=>likes(b)-likes(a))[0]
 return `<div class="priceLine"><b>${d.name}</b><strong>¥${d.price}</strong></div><small>${d.tags.split(' ').slice(0,3).join(' · ')}</small>
 <em>${icon('Flame',14)} 热评 ${hot?people[hot.who]+' · '+likes(hot)+' 赞':''}</em><q>${hot?h(hot.body):'暂无评论，来抢沙发吧'}</q>
 <div class="facts"><small>每份估算 · 约 ${kcal} 千卡</small><small class="numbers"><span>蛋白质<span>${protein}g</span></span><span>碳水<span>${carbs}g</span></span><span>脂肪<span>${fat}g</span></span></small></div>`
}
function fold(on=false){
 return `<svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="M3 6Q3 3 6 3H18Q21 3 21 6V13L13 21H6Q3 21 3 18Z" fill="#fffaf1"/><path d="M21 13H15Q13 13 13 15V21Z" fill="#f89d5c"/><path d="M15 8Q10 7 8 13M6 10L8 13L11 11"/></svg>${on?'翻回':'<span class="flipHint">翻卡</span>'}`
}
function tile(p){
 return `<article class="tile" data-note="${p.id}"><div class="frame" style="--ratio:${p.ratio}"><button class="front" data-post="${p.id}" aria-label="打开帖子 ${h(p.title)}">${image(p)}${p.clip||p.photos?.length>1?`<span class="playIcon">${icon(p.clip?'Play':'Images',16)}</span>`:''}</button>
 <div class="reverse" inert><div>${flipInfo(p)}</div><button data-post="${p.id}">看帖子 ${icon('ArrowRight',14)}</button></div>
 <button data-flip aria-pressed="false" aria-label="翻卡查看热评与营养">${fold()}</button></div>
 <div class="caption"><button data-post="${p.id}"><h3>${h(p.title)}</h3></button><div class="tileTags">${tags(p,2)}</div><div class="byline"><span class="author">${avatar(p.who)}${people[p.who]}</span>${actions(p)}</div></div></article>`
}
function masonry(list){
 const w=root.clientWidth,cols=w>=918?4:w>=660?3:2
 const buckets=Array.from({length:cols},()=>[]),heights=buckets.map(()=>0)
 for(const p of list){
  let j=heights.indexOf(Math.min(...heights));buckets[j].push(tile(p));heights[j]+=p.ratio*(w/cols-16)+116+(p.title.length>Math.floor(w/cols/16)?22:0)
 }
 return `<div class="masonry" style="--cols:${cols}">${buckets.map(col=>`<div>${col.join('')}</div>`).join('')}</div>`
}
function locationLabel(d){return `<span class="place">${icon('MapPin',15)}${d.place}</span>`}
function stars(d){return `<span class="score">${icon('Star',16)}${score(d)}</span>`}
function shopSave(d){
 const on=state.saved.includes(d.id)
 return `<button class="shopSave" data-save="${d.id}" aria-pressed="${on}" aria-label="${on?'取消':''}收藏窗口">${icon(on?'BookmarkCheck':'Bookmark',21)}</button>`
}
function shopCard(d,rank=0){
 return `<article class="shopRow"><button data-shop="${d.id}" class="shopLink">${rank?`<b class="index ${rank<=3?'top':''}">${rank}</b>`:''}<img src="${media(d.id)}" class="dish d${d.id}" alt=""><div><h3>${d.shop}</h3><div class="metas">${stars(d)}<span>${count(d)} 条点评</span><span>¥${d.price}/人</span></div>${locationLabel(d)}<div class="signature">${d.name} · ${icon('Clock',14)} ${d.wait} 分钟</div></div><div class="rowTip">${icon('NotebookPen',18)}<p>${tips[d.id]}</p></div>${icon('ChevronRight',18)}</button>${shopSave(d)}</article>`
}
function tabs(k,a){
 return `<div class="tabs">${a.map(t=>`<button data-tab="${k}" data-value="${t}" aria-pressed="${s[k]===t}">${t}</button>`).join('')}</div>`
}
function blank(label,button='回到发现',action='data-page="discover"'){
 return `<div class="empty"><i class="mascot"></i><h3>${label}</h3><button class="primary" ${action}>${button}</button></div>`
}
function filters(){
 const n=Number(!!s.price)+Number(!!s.spice)+Number(s.quick)
 return `<button class="filter ${n?'chosen':''}" data-modal="filter">${icon('SlidersHorizontal',17)}筛选${n?' · '+n:''}</button>`
}
function discover(){
 const list=posts(),search=!!s.query,keys=Array.from(new Set([...db.posts.flatMap(p=>p.tags),...topics,...seeded.flatMap(p=>p.tags)]))
 const hits=search&&!s.query.startsWith('#')?menu.filter(d=>matching(d)&&contains(keywords(d))).sort((a,b)=>+score(b)-score(a)):[]
 const chips=keys.map(t=>`<button data-tag="${h(t)}" aria-pressed="${s.tag===t}"><span>#</span> ${h(t)}</button>`).join('')
 const chipsRow=`<div class="topicWrap"><div class="topics"><button data-tag="" aria-pressed="${!s.tag}">全部</button>${chips}</div><button data-more aria-label="展开全部话题">${icon('ChevronDown',17)}</button></div>`
 const head=search||s.tag?`<div class="row qtitle"><button data-clear aria-label="退出搜索">${icon('ArrowLeft')}</button><h2>${h(s.tag?'#'+s.tag:s.query)}</h2>${search?'':`<small>${list.length} 篇帖子</small>`}${filters()}</div>`:''
 const shops=hits.length?`<div class="matchTitle">相关窗口 <small>${hits.length}</small></div><section class="matches">${hits.slice(0,2).map(d=>shopCard(d)).join('')+(hits.length>2?'<button class="expandHits" data-hits>查看其余 '+(hits.length-2)+' 个窗口</button><div hidden>'+hits.slice(2).map(d=>shopCard(d)).join('')+'</div>':'')}</section>`:''
 const bar=`<div class="row feedBar">${tabs('tab',search||s.tag?['综合','最新','最热','视频']:['推荐','最新','关注','视频'])}${head?'':filters()}</div>`
 return head+shops+(search?`<div class="matchTitle">相关帖子 <small>${list.length}</small></div>`:'')+bar+(!search?chipsRow:'')+
 (list.length?masonry(list):blank(s.tab==='关注'&&!db.following.length?'还没关注同学':'没找到相关帖子','清空筛选','data-reset'))
}
function ranking(){
 const list=menu.filter(d=>matching(d)),order={score:d=>+score(d),price:d=>d.price,wait:d=>d.wait,count:d=>count(d)}
 list.sort((a,b)=>(order[s.sort](a)-order[s.sort](b)||count(a)-count(b))*(s.asc?1:-1))
 return `<div class="rankPanel"><div class="row rankTools"><div class="sorts">${Object.entries({score:'评分',price:'人均',wait:'等餐',count:'点评数'}).map(([k,t])=>`<button data-sort="${k}" aria-label="${t}${s.sort===k?(s.asc?'从低到高':'从高到低'):'排序'}" data-order="${s.asc?'asc':'desc'}" aria-pressed="${s.sort===k}">${t}${icon(s.sort===k?'ArrowDown':'ChevronsUpDown',16)}</button>`).join('')}</div>${filters()}</div><p class="explain sr">${list.length} 个窗口 · ${({score:'评分',price:'人均价格',wait:'等餐时间',count:'点评数'})[s.sort]}从${s.asc?'低到高':'高到低'}</p>${list.length?list.map((d,i)=>shopCard(d,i+1)).join(''):blank('没有匹配的窗口','清空筛选','data-reset')}</div>`
}
function personal(){
 const mine=s.page==='mine',windowList=!mine&&s.saved==='窗口'
 const list=windowList?state.saved.map(i=>menu[i]).filter(Boolean):posts()
 return `${mine?`<div class="profile">${avatar(16,64)}<div><h2>校园干饭人</h2><p>${db.posts.length} 篇发布 · ${db.following.length} 位关注 · ${db.likes.length} 个赞过的帖子</p></div></div>`:''}<div class="row personal">${mine?tabs('mine',['发布','点赞','关注','点评']):tabs('saved',['帖子','窗口'])}</div>`+
 (mine&&s.mine==='点评'?(Object.keys(state.reviews).map(id=>`<button data-shop="${id}" class="myReview"><b>${menu[id].shop} · ${state.reviews[id].stars} 星</b><p>${h(state.reviews[id].text)}</p></button>`).join('')||blank('还没有点评','去口碑榜','data-page="rank"')):list.length?(windowList?list.map(d=>shopCard(d)).join(''):masonry(list)):mine&&s.mine==='发布'?blank('还没晒过今天的饭','发布第一篇','data-compose'):blank(mine?'这里暂时没有帖子':'还没收藏'+s.saved))
}
const heading=t=>`<div class="dialogHead"><h2>${t}</h2><button data-back aria-label="关闭">${icon('X',22)}</button></div>`
const notice='<p class="hint">仅存本浏览器</p>'
function picture(p){
 if(p.clip)return `<video controls muted playsinline preload="metadata" ${motion.matches||navigator.connection?.saveData?'':'autoplay loop'} poster="${p.img}" src="dining/${p.clip}.mp4"></video>`
 if(!p.photos?.length)return image(p)
 return `<div class="slides">${p.photos.map(src=>`<img class="dish" alt="帖子照片" src="${h(src)}">`).join('')}</div>${p.photos.length>1?`<button data-slide="-1" aria-label="上一张">${icon('ChevronLeft')}</button><button data-slide="1" aria-label="下一张">${icon('ChevronRight')}</button>`:''}`
}
function comments(p){
 const rows=thread(p)
 function item(c){
  const author=people[c.who]
  return `<div class="comment" data-comment="${c.id}">${avatar(c.who,c.parent?25:32)}<div><b>${author}${c.who===p.who?' · 作者':''}</b><p>${c.to?'回复 '+h(c.to)+'：':''}${h(c.body)}</p><small>${ago(c.time)} <button data-reply="${c.id}">回复</button></small></div><button data-heart="${c.id}" aria-pressed="${db.hearts.includes(c.id)}" aria-label="赞评论">${icon('Heart',16)} ${likes(c)}</button></div>`
 }
 return `<h4>共 ${rows.length} 条评论</h4>`+(rows.filter(c=>!c.parent).map(c=>item(c)+'<div class="replies">'+rows.filter(r=>r.parent===c.id).map(item).join('')+'</div>').join('')||'<p class="hint">还没人评论，来聊聊这顿饭吧。</p>')
}
function postView(p){
 const d=menu[p.dish],on=db.following.includes(p.who)
 return `<button class="over" data-back aria-label="关闭">${icon('X',21)}</button><div class="viewer"><div class="visual">${picture(p)}</div><div class="side">
 <div class="author">${avatar(p.who,38)}${people[p.who]}${p.who===16?'':`<button data-follow aria-pressed="${on}">${on?'已关注':'+ 关注'}</button>`}</div>
 <div class="reader"><h2>${h(p.title)}</h2><p>${h(p.body)}</p><div class="postTags">${tags(p)}</div><small>${ago(p.time)} · ${p.who===16?'仅本机可见':'示例帖子'}</small>
 <button class="placeLink" data-shop="${d.id}"><img src="${media(d.id)}" alt=""><div><b>${d.shop} · ¥${d.price}/人</b>${locationLabel(d)}</div>${icon('ChevronRight')}</button>
 <section id="discussion">${comments(p)}</section></div>
 <form class="response" id="commentForm"><div hidden id="replyHint"></div><div class="row"><input id="commentText" placeholder="说点什么…" aria-label="评论内容" maxlength="280" required><button class="send" aria-label="发送评论">${icon('Send')}</button>${actions(p)}</div></form></div></div>`
}
function reviewBlock(person,stars,text){
 return `<div class="review"><b>${person} · ${stars} 星</b><p>${h(text)}</p></div>`
}
function shopView(d,lucky=false){
 const own=state.reviews[d.id],related=allPosts().filter(p=>p.dish===d.id),video=related.find(p=>p.clip)
 return heading(lucky?'今天就吃它！':'窗口详情')+`<div class="reader shopBody">${lucky?`<div class="luckyTitle"><i class="mascot"></i><h2>${d.name} · ¥${d.price}</h2><button data-again>${icon('Shuffle',16)} 换一道</button></div>`:''}
 <div class="shopCover">${video?picture(video):`<img class="dish" src="${media(d.id)}" alt="${d.name}">`}</div>
 <div class="row"><h2>${d.shop}</h2>${shopSave(d)}</div><div class="metas">${stars(d)}<span>${count(d)} 条点评</span>¥${d.price}/人 · 约 ${d.wait} 分钟</div>
 ${locationLabel(d)}<div class="place">${icon('Clock',15)}${d.hours}</div>
 <p>${d.desc}</p><div class="tip">${tips[d.id]}</div>
 <h3>菜单</h3>${d.items.map(([name,price])=>`<div class="row menuLine">${name}<b>¥${price}</b></div>`).join('')}
 <h3>相关帖子 <small>${related.length} 篇</small></h3>
 ${related.map(p=>`<button class="placeLink" data-post="${p.id}"><img src="${h(p.img)}" alt=""><div><b>${h(p.title)}</b><small>${people[p.who]} · ${thread(p).length} 条评论</small></div>${icon('ChevronRight')}</button>`).join('')}
 <div class="row"><h3>精选点评</h3><button data-review="${d.id}">${icon('PencilLine',16)} ${own?'修改点评':'写点评'}</button></div>
 ${own?reviewBlock('我',own.stars,own.text):''}${reviewBlock(people[d.id],d.rating<4?4:5,d.good)}${reviewBlock(people[(d.id+5)%16],d.rating<4?2:4,d.bad)}${notice}</div>`
}
function reviewForm(d){
 const own=state.reviews[d.id]
 return heading(own?'修改点评':'写点评')+`<form class="fields" id="reviewForm"><h3>${d.shop} · ${d.name}</h3><div class="stars">${[1,2,3,4,5].map(v=>`<button type="button" data-star="${v}" class="${v<=own?.stars?'lit':''}" aria-pressed="${v===own?.stars}" aria-label="${v} 星">${icon('Star',30)}</button>`).join('')}</div>
 <label>你的感受<textarea name="words" maxlength="200" placeholder="口味、份量、排队时间怎么样？" required>${h(own?.text)}</textarea></label>${notice}<button class="primary">保存点评</button></form>`
}
function draw(again=false){
 let pool=menu.filter(d=>matching(d))
 if(s.page==='discover'&&(s.tag||s.query))pool=pool.filter(d=>posts().some(p=>p.dish===d.id)||s.query&&!s.query.startsWith('#')&&contains(keywords(d)))
 if(!pool.length)return toast('没有符合条件的菜，试试放宽筛选')
 if(again)pool=pool.filter(d=>d.id!==+s.id)
 if(!pool.length)return toast('符合条件的只有这一道哦')
 go({modal:'draw',id:pool[Math.floor(Math.random()*pool.length)].id},again)
}
function options(k,values){
 return `<div class="choices">${Object.entries(values).map(([v,t])=>`<label><input type="radio" name="${k}" value="${v}" ${String(s[k])===v?'checked':''}><span>${t}</span></label>`).join('')}</div>`
}
function filterForm(){
 return heading('筛选')+`<form class="fields" id="filterForm"><b>人均预算</b>${options('price',{0:'不限',10:'10 元以内',15:'15 元以内'})}<b>口味</b>${options('spice',{'':'不限','不辣':'不辣','辣':'吃辣'})}<b>出餐时间</b>${options('quick',{false:'不限',true:'5 分钟内'})}<div class="row"><button type="button" data-reset-filter>重置</button><button class="primary">确定</button></div></form>`
}
function compose(){
 draft={photos:[]}
 return heading('发布帖子')+`<form class="fields" id="publisher"><label>晒饭 <small>最多 4 张</small></label>
 <div id="pics"></div><label class="upload">${icon('ImagePlus')} 添加照片<input type="file" id="upload" multiple accept="image/*"></label>
 <label>关联窗口<select name="dish" required><option value="">选窗口和菜品</option>${menu.map(d=>`<option value="${d.id}">${d.shop} · ${d.name} · ${d.place}</option>`).join('')}</select></label>
 <label>标题<input name="title" placeholder="推荐或吐槽" required maxlength="48"></label><label>正文<textarea name="body" placeholder="这一顿怎么样？可加 #话题" required maxlength="1200"></textarea></label>
 <label>话题<input name="tags" placeholder="#干饭日常 #自创话题" maxlength="120"></label><div class="postTags">${topics.slice(0,6).map(t=>`<button type="button" data-add="${t}">#${t}</button>`).join('')}</div>${notice}<button class="primary">发布</button></form>`
}
function showPics(){
 $('#pics').innerHTML=draft.photos.map((src,i)=>`<button type="button" data-remove="${i}" aria-label="移除照片 ${i+1}"><img src="${src}" alt="">${icon('X',14)}</button>`).join('')
}
async function upload(files){
 const current=draft
 if(current.busy)return
 current.busy=true
 try{
  for(const file of files){
   if(current.photos.length>=4){toast('最多选择 4 张');break}
   const img=await createImageBitmap(file)
   const scale=Math.min(1,1080/Math.max(img.width,img.height)),canvas=document.createElement('canvas')
   canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale))
   canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);img.close()
   current.photos.push(canvas.toDataURL('image/jpeg',.78))
   if(current===draft&&$('#pics'))showPics()
  }
 }catch{toast('无法读取这张照片，请尝试 JPG 或 PNG')}finally{current.busy=false}
}
function uniqueTags(x){return [...new Set(x.split(/[\s#＃,，、]+/).filter(Boolean))]}
function publish(f){
 if(draft.busy)return toast('正在处理照片，请稍候')
 const title=f.get('title').trim(),body=f.get('body').trim(),dish=+f.get('dish')
 if(!title||!body)return toast('请补充标题和正文')
 const inline=(title+' '+body).match(/[#＃][\p{L}\p{N}_-]+/gu)||[]
 const tags=uniqueTags(f.get('tags')+' '+inline.join(' '))
 if(tags.length>10||tags.some(t=>t.length>24))return toast('最多 10 个话题，每个不超过 24 字')
 const photos=draft.photos,p={id:uid(),dish,title,body,tags,who:16,photos,img:photos[0]||media(dish),ratio:1.1,likes:0,stars:0,time:new Date().toISOString()}
 db.posts.unshift(p)
 if(!commit()){db.posts.shift();return}
 draft=null;go({...defaults,id:p.id,modal:'post'},true);toast('已发布到本机')
}
function overlay(){
 const d=menu[s.id],p=findPost(s.id)
 switch(s.modal){
  case 'post':return p?postView(p):heading('找不到该帖子')
  case 'shop':case 'draw':return d?shopView(d,s.modal==='draw'):heading('找不到该窗口')
  case 'review':return reviewForm(d)
  case 'compose':return compose()
  case 'filter':return filterForm()
  case 'hall':return heading('选择食堂')+`<div class="fields"><p class="hint">用于发现和口碑榜</p>${['全部食堂',...places].map((t,i)=>`<button data-hall="${i}" class="row" aria-pressed="${s.hall===i}">${t}${s.hall===i?icon('Check'):''}</button>`).join('')}</div>`
  case 'credits':
   fetch('dining/credits.json').then(r=>r.json()).then(data=>{
    if($('#credits'))$('#credits').innerHTML=data.items.map(({id,url})=>`<a href="${h(url)}" target="_blank" rel="noopener">${menu[id]?.name||menu[seeded.find(p=>p.img===media(id))?.dish]?.name||'补充照片'} · ${clips[id]?'视频':'照片'} ↗</a>`).join('')
   }).catch(()=>toast('暂时无法获取来源'))
   return heading('影像来源')+'<div class="fields"><p>成品照片和短片来自 Pexels，用作菜品示意。窗口与社区内容均为示例，营养为每份估算。饭团使用 Sculta 建模。</p><div id="credits">读取中…</div></div>'
 }
}
function content(){
 root.innerHTML=s.page==='discover'?discover():s.page==='rank'?ranking():personal()
 if(s.expanded)$('[data-more]')?.click()
 if(s.moreHits)$('[data-hits]')?.click()
 if(s.strip&&$('.topics'))$('.topics').scrollLeft=s.strip
 for(const el of $$('.tile'))if(s.flipIds?.includes(el.dataset.note))$('[data-flip]',el).click()
}
function paint(){
 reply=null;suggest.hidden=true
 const home=s.page==='discover'
 $('#nav').innerHTML=navigation.map(([k,i,t])=>`<button ${k==='new'?"data-compose aria-label='发布帖子'":`data-page="${k}"`} aria-current="${s.page===k?'page':'false'}">${icon(i,22)}${t}</button>`).join('')
 $('#loc').innerHTML=icon('MapPin',18)+(places[s.hall-1]||'全校')+icon('ChevronDown',15)
 $('#loc').hidden=!home&&s.page!=='rank'
 $('.sectionTitle').hidden=home;$('.searchArea').hidden=!home
 $('.sectionTitle').textContent=navigation.find(([k])=>k===s.page)[2]
 input.value=s.query
 if($('#toast')?.parentElement===layer)document.body.append($('#toast'))
 if(layer.open&&!s.modal)layer.close()
 content()
 if(s.modal){
  layer.className=s.modal;layer.innerHTML=overlay()
  layer.setAttribute('aria-label',$('h2',layer)?.textContent||'详情')
  if(!layer.open)layer.showModal()
  layer.scrollTop=0
  const area=$('.reader',layer)||layer
  if(s.modal==='post'&&matchMedia('(max-width:760px)').matches)layer.scrollTop=s.inside
  else area.scrollTop=s.inside
 }
 window.scrollTo(0,s.scroll)
}
function query(q){
 q=q.trim()
 if(q){
  db.history=[q,...db.history.filter(v=>v!==q)].slice(0,7);commit()
 }
 input.blur()
 go({...defaults,hall:s.hall,query:q,tab:q?'综合':'推荐'})
}
function suggestions(){
 const q=input.value.trim()
 const matches=q?menu.filter(d=>(!s.hall||d.h===s.hall)&&contains(keywords(d),q)).slice(0,5).map(d=>d.shop):[]
 const words=q?[q,...matches]:[...db.history,'老汤牛肉面','#早餐打卡','10元以内']
 suggest.innerHTML='<b>'+(q?'搜索建议':db.history.length?'最近搜索与推荐':'大家都在搜')+'</b>'+[...new Set(words)].slice(0,7).map(t=>`<button data-query="${h(t)}">${icon('Search',15)}${h(t)}</button>`).join('')
 suggest.hidden=false
}
input.addEventListener('focus',suggestions)
input.addEventListener('input',suggestions)
input.addEventListener('blur',()=>{requestAnimationFrame(()=>{if(!document.activeElement.closest('.searchArea'))suggest.hidden=true})})
suggest.onpointerdown=e=>{if(e.target.closest('button')&&e.pointerType==='mouse')e.preventDefault()}
input.addEventListener('search',()=>{if(!input.value&&s.query)query('')})
document.addEventListener('keydown',e=>{if(e.key==='Escape')suggest.hidden=true})
$('#loc').onclick=()=>launch('hall')
layer.oncancel=e=>{e.preventDefault();back()}
function replyHint(){
 const hint=$('#replyHint')
 hint.hidden=!reply
 hint.innerHTML=reply?`回复 ${people[reply.who]} <button type="button" data-unreply aria-label="取消回复">${icon('X',15)}</button>`:''
 $('#commentText').focus()
}
function comment(){
 const body=$('#commentText').value.trim()
 if(!body)return toast('请先输入评论')
 const p=findPost(s.id),c={id:uid(),body,who:16,parent:reply?.parent||reply?.id,to:reply&&people[reply.who],likes:0,time:new Date().toISOString()}
 const list=db.comments[p.id]??=[]
 list.push(c)
 if(!commit()){list.pop();return}
 $('#discussion').innerHTML=comments(p)
 $('#commentText').value='';reply=null;$('#replyHint').hidden=true
 $('[data-chat] span',layer).textContent=thread(p).length
 $('[data-comment="'+c.id+'"]').scrollIntoView({block:'center'})
}
function reviewSubmit(f){
 const stars=+$('[data-star][aria-pressed=true]')?.dataset.star,text=f.get('words').trim()
 if(!stars||!text)return toast(!stars?'请先点亮星星评分':'请写下感受')
 const prev=state.reviews[s.id]
 state.reviews[s.id]={stars,text}
 if(!persist()){if(prev)state.reviews[s.id]=prev;else delete state.reviews[s.id];return toast('浏览器存储不足，请重试')}
 back();toast('已保存点评')
}
document.addEventListener('submit',e=>{
 e.preventDefault()
 const form=e.target,f=new FormData(form)
 switch(form.id){
  case 'form':query(input.value);break
  case 'commentForm':comment();break
  case 'publisher':publish(f);break
  case 'reviewForm':reviewSubmit(f);break
  case 'filterForm':go({price:+f.get('price'),spice:f.get('spice'),quick:f.get('quick')==='true'},true);break
 }
})
document.addEventListener('change',e=>{if(e.target.id==='upload'){upload([...e.target.files]);e.target.value=''}})
function animate(el){
 if(!motion.matches)el.animate([{transform:'scale(1)'},{transform:'scale(1.15)'},{transform:'scale(1)'}],{duration:260,easing:'ease-out'})
}
function switchDb(k,v){
 const active=toggle(db[k],v)
 if(!commit()){toggle(db[k],v);return}
 return active
}
document.addEventListener('click',e=>{
 if(!e.target.closest('.searchArea'))suggest.hidden=true
 if(e.target===layer){
  const r=layer.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)back()
 }
 const b=e.target.closest('button')
 if(!b)return
 const a=b.dataset
 if(a.page)page(a.page)
 else if('back' in a)back()
 else if('compose' in a)launch('compose')
 else if('draw' in a)draw()
 else if('again' in a)draw(true)
 else if('clear' in a)page('discover')
 else if('reset' in a)go({...defaults,page:s.page})
 else if('resetFilter' in a)go({price:0,spice:'',quick:false},true)
 else if('query' in a)query(a.query)
 else if('hall' in a)go({hall:+a.hall},true)
 else if('tag' in a){
  const tag=a.tag===s.tag?'':a.tag
  go({...defaults,tag,hall:s.hall,tab:tag?'综合':'推荐'})
 }
 else if('more' in a){const on=$('.topics').classList.toggle('expanded');b.setAttribute('aria-expanded',on)}
 else if('hits' in a){const el=b.nextElementSibling;el.hidden=!el.hidden;b.textContent=el.hidden?'展开其余窗口':'收起其余窗口'}
 else if(a.modal)launch(a.modal)
 else if(a.sort){
  const flip=s.sort===a.sort
  go({sort:a.sort,asc:flip?!s.asc:['price','wait'].includes(a.sort)})
  const arrow=$('[data-sort][aria-pressed=true] svg')
  if(flip&&!motion.matches)arrow.animate([{transform:s.asc?'rotate(0deg)':'rotate(180deg)'},{transform:s.asc?'rotate(180deg)':'rotate(0deg)'}],{duration:230,easing:'ease-out'})
 }
 else if(a.tab)go({[a.tab]:a.value})
 else if('flip' in a){
  const frame=b.closest('.frame'),on=frame.classList.toggle('flipped')
  $('.front',frame).inert=on;$('.reverse',frame).inert=!on
  b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'翻回照片':'翻卡查看热评与营养')
  b.innerHTML=fold(on)
 }else if(a.post||a.chat){
  if(!a.chat||s.modal!=='post'||s.id!==a.chat)launch('post',a.post||a.chat)
  if(a.chat){$('#discussion').scrollIntoView({block:'start'});$('#commentText').focus({preventScroll:true})}
 }else if(a.slide){
  const el=$('.slides');el.scrollBy({left:el.clientWidth*(+a.slide),behavior:motion.matches?'auto':'smooth'})
 }else if(a.react){
  const on=switchDb(a.react,a.pid)
  if(on===undefined)return
  $$('[data-react="'+a.react+'"][data-pid="'+a.pid+'"]').forEach(el=>{
   el.setAttribute('aria-pressed',on);el.setAttribute('aria-label',(on?'取消':'')+(a.react==='likes'?'点赞':'收藏帖子'))
   $('span',el).textContent=+$('span',el).textContent+(on?1:-1)
   animate(el)
  })
  if(!s.modal&&(s.page==='saved'&&a.react==='bookmarks'||s.page==='mine'&&a.react==='likes'))content()
 }else if(a.heart){
  const on=switchDb('hearts',a.heart)
  if(on!==undefined){b.setAttribute('aria-pressed',on);b.innerHTML=icon('Heart',16)+' '+likes(thread(findPost(s.id)).find(c=>c.id===a.heart));animate(b)}
 }else if('follow' in a){
  const on=switchDb('following',findPost(s.id).who)
  if(on!==undefined){b.setAttribute('aria-pressed',on);b.textContent=on?'已关注':'+ 关注'}
 }else if(a.reply||'unreply' in a){reply=thread(findPost(s.id)).find(c=>c.id===a.reply);replyHint()}
 else if('shop' in a)launch('shop',a.shop)
 else if('save' in a){
  const id=+a.save,prev=[...state.saved]
  toggle(state.saved,id)
  if(!persist()){state.saved=prev;return toast('浏览器存储不足，请重试')}
  if(s.page==='saved'&&!s.modal)content()
  else{b.outerHTML=shopSave(menu[id]);animate($('[data-save="'+id+'"]',s.modal?layer:root))}
 }else if('review' in a)launch('review',a.review)
 else if(a.star)$$('[data-star]').forEach(el=>{el.classList.toggle('lit',+el.dataset.star<=+a.star);el.setAttribute('aria-pressed',el===b)})
 else if(a.add){const el=$('[name=tags]');el.value=uniqueTags(el.value+' '+a.add).map(t=>'#'+t).join(' ')}
 else if('remove' in a){draft.photos.splice(+a.remove,1);showPics()}
})
let lastWidth=innerWidth
addEventListener('resize',()=>{if(lastWidth!==innerWidth){lastWidth=innerWidth;content()}})
motion.addEventListener('change',()=>{if(motion.matches)$$('video').forEach(v=>v.pause())})
init()
