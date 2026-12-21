import {useRef,useState} from 'react'
import type {Data,Mode,Round} from './learning'
import {doneCount,dueWords,makeRound,modes,shuffled} from './learning'
import {exportData,parseBackup} from './storage'
import {Speed,type Commit} from './Practice'
import {speak} from './audio'
import {books,allWords,byId,selected,extraBookIds} from './books'
import {counts} from './tasks'
import {media} from './mediaBank'
export {byId}
const get=(id:string)=>byId.get(id)!
export type Page='entry'|'home'|'history'|'settings'|'practice'|'summary'|'library'|'shelf'|'reading'|'writing'|'listening'|'speaking'|Mode
export type PageProps={
  data:Data; today:string; go:(target:Page,book?:keyof typeof books)=>void; start:(round:Round)=>void;commit:Commit
}
function datestr(date:string){
  const [,month,d]=date.split('-')
  return Number(month)+' 月 '+Number(d)+' 日'
}
const learned=(data:Data)=>allWords.filter(w=>data.records[w.id]?.learned)
const errors=(data:Data)=>Object.keys(data.records).filter(id=>data.records[id].wrong)
  .sort((a,b)=>(data.records[b].lastError||'').localeCompare(data.records[a].lastError||'')||data.records[b].wrong-data.records[a].wrong)
function firstTry(round:Round){
  return round.answers.filter(a=>!a.extra&&!a.errors&&!a.skipped).length
}
function wrongIn(round:Round){
  return Array.from(new Set(round.answers.filter(a=>a.errors||a.skipped).map(a=>a.id)))
}

export function Home({data,today,go,start}:PageProps){
  const {current,last}=data
  const {title,book}=selected(data)
  const total=book.filter(w=>data.records[w.id]?.learned).length
  const due=dueWords(data,today)
  const active=errors(data).filter(id=>data.records[id].active)
  const next=Object.values(data.records).flatMap(e=>e.due?[e.due]:[]).sort()[0]
  const remaining=book.length-total
  const quick=Math.min(10,remaining)
  const sameRound=!!current&&(current.mode!=='new'||current.title.startsWith(title+' · '))
  function resume(){
    if(sameRound){go('practice');return}
    if(!current&&due.length){go('review');return}
    if(!remaining){go('extra');return}
    const ids=book.filter(w=>!data.records[w.id]?.learned).slice(0,quick).map(w=>w.id)
    start(makeRound('new',ids,title+' · 整本顺序'))
  }
  return <main className="home cb-study">
    <section className="hero cb-hero-study">
      <h1 data-study-title tabIndex={-1}>背单词</h1>
      <p className="sub">{title} · 已学 {total} / {book.length}</p>
      {current&&<p className="muted small">未完成：{current.title} · {doneCount(current)} / {current.size}
        {!sameRound&&<button className="link shelfLink" onClick={()=>go('practice')}>继续上次 →</button>}</p>}
      <button className="primary" onClick={resume}>{sameRound?'继续上次练习':!current&&due.length?'复习到期词':remaining?'快速开始 · '+quick+' 词':'自由复习'}</button>
      <button className="link shelfLink" onClick={()=>go('shelf')}>我的书架 →</button>
    </section>
    <section className="grid">
      <article><h2>背新词</h2>
        <p className="muted">{remaining?'还剩 '+remaining+' 个新词，可按主题或整本学习。':'这本词书已学完。'}</p>
        <button className="link" onClick={()=>go(remaining?'new':'library')}>{remaining?'选择主题和数量':'浏览词书'} →</button></article>
      <article><h2>复习到期词</h2>
        <p className="muted">{due.length?due.length+' 个词待复习':next?'下一次复习在 '+datestr(next):total?'已完成全部到期复习。':'新词学完后，明天开始复习。'}</p>
        <button className="link" onClick={()=>go('review')}>{due.length?'开始复习':'查看复习安排'} →</button></article>
    </section>
    <section className="grid">
      <article><h2>阅读</h2><p className="muted">下拉填空、拖拽填空和段落排序</p>
        <button className="link" onClick={()=>go('reading')}>阅读练习 · {counts.reading} 题 →</button></article>
      <article><h2>写作</h2><p className="muted">大作文和阅读总结，草稿自动保存</p>
        <button className="link" onClick={()=>go('writing')}>写作练习 · {counts.writing} 题 →</button></article>
    </section>
    <section className="grid">
      <article><h2>听力</h2><p className="muted">听写、听力总结、填空和选错词</p>
        <button className="link" onClick={()=>go('listening')}>听力练习 · {media.listening.length} 题 →</button></article>
      <article><h2>口语</h2><p className="muted">朗读、复述、描述图像和简答，支持录音回放</p>
        <button className="link" onClick={()=>go('speaking')}>口语练习 · {media.speaking.length} 题 →</button></article>
    </section>
    <div className="footlinks">
      <button className="link" onClick={()=>go('library')}>词书 · {total} / {book.length}</button>
      <button className="link" onClick={()=>go('history')}>错词集 · {active.length}</button>
      {last&&<button className="link" onClick={()=>go('summary')}>上轮结果</button>}
    </div>
  </main>
}

