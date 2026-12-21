export type Word = {
  id:string; word:string; meaning:string; pos:string; us:string; uk:string
  caution?:string; topics:string[]; sentence:string; translation:string; phrase:string; phraseZh:string
}
export type Mode = 'new' | 'review' | 'test' | 'redo' | 'extra'
export type Settings = {
  theme:'light'|'dark'; accent:'us'|'uk'; speed:number; seconds:number
}
export type Mistake = { date:string; text:string }
export type RecordEntry = {
  learned?:string; due?:string; step:number; correct:number; wrong:number
  misses:Mistake[]; lastError?:string; active:boolean; passes:string[]
  skipped:boolean; reviewed?:string
}
export type Result = { id:string; errors:number; skipped:boolean; added:boolean; extra:boolean }
export type Round = {
  mode:Mode; title:string; size:number; queue:{id:string; extra:boolean}[]
  answers:Result[]; misses:number; added:boolean; sentence:boolean
}
export type Task = {
  practice?:boolean; favorite?:boolean; draft?:string; picks?:string[]
  attempts?:{time:number;answers:string[]}[]
}
export type Data = {
  bookId?:import('./books').BookId; tasks?:Record<string,Task>
  schema:1; revision:string; settings:Settings; records:Record<string,RecordEntry>
  current?:Round; last?:Round
}
export const modes:Record<Mode,string> = {
  new:'背新词',review:'复习到期词',test:'错词验收',redo:'再练错词',extra:'自由复习'
}
export const defaultState = ():Data => ({
  schema:1, revision:'initial', records:{},
  settings:{theme:'light',accent:'us',speed:1,seconds:8}
})
// Calendar dates use the learner's local time, including across DST boundaries.
export function day(date=new Date()){
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
}
export function after(date:string, n:number) {
  const d=new Date(date+'T12:00:00')
  d.setDate(d.getDate()+n)
  return day(d)
}
export function shuffled<T>(source:T[]){
  const list=source.slice()
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    const tmp=list[i]
    list[i]=list[j]
    list[j]=tmp
  }
  return list
}
export function dueWords(data:Data,today:string){
  const r=data.records
  return shuffled(Object.keys(r).filter(id=>r[id].due && r[id].due!<=today))
    .sort((a,b)=> Number(r[b].skipped)-Number(r[a].skipped)
      || Number(r[b].active)-Number(r[a].active)
      || (r[b].lastError||'').localeCompare(r[a].lastError||'')
      || r[b].wrong-r[a].wrong || r[a].due!.localeCompare(r[b].due!))
}
export function makeRound(mode:Mode, ids:string[], title:string):Round{
  if(!ids.length || new Set(ids).size!==ids.length) throw Error('请重新选择练习数量')
  return {mode,title,size:ids.length,queue:ids.map(id=>({id,extra:false})),
    answers:[],misses:0,added:false,sentence:false}
}
export function doneCount(round:Round){
  return round.answers.filter(x=>!x.extra).length
}
export function normalize(text:string){
  return text.trim().toLowerCase().replace(/[‐‑–—]/g,'-')
}
function currentEntry(data:Data){
  const id=data.current!.queue[0].id
  return data.records[id]??={step:0,wrong:0,correct:0,misses:[],active:false,passes:[],skipped:false}
}
// Apply these mutations to a fresh snapshot. A single save commits both queue and history.
export function recordFailure(data:Data, spelling:string, today:string) {
  const round=data.current!
  if(round.sentence) return
  const entry=currentEntry(data)
  if(!entry.active) round.added=true
  round.misses++
  entry.wrong++
  entry.lastError=today
  entry.misses.unshift({date:today,text:spelling.trim().slice(0,64)})
  entry.misses.length=Math.min(20,entry.misses.length)
  entry.active=true
  entry.passes=[]
  entry.due=after(today,1)
  entry.step=0
}
export function finishSpelling(data:Data, skipped:boolean, today:string) {
  const round=data.current!
  if(round.sentence) return
  const entry=currentEntry(data)
  const {id,extra}=round.queue[0]
  const firstLearn=!entry.learned
  entry.learned??=today
  entry.skipped=skipped
  if(!skipped) entry.correct++
  const failed=!!round.misses || skipped
  if(firstLearn || failed){
    entry.step=0
    entry.due=after(today,1)
  } else if(!extra && entry.due && entry.due<=today){
    // Review on days 1, 3, 7. Late reviews keep a gap of 2 or 4 calendar days.
    entry.step=Math.min(entry.step+1,3)
    entry.due=entry.step===1?after(today,2):entry.step===2?after(today,4):undefined
    entry.reviewed=today
  }
  if(round.mode==='test' && !extra && !failed && entry.active
      && entry.lastError!==today && !entry.passes.includes(today)){
    entry.passes.push(today)
    if(entry.passes.length>=2) entry.active=false
  }
  round.answers.push({id,errors:round.misses,skipped,added:round.added,extra})
  round.sentence=true
  // A single same-round recall follows two intervening words, if available.
  if(failed && !extra && !skipped && (round.mode==='review'||round.mode==='new') &&
      round.queue.slice(1).filter(item=>!item.extra).length>=2){
    round.queue.splice(3,0,{id,extra:true})
  }
}
export function advance(data:Data){
  const round=data.current!
  if(!round.sentence) return
  round.queue.shift()
  round.sentence=false
  round.misses=0
  round.added=false
  if(round.queue.length===0){
    data.last=round
    delete data.current
  }
}
