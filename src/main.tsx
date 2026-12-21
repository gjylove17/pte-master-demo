import {createRoot} from 'react-dom/client'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {day, type Data, type Round} from './learning'
import {byId,Home,Shelf,Library,Preferences,Setup,Summary,type Page} from './Pages'
import Practice,{type Commit} from './Practice'
import {loadData,persist} from './storage'
import {silence} from './audio'
import Questions from './Questions'
import MediaLab from './MediaLab'
import './style.css'
import './extras.css'
import './lab.css'

function App({initial}:{initial:Data}){
  const [data,render]=useState(initial)
  const latest=useRef(initial)
  const [page,setPage]=useState<Page>('home')
  const [today,setToday]=useState(day)
  const [notice,setNotice]=useState('')
  const [silent,setSilent]=useState(false)
  const [pending,setPending]=useState<Round>()
  const dialog=useRef<HTMLDialogElement>(null)
  const commit:Commit=(change)=>{
    const prev=latest.current
    const next=structuredClone(prev)
    change(next)
    try{
      persist(prev,next)
      latest.current=next
      render(next)
      setNotice('')
      return true
    }catch(err){
      setNotice(err instanceof DOMException?'浏览器未能保存。请确认有足够的存储空间。':String(err).replace('Error: ',''))
      return false
    }
  }
  useLayoutEffect(()=>{document.documentElement.dataset.theme=data.settings.theme},[data.settings.theme])
  useEffect(()=>{
    const status=(e:Event)=>setSilent((e as CustomEvent).detail)
    const onFocus=()=>setToday(day())
    window.addEventListener('focus',onFocus)
    window.addEventListener('voice-status',status)
    const timer=setInterval(onFocus,30000)
    return ()=>{
      clearInterval(timer)
      window.removeEventListener('focus',onFocus)
      window.removeEventListener('voice-status',status)
    }
  },[])
  function go(target:Page){
    silence()
    setSilent(false)
    setToday(day())
    setPage(target)
    window.scrollTo(0,0)
  }
  function launch(r:Round){
    if(commit(d=>{d.current=r}))go('practice')
  }
  function start(r:Round){
    if(data.current){
      setPending(r)
      dialog.current?.showModal()
    }else launch(r)
  }
  const props={data,today,go,start,commit}
  const round=data.current
  const focus=page==='practice'
  return <>
    <header><nav aria-label="主要导航">
      <button className="brand" onClick={()=>go('home')}>PTE MASTER</button>
      <div className="nav-tools">
        {!focus&&<button className="settings" onClick={()=>go(page==='settings'?'home':'settings')}>{page==='settings'?'首页':'设置'}</button>}
        <select aria-label="外观" className="theme" value={data.settings.theme}
          onChange={e=>commit(d=>{d.settings.theme=e.target.value==='dark'?'dark':'light'})}>
          <option value="light">白天</option><option value="dark">夜晚</option>
        </select>
      </div>
    </nav></header>
    {notice&&<p role="alert" className="warning">{notice} <button className="link" onClick={()=>location.reload()}>重新载入</button></p>}
    {silent&&<p className="warning" role="status">合成语音播放受限，请允许当前页面播放声音。</p>}
    {page!=='home'&&!focus&&<div className="back"><button className="link" onClick={()=>go('home')}>← 学习首页</button></div>}
    {page==='home'&&<Home {...props}/>}
    {(page==='new'||page==='review'||page==='test'||page==='redo'||page==='extra')&&<Setup {...props} mode={page}/>}
    {page==='shelf'&&<Shelf {...props}/>}
    {(page==='reading'||page==='writing')&&<Questions key={page} section={page} {...props}/>}
    {(page==='listening'||page==='speaking')&&<MediaLab {...props} key={page} section={page}/>}
    {page==='settings'&&<Preferences {...props}/>}
    {(page==='history'||page==='library')&&<Library {...props} history={page==='history'}/>}
    {page==='summary'&&data.last&&<Summary {...props}/>}
    {focus&&round&&<Practice key={round.queue[0].id+':'+round.queue[0].extra}
      data={data} word={byId.get(round.queue[0].id)!} commit={commit} home={()=>go('home')} complete={()=>go('summary')}/>}
    <dialog ref={dialog} aria-labelledby="replace" onClose={()=>setPending(undefined)}>
      <h2 id="replace">开始新一轮？</h2><p className="muted">这会结束未完成的练习。已学单词、复习日期和错词记录都会保留。</p>
      <div className="actions left">
        <button className="primary" onClick={()=>{dialog.current?.close();go('practice')}}>继续上次</button>
        <button className="link" onClick={()=>{dialog.current?.close();if(pending)launch(pending)}}>开始新一轮</button>
        <button className="link muted" onClick={()=>dialog.current?.close()}>取消</button>
      </div>
    </dialog>
  </>
}
window.ptem?.watch()
const root=createRoot(document.getElementById('root')!)
try{
  root.render(<App initial={loadData()}/>)
}catch{
  root.render(<main className="narrow"><h1>学习记录读取失败</h1><p className="sub">请在正常浏览窗口打开，允许本地存储后重试。原记录仍保留在浏览器里。</p>
    <button className="primary" onClick={()=>location.reload()}>重试</button></main>)
}
