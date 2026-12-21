import {useEffect,useState} from 'react'
import type {PageProps} from './Pages'
import type {Task} from './learning'
import {Chart,Player,Recorder} from './MediaTools'
import {compare,directions,empty,equal,flagged,isOral,kinds,matches,media,titles,tokens,type Area,type Mode,type Exercise} from './mediaBank'

type LabProps=PageProps&{section:Area}
export default function MediaLab(p:LabProps){
  const {section,data}=p
  const [kind,choose]=useState('')
  const [filter,show]=useState('全部状态')
  const [query,search]=useState('')
  const [limit,more]=useState(24)
  const [current,display]=useState<Exercise>()
  const [sequence,remember]=useState<Exercise[]>([])
  const list=media[section]
  const label=section==='listening'?'听力':'口语'
  const rows=list.filter(q=>{
    const t=data.tasks?.[q.id]
    return (!kind||q.type===kind)&&(q.title+' '+q.id).toLowerCase().includes(query.trim().toLowerCase())&&
      (filter==='全部状态'||(filter==='需再练'?flagged(q,t):filter==='收藏'?t?.favorite:filter==='草稿'?t?.picks:
        filter==='已提交'?t?.attempts?.length:!t?.attempts?.length&&!t?.picks))
  })
  function open(q?:Exercise){
    if(!current)remember(rows)
    display(q)
    window.scrollTo(0,0)
  }
  if(current){
    const index=sequence.indexOf(current)
    return <main className="narrow tasks media">
      <div className="line"><button className="link" onClick={()=>open()}>← {label}题库</button><small>{index+1} / {sequence.length}</small>
        <button className="link" onClick={()=>p.commit(d=>{
          d.tasks??={}
          const t=d.tasks[current.id]??={}
          t.favorite=!t.favorite
        })}>{data.tasks?.[current.id]?.favorite?'★ 已收藏':'☆ 收藏'}</button></div>
      <Attempt key={current.id} q={current} p={p}/>
      <div className="line block"><button className="link" disabled={!index} onClick={()=>open(sequence[index-1])}>← 上一题</button>
        <button className="link" onClick={()=>open(sequence[index+1])}>{index===sequence.length-1?'回到题库':'下一题 →'}</button></div>
    </main>
  }
  const pool=rows.filter(q=>!data.tasks?.[q.id]?.attempts?.length&&!data.tasks?.[q.id]?.picks)
  return <main className="narrow tasks">
    <h1>{label}</h1>
    <p className="sub">已提交 {list.filter(q=>data.tasks?.[q.id]?.attempts?.length).length} / {list.length} 题 · AI 原创练习 · 合成语音</p>
    <div className="choices types">{['',...kinds[section]].map(k=>
      <button key={k} aria-pressed={k===kind} onClick={()=>{choose(k);more(24)}}>{k?k+' '+titles[k as Mode]:'全部'} <small>{k?list.filter(q=>q.type===k).length:list.length}</small></button>)}</div>
    <div className="filters">
      <input type="search" className="search" placeholder="搜索标题或题号" aria-label="搜索题目" value={query} onChange={e=>search(e.target.value)}/>
      <select aria-label="练习状态" value={filter} onChange={e=>show(e.target.value)}>
        {['全部状态','未练','草稿','已提交','需再练','收藏'].map(s=><option key={s}>{s}</option>)}
      </select>
      <button className="link" disabled={!pool.length} onClick={()=>open(pool[Math.floor(Math.random()*pool.length)])}>随机新题 →</button>
    </div>
    <p className="small muted">{rows.length?'共 '+rows.length+' 题':'这里暂时没有题目。'}</p>
    {rows.slice(0,limit).map(q=>{
      const t=data.tasks?.[q.id]
      return <button key={q.id} className="qrow" onClick={()=>open(q)}>
        <span><small>{titles[q.type]} · {q.id.slice(-4)}</small><strong>{t?.favorite?'★ ':''}{q.title}</strong></span>
        <small className={flagged(q,t)?'err':''}>{t?.picks?'继续作答':flagged(q,t)?'需再练':t?.attempts?.length?'已提交':'开始'} ›</small>
      </button>
    })}
    {limit<rows.length&&<button className="link" onClick={()=>more(limit+24)}>显示更多</button>}
  </main>
}

