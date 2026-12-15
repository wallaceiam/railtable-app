// Each profile is a departure-sorted list of connections. Retain a departure
// only if it arrives earlier or needs fewer changes than a later departure.
const finish = path => path.at(-1)[3]
const descending = paths => [...paths].sort(([a],[b]) => b-a)
function profile(paths) {
  const kept = []
  for (const [time,path] of descending(paths)) {
    const prev = kept.at(-1)?.[1]
    if (!prev || finish(path)<finish(prev) ||
        (finish(path)===finish(prev) && path.length<prev.length)) kept.push([time,path])
  }
  return kept.reverse()
}

function after(list, minute) {
  let lo=0, hi=list.length
  while (lo<hi) {
    const mid=(lo+hi)>>1
    if (list[mid][0]<minute) lo=mid+1
    else hi=mid
  }
  return list[lo]?.[1]
}

function entry(map,key,make) {
  if (!map.has(key)) map.set(key,make())
  return map.get(key)
}

export async function buildIndex(meta,date,read) {
  if (!(date in meta.days)) throw new Error('Date outside timetable')
  const index=new Map()
  const days=[-1,0,1].map(offset=>new Date(Date.parse(date)+offset*86400000).toISOString().slice(0,10))
  const files=new Set(days.flatMap(day=>meta.days[day]||[]))
  const groups=[]
  // Preserve original service order for tie-breaking. Skip unloaded dates.
  for (const file of files) {
    for (const [order,calendar,trips] of await read(file)) {
      for (let i=0;i<3;i++) {
        if (calendar.includes(days[i])) groups.push([i-1,order,trips])
      }
    }
  }
  groups.sort((a,b)=>a[0]-b[0] || a[1]-b[1])
  for (const [offset,,trips] of groups) {
    const shift=1440*offset
    for (const [line,head,stops] of trips) {
      for (let i=1;i<stops.length;i++) {
        const [code,arrival]=stops[i]
        if (arrival>=0 && arrival+shift>=0)
          entry(index,code,()=>[]).push([arrival+shift,i,stops,shift,line,head])
      }
    }
  }
  return index
}

export function plan(index,waits,params) {
  const start=params.get('from'), end=params.get('to')
  const rounds=Number(params.get('changes'))+1
  const avoid=new Set(params.getAll('avoid')), exclude=new Set(params.getAll('exclude'))
  const options=new Map(), best=new Map()
  let frontier=new Map([[end,[]]])
  for (let round=1;round<=rounds && frontier.size;round++) {
    const candidates=new Map()
    for (const [dest,connections] of frontier) {
      if (round>1 && avoid.has(dest)) continue
      for (const [arr,i,stops,shift,line,head] of index.get(dest)||[]) {
        const tail=round===1 ? [] : after(connections,arr+(waits[dest]??5))
        if (!tail) continue
        const arrival=tail.length ? finish(tail) : arr
        for (let k=0;k<i;k++) {
          const [src,,raw,boarding]=stops[k], dep=raw+shift
          if (raw<0 || dep<0 || dep>=arr || src===end) continue
          if (src===start ? dep>=1440 : round===rounds) continue
          const prior=best.has(src) && after(best.get(src),dep)
          if (prior && finish(prior)<=arrival) continue
          if (src===start && exclude.size && exclude.has(tail.map(l=>l[0]).join(',')||'direct')) continue
          const paths=src===start ? options : entry(candidates,src,()=>new Map())
          if (paths.has(dep) && finish(paths.get(dep))<=arrival) continue
          if (tail.some(leg=>leg[2]===src)) continue
          paths.set(dep,[[src,dep,dest,arr,line,head,boarding,stops[i][3]],...tail])
        }
      }
    }
    frontier=new Map()
    for (const [src,paths] of candidates) {
      frontier.set(src,profile(paths))
      for (const [dep,path] of best.get(src)||[]) if (!paths.has(dep)) paths.set(dep,path)
      best.set(src,profile(paths))
    }
  }
  const keep=[], earliest=new Map()
  for (const [,path] of descending(options)) {
    const n=path.length, arrival=finish(path)
    if (n===1 || ![...earliest].some(([legs,t])=>legs<=n && t<=arrival)) {
      keep.push(path)
      earliest.set(n,Math.min(arrival,earliest.get(n)??Infinity))
    }
  }
  return keep.reverse()
}
