import {test} from 'node:test'
import assert from 'node:assert/strict'
import {serve} from './server.mjs'
import {meta,run} from './engine.mjs'
import {csv} from './util.mjs'

test('CSV quoting and malformed input',()=>{
 assert.deepEqual(csv('a,b\r\n1,"a,b"'),[{a:'1',b:'a,b'}])
 assert.throws(()=>csv('a,b\n"no'))
})
test('HTTP, origin protection, sample, history and erasure',async t=>{
 const s=await serve(0,true)
 t.after(()=>s.close())
 const url='http://127.0.0.1:'+s.address().port
 const page=await (await fetch(url)).text()
 const token=page.match(/name="session" content="(\w+)"/)[1]
 const request=(path,method='GET',data,headers={})=>fetch(url+'/api/'+path,{method,headers:{'x-session':token,'Content-Type':'application/json',...headers},body:JSON.stringify(data)})
 assert.equal((await fetch(url+'/api/history')).status,403)
 assert.equal((await request('run','POST',{}, {origin:'http://elsewhere.test'})).status,403)
 assert.equal((await request('run','POST',null)).status,400)
 const r=await request('run','POST',sample),out=await r.json()
 assert.equal(r.status,200,out.error)
 assert.ok(out.title)
 if(meta.persist!==false){
   const rows=await(await request('history')).json()
   assert.equal(rows[0].id,out.id)
   assert.equal((await(await request('history/'+out.id)).json()).title,out.title)
   assert.equal((await request('history/'+out.id,'DELETE')).status,200)
   assert.equal((await request('history/'+out.id)).status,404)
 }else assert.deepEqual(await(await request('history')).json(),[])
})
const sample={"profile":"Slides","action":"state"}
test('only allowlisted decks',async()=>{assert.equal((await run(sample)).deck.length,4);await assert.rejects(run({profile:'Terminal'}));await assert.rejects(run({live:true},{testing:true}))})
