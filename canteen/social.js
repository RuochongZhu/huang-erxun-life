const $=(s,root=document)=>root.querySelector(s)
const $$=(s,root=document)=>[...root.querySelectorAll(s)]
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=(key,size=19)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${icons[key]}</svg>`
$$('[data-icon]').forEach(e=>e.outerHTML=icon(e.dataset.icon))
const root=$('#main'),layer=$('#layer'),input=$('#search'),suggest=$('#suggest'),motion=matchMedia('(prefers-reduced-motion:reduce)')
const navigation=[['discover','Compass','发现美食'],['rank','Trophy','口碑榜'],['new','Plus','发帖'],['saved','Bookmark','我的收藏'],['mine','UserRound','我的主页']]
const topics=['本周上新','10元以内','早餐打卡','轻食健身','无辣不欢','赶课吃什么','避雷笔记','肉食快乐','暖胃面食','干饭日常']
const defaults={page:'discover',hall:0,tag:'',query:'',tab:'推荐',price:0,quick:false,spice:'',sort:'score',asc:false,saved:'帖子',mine:'发布',authorId:'',modal:'',id:'',scroll:0,inside:0}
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
 for(const k of ['tag','query','hall','authorId'])if(s[k])q.set(k,s[k])
 return q.size?'#'+q:here()
}
function controlId(el){
 if(!el?.dataset)return ''
 const a=el.dataset
 if(a.post)return [el.className,a.post,!!el.closest('.reverse')].join(':')
 const data=Object.entries(a)
 if(!data.length)return ''
 return [el.id,...data.flat()].join(':')
}
function focusSource(key,scope=s.modal?layer:document){
 if(!key)return
 const found=$$('button',scope).find(el=>controlId(el)===key&&el.offsetWidth&&!el.closest('[inert]'))
 found?.focus({preventScroll:true})
}
function capture(){
 s.source=controlId(document.activeElement)
 s.scroll=window.scrollY
 s.inside=layer.scrollTop||$(".reader",layer)?.scrollTop||0
 if(!s.modal)s.flipIds=$$('.flipped').map(el=>el.closest('article').dataset.note)
 s.moreHits=!!$('.expandHits+div:not([hidden])')
 history.replaceState(s,'',routeURL())
}
function go(delta,replace=false){
 if(delta.modal&&delta.modal===s.modal&&delta.id===s.id&&!replace)return
 if(!replace)capture()
 s={...s,modal:'',id:'',inside:0,source:'',...(delta.modal?{}:{flipIds:[],moreHits:false}),scroll:delta.modal?s.scroll:0,...delta,depth:(s.depth||0)+(replace?0:1)}
 history[replace?'replaceState':'pushState'](s,'',routeURL())
 paint()
}
let returning=false
function back(){
 if(returning)return
 if(s.depth>0){
  returning=true
  history.back()
  setTimeout(()=>returning=false,450)
 }else go({...defaults},true)
}
function page(key){go({...defaults,page:key,hall:s.hall,scroll:0})}
function launch(modal,id='',extra={}){go({modal,id,...extra})}
function init(){
 const hash=location.hash.slice(1),[kind,id]=hash.split('/'),q=new URLSearchParams(hash)
 if(history.state?.page)s={...defaults,...history.state}
 else if((kind==='post'&&(findPost(id)||/^p[0-9a-f]{32}$/.test(id)))||(kind==='shop'&&menu[+id]))s={...s,modal:kind,id}
 else{
  if(['rank','mine','saved'].includes(q.get('page')))s.page=q.get('page')
  s.authorId=q.get('authorId')||'';s.tag=q.get('tag')||'';s.query=q.get('query')||'';s.hall=[1,2,3].includes(+q.get('hall'))?+q.get('hall'):0
 }
 if((s.query||s.tag)&&s.tab==='推荐')s.tab='综合';history.scrollRestoration='manual';history.replaceState(s,'',routeURL());paint()
}
addEventListener('popstate',e=>{
 returning=false
 if(!e.state?.page){s={...defaults};init();return}
 const id=s.modal==='post'&&!e.state.modal?s.id:null
 const from=id&&$('.visual',layer)?.getBoundingClientRect()
 s={...defaults,...e.state}
 paint()
 focusSource(s.source)
 if(from)glide($('[data-note="'+CSS.escape(id)+'"] .front'),from,true)
})
function matching(d,f=s){
 if(!d)return !f.hall&&!f.price&&!f.quick&&!f.spice
 return (!f.hall||f.hall===d.h)&&(!f.price||d.price<=f.price)&&(!f.quick||d.wait<=5)&&(!f.spice||d.tags.includes('不辣')===(f.spice==='不辣'))
}
function norm(x){return String(x).normalize('NFKC').toLowerCase().replace(/[\s#·]/g,'').replace(/第([一二三])食堂/g,'$1食堂').replace(/([123])食堂/g,(_,n)=>places[+n-1]).replace(/0(\d)号/g,'$1号')}
function contains(x,q=s.query){return q.trim().split(/\s+/).every(k=>norm(x).includes(norm(k)))}
const keywords=d=>!d?'':[d.shop,d.name,d.place,d.category,d.tags,...d.items.map(a=>a[0])].join(' ')
function posts(){
 const list=allPosts().filter(p=>{
  const d=menu[p.dish]
  if(s.page==='saved')return db.bookmarks.includes(p.id)
  if(s.page==='mine')return s.mine==='发布'?owned(p)||localPost(p):s.mine==='点赞'?likeState(p)||db.likes.includes(p.id):db.following.includes(who(p))
  if(localPost(p)||p.hidden)return false
  return matching(p.price!=null?{...d,price:p.price,tags:d?.tags||''}:d)&&(!s.tag||p.tags.some(t=>norm(t)===norm(s.tag)))&&
  (s.query.startsWith('#')?p.tags.some(t=>norm(t)===norm(s.query)):contains([p.title,p.body,...p.tags,person(p),p.food||'',keywords(d)].join(' ')))&&
  (s.tab!=='关注'||db.following.includes(who(p)))&&(s.tab!=='视频'||p.clip)
 })
 if(s.page==='saved')list.sort((a,b)=>db.bookmarks.indexOf(a.id)-db.bookmarks.indexOf(b.id))
 if(s.tab==='最新')list.sort((a,b)=>age(a)-age(b))
 if(s.tab==='最热')list.sort((a,b)=>totalLikes(b)-totalLikes(a))
 return list
}
function age(p){return typeof p.time==='number'?p.time:(Date.now()-Date.parse(p.time))/60000}
function tags(p,limit=10){return p.tags.slice(0,limit).map(t=>`<button data-tag="${h(t)}">#${h(t)}</button>`).join('')}
function reaction(p,kind,svg,label,n){
 const on=kind==='likes'?likeState(p):db[kind].includes(p.id)
 return `<button type="button" data-react="${kind}" data-pid="${p.id}" class="${kind}" aria-pressed="${on}" aria-label="${on?'取消':''}${label}">${icon(svg)}<span>${kind==='likes'?totalLikes(p):n+Number(on)}</span></button>`
}
function actions(p){
 return `<div class="actions">${reaction(p,'likes','Heart','点赞',p.likes)}<button type="button" data-chat="${p.id}" aria-label="评论">${icon('MessageCircle')}<span>${thread(p).length}</span></button>${reaction(p,'bookmarks','Bookmark','收藏帖子',p.stars)}</div>`
}
function image(p,eager=true){
 return `<img src="${h(p.img)}" class="dish d${p.dish}" alt="${h(p.food||linked(p)?.name||p.title)}" ${eager?'loading="eager" fetchpriority="high"':'loading="lazy"'}>`
}
const likes=totalLikes
function flipInfo(p){
 const d=menu[p.dish],known=d&&(!p.food||norm(d.name)===norm(p.food)),[kcal,protein,carbs,fat]=known?nutrition(d):[],hot=thread(p).sort((a,b)=>likes(b)-likes(a))[0]
 const price=p.price??(known?d.price:null)
 return `<div class="priceLine"><b>${h(p.food||d?.name||p.title)}</b>${price==null?'':`<strong>¥${price}</strong>`}</div><small>${known?d.tags.split(' ').slice(0,3).join(' · '):h(p.tags.join(' · ')||'同学分享')}</small>
 <em>${icon('Flame',14)} 热评 ${hot?signed(hot)+' · '+likes(hot)+' 赞':''}</em><q>${hot?h(hot.body):'暂无评论，来抢沙发吧'}</q>
 <div class="facts">${known?`<small>每份估算 ${kcal}千卡</small><small class="numbers"><span>蛋白质<span>${protein}g</span></span><span>碳水<span>${carbs}g</span></span><span>脂肪<span>${fat}g</span></span></small>`:'<small>暂无营养数据</small>'}</div>`
}
function fold(on=false){
 return `<span class="foldLabel">${on?'翻回':'翻卡'}</span><svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
 <path d="M3 38L38 3V31Q37 39 28 39H4Z" fill="#fffdf8"/>
 <path d="M1 38C10 36.6 7 22 8 16C9 4 21 9 30 7Q36 6 38 2Q32 14 19 26Q9 36 1 38" fill="#ffefc9" stroke="#97623a" stroke-width="1.1"/>
 <path d="M7 35Q22 26 33 11M9 33L27 20M31 10Q10 6 10 19" stroke="#dbab65" stroke-opacity=".75" fill="none" stroke-width=".85" stroke-linecap="round"/>
 <path d="M10 29Q13 25 13 19Q13 12 25 12" fill="none" stroke="#d6b77c" stroke-width="1.1" stroke-linecap="round"/>
 <path d="M16 23Q18 17 24 17M20 15L25 17L23 21" fill="none" stroke="#704322" stroke-linecap="round" stroke-width="1.65"/></svg>`
}
function tile(p,priority){
 const badge=postLabel(p)
 const pics=p.photos?.length>1?`<span class="slides miniSlides">${p.photos.map((src,i)=>`<img class="dish" src="${h(src)}" alt="${h(p.title)}" ${i===0&&priority?'loading="eager" fetchpriority="high"':'loading="lazy"'}>`).join('')}</span>`:image(p,priority)
 return `<article class="tile" data-note="${p.id}"><div class="frame" style="--ratio:${p.ratio}"><button class="front" data-post="${p.id}" aria-label="打开帖子 ${h(p.title)}">${pics}${p.clip||p.photos?.length>1?`<span class="playIcon">${icon(p.clip?'Play':'Images',16)}</span>`:''}</button>
 <div class="reverse" inert><div>${flipInfo(p)}</div><button data-post="${p.id}">看帖子 ${icon('ArrowRight',14)}</button></div>
 <button data-flip aria-pressed="false" aria-label="翻卡查看热评与营养">${fold()}</button></div>
 <div class="caption"><button data-post="${p.id}"><h3>${h(p.title)}</h3></button><div class="byline"><div class="peerLine">${authorButton(p,22)}${badge?`<small>${badge}</small>`:''}</div>${actions(p)}</div></div></article>`
}
function masonry(list){
 const w=root.clientWidth,cols=w>=918?4:w>=660?3:2
 const buckets=Array.from({length:cols},()=>[]),heights=buckets.map(()=>0)
 for(const p of list){
  let j=heights.indexOf(Math.min(...heights));buckets[j].push(tile(p,buckets[j].length<2));heights[j]+=Math.max(p.ratio*(w/cols-16),w/cols<210?188:215)+96+(p.title.length>Math.floor(w/cols/16)?22:0)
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
 const primary=rank?s.sort:'price'
 const values={
  score:[score(d),'分'],
  price:['¥'+d.price,'/人'],
  wait:[d.wait,'分钟'],
  count:[count(d),papers(d).length?'条点评':'条示例']
 }
 function number(key){
  const [n,unit]=values[key],main=key===primary
  return `<span class="${main?'metric':'measure'}" data-key="${key}">${key==='score'&&!main?icon('Star',13):''}<span class="${key}">${n}</span><small>${unit}</small></span>`
 }
 return `<article class="shopRow" data-window="${d.id}"><button data-shop="${d.id}" class="shopLink">
 <img src="${media(d.id)}" class="dish d${d.id}" alt="">
 ${rank?`<b class="index ${rank<=3?'top':''}">${rank}</b>`:''}
 <div class="shopInfo"><h3>${d.shop}</h3><div class="signature">${d.name}</div>${locationLabel(d)}</div>
 <div class="metas">${Object.keys(values).filter(k=>k!==primary).map(number).join('')}</div>
 ${number(primary)}</button>${shopSave(d)}</article>`
}
function tabs(k,a){
 return `<div class="tabs">${a.map(t=>`<button data-tab="${k}" data-value="${t}" aria-pressed="${s[k]===t}">${t}</button>`).join('')}</div>`
}
function blank(label,button='回到发现',action='data-page="discover"'){
 return `<div class="empty"><i class="mascot"></i><h3>${label}</h3><button class="primary" ${action}>${button}</button></div>`
}
function filters(){
 const n=Number(!!s.price)+Number(!!s.spice)+Number(s.quick)
 return `<button class="filter ${n?'chosen':''}" data-modal="filter" aria-label="筛选">${icon('SlidersHorizontal',18)}<span>筛选</span>${n?' · '+n:''}</button>`
}
function topicPicker(){
 const list=allPosts().filter(p=>!localPost(p)&&!p.hidden)
 const keys=new Set([...remote.posts.filter(p=>!p.hidden).flatMap(p=>p.tags),...topics,...seeded.flatMap(p=>p.tags)])
 const chips=[...keys].map(t=>`<button data-tag="${h(t)}" aria-pressed="${s.tag===t}"><span>#</span>${h(t)} <small>${list.filter(p=>p.tags.includes(t)).length}</small></button>`).join('')
 return heading('同学在聊')+`<div class="topicList"><button data-tag="" aria-pressed="${!s.tag}">全部话题</button>${chips}</div>`
}
function discover(){
 const list=posts(),search=!!s.query
 const hits=search&&!s.query.startsWith('#')?menu.filter(d=>matching(d)&&contains(keywords(d))).sort((a,b)=>+score(b)-score(a)):[]
 const empty=list.length?'':s.price||s.quick||s.spice?blank('没有符合筛选的帖子','清空筛选','data-reset'):s.hall?blank('这个食堂暂无匹配','查看全校','data-everywhere'):s.tab==='关注'&&!db.following.length?blank('还没关注同学','看看推荐','data-clear'):blank('没找到相关帖子','回到发现','data-clear')
 const head=search||s.tag?`<div class="row qtitle"><button data-clear aria-label="退出搜索">${icon('ArrowLeft')}</button><h2>${s.tag?'#'+h(s.tag):hits.length?'相关窗口':'相关帖子'}</h2><small>${hits.length||list.length}</small></div>`:''
 const shops=hits.length?`<section class="matches">${hits.slice(0,2).map(d=>shopCard(d)).join('')+(hits.length>2?'<button class="expandHits" data-hits>查看其余 '+(hits.length-2)+' 个窗口</button><div hidden>'+hits.slice(2).map(d=>shopCard(d)).join('')+'</div>':'')}</section>`:''
 const bar=`<div class="row feedBar">${tabs('tab',search||s.tag?['综合','最新','最热','视频']:['推荐','最新','关注','视频'])}<div class="feedTools"><button data-modal="topics" aria-label="展开话题">${icon('Hash',18)}<span>话题</span></button>${filters()}</div></div>`
 return head+shops+(hits.length?`<div class="matchTitle">相关帖子 <small>${list.length}</small></div>`:'')+bar+activeFilters()+
 (list.length?masonry(list):empty)
}
function activeFilters(){
 const applied=[s.price&&['price','≤ ¥'+s.price],s.quick&&['quick','5 分钟内'],s.spice&&['spice',s.spice==='辣'?'吃辣':s.spice]].filter(Boolean)
 return !applied.length?'':`<div class="applied">${applied.map(([key,title])=>`<button data-without="${key}" aria-label="移除${title}">${title} ${icon('X',13)}</button>`).join('')}</div>`
}
function ranking(){
 const list=menu.filter(d=>matching(d)),order={score:d=>+score(d),price:d=>d.price,wait:d=>d.wait,count:d=>count(d)}
 list.sort((a,b)=>(order[s.sort](a)-order[s.sort](b)||count(a)-count(b))*(s.asc?1:-1))
 return `<div class="rankPanel"><div class="row rankTools"><div class="sorts">${Object.entries({score:'评分',price:'人均',wait:'等餐',count:'点评数'}).map(([k,t])=>`<button data-sort="${k}" aria-label="${t}${s.sort===k?(s.asc?'从低到高':'从高到低'):'排序'}" data-order="${s.asc?'asc':'desc'}" aria-pressed="${s.sort===k}">${t}${icon(s.sort===k?'ArrowDown':'ChevronsUpDown',16)}</button>`).join('')}</div>${filters()}</div>${activeFilters()}<p class="explain sr">${list.length} 个窗口 · ${({score:'评分',price:'人均价格',wait:'等餐时间',count:'点评数'})[s.sort]}从${s.asc?'低到高':'高到低'}</p>${list.length?list.map((d,i)=>shopCard(d,i+1)).join(''):blank('没有匹配的窗口','清空筛选','data-reset')}</div>`
}
function personal(){
 const mine=s.page==='mine',windowList=!mine&&s.saved==='窗口'
 const list=windowList?state.saved.map(i=>menu[i]).filter(Boolean):posts()
 return `${mine?`<div class="profile">${avatar(portrait({author:remote.me,who:16}),60)}<div><h2>${h(myName())} <button data-modal="nickname" aria-label="修改昵称">${icon('Pencil',16)}</button></h2><p>${remote.posts.filter(owned).length} 篇公开 · ${db.following.length} 位关注</p><small>公开身份仅由此浏览器管理，请勿清除站点数据。</small></div></div>`:''}<div class="row personal">${mine?tabs('mine',['发布','点赞','关注','点评']):tabs('saved',['帖子','窗口'])}</div>`+
 (mine&&s.mine==='点评'?(remote.reviews.filter(owned).map(r=>`<button data-shop="${r.dish}" class="myReview"><b>${menu[r.dish].shop} · ${r.stars} 星 · 公开</b><p>${h(r.body)}</p></button>`).join('')+Object.keys(state.reviews).map(id=>`<button data-shop="${id}" class="myReview"><b>${menu[id].shop} · ${state.reviews[id].stars} 星 · 仅本机</b><p>${h(state.reviews[id].text)}</p></button>`).join('')||blank('还没有点评','去口碑榜','data-page="rank"')):list.length?(windowList?list.map(d=>shopCard(d)).join(''):masonry(list)):mine&&s.mine==='发布'?blank('还没晒过今天的饭','发布第一篇','data-compose'):blank(mine?'这里暂时没有帖子':'还没收藏'+s.saved))
}
const heading=(t,action='')=>`<div class="dialogHead"><h2>${t}</h2>${action}<button data-back aria-label="关闭">${icon('X',22)}</button></div>`

function picture(p){
 if(p.clip)return `<video controls muted playsinline preload="metadata" ${motion.matches||navigator.connection?.saveData?'':'autoplay loop'} poster="${p.img}" src="dining/${p.clip}.mp4"></video>`
 if(!p.photos?.length)return image(p)
 return `<div class="slides">${p.photos.map(src=>`<img class="dish" alt="帖子照片" src="${h(src)}">`).join('')}</div>${p.photos.length>1?`<button data-slide="-1" aria-label="上一张">${icon('ChevronLeft')}</button><button data-slide="1" aria-label="下一张">${icon('ChevronRight')}</button>`:''}`
}
function comments(p){
 const rows=thread(p)
 function item(c){
  const author=signed(c)
  return `<div class="comment" data-comment="${c.id}">${avatar(portrait(c),c.parent?25:32)}<div><b>${author}${who(c)===who(p)?' · 作者':''}</b><p>${c.to?'回复 '+h(c.to)+'：':''}${h(c.body)}</p><small>${ago(c.time)} ${c.who===16?' · 仅本机':''} ${moreActions(c,'comments')} <button data-reply="${c.id}">回复</button></small></div><button data-heart="${c.id}" aria-pressed="${likeState(c)}" aria-label="赞评论">${icon('Heart',16)} ${likes(c)}</button></div>`
 }
 return `<h4>共 ${rows.length} 条评论</h4>`+(rows.filter(c=>!c.parent).map(c=>item(c)+'<div class="replies">'+rows.filter(r=>r.parent===c.id).map(item).join('')+'</div>').join('')||'<p class="hint">还没人评论，来聊聊这顿饭吧。</p>')
}
function postView(p){
 const d=menu[p.dish]
 return `<button class="over" data-back aria-label="关闭">${icon('X',21)}</button><div class="viewer"><div class="visual" style="--height:${Math.round(100*p.ratio)}vw">${picture(p)}</div><div class="side">
 <div class="author">${authorButton(p,38)}${follows(p)}${localPost(p)?'':`<button data-share="${p.id}" aria-label="分享帖子" title="分享帖子">${icon('Share2')}</button>`}</div>
 <div class="reader"><h2>${h(p.title)}</h2><p>${h(p.body)}</p><div class="postTags">${tags(p)}</div>
 <div class="postInfo"><small>${ago(p.time)} · ${postLabel(p)||'公开分享'}</small>${moreActions(p,'posts')}</div>
 ${p.food||p.price?`<p class="foodNote">${icon('Utensils',16)} ${h(p.food||'这一餐')} ${p.price?'¥'+p.price:''}</p>`:''}
 ${d?`<button class="placeLink" data-shop="${d.id}"><img src="${media(d.id)}" alt=""><div><b>${d.shop} · ¥${d.price}/人</b>${locationLabel(d)}</div>${icon('ChevronRight')}</button>`:''}
 <section id="discussion">${comments(p)}</section></div>
 <form class="response" id="commentForm"><div hidden id="replyHint"></div><div class="row"><input id="commentText" placeholder="${localPost(p)?'仅本机评论':'公开评论…'}" aria-label="评论内容" maxlength="280" required><button class="send" aria-label="${localPost(p)?'发送本地评论':'发送公开评论'}">${icon('Send')}</button>${actions(p)}</div></form></div></div>`
}
function reviewBlock(person,stars,text){
 return `<div class="review"><b>${person} · ${stars} 星</b><p>${h(text)}</p></div>`
}
function shopView(d,lucky=false){
 const own=myReview(d),related=allPosts().filter(p=>p.dish===d.id&&!p.hidden&&!localPost(p)),video=related.find(p=>p.clip)
 const jump=related.length?`<button data-related aria-controls="related">同学帖 ${related.length} ${icon('ArrowDown',16)}</button>`:'<small class="noRelated">暂无同学帖</small>'
 return heading(lucky?'今天吃什么？':'窗口详情',jump)+`<div class="reader shopBody">${lucky?mealSlip(d):`<div class="shopCover">${video?picture(video):`<img class="dish" src="${media(d.id)}" alt="${d.name}">`}</div>
 <div class="row"><h2>${d.shop}</h2>${shopSave(d)}</div><div class="metas">${stars(d)}<span>${count(d)} 条${papers(d).length?'点评':'示例'}</span>¥${d.price}/人 · 约 ${d.wait} 分钟</div>
 ${locationLabel(d)}<div class="place">${icon('Clock',15)}${d.hours}</div>`}
 <p>${d.desc}</p><div class="tip">${tips[d.id]}</div>
 <h3>菜单</h3>${d.items.map(([name,price])=>`<div class="row menuLine">${name}<b>¥${price}</b></div>`).join('')}
 ${related.length?`<h3 id="related" tabindex="-1">相关帖子 <small>${related.length} 篇</small></h3>`:''}
 ${related.map(p=>`<button class="placeLink" data-post="${p.id}"><img src="${h(p.img)}" alt=""><div><b>${h(p.title)}</b><small>${signed(p)} · ${thread(p).length} 条评论</small></div>${icon('ChevronRight')}</button>`).join('')}
 <div class="row"><h3>精选点评</h3><button data-review="${d.id}">${icon('PencilLine',16)} ${own?'修改点评':'写点评'}</button></div>
 ${remote.reviews.filter(r=>r.dish===d.id).map(r=>reviewBlock(signed(r),r.stars,r.body)+moreActions(r,'reviews')).join('')}
 ${state.reviews[d.id]?reviewBlock('我 · 仅本机',state.reviews[d.id].stars,state.reviews[d.id].text):''}
 <small>以下为示例点评</small>${reviewBlock(people[d.id],d.rating<4?4:5,d.good)}${reviewBlock(people[(d.id+5)%16],d.rating<4?2:4,d.bad)}</div>`
}
function relatedPosition(group){
 const y=group.getBoundingClientRect().top-layer.getBoundingClientRect().top+layer.scrollTop
 return Math.min(layer.scrollHeight-layer.clientHeight,y-$('.dialogHead',layer).offsetHeight-12)
}
layer.addEventListener('scroll',()=>{
 const button=$('[data-related]',layer)
 if(!button)return
 const group=$('#related',layer)
 const reading=layer.scrollTop>0&&layer.scrollTop>=relatedPosition(group)-4
 if(button.classList.contains('atNotes')===reading)return
 button.classList.toggle('atNotes',reading)
 button.firstChild.textContent=reading?'回顶部 ':'同学帖 '+$$('.shopBody [data-post]',layer).length+' '
},{passive:true})
function reviewForm(d){
 const own=myReview(d)
 return heading(own?'修改点评':'写点评')+`<form class="fields" id="reviewForm"><h3>${d.shop} · ${d.name}</h3><div class="stars">${[1,2,3,4,5].map(v=>`<button type="button" data-star="${v}" class="${v<=own?.stars?'lit':''}" aria-pressed="${v===own?.stars}" aria-label="${v} 星">${icon('Star',30)}</button>`).join('')}</div>
 <label>你的感受<textarea name="words" maxlength="200" placeholder="口味、份量、排队时间怎么样？" required>${h(own?.body)}</textarea></label><small>以「${h(myName())}」公开，计入评分</small><button class="primary">公开点评</button></form>`
}
function mealSlip(d){
 const number=String((s.drawn||[]).length||1).padStart(2,'0')
 const blossom=`<svg aria-hidden="true" viewBox="0 0 32 32" class="flower" fill="none" stroke="currentColor" stroke-width="1.1">${[0,45,90,135,180,225,270,315].map(angle=>`<path transform="rotate(${angle} 16 16)" d="M16 11Q10 7 16 1Q22 7 16 11Z"/>`).join('')}<circle cx="16" cy="16" r="3"/><path d="M14 16h4M16 14v4"/></svg>`
 return `<div class="slipDeck" data-hall-ink="${d.h}">
  <section class="mealTicket" data-ticket="${d.id}" aria-label="抽到的餐点" aria-live="polite" aria-atomic="true">
   <div class="ticketFace">
    <div class="ticketHead">${blossom}<span>饭 搭 子</span><b>校园饭签</b><small>第 ${number} 签</small>${blossom}</div>
    <div class="shopCover"><img class="dish d${d.id}" src="${media(d.id)}" fetchpriority="high" alt="${d.name}" draggable="false">
     <div class="stamp" aria-hidden="true"><svg viewBox="0 0 76 76" fill="none" stroke="currentColor" stroke-linecap="round">
      <path d="M66 20A33 33 0 1 1 55 9M57 10L62 14M65 18L63 15M5 32Q-1 56 26 69M37 4Q22 4 15 14" stroke-width="2.4"/>
      <circle cx="38" cy="38" r="29" stroke-dasharray="4 1 1 1 3 2"/>
      <path d="M20 49Q38 53 55 49M24 53L52 52M31 21L33 25M39 18V24M46 21L44 25M36 58L38 57L40 59" stroke-width="2"/>
     </svg>开饭</div>
    </div>
    <div class="luckyTitle"><i class="mascot" aria-hidden="true"></i><h2>${d.name}</h2><b class="ticketPrice">¥${d.price}</b></div>
    <div class="ticketStub"><div><b>${d.shop}</b>${locationLabel(d)}</div><span class="ticketWait">${icon('Clock',16)}约 ${d.wait} 分钟</span></div>
   </div>
  </section>
 </div>
 <div class="ticketFoot"><span>${icon('ArrowLeft',15)} 左右滑 ${icon('ArrowRight',15)}</span><button class="primary" data-again>${icon('Shuffle',17)} 换一道</button>${shopSave(d)}</div>
 <div class="ticketNote">${stars(d)}<span>${count(d)} 条${papers(d).length?'点评':'示例'}</span><span>${icon('Clock',15)} ${d.hours}</span></div>`
}
function drawPool(){
 let pool=menu.filter(d=>matching(d))
 if(s.page==='discover'&&(s.tag||s.query)){
  const matches=new Set(posts().map(p=>p.dish))
  pool=pool.filter(d=>matches.has(d.id)||s.query&&!s.query.startsWith('#')&&contains(keywords(d)))
 }
 return pool
}
function draw(again=false,direction=1){
 if(again&&(s.modal!=='draw'||!layer.open||returning))return false
 const all=drawPool()
 if(!all.length){toast('没有符合条件的菜，试试放宽筛选');return false}
 let drawn=again?(s.drawn||[+s.id]).filter(id=>all.some(d=>d.id===id)):[]
 let pool=all.filter(d=>!drawn.includes(d.id))
 if(!pool.length){
  pool=all.filter(d=>d.id!==+s.id)
  drawn=[]
 }
 if(!pool.length){toast('符合条件的只有这一道哦');return false}
 const id=pool[Math.floor(Math.random()*pool.length)].id
 const old=again?controlId(document.activeElement):''
 go({modal:'draw',id,drawn:[...drawn,id]},again)
 const ticket=$('.mealTicket',layer)
 if(again&&old)focusSource(old)
 if(!layer.contains(document.activeElement))$('[data-again]',layer).focus({preventScroll:true})
 if(!motion.matches){
  ticket.animate([
   {transform:again?`translateX(${direction*-23}%) rotate(${direction*-7}deg) scale(.93)`:'translateY(-12%) rotateX(14deg) rotate(-6deg) scale(.86)',opacity:.28},
   {transform:'translateY(1.5%) rotate(1.2deg) scale(1.01)',opacity:1,offset:.72},
   {transform:'none'}
  ],{duration:again?360:450,easing:'cubic-bezier(.17,.8,.23,1)'})
 }
 return true
}
let pull=null
layer.addEventListener('pointerdown',e=>{
 const ticket=e.target.closest('.mealTicket')
 if(!ticket||!e.isPrimary||e.button!==0)return
 ticket.getAnimations().forEach(a=>a.cancel())
 pull={ticket,id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,width:ticket.offsetWidth}
 ticket.setPointerCapture(e.pointerId)
})
layer.addEventListener('pointermove',e=>{
 if(!pull||e.pointerId!==pull.id)return
 const {ticket,x,y,width}=pull
 const dx=e.clientX-x,dy=e.clientY-y
 if(!pull.active){
  if(Math.abs(dy)>7&&Math.abs(dy)>Math.abs(dx)){pull=null;return}
  if(Math.abs(dx)<7)return
  pull.active=true
  ticket.classList.add('pulling')
 }
 if(motion.matches)return
 const ratio=Math.max(-1,Math.min(1,dx/width))
 ticket.style.transform=`translateX(${dx*.82}px) rotateY(${ratio*19}deg) rotateZ(${ratio*13}deg) translateY(${Math.min(18,Math.abs(dy)*.1)}px)`
 ticket.style.setProperty('--glow',Math.round(50+ratio*72)+'%')
})
function letGo(e,cancelled=false){
 if(!pull||pull.id!==e.pointerId)return
 const {ticket,x,active,time,width}=pull
 pull=null
 if(!active||!ticket.isConnected)return
 const dx=e.clientX-x,sign=dx<0?-1:1
 const distance=Math.abs(dx),speed=distance/Math.max(30,e.timeStamp-time)
 const change=!cancelled&&(distance>Math.min(86,width*.21)||(distance>38&&speed>.6))
 const at=ticket.style.transform
 ticket.classList.remove('pulling')
 ticket.style.removeProperty('transform')
 ticket.style.removeProperty('--glow')
 if(change&&drawPool().length>1){
  if(motion.matches){draw(true,sign);return}
  const toss=ticket.animate([{transform:at},{transform:`translateX(${sign*110}%) rotate(${sign*19}deg)`,opacity:0}],{duration:150,easing:'ease-in',fill:'forwards'})
  toss.onfinish=()=>{if(ticket.isConnected&&layer.open){if(!draw(true,sign))toss.cancel()}}
  return
 }
 if(change)draw(true,sign)
 if(!motion.matches&&at)ticket.animate([{transform:at},{transform:`translateX(${-sign*4}px) rotate(${-sign*.8}deg)`,offset:.7},{transform:'none'}],{duration:300,easing:'cubic-bezier(.2,.8,.3,1)'})
}
layer.addEventListener('pointerup',e=>letGo(e))
for(const type of ['pointercancel','lostpointercapture'])layer.addEventListener(type,e=>letGo(e,true))
layer.addEventListener('keydown',e=>{
 if(s.modal!=='draw'||e.altKey||e.metaKey||e.ctrlKey||!['ArrowLeft','ArrowRight'].includes(e.key))return
 e.preventDefault()
 if(!e.repeat)draw(true,e.key==='ArrowLeft'?-1:1)
})
function options(k,values){
 return `<div class="choices">${Object.entries(values).map(([v,t])=>`<label><input type="radio" name="${k}" value="${v}" ${String(s[k])===v?'checked':''}><span>${t}</span></label>`).join('')}</div>`
}
function filterForm(){
 return heading('筛选')+`<form class="fields" id="filterForm"><b>人均预算</b>${options('price',{0:'不限',10:'10 元以内',15:'15 元以内'})}<b>口味</b>${options('spice',{'':'不限','不辣':'不辣','辣':'吃辣'})}<b>出餐时间</b>${options('quick',{false:'不限',true:'5 分钟内'})}<div class="row"><button type="button" data-reset-filter>重置</button><button class="primary">确定</button></div></form>`
}
function compose(){
 draft={photos:[]}
 return heading('发布帖子')+`<form class="fields" id="publisher">
 <div class="photoInput"><div id="pics"></div><label class="upload">${icon('ImagePlus',26)}<span>添加餐照</span><small>1–4 张</small><input type="file" id="upload" multiple accept="image/*"></label></div>
 <label><span class="sr">标题</span><input name="title" placeholder="给这顿饭起个标题" required maxlength="48"></label>
 <label><span class="sr">正文</span><textarea name="body" placeholder="哪一口最难忘？" required maxlength="1200"></textarea></label>
 <label><span class="sr">话题</span><input name="tags" placeholder="# 话题，空格分隔" maxlength="120"></label>
 <div class="postTags">${topics.slice(0,3).map(t=>`<button type="button" data-add="${t}">#${t}</button>`).join('')}</div>
 <label><span class="sr">关联窗口</span><select name="dish"><option value="">关联窗口（选填）</option>${menu.map(d=>`<option value="${d.id}">${d.shop} · ${d.name} · ${d.place}</option>`).join('')}</select></label>
 <div class="pair"><label><span class="sr">菜名</span><input name="food" maxlength="32" placeholder="菜名（选填）"></label><label><span class="sr">价格</span><input name="price" type="number" inputmode="decimal" step="0.01" min="0.01" max="999" placeholder="价格 ¥（选填）"></label></div>
 <label class="identity">${avatar(portrait({author:remote.me,who:16}),26)}<span>昵称</span><input name="name" required maxlength="16" value="${h(myName())}"></label>
 <div class="publishDock"><p class="hint">所有人可见 · 仅此浏览器可删除<br>请避开人脸与个人信息</p><button class="primary">公开发布</button></div></form>`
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
   let image=canvas.toDataURL('image/jpeg',.78)
   if(image.length>890000)image=canvas.toDataURL('image/jpeg',.57)
   if(image.length>890000){toast('照片过大，请另选');continue}
   current.photos.push(image)
   if(current===draft&&$('#pics'))showPics()
  }
 }catch{toast('无法读取这张照片，请尝试 JPG 或 PNG')}finally{current.busy=false}
}
function uniqueTags(x){return [...new Set(x.split(/[\s#＃,，、]+/).filter(Boolean))]}
async function publish(f){
 if(draft.busy)return toast('正在处理照片，请稍候')
 const title=f.get('title').trim(),body=f.get('body').trim(),dish=f.get('dish')===''?null:+f.get('dish')
 if(!title||!body)return toast('请补充标题和正文')
 const inline=(title+' '+body).match(/[#＃][\p{L}\p{N}_-]+/gu)||[]
 const tags=uniqueTags(f.get('tags')+' '+inline.join(' '))
 if(tags.length>10||tags.some(t=>t.length>24))return toast('最多 10 个话题，每个不超过 24 字')
 const name=f.get('name').trim()
 if(!draft.photos.length||!name)return toast('添加自己的照片和昵称后再发布')
 const current=draft
 const result=await write('posts',{name,title,body,tags,dish,food:f.get('food').trim(),price:f.get('price'),photos:current.photos})
 if(!result)return
 db.nickname=name;commit()
 if(draft===current&&s.modal==='compose'){
  draft=null;go({...defaults,id:result.id,modal:'post'},true)
 }
 toast(connection==='ready'?'已公开发布':'已提交，请刷新查看')
}
function overlay(){
 const d=menu[s.id],p=findPost(s.id)
 switch(s.modal){
  case 'post':return p?postView(p):heading(connection==='loading'?'正在加载…':connection==='offline'?'社区未连接':'帖子已删除或不可见')+statusLine()
  case 'nickname':return heading('修改昵称')+`<form class="fields" id="nameForm"><label>之后的帖子、评论与点评使用这个名字<input name="name" maxlength="16" required value="${h(myName())}"></label><button class="primary">保存</button></form>`
  case 'shop':case 'draw':return d?shopView(d,s.modal==='draw'):heading('找不到该窗口')
  case 'review':return reviewForm(d)
  case 'compose':return compose()
  case 'topics':return topicPicker()
  case 'filter':return filterForm()
  case 'hall':return heading('选择食堂')+`<div class="fields"><p class="hint">用于发现和口碑榜</p>${['全部食堂',...places].map((t,i)=>`<button data-hall="${i}" class="row" aria-pressed="${s.hall===i}">${t}${s.hall===i?icon('Check'):''}</button>`).join('')}</div>`
  case 'credits':
   fetch('dining/credits.json').then(r=>r.json()).then(data=>{
    if($('#credits'))$('#credits').innerHTML=data.items.map(({id,url})=>`<a href="${h(url)}" target="_blank" rel="noopener">${menu[id]?.name||menu[seeded.find(p=>p.img===media(id))?.dish]?.name||'补充照片'} · ${clips[id]?'视频':'照片'} ↗</a>`).join('')
   }).catch(()=>toast('暂时无法获取来源'))
   return heading('影像来源')+'<div class="fields"><p>成品照片和短片来自 Pexels，用作菜品示意。窗口与带示例标识的帖子为演示数据，公开图文由用户上传，营养为每份估算。饭团使用 Sculta 建模。</p><div id="credits">读取中…</div></div>'
 }
}
function showFace(b,on,moving=false){
  const frame=b.closest('.frame')
  frame.classList.toggle('flipped',on)
  if(moving&&!motion.matches){
   frame.classList.add('turning')
   clearTimeout(frame.lightTimer)
   frame.lightTimer=setTimeout(()=>frame.classList.remove('turning'),470)
  }
  $('.front',frame).inert=on;$('.reverse',frame).inert=!on
  b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'翻回照片':'翻卡查看热评与营养')
  b.innerHTML=fold(on)
}
function content(keepFocus=true){
 const active=keepFocus&&root.contains(document.activeElement)?document.activeElement:null
 const note=active?.closest('.tile')?.dataset.note
 const key=controlId(active)
 root.innerHTML=statusLine()+(s.authorId?showProfile(s.authorId):s.page==='discover'?discover():s.page==='rank'?ranking():personal())

 if(s.moreHits)$('[data-hits]')?.click()
 for(const el of $$('.tile'))if(s.flipIds?.includes(el.dataset.note))showFace($('[data-flip]',el),true)
 if(key){
  const scope=note?$('.tile[data-note="'+CSS.escape(note)+'"]',root):root
  if(scope)focusSource(key,scope)
 }
}
function paint(){

 reply=null;suggest.hidden=true;window.onresize=null
 const home=s.page==='discover'
 $('.workspace').dataset.page=s.page
 $('#nav').innerHTML=navigation.map(([k,i,t])=>`<button ${k==='new'?"data-compose aria-label='发布帖子'":`data-page="${k}"`} aria-current="${s.page===k?'page':'false'}">${icon(i,22)}${t}</button>`).join('')
 $('#loc').innerHTML=icon('MapPin',18)+(places[s.hall-1]||'全校')+icon('ChevronDown',15)
 $('#loc').hidden=!home&&s.page!=='rank'
 $('.sectionTitle').hidden=home;$('.searchArea').hidden=!home
 $('.sectionTitle').textContent=navigation.find(([k])=>k===s.page)[2]
 input.value=s.query
 if($('#toast')?.parentElement===layer)document.body.append($('#toast'))
 if(layer.open&&!s.modal)layer.close()
 if(!s.modal||!root.childElementCount||layer.open&&s.modal!=='draw')content(false)
 if(s.modal){
  layer.className=s.modal;layer.innerHTML=overlay()
  layer.setAttribute('aria-label',$('h2',layer)?.textContent||'详情')
  if(!layer.open)layer.showModal()
  if(s.modal==='post')fitMedia()
  layer.scrollTop=0
  const area=$('.reader',layer)||layer
  if(['shop','draw'].includes(s.modal)||s.modal==='post'&&matchMedia('(max-width:760px)').matches)layer.scrollTop=s.inside
  else area.scrollTop=s.inside
 }
 window.scrollTo(0,s.scroll)
}
function fitMedia(){
 const frame=$('.visual',layer)
 if(!frame)return
 const slides=$('.slides',frame)
 const media=$$('img,video',frame)
 let current
 function resize(){
  if(!frame.isConnected)return
  const i=slides?Math.round(slides.scrollLeft/Math.max(1,slides.clientWidth)):0
  const el=media[i]
  if(!el)return
  const w=el.naturalWidth||el.videoWidth,h=el.naturalHeight||el.videoHeight
  if(w&&h){
   frame.style.setProperty('--height',frame.clientWidth*h/w+'px')
   frame.parentElement.style.setProperty('--desktop-height',Math.max(500,frame.clientWidth*h/w)+'px')
  }
  if(current!==el){
   current=el
   frame.style.setProperty('--blur-image','url("'+(el.poster||el.src)+'")')
  }
 }
 media.forEach(el=>{el.addEventListener('load',resize);el.addEventListener('loadedmetadata',resize)})
 slides?.addEventListener('scroll',resize,{passive:true})
 window.onresize=resize
 resize()
}

function query(q){
 q=q.trim()
 if(q){
  db.history=[q,...db.history.filter(v=>v!==q)].slice(0,7);commit()
 }
 input.blur()
 go({...defaults,hall:s.hall,price:s.price,spice:s.spice,quick:s.quick,query:q,tab:q?'综合':'推荐'})
}
function suggestions(){
 const q=input.value.trim()
 const matches=q?menu.filter(d=>matching(d)&&contains(keywords(d),q)).slice(0,5).map(d=>d.shop):[]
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
 hint.innerHTML=reply?`回复 ${signed(reply)} <button type="button" data-unreply aria-label="取消回复">${icon('X',15)}</button>`:''
 $('#commentText').focus()
}
async function comment(){
 const el=$('#commentText'),body=el.value.trim(),p=findPost(s.id)
 if(!body)return toast('请先输入评论')
 let id
 if(localPost(p)){
  const c={id:uid(),body,who:16,parent:reply?.id,to:reply&&person(reply),likes:0,time:new Date().toISOString()}
  const list=db.comments[p.id]??=[]
  list.push(c);id=c.id
  if(!commit()){list.pop();return}
 }else{
  if(reply?.who===16)return toast('旧评论仅本机可见，无法公开回复')
  const result=await write('comments',{post:p.id,name:myName(),body,parent:reply?.id})
  if(!result)return
  id=result.id
 }
 if(!el.isConnected)return
 $('#discussion').innerHTML=comments(p)
 el.value='';reply=null;$('#replyHint').hidden=true
 $('[data-chat] span',layer).textContent=thread(p).length
 $('[data-comment="'+id+'"]')?.scrollIntoView({block:'center'})
}
async function reviewSubmit(f){
 const stars=+$('[data-star][aria-pressed=true]')?.dataset.star,body=f.get('words').trim()
 if(!stars||!body)return toast(!stars?'请先点亮星星评分':'请写下感受')
 if(await write('reviews',{dish:+s.id,stars,body,name:myName()})&&s.modal==='review'){back();toast('已公开点评')}
}
async function submitOnce(form,fn){
 if(form.dataset.busy)return
 const btn=$('.primary,.send',form)
 form.dataset.busy='1'
 if(btn)btn.disabled=true
 try{await fn()}finally{delete form.dataset.busy;if(btn)btn.disabled=false}
}
document.addEventListener('submit',e=>{
 e.preventDefault()
 const form=e.target,f=new FormData(form)
 switch(form.id){
  case 'form':query(input.value);break
  case 'nameForm':if(f.get('name').trim()){db.nickname=f.get('name').trim();if(commit())back()}break
  case 'commentForm':submitOnce(form,comment);break
  case 'publisher':submitOnce(form,()=>publish(f));break
  case 'reviewForm':submitOnce(form,()=>reviewSubmit(f));break
  case 'filterForm':go({price:+f.get('price'),spice:f.get('spice'),quick:f.get('quick')==='true'},true);break
 }
})
document.addEventListener('change',e=>{if(e.target.id==='upload'){upload([...e.target.files]);e.target.value=''}})
// Move only the selected photograph; the scroll position and hit targets stay stable.
function glide(el,origin,returning=false){
 if(!el||!origin||motion.matches||el.closest('.flipped')||origin.bottom<0||origin.top>innerHeight)return
 const target=el.getBoundingClientRect()
 if(!target.width||!target.height||!origin.width||!origin.height)return
 const x=origin.left+origin.width/2-target.left-target.width/2
 const y=origin.top+origin.height/2-target.top-target.height/2
 const scale=returning?Math.min(1.08,origin.width/target.width):origin.width/target.width
 const drift=returning?Math.min(.15,18/Math.max(Math.abs(x),Math.abs(y))):1
 el.animate([{transform:`translate(${x*drift}px,${y*drift}px) scale(${scale})`,borderRadius:'16px',opacity:returning?.42:1},{transform:'none',borderRadius:returning?'13px':'0',opacity:1}],{duration:returning?225:295,easing:'cubic-bezier(.18,.8,.25,1)'})
}
// Only show these flourishes after a successful action.
function pencilFeedback(el,kind){
 if(!el?.isConnected||motion.matches)return
 const r=($('svg',el)||el).getBoundingClientRect()
 if(!r.width||r.top>innerHeight||r.bottom<0)return
 const x=r.left+r.width/2,y=r.top+r.height/2
 const dest=!s.modal&&kind==='bookmarks'?$('nav [data-page="saved"] svg'):null
 const paper=el.closest('dialog')||document.body
 function flourish(symbol,size,color,frames,duration){
  const bit=document.createElement('i')
  bit.className='inkBit'
  bit.setAttribute('aria-hidden','true')
  bit.style.cssText=`left:${x-size/2}px;top:${y-size/2}px;color:${color}`
  bit.innerHTML=icon(symbol,size)
  paper.append(bit)
  const flight=bit.animate(frames,{duration,easing:'cubic-bezier(.23,.6,.36,1)'})
  flight.finished.then(()=>bit.remove(),()=>bit.remove())
 }
 if(dest){
  const box=dest.getBoundingClientRect(),dx=box.left+box.width/2-x,dy=box.top+box.height/2-y
  flourish('Bookmark',19,'#cc7123',[
   {transform:'translate(0,0) scale(.65) rotate(4deg)'},
   {transform:`translate(${dx*.48+Math.sign(-dx)*19}px,${dy*.45-36}px) scale(1.17) rotate(-20deg)`,offset:.48},
   {transform:`translate(${dx}px,${dy}px) scale(.54) rotate(0)`,opacity:.15}
  ],500)
  dest.animate([{transform:'scale(.96)'},{transform:'scale(1.25) rotate(-12deg)',color:'#b5431d'},{transform:'none'}],{duration:275,delay:405})
 }else{
  const love=kind==='likes'
  for(const i of [-1,0,1]){
   flourish(love&&i===0?'Heart':'Sparkles',i?11:19,love?'#e05030':'#bd6417',[
    {opacity:0,transform:'scale(.36)'},
    {opacity:1,transform:`translate(${i*14}px,-17px) rotate(${i*21}deg) scale(1.1)`,offset:.36},
    {opacity:0,transform:`translate(${i*23}px,${i?-30:-43}px) rotate(${i*30-12}deg) scale(.56)`}
   ],480)
  }
 }
}
root.addEventListener('pointermove',e=>{
 if(motion.matches||e.pointerType==='touch')return
 const corner=e.target.closest('[data-flip]')
 if(!corner)return
 const rect=corner.getBoundingClientRect()
 const lift=Math.max(0,Math.min(1,(rect.bottom-e.clientY+rect.right-e.clientX)/72))
 corner.style.setProperty('--lift',lift.toFixed(2))
})
function animate(el){
 if(!motion.matches)el.animate([{transform:'scale(1)'},{transform:'scale(1.15)'},{transform:'scale(1)'}],{duration:260,easing:'ease-out'})
}
function switchDb(k,v){
 const active=toggle(db[k],v)
 if(!commit()){toggle(db[k],v);return}
 return active
}
document.addEventListener('click',async e=>{
 if(!e.target.closest('.searchArea'))suggest.hidden=true
 if(e.target===layer){
  const r=layer.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)back()
 }
 const b=e.target.closest('button')
 if(!b)return
 const a=b.dataset
 if('sync' in a){b.disabled=true;await refresh();b.disabled=false}
 else if(a.author){
  const p=allPosts().find(p=>String(who(p))===a.author)
  if(a.author===remote.me||localPost(p))page('mine')
  else go({...defaults,authorId:a.author})
 }
 else if(a.share)sharePost(a.share)
 else if(a.delete){
  if(!confirm('确定删除这条公开内容？删除后无法恢复。'))return
  if(await write(a.delete+'/'+a.id,null,'DELETE')){
   if(a.delete==='posts')back()
   else{capture();paint()}
   toast('已删除')
  }
 }
 else if(a.report){
  if(!confirm('举报此内容涉及不当信息？'))return
  if(await write('report',{post:a.parent,comment:a.report===a.parent?undefined:a.report})){b.disabled=true;b.textContent='已举报'}
 }
 else if(a.page){
  const reload=a.page==='discover'&&s.page==='discover'&&!s.tag&&!s.query&&!s.authorId&&!s.modal
  if(!reload)page(a.page)
  else{
   if(syncing)return
   const old=window.scrollY
   if(old>0)window.scrollTo(0,0)
   toast('正在刷新…')
   await refresh()
   if(!s.modal&&s.page==='discover')toast(connection==='ready'?'已刷新':'社区未连接')
  }
 }
 else if('back' in a)back()
 else if('compose' in a)launch('compose')
 else if('draw' in a)draw()
 else if('again' in a)draw(true)
 else if('clear' in a)go({...defaults,hall:s.hall,price:s.price,spice:s.spice,quick:s.quick})
 else if('reset' in a)go({price:0,spice:'',quick:false})
 else if('everywhere' in a)go({hall:0})
 else if(a.without)go({[a.without]:defaults[a.without]})
 else if('resetFilter' in a)go({price:0,spice:'',quick:false},true)
 else if('query' in a)query(a.query)
 else if('hall' in a)go({hall:+a.hall},true)
 else if('tag' in a){
  const tag=a.tag===s.tag?'':a.tag
  go({...defaults,tag,hall:s.hall,price:s.price,spice:s.spice,quick:s.quick,tab:tag?'综合':'推荐'},s.modal==='topics')
 }

 else if('hits' in a){const el=b.nextElementSibling;el.hidden=!el.hidden;b.textContent=el.hidden?'展开其余窗口':'收起其余窗口'}
 else if(a.modal)launch(a.modal)
 else if(a.sort){
  const before=new Map($$('.shopRow').map(row=>[row.dataset.window,row.getBoundingClientRect().top]))
  const flip=s.sort===a.sort
  go({sort:a.sort,asc:flip?!s.asc:['price','wait'].includes(a.sort)})
  $('[data-sort][aria-pressed=true]').focus({preventScroll:true})
  if(!motion.matches)for(const row of $$('.shopRow')){
   let to=row.getBoundingClientRect().top,from=before.get(row.dataset.window)
   if(from===undefined||from===to||Math.min(from,to)>innerHeight)continue
   const distance=from-to
   if(Math.abs(distance)>innerHeight*.8)from=to+Math.sign(distance)*70
   row.animate([{transform:'translateY('+(from-to)+'px)',opacity:.32},{transform:'translateY(0)',opacity:1}],{duration:310,easing:'cubic-bezier(.17,.79,.21,1)'})
  }
  const arrow=$('[data-sort][aria-pressed=true] svg')
  if(!motion.matches){
   const selected=$('.sorts [aria-pressed=true]')
   selected.classList.add('inking')
   if(!flip)for(const value of $$('.rankPanel .metric')){
    if(value.getBoundingClientRect().top<innerHeight)value.animate([{opacity:.35,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:235,easing:'ease-out'})
   }
  }
  if(flip&&!motion.matches)arrow.animate([{transform:s.asc?'rotate(0deg)':'rotate(180deg)'},{transform:s.asc?'rotate(180deg)':'rotate(0deg)'}],{duration:230,easing:'ease-out'})
 }
 else if(a.tab){
  if(s[a.tab]===a.value)return
  go({[a.tab]:a.value})
  const next=$('.tabs [aria-pressed=true]')
  next?.focus({preventScroll:true})
  if(!motion.matches){
   next?.closest('.tabs').classList.add('inking')
   $$('.masonry>div').forEach((col,i)=>col.animate([{opacity:.7,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:190,delay:i*23,easing:'ease-out'}))
  }
 }
 else if('flip' in a){
  const id=b.closest('.tile').dataset.note
  const on=!b.closest('.frame').classList.contains('flipped')
  showFace(b,on,true)
  const turned=new Set(s.flipIds)
  if(on)turned.add(id)
  else turned.delete(id)
  s.flipIds=[...turned]
  history.replaceState(s,'')
 }else if(a.post||a.chat){
  const origin=!s.modal&&a.post?b.closest('.tile')?.querySelector('.front')?.getBoundingClientRect():null
  const source=b.closest('.tile')?.querySelector('.miniSlides')
  const slide=source?Math.round(source.scrollLeft/Math.max(1,source.clientWidth)):0
  if(!a.chat||s.modal!=='post'||s.id!==a.chat)launch('post',a.post||a.chat)
  const dest=$('.visual .slides',layer)
  if(slide&&dest)dest.scrollLeft=slide*dest.clientWidth
  if(origin&&!b.closest('.reverse'))glide($('.visual',layer),origin)
  if(a.chat&&$('#discussion')){$('#discussion').scrollIntoView({block:'start'});$('#commentText').focus({preventScroll:true})}
 }else if(a.slide){
  const el=$('.visual .slides',layer);el.scrollBy({left:el.clientWidth*(+a.slide),behavior:motion.matches?'auto':'smooth'})
 }else if(a.react){
  b.disabled=true
  const on=a.react==='likes'?await toggleLove(findPost(a.pid)):switchDb(a.react,a.pid)
  b.disabled=false
  if(on===undefined)return
  $$('[data-react="'+a.react+'"][data-pid="'+a.pid+'"]').forEach(el=>{
   el.setAttribute('aria-pressed',on);el.setAttribute('aria-label',(on?'取消':'')+(a.react==='likes'?'点赞':'收藏帖子'))
   $('span',el).textContent=+$('span',el).textContent+(on?1:-1)
   animate(el)
  })
  if(on)pencilFeedback(b,a.react)
  if(!s.modal&&(s.page==='saved'&&a.react==='bookmarks'||s.page==='mine'&&a.react==='likes'))content()
 }else if(a.heart){
  const p=findPost(s.id)
  b.disabled=true
  const on=await toggleLove(p,thread(p).find(c=>c.id===a.heart))
  b.disabled=false
  if(on!==undefined&&b.isConnected){b.setAttribute('aria-pressed',on);b.innerHTML=icon('Heart',16)+' '+likes(thread(p).find(c=>c.id===a.heart));animate(b);if(on)pencilFeedback(b,'likes')}
 }else if('follow' in a){
  const on=switchDb('following',/^\d+$/.test(a.follow)?+a.follow:a.follow)
  if(on!==undefined){b.setAttribute('aria-pressed',on);b.textContent=on?'已关注':'+ 关注'}
 }else if(a.reply||'unreply' in a){reply=thread(findPost(s.id)).find(c=>c.id===a.reply);replyHint()}
 else if('related' in a){
  const group=$('#related',layer)
  if(!group)return
  const y=relatedPosition(group)
  const top=layer.scrollTop>=y-4
  if(!top)group.focus({preventScroll:true})
  layer.scrollTo({top:top?0:y,behavior:motion.matches?'auto':'smooth'})
 }
 else if('shop' in a)launch('shop',a.shop)
 else if('save' in a){
  const id=+a.save,prev=[...state.saved]
  toggle(state.saved,id)
  if(!persist()){state.saved=prev;return toast('浏览器存储不足，请重试')}
  if(s.page==='saved'&&!s.modal)content()
  else{
   const prevFocus=controlId(b)
   b.outerHTML=shopSave(menu[id])
   focusSource(prevFocus)
   const savedControl=$('[data-save="'+id+'"]',s.modal?layer:root)
   animate(savedControl)
   if(state.saved.includes(id))pencilFeedback(savedControl,'bookmarks')
  }
 }else if('review' in a)launch('review',a.review)
 else if(a.star)$$('[data-star]').forEach(el=>{el.classList.toggle('lit',+el.dataset.star<=+a.star);el.setAttribute('aria-pressed',el===b)})
 else if(a.add){const el=$('[name=tags]');el.value=uniqueTags(el.value+' '+a.add).map(t=>'#'+t).join(' ')}
 else if('remove' in a){draft.photos.splice(+a.remove,1);showPics()}
})
let lastWidth=innerWidth
addEventListener('resize',()=>{if(lastWidth!==innerWidth){lastWidth=innerWidth;content()}})
motion.addEventListener('change',()=>{if(motion.matches)$$('video').forEach(v=>v.pause())})
init()
sync().then(ok=>{
 if(!s.modal){
  if(!ok||s.page!=='discover'||s.authorId||remote.posts.length||remote.reviews.length||remote.comments.length||Object.keys(remote.likes).length)content()
 }else if(s.modal==='post'&&!$('#commentText')?.value&&!reply||s.modal==='shop'){capture();paint()}
})
async function checkVersion(){
 try{
  const version=await fetch('release.json',{cache:'no-store'}).then(r=>r.json())
  if(version.version>45)$('#upgrade').hidden=false
 }catch{}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkVersion()})
addEventListener('pageshow',e=>{if(e.persisted)checkVersion()})
$('#upgrade').onclick=()=>location.reload()
