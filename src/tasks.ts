import {mediaById,validMedia} from './mediaBank'
import reading from './reading.json'
import writing from './writing.json'
import original from './original.json'
import type {Task} from './learning'
type Base={id:string;title:string;source:{page?:number;question_id:string}}
export type Fill=Base&{type:'FIBD'|'FIBDD';passage:string;word_bank?:string[]
  blanks:{index:number;wordId?:string|null;answer:string;explanation_zh:string;options:{text:string;reason_zh?:string}[]}[]}
export type Order=Base&{type:'RO';segments:{label:string;text:string}[];correct_display_order:string[];explanation_zh:string}
export type Essay=Base&{type:'WE'|'SWT';prompt:string;sample:string}
export type Question=Fill|Order|Essay
const additions=original as unknown as Question[]
export const modules={
  reading:[...reading as (Fill|Order)[],...additions.filter((x):x is Fill|Order=>!('prompt' in x))],
  writing:[...writing as Essay[],...additions.filter((x):x is Essay=>'prompt' in x)]
}
export const counts={reading:modules.reading.length,writing:modules.writing.length}
const byId=new Map<string,Question>([...modules.reading,...modules.writing].map(q=>[q.id,q]))
const normalized=(x:string)=>x.normalize('NFKC').replace(/\s+/g,' ').trim().toLowerCase()
const signature=(q:Question)=>q.type+'|'+normalized('prompt' in q?q.prompt:q.type==='RO'?q.segments.map(s=>s.text).join(' '):q.passage)
const registered=new Set(Array.from(byId.values(),signature))
export function registerQuestions(batch:string,qs:Question[]){
  qs.forEach((q,i)=>{
    const id='orig-import-'+batch+'-'+(i+1)
    const sig=signature(q)
    if(byId.has(id)||registered.has(sig))return
    const row={...q,id}
    registered.add(sig)
    byId.set(id,row)
    if('prompt' in row)modules.writing.push(row)
    else modules.reading.push(row)
  })
  counts.reading=modules.reading.length
  counts.writing=modules.writing.length
}
export const correct=(q:Question)=>'prompt' in q?[]:q.type==='RO'?q.correct_display_order:q.blanks.map(x=>x.answer)
export function wrong(q:Question,t?:Task){
  const previous=t?.attempts?.at(-1)
  return !!previous&&correct(q).some((x,i)=>x!==previous.answers[i])
}
export function validateTask(id:string,t:Task){
  const exercise=mediaById.get(id)
  if(exercise)return validMedia(exercise,t)
  const q=byId.get(id)
  if(!q||!t||typeof t!=='object'||Array.isArray(t))return false
  const essay='prompt' in q
  function validAnswers(a:string[],draft=false){
    if(!q||!Array.isArray(a)||a.some(v=>typeof v!=='string'))return false
    if('prompt' in q)return a.length===1&&a[0].length<=12000
    if(a.length!==correct(q).length)return false
    if(q.type==='RO')return new Set(a).size===a.length&&a.every(v=>q.segments.some(s=>s.label===v))
    return (!q.word_bank||new Set(a.filter(Boolean)).size===a.filter(Boolean).length)
      &&a.every((v,i)=>!v&&draft||(q.word_bank??q.blanks[i].options.map(o=>o.text)).includes(v))
  }
  return (t.favorite===undefined||typeof t.favorite==='boolean')
    &&(t.draft===undefined||essay&&typeof t.draft==='string'&&t.draft.length<=12000)
    &&(t.picks===undefined||!essay&&validAnswers(t.picks,true))
    &&(t.attempts===undefined||Array.isArray(t.attempts)&&t.attempts.length<=5
      &&t.attempts.every(a=>Number.isSafeInteger(a.time)&&validAnswers(a.answers)))
}
