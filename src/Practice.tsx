import {useLayoutEffect,useRef,useState} from 'react'
import type {Data, Word, Settings} from './learning'
import {advance,day,doneCount,finishSpelling,modes,normalize,recordFailure} from './learning'
import {speak,silence} from './audio'

export type Commit=(change:(data:Data)=>void)=>boolean
type Props={data:Data;word:Word;commit:Commit;home:()=>void;complete:()=>void}
type Phase='listen'|'spell'|'reveal'|'correct'|'sentence'

export function Speed({settings,commit}:{settings:Settings;commit:Commit}){
  return <label className="speed">词速 <select aria-label="单词语速" value={settings.speed}
    onChange={event=>commit(next=>{next.settings.speed=Number(event.target.value)})}>
    {[.5,.75,1,1.25,1.5].map(n=><option key={n} value={n}>{n}×</option>)}
  </select></label>
}

function Listening({word,settings,onSpell}:{word:Word;settings:Settings;onSpell:()=>void}){
  const remaining=useRef(settings.seconds*1000)
  const bar=useRef<HTMLElement>(null)
  const [pause,setPause]=useState(false)
  useLayoutEffect(()=>{
    if(pause)return
    const start=performance.now()
    const from=remaining.current
    const update=()=>{
      remaining.current=Math.max(0,from-performance.now()+start)
      if(bar.current)bar.current.style.transform='scaleX('+remaining.current/(settings.seconds*1000)+')'
      if(!remaining.current){onSpell();return}
      raf=requestAnimationFrame(update)
    }
    let raf=requestAnimationFrame(update)
    const visibility=()=>{if(document.hidden)setPause(true)}
    document.addEventListener('visibilitychange',visibility)
    const key=(ev:KeyboardEvent)=>{
      if((ev.code==='Space'||ev.key==='Enter') && ev.target===document.body){ev.preventDefault();onSpell()}
    }
    window.addEventListener('keydown',key)
    return ()=>{
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange',visibility)
      window.removeEventListener('keydown',key)
    }
  },[pause])
  useLayoutEffect(()=>{
    if(!pause)speak(word,settings,'word',true)
    return silence
  },[pause,settings.speed,settings.accent])
  return <>
    <BigWord word={word} settings={settings}/>
    <div className="timer" aria-hidden="true"><i ref={bar}/></div>
    <div className="actions listen">
      <button className="link muted" onClick={()=>setPause(!pause)}>{pause?'继续听读':'暂停'}</button>
      <button className="link" onClick={onSpell}>马上拼写 →</button>
    </div>
  </>
}
function BigWord({word,settings}:{word:Word;settings:Settings}){
  return <>
    <h1 className="word" lang="en" style={{fontSize:word.word.includes(' ')?'clamp(28px,6vw,52px)':'min(90px,'+(147/Math.max(8,word.word.length))+'vw,'+(1030/Math.max(8,word.word.length))+'px)'}}>{word.word}</h1>
    <p className="ipa" lang="en">{word[settings.accent]||word.pos}</p>
    <p className="meaning">{word.meaning}</p>
    {word.caution&&<p className="muted small caution">{word.caution}</p>}
  </>
}
export default function Practice({data,word,commit,home,complete}:Props){
  const round=data.current!
  const item=round.queue[0]
  const blind=round.mode==='test'
  const daily=round.mode!=='new'||item.extra
  const [phase,setPhase]=useState<Phase>(()=>round.sentence?'sentence':
    round.misses>=2?'reveal':daily?'spell':'listen')
  const [state,setState]=useState<'idle'|'bad'|'good'|'reveal'>('idle')
  const [allowSkip,setAllowSkip]=useState(false)
  const input=useRef<HTMLInputElement>(null)
  const action=useRef<HTMLButtonElement>(null)
  const timer=useRef<number|undefined>(undefined)
  const settings=data.settings
  const locked=state==='good'||state==='reveal'
  const finish=(skip:boolean)=>{
    if(commit(next=>finishSpelling(next,skip,day())))setPhase('sentence')
    setState('idle')
  }
  useLayoutEffect(()=>{
    if(phase==='spell'||phase==='correct'){
      input.current?.focus({preventScroll:true})
      if(phase==='spell'&&daily&&!blind)speak(word,settings)
    }else if(phase==='sentence'||phase==='reveal'){
      action.current?.focus({preventScroll:true})
      if(phase!=='sentence'||word.sentence)speak(word,settings,phase==='sentence'?'sentence':'word')
    }
    return ()=>{window.clearTimeout(timer.current);silence()}
  },[phase])
  function submit(e:React.FormEvent){
    e.preventDefault()
    const field=input.current!
    if(locked||!field.value.trim())return
    silence()
    field.getAnimations().forEach(animation=>animation.cancel())
    if(normalize(field.value).replace(/\s+/g," ")===normalize(word.word)){
      if(!commit(next=>finishSpelling(next,false,day())))return
      setState('good')
      timer.current=window.setTimeout(()=>{setPhase('sentence');setState('idle')},380)
      return
    }
    if(!commit(next=>recordFailure(next,field.value,day())))return
    const reveal=round.misses>=1 && phase!=='correct'
    setState(reveal?'reveal':'bad')
    field.animate([0,-15,13,-9,5,0].map(px=>({transform:'translateX('+px+'px)'})),
      {duration:440,easing:'linear'})
    if(reveal){
      timer.current=window.setTimeout(()=>{setPhase('reveal');setState('idle')},460)
    }else{
      if(phase==='correct')setAllowSkip(true)
      field.focus()
      field.select()
    }
  }
  function nextWord(){
    if(commit(advance)&&round.queue.length===1)complete()
  }
  const index=doneCount(round)+(item.extra||round.sentence?0:1)
  return <main className="practice">
    <div className="toolbar">
      <button className="link" onClick={home}>← 学习首页</button>
      <div className="counter">{item.extra?'回练':modes[round.mode]} · {index} / {round.size}</div>
      <Speed settings={settings} commit={commit}/>
    </div>
    <div className="stage"><div className="center">
      {phase==='listen'&&<Listening word={word} settings={settings} onSpell={()=>setPhase('spell')}/>}
      {(phase==='spell'||phase==='correct')&&<form onSubmit={submit}>
        <label className="sr" htmlFor="entry">拼写单词</label>
        <input id="entry" ref={input} style={word.word.length>16?{fontSize:'clamp(16px,4vw,21px)',width:'min(94%,610px)'}:undefined} className={'entry '+state} aria-invalid={state==='bad'||state==='reveal'}
          readOnly={locked} autoCapitalize="off" autoCorrect="off" autoComplete="off"
          lang="en" spellCheck={false} enterKeyHint="done" placeholder="输入单词" maxLength={50}
          aria-describedby="meaning feedback" onInput={()=>{if(!locked)setState('idle')}}/>
        <p className="meaning" id="meaning">{word.meaning}</p>
        <div className={'feedback '+state} role="status" id="feedback">
          {state==='good'?'拼写正确':state==='reveal'?'再看一遍正确拼写':state==='bad'?'再试一次':
            blind?'独立默写':phase==='correct'?'再默写一次':''}
        </div>
        <div className="actions">
          {daily&&!blind&&phase==='spell'&&<button type="button" className="link" disabled={locked} onClick={()=>{speak(word,settings);input.current?.focus()}}>重听读音</button>}
          <button type="submit" className="primary" disabled={locked}>确认拼写</button>
          {allowSkip&&<button className="link muted" type="button" onClick={()=>finish(true)} disabled={locked}>先跳过</button>}
        </div>
      </form>}
      {phase==='reveal'&&<>
        <BigWord word={word} settings={settings}/>
        <div className="actions">
          <button className="link" onClick={()=>speak(word,settings)}>再听一次</button>
          <button className="primary" ref={action} onClick={()=>setPhase('correct')}>再默写一次</button>
        </div>
      </>}
      {phase==='sentence'&&<>
        <p className="muted">{word.sentence?'例句跟读':'这条词汇暂无例句'}</p>
        <p className="sentence" lang="en">{word.sentence.split(new RegExp('('+word.word.split('').map(c=>'\\^$.*+?()[]{}|'.includes(c)?'\\'+c:c).join('')+')','gi')).map((part,i)=>
          i%2?<strong key={i}>{part}</strong>:part)}</p>
        <p className="translation">{word.translation}</p>
        <div className="actions">
          {word.sentence&&<button className="link" onClick={()=>speak(word,settings,'sentence')}>重听例句</button>}
          <button className="primary" ref={action} onClick={nextWord}>{round.queue.length===1?'完成本轮':'下一词 →'}</button>
        </div>
      </>}
    </div></div>
  </main>
}