function FeaturedCover(){
  return <span className="cb-feature-cover"><span className="cb-spine-label">VOCABULARY / 01</span>
    <strong>PTE<br/>学术词汇</strong>
    <svg viewBox="0 0 75 75" width="65" height="65" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
      <circle cx="37" cy="36" r="29"/><path d="M14 61Q47 37 58 10M48 30q15 2 13-15-9 1-13 15zM39 40q-3-13 6-19 4 13-6 19zM30 48q14 2 19-8-13 0-19 8zM22 54q-3-12 6-17 2 10-6 17z"/>
    </svg>
  </span>
}
export function BookLanding({data,today,go,start}:PageProps){
  const featured=data.bookId??'main'
  const {title,book}=selected(data)
  function continueLearning(){
    const current=data.current
    if(current?.mode==='new'&&current.title.startsWith(title+' · ')){go('practice');return}
    const fresh=book.filter(w=>!data.records[w.id]?.learned).slice(0,10).map(w=>w.id)
    if(!fresh.length){
      // Stay on the selected book when all new words are done; do not open another round.
      go('library');return
    }
    start(makeRound('new',fresh,title+' · 整本顺序'))
  }
  const routes=[['reading','阅读'],['writing','写作'],['listening','听力'],['speaking','口语']] as const
  return <main className="cb-landing">
    <p className="cb-eyebrow">PERSONAL LIBRARY</p>
    <h1>我的书架</h1>
    <p className="cb-lead">把今天要学的，放在最顺手的地方。</p>
    <div className="cb-hero-grid">
      <button className="cb-book-opening" data-book-opening aria-label="打开书架" onClick={()=>go('shelf')}>
        <span className="cb-landing-cover" data-landing-book={featured}>
          {featured==='main'?<FeaturedCover/>:<span className={'cover '+featured}><span>VOCABULARY / PTE</span><strong>{books[featured].subtitle}</strong><span>Vocabulary</span><i/><b>PTE MASTER</b></span>}
        </span><span className="cb-open-tag">打开书架 <span aria-hidden="true">↗</span></span>
      </button>
      <section className="cb-current"><p className="cb-eyebrow">CURRENT BOOK</p><h2>{title}</h2>
        <p className="cb-lead">选好了。准备好再开始练习。</p>
        <div className="cb-landing-actions">
          <button className="cb-primary" onClick={continueLearning}>继续学习 <span aria-hidden="true">→</span></button>
          <button className="cb-review-quick" onClick={()=>go('review')}>复习{dueWords(data,today).length>0&&<small>{dueWords(data,today).length}</small>}</button>
        </div>
      </section>
    </div>
    <section className="cb-paths"><h2>专项练习</h2><div>{routes.map(([id,label])=><button className="cb-link" key={id} onClick={()=>go(id)}>{label}<span aria-hidden="true">↗</span></button>)}</div></section>
    <div className="footlinks"><button className="link" onClick={()=>go('library')}>查看当前词表</button><button className="link" onClick={()=>go('history')}>错词与进度</button></div>
  </main>
}
const cbGroups=[
  {label:'核心词书', ids:['main','reading']},
  {label:'专项词书', ids:['intensive','listening','writing','speaking']},
  {label:'进阶与扩展', ids:['advanced','supplement']}
] as const
export function Shelf({data,commit,go}:PageProps){
  function choose(id:keyof typeof books,browse=false){
    if(commit(d=>{d.bookId=id}))go(browse?'library':'entry',browse?undefined:id)
  }
  return <main className="cb-shelf">
    <div className="cb-shelf-top"><p className="cb-eyebrow">PERSONAL LIBRARY / COLLECTION</p><button className="cb-shelf-back" onClick={()=>go('entry')}>← 返回首页</button></div>
    <h1 data-shelf-title tabIndex={-1}>我的书架</h1>
    <p className="cb-lead">挑一本书，回到你熟悉的练习页。</p>
    <div className="cb-shelf-groups">
      {[...cbGroups,...(extraBookIds.length?[{label:'新增词书',ids:extraBookIds}]:[])].map(g=><section className="cb-shelf-group" key={g.label}>
        <div className="cb-group-head"><h2>{g.label}</h2><span>{g.ids.length} 本</span></div>
        <div className="cb-books">
          {g.ids.map(id=>{
            const b=books[id],done=b.words.filter(w=>data.records[w.id]?.learned).length
            return <article className={'cb-book-tile '+(id==='main'?'cb-feature-tile':'')} key={id}>
              <button className="cb-shelf-book" aria-label={'选择'+b.title} onClick={()=>choose(id)}>
                <span className="cb-cover-wrap" data-shelf-book={id} data-shelf-current={(data.bookId??'main')===id?'yes':undefined}>
                  {id==='main'?<FeaturedCover/>:<span className={'cover '+id}><span>VOCABULARY / PTE</span><strong>{b.subtitle}</strong><span>Vocabulary</span><i/><b>PTE MASTER</b></span>}
                </span>
                <strong className="cb-name">{b.title}</strong>
                <span className="cb-book-meta">已学 {done} / {b.words.length}{(data.bookId??'main')===id?' · 当前选中':''}</span>
              </button>
            </article>
          })}
        </div>
      </section>)}
    </div>
  </main>
}


