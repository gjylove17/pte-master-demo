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
const sampleWords=[
 ['observe','观察','v.','Students observe how shade changes during the day.','学生观察一天中阴影如何变化。'],
 ['compare','比较','v.','Compare the two maps before choosing a path.','选路线前先比较两张地图。'],
 ['shelter','遮蔽物','n.','The trees provide shelter from the rain.','这些树可供避雨。'],
 ['record','记录','v.','Record the temperature at noon.','记录正午的温度。'],
 ['pattern','规律','n.','A clear pattern emerged after three weeks.','三周后，一个清晰的规律浮现了。'],
 ['resource','资源','n.','The library is a useful resource for new students.','图书馆是新生的有用资源。'],
 ['habitat','栖息地','n.','The pond is a habitat for many insects.','这个池塘是许多昆虫的栖息地。'],
 ['volunteer','志愿者','n.','A volunteer waters the plants on Fridays.','一名志愿者每周五给植物浇水。'],
 ['evidence','证据','n.','The team collected evidence before drawing a conclusion.','团队先收集证据，再下结论。'],
 ['improve','改善','v.','Raised beds improve drainage after rain.','高畦改善了雨后的排水。'],
 ['measure','测量','v.','We measure the width of each leaf.','我们测量每片叶子的宽度。']
].map(([word,meaning,pos,sentence,translation],i)=>({id:'demo-word-'+(i+2),word,meaning,pos,sentence,translation,topics:[i%2?'校园':'观察'],us:'',uk:'',phrase:'',phraseZh:''}))
data.words.push(...sampleWords)
data.readingBook=[word,...sampleWords.slice(0,4)]
data.skillBooks.entries.push(...sampleWords)
for(const [i,key] of Object.keys(lists).entries()){
  const picks=sampleWords.slice(i,i+3)
  data.skillBooks.lists[key]=[[extra.id,'校园'],...picks.map(w=>[w.id,w.topics[0]])]
}
data.reading.push(question('FIBDD',{source:{question_id:'demo-3'},passage:'Students [[1]] the temperature each morning and [[2]] it in a log.',word_bank:['measure','record','shelter'],blanks:[
  {index:1,answer:'measure',wordId:'demo-word-12',explanation_zh:'这里说每天早上测量温度。',options:[]},
  {index:2,answer:'record',wordId:'demo-word-5',explanation_zh:'随后把温度记录在日志里。',options:[]}
]}))
data.reading.push(question('RO',{source:{question_id:'demo-4'},segments:[{label:'A',text:'They recorded the results in a shared spreadsheet.'},{label:'B',text:'A class wanted to know which part of the garden stayed coolest.'},{label:'C',text:'To find out, students measured the temperature in three locations.'}],correct_display_order:['B','C','A'],explanation_zh:'先交代研究目标，再介绍方法，最后说如何处理结果。'}))
data.writing.push(question('SWT',{source:{question_id:'demo-5'},prompt:'At first, students used the college garden only during science classes. After a volunteer group added benches and a notice board, other students began studying there and sharing observations about plants. The garden gradually became a space for both learning and collaboration.',sample:'A volunteer-led redesign helped turn the college garden from a science classroom into a shared space for study and collaboration.'}))
const target=name=>src+name+'.json'
const names=Object.keys(data)
if(names.some(n=>existsSync(target(n)))){
 if(!names.every(n=>existsSync(target(n))))throw Error('Some local data is missing. Will not overwrite an existing import.')
 console.log('Using existing local data.')
}else{
 for(const n of names)writeFileSync(target(n),JSON.stringify(data[n]),{flag:'wx'})
 console.log('Created the small example set. Audio uses browser voices.')
}
