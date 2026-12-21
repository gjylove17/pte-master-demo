import main from './words.json'
import reading from './readingBook.json'
import extra from './skillBooks.json'
import type {Data,Word} from './learning'

const course:Word[]=[...main,...extra.entries]
const wordIds=new Map(course.map(w=>[w.word.toLowerCase(),w.id]))
export const aliases=new Map(reading.flatMap(w=>{
  const match=wordIds.get(w.word.toLowerCase())
  return match&&match!==w.id?[[w.id,match] as const]:[]
}))
export const canonical=(id:string)=>aliases.get(id)??id
export const allWords:Word[]=[...course,...reading.filter(w=>w.id.startsWith('r-')&&!aliases.has(w.id))]
export const byId=new Map(allWords.map(w=>[w.id,w]))
function list(id:keyof typeof extra.lists){
  return extra.lists[id].map(([key,topic])=>({...byId.get(key)!,topics:[topic]}))
}
export const bookIds=new Set(allWords.map(w=>w.id))
export const books:Record<string,{title:string;words:Word[];subtitle:string}>={
  main:{title:'PTE 学术词汇',words:main,subtitle:'Academic'},
  intensive:{title:'阅读专项词书',words:list('reading'),subtitle:'Reading'},
  listening:{title:'听力专项词书',words:list('listening'),subtitle:'Listening'},
  writing:{title:'写作专项词书',words:list('writing'),subtitle:'Writing'},
  speaking:{title:'口语专项词书',words:list('speaking'),subtitle:'Speaking'},
  advanced:{title:'八炸进阶词汇',words:list('bazha'),subtitle:'79+'},
  supplement:{title:'综合扩展词汇',words:list('supplement'),subtitle:'Further'},
  reading:{title:'阅读填空词汇',words:reading.map(w=>({...w,id:canonical(w.id)})),subtitle:'Cloze'}
}

export type BookId=string
export type ImportedWords={word:string;meaning_zh:string;pos:string;ipa_us:string;ipa_uk:string;example_en:string;example_zh:string;topic:string;source:string}
const additions=new Map<string,Word>()
export const extraBookIds:string[]=[]
const subtitles:Record<string,string>={'pte-1200':'PTE 1200',junior:'Junior',senior:'Senior',cet4:'CET-4',cet6:'CET-6'}
export function registerBook(id:string,title:string,rows:ImportedWords[]){
  const old=books[id]
  const book=old?[...old.words]:[]
  const seen=new Set(book.map(w=>w.id))
  rows.forEach((r,i)=>{
    const spell=r.word.toLowerCase()
    const matched=wordIds.get(spell)
    const signature=spell+'\0'+r.pos.toLowerCase()
    let w=(matched?byId.get(matched):undefined)??additions.get(signature)
    if(!w){
      w={id:'new-'+id+'-'+(i+1),word:r.word,meaning:r.meaning_zh,pos:r.pos,us:r.ipa_us,uk:r.ipa_uk,
        topics:[r.topic||title],sentence:r.example_en,translation:r.example_zh,phrase:'',phraseZh:''}
      additions.set(signature,w)
      allWords.push(w);byId.set(w.id,w);bookIds.add(w.id)
    }
    if(!seen.has(w.id)){
      seen.add(w.id)
      book.push({...w,topics:[r.topic||title]})
    }
  })
  books[id]={title:old?.title??title,words:book,subtitle:old?.subtitle??subtitles[id]??'Collection'}
  if(!old)extraBookIds.push(id)
}

export function selected(data:Data){
  const {title,words:book}=books[data.bookId??'main']
  return {title,book,topics:Array.from(new Set(book.flatMap(w=>w.topics)))}
}
