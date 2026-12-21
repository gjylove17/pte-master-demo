import type {Settings,Word} from './learning'

declare global {
  interface Window {
    ptem?:{id:string;watch:()=>void;audio:(asset:string)=>Promise<Blob>}
  }
}
const audio = new Audio()
let blobUrl=''
let generation=0
let timer:number|undefined
let badAudio=false
function announce(failed:boolean) {
  if(failed===badAudio)return
  badAudio=failed
  window.dispatchEvent(new CustomEvent('voice-status',{detail:failed}))
}
export function silence(){
  generation++
  clearTimeout(timer)
  audio.onended=audio.onerror=null
  audio.pause()
  window.speechSynthesis?.cancel()
}
export function speak(word:Word,settings:Settings,kind:'word'|'sentence'='word',loop=false){
  silence()
  const token=generation
  const rate=kind==='word'?settings.speed:1
  const num=word.id.startsWith('w-')?Number(word.id.slice(2)):0
  const part=num>=888?String(Math.floor((num-888)/1028)+1):''
  const key=settings.accent+part+'/'+word.id+'-'+kind
  const track=document.getElementById(key)
  const lang=settings.accent==='us'?'en-US':'en-GB'
  const replay=()=>{
    if(token===generation && loop)timer=window.setTimeout(play,620)
  }
  // A small developer build without the offline MP3 pack uses the browser's English voice.
  function fallback(){
    if(token!==generation)return
    if(!window.speechSynthesis){announce(true);return}
    const u=new SpeechSynthesisUtterance(word[kind])
    u.lang=lang
    u.rate=rate
    const voice=speechSynthesis.getVoices().find(v=>v.lang.replace('_','-')===lang)
    if(voice)u.voice=voice
    u.onstart=()=>announce(false)
    u.onend=replay
    u.onerror=()=>{if(token===generation)announce(true)}
    speechSynthesis.speak(u)
  }
  async function play(){
    if(token!==generation)return
    if(!track&&!window.ptem){fallback();return}
    if(audio.dataset.key!==key){
      if(track)audio.src='data:audio/mpeg;base64,'+track.textContent
      else{
        try{
          const clip=await window.ptem!.audio(key)
          if(token!==generation)return
          if(blobUrl)URL.revokeObjectURL(blobUrl)
          blobUrl=URL.createObjectURL(clip)
          audio.src=blobUrl
        }catch{fallback();return}
      }
      audio.dataset.key=key
    }
    audio.currentTime=0
    audio.playbackRate=rate
    audio.onended=replay
    audio.play().then(()=>{if(token===generation)announce(false)}).catch(fallback)
  }
  play()
}
window.addEventListener('pagehide',silence)