function Count({max,confirm}:{max:number;confirm:(count:number)=>void}){
  const [value,setValue]=useState(String(Math.min(max,10)))
  const n=Number(value)
  const valid=/^\d+$/.test(value)&&n<=max&&n>0
  return <form className="block" onSubmit={e=>{e.preventDefault();if(valid)confirm(n)}}>
    <label htmlFor="amount" className="legend">本轮数量 <span className="muted">可选 {max} 词</span></label>
    <div className="choices">
      {[10,20,30,40].map(c=><button type="button" key={c} disabled={c>max} aria-pressed={c===n}
        onClick={()=>setValue(String(c))}>{c}</button>)}
      <button type="button" aria-pressed={max===n&&![10,20,30,40].includes(n)} onClick={()=>setValue(String(max))}>全部</button>
      <label className="custom">自定义 <input id="amount" className="amount" type="text" inputMode="numeric" value={value}
        aria-label="自定义数量" maxLength={4} placeholder="自定义" onFocus={e=>e.target.select()}
        onChange={e=>setValue(e.target.value)}/></label>
    </div>
    {!valid&&<p role="alert" className="err">请输入 1 到 {max} 之间的整数。</p>}
    <button type="submit" className="primary submit" disabled={!valid}>开始练习{valid?' · '+n+' 词':''}</button>
  </form>
}
export function Setup({data,today,mode,go,start}:PageProps&{mode:Mode}){
  const {book,title:bookTitle,topics}=selected(data)
  const [topic,setTopic]=useState('')
  const [random,setRandom]=useState(false)
  const fresh=book.filter(w=>!data.records[w.id]?.learned)
  const pool=mode==='new'?fresh.filter(w=>!topic||w.topics.includes(topic)).map(w=>w.id):
    mode==='review'?dueWords(data,today):
    mode==='test'?errors(data).filter(id=>data.records[id].active):
    mode==='redo'&&data.last?wrongIn(data.last):learned(data).map(w=>w.id)
  const upcoming=Object.values(data.records).flatMap(e=>e.due&&e.due>today?[e.due]:[]).sort()
  const reviewDays=Array.from(new Set(upcoming))
  const info={
    new:bookTitle+' · '+book.length+' 词', review:'学完新词后，第 1、3、7 天复习。拼错的词从明天重新排期。',
    test:'只看中文，在不同日期连续两次首次拼对后移出待练。当天出错的词从明天开始计数。',
    redo:'看中文、听发音，再练一遍上轮拼错的词。',extra:'从已学单词里随机抽取。提前练习会保留原复习日期，拼错后明天再练。'
  }
  function begin(n:number){
    const ids=mode==='review'||(mode==='new'&&!topic&&!random)?pool:shuffled(pool)
    const title=mode==='new'?bookTitle+' · '+(topic||(random?'整本乱序':'整本顺序')):mode==='test'?'独立默写':'听音拼写'
    start(makeRound(mode,ids.slice(0,n),title))
  }
  return <main className="narrow">
    <h1>{modes[mode]}</h1><p className="sub">{info[mode]}</p>
    {mode==='new'&&<>
      <section className="block">
        <h2 className="legend">学习范围</h2>
        <div className="line">词书<button className="link" onClick={()=>go('shelf')}>{bookTitle} · 换书 →</button></div>
        <label className="line">主题<select aria-label="选择主题" value={topic} onChange={e=>setTopic(e.target.value)}>
          <option value="">全部主题 · {fresh.length}</option>
          {topics.map(t=><option key={t} value={t}>{t} · {fresh.filter(w=>w.topics.includes(t)).length}</option>)}
        </select></label>
        {topic?<p className="muted small">主题内随机出词，多个主题共用学习进度。</p>:
        <div className="line">出词顺序<div className="switch">
          <button aria-pressed={!random} onClick={()=>setRandom(false)}>顺序</button>
          <button aria-pressed={random} onClick={()=>setRandom(true)}>乱序</button>
        </div></div>}
      </section>
    </>}
    {pool.length?<Count key={mode+topic} max={pool.length} confirm={begin}/>:
      <div className="block"><p>{mode==='review'?'今天没有到期词。':mode==='test'?'待验收的错词已清空。':'当前范围没有可练习的词。'}</p>
        <button className="link" onClick={()=>go('home')}>返回学习首页 →</button></div>}
    {mode==='review'&&<>
      {reviewDays.length>0&&<section className="block"><h2 className="legend">接下来</h2>
        {reviewDays.map(d=><div key={d} className="line"><span>{datestr(d)}</span><span>{upcoming.filter(date=>date===d).length} 词</span></div>)}
      </section>}
      {!!learned(data).length&&<button className="link" onClick={()=>go('extra')}>提前练习已学词 →</button>}
    </>}
  </main>
}

