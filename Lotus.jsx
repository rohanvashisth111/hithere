import React,{useMemo,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Canvas,useFrame,useThree} from '@react-three/fiber'
import {Sparkles} from '@react-three/drei'
import {motion} from 'framer-motion'
import * as THREE from 'three'
import '@fontsource/noto-sans-devanagari/400.css'
import '@fontsource/noto-sans-jp/400.css'
import '@fontsource/noto-sans-kr/400.css'
import '@fontsource/noto-sans-sc/400.css'
const {atlas,frames,angle}=window.bloom
function build(){
 const map=atlas(),tex=new THREE.CanvasTexture(map.canvas)
 const geo=new THREE.InstancedBufferGeometry()
 const quad=new THREE.PlaneGeometry(1,1)
 geo.index=quad.index
 geo.setAttribute('position',quad.attributes.position)
 geo.setAttribute('uv',quad.attributes.uv)
 for(const key of ['origin','glyph'])geo.setAttribute(key,new THREE.InstancedBufferAttribute(new Float32Array(6000*4),4).setUsage(THREE.DynamicDrawUsage))
 geo.instanceCount=0
 const mat=new THREE.ShaderMaterial({
 transparent:true,depthWrite:false,
 uniforms:{sheet:{value:tex},yaw:{value:0}},
 vertexShader:`
 attribute vec4 origin,glyph;
 varying vec2 sampleUV;
 varying float light;
 uniform float yaw;
 void main(){
 vec3 p=origin.xyz;
 p.x=p.x*cos(yaw)+p.z*sin(yaw);
 float c=cos(glyph.z),s=sin(glyph.z);
 p.xy+=mat2(c,s,-s,c)*position.xy*origin.w;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 sampleUV=glyph.xy+uv/16.;
 light=glyph.w;
 }`,
 fragmentShader:`
 uniform sampler2D sheet;
 varying vec2 sampleUV;
 varying float light;
 void main(){
 float a=texture2D(sheet,sampleUV).a;
 gl_FragColor=vec4(light<0.?vec3(.624,.886,.757):vec3(.98,.99,1.),a*abs(light));
 }`})
 return {map,geo,tex,mat,get:frames()}
}
function Flower({state}){
 const {map,geo,tex,mat,get}=useMemo(build,[])
 const invalidate=useThree(s=>s.invalidate)
 const previous=useRef(null)
 useEffect(()=>{
 state.paint=()=>invalidate()
 let alive=true
 document.fonts.ready.then(()=>{
 if(!alive)return
 const next=atlas()
 tex.image=next.canvas
 tex.needsUpdate=true
 invalidate()
 })
 return ()=>{alive=false;geo.dispose();tex.dispose();mat.dispose()}
 },[])
 useFrame(({clock,size,camera})=>{
 const frame=get(state.p,size.width<580)
 const zoom=Math.min(size.width/1030,size.height/925)
 if(camera.zoom!==zoom){camera.zoom=zoom;camera.updateProjectionMatrix()}
 if(frame!==previous.current){
 let n=0
 for(const g of frame.letters){
 const cell=map.cells.get(g.i+g.c)
 geo.attributes.origin.setXYZW(n,g.x,g.y-frame.center,g.z-100,g.px*1.6)
 geo.attributes.glyph.setXYZW(n,cell.x/1024,1-(cell.y+64)/1024,g.rot,g.leaf?-g.light:g.light)
 n++
 }
 geo.instanceCount=n
 geo.attributes.origin.needsUpdate=geo.attributes.glyph.needsUpdate=true
 previous.current=frame
 }
 mat.uniforms.yaw.value=angle(state,clock.elapsedTime)
 if(geo.instanceCount>0&&size.width&&size.height)state.visible=true
 })
 return <mesh geometry={geo} material={mat} frustumCulled={false}/>
}
export function mount(el,state,fallback){
 const root=createRoot(el)
 root.render(<motion.div style={{width:'100%',height:'100%'}} initial={{opacity:0}} animate={{opacity:1}} transition={{duration:.55}}>
 <Canvas orthographic frameloop="demand" dpr={[1,2]} camera={{position:[0,0,900],near:1,far:2000}} onCreated={({gl})=>gl.domElement.addEventListener('webglcontextlost',()=>{state.visible=false;root.unmount();fallback()},{once:true})}>
 <Flower state={state}/><Sparkles count={48} scale={[1120,720,180]} size={1.9} speed={.1} opacity={.45} color="#f4e7cd"/>
 </Canvas></motion.div>)
 return ()=>root.unmount()
}

