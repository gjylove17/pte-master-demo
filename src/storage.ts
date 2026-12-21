import type {Data, Round} from './learning'
import {day,defaultState,modes} from './learning'
import {aliases,canonical,books,allWords as words} from './books'
import {validateTask} from './tasks'

const key='pte-master.study.v1'+(window.ptem?'.'+window.ptem.id:'')
const known=new Set(words.map(w=>w.id))
const validDate=(d:unknown)=>typeof d==='string' && /^\d{4}-\d\d-\d\d$/.test(d) && day(new Date(d+'T12:00:00'))===d
const count=(n:number)=>Number.isSafeInteger(n) && n>=0
function validRound(r:Round,complete:boolean){
  if(!r || !Object.hasOwn(modes,r.mode) || typeof r.title!=='string' || r.title.length>150
     || !count(r.size) || !r.size || r.size>known.size || !count(r.misses)
     || typeof r.sentence!=='boolean' || typeof r.added!=='boolean'
     || !Array.isArray(r.queue) || !Array.isArray(r.answers) || complete!==(r.queue.length===0))return false
  if(r.sentence && r.answers.at(-1)?.id!==r.queue[0]?.id)return false
  if(r.answers.some(a=>!count(a.errors) || typeof a.skipped!=='boolean' || typeof a.added!=='boolean'))return false
  const all=[...r.answers,...r.queue.slice(r.sentence?1:0)]
  const unique=all.filter(a=>!a.extra)
  return all.length<=2*r.size && unique.length===r.size && new Set(unique.map(a=>a.id)).size===r.size
    && all.every(a=>known.has(a.id)&&typeof a.extra==='boolean')
}
export function parseBackup(raw:string):Data{
  const data:Data=JSON.parse(raw)
  const {settings:s,records}=data
  const invalid=()=>{throw Error('文件格式有误，请选择从 PTE MASTER 导出的学习备份。')}
  if(data.schema!==1 || typeof data.revision!=='string' || !s || !records || typeof records!=='object'
     || Array.isArray(records) || !['us','uk'].includes(s.accent) || !['light','dark'].includes(s.theme)
     || ![0.5,0.75,1,1.25,1.5].includes(s.speed) || ![5,8,10,15].includes(s.seconds))invalid()
  if(data.bookId!==undefined&&(typeof data.bookId!=='string'||!Object.hasOwn(books,data.bookId)))invalid()
  if(data.tasks!==undefined&&(!data.tasks||typeof data.tasks!=='object'||Array.isArray(data.tasks)
    ||Object.entries(data.tasks).some(([id,t])=>!validateTask(id,t))))invalid()
  // Older pilot backups used r- IDs for some words now present in the full vocabulary.
  for(const [from,to] of aliases){
    if(!Object.hasOwn(records,from))continue
    if(Object.hasOwn(records,to))invalid()
    records[to]=records[from]
    delete records[from]
  }
  for(const round of [data.current,data.last]){
    if(round&&Array.isArray(round.answers)&&Array.isArray(round.queue)){
      for(const item of [...round.answers,...round.queue])item.id=canonical(item.id)
    }
  }
  for(const [id,e] of Object.entries(records)){
    if(!known.has(id)||!e||!count(e.correct)||!count(e.wrong)||!count(e.step)||e.step>3
      || typeof e.skipped!=='boolean'||typeof e.active!=='boolean'
      || !Array.isArray(e.passes)||!e.passes.every(validDate)||e.passes.length>2
      || !Array.isArray(e.misses)||e.misses.length>20||!e.misses.every(m=>validDate(m.date)&&typeof m.text==='string'&&m.text.length<=64)
      || [e.learned,e.due,e.lastError,e.reviewed].some(d=>d!==undefined&&!validDate(d)))invalid()
  }
  if((data.last&&!validRound(data.last,true)) || (data.current&&!validRound(data.current,false)))invalid()
  return data
}
export function loadData():Data{
  const raw=localStorage.getItem(key)
  return raw ? parseBackup(raw) : defaultState()
}
export function persist(prev:Data,next:Data){
  const old=localStorage.getItem(key)
  if((old?JSON.parse(old).revision:'initial')!==prev.revision)throw Error('另一个页面更新了学习记录。请刷新后继续。')
  next.revision=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
  localStorage.setItem(key,JSON.stringify(next))
}
export function exportData(data:Data){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
  a.download='PTE-MASTER-'+day()+'.json'
  a.click()
  window.setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