function wrongDiff(word:string,guess:string){
  // Edit distance keeps the rest of a word aligned after a missing or extra letter.
  const a=guess.toLowerCase(), b=word.toLowerCase()
  const d=Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i+j))
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
    d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+Number(a[i-1]!==b[j-1]))
  }
  const parts:React.ReactNode[]=[]
  let i=a.length,j=b.length
  while(i||j){
    const key=i+'-'+j
    if(i&&j&&a[i-1]===b[j-1]){parts.unshift(guess[i-1]);i--;j--}
    else if(i&&j&&d[i][j]===1+d[i-1][j-1]){parts.unshift(<mark key={key}>{guess[--i]}</mark>);j--}
    else if(i&&d[i][j]===1+d[i-1][j])parts.unshift(<mark key={key}>{guess[--i]}</mark>)
    else{parts.unshift(<mark key={key}>_</mark>);j--}
  }
  return parts
}
export function WordList({ids,data}:{ids:string[];data:Data}){
  const [limit,setLimit]=useState(30)
  return <>
    {ids.slice(0,limit).map(id=>{
      const w=get(id),r=data.records[id]
      return <details key={id} className="item">
        <summary><span><strong lang="en">{w.word}</strong> <span>{w.meaning}</span></span>
          <small>{r?.active?'待验收 '+r.passes.length+'/2':r?.wrong?'已验收':r?.learned?'已学':'新词'}</small>
        </summary>
        <div className="detail">
          <p>{w[data.settings.accent]} <button className="link" onClick={()=>speak(w,data.settings)}>听发音</button></p>
          {r?.due&&<p>下次复习 · {datestr(r.due)}</p>}
          {!!r?.wrong&&<div className="mistakes">
            <p>累计拼错 {r.wrong} 次 · 最近 {r.misses.length} 次</p>
            {r.misses.map((m,i)=><div key={i}><small>{m.date}</small> <span lang="en">{wrongDiff(w.word,m.text)}</span></div>)}
          </div>}
          {w.phrase&&<p><b>{w.phrase}</b>　{w.phraseZh}</p>}
          {w.caution&&<p className="muted">{w.caution}</p>}
          <p lang="en">{w.sentence}</p><p>{w.translation}</p>
          <button className="link" onClick={()=>speak(w,data.settings,'sentence')}>听例句</button>
        </div>
      </details>
    })}
    {limit<ids.length&&<button className="link" onClick={()=>setLimit(limit+30)}>显示更多</button>}
  </>
}
export function Library({data,go,history}:PageProps&{history:boolean}){
  const {book,title,topics}=selected(data)
  const [filter,setFilter]=useState(0)
  const [search,setSearch]=useState('')
  const options=history?['待练','已验收','全部历史']:['全部','未学','已学']
  const all=history?errors(data):book.map(w=>w.id)
  const matches=(f:number)=>all.filter(id=>{
    const r=data.records[id]
    return history?(f===2||r.active===(f===0)):(f===0||!!r?.learned===(f===2))
  })
  const ids=matches(filter).filter(id=>{
    const w=get(id)
    return [w.word,w.meaning,w.phrase,w.phraseZh].join(' ').toLowerCase().includes(search.trim().toLowerCase())
  })
  return <main className="narrow">
    <h1>{history?'错词集':title}</h1>
    <p className="sub">{history?'不同日期连续两次独立默写正确，即可通过验收。':'共 '+book.length+' 词 · '+topics.length+' 个主题'}</p>
    {!history&&<button className="link" onClick={()=>go('shelf')}>我的书架 →</button>}
    {history&&matches(0).length>0&&<button className="primary" onClick={()=>go('test')}>错词验收</button>}
    <div className="filters">
      <div className="switch">{options.map((label,i)=><button aria-pressed={filter===i} key={i} onClick={()=>setFilter(i)}>{label} {matches(i).length}</button>)}</div>
      <input type="search" className="search" aria-label="搜索单词" placeholder="搜索单词、释义或搭配" value={search} onChange={e=>setSearch(e.target.value)}/>
    </div>
    {ids.length?<WordList key={filter+search} ids={ids} data={data}/>:<p className="muted">{search?'没有找到匹配的词。':history&&!all.length?'还没有错词。第一次拼错时会自动记录在这里。':'这里暂时没有单词。'}</p>}
  </main>
}

