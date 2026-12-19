// Soft, interruptible pointer lighting, confined to the footer artwork.
export function createFooterLight(footer) {
  const halo=footer.querySelector('.footer-cursor-glow');
  const beam=footer.querySelector('.footer-beam');
  const wordmark=footer.querySelector('.footer-wordmark');
  const light=footer.querySelector('.footer-wordmark-light');
  const finePointer=matchMedia('(hover: hover) and (pointer: fine)');
  let enabled=true,frame=0,last=0,bounds,offset={x:0,y:0};
  let target={x:0,y:0},current={x:0,y:0};
  const stop=()=>{cancelAnimationFrame(frame);frame=0;last=0;footer.classList.remove('is-illuminated');};
  function measure(){
    bounds=footer.getBoundingClientRect();
    const mark=wordmark.getBoundingClientRect();
    offset={x:mark.left-bounds.left,y:mark.top-bounds.top};
  }
  function paint(now){
    frame=0;
    if(!enabled||!finePointer.matches||document.hidden){stop();return;}
    const step=1-Math.exp(-Math.min(64,now-(last||now-16))/95);last=now;
    current.x+=(target.x-current.x)*step;current.y+=(target.y-current.y)*step;
    halo.style.transform=`translate3d(${current.x-420}px,${current.y-420}px,0)`;
    beam.style.transform=`translate3d(${current.x-135}px,0,0) rotate(17deg)`;
    light.style.transform=`translate3d(${current.x-offset.x-325}px,${current.y-offset.y-325}px,0)`;
    if(Math.abs(target.x-current.x)+Math.abs(target.y-current.y)>.25)frame=requestAnimationFrame(paint);
    else last=0;
  }
  function move(event){
    if(!enabled||!finePointer.matches||event.pointerType==='touch')return;
    if(!bounds)measure();
    target={x:event.clientX-bounds.left,y:event.clientY-bounds.top};
    if(!footer.classList.contains('is-illuminated'))current={...target};
    footer.classList.add('is-illuminated');
    if(!frame)frame=requestAnimationFrame(paint);
  }
  footer.addEventListener('pointerenter',move);
  footer.addEventListener('pointermove',move);
  footer.addEventListener('pointerleave',stop);
  addEventListener('scroll',()=>{bounds=null;},{passive:true});
  addEventListener('resize',()=>{bounds=null;},{passive:true});
  finePointer.addEventListener('change',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  return {setEnabled(value){enabled=value;if(!value)stop();}};
}