function Attempt({q,p}:{q:Exercise;p:LabProps}){
  const [busy,setBusy]=useState(false)
  const [clip,setClip]=useState('')
  const [spoken,mark]=useState(false)
  useEffect(()=>()=>{if(clip)URL.revokeObjectURL(clip)},[clip])
  const task=p.data.tasks?.[q.id]??{}
  const oral=isOral(q.type)
  const last=task.attempts?.at(-1)
  const done=!!last&&!task.picks
  const a=task.picks??last?.answers??empty(q)
  const text=a[0]??''
  const checked=flagged(q,task)
  const update=(fn:(t:Task)=>void)=>p.commit(d=>{d.tasks??={};fn(d.tasks[q.id]??={})})
  function edit(i:number,value:string){
    const next=a.slice()
    next[i]=value
    update(t=>{t.picks=next})
  }
  function submit(){
    update(t=>{
      t.attempts=[...(t.attempts??[]),{time:Date.now(),answers:a}].slice(-5)
      delete t.picks
      delete t.practice
    })
  }
  const valid=q.type==='FIB-L'?a.every(x=>x.trim()):q.type==='HIW'?a.length>0:oral?spoken||!!clip||(q.type==='ASQ'&&!!text.trim()):!!text.trim()
  const verdict=matches(q,a)
  return <>
    <p className="muted small">{q.type} · {titles[q.type]} · {q.id.slice(-4)}　AI 原创</p>
    <h2>{q.title}</h2><p className="sub">{directions[q.type]}</p>
    {q.type==='DI'?<Chart q={q}/>:<Player q={q} disabled={busy}/>}
    {q.type==='RA'&&<p className="passage" lang="en">{q.passage}</p>}
    {q.type==='FIB-L'&&<div className="passage" lang="en">{q.transcript.split(/{{(\d+)}}/).map((v,j)=>{
      if(!(j%2))return v
      const i=Number(v)-1
      return <input className={'gap '+(done?(equal(a[i],q.blanks[i].correct_answer)?'right':'err'):'')} key={j} aria-label={'第 '+v+' 空'} placeholder={v} maxLength={70}
        autoComplete="off" autoCorrect="off" spellCheck={false} value={a[i]} readOnly={done} onChange={e=>edit(i,e.target.value)}/>
    })}</div>}
    {q.type==='HIW'&&<div className="passage highlighter" lang="en">{q.display_transcript.trim().split(/\s+/).map((v,i)=>{
      const id=String(i),chosen=a.includes(id),correct=q.errors.includes(i)
      return <button key={i} aria-pressed={chosen} className={done?(correct&&chosen?'hit':chosen?'miss':correct?'omitted':''):''}
        onClick={()=>{if(!done)update(t=>{t.picks=chosen?a.filter(s=>s!==id):[...a,id]})}}>{v}</button>
    })}</div>}
    {['WFD','SST','ASQ','RL'].includes(q.type)&&<>
      <div className="line"><strong>{q.type==='RL'?'关键词笔记（可选）':q.type==='ASQ'?'文字回答（可选）':'我的作答'}</strong>
        <small>{tokens(text).length} 词{q.type==='SST'?' · 建议 50–70 词':''}</small></div>
      <textarea className="essay" spellCheck={false} aria-label="英文作答" autoCapitalize="off" autoCorrect="off" placeholder="Write here…"
        value={text} rows={q.type==='SST'?7:3} readOnly={done} maxLength={q.type==='SST'?6000:1000} onChange={e=>edit(0,e.target.value)}/>
    </>}
    {oral&&(!done||!!clip)&&<Recorder busy={busy} change={setBusy} clip={clip} setClip={setClip}/>}
    {!done&&oral&&!clip&&<label className="oralCheck"><input type="checkbox" checked={spoken} onChange={e=>mark(e.target.checked)}/>已自行口述，直接核对</label>}
    {!done?<button className="primary submit" disabled={!valid||busy} onClick={submit}>{oral?'提交并对照':'提交作答'}</button>:
    <section className="block notes report">
      <h2 className={'legend '+(verdict===undefined?'':verdict?'right':'err')} role="status">
        {verdict===undefined?'对照参考，自我检查':verdict?'回答正确':'还有需要核对的地方'}</h2>
      {oral&&<p>录音供自己回听。{q.type==='ASQ'&&text.trim()?'这里仅核对文字答案。':'暂不评估发音或流利度。'}</p>}
      <Feedback q={q} a={a} accent={p.data.settings.accent}/>
      <div className="actions left">
        <button className="primary" disabled={busy} onClick={()=>{if(update(t=>{t.picks=empty(q)})){setClip('');mark(false);window.scrollTo(0,0)}}}>重新作答</button>
        <button className="link" aria-pressed={checked} onClick={()=>update(t=>{t.practice=!checked})}>{checked?'移出需再练':'加入需再练'}</button>
      </div>
    </section>}
  </>
}

