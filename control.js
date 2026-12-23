;(function(){
 const labels=['Open the letter',"There's something else…",'A little more…','One last thing…','I made this for you','Read again']
 const titles=['An envelope for Sakshi','The apology','A little flower','The honest part','A little reminder','A flower made of words']
 const duration=[3650,4850,6220,4220,4450,6900]
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
 const arrow='<svg aria-hidden="true" viewBox="0 0 46 20"><path d="M2 11Q22 14 43 8M33 2L44 8L35 18"/></svg>'
 function markup(i){
 const [tag,name,body]=window.scenes[i]
 const back=i?'<button type="button" class="back" aria-label="Previous chapter">'+arrow+' Back</button>':''
 return `<${tag} tabindex="-1" aria-label="Chapter ${i+1} of 6. ${titles[i]}" class="chapter ${name} seen ${i===2?'play':''}">
 ${body}
 ${back}
 <button type="button" class="advance" disabled>${labels[i]}${i===5?'<span aria-hidden="true">↻</span>':arrow}</button>
 </${tag}>`
 }
 function motionFor(i,back=false){
 const sign=back?-1:1
 const neutral={opacity:1,rotateY:0,rotateX:0,y:0,x:0,scale:1,clipPath:'inset(0% 0% 0% 0%)'}
 const start=[
 {scale:.98},{rotateX:-15,y:28},{clipPath:'inset(0% 96% 0% 0%)'},
 {scale:1.035},{y:22},{scale:.94}
 ][i]
 const finish=[
 {y:-32},{rotateY:-32*sign,x:-48*sign},{rotateY:-12*sign,scale:.97},
 {y:-18},{scale:1.06},{scale:1.035}
 ][i]
 return {initial:{...neutral,...start,opacity:0},animate:neutral,exit:{...neutral,...finish,opacity:0}}
 }
 function activate(root,i,change,mount){
 const find=s=>root.querySelector(s)
 const chapter=find('.chapter'),next=find('.advance'),back=find('.back')
 const still=reduced(),cover=find('.cover'),comic=find('.comic>button:first-child')
 const content=find('.letter')||find('.garden>div')||comic||cover
 const state={still,p:still?1:0,turn:0,active:true}
 let disposed=false,locked=false,elapsed=0,previous=null,raf,timeout,target=0,cleanup
 const lotus=find('.lotus')
 function fit(){
 if(content){
 const available=Math.max(1,chapter.clientHeight*.78-12)
 content.style.setProperty('--fit',Math.min(1,available/Math.max(1,content.offsetHeight)))
 }
 if(lotus&&still)paint(0)
 }
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(fit):null
 observer?.observe(chapter)
 if(content)observer?.observe(content)
 fit()
 chapter.focus({preventScroll:true})
 const allow=()=>{
 if(locked||disposed)return
 next.disabled=false
 if(cover)cover.disabled=false
 if(comic)comic.disabled=false
 }
 function leave(to){
 if(disposed||locked)return
 locked=true
 chapter.classList.add('leaving')
 if(to===5&&i===4)chapter.classList.add('dimming')
 if(to===1&&i===0)chapter.classList.add('opening')
 const delay=still?0:i===0?1000:i===4&&to===5?620:0
 timeout=setTimeout(()=>{if(!disposed)change(to)},delay)
 }
 next.onclick=()=>{if(!next.disabled)leave((i+1)%6)}
 if(back)back.onclick=()=>leave(i-1)
 if(cover){cover.disabled=true;cover.onclick=next.onclick}
 if(comic){
 comic.disabled=true
 comic.onclick=()=>{
 if(locked||comic.disabled)return
 chapter.classList.remove('play')
 void chapter.offsetHeight
 chapter.classList.add('play')
 next.disabled=comic.disabled=true
 elapsed=0;previous=null
 if(still)allow();else raf=requestAnimationFrame(tick)
 }
 }
 if(lotus){
 lotus.onpointermove=e=>{if(!still)target=(e.clientX/innerWidth-.5)*1.35}
 lotus.onpointerleave=lotus.onpointerup=()=>target=0
 try{cleanup=mount(lotus,state)}catch(error){console.warn('Using embedded bloom',error)}
 }
 function paint(time){
 try{state.paint?.(time)}
 catch(error){
 console.warn('Using the embedded lotus frames',error)
 state.paint=null
 state.visible=false
 }
 if(state.visible)chapter.classList.add('has-flower')
 else chapter.classList.remove('has-flower')
 }
 function tick(now){
 if(disposed)return
 if(document.hidden){previous=null;raf=requestAnimationFrame(tick);return}
 if(previous!==null)elapsed+=Math.max(0,now-previous)
 previous=now
 if(lotus){
 state.p=still?1:Math.min(1,elapsed/6200)
 state.turn+=(target-state.turn)*.06
 chapter.style.setProperty('--light',window.bloom.ease((state.p-.55)/.44))
 chapter.style.setProperty('--show',window.bloom.ease((state.p-.83)/.16))
 paint(still?0:now*.001)
 }
 const done=still||elapsed>=duration[i]
 if(done&&next.disabled)allow()
 if(!still&&(!done||lotus))raf=requestAnimationFrame(tick)
 }
 function visibility(){previous=null}
 document.addEventListener('visibilitychange',visibility)
 if(still)tick(0);else raf=requestAnimationFrame(tick)
 return ()=>{
 disposed=true;state.active=false
 cancelAnimationFrame(raf);clearTimeout(timeout);observer?.disconnect()
 document.removeEventListener('visibilitychange',visibility)
 cleanup?.()
 }
 }
 function offline(start){
 const main=document.querySelector('main')
 function show(i,back){
 const el=document.createElement('div')
 el.className='page'
 el.innerHTML=markup(i)
 main.replaceChildren(el)
 function animate(type,reverse){
 if(reduced()||!el.animate)return Promise.resolve()
 const poses=motionFor(i,reverse)
 const key=p=>({opacity:p.opacity,clipPath:p.clipPath,transform:'perspective(1250px) translate('+p.x+'px,'+p.y+'px) rotateY('+p.rotateY+'deg) rotateX('+p.rotateX+'deg) scale('+p.scale+')'})
 return el.animate((type==='enter'?[poses.initial,poses.animate]:[poses.animate,poses.exit]).map(key),{duration:type==='enter'?580:420,easing:'cubic-bezier(.22,.72,.3,1)',fill:'both'}).finished
 }
 if(i!==5)animate('enter',back).catch(()=>{})
 const stop=activate(el,i,async to=>{
 const reverse=to===i-1
 try{await animate('exit',reverse)}catch{}
 stop()
 show(to,reverse)
 },window.bloom.flatLotus)
 }
 show(start,false)
 }
 window.book={markup,motionFor,activate,offline,reduced}
})()

