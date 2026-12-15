// Install a complete snapshot before retiring the previous timetable.
const prefix='railtable:'+self.registration.scope+':'
const version=prefix+'a0aaa916e883fd757f45'
const files=["OFL.txt", "app.js", "data/0f231bb844297663c2f4.json.gz", "data/1284466eaf382dbf2493.json.gz", "data/168b8501f3f4343b3daf.json.gz", "data/1a89b20108dee1220792.json.gz", "data/1fdc14b2ea923fdf89d2.json.gz", "data/42fbf8d0466b9cadd5c7.json.gz", "data/4d8baf2188a6378bd3bd.json.gz", "data/57c966dc00e9d165dd5c.json.gz", "data/5a39948388320237f8c6.json.gz", "data/6189934ff9857df98c83.json.gz", "data/662697f5c07549b14b0a.json.gz", "data/70bb3723a228cd84d64a.json.gz", "data/7e8055af8aa9eb7261de.json.gz", "data/8600068ee43accbba61e.json.gz", "data/9702881908c1b389542c.json.gz", "data/a31789c72812bd08276a.json.gz", "data/a99bb2b24c8bccc4b7a8.json.gz", "data/ac8c003353a804485fdd.json.gz", "data/b506cb140b0be8d69f7a.json.gz", "data/c6db99e1dce1adf8f7d1.json.gz", "data/c7798ab3218321d9b8e1.json.gz", "data/d785b06bef0fcc53d2f0.json.gz", "data/e0c53050498d13568e38.json.gz", "data/e837e653d63bb8b8817a.json.gz", "data/f1cd6a0aa91afb58a80a.json.gz", "data/f485bb3597fb7d7e3b06.json.gz", "data/f92c72379a26a7cbcf7c.json.gz", "data/fdca2a4b8e8e73a4eca1.json.gz", "data/manifest.json", "geist.woff2", "index.html", "london.svg", "manifest.webmanifest", "planner.mjs", "rail-180.png", "rail-192.png", "rail-512.png", "style.css", "worker.mjs"]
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
