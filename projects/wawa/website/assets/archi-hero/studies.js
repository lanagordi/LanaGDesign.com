const model = import('./district.js').catch(error => {
  console.warn('Using the still views of the district.', error);
});
const studies = [
  {id:'wind', title:'רוחות', seconds:6, description:'זרמי אוויר עוקפים את המגדלים ועוברים ביניהם ובמפלס הרחוב.'},
  {id:'heat', title:'עומסי חום', seconds:6, description:'מפת חום על החזיתות. גוונים אדומים מציינים עומס גבוה וגוונים כחולים עומס נמוך.'},
  {id:'solar', title:'חשיפה לשמש וייצור אנרגיה', seconds:6, description:'אור השמש פוגע בפאנלים סולאריים בגגות ובחזיתות. פעימות אור ממחישות את ייצור החשמל.'},
  {id:'daylight', title:'אור טבעי', seconds:7.5, description:'חתך בקומת משרדים מראה כיצד אור השמש חודר מבעד לחלונות אל עמדות העבודה.'}
];

export function createStudies(column, reduced) {
  const stage = column.querySelector('#archi-stage');
  const canvas = stage.querySelector('canvas');
  const poster = stage.querySelector('img');
  const caption = column.querySelector('.study-caption');
  const title = column.querySelector('.study-title');
  const steps = column.querySelector('.study-steps');
  const toggle = column.querySelector('.study-play');
  const rotate = column.querySelector('.study-rotate');
  const events = new AbortController();
  const on = (element, type, handler) => element.addEventListener(type, handler, {signal:events.signal});
  const buttons = studies.map(({title}, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label',title);
    on(button,'click',() => select(i));
    return button;
  });
  steps.replaceChildren(...buttons);

  const entrance = 1.45;
  let index = 0, seconds = reduced ? 3.3 : -entrance;
  let paused = reduced, inView = true, ready = false, contextLost = false;
  let drag, district, lastTime, frame;
  let rotation = 0, returnFrom = 0;
  const canRotate = () => district && !contextLost;

  function label() {
    const study = studies[index];
    title.textContent = study.title;
    stage.dataset.study = study.id;
    canvas.setAttribute('aria-description',study.description);
    poster.alt = study.description;
    buttons.forEach((button,i) => button.setAttribute('aria-pressed',String(i===index)));
    if (!canRotate()) poster.src = './assets/archi-hero/' + study.id + '.webp';
  }

  function draw() {
    if (!ready) return;
    const progress = Math.max(0, seconds / studies[index].seconds);
    buttons[index].style.setProperty('--progress',paused ? 1 : .15+.85*progress);
    if (canRotate()) {
      const construction = Math.min(1,1+seconds/entrance)*3.3;
      district.render(index,progress,rotation,construction);
    }
  }

  function tick(time) {
    const delta = lastTime == null ? 0 : Math.min(.25,(time-lastTime)/1000);
    lastTime = time;
    seconds += delta;
    if (seconds >= studies[index].seconds) {
      seconds -= studies[index].seconds;
      index = (index+1)%studies.length;
      // Settle on the next study's viewing angle by the shortest arc.
      returnFrom = rotation - 360*Math.round(rotation/360);
      label();
    }
    if (returnFrom) {
      const t = Math.min(1,seconds/1.5);
      rotation = returnFrom*(1-t*t*(3-2*t));
      if (t === 1) returnFrom = 0;
    }
    draw();
    frame = requestAnimationFrame(tick);
  }

  function schedule() {
    cancelAnimationFrame(frame);
    lastTime = null;
    if (ready && !paused && !drag && inView && !column.inert && !document.hidden) {
      frame = requestAnimationFrame(tick);
    }
  }

  function playback() {
    toggle.toggleAttribute('data-paused',paused);
    toggle.title = paused ? 'הפעלת ההדמיות' : 'השהיית ההדמיות';
    toggle.setAttribute('aria-label',toggle.title);
    title.setAttribute('aria-live',paused ? 'polite' : 'off');
    draw();
    schedule();
  }

  function select(i) {
    index = i;
    rotation = returnFrom = 0;
    // A paused chapter should always open on a useful, fully developed frame.
    seconds = studies[i].seconds*(paused ? .57 : .11);
    label();
    draw();
    schedule();
  }

  function turn(degrees) {
    returnFrom = 0;
    rotation = degrees;
    if (seconds < 0) seconds = .6;
    draw();
  }
  on(toggle,'click',() => {
    paused = !paused;
    if (paused && seconds < 0) seconds = 3.3;
    playback();
  });
  on(rotate,'click',() => turn(rotation+35));
  on(canvas,'keydown',event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    turn(rotation+(event.key==='ArrowLeft' ? 15 : -15));
  });
  on(canvas,'pointerdown',event => {
    if (!event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    drag = {id:event.pointerId, x:event.clientX, rotation, width:canvas.clientWidth};
    schedule();
  });
  on(canvas,'pointermove',event => {
    if (drag?.id === event.pointerId) turn(drag.rotation+(drag.x-event.clientX)*230/drag.width);
  });
  on(canvas,'lostpointercapture',event => {
    if (drag?.id === event.pointerId) {
      drag = null;
      schedule();
    }
  });

  function resize() {
    if (canRotate()) district.resize(stage.clientWidth);
    draw();
  }
  const sizes = new ResizeObserver(resize);
  sizes.observe(stage);
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
  });
  observer.observe(stage);
  on(document,'visibilitychange',schedule);

  function show() {
    canvas.hidden = rotate.hidden = !canRotate();
    poster.hidden = !!canRotate();
    stage.dataset.model = canRotate() ? 'district' : 'poster';
    if (!canRotate()) drag = null;
    label();
    if (canRotate()) district.resize(stage.clientWidth);
    caption.hidden = false;
    playback();
  }
  model.then(module => {
    if (events.signal.aborted) return;
    try {
      district = module?.createDistrict(canvas);
    } catch (error) {
      console.warn('Using the still views of the district.',error);
    }
    // Attach after Three so it restores its buffers before we redraw.
    on(canvas,'webglcontextlost',event => {
      event.preventDefault();
      contextLost = true;
      show();
    });
    on(canvas,'webglcontextrestored',() => {
      contextLost = false;
      show();
    });
    ready = true;
    show();
  });

  return {
    schedule,
    destroy() {
      ready = false;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      observer.disconnect();
      events.abort();
      district?.dispose();
    }
  };
}
