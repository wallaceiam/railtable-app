// Install a complete snapshot before retiring the previous timetable.
const prefix='railtable:'+self.registration.scope+':'
const version=prefix+'32fcbe9e8f01cbc75216'
const files=["OFL.txt", "app.js", "data/0527e72143842c0f250a.json.gz", "data/09368b12094850ac44ad.json.gz", "data/0d21d98ec1d65c32c578.json.gz", "data/0f231bb844297663c2f4.json.gz", "data/1a89b20108dee1220792.json.gz", "data/1aa11e679a9c7ed7035b.json.gz", "data/22f819657629dd4497bc.json.gz", "data/3dce8a0792bd2ba6b2ef.json.gz", "data/44029da10026d0a76444.json.gz", "data/4f3b8eb81c57f9cd2bd1.json.gz", "data/662697f5c07549b14b0a.json.gz", "data/708b6f315e99bc293ecf.json.gz", "data/722cb440dbcc107d9237.json.gz", "data/7b7c0fbbc81c13202895.json.gz", "data/7e8055af8aa9eb7261de.json.gz", "data/8627110fdedfaa909ef7.json.gz", "data/8e722948768e4bfaa7b7.json.gz", "data/964b40544275205fdc0a.json.gz", "data/9d08ea93c31f2c818894.json.gz", "data/9ea7c8a53777961f3263.json.gz", "data/b0af1a3cc1438e42b150.json.gz", "data/b3a3d219da9543bd8b0f.json.gz", "data/b4b20a41e6e011cd3614.json.gz", "data/b6141b07fcb137a4ab51.json.gz", "data/d0d86842d22566fe67d7.json.gz", "data/d785b06bef0fcc53d2f0.json.gz", "data/dcfdc4916fc56d85111c.json.gz", "data/ea58718a8832464afeb0.json.gz", "data/manifest.json", "geist.woff2", "index.html", "london.svg", "manifest.webmanifest", "planner.mjs", "rail-180.png", "rail-192.png", "rail-512.png", "style.css", "worker.mjs"]
const assets=new Set(files.map(file=>new URL(file,self.registration.scope).href))
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(version)
    for(let i=0;i<files.length;i+=5){
      await cache.addAll(files.slice(i,i+5).map(path=>new Request(path,{cache:'reload'})))
    }
    // Promote only a fully cached build, even when older tabs remain open.
    await self.skipWaiting()
  })())
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith(prefix)&&key!==version)await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return
  const url=new URL(event.request.url)
  url.search=''
  if(url.href===self.registration.scope)url.pathname+='index.html'
  if(!assets.has(url.href))return
  event.respondWith(caches.open(version).then(async cache=>
    await cache.match(url.href)||fetch(event.request)))
})
