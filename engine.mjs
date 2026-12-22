import {check,value,csv,rng,localModel} from './util.mjs'
export const meta={"name":"FlowBridge","port":4319,"persist":false,"assets":[]}
import {randomInt,randomBytes} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
const decks={Slides:['Previous','Next','First','Last'],Browser:['Back','Forward','Zoom in','Zoom out'],Editor:['Find','Escape','Home','End'],Media:['Play or pause','Forward 5s','Back 5s','Fullscreen']}
const live=process.env.FLOW_DESKTOP==='yes'&&process.platform==='win32'&&!process.argv[1]?.endsWith('test.mjs')
const code=String(randomInt(10000000,100000000)),session=randomBytes(24).toString('hex')
let attempts=0,paired=false,busy=false,expires=0
if(live)console.log('FlowBridge pairing code (keep private): '+code)
export async function run(d,{testing=false}={}){
 const state=(profile,note)=>({title:profile,profile,deck:decks[profile]||[],note,save:false})
 if(!d.live){
  check(Object.hasOwn(decks,d.profile),'Unknown practice profile')
  return state(d.profile,'Practice')
 }
 check(live&&!testing,'Windows receiver disabled. Start in desktop mode following README.')
 if(d.action==='pair'){
  check(attempts<6&&!paired,'Restart receiver for a new code')
  attempts++
  check(d.pin===code,'Invalid code')
  paired=true;expires=Date.now()+1800000
  return {save:false,key:session}
 }
 check(paired&&d.key===session&&Date.now()<expires,'Disconnected or expired. Restart receiver.')
 if(d.action==='stop'){paired=false;attempts=6;return {save:false,stopped:true}}
 check(!busy,'Wait for the previous action.')
 const index=d.action==='state'?-1:d.index
 check(Number.isInteger(index)&&index>=-1&&index<=3,'Invalid action')
 check(index===-1||Object.hasOwn(decks,d.profile),'Choose a supported application')
 busy=true
 try{
  const {stdout}=await promisify(execFile)('powershell.exe',['-NoProfile','-NonInteractive','-File',fileURLToPath(new URL('./desktop.ps1',import.meta.url)),index===-1?'Detect':d.profile,String(index)],{windowsHide:true,timeout:8000})
  const profile=stdout.trim()
  check(Object.hasOwn(decks,profile)||profile==='Unsupported','Unexpected receiver output')
  return state(profile,profile==='Unsupported'?'Switch to a supported foreground application.':index===-1?'Ready':profile!==d.profile?'Focus changed. No key sent.':'Key dispatched')
 }finally{busy=false}
}
