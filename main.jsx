import React,{useLayoutEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {AnimatePresence,motion,useReducedMotion} from 'framer-motion'
import '@fontsource/caveat/600.css'
import './tail.css'
import './story.js'
import './bloom.js'
import './render.js'
import './control.js'
const book=window.book
function mountFlower(el,state){
 let release,watchdog,offline=false
 const fallback=()=>{
 if(!state.active||offline)return
 offline=true
 clearTimeout(watchdog)
 window.bloom.flatLotus(el,state)
 state.paint(0)
 }
 if(state.still||!document.createElement('canvas').getContext('webgl2'))return fallback()
 watchdog=setTimeout(()=>{
 if(state.active&&!state.paint){
 release?.()
 release=null
 fallback()
 }
 },5000)
 import('./Lotus.jsx').then(m=>{
 if(state.active&&!offline)release=m.mount(el,state,fallback)
 }).catch(fallback)
 return ()=>{clearTimeout(watchdog);if(release)queueMicrotask(release)}
}
function Chapter({index,change}){
 const ref=useRef(null),still=useReducedMotion()
 const html=React.useMemo(()=>({__html:book.markup(index)}),[index])
 useLayoutEffect(()=>book.activate(ref.current,index,change,mountFlower),[index,change])
 const poses=book.motionFor(index)
 return <motion.div ref={ref} className="page"
 initial={still?false:poses.initial} animate={poses.animate}
 exit={back=>({...book.motionFor(index,back).exit,transition:{duration:still?0:.42}})}
 transition={{duration:still?0:.58,ease:[.22,.72,.3,1]}}
 dangerouslySetInnerHTML={html}/>
}
function Letter(){
 const [page,setPage]=useState({index:0,back:false})
 const change=React.useCallback(index=>setPage(prev=>({index,back:index===prev.index-1})),[])
 return <AnimatePresence mode="wait" custom={page.back}>
 <Chapter key={page.index} index={page.index} change={change}/>
 </AnimatePresence>
}
createRoot(document.querySelector('main')).render(<Letter/>)

