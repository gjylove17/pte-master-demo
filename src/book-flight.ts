
type Pose={x:number;y:number;w:number;h:number;angle:number}
function pose(el:HTMLElement,book=false):Pose{
  const r=el.getBoundingClientRect()
  const m=new DOMMatrixReadOnly(getComputedStyle(el).transform==='none'?undefined:getComputedStyle(el).transform)
  return {x:r.left+r.width/2,y:r.top+r.height/2,w:book?el.offsetWidth:r.width,h:book?el.offsetHeight:r.height,angle:Math.atan2(m.b,m.a)*180/Math.PI}
}

export async function morphLibrary(open:boolean,id:string,update:()=>void){
  const stage=document.querySelector<HTMLElement>('.cb-library-scene')
  const q=(s:string)=>stage?.querySelector<HTMLElement>(s)
  const home=q('.cb-home-layer'), shelf=q('.cb-shelf-layer')
  const hero=q('[data-book-opening]'), caseEl=q('.cb-shelf-groups')
  const onHome=q('.cb-landing-cover'), inShelf=q('[data-shelf-book="'+id+'"]')
  if(!(stage&&home&&shelf&&hero&&caseEl&&onHome&&inShelf)){update();return}
  const outgoing=open?home:shelf, incoming=open?shelf:home
  const fromBook=open?onHome:inShelf, toBook=open?inShelf:onHome
  const fromSurface=open?hero:caseEl, toSurface=open?caseEl:hero
  const a=pose(fromBook,true), panelA=pose(fromSurface)
  const y=window.scrollY
  const sprite=fromBook.cloneNode(true) as HTMLElement
  sprite.removeAttribute('data-landing-book')
  sprite.removeAttribute('data-shelf-book')
  sprite.removeAttribute('data-shelf-current')
  sprite.className='cb-cover-wrap cb-scene-book'
  sprite.setAttribute('aria-hidden','true')
  Object.assign(sprite.style,{width:a.w+'px',height:a.h+'px'})
  const surface=document.createElement('div')
  surface.className='cb-scene-surface cb-scene-surface-moving'
  surface.setAttribute('aria-hidden','true')
  const animations:Animation[]=[]
  const ease='cubic-bezier(.26,.68,.24,1)'
  const duration=620
  function play(el:HTMLElement,frames:Keyframe[],ms=duration,easing=ease,delay=0){
    const anim=el.animate(frames,{duration:ms,easing,delay,fill:'both'})
    animations.push(anim)
    return anim
  }
  function onResize(){animations.forEach(a=>{try{a.finish()}catch{}})}
  const bookTransform=(p:Pose)=>'translate3d('+(p.x-a.w/2)+'px,'+(p.y-a.h/2)+'px,0) rotate('+p.angle+'deg) scale('+(p.w/a.w)+','+(p.h/a.h)+')'
  const panelFrame=(p:Pose)=>({transform:'translate3d('+(p.x-p.w/2)+'px,'+(p.y-p.h/2)+'px,0)',width:p.w+'px',height:p.h+'px'})
  let updated=false
  try{
    stage.dataset.morph=open?'opening':'closing'
    stage.append(surface,sprite)
    fromBook.dataset.cbFlightHidden='1'
    toBook.dataset.cbFlightHidden='1'
    update()
    updated=true
    const b=pose(toBook,true), panelB=pose(toSurface)
    outgoing.style.transform='translateY('+(-y)+'px)'
    const backdrop=play(surface,[panelFrame(panelA),panelFrame(panelB)])
    const bookFrames:Keyframe[]=open
      ?[{transform:bookTransform(a),offset:0,easing:'cubic-bezier(.28,.48,.45,1)'},
        {transform:bookTransform({...a,x:a.x+(b.x-a.x)*.16,y:a.y+(b.y-a.y)*.16,w:a.w*1.08,h:a.h*1.08,angle:a.angle*.78}),offset:.23,easing:'cubic-bezier(.35,.55,.25,1)'},
        {transform:bookTransform(b),offset:1}]
      :[{transform:bookTransform(a)},{transform:bookTransform(b)}]
    play(sprite,bookFrames,duration,open?'linear':ease)
    play(outgoing,[{opacity:1},{opacity:0}],242,'ease-in-out')
    play(incoming,[{opacity:0},{opacity:1}],480,'ease-out',70)
    if(open){
      const pad=(n:number)=>Math.max(0,n)+'px'
      const clip=(p:Pose)=>'inset('+pad((p.y-p.h/2)-(panelB.y-panelB.h/2))+' '+pad((panelB.x+panelB.w/2)-(p.x+p.w/2))+' '+pad((panelB.y+panelB.h/2)-(p.y+p.h/2))+' '+pad((p.x-p.w/2)-(panelB.x-panelB.w/2))+' round 15px)'
      play(caseEl,[{clipPath:clip(panelA)},{clipPath:clip(panelB)}])
      const moves=Array.from(shelf.querySelectorAll<HTMLElement>('.cb-shelf-group'))
      moves.forEach((g,i)=>play(g,[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],380,ease,90+i*42))
    }else{
      const current=q('.cb-current')
      if(current)play(current,[{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],360,ease,140)
    }
    window.addEventListener('resize',onResize)
    await backdrop.finished
  }catch{
    if(!updated)update()
  }finally{
    window.removeEventListener('resize',onResize)
    delete stage.dataset.morph
    delete fromBook.dataset.cbFlightHidden
    delete toBook.dataset.cbFlightHidden
    outgoing.style.removeProperty('transform')
    surface.remove()
    sprite.remove()
    animations.forEach(a=>a.cancel())
  }
}
