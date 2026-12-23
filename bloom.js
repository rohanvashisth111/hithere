const phrases=["I'm sorry","मुझे माफ़ कर दो","ごめんなさい","미안해","Je suis désolé","Lo siento","Mi dispiace","Es tut mir leid","Прости меня","对不起"]
const families=['Georgia','Nirmala UI','Yu Gothic','Malgun Gothic','Georgia','Georgia','Georgia','Georgia','Georgia','Microsoft YaHei']
const fonts=['Georgia,serif','"Nirmala UI","Noto Sans Devanagari",sans-serif','"Yu Gothic","Hiragino Sans","Noto Sans JP",sans-serif','"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif']
fonts[9]='"Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif'
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const mix=(a,b,t)=>a+(b-a)*t
const {sin,cos,PI,hypot}=Math
// count, radius, height, half breadth, radial phase
const rings=[[8,489,149,74,.5],[6,421,305,93,0],[6,284,405,78,.5],[4,116,506,99,0]]
const petals=rings.flatMap(([count,R,H,B,phase],layer)=>Array.from({length:count},(_,i)=>({layer,R,H,B,i,angle:(i+phase)*2*PI/count})))
function spine(p,progress,time,turn){
 const {layer,R,H,B}=p
 const a=p.angle+turn+.064*sin(time*.31)
 const f=ease((progress-.055-.115*layer)/.415)
 const r=mix(22-layer*5,R,f),h=mix(431+layer*14,H,f)
 const bulge=mix(121-layer*29,24+layer*5,f)
 function axis(t){
 const radius=t*r+bulge*sin(PI*t)
 const y=h*t+sin(PI*t)*mix(0,layer*22-64,f)
 const z=radius*cos(a)
 return [radius*sin(a),y*.97-z*.19,z*.94+y*.34]
 }
 const tip=axis(1),len=hypot(tip[0],tip[1])||1
 const breadth=mix(74,B,f)*(.84+.16*Math.abs(cos(a)))*Math.min(1,len/185)
 return {depth:axis(.56)[2]+cos(a)*60+layer*5,layer,point(t,u){
 const [x,y,z]=axis(t)
 const shape=Math.pow(Math.max(0,sin(PI*t)),.88)*(1.38-.76*t)
 const w=breadth*shape*u
 return [x-w*tip[1]/len,y+w*tip[0]/len,z-w*sin(a)*.32+shape*(1-u*u)*26]
 }}
}
function glyphs(){
 const seg=typeof Intl.Segmenter==='function'?new Intl.Segmenter('en',{granularity:'grapheme'}):null
 return phrases.map((s,i)=>{
 const chars=seg?Array.from(seg.segment(s+'  '),x=>x.segment):i===1?['मु','झे',' ','मा','फ़',' ','क','र',' ','दो',' ',' ']:Array.from(s+'  ')
 return chars.map(c=>({c,i,w:c===' '?.44:[1,2,3,9].includes(i)?1.08:/[ilI'т]/.test(c)?.4:/[mwM]/.test(c)?.96:.66}))
 })
}
const words=glyphs()
function layout(progress,time,turn,compact=false){
 const list=petals.map(p=>({...spine(p,progress,time,turn),p})).sort((a,b)=>b.depth-a.depth)
 const letters=[],occupancy=new Float32Array(270*220),mask=new Uint8Array(520*400)
 let hi=0,lo=0
 for(const s of list){
 if(hypot(...s.point(1,0).slice(0,2))<80)continue;const edges=[]
 for(let j=0;j<=48;j++){
 const t=j/48
 edges.push(s.point(t,-1));edges.unshift(s.point(t,1))
 }
 for(const [,y] of edges){hi=Math.max(hi,y);lo=Math.min(lo,y)}
 const half=compact?3:5
 const widths=Array.from({length:65},(_,j)=>{
 const a=s.point(j/64,1),b=s.point(j/64,0)
 return hypot(a[0]-b[0],a[1]-b[1])
 })
 for(let k=-half;k<=half;k++){
 const u=k/half,edge=Math.abs(u),line=[]
 let L=0
 for(let j=0;j<=64;j++){
 const q=s.point(j/64,u),last=line.at(-1)
 if(last)L+=hypot(q[0]-last[0],q[1]-last[1])
 q.push(L);line.push(q)
 }
 const flip=sin(s.p.angle)<.001
 const lang=(s.p.i*3+s.layer*7+Math.abs(k)*3+(k<0?1:0))%10
 const run=flip?[...words[lang]].reverse():words[lang]
 let d=5+edge*3,n=0,j=1
 while(d<L-4){
 const g=run[n++%run.length]
 while(j<64&&line[j][3]<d)j++
 const b=line[j],a=line[j-1],t=(d-a[3])/(b[3]-a[3]||1)
 const x=mix(a[0],b[0],t),y=mix(a[1],b[1],t),z=mix(a[2],b[2],t)
 const width=widths[j]
 const size=Math.min(compact?26:18,width/half*.86)
 if(size<3.4&&edge<1){d+=3;continue}
 const px=Math.max(edge===1?11:5.2,size)
 const slot=Math.round(x*.5+260)+520*Math.round(310-y*.5)
 if(g.c!==' '&&!mask[slot]&&!mask[slot-2080]&&!mask[slot+2080]){
 const cell=Math.round(x/4+135)+270*Math.round(156-y/4)
 let blocked=false
 for(let row=-3;row<=3&&!blocked;row++)for(let col=-3;col<=3;col++){
 const other=occupancy[cell+row*270+col]
 if(other&&16*(row*row+col*col)<.1225*(other+px)**2){blocked=true;break}
 }
 if(blocked){d+=px*(g.w+.1);continue}
 occupancy[cell]=px
 const rot=Math.atan2(b[1]-a[1],b[0]-a[0])+(flip?PI:0)
 const light=clamp(.55+.44*edge**4+.26*j/64+z*.00051-.033*s.layer)
 letters.push({x,y,z,rot,px,light,c:g.c,i:lang})
 }
 d+=px*(g.w+.1)
 }
 }
 // Scan-convert the contour for visibility only. No fill is drawn.
 for(let y=-140;y<560;y+=2){
 let xmin=Infinity,xmax=-Infinity
 for(let m=1;m<edges.length;m++){
 const a=edges[m-1],b=edges[m]
 if((a[1]>y)!==(b[1]>y)){const v=a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]);xmin=Math.min(xmin,v);xmax=Math.max(xmax,v)}
 }
 if(xmin<xmax){
 const base=(310-y/2)*520+260
 mask.fill(1,base+Math.floor(xmin/2)-6,base+Math.ceil(xmax/2)+7)
 }
 }
 }
 foliage(letters,progress,compact)
 return {letters,center:(hi-352)/2}
}
window.bloom={layout,words,fonts,families,clamp,ease}


// Place glyphs at measured intervals along the stalk and the veins of each leaf.
function foliage(letters,p,compact){
 function write(curve,language,size,light,reverse=false){
 const run=words[language]
 let last=curve(reverse?1:0),gap=0,n=0
 for(let j=1;j<=180;j++){
 const q=curve(reverse?1-j/180:j/180)
 let dx=q[0]-last[0],dy=q[1]-last[1]
 if(hypot(dx,dy)<gap)continue
 const g=run[n++%run.length]
 if(g.c!==' ')letters.push({x:q[0],y:q[1],z:q[2],c:g.c,i:language,px:size,rot:Math.atan2(dy,dx),light,leaf:true})
 last=q
 gap=size*(g.w+.115)
 }
 }
 const stem=t=>30*sin(PI*t*1.25)-16*sin(PI*t*2)
 for(const side of [-1,1]){
 const start=side<0?.83:.89
 const length=side<0?386:329
 const open=ease((p-(side<0?.05:.17))/.55)
 const half=compact?3:4
 for(let k=-half;k<=half;k++){
 const u=k/half
 const point=t=>{
 const width=sin(PI*t)**.85*(1.24-.48*t)
 const x=stem(start)+side*(15+length*t)
 const y=-start*343+(side<0?105:159)*t-24*sin(PI*t)+u*width*(side<0?68:61)*(.55+.45*open)
 return [x,y,100+side*32*t+u*24]
 }
 const edge=Math.abs(k)===half
 const size=compact?16:13
 const trim=edge?.028:k===0?.095:.18+.045*Math.abs(k)
 write(t=>point(trim+t*(1-2*trim)),(k+half+(side<0?0:4))%10,size,edge||k===0?.96:.48+.18*open,side<0)
 }
 }
 const base=34*ease((p-.11)/.25)-4*(1-ease((p-.11)/.25))
 for(const k of [-1,0,1]){
 write(t=>[stem((base+(343-base)*t)/343)+k*13,-base-(343-base)*t,100],k+1,14,k===0?.58:.96,true)
 }
}
