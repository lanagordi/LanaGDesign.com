(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const media = path => window.MayaEmbeddedMedia?.[path] || path;
  const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
  const header = $("#masthead");
  const headerHeight = () => header?.offsetHeight ?? 0;
  const story = $("#top");
  const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
  const number = value => String(value).padStart(2, "0");
  const pageTop = element => element.getBoundingClientRect().top + window.scrollY;
  const canAnimate = Boolean(window.gsap && window.ScrollTrigger);
  document.documentElement.classList.add("enhanced");
  if (canAnimate) gsap.registerPlugin(ScrollTrigger);

  // The film has 417 frames at 30 fps. Cue points follow the cuts in the footage.
  const filmFps = 30;
  const lastFilmFrame = 416;
  const chapters = [
    { frame:0, still:"tower", place:"ראשון לציון", lines:["העיר למטה.","השקט למעלה."], text:"36 קומות של מגורים, עבודה ופנאי. כתובת אחת משלכם.", link:"#checkin", action:"לתיאום ביקור" },
    { frame:117, still:"pool", place:"בריכת הגן", lines:["הבוקר מתחיל","במים."], text:"שחייה בין העצים, לפני הפגישה הראשונה של היום.", link:"#resort", action:"אל מועדון הדיירים" },
    { frame:242, still:"room", place:"הדירה", lines:["הסלון נפתח","אל האופק."], text:"אור אחרון על הספה, דלת פתוחה למרפסת והעיר הרחק למטה.", link:"#apartments", action:"אל תוכניות הדירות" },
    { frame:322, still:"train", place:"תחנת גני האור", lines:["עוד צעד אחד,","ואתם על הקו."], text:"הרכבת הקלה עוצרת בשדרה שלמרגלות המגדל.", link:"#location", action:"אל מפת הסביבה" }
  ];
  const day = [
    ["בריכת הגן","המסלול הראשון, לפני שהשדרה מתעוררת.","pool"],
    ["סטודיו לתנועה","אימון ליד החלונות, מול צמרות הזיתים.","gym"],
    ["קפה בשדרה","אספרסו קצר ואור של בוקר על הדלפק.","cafe"],
    ["ספריית העבודה","שולחן שקט לשעות של ריכוז.","work"],
    ["הגן הפרטי","ארוחת צהריים בצל, במרחק כמה צעדים.","garden"],
    ["טרסת הבריכה","ספר, מגבת וכיסא שפונה אל המים.","still"],
    ["יציאה אל העיר","הרכבת מחכה מעבר לשדרת העצים.","rail"],
    ["חזרה הביתה","האור האחרון נכנס דרך קיר הזכוכית בלובי.","lobby"],
    ["טרקלין הדיירים","כורסה, ספר ושיחה טובה לסיום היום.","lounge"],
    ["המרפסת הפרטית","האורות של ראשון לציון פרושים מתחת.","home"]
  ];
  const plans = [
    ["a2","2 חדרים","דירת שני חדרים","דירה קומפקטית עם מרפסת הפונה אל הגן.",67,11,"03–18"],
    ["b3","3 חדרים","דירת שלושה חדרים","שני חדרי שינה לצד סלון שנפתח אל החוץ.",91,16,"03–18"],
    ["c4","4 חדרים","דירת ארבעה חדרים","סלון פינתי ומרפסת הפונה אל שדרת העצים.",118,21,"03–18"],
    ["w4","4 חדרים","דירת ארבעה חדרים מערבית","חלל אירוח עמוק ומרפסת רחבה לאור אחר הצהריים.",132,26,"19–32"],
    ["d5","5 חדרים","דירת חמישה חדרים","אגף חדרי שינה שקט וחלל משפחתי פתוח.",151,31,"19–32"],
    ["s5","5 חדרים","דירת גן בשמיים","מרפסת עמוקה לאורך חזית הסלון, בקומות העליונות.",179,39,"33–34"],
    ["ph4","פנטהאוז","פנטהאוז ארבעה חדרים","סוויטה ראשית רחבה וטרסה שעוטפת את הקומה.",213,65,"35"],
    ["ph5","פנטהאוז","פנטהאוז חמישה חדרים","קומה פרטית שלמה ומרפסת היקפית מעל העיר.",235,78,"36"]
  ];

  const filmStage = $(".film-stage");
  const film = $("#story-film");
  const filmStill = $(".film-still");
  const filmTrack = $(".film-track i");
  const storyCopy = $("#story-copy");
  const storyScreen = $(".story-screen");
  const chapterButtons = all("[data-chapter]");
  let currentChapter = 0;
  let paintedChapter = 0;
  let wantedFrame = 0;
  let scrubbing = false;
  let loadingFilm = false;
  let captionTween;

  function fitTitle(title) {
    title.style.fontSize = "";
    const size = parseFloat(getComputedStyle(title).fontSize);
    const available = title.clientWidth;
    const widest = Math.max(...Array.from(title.children,line => line.offsetWidth));
    if (available && widest > available) title.style.fontSize = (size * (available - 2) / widest) + "px";
  }
  const sizedTitles = all("#story-title, h2").filter(title => title.id === "story-title" || title.firstElementChild?.classList.contains("paired-line"));
  const titleWidths = new WeakMap();
  const titleObserver = new ResizeObserver(entries => {
    entries.forEach(({target,contentRect}) => {
      if (titleWidths.get(target) !== contentRect.width) {
        titleWidths.set(target,contentRect.width);
        fitTitle(target);
      }
    });
  });
  sizedTitles.forEach(title => titleObserver.observe(title));
  function paintChapter(index) {
    paintedChapter = index;
    const chapter = chapters[index];
    const title = $("#story-title");
    const lines = chapter.lines.map(text => {
      const line = document.createElement("span");
      line.className = "story-line";line.textContent = text;
      return line;
    });
    title.replaceChildren(lines[0],document.createTextNode(" "),lines[1]);
    storyScreen.classList.toggle("later",index !== 0);
    fitTitle(title);
    $("#story-next span").textContent = index === chapters.length-1 ? "לתיאום ביקור" : "גללו לסיור";
    $(".hero-location span").textContent = chapter.place;
    $(".story-sub").textContent = chapter.text;
    const link = $(".hero-button");
    link.firstChild.textContent = chapter.action + " ";
    link.setAttribute("href", chapter.link);
  }
  function selectChapter(index, immediate) {
    if (index === currentChapter && !immediate) return;
    currentChapter = index;
    $("#chapter-number").textContent = number(index + 1);
    chapterButtons.forEach((button, i) => {
      if (i === index) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    captionTween?.kill();
    if (immediate || !scrubbing || story.getBoundingClientRect().bottom <= 0) {
      paintChapter(index);
      storyCopy.style.removeProperty("opacity");
      storyCopy.style.removeProperty("transform");
      return;
    }
    captionTween = gsap.timeline();
    if (paintedChapter !== index) {
      captionTween.to(storyCopy,{opacity:0,y:-5,duration:.15,ease:"power1.in"})
        .call(() => paintChapter(index)).set(storyCopy,{y:6});
    }
    captionTween.to(storyCopy,{opacity:1,y:0,duration:.34,ease:"power2.out",clearProps:"opacity,transform"});
  }

  // Land just past the cut so chapter buttons show the scene beyond the pool dissolve.
  const landingFrame = index => chapters[index].frame + (index ? 12 : 0);
  function presentFrame(frame, useStill = false, immediate = false) {
    let index = 0;
    while (index + 1 < chapters.length && frame >= chapters[index + 1].frame) index++;
    const chapter = chapters[index];
    if (useStill && filmStill.dataset.shot !== chapter.still) {
      filmStill.src = media("assets/film/" + chapter.still + ".webp");
      filmStill.dataset.shot = chapter.still;
    }
    // Follow the tram towards the left edge in a portrait crop.
    const cropFrame = useStill ? landingFrame(index) : frame;
    const focus = [46,49,18,44][index];
    const pan = index === 3 ? 44 * (cropFrame - chapter.frame) / (lastFilmFrame - chapter.frame) : 0;
    filmStage.style.setProperty("--film-position",(focus - pan).toFixed(2) + "%");
    filmTrack.style.transform = "scaleX(" + frame / lastFilmFrame + ")";
    selectChapter(index,immediate);
  }

  const decodedFrame = () => clamp(Math.floor(film.currentTime * filmFps + .001),0,lastFilmFrame);
  function seekFilm() {
    if (!scrubbing || film.error || film.readyState < 2 || film.seeking || decodedFrame() === wantedFrame) return;
    // A subframe offset avoids rounding back onto the previous frame in the demuxer.
    film.currentTime = (wantedFrame + .25) / filmFps;
  }
  function afterDecode() {
    if (!scrubbing || film.error || film.seeking || film.readyState < 2) return;
    filmStage.classList.add("ready");
    presentFrame(decodedFrame());
    // During a fling only the latest pending seek is needed.
    seekFilm();
  }
  function beginVideo() {
    if (decodedFrame() === wantedFrame) afterDecode();
    else seekFilm();
  }
  async function loadFilm() {
    if (film.hasAttribute("src")) {
      beginVideo();
      return;
    }
    if (loadingFilm) return;
    const source = media(film.dataset.film);
    if (location.protocol === "file:" || source.startsWith("data:")) {
      film.src = source;
      return;
    }
    // The local preview server serves whole files. A Blob gives the decoder
    // random access in both directions even when there is no HTTP Range support.
    loadingFilm = true;
    try {
      const response = await fetch(source);
      if (!response.ok) throw new Error("Film unavailable");
      film.src = URL.createObjectURL(await response.blob());
    } catch {
      film.src = source;
    } finally {
      loadingFilm = false;
    }
  }
  film?.addEventListener("loadeddata",beginVideo);
  film?.addEventListener("seeked",afterDecode);
  film?.addEventListener("error",() => {
    filmStage.classList.remove("ready");
    presentFrame(wantedFrame,true);
  });
  function scrubFilm(progress) {
    wantedFrame = Math.round(progress * lastFilmFrame);
    if (!filmStage.classList.contains("ready")) presentFrame(wantedFrame,true);
    seekFilm();
  }
  const tourDistance = () => Math.max(1,story.offsetHeight - storyScreen.offsetHeight);
  // In the showcase the first frames play while the screen is still inside the laptop.
  const filmStartElement = $(".studio-runway") || story;
  const filmStart = () => pageTop(filmStartElement);
  const filmEnd = () => pageTop(story) + tourDistance();
  function goToChapter(index) {
    index = clamp(index, 0, chapters.length - 1);
    const frame = landingFrame(index);
    if (!scrubbing) {
      presentFrame(frame,true,true);
      return;
    }
    const target = Math.max(pageTop(story), filmStart() + (filmEnd() - filmStart()) * frame / lastFilmFrame);
    window.scrollTo({top:target,behavior:Math.abs(target - scrollY) < innerHeight * 1.55 ? "smooth" : "instant"});
  }
  chapterButtons.forEach((button, index) => button.addEventListener("click", () => goToChapter(index)));
  $("#story-next")?.addEventListener("click", () => {
    if (currentChapter < chapters.length - 1) goToChapter(currentChapter + 1);
    else $("#checkin").scrollIntoView({behavior:motionPreference.matches ? "instant" : "smooth"});
  });
  if (canAnimate) {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      if (story) {
        scrubbing = true;
        loadFilm();
        if (scrollY < 4 && (!location.hash || location.hash === "#top")) {
          gsap.fromTo(".hero-location,.story-line,.story-sub,.hero-button",
            {y:12,opacity:.2},{y:0,opacity:1,stagger:.045,duration:.58,ease:"power2.out",clearProps:"transform,opacity"});
        }
        const playhead = { progress:0 };
        gsap.to(playhead, {
          progress:1,ease:"none",onUpdate:() => scrubFilm(playhead.progress),
          scrollTrigger:{trigger:filmStartElement,start:"top top",end:filmEnd,scrub:.24}
        });
      }
      ScrollTrigger.batch(".reveal", {
        start:"top 95%",once:true,interval:.065,
        onEnter:items => gsap.fromTo(items,{y:20,opacity:0},{y:0,opacity:1,stagger:.07,duration:.72,ease:"power3.out",clearProps:"opacity,transform"})
      });
      const projectFrame = $(".project-photo-window");
      gsap.fromTo($("img",projectFrame),{scale:1.16,yPercent:-7},{
        scale:1.16,yPercent:7,ease:"none",
        scrollTrigger:{trigger:projectFrame,start:"top bottom",end:"bottom top",scrub:true}
      });
      all(".retreat-video,.moments > img,.design-picture img,.contact-photo").forEach(photo => {
        gsap.fromTo(photo,{scale:1.1,yPercent:-3},{
          scale:1.04,yPercent:1.7,ease:"none",
          scrollTrigger:{trigger:photo.closest("section"),start:"top bottom",end:"bottom top",scrub:true}
        });
      });
      gsap.fromTo(".triptych img",{yPercent:5,scale:1.13},{yPercent:-3,scale:1.05,stagger:.09,ease:"none",scrollTrigger:{trigger:".triptych",start:"top bottom",end:"bottom top",scrub:true}});
      return () => {
        if (!story) return;
        scrubbing = false;
        filmStage.classList.remove("ready");
        wantedFrame = 0;
        presentFrame(0,true,true);
      };
    });
  } else document.documentElement.classList.add("static-tour");

  const clubVideo = $(".retreat-video");
  let clubInView = false;
  function syncClubVideo() {
    if (!clubInView || document.hidden || motionPreference.matches) {
      clubVideo.pause();
      return;
    }
    if (!clubVideo.hasAttribute("src")) clubVideo.src = media(clubVideo.dataset.film);
    clubVideo.play().catch(() => {}); // A blocked background video retains its poster.
  }
  new IntersectionObserver(([entry]) => {
    clubInView = entry.isIntersecting;
    syncClubVideo();
  }).observe($("#resort"));
  motionPreference.addEventListener("change",syncClubVideo);
  document.addEventListener("visibilitychange",syncClubVideo);

  const mobile = matchMedia("(max-width:740px)");
  mobile.addEventListener("change", updateHeader);
  function updateHeader() {
    const scrolled = scrollY > 36;
    header?.classList.toggle("scrolled", scrolled);
    const gallerySection = $("#day");
    const bounds = gallerySection.getBoundingClientRect();
    const pinnedGallery = gallerySection.classList.contains("scroll-gallery") && bounds.top <= headerHeight() + 1 && bounds.bottom >= innerHeight - 1;
    $(".quick-contact").classList.toggle("visible", $("#project").getBoundingClientRect().top < innerHeight * .72 && $("#contact").getBoundingClientRect().top > innerHeight * .84 && !pinnedGallery && !document.querySelector("dialog[open]"));
  }
  let headerTick = 0;
  addEventListener("scroll", () => {
    if (!headerTick) headerTick = requestAnimationFrame(() => {updateHeader();headerTick = 0;});
  }, {passive:true});
  updateHeader();

  const dayTrack = $(".day-track");
  day.forEach(([title,copy,name]) => {
    const item = document.createElement("article");
    item.className = "day-slide";
    item.innerHTML = '<figure><img loading="lazy" width="800" height="450" alt=""></figure><h3></h3><p></p>';
    const img = $("img", item);
    img.src = media("assets/images/" + name + "-800.webp");
    img.alt = title + " במאיה פריים";
    $("h3", item).textContent = title;
    $("p", item).textContent = copy;
    dayTrack.append(item);
  });
  const dayViewport = $(".day-viewport");
  const daySection = $("#day");
  const stage = $(".day-stage");
  const scrollGallery = matchMedia("(min-width:741px) and (min-height:560px) and (prefers-reduced-motion:no-preference)");
  let moveDay = () => {}, releaseGallery;
  function dayState(index,progress,canPrev,canNext) {
    const period = progress >= .83 ? "night" : progress >= .59 ? "evening" : progress >= .31 ? "afternoon" : "morning";
    if (stage.dataset.time !== period) stage.dataset.time = period;
    const label = number(index) + " / " + day.length;
    if ($("#day-count").textContent !== label) {
      $("#day-count").textContent = number(index) + " / " + day.length;
    }
    $(".day-scrub i").style.transform = "scaleX(" + (.1 + .9*progress) + ")";
    $("#day-prev").disabled = !canPrev;
    $("#day-next").disabled = !canNext;
  }
  $("#day-prev").addEventListener("click",()=>moveDay(-1));
  $("#day-next").addEventListener("click",()=>moveDay(1));
  dayViewport.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();moveDay(event.key === "ArrowLeft" ? 1 : -1);
    }
  });
  function startPinnedDay() {
    daySection.classList.add("scroll-gallery");
    let travel=0, current=0;
    function measure() {
      travel=Math.max(1,dayTrack.scrollWidth-dayViewport.clientWidth);
      daySection.style.height=(stage.offsetHeight+travel)+"px";
    }
    measure();
    const tween=gsap.fromTo(dayTrack,{x:0},{
      x:()=>travel,ease:"none",
      scrollTrigger:{
        trigger:daySection,start:()=>{measure();return "top top+="+headerHeight();},
        end:()=>"+="+travel,scrub:.22,invalidateOnRefresh:true,
        onUpdate:self=>{
          current=Math.round(self.progress*(day.length-1));
          dayState(current+1,self.progress,self.progress>.001,self.progress<.999);
        }
      }
    });
    const trigger=tween.scrollTrigger;
    moveDay=direction=>{
      const index=clamp(current+direction,0,day.length-1);
      window.scrollTo({top:trigger.start+travel*index/(day.length-1),behavior:"smooth"});
    };
    let drag;
    const down=e=>{
      if(e.button!==0)return;
      drag={id:e.pointerId,x:e.clientX,scroll:scrollY};
      dayViewport.setPointerCapture(e.pointerId);
    };
    const move=e=>{
      if(!drag || e.pointerId!==drag.id)return;
      window.scrollTo({top:clamp(drag.scroll+e.clientX-drag.x,trigger.start,trigger.end),behavior:"instant"});
    };
    const up=()=>{drag=null;};
    dayViewport.addEventListener("pointerdown",down);
    dayViewport.addEventListener("pointermove",move);
    dayViewport.addEventListener("lostpointercapture",up);
    dayState(1,0,false,true);
    return ()=>{
      dayViewport.removeEventListener("pointerdown",down);
      dayViewport.removeEventListener("pointermove",move);
      dayViewport.removeEventListener("lostpointercapture",up);
      trigger.kill();tween.kill();gsap.set(dayTrack,{clearProps:"transform"});
      daySection.classList.remove("scroll-gallery");daySection.style.height="";
    };
  }
  function startSwipeDay() {
    if (!window.EmblaCarousel) {
      dayViewport.style.overflowX="auto";$(".slider-controls").hidden=true;
      return ()=>{};
    }
    const carousel=EmblaCarousel(dayViewport,{direction:"rtl",align:"start",containScroll:"trimSnaps",loop:false,duration:25});
    const update=()=>{
      const canNext=carousel.canScrollNext();
      const index=canNext ? carousel.selectedScrollSnap()+1 : day.length;
      dayState(index,(index-1)/(day.length-1),carousel.canScrollPrev(),canNext);
    };
    moveDay=direction=>direction>0 ? carousel.scrollNext(motionPreference.matches) : carousel.scrollPrev(motionPreference.matches);
    carousel.on("select",update).on("reInit",update);update();
    return ()=>carousel.destroy();
  }
  function setupGallery() {
    releaseGallery?.();
    releaseGallery=(canAnimate && scrollGallery.matches) ? startPinnedDay() : startSwipeDay();
    if (canAnimate) requestAnimationFrame(()=>ScrollTrigger.refresh());
  }
  scrollGallery.addEventListener("change",setupGallery);setupGallery();

  // The route is calculated in page coordinates. The cars sample separate points
  // along it so their articulated bodies follow each bend independently.
  const svgNS = "http://www.w3.org/2000/svg";
  const routeWrapper = $("#route-story");
  const rail = $(".page-rail");
  const ink = $(".rail-ink");
  const train = $(".train-set");
  const stationGroup = $(".station-points");
  const cars = all("[data-car]",train);
  const defs = document.createElementNS(svgNS,"defs");
  const clip = document.createElementNS(svgNS,"clipPath");
  clip.id = "travelled-route";
  const clipRect = document.createElementNS(svgNS,"rect");
  clip.append(clipRect); defs.append(clip); rail.prepend(defs);
  ink.setAttribute("clip-path","url(#travelled-route)");
  let distances = [], routeLength = 0, routeTop = 0, routeHeight = 0, carScale = 1;
  function distanceAt(y) {
    let lo = 0, hi = distances.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (distances[mid].y < y) lo = mid;
      else hi = mid;
    }
    const a = distances[lo], b = distances[hi];
    return a.length + (b.length-a.length)*clamp((y-a.y)/(b.y-a.y || 1),0,1);
  }
  function moveTrain() {
    if (!distances.length) return;
    const at = window.scrollY + innerHeight * .56 - routeTop;
    if (motionPreference.matches) {
      clipRect.setAttribute("height",String(routeHeight));
      train.style.visibility = "hidden";
      return;
    }
    const inRange = at >= 0 && at <= routeHeight;
    train.style.visibility = inRange ? "visible" : "hidden";
    clipRect.setAttribute("height",String(clamp(at + 5,0,routeHeight)));
    if (!inRange) return;
    const distance = distanceAt(at);
    cars.forEach(car => {
      const d = clamp(distance - [0,22,40][Number(car.dataset.car)]*carScale,0,routeLength);
      const p = ink.getPointAtLength(d);
      const a = ink.getPointAtLength(Math.max(0,d-1.8));
      const b = ink.getPointAtLength(Math.min(routeLength,d+1.8));
      const angle = Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
      car.setAttribute("transform","translate("+p.x+" "+p.y+") rotate("+angle+") scale("+carScale+")");
    });
  }
  function buildRoute() {
    const w = routeWrapper.clientWidth, height = routeWrapper.offsetHeight;
    if (!w || !height) return;
    const items = all(":scope > section[data-route]",routeWrapper);
    const edge = w < 741 ? Math.max(8,w*.018) : w*.022;
    const side = item => item.dataset.route === "right" ? w-edge : edge;
    const bend = w < 741 ? 26 : 47;
    const mid = w*.5;
    routeTop = pageTop(routeWrapper); routeHeight = height;
    carScale = w < 741 ? .66 : .86;
    let current = side(items[0]);
    let d = "M"+mid+" 0 C"+mid+" 8 "+current+" 11 "+current+" "+(bend*1.8);
    const points = [];
    for (let i=0;i<items.length-1;i++) {
      const next = items[i+1];
      const y = pageTop(next)-routeTop;
      const target = side(next);
      d += " L"+current+" "+(y-bend);
      if (target !== current) {
        d += " C"+current+" "+(y-1)+" "+(mid+(current-mid)*.2)+" "+(y-4)+" "+mid+" "+y;
        d += " S"+target+" "+(y+3)+" "+target+" "+(y+bend);
        points.push([mid,y]);
      } else {
        d += " L"+current+" "+(y+bend);
        points.push([current,y]);
      }
      current = target;
    }
    d += " L"+current+" "+(height-bend)+" Q"+current+" "+(height-5)+" "+mid+" "+height;
    rail.setAttribute("viewBox","0 0 "+w+" "+height);
    clipRect.setAttribute("width",String(w));
    ink.setAttribute("d",d);
    $(".rail-bed").setAttribute("d",d);
    stationGroup.replaceChildren();
    points.forEach(([x,y]) => {
      const dot = document.createElementNS(svgNS,"circle");
      dot.setAttribute("cx",x);dot.setAttribute("cy",y);dot.setAttribute("r",w < 741 ? 2.7 : 4);
      stationGroup.append(dot);
    });
    routeLength = ink.getTotalLength();
    const steps = Math.ceil(routeLength/14);
    distances = Array.from({length:steps+1},(_,i) => {
      const length = routeLength*i/steps;
      return {length,y:ink.getPointAtLength(length).y};
    });
    moveTrain();
  }
  let railTick = 0;
  function requestTrainFrame() {
    if (!railTick) railTick = requestAnimationFrame(() => {moveTrain();railTick=0;});
  }
  addEventListener("scroll",requestTrainFrame,{passive:true});
  let resizeFrame = 0;
  function scheduleMeasure() {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(buildRoute);
  }
  new ResizeObserver(scheduleMeasure).observe(routeWrapper);
  addEventListener("resize",scheduleMeasure);
  motionPreference.addEventListener("change",scheduleMeasure);
  buildRoute();

  const planTabs = $(".plan-tabs");
  const panel = $("#plan-panel");
  let activePlan = 2;
  function pickPlan(index, animate = true) {
    activePlan = index;
    const [code,,title,description,area,balcony,floors] = plans[index];
    all("button",planTabs).forEach((button,i) => {
      button.setAttribute("aria-selected",String(index === i));
      button.tabIndex = index === i ? 0 : -1;
    });
    panel.setAttribute("aria-labelledby","tab-"+code);
    const image = $("#plan-image");
    image.src = media("assets/plans/"+code+".webp");
    image.alt = "תוכנית "+title+" מטיפוס "+code.toUpperCase();
    $(".plan-code").textContent = code.toUpperCase();
    $("#plan-name").textContent = title;
    $("#plan-description").textContent = description;
    $("#plan-area").textContent = area+" מ״ר";
    $("#plan-balcony").textContent = balcony+" מ״ר";
    $("#plan-floors").textContent = floors;
    if (animate && canAnimate && !motionPreference.matches) {
      gsap.fromTo([image,$(".plan-spec")],{opacity:.3,y:4},{opacity:1,y:0,duration:.32,stagger:.03,overwrite:true});
    }
  }
  plans.forEach(([code,short],index) => {
    const tab = document.createElement("button");
    tab.type="button";tab.id="tab-"+code;tab.setAttribute("role","tab");
    tab.setAttribute("aria-controls","plan-panel");
    tab.innerHTML = "<b dir='ltr'>"+code.toUpperCase()+"</b><span>"+short+"</span>";
    tab.addEventListener("click",() => pickPlan(index));
    planTabs.append(tab);
  });
  planTabs.addEventListener("keydown", event => {
    const delta = {ArrowLeft:1,ArrowDown:1,ArrowRight:-1,ArrowUp:-1}[event.key];
    let next = activePlan;
    if (delta) next = (activePlan + delta + plans.length) % plans.length;
    else if (event.key === "Home") next=0;
    else if (event.key === "End") next=plans.length-1;
    else return;
    event.preventDefault();
    pickPlan(next);planTabs.children[next].focus();
  });
  pickPlan(activePlan,false);
  const orientTabs = () => planTabs.setAttribute("aria-orientation",mobile.matches ? "horizontal" : "vertical");
  mobile.addEventListener("change",orientTabs);orientTabs();

  function openDialog(dialog) {
    if (!dialog.open) dialog.showModal();
    document.body.classList.add("dialog-open");updateHeader();
  }
  all("dialog").forEach(dialog => {
    $("[data-close]",dialog).addEventListener("click",() => dialog.close());
    dialog.addEventListener("click",event => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
    dialog.addEventListener("close",() => {
      document.body.classList.toggle("dialog-open",Boolean($("dialog[open]")));updateHeader();
    });
  });
  const navigationDialog = $("#navigation-dialog");
  $(".menu-trigger")?.addEventListener("click",() => openDialog(navigationDialog));
  all('a[href^="#"]').forEach(a => a.addEventListener("click",event => {
    const hash = a.getAttribute("href");
    const target = document.getElementById(hash.slice(1));
    if (!target || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    a.closest("dialog")?.close();
    document.body.classList.remove("dialog-open");
    if (location.hash !== hash) history.pushState(null,"",hash);
    const headHeight = hash === "#top" ? 0 : headerHeight();
    const y = pageTop(target) - headHeight;
    window.scrollTo({top:y,behavior:(!motionPreference.matches && Math.abs(y-scrollY) < innerHeight*1.7) ? "smooth" : "instant"});
    if (hash !== "#top" && event.detail === 0) {
      target.tabIndex = -1;target.focus({preventScroll:true});
    }
  }));
  function selectPlanFormat(format) {
    const [code,,title] = plans[activePlan];
    $("#zoom-plan").src = media("assets/plans/"+code+"."+format);
    $("#zoom-plan").alt = (format === "svg" ? "שרטוט אדריכלי של " : "מבט מרוהט של ") + title;
    all("[data-plan-format]").forEach(button => button.setAttribute("aria-pressed",String(button.dataset.planFormat === format)));
  }
  all("[data-plan-format]").forEach(button => button.addEventListener("click",() => selectPlanFormat(button.dataset.planFormat)));
  $(".plan-enlarge").addEventListener("click",() => {
    const [code,,title] = plans[activePlan];
    $("#zoom-title").textContent = title+" · "+code.toUpperCase();
    selectPlanFormat("webp");
    openDialog($("#plan-dialog"));
  });

  const modelDialog = $("#model-dialog");
  const modelCanvas = $("#model-canvas");
  let model, library, modelUnavailable = false, selectedView = "model";
  function loadThree() {
    if (window.THREE) return Promise.resolve();
    if (library) return library;
    library = new Promise((resolve,reject) => {
      const script = document.createElement("script");
      script.src = "vendor/three.min.js";script.onload = resolve;script.onerror = reject;document.head.append(script);
    });
    return library;
  }
  async function selectView(view) {
    selectedView = view;
    const showModel = view === "model" && !modelUnavailable;
    all("[data-view]",modelDialog).forEach(button => button.setAttribute("aria-pressed",String(button.dataset.view === (showModel ? "model" : "site"))));
    modelCanvas.hidden = !showModel;$("#site-plan").hidden = showModel;
    $(".model-controls").hidden = !showModel;
    $("#model-hint").textContent = showModel ? "גררו לסיבוב הדגם או השתמשו בחצי המקלדת." : "מבט על אל המגדל, גן הזיתים ובריכת המסלולים.";
    if (!showModel) return;
    try {
      await loadThree();
      if (selectedView !== "model" || !modelDialog.open) return;
      if (!model) model = window.createMayaModel(modelCanvas);
      model.resize();
    } catch (err) {
      modelUnavailable = true;
      await selectView("site");
      $('#model-dialog [data-view="model"]').disabled = true;
      $("#model-hint").textContent = "במכשיר זה מוצגת תוכנית המתחם הדו־ממדית.";
    }
  }
  $(".model-open").addEventListener("click",() => { openDialog(modelDialog);selectView(modelUnavailable ? "site" : "model"); });
  all("[data-view]",modelDialog).forEach(button => button.addEventListener("click",() => selectView(button.dataset.view)));
  all("[data-turn]",modelDialog).forEach(button => button.addEventListener("click",() => model?.turn(Number(button.dataset.turn)*.3)));
  $("#model-reset").addEventListener("click",() => model?.reset());

  all(".contact-form").forEach(form => {
    const status = $(".form-status",form);
    function preview(event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      status.textContent = "זו הדגמה בלבד. הפרטים לא נשלחו.";
    }
    $(".demo-send",form).addEventListener("click",preview);
    form.addEventListener("submit",preview);
    form.addEventListener("input",() => {status.textContent="טופס הדגמה מקומי";});
  });

  document.fonts.ready.then(() => {
    sizedTitles.forEach(fitTitle);
    if (canAnimate) ScrollTrigger.refresh();
    buildRoute();
    // Preserve direct chapter links when the local title font changes line breaks.
    const target = document.getElementById(location.hash.slice(1));
    if (target && performance.now() < 2200) target.scrollIntoView({behavior:"instant"});
    updateHeader();
  });
})();
