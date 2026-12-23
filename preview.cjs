const http=require('node:http'),fs=require('node:fs')
http.createServer((req,res)=>{
 const path=req.url.split('?')[0]
 const file=path==='/'?'Open Letter.html':path==='/finale'?'Finale.html':null
 if(!file)return res.writeHead(404).end()
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
 res.end(fs.readFileSync(__dirname+'/'+file))
}).listen(5173,'127.0.0.1',()=>console.log('Letter ready'))
