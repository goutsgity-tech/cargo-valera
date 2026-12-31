const version="valera-gh-shell-c8e7a93a60d1dfdf1975"
const files=["/cargo-valera/app.webmanifest","/cargo-valera/arrow-180.png","/cargo-valera/arrow-192.png","/cargo-valera/arrow-512.png","/cargo-valera/arrow-mask.png","/cargo-valera/arrow.svg","/cargo-valera/assets/index-CNUgUzHM.js","/cargo-valera/assets/index-CTkLa5b-.css","/cargo-valera/assets/inter-cyrillic-400-normal-BLGc9T1a.woff2","/cargo-valera/assets/inter-cyrillic-500-normal-D4Vwzodn.woff2","/cargo-valera/assets/inter-cyrillic-600-normal-BGBWG807.woff2","/cargo-valera/assets/inter-cyrillic-700-normal-bGtGjVdZ.woff2","/cargo-valera/assets/inter-cyrillic-800-normal-Gn5VisWc.woff2","/cargo-valera/assets/inter-latin-400-normal-BOOGhInR.woff2","/cargo-valera/assets/inter-latin-500-normal-D2bGa7uu.woff2","/cargo-valera/assets/inter-latin-600-normal-D273HNI0.woff2","/cargo-valera/assets/inter-latin-700-normal-Sckx8rpT.woff2","/cargo-valera/assets/inter-latin-800-normal-qNthNgub.woff2","/cargo-valera/contacts.svg","/cargo-valera/","/cargo-valera/mark.svg","/cargo-valera/ocr/LICENSE.txt","/cargo-valera/ocr/eng.traineddata.gz","/cargo-valera/ocr/rus.traineddata.gz","/cargo-valera/ocr/tesseract-core-lstm.wasm.js","/cargo-valera/ocr/tesseract.min.js.LICENSE.txt","/cargo-valera/ocr/worker.min.js","/cargo-valera/ocr/worker.min.js.LICENSE.txt","/cargo-valera/parcel.svg","/cargo-valera/transit.svg"]
const entries=["/cargo-valera/assets/index-CNUgUzHM.js","/cargo-valera/assets/index-CTkLa5b-.css"]
async function restoreMissing(){
  const cache=await caches.open(version)
  const saved=new Set((await cache.keys()).map(req=>new URL(req.url).pathname))
  const missing=files.filter(path=>!saved.has(path))
  if(!missing.length)return
  // Never mix a new HTML entry point with bundles from an older deployment.
  const updates=await Promise.all(missing.map(async path=>{
    const response=await fetch(path,{cache:'reload',redirect:'error'})
    if(!response.ok)throw Error('Missing file')
    if(path==='/cargo-valera/'){
      const html=await response.clone().text()
      if(!entries.every(entry=>html.includes(entry)))throw Error('New version available')
    }else if(response.headers.get('content-type')?.includes('text/html'))throw Error('Missing asset')
    return [path,response]
  }))
  await Promise.all(updates.map(([path,response])=>cache.put(path,response)))
}
self.addEventListener('message',event=>{
  if(event.data==='check-shell')event.waitUntil(restoreMissing().catch(()=>{}))
})
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(version)
    try {
      await cache.addAll(files.map(url=>new Request(url,{cache:'reload',redirect:'error'})))
      // During a rollout the host can return the previous shell or a 200 HTML fallback.
      // Keep the installed version until all its replacements are available together.
      const page=await (await cache.match('/cargo-valera/')).text()
      if (!entries.every(path=>page.includes(path))) throw Error('Mismatched application shell')
      await Promise.all(files.filter(path=>path!=='/cargo-valera/').map(async path=>{
        const resource=await cache.match(path)
        if (!resource || resource.headers.get('content-type')?.includes('text/html'))
          throw Error('Missing application asset: '+path)
      }))
    } catch (error) {
      await caches.delete(version)
      throw error
    }
    await self.skipWaiting()
  })())
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for (const key of await caches.keys()) if (key.startsWith('valera-gh-shell-') && key!==version) await caches.delete(key)
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  const request=event.request
  if (request.method!=='GET')return
  const url=new URL(request.url)
  if (url.origin!==self.location.origin)return
  const key=url.pathname==='/cargo-valera/index.html'?'/cargo-valera/':url.pathname
  if(!files.includes(key))return
  event.respondWith(caches.open(version).then(async cache=>(await cache.match(key)) || fetch(request)))
})
