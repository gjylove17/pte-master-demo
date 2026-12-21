import {useEffect,useRef,useState} from 'react'
import {promptText,type Diagram,type Exercise} from './mediaBank'

const duration=(seconds:number)=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
export function Player({q,disabled}:{q:Exercise;disabled:boolean}){
  const player=useRef<HTMLAudioElement>(null)
  const [state,set]=useState<'idle'|'loading'|'playing'|'paused'|'ended'>('idle')
  const [error,warn]=useState('')
  const [speed,rate]=useState(1)
  const [now,tick]=useState(0)
  const [total,length]=useState(0)
  const live=useRef(true)
  const attempt=useRef(0)
  const url=useRef('')
  function stop(){
    attempt.current++
    player.current?.pause()
    window.speechSynthesis?.cancel()
    set('idle')
  }
  useEffect(()=>{
    const audio=player.current!
    live.current=true
    return ()=>{
      live.current=false
      attempt.current++
      audio.pause()
      if(url.current)URL.revokeObjectURL(url.current)
      window.speechSynthesis?.cancel()
    }
  },[])
  useEffect(()=>{if(disabled)stop()},[disabled])
  async function play(){
    const audio=player.current!
    if(state==='playing'){
      if(audio.src){audio.pause();set('paused')}else stop()
      return
    }
    const run=++attempt.current
    warn('')
    set('loading')
    const key=q.type==='SST'||q.type==='RL'?'m2':q.type==='FIB-L'||q.type==='HIW'?'m3':'m1'
    const asset=key+'/'+q.id
    try{
      if(!audio.src){
        const preset=document.getElementById(asset)
        if(preset)audio.src='data:audio/mpeg;base64,'+preset.textContent
        else if(window.ptem){
          const blob=await window.ptem.audio(asset)
          if(!live.current||attempt.current!==run)return
          url.current=URL.createObjectURL(blob)
          audio.src=url.current
        }else if(location.protocol==='http:'||location.protocol==='https:')audio.src='/audio/'+asset+'.mp3'
        else throw Error()
      }
      if(state!=='paused')audio.currentTime=0
      audio.playbackRate=speed
      await audio.play()
      if(run===attempt.current)set('playing')
    }catch{
      if(!live.current||run!==attempt.current)return
      audio.removeAttribute('src')
      if(!window.speechSynthesis){warn('无法播放，请检查网络和浏览器的音频权限。');set('idle');return}
      const u=new SpeechSynthesisUtterance(promptText(q))
      u.lang='en-US'
      u.rate=speed
      warn('当前使用浏览器合成语音。')
      u.onend=()=>{if(run===attempt.current)set('ended')}
      u.onerror=()=>{if(run===attempt.current){warn('播放受限，请检查声音设置后重试。');set('idle')}}
      set('playing')
      speechSynthesis.speak(u)
    }
  }
  return <div className="sound">
    <audio ref={player} onEnded={()=>set('ended')} onLoadedMetadata={e=>length(Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:0)}
      onTimeUpdate={e=>tick(e.currentTarget.currentTime)}/>
    <div className="line">
      <button className="primary" disabled={disabled||state==='loading'} onClick={play}>
        {state==='loading'?'加载中…':state==='playing'?'暂停':state==='paused'?'继续播放':state==='ended'?'重新播放':q.type==='RA'?'播放示范':'播放录音'}</button>
      <label>语速 <select aria-label="录音语速" value={speed} onChange={e=>{const r=Number(e.target.value);rate(r);if(player.current)player.current.playbackRate=r}}>
        {[.75,1,1.25,1.5].map(s=><option key={s} value={s}>{s}×</option>)}</select></label>
    </div>
    <input type="range" aria-label="音频进度" min="0" step=".1" max={total||1} value={Math.min(total,now)} disabled={!total||disabled}
      onChange={e=>{const n=Number(e.target.value);player.current!.currentTime=n;tick(n)}}/>
    <div className="line"><small>合成语音</small><small>{duration(now)} / {total?duration(total):'–:––'}</small></div>
    {error&&<small role="status">{error}</small>}
  </div>
}
export function Recorder({busy,change,clip,setClip}:{busy:boolean;change:(v:boolean)=>void;clip:string;setClip:(url:string)=>void}){
  const ref=useRef<MediaRecorder|null>(null)
  const live=useRef(true)
  const [info,message]=useState('')
  const [seconds,setSeconds]=useState(0)
  const audio=useRef<HTMLAudioElement>(null)
  useEffect(()=>{
    live.current=true
    return ()=>{
      live.current=false
      const recorder=ref.current
      if(recorder?.state==='recording')recorder.stop()
      recorder?.stream.getTracks().forEach(t=>t.stop())
    }
  },[])
  useEffect(()=>{
    if(!busy)return
    const handle=setInterval(()=>setSeconds(s=>s+1),1000)
    return ()=>clearInterval(handle)
  },[busy])
  useEffect(()=>{if(seconds>=120&&ref.current?.state==='recording')ref.current.stop()},[seconds])
  async function record(){
    if(busy){if(ref.current?.state==='recording')ref.current.stop();return}
    audio.current?.pause()
    setSeconds(0)
    change(true)
    message('')
    let stream:MediaStream|undefined
    try{
      if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error()
      stream=await navigator.mediaDevices.getUserMedia({audio:true})
      const stop=()=>stream?.getTracks().forEach(t=>t.stop())
      if(!live.current){stop();return}
      const recorder=new MediaRecorder(stream)
      const parts:Blob[]=[]
      ref.current=recorder
      recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
      recorder.onstop=()=>{
        stop()
        if(!live.current)return
        change(false)
        if(parts.length)setClip(URL.createObjectURL(new Blob(parts,{type:recorder.mimeType})))
        else message('没有收到音频，请重录。')
      }
      recorder.onerror=()=>{stop();if(live.current){change(false);message('录音中断，请重试。')}}
      recorder.start()
    }catch{
      stream?.getTracks().forEach(t=>t.stop())
      if(live.current){change(false);message('麦克风不可用。请检查权限，或直接口述后对照参考。')}
    }
  }
  return <section className="block">
    <h2 className="legend">我的录音 <small>{busy?duration(seconds):'最长 2 分钟'}</small></h2>
    <button className={'record '+(busy?'recording':'')} onClick={record}>{busy?'停止录音':clip?'重新录音':'开始录音'}</button>
    {clip&&!busy&&<audio className="playback" ref={audio} controls src={clip} aria-label="回听我的录音"/>}
    <p className="muted small" role="status">{info||'录音只保留在本页，离开题目即清除。'}</p>
  </section>
}

