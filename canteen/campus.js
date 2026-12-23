// Public community data is never copied from legacy storage.
const SERVICE='https://fandazi-campus-community.almondacorn1024.chatgpt.site'
const deviceKey='fandazi.device.v1'
let device=''
try{
 device=localStorage.getItem(deviceKey)||Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('')
 localStorage.setItem(deviceKey,device)
}catch{device=''}
let remote={me:'',posts:[],reviews:[],comments:[],liked:[],likes:{},reported:[]}
let connection='loading',syncing=null
const localPost=p=>p?.who===16
const publicItem=p=>!!p?.author
const owned=p=>!!p?.author&&p.author===remote.me
const person=p=>p?.name||people[p?.who]||'同学'
const myName=()=>db.nickname||'同学'+(remote.me||'').slice(0,4)
const who=p=>p.author||p.who
const papers=d=>remote.reviews.filter(r=>r.dish===d.id&&!r.hidden)
const myReview=d=>remote.reviews.find(r=>r.dish===d.id&&owned(r))
const linked=p=>menu[p.dish]
const signed=p=>p.name?h(p.name):h(people[p.who]||'同学')
const likeState=item=>remote.liked.includes(item.id)||(item.who===16&&(db.likes.includes(item.id)||db.hearts.includes(item.id)))
const totalLikes=item=>(item.likes||0)+(remote.likes[item.id]||0)+Number(item.who===16&&likeState(item))
const portrait=p=>p.author?parseInt(p.author.slice(-6),16)%16:p.who
const postLabel=p=>localPost(p)?'仅本机':!publicItem(p)?'示例':p.hidden?'已隐藏':owned(p)?'我的发布':''
function allPosts(){return [...remote.posts,...db.posts,...seeded]}
function remoteImage(p){return {...p,img:SERVICE+p.photos[0],photos:p.photos.map(x=>SERVICE+x),ratio:Math.min(1.42,Math.max(.84,p.ratio)),stars:0,likes:0}}
async function api(route,body,method=body?'POST':'GET'){
 if(!device&&method!=='GET')throw Error('浏览器无法保存发布凭证，请先启用站点存储')
 const controller=new AbortController()
 const timeout=setTimeout(()=>controller.abort(),method==='GET'?12000:35000)
 try{
  const headers=device?{Authorization:'Bearer '+device}:{}
  if(body)headers['Content-Type']='application/json'
  const result=await fetch(SERVICE+'/api/'+route,{method,headers,body:body?JSON.stringify(body):undefined,signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'})
  const parsed=await result.json()
  if(!result.ok)throw Error(parsed.error||'操作失败，请稍后重试')
  return parsed
 }catch(e){
  if(e instanceof TypeError||e instanceof SyntaxError||e.name==='AbortError')throw Error('未收到社区确认，请检查网络后刷新核对')
  throw e
 }finally{clearTimeout(timeout)}
}
async function sync(){
 if(syncing)return syncing
 syncing=(async()=>{
  try{
   const data=await api('feed')
   if(!Array.isArray(data.posts))throw Error('社区不可用')
   remote={...data,posts:data.posts.map(remoteImage)}
   connection='ready'
   return true
  }catch{connection='offline';return false}
  finally{syncing=null}
 })()
 return syncing
}
async function write(route,data,method,update=true){
 if(!device){toast('请先启用浏览器存储再发布');return}
 if(syncing)await syncing
 try{
  const result=await api(route,data,method)
  if(update&&!await sync())toast('已提交，刷新后查看')
  return result
 }catch(e){toast(e.message)}
}
function authorButton(p,size=26){
 return `<button class="author writer" data-author="${who(p)}" aria-label="查看 ${signed(p)} 的主页">${avatar(portrait(p),size)}<span>${signed(p)}</span></button>`
}
function moreActions(p,kind){
 if(!publicItem(p))return ''
 return owned(p)?`<button type="button" data-delete="${kind}" data-id="${p.id}" aria-label="删除本人${({posts:'帖子',comments:'评论',reviews:'点评'})[kind]}">${icon('Trash2',16)}删除</button>`:`<button type="button" data-report="${p.id}" data-parent="${p.post||p.id}" ${remote.reported.includes(p.id)?'disabled':''}>${remote.reported.includes(p.id)?'已举报':'举报'}</button>`
}
function follows(p){
 if(owned(p)||localPost(p))return ''
 const on=db.following.includes(who(p))
 return `<button data-follow="${who(p)}" aria-pressed="${on}">${on?'已关注':'+ 关注'}</button>`
}
function showProfile(id){
 const list=allPosts().filter(p=>String(who(p))===id)
 const p=list[0]||remote.comments.find(c=>c.author===id)
 if(!p)return blank(connection==='loading'?'正在找同学…':'还没有公开分享')
 return `<div class="profile"><button data-back aria-label="返回">${icon('ArrowLeft')}</button>${avatar(portrait(p),56)}<div><h2>${signed(p)}</h2><small>${list.length} 篇分享 · ${list.reduce((n,p)=>n+totalLikes(p),0)} 个赞${!publicItem(p)?' · 示例':''}</small></div>${follows(p)}</div>`+(list.length?masonry(list):blank('还没有公开分享'))
}
async function toggleLove(p,c){
 const target=c||p,on=!likeState(target)
 if(localPost(p)||c?.who===16)return switchDb(c?'hearts':'likes',target.id)
 if(!await write('like',{post:p.id,comment:c?.id,on},'POST',false))return
 if(remote.liked.includes(target.id)!==on){
  toggle(remote.liked,target.id)
  remote.likes[target.id]=Math.max(0,(remote.likes[target.id]||0)+(on?1:-1))
 }
 return on
}
async function sharePost(id){
 const link=new URL('#post/'+id,location.href).href
 try{
  if(navigator.share)await navigator.share({title:findPost(id).title,url:link})
  else{await navigator.clipboard.writeText(link);toast('帖子链接已复制')}
 }catch(e){if(e.name!=='AbortError')prompt('复制帖子链接',link)}
}
function statusLine(){
 return connection==='offline'?`<div class="offline">社区未连接，当前仅显示缓存与示例 <button data-sync>重试</button></div>`:''
}
function feedIntro(){
 return `<div class="createRow"><button data-compose aria-label="晒饭，发布图文帖">${avatar(portrait({author:remote.me,who:16}),32)}<span>今天吃了什么？</span><b>${icon('ImagePlus',19)} 晒饭</b></button><button data-sync aria-label="刷新同学分享" title="刷新同学分享">${icon('RotateCcw',17)}</button></div>`
}
async function refresh(){
 await sync()
 if(!s.modal)content()
 else if(s.modal==='post'&&!$('#commentText')?.value&&!reply){capture();paint()}
}
