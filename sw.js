// Install a complete snapshot before retiring the previous timetable.
const prefix='railtable:'+self.registration.scope+':'
const version=prefix+'a106bafe081f38c7a91a'
const files=["OFL.txt", "app.js", "data/03770f361ac378821c75.json.gz", "data/041ae72f6baeb4e9efb8.json.gz", "data/06f32d5de0ff5120f71e.json.gz", "data/0d776076575206614c60.json.gz", "data/15e64cffc13eb6b17479.json.gz", "data/190ac9662fc24fb22d51.json.gz", "data/253ab66b69fb3e2e3886.json.gz", "data/35f400791d7c87e6c07a.json.gz", "data/373e6c9fc464e5a3c802.json.gz", "data/47c53ef0532bb2fec4c8.json.gz", "data/5501829da1eba11648d7.json.gz", "data/57a76e0c3bdcd06e7cf3.json.gz", "data/57ff27bc0f952caffbaa.json.gz", "data/640fcd7dedd1d7c64984.json.gz", "data/643f83844bd569352f74.json.gz", "data/65a24e35c940e990d299.json.gz", "data/6a5b2467eee837bde8d5.json.gz", "data/733f904bdb1d02fce24d.json.gz", "data/778e6b542eabfefc7ee0.json.gz", "data/7f91fee2b3b48aa3cbee.json.gz", "data/923937cdaefeb0b9a5bf.json.gz", "data/94456ece4812e7ebedcd.json.gz", "data/9a0275977a3f81650b14.json.gz", "data/9f3151970642f7cbdf54.json.gz", "data/a0910f8820b4704906b9.json.gz", "data/a604be4ea5ac9a159ab3.json.gz", "data/cc15a27f3f8e2a025fbd.json.gz", "data/cc2ef32906362030aa92.json.gz", "data/d02cbb348991598f289f.json.gz", "data/d56bb8be1acf53df2d98.json.gz", "data/dbd96d525157e8944b5a.json.gz", "data/dc3f75eef8218941205d.json.gz", "data/ddaff949ab89ebc7c373.json.gz", "data/e4eaa230694d2e3da972.json.gz", "data/e4eb08342ac33116ed76.json.gz", "data/f062b84cef45f5423b64.json.gz", "data/f083f0d60d1f4daccf85.json.gz", "data/f226bcc95f41b33349c9.json.gz", "data/manifest.json", "geist.woff2", "index.html", "london.svg", "manifest.webmanifest", "planner.mjs", "rail-180.png", "rail-192.png", "rail-512.png", "style.css", "worker.mjs"]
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
