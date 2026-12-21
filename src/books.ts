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
export const books={
  main:{title:'PTE 学术词汇',words:main,subtitle:'Academic'},
  intensive:{title:'阅读专项词书',words:list('reading'),subtitle:'Reading'},
  listening:{title:'听力专项词书',words:list('listening'),subtitle:'Listening'},
  writing:{title:'写作专项词书',words:list('writing'),subtitle:'Writing'},
  speaking:{title:'口语专项词书',words:list('speaking'),subtitle:'Speaking'},
  advanced:{title:'八炸进阶词汇',words:list('bazha'),subtitle:'79+'},
  supplement:{title:'综合扩展词汇',words:list('supplement'),subtitle:'Further'},
  reading:{title:'阅读填空词汇',words:reading.map(w=>({...w,id:canonical(w.id)})),subtitle:'Cloze'}
}
export type BookId=keyof typeof books
export function selected(data:Data){
  const {title,words:book}=books[data.bookId??'main']
  return {title,book,topics:Array.from(new Set(book.flatMap(w=>w.topics)))}
}
