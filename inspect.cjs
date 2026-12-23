// Replay the standalone player's canvas calls against a desktop rasterizer.
const fs=require('fs'),vm=require('vm')
const script=fs.readFileSync('Finale.html','utf8').split('<script>')[1].split('</script>')[0]
const w=Number(process.argv[2]||1030),h=Number(process.argv[3]||710),progress=Number(process.argv[4]||1)
let frame
const ops=[],atlas={}
const ctx={getImageData(){return {data:[255,255,255,255]}},
 measureText(){return {actualBoundingBoxAscent:29,actualBoundingBoxDescent:5}},
 fillText(c,x,y){atlas[(x-32)+','+(y-44)]={c,font:this.font.split(',')[0].slice(10).replaceAll('"','')}},
 resetTransform(){},clearRect(){ops.length=0},
 setTransform(...t){this.t=t},
 drawImage(map,x,y){ops.push({...atlas[x+','+y],t:this.t,a:this.globalAlpha,green:map===canvases[2]})}
}
const nodes={},el=k=>nodes[k]??={classList:{add(){},remove(){}},focus(){},clientWidth:w,clientHeight:h,style:{setProperty(){}},getBoundingClientRect:()=>({top:0,bottom:h}),replaceChildren(){}}
const canvases=[]; function canvas(){const c={getContext:()=>ctx};canvases.push(c);return c}
const env={document:{createElement:t=>t==='div'?{querySelector:k=>['.chapter','.lotus','.advance','.back'].includes(k)?el(k):null}:canvas(),querySelector:el,querySelectorAll:()=>[],addEventListener(){}},devicePixelRatio:1,matchMedia:()=>({matches:false}),innerHeight:h,innerWidth:w,requestAnimationFrame:f=>{frame=f;return 1},addEventListener(){},IntersectionObserver:class{}}
env.window=env
vm.runInNewContext(script,env)
frame(0);if(progress)frame(6200*progress)
fs.writeFileSync('frame.json',JSON.stringify({w,h,ops}))