function Feedback({q,a,accent}:{q:Exercise;a:string[];accent:'uk'|'us'}){
  switch(q.type){
    case 'WFD':{
      const {hits,a:ref,b,found}=compare(q.sentence,a[0])
      return <><p>按词序匹配 {hits.size} / {ref.length} 词</p><p className="passage">{q.sentence}</p><p>{q.translation_zh}</p>
        {hits.size<ref.length&&<p>漏写或需修正　<b className="err">{ref.filter((_,i)=>!hits.has(i)).join(' · ')}</b></p>}
        {b.length>hits.size&&<p>多写或顺序有误　{b.filter((_,i)=>!found.has(i)).join(' · ')}</p>}
        <p>重点词　{q.key_words.join(' · ')}</p></>
    }
    case 'FIB-L':return <>{q.blanks.map((b,i)=><p key={b.blank}><b className={equal(a[i],b.correct_answer)?'right':'err'}>{b.blank}. {equal(a[i],b.correct_answer)?'✓':a[i]+' →'} {b.correct_answer}</b>　{b.explanation_zh}</p>)}</>
    case 'HIW':{
      const right=q.errors.filter(i=>a.includes(String(i))).length
      const from=q.display_transcript.trim().split(/\s+/),to=q.correct_transcript.trim().split(/\s+/)
      return <><p>选中 {right} / {q.errors.length} 个错词，误选 {a.length-right} 个。</p>
        {q.errors.map(i=><p key={i}><b className={a.includes(String(i))?'right':'err'}>{a.includes(String(i))?'✓':'漏选'} {from[i]} → {to[i]}</b></p>)}</>
    }
    case 'SST':case 'RL':return <>
      <h3>核心要点</h3>{(q.type==='SST'?q.key_points:q.key_points_zh).map((v,i)=><p key={i}>{v}</p>)}
      <h3>{q.type==='SST'?'参考总结':'参考复述'}</h3><p className="passage">{q.type==='SST'?q.reference_summary:q.model_retell}</p>
      <p>参考表达　{q.useful_expressions.join(' · ')}</p>
      <details className="item"><summary>查看录音原文</summary><p className="passage">{q.transcript}</p></details></>
    case 'RS':return <><p className="passage">{q.sentence}</p><p>{q.translation_zh}</p><p>{q.chunk_notes}</p><p>关键词　{q.key_words.join(' · ')}</p></>
    case 'RA':return <><h3>意群与停顿</h3><p>{q.chunk_notes}</p><p>{q.translation_zh}</p><p>重读　{q.stress_words.join(' · ')}</p>
      {q.difficult_words.map((w,i)=><p key={i}>{w.word}　{accent==='us'?w.phonetic_us:w.phonetic_uk}　{w.meaning_zh}</p>)}</>
    case 'ASQ':return <><p className="passage">{q.question}</p><p>参考答案　<b>{q.answer}</b></p><p>可接受表达　{q.acceptable_answers.join(' · ')}</p><p>{q.explanation_zh}</p></>
    case 'DI':return <><h3>图表要点</h3><p>{q.image_description_zh}</p>{q.key_trends_zh.map((x,i)=><p key={i}>{x}</p>)}
      <h3>参考描述</h3><p className="passage">{q.model_answer}</p><p>{q.useful_expressions.join(' · ')}</p></>
  }
}
