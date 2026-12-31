// Install a complete snapshot before retiring the previous timetable.
const prefix='railtable:'+self.registration.scope+':'
const version=prefix+'c76598736f6e653c1779'
const files=["OFL.txt", "app.js", "data/018389b2955ea60a7080.json.gz", "data/05ea1663fbb63adc4f2e.json.gz", "data/0ef854d4070e31625f57.json.gz", "data/1b292cdefdab1ed85b08.json.gz", "data/238cdcfe4821a60c282e.json.gz", "data/24debb80d599bb680657.json.gz", "data/29b33cde1e284d9917ea.json.gz", "data/2dd60b1ea9d8ef8b9571.json.gz", "data/387622f47ff5d9863be6.json.gz", "data/47d71d48ecf2e7069b75.json.gz", "data/52d581b0ac55c5b5918b.json.gz", "data/548f353cc5f14cb943b9.json.gz", "data/5544afbb625541f6a8cd.json.gz", "data/55f8efb0331201b86154.json.gz", "data/640f5e41b3abe5d38249.json.gz", "data/67f96dbafb1e92ee8d2c.json.gz", "data/6b72cabc2cae73b136e9.json.gz", "data/8670064d36fdbff8bcef.json.gz", "data/88cbfb4381771b8538dd.json.gz", "data/89157ee688f5dbf21608.json.gz", "data/8bf4c5294126d675cfef.json.gz", "data/929767bed0aa88dbcd01.json.gz", "data/92a58546deda694f1cc2.json.gz", "data/a48aa73d9692bf80cd66.json.gz", "data/a83a1d99e646b88ae4c6.json.gz", "data/abdc5749ff10b28e8943.json.gz", "data/b4b1b6f3ead1a71c1cc2.json.gz", "data/c36abac89cbc74fa0742.json.gz", "data/c59f4c630d7b42e4af31.json.gz", "data/d3407aa14f9db772c539.json.gz", "data/de604b478eb879a8e34e.json.gz", "data/e2420e05c785d96ddfa5.json.gz", "data/e539199d7fccc25e986b.json.gz", "data/e7b466fc44e7ee2437fe.json.gz", "data/e8732bf045d55de2141e.json.gz", "data/ecac03f53ba44383f524.json.gz", "data/f4ae6890de7ed635774a.json.gz", "data/f6c68f12288e01184722.json.gz", "data/f852099bd27c56304e38.json.gz", "data/manifest.json", "geist.woff2", "index.html", "london.svg", "manifest.webmanifest", "planner.mjs", "rail-180.png", "rail-192.png", "rail-512.png", "style.css", "worker.mjs"]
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