export function Summary({data,go}:PageProps){
  const r=data.last!
  const wrong=wrongIn(r)
  const added=r.answers.filter(a=>a.added).length
  const skipped=r.answers.filter(a=>a.skipped).length
  return <main className="narrow">
    <h1>本轮完成</h1>
    <p className="sub">{modes[r.mode]} · 共 {r.size} 词，首次拼对 {firstTry(r)} 词，新增错词 {added} 个{skipped?'，跳过 '+skipped+' 个':''}。</p>
    <div className="actions left">
      {wrong.length>0&&<button className="primary" onClick={()=>go('redo')}>再练本轮错词</button>}
      <button className={wrong.length?'link':'primary'} onClick={()=>go('home')}>返回首页</button>
    </div>
    {!!wrong.length&&<section className="block"><h2 className="legend">本轮错词</h2>
      <WordList ids={wrong} data={data}/></section>}
  </main>
}

export function Preferences({data,commit,go}:PageProps){
  const {settings:s}=data
  const file=useRef<HTMLInputElement>(null)
  const [notice,setNotice]=useState('')
  async function restore(f:File){
    try{
      if(f.size>6000000)throw Error()
      const backup=parseBackup(await f.text())
      if(!window.confirm('备份中有 '+learned(backup).length+' 个已学词。恢复后将替换当前进度和设置，确定继续？'))return
      if(commit(d=>{d.current=undefined;d.last=undefined;delete d.tasks;delete d.bookId;Object.assign(d,backup)}))go('home')
    }catch{setNotice('无法读取，请选择 PTE MASTER 导出的完整备份。')}
  }
  return <main className="narrow">
    <h1>设置</h1>
    <section className="block"><h2 className="legend">听读</h2>
      <div className="line">发音<div className="switch">
        <button aria-pressed={s.accent==='us'} onClick={()=>commit(d=>{d.settings.accent='us'})}>美式</button>
        <button aria-pressed={s.accent==='uk'} onClick={()=>commit(d=>{d.settings.accent='uk'})}>英式</button>
      </div></div>
      <label className="line">单词听读时长<select value={s.seconds} onChange={e=>commit(d=>{d.settings.seconds=Number(e.target.value)})}>
        {[5,8,10,15].map(n=><option value={n} key={n}>{n} 秒</option>)}</select></label>
      <div className="line"><Speed settings={s} commit={commit}/><button className="link" onClick={()=>speak(allWords[0],s)}>试听 ability</button></div>
      <p className="muted small">使用合成语音。例句始终以正常语速播放。</p>
    </section>
    <section className="block"><h2 className="legend">学习记录</h2>
      <p className="muted">进度保存在当前浏览器。清理网站数据、更换浏览器或移动文件前，请先导出备份。</p>
      <div className="actions left"><button className="link" onClick={()=>exportData(data)}>导出备份</button>
        <button className="link" onClick={()=>file.current?.click()}>恢复备份</button>
      </div>
      <input hidden ref={file} type="file" accept=".json" onChange={e=>{const f=e.target.files?.[0];if(f)void restore(f);e.target.value=''}}/>
      <p role="status" className="err">{notice}</p>
    </section>
    <section className="block notes"><h2 className="legend">关于词书</h2>
      <p>PTE 学术词汇 V3 与专项词书 · 个人学习版。主题使用原词库的场景标签，部分释义、音标和例句由 AI 辅助整理。</p>
      <p>新旧词书按同一词条共享学习进度。部分短语的原资料没有音标，页面显示词性。</p>
      <p>合成语音使用 Piper 的 LJSpeech 与 Alba 声音。Alba 语料由爱丁堡大学发布，采用 CC BY 4.0 许可。</p>
    </section>
  </main>
}

