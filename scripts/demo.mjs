import {existsSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const src=fileURLToPath(new URL('../src/',import.meta.url))
const word={id:'w-0001',word:'garden',meaning:'花园',pos:'n.',us:'/ˈɡɑrdən/',uk:'/ˈɡɑːdən/',topics:['校园'],sentence:'The college has a small garden.',translation:'学院有一座小花园。',phrase:'a small garden',phraseZh:'一座小花园'}
const extra={...word,id:'w-0888',word:'seed',meaning:'种子',us:'/siːd/',uk:'/siːd/',sentence:'Plant a seed in the garden.',translation:'在花园里种下一粒种子。',phrase:'plant a seed',phraseZh:'种下一粒种子'}
const lists=Object.fromEntries(['reading','listening','writing','speaking','bazha','supplement'].map(k=>[k,[[extra.id,'校园']]]))
const question=(type,body)=>({type,id:'orig-'+type.toLowerCase().replace('-','')+'-0001',title:'The college garden',...body})
const sentence=word.sentence
const speech={sentence,translation_zh:word.translation,key_words:['college','garden']}
const transcript='The college garden is open in spring. Students grow vegetables there.'
const media=[
  question('WFD',speech),
  question('SST',{transcript,key_points:['花园春天开放。'],reference_summary:'Students can use the garden in spring.',useful_expressions:['open in spring']}),
  question('FIB-L',{transcript:'The college has a small {{1}}.',full_transcript:sentence,blanks:[{blank:1,correct_answer:'garden',explanation_zh:'garden 意为花园。'}]}),
  question('HIW',{display_transcript:'The college has a large garden.',correct_transcript:sentence,errors:[4]}),
  question('RA',{passage:transcript,chunk_notes:'The college garden / is open in spring.',stress_words:['garden'],translation_zh:'花园春天开放，学生在那里种菜。',difficult_words:[]}),
  question('RS',speech),
  question('DI',{chart_type:'bar',data_table:{labels:['March','April','May'],values:[4,8,12],unit:'visits'},image_description_zh:'每月到访量',key_trends_zh:['到访量逐月增长。'],model_answer:'Visits rose from four to twelve.',useful_expressions:['rose from']}),
  question('RL',{transcript,key_points_zh:['学生种菜'],model_retell:transcript,useful_expressions:['grow vegetables']}),
  question('ASQ',{question:'What season comes after winter?',answer:'spring',acceptable_answers:['spring'],explanation_zh:'冬天之后是春天。'})
]
const data={
 words:[word],readingBook:[word],skillBooks:{entries:[extra],lists},media,original:[],
 reading:[question('FIBD',{source:{question_id:'demo-1'},passage:'We grow flowers in the [[1]].',blanks:[{index:1,answer:'garden',wordId:word.id,explanation_zh:'花通常种在花园里。',options:[{text:'garden',reason_zh:'花园'},{text:'clock',reason_zh:'钟表'}]}]})],
 writing:[question('WE',{source:{question_id:'demo-2'},prompt:'Should colleges provide a garden for students? Explain your view.',sample:'A garden can give students a place to relax.'})]
}
const target=name=>src+name+'.json'
const names=Object.keys(data)
if(names.some(n=>existsSync(target(n)))){
 if(!names.every(n=>existsSync(target(n))))throw Error('Some local data is missing. Will not overwrite an existing import.')
 console.log('Using existing local data.')
}else{
 for(const n of names)writeFileSync(target(n),JSON.stringify(data[n]),{flag:'wx'})
 console.log('Created the small example set. Audio uses browser voices.')
}
