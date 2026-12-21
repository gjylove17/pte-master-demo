import {useState} from 'react'
import type {PageProps} from './Pages'
import type {Task} from './learning'
import {byId,canonical} from './books'
import {correct,modules,wrong,type Question,type Order,type Fill,type Essay} from './tasks'

const labels:Record<string,string>={FIBD:'下拉填空',FIBDD:'拖拽填空',RO:'段落排序',RMCM:'阅读多选',RMCS:'阅读单选',WE:'大作文',SWT:'阅读总结'}
const kinds={reading:['FIBD','FIBDD','RO','RMCM','RMCS'],writing:['WE','SWT']}
const draft=(t?:Task)=>t?.draft!==undefined||!!t?.picks
type Update=(fn:(task:Task)=>void)=>boolean
function save(t:Task,a:string[]){
  t.attempts=[...(t.attempts??[]),{time:Date.now(),answers:a}].slice(-5)
  delete t.picks
  delete t.draft
}
export default function Questions(p:PageProps&{section:keyof typeof modules}){
  const {section,data,commit}=p
  const [source,setSource]=useState('全部来源')
  const [kind,choose]=useState('')
  const [query,search]=useState('')
  const [filter,setFilter]=useState('全部状态')
  const [limit,more]=useState(24)
  const [current,setCurrent]=useState<Question>()
  const [sequence,setSequence]=useState<Question[]>([])
  const list:Question[]=modules[section]
  const reading=section==='reading'
  const rows=list.filter(q=>{
    const t=data.tasks?.[q.id]
    return (source==='全部来源'||q.id.startsWith('orig-')===(source==='原创练习'))&&(!kind||q.type===kind)&&[q.title,q.source.question_id,'prompt' in q?q.prompt:''].join(' ').toLowerCase().includes(query.toLowerCase().trim())
      &&(filter==='全部状态'||(filter==='收藏'?t?.favorite:filter==='错题'?wrong(q,t):filter==='草稿'?draft(t):
        filter==='已提交'?t?.attempts?.length:!t?.attempts?.length&&!draft(t)))
  })
  function open(q?:Question){
    if(!current)setSequence(rows)
    setCurrent(q)
    window.scrollTo(0,0)
  }
  if(current){
    const q=current,t=data.tasks?.[q.id]??{}
    const update:Update=fn=>commit(d=>{d.tasks??={};fn(d.tasks[q.id]??={})})
    const index=sequence.indexOf(q)
    return <main className="narrow tasks" key={q.id}>
      <div className="line"><button className="link" onClick={()=>open()}>← {reading?'阅读':'写作'}题库</button>
        <small>{index+1} / {sequence.length}</small>
        <button className="link" aria-pressed={!!t.favorite} onClick={()=>update(x=>{x.favorite=!x.favorite})}>{t.favorite?'★ 已收藏':'☆ 收藏'}</button></div>
      <p className="muted small">{q.type} · {labels[q.type]}　{q.source.question_id} · {q.source.page?'第 '+q.source.page+' 页':'AI 原创练习'}</p>
      <h2>{q.title}</h2>
      {'prompt' in q?<Writing q={q} t={t} update={update}/>:<Reading q={q} t={t} update={update} p={p}/>}
      <div className="line block"><button className="link" disabled={index<=0} onClick={()=>open(sequence[index-1])}>← 上一题</button>
        <button className="link" onClick={()=>open(sequence[index+1])}>{index===sequence.length-1?'回到题库':'下一题 →'}</button></div>
    </main>
  }
  const fresh=rows.filter(q=>!data.tasks?.[q.id]?.attempts?.length&&!draft(data.tasks?.[q.id]))
  return <main className="narrow tasks">
    <h1>{reading?'阅读':'写作'}</h1>
    <p className="sub">已提交 {list.filter(q=>!!data.tasks?.[q.id]?.attempts?.length).length} / {list.length} 题 · {reading?'原创与资料改编分开标注，填空按整篇提交。':'草稿自动保存在当前浏览器，可保留最近 5 次提交。'}</p>
    <div className="choices types">{['',...kinds[section]].map(k=>{
      const n=k?list.filter(q=>q.type===k).length:list.length
      return <button key={k} disabled={!n} aria-pressed={kind===k} onClick={()=>{choose(k);more(24)}}>{k?k+' '+labels[k]:'全部'} <small>{n||'暂无'}</small></button>
    })}</div>
    <div className="filters">
      <input className="search" type="search" placeholder="搜索标题或题号" aria-label="搜索题目" value={query} onChange={e=>search(e.target.value)}/>
      <select aria-label="题目来源" value={source} onChange={e=>setSource(e.target.value)}>
        <option>全部来源</option><option>原创练习</option><option>原有资料</option>
      </select>
      <select aria-label="练习状态" value={filter} onChange={e=>setFilter(e.target.value)}>
        {['全部状态','未练','草稿','已提交',...(reading?['错题']:[]),'收藏'].map(f=><option key={f}>{f}</option>)}
      </select>
      <button className="link" disabled={!fresh.length} onClick={()=>open(fresh[Math.floor(Math.random()*fresh.length)])}>随机新题 →</button>
    </div>
    <p className="small muted">{rows.length?'共 '+rows.length+' 题':'没有符合条件的题目。'}</p>
    {rows.slice(0,limit).map(q=>{
      const t=data.tasks?.[q.id]
      return <button className="qrow" key={q.id} onClick={()=>open(q)}>
        <span><small>{q.source.question_id.toUpperCase()}</small><strong>{t?.favorite?'★ ':''}{q.title}</strong></span>
        <small className={wrong(q,t)?'err':''}>{draft(t)?'继续作答':wrong(q,t)?'错题':t?.attempts?.length?reading?'正确':'已提交':'开始'} ›</small>
      </button>
    })}
    {limit<rows.length&&<button className="link" onClick={()=>more(limit+24)}>显示更多</button>}
  </main>
}
function Writing({q,t,update}:{q:Essay;t:Task;update:Update}){
  const submitted=!draft(t)&&!!t.attempts?.length
  const swt=q.type==='SWT'
  const text=t.draft??t.attempts?.at(-1)?.answers[0]??''
  const count=text.trim()?text.trim().split(/\s+/).length:0
  const ok=swt?count>=5&&count<=75:count>=200&&count<=300
  return <>
    <p className="sub">{swt?'10 分钟 · 用一句话概括原文，5–75 词':'20 分钟 · 建议写 200–300 词'}</p>
    <p className="passage" lang="en">{q.prompt}</p>
    <div className="line"><strong>{submitted?'已提交':'你的作答'}</strong>
      <span className={count&&!ok?'err':'muted'}>{count} 词{count>0&&!ok?' · 请检查字数':''}</span></div>
    <textarea aria-label="英文作答" lang="en" className="essay" spellCheck={false} readOnly={submitted}
      rows={swt?5:11} maxLength={12000} placeholder="Start writing here…" value={text}
      onChange={e=>update(x=>{x.draft=e.target.value})}/>
    <p className="muted small">{submitted?'本次作答已保存，尚未接入 AI 批改。':'草稿随输入自动保存。'}</p>
    {submitted?<><button className="primary" onClick={()=>update(x=>{x.draft=text})}>修改作答</button>
      {q.sample&&<section className="block"><h2 className="legend">{q.id.startsWith('orig-')?'原创参考与思路':'资料参考作答'}</h2><p className="passage">{q.sample}</p></section>}</>:
      <button className="primary" disabled={!count} onClick={()=>update(x=>save(x,[text]))}>提交作答</button>}
    {!!t.attempts?.length&&<section className="block"><h2 className="legend">提交记录</h2>{[...t.attempts].reverse().map(a=>
      <details className="item" key={a.time}><summary>{new Date(a.time).toLocaleString('zh-CN')}</summary><p className="passage">{a.answers[0]}</p></details>)}</section>}
  </>
}
function Reading({q,t,update,p}:{q:Fill|Order;t:Task;update:Update;p:PageProps}){
  const [selected,select]=useState('')
  const submitted=!draft(t)&&!!t.attempts?.length
  const key=correct(q)
  const start=q.type==='RO'?q.segments.map(s=>s.label):key.map(()=>'')
  const a=t.picks??t.attempts?.at(-1)?.answers??start
  function change(next:string[]){
    if(!submitted&&update(x=>{x.picks=next}))select('')
  }
  function pick(i:number,v:string){
    const next=[...a]
    if(q.type==='FIBDD'&&v&&a.includes(v))next[a.indexOf(v)]=a[i]
    next[i]=v
    change(next)
  }
  function move(from:number,to:number){
    if(from<0||to<0||to>=a.length||from===to)return
    const next=[...a]
    next.splice(to,0,...next.splice(from,1))
    change(next)
  }
  const passed=key.filter((v,i)=>v===a[i]).length
  function inspect(i:number){
    const el=document.getElementById('reason'+i) as HTMLDetailsElement
    el.open=true
    el.scrollIntoView({block:'center'})
  }
  return <>
    {q.type==='RO'?<>
      <p className="sub">拖动段落或使用上下箭头调整顺序。题目字母按展示顺序重排。</p>
      {a.map((v,i)=><div className={'segment '+(submitted?(key[i]===v?'right':'err'):'')} key={v} draggable={!submitted}
        onDragStart={e=>e.dataTransfer.setData('text/plain',v)} onDragOver={e=>e.preventDefault()}
        onDrop={e=>{e.preventDefault();move(a.indexOf(e.dataTransfer.getData('text/plain')),i)}}>
        <b>{v}</b><p>{q.segments.find(s=>s.label===v)?.text}</p>
        {!submitted&&<div><button aria-label={'上移 '+v} disabled={!i} onClick={()=>move(i,i-1)}>↑</button>
        <button aria-label={'下移 '+v} disabled={i===a.length-1} onClick={()=>move(i,i+1)}>↓</button></div>}
      </div>)}
    </>:<>
      <p className="sub">{q.id.startsWith('orig-')?'原创填空练习。':'原资料改编 · 选项自编，非原题选项。'}{q.word_bank?'拖动词语到空位，或先点词再点空位。点已填的词可清空。':'选择各空答案后整篇提交。'}</p>
      {!submitted&&q.word_bank&&<div className="choices bank">{q.word_bank.map(v=>
        <button draggable key={v} className={a.includes(v)?'used':''} aria-pressed={selected===v}
          onDragStart={e=>e.dataTransfer.setData('text/plain',v)} onClick={()=>select(selected===v?'':v)}>{v}</button>)}</div>}
      <div className="passage" lang="en">{q.passage.split(/\[\[(\d+)\]\]/).map((piece,j)=>{
        if(!(j%2))return piece
        const i=Number(piece)-1,label='第 '+piece+' 空'
        if(submitted)return <button key={j} className={'slot '+(a[i]===key[i]?'right':'err')} onClick={()=>inspect(i)}>{a[i]===key[i]?'✓ ':'✕ '}{a[i]}</button>
        if(q.word_bank)return <button className="slot" key={j} aria-label={label} onClick={()=>pick(i,selected)}
          onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const v=e.dataTransfer.getData('text/plain');if(q.word_bank?.includes(v))pick(i,v)}}>{a[i]||piece}</button>
        return <select className="slot" key={j} aria-label={label} value={a[i]} onChange={e=>pick(i,e.target.value)}>
          <option value="">{piece} …</option>{q.blanks[i].options.map(o=><option key={o.text}>{o.text}</option>)}</select>
      })}</div>
    </>}
    {submitted?<section className="block">
      <h2 className="legend" role="status">{passed===key.length?'全部正确':q.type==='RO'?'顺序需要调整':'答对 '+passed+' / '+key.length+' 空'}</h2>
      {q.type==='RO'?<><p>正确顺序　{key.join(' → ')}</p>
        {q.source.page&&<p className="small muted">对应原文段号 4 → 5 → 3 → 2 → 1</p>}<p>{q.explanation_zh}</p></>:
        q.blanks.map((b,i)=>{
          const w=b.wordId?byId.get(canonical(b.wordId)):undefined,due=w?p.data.records[w.id]?.due:undefined
          const queued=!!due&&due<=p.today
          const options=q.word_bank??b.options.map(o=>o.text)
          return <details className="item" id={'reason'+i} key={i} open={a[i]!==key[i]}>
            <summary><span className={a[i]===key[i]?'right':'err'}>第 {i+1} 空 · {a[i]===key[i]?'正确':a[i]+' → '+key[i]}</span><small>查看解析</small></summary>
            <div className="detail"><p>{b.explanation_zh}</p>
              {!q.id.startsWith('orig-')&&options.filter(v=>v!==b.answer).map(v=><p key={v}><strong>{v}</strong>　{b.options.find(o=>o.text===v)?.reason_zh||cross[b.answer]}</p>)}
              {w&&<><p>{w.word} · {w.meaning}　{w.phrase} {w.phraseZh}</p>
              <button className="link" disabled={queued} onClick={()=>p.commit(d=>{
                const entry=d.records[w.id]??={step:0,wrong:0,correct:0,misses:[],active:false,passes:[],skipped:false}
                entry.due=p.today
              })}>{queued?'已加入今日复习':'加入今日复习'}</button></>}
            </div>
          </details>
        })}
      <button className="link submit" onClick={()=>changeAgain()}>重新作答</button>
    </section>:<button className="primary submit" disabled={a.some(x=>!x)} onClick={()=>{select('');update(x=>save(x,a))}}>整篇提交</button>}
  </>
  function changeAgain(){update(x=>{x.picks=start})}
}
// The other three words in each shared bank were designed for the other gap.
const cross:Record<string,string>={
  few:'这里要用数量词指代游客，过去分词不能表示有多少人。',restored:'been 后需要表示建筑经历了什么的过去分词，数量词无法补全被动结构。',
  sustainability:'后面的可回收材料和节能措施没有涉及招聘、加密或单一的处置环节。',disposal:'这里要表达包装使用后的处理方式，前面强调的经营理念不能直接代替处理动作。',
  understanding:'介词 By 后需要动名词，不能直接接动词原形。',complete:'主语 you 后需要谓语动词，单独的 -ing 形式不能充当这里的谓语。',
  decades:'two 后需要表示时间长度的复数名词，副词不合适。',remotely:'这里修饰 working，需要说明工作方式，不能填表示时长或距离的复数名词。',
  steep:'空格描述地表的坡度，费用类别与地表形状无关。',maintenance:'这里解释房屋长期使用中的费用，描述地表或物体属性的形容词不符合语境。',
  forecasts:'研究需要能和污染数据配合使用的人口预测数据，收益、惩罚或截止时间都不提供人口数量。',payoffs:'这里讲树木给健康带来的好处，裁决、预测和食谱都不表示这种收益。',
  ability:'The 后需要名词作主语，过去式不能单独表示一种能力。',coined:'two scholars 后缺少谓语，名词不能交代学者做了什么。',
  evaluate:'这里讲绩效考核的目的，需要表达衡量表现的动作，保留、取消或扩大都不合适。',abolish:'altogether 表示彻底改变做法，文中强调公司取消考核，并未说要评估、捏造或隐瞒考核。',
  rejection:'这里强调思想自主，不能把对传统权威的态度理解成盲从、厌恶或漠不关心。',commitment:'to free inquiry 需要表达积极支持自由探究，清单、拒绝和认可均不符合这里的搭配。',
  scheme:'company pension 后需要名词搭配，动词无法构成养老金制度。',ensure:'情态动词 must 后需要动词原形，不能直接跟名词。'
}
