// The GPU and offline player share one shaped glyph atlas and one set of coordinates.
;(function(){
const {words,fonts,layout}=window.bloom
function atlas(color='white'){
 const canvas=document.createElement('canvas')
 const ctx=canvas.getContext('2d')
 const cells=new Map()
 if(document.fonts?.load)for(const i of [1,2,3,9]){
 document.fonts.load('40px '+fonts[i],words[i].map(g=>g.c).join('')).catch(()=>{})
 }
 canvas.width=canvas.height=1024
 ctx.fillStyle=color
 ctx.textAlign='center'
 ctx.textBaseline='alphabetic'
 for(const row of words)for(const {i,c} of row){
 const id=i+c
 if(c===' '||cells.has(id))continue
 const x=cells.size%16*64,y=(cells.size>>4)*64
 ctx.font='bold 38px '+(fonts[i]||fonts[0])
 const metrics=ctx.measureText(c)
 const shift=(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)*.5
 ctx.fillText(c,x+32,y+32+(shift||12),55)
 cells.set(id,{x,y})
 }
 return {canvas,cells}
}
function frames(){
 let previous=-1,small=false,frame
 return (p,compact)=>{
 if(!frame||small!==compact||p!==previous){
 previous=p;small=compact
 frame=layout(p,0,0,compact)
 }
 return frame
 }
}
function angle(state,t){return state.still?0:.038*Math.sin(t*.32)+state.turn*.088}
function flatLotus(el,state){
 const c=document.createElement('canvas'),ctx=c.getContext('2d')
 if(!ctx)return
 state.visible=false
 c.addEventListener?.('contextlost',()=>{state.visible=false})
 const get=frames()
 let map=atlas(),green=atlas('#9fe2c1'),last=-1
 el.replaceChildren(c)
 state.paint=time=>{
 const d=Math.min(2,devicePixelRatio||1),w=Math.round(el.clientWidth*d),h=Math.round(el.clientHeight*d)
 if(!w||!h){state.visible=false;return}
 if(c.width!==w||c.height!==h){c.width=w;c.height=h}
 else if(time-last<.031&&!state.still)return
 last=time
 const scale=Math.min(w/1030,h/925)
 const {letters,center}=get(state.p,el.clientWidth<580)
 const yaw=angle(state,time),co=Math.cos(yaw),si=Math.sin(yaw)
 ctx.setTransform(1,0,0,1,0,0)
 ctx.clearRect(0,0,w,h)
 for(const g of letters){
 const cell=map.cells.get(g.i+g.c)
 const size=scale*g.px/40
 const u=Math.cos(g.rot)*size,v=Math.sin(g.rot)*size
 ctx.setTransform(u,-v,v,u,w/2+scale*(g.x*co+(g.z-100)*si),h/2+scale*(center-g.y))
 ctx.globalAlpha=g.light
 ctx.drawImage(g.leaf?green.canvas:map.canvas,cell.x,cell.y,64,64,-32,-32,64,64)
 }
 if(!state.visible&&letters.length){
 const x=Math.floor(w/2),y=Math.floor(h/2)
 const dw=Math.min(96,x),dh=Math.min(96,y)
 if(dw&&dh){
 const pixels=ctx.getImageData(x-dw,y-dh,2*dw,2*dh).data
 for(let n=3;n<pixels.length;n+=4)if(pixels[n]>24){state.visible=true;break}
 }
 }
 }
 if(document.fonts)document.fonts.ready.then(()=>{map=atlas();green=atlas('#9fe2c1');last=-1;if(state.active&&state.paint){last=-1;if(state.still)state.paint(0)}})
}
Object.assign(window.bloom,{atlas,frames,angle,flatLotus})
})()


