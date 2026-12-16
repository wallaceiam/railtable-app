// Install a complete snapshot before retiring the previous timetable.
const prefix='railtable:'+self.registration.scope+':'
const version=prefix+'f1cbed508af9292854df'
const files=["OFL.txt", "app.js", "data/0c7a4ac6999039d9219d.json.gz", "data/0f231bb844297663c2f4.json.gz", "data/10644168c8fba3b9b576.json.gz", "data/152818a0beebc6806ff9.json.gz", "data/183eb91dbffc7f7c1cf9.json.gz", "data/18ca5dee1205a7be7c87.json.gz", "data/1a89b20108dee1220792.json.gz", "data/202ec412103ee8b42306.json.gz", "data/22e10287df068fca7a05.json.gz", "data/36815f8d891d9f35d8d6.json.gz", "data/37d03ae2c6d2acd0e7df.json.gz", "data/4fde2abcf39091616293.json.gz", "data/53b608f92c66db24bde5.json.gz", "data/55ad7bc2cc5d7a024dfc.json.gz", "data/6241f87473bb151481af.json.gz", "data/662697f5c07549b14b0a.json.gz", "data/6c6d609ce27630d200b2.json.gz", "data/7b12415b4435a730cd6a.json.gz", "data/7da559df60302dc8d889.json.gz", "data/7e8055af8aa9eb7261de.json.gz", "data/7f3486202e483b83eae8.json.gz", "data/913e8631dce336ecbb80.json.gz", "data/980036304b8d2090441a.json.gz", "data/af336e6bb576a6fcb645.json.gz", "data/c7757f3a85bb5e83a036.json.gz", "data/d785b06bef0fcc53d2f0.json.gz", "data/dae402ab8c99f801d162.json.gz", "data/fd71d32c3ebd8ac4cae7.json.gz", "data/manifest.json", "geist.woff2", "index.html", "london.svg", "manifest.webmanifest", "planner.mjs", "rail-180.png", "rail-192.png", "rail-512.png", "style.css", "worker.mjs"]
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
