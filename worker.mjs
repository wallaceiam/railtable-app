import {buildIndex,plan} from './planner.mjs'

async function read(file) {
  const response=await fetch('./data/'+file)
  if (!response.ok) throw new Error('Timetable not available')
  const stream=response.body.pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).json()
}

let activeDay, index
let latest=0
let queue=Promise.resolve()
self.onmessage=({data:{id,query,meta}})=>{
  latest=id
  queue=queue.then(async()=>{
    if (latest!==id) return
    const params=new URLSearchParams(query)
    const date=params.get('date')
    if (activeDay!==date) {
      activeDay=null
      index=null
      index=await buildIndex(meta,date,read)
      activeDay=date
    }
    if (latest===id) postMessage({id,paths:plan(index,meta.waits,params)})
  }).catch(error=>{
    console.error(error)
    postMessage({id,error:true})
  })
}
