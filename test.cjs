const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const source=file=>fs.readFileSync(file,'utf8').split('<script>')[1].split('</script>')[0]
function player(file,w,h,still,mode){
 const frames=new Map(),timeouts=new Map(),events={},ctx={getImageData(){return {data:mode==="empty"?[0,0,0,0]:[255,255,255,255]}},measureText:()=>({width:25}),fillText(){},resetTransform(){},clearRect(){},setTransform(){},drawImage(){draws++}}
 let sequence=0,time=0,draws=0
 class SetWithRemove extends Set {remove(s){this.delete(s)}}
 function node(){return {style:{setProperty(k,v){this[k]=v}},focus(){},classList:new SetWithRemove(),replaceChildren(){},clientWidth:w,clientHeight:h,offsetHeight:h*.7,getContext:()=>mode==="missing"?null:ctx}}
 function page(){
 const nodes={}
 return {...node(),querySelector(k){
 const name=this.innerHTML.split('class="chapter ')[1].split(' ')[0]
 if(k==='.back'&&!this.innerHTML.includes('class="back"'))return null
 if(k==='.cover'&&!this.innerHTML.includes('class="cover"'))return null
 if(k==='.comic>button:first-child'&&name!=='comic')return null
 if(k==='.letter'&&!['apology','quiet'].includes(name))return null
 if(k==='.lotus'&&name!=='end')return null
 if(k==='.garden>div'&&name!=='garden')return null
 return nodes[k]??={...node(),disabled:k==='.advance'}
 }}
 }
 const main={replaceChildren(el){this.page=el}}
 const env={innerWidth:w,innerHeight:h,devicePixelRatio:2,matchMedia:()=>({matches:still}),
 document:{querySelector:()=>main,createElement:t=>t==='div'?page():node(),addEventListener:(k,f)=>events[k]=f,removeEventListener:k=>delete events[k]},
 requestAnimationFrame:f=>{frames.set(++sequence,f);return sequence},cancelAnimationFrame:n=>frames.delete(n),
 setTimeout:(f,t)=>{timeouts.set(++sequence,{f,at:time+t});return sequence},clearTimeout:n=>timeouts.delete(n)}
 env.window=env
 vm.runInNewContext(source(file),env)
 function step(ms){
 time+=ms
 const prev=[...frames.values()]
 frames.clear();prev.forEach(f=>f(time))
 for(const [id,{at,f}] of timeouts)if(at<=time){timeouts.delete(id);f()}
 }
 return {step,find:k=>main.page.querySelector(k),chapter:()=>Number(main.page.innerHTML.match(/Chapter (\d)/)[1]),draws:()=>draws,frames,env}
}
async function run(w,h,still){
 const {step,find,chapter,draws,frames,env}=player('Open Letter.html',w,h,still)
 const advance=()=>find('.advance')
 const go=async(button,n)=>{
 button.onclick();button.onclick()
 step(1050);await Promise.resolve()
 assert.equal(chapter(),n)
 assert(frames.size<=1)
 }
 for(let i=1;i<=6;i++){
 assert.equal(chapter(),i)
 assert.equal(advance().disabled,!still)
 if(!still){
 advance().onclick();step(0);step(1700)
 assert.equal(chapter(),i);assert(advance().disabled)
 if(i===2){env.document.hidden=true;step(9000);env.document.hidden=false;step(1);assert(advance().disabled)}
 step(5500)
 }
 assert(!advance().disabled)
 if(i===3){
 const comic=find('.comic>button:first-child')
 comic.onclick();assert.equal(advance().disabled,!still);step(0);step(6500)
 assert(!advance().disabled)
 await go(find('.back'),2)
 step(0);step(7000)
 await go(advance(),3)
 step(0);step(7000)
 }
 if(i===6){
 assert(draws()>1000);assert.equal(find('.chapter').style['--show'],1)
 }
 await go(i===1?find('.cover'):advance(),i%6+1)
 }
 console.log('Passed six chapters, Back, replay, gates',w,h,still?'reduced':'animated')
}
if(require.main===module)(async()=>{
 for(const args of [[375,667,false],[768,1024,false],[1440,900,false],[390,844,true],[812,375,false]])await run(...args)
})().catch(e=>{console.error(e);process.exitCode=1})
module.exports={player}

