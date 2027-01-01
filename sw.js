// Install a complete snapshot before retiring the previous timetable.
const prefix='railtable:'+self.registration.scope+':'
const version=prefix+'6afcb2b9d7792b377459'
const files=["OFL.txt", "app.js", "data/04df669f3863a9aa6f19.json.gz", "data/0ecbe5ae939c35e9f11c.json.gz", "data/132920bf6bb41d2c22f8.json.gz", "data/1c304ae07a6087481369.json.gz", "data/1e69656498b463568422.json.gz", "data/296b1b6882637f429acc.json.gz", "data/29b33cde1e284d9917ea.json.gz", "data/2e4d9c3607980efa274f.json.gz", "data/317d14e6f5f2da411229.json.gz", "data/40a3f3413808cb858432.json.gz", "data/4f19e6948971c8f2b1ef.json.gz", "data/4fa622135b9a3321909a.json.gz", "data/66ae31eaddb16752a45b.json.gz", "data/6b7a776633ea77fe3d90.json.gz", "data/7407459018a2c9a33df9.json.gz", "data/7e79ee0ed4f89b501b1d.json.gz", "data/849d22697d54034b65e4.json.gz", "data/8749b185a3e63ecc4ce8.json.gz", "data/88c1848809baef464f00.json.gz", "data/8cbca1c8ef0822872f1f.json.gz", "data/8e10bcfe136537f8ae7c.json.gz", "data/a23b02249c6e0e706554.json.gz", "data/ad1bdae0f4281b2dd0ab.json.gz", "data/aecde0b1227b11f4e068.json.gz", "data/b536b689beacc36898df.json.gz", "data/b93144623ee7669a1fa0.json.gz", "data/bfd60764f36304ab1758.json.gz", "data/c73732beb1e999593eb9.json.gz", "data/cc4245c4454ef5d83859.json.gz", "data/d116c3ea31f85a91e0a2.json.gz", "data/d1fcd039c1a11df63427.json.gz", "data/d205d1aa73d3d5dfe3e1.json.gz", "data/da80ada381d86dc734c9.json.gz", "data/db954d652ed6e6dd79da.json.gz", "data/e711de7bd7636df42fd6.json.gz", "data/e8989dd3f3292f434fcd.json.gz", "data/edfe8a402848731205e3.json.gz", "data/f4e81e14681a2edb4628.json.gz", "data/f84c19170ec72b52f442.json.gz", "data/manifest.json", "geist.woff2", "index.html", "london.svg", "manifest.webmanifest", "planner.mjs", "rail-180.png", "rail-192.png", "rail-512.png", "style.css", "worker.mjs"]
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