export function Chart({q}:{q:Diagram}){
  const {labels,values,unit}=q.data_table
  const kind=q.chart_type
  const colors=['#237ad3','#36a892','#e58c3b','#9d7bce','#d3637d','#7893ad']
  const max=Math.max(...values)||1
  const total=values.reduce((a,b)=>a+b,0)||1
  const fmt=(v:number)=>v.toLocaleString('en-US',{maximumFractionDigits:3})
  const points=values.map((v,i)=>[28+i*504/(values.length-1),164-133*v/max])
  const ranges=values.map((_,i)=>100*values.slice(0,i+1).reduce((a,b)=>a+b,0)/total)
  return <figure className="chart" aria-label={q.title}>
    <figcaption>{unit} {kind==='map'?'· 地区数据示意，未提供地理边界':kind==='photo'?'· 场景数据示意，未提供原照片':''}</figcaption>
    {kind==='line'&&<svg viewBox="0 0 560 180" aria-hidden="true">
      {[32,76,120,164].map(y=><path key={y} d={'M 20 '+y+' H 542'} stroke="var(--line)" opacity=".5"/>)}
      <polyline fill="none" stroke="var(--blue)" strokeWidth="3" points={points.map(p=>p.join(',')).join(' ')}/>
      {points.map(([x,y],i)=><g key={i}><circle cx={x} cy={y} r={5} fill="var(--blue)"/><text x={x} y={y-12} textAnchor="middle" fill="currentColor" fontSize={15}>{fmt(values[i])}</text></g>)}
    </svg>}
    {kind==='pie'&&<div className="pie" style={{background:'conic-gradient('+ranges.map((v,i)=>colors[i%colors.length]+' '+(ranges[i-1]||0)+'% '+v+'%').join(',')+')'}}/>}
    {kind==='process'?<ol className="process">{labels.map((v,i)=><li key={i}>{v}<br/><b>{values[i]} {unit}</b></li>)}</ol>:
    <table><tbody>{labels.map((v,i)=><tr key={i}>
      <th scope="row">{kind==='pie'&&<i style={{background:colors[i%colors.length]}}/>}{v}</th>
      {!['table','pie','line'].includes(kind)&&<td className="plot"><span style={{width:100*values[i]/max+'%'}}/></td>}
      <td>{fmt(values[i])}{unit==='%'?'%':''}</td></tr>)}</tbody></table>}
  </figure>
}
