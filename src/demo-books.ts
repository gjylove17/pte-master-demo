import {registerBook} from './books'
const examples=[
  ['pte-1200','PTE 高频 1200','summarize','概括','Summarize the report in two sentences.','用两句话概括这份报告。'],
  ['junior','初中词汇','ticket','票','I kept the ticket in my pocket.','我把票放在口袋里。'],
  ['senior','高中词汇','confidence','信心','Practice gave Mei more confidence.','练习让梅更有信心。'],
  ['cet4','大学英语四级','efficient','高效的','A shared calendar makes planning more efficient.','共享日历让规划更高效。'],
  ['cet6','大学英语六级','resilient','有韧性的','Native plants are resilient in dry weather.','本地植物在干旱天气里也很有韧性。']
]
export function loadDemoBooks(){
  for(const [id,title,word,meaning_zh,example_en,example_zh] of examples){
    registerBook(id,title,[{word,meaning_zh,example_en,example_zh,pos:'',ipa_us:'',ipa_uk:'',topic:'演示样词',source:'原创示例'}])
  }
}