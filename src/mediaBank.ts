import bank from './media.json'
import type {Task} from './learning'
export const kinds={listening:['WFD','SST','FIB-L','HIW'],speaking:['RA','RS','DI','RL','ASQ']} as const
export type Area=keyof typeof kinds
export type Mode=typeof kinds[Area][number]
type Base={id:string;title:string}
export type Diagram=Base&{type:'DI';chart_type:string;data_table:{labels:string[];values:number[];unit:string}
  image_description_zh:string;key_trends_zh:string[];model_answer:string;useful_expressions:string[]}
export type Exercise=Diagram|Base&(
  {type:'WFD'|'RS';sentence:string;translation_zh:string;key_words:string[];chunk_notes?:string}|
  {type:'HIW';display_transcript:string;correct_transcript:string;errors:number[]}|
  {type:'FIB-L';transcript:string;full_transcript:string;blanks:{blank:number;correct_answer:string;explanation_zh:string}[]}|
  {type:'SST';transcript:string;key_points:string[];reference_summary:string;useful_expressions:string[]}|
  {type:'RA';passage:string;chunk_notes:string;stress_words:string[];translation_zh:string;difficult_words:{word:string;phonetic_us:string;phonetic_uk:string;meaning_zh:string}[]}|
  {type:'RL';transcript:string;model_retell:string;key_points_zh:string[];useful_expressions:string[]}|
  {type:'ASQ';question:string;answer:string;acceptable_answers:string[];explanation_zh:string})
const all=bank as unknown as Exercise[]
export const isOral=(t:Mode)=>(kinds.speaking as readonly string[]).includes(t)
export const media={listening:all.filter(q=>!isOral(q.type)),speaking:all.filter(q=>isOral(q.type))}
export const mediaById=new Map(all.map(q=>[q.id,q]))
export const titles:Record<Mode,string>={WFD:'听写句子',SST:'听力总结','FIB-L':'听力填空',HIW:'选出错词',RA:'朗读短文',RS:'复述句子',DI:'描述图像',RL:'复述讲座',ASQ:'简短问答'}
export const directions:Record<Mode,string>={
  WFD:'听完写下完整句子。练习核对忽略大小写和标点，保留词序。',SST:'听讲座，用英文概括主要内容。写完后对照参考总结和要点。',
  'FIB-L':'听录音，在文中逐空输入听到的词。',HIW:'点击与录音不一致的单词，再次点击可以取消。',
  RA:'朗读下方短文，录音后回听，检查停顿、重音和发音。',RS:'先听一句话，再尽量完整地复述。',DI:'观察图示，用英语概括主题和关键数据。',
  RL:'先听完整讲座，记下关键词，再用自己的话复述。',ASQ:'听问题，用一个或几个词回答。可录音，也可键入答案。'
}
export function promptText(q:Exercise){
  switch(q.type){
    case 'DI':return ''
    case 'ASQ':return q.question
    case 'FIB-L':return q.full_transcript
    case 'HIW':return q.correct_transcript
    case 'RA':return q.passage
    case 'RS':case 'WFD':return q.sentence
    default:return q.transcript
  }
}
export const empty=(q:Exercise)=>q.type==='HIW'?[]:q.type==='FIB-L'?q.blanks.map(()=>''):['']
export const tokens=(s:string)=>s.toLowerCase().replace(/[’‘]/g,"'").match(/[a-z0-9]+(?:['-][a-z0-9]+)*/g)??[]
export const equal=(a:string,b:string)=>tokens(a).join(' ')===tokens(b).join(' ')
export function compare(reference:string,attempt:string){
  const a=tokens(reference),b=tokens(attempt).slice(0,250)
  const d=Array.from({length:a.length+1},()=>new Uint16Array(b.length+1))
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
    d[i][j]=a[i-1]===b[j-1]?d[i-1][j-1]+1:Math.max(d[i-1][j],d[i][j-1])
  }
  const hits=new Set<number>(),found=new Set<number>()
  let i=a.length,j=b.length
  while(i&&j){
    if(a[i-1]===b[j-1]){hits.add(--i);found.add(--j)}
    else if(d[i-1][j]>d[i][j-1])i--
    else j--
  }
  return {hits,found,a,b}
}
export function matches(q:Exercise,a:string[]):boolean|undefined{
  switch(q.type){
    case 'WFD':return equal(q.sentence,a[0])
    case 'ASQ':return a[0].trim()?q.acceptable_answers.concat(q.answer).some(s=>equal(s,a[0])):undefined
    case 'FIB-L':return q.blanks.every((b,i)=>equal(a[i],b.correct_answer))
    case 'HIW':return a.length===q.errors.length&&q.errors.every(i=>a.includes(String(i)))
  }
}
export function flagged(q:Exercise,t?:Task){
  const last=t?.attempts?.at(-1)
  return t?.practice??(!!last&&matches(q,last.answers)===false)
}
export function validMedia(q:Exercise,t:Task){
  const valid=(a:string[])=>Array.isArray(a)&&a.every(s=>typeof s==='string'&&s.length<=6000)
    &&(q.type==='HIW'?new Set(a).size===a.length&&a.every(k=>/^\d+$/.test(k)&&Number(k)<q.display_transcript.split(/\s+/).length):a.length===empty(q).length)
  return !!t&&typeof t==='object'&&!Array.isArray(t)&&(t.practice===undefined||typeof t.practice==='boolean')
    &&(t.favorite===undefined||typeof t.favorite==='boolean')&&(t.picks===undefined||valid(t.picks))
    &&(t.attempts===undefined||Array.isArray(t.attempts)&&t.attempts.length<=5&&t.attempts.every(x=>Number.isSafeInteger(x.time)&&valid(x.answers)))
}
