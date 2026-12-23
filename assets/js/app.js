/* CV CREATE — الواجهة والتوجيه */
(function(){
"use strict";
const {esc,cvHTML,completeness,resumeToText,exportPDF,EXAMPLE}=window.CVRender;
const main=document.getElementById("main");
let currentResume=null, saveTimer=null, adminTab="stats";

function toast(msg){const t=document.getElementById("toast");t.textContent=msg;t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>t.hidden=true,3400);}
function fmtDate(iso){try{return new Date(iso).toLocaleString("ar",{dateStyle:"medium",timeStyle:"short"});}catch(e){return iso||"";}}
function activeTemplates(){return CV.state.templates.filter(t=>t.active!==false);}
function tplName(slug){const t=CV.TEMPLATES.find(x=>x.slug===slug);return t?t.name:slug;}

async function boot(){
  document.getElementById("year").textContent=new Date().getFullYear();
  if(!CV.configured){
    const b=document.getElementById("local-banner");
    b.hidden=false;
    b.textContent="وضع محلي قبل الربط: تُحفظ الحسابات والسير في هذا المتصفح فقط حتى يُربط المشروع بـ Supabase.";
  }
  await CV.refreshSession();
  await CV.loadPublic().catch(()=>{});
  renderChrome(); route();
}
function renderChrome(){
  const actions=document.getElementById("header-actions");
  document.getElementById("nav-dashboard").hidden=!CV.state.user;
  document.getElementById("nav-admin").hidden=!CV.isAdmin();
  if(CV.state.user){
    actions.innerHTML=`<a class="btn btn-outline btn-sm" href="#/dashboard">${esc((CV.state.profile&&CV.state.profile.full_name)||CV.state.user.email)}</a>
      <button class="btn btn-navy btn-sm" id="logout-btn">تسجيل الخروج</button>`;
    document.getElementById("logout-btn").onclick=async()=>{await CV.signOut();renderChrome();toast("تم تسجيل الخروج.");location.hash="#/";};
  } else {
    actions.innerHTML=`<a class="btn btn-outline btn-sm" href="#/login">تسجيل الدخول</a>
      <a class="btn btn-primary btn-sm" href="#/register">إنشاء حساب</a>`;
  }
  const about=CV.state.settings.about;
  if(about)document.getElementById("footer-about").textContent=about;
  const social=CV.state.settings.social||{};
  const links=Object.entries(social).filter(([,v])=>v).map(([k,v])=>`<a href="${esc(v)}" target="_blank" rel="noopener">${esc(k)}</a>`);
  if(links.length)document.getElementById("social-links").innerHTML=links.join("");
  const hash=location.hash||"#/";
  document.querySelectorAll(".main-nav a,.bottom-nav a").forEach(a=>{
    a.classList.toggle("active",a.getAttribute("href")===hash||(hash.startsWith("#/builder")&&a.getAttribute("href")==="#/builder"));
  });
}
document.getElementById("menu-btn").onclick=function(){
  const nav=document.getElementById("main-nav");
  const open=nav.classList.toggle("open");
  this.setAttribute("aria-expanded",open);
};
document.getElementById("main-nav").addEventListener("click",()=>document.getElementById("main-nav").classList.remove("open"));
window.addEventListener("hashchange",()=>{renderChrome();route();window.scrollTo(0,0);});

function route(){
  const hash=(location.hash||"#/").replace(/^#/,"");
  const [path,param]=hash.split("/").filter(Boolean).length?["/"+hash.split("/").filter(Boolean)[0],hash.split("/").filter(Boolean)[1]]:["/",null];
  if(path==="/")return pageHome();
  if(path==="/templates")return pageTemplates();
  if(path==="/builder")return pageBuilder(param);
  if(path==="/ats")return pageATS(param);
  if(path==="/login")return pageAuth("login");
  if(path==="/register")return pageAuth("register");
  if(path==="/forgot")return pageForgot();
  if(path==="/reset")return pageReset();
  if(path==="/dashboard")return pageDashboard();
  if(path==="/admin")return pageAdmin();
  if(path==="/privacy")return pageLegal("privacy");
  if(path==="/terms")return pageLegal("terms");
  if(path==="/contact")return pageContact();
  main.innerHTML=`<div class="container page"><h1>الصفحة غير موجودة</h1><p><a href="#/">عودة إلى الرئيسية</a></p></div>`;
}

/* ============ الرئيسية ============ */
function homeIcon(name){
  const paths={
    layout:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 21V9"/>',
    pen:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    spark:'<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/><circle cx="12" cy="12" r="3"/>',
    file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>',
    save:'<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
    arrow:'<path d="M19 12H5M11 6l-6 6 6 6"/>',
    check:'<path d="M20 6 9 17l-5-5"/>',
    scan:'<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10"/>'
  };
  return `<svg class="home-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[name]||paths.check}</svg>`;
}
function pageHome(){
  const tplCount=activeTemplates().length;
  const features=[
    ["layout","قوالب احترافية",`${tplCount} قالباً مصمماً بعناية تناسب مجالات ومستويات خبرة مختلفة، مع بحث وتصفية بالتصنيف.`,"bento-wide"],
    ["pen","إنشاء سيرة ذاتية بسهولة","محرر تفاعلي بمعاينة مباشرة وحفظ تلقائي، دون خبرة في التصميم.",""],
    ["target","تحليل توافق ATS","فحص بقواعد واضحة يقيس اكتمال الأقسام والكلمات المفتاحية والنتائج الرقمية، ويشرح كل مكوّن.","bento-tall"],
    ["spark","تحسين المحتوى الوظيفي","توصيات عملية لصياغة إنجازاتك بأفعال قوية وأرقام مقنعة.",""],
    ["file","تحميل PDF","تصدير بتنسيق A4 يحافظ على تصميم القالب الذي اخترته.",""],
    ["save","حفظ السير الذاتية","احفظ مشاريعك في حسابك وعد إليها وعدّلها أو انسخها في أي وقت.","bento-wide"]
  ];
  const steps=[["اختر قالب السيرة الذاتية",`من مكتبة تضم ${tplCount} قالباً.`],["أدخل بياناتك","الشخصية والمهنية في المحرر."],
    ["حسّن سيرتك الذاتية","بمعاينة مباشرة ونسبة اكتمال."],["افحص توافقها مع ATS","واحصل على توصيات واضحة."],["حمّلها PDF","جاهزة للإرسال إلى جهات العمل."]];
  const faqs=[
    ["هل أحتاج حساباً لإنشاء سيرة ذاتية؟","يمكنك البدء في المحرر مباشرة، وإنشاء حساب يتيح حفظ مشاريعك والعودة إليها من لوحتك الشخصية."],
    ["ما أنظمة ATS؟","هي أنظمة تتبع المتقدمين التي تستخدمها جهات العمل لفرز السير الذاتية وتصنيفها قبل وصولها إلى مسؤول التوظيف. فحصنا يقيس مؤشرات التوافق بقواعد واضحة ويشرح كل مكوّن من الدرجة."],
    ["هل درجة ATS مضمونة القبول؟","لا. الدرجة تقدير بقواعد محلية داخل متصفحك تساعدك على التحسين، وليست نتيجة نظام بعينه ولا ضماناً للقبول."],
    ["بأي صيغة أصدّر سيرتي؟","بصيغة PDF بتنسيق A4 يحافظ على تصميم القالب والألوان التي اخترتها."],
    ["هل بياناتي آمنة؟","عند ربط المنصة بقاعدة البيانات، تُحمى البيانات بسياسات صلاحيات تجعل كل مستخدم يرى سيره فقط. وفي الوضع المحلي قبل الربط تبقى البيانات في متصفحك ولا تُرسل لأي خادم."]
  ];
  const marquee=["قوالب مهنية","معاينة مباشرة","فحص ATS مشروح","تصدير PDF A4","حفظ تلقائي","تصنيفات متعددة","محرر عربي RTL"];
  main.innerHTML=`
  <section class="hero hero-stage">
    <div class="hero-orbit" aria-hidden="true"><span></span><span></span><span></span></div>
    <div class="container hero-grid">
    <div class="hero-copy reveal">
      <p class="hero-kicker"><span></span>منصة عربية لصناعة السير الذاتية</p>
      <h1>أنشئ سيرتك الذاتية <em>باحترافية،</em> وافتح أبواب الفرص الوظيفية</h1>
      <p class="hero-lead">أنشئ سيرة ذاتية احترافية تلفت انتباه أصحاب العمل، وحسّن فرصك في اجتياز أنظمة ATS باستخدام أدوات ذكية وسهلة الاستخدام.</p>
      <div class="hero-actions">
        <a class="btn btn-primary btn-cta" href="#/builder"><span>ابدأ إنشاء سيرتك الذاتية</span>${homeIcon("arrow")}</a>
        <a class="btn btn-outline btn-cta-ghost" href="#/ats">${homeIcon("scan")}<span>افحص سيرتك الذاتية مجانًا</span></a>
      </div>
      <ul class="hero-proof" aria-label="خصائص المنصة">
        <li>${homeIcon("check")}<span><strong>${tplCount}</strong> قالباً</span></li>
        <li>${homeIcon("check")}<span>فحص ATS بقواعد مشروحة</span></li>
        <li>${homeIcon("check")}<span>تصدير PDF بتنسيق A4</span></li>
      </ul>
    </div>
    <div class="hero-visual reveal" >
      <div class="hero-panel" aria-hidden="true"></div>
      <div class="hero-sheet-back hero-sheet-back-a" aria-hidden="true"></div>
      <div class="hero-sheet-back hero-sheet-back-b" aria-hidden="true"></div>
      <div class="hero-preview" aria-hidden="true">${cvHTML(EXAMPLE)}</div>
      <div class="hero-float hero-float-templates" aria-hidden="true">${homeIcon("layout")}<span><strong>${tplCount} قالباً</strong><small>بحث وتصفية فورية</small></span></div>
      <div class="hero-float hero-float-ats" aria-hidden="true">${homeIcon("target")}<span><strong>فحص ATS</strong><small>قواعد واضحة ومشروحة</small></span></div>
      <div class="hero-badge">معاينة تصميم <span>• مثال توضيحي</span></div>
    </div>
  </div>
  <div class="hero-marquee" aria-hidden="true"><div class="hero-marquee-track">${[...marquee,...marquee].map(x=>`<span>${x}</span><i></i>`).join("")}</div></div>
  </section>
  <section class="block home-features"><div class="container">
    <div class="section-head reveal"><p class="section-kicker">قدرات المنصة</p><h2>مميزات المنصة</h2><p class="sub">كل ما تحتاجه لبناء سيرة ذاتية قوية في مكان واحد، من أول سطر حتى ملف PDF جاهز للإرسال.</p></div>
    <div class="cards bento-grid">${features.map((f,i)=>`<article class="card bento-card ${f[3]} reveal" style="--reveal-delay:${i*60}ms"><div class="icon" aria-hidden="true">${homeIcon(f[0])}</div><h3>${f[1]}</h3><p>${f[2]}</p><span class="bento-index" aria-hidden="true">0${i+1}</span></article>`).join("")}</div>
  </div></section>
  <section class="block home-steps"><div class="container">
    <div class="section-head section-head-row reveal"><div><p class="section-kicker">مسار واضح</p><h2>كيف تعمل المنصة؟</h2></div><p class="sub">خمس خطوات من الصفر إلى ملف جاهز للإرسال، دون تشتيت ودون أدوات خارجية.</p></div>
    <ol class="steps timeline">${steps.map((s,i)=>`<li class="step reveal" style="--reveal-delay:${i*70}ms"><b>${i+1}</b><h3>${s[0]}</h3><p>${s[1]}</p></li>`).join("")}</ol>
  </div></section>
  <section class="block home-templates"><div class="container">
    <div class="section-head section-head-row reveal"><div><p class="section-kicker">مكتبة التصاميم</p><h2>معرض القوالب</h2></div><p class="sub">معاينة تصميم لكل قالب — بيانات المثال توضيحية فقط. اختر قالباً وابدأ التحرير فوراً.</p></div>
    <div class="tpl-grid home-tpl-grid reveal">${templateCards(activeTemplates().slice(0,6))}</div>
    <p class="home-templates-action"><a class="btn btn-light btn-cta" href="#/templates"><span>عرض كل القوالب (${tplCount})</span>${homeIcon("arrow")}</a></p>
  </div></section>
  <section class="home-final-cta"><div class="container"><div class="final-cta-card reveal">
    <div><p class="section-kicker">ابدأ من حيث أنت</p><h2>سيرتك القادمة تبدأ بسطر واحد</h2><p>أنشئ سيرة جديدة من قالب جاهز، أو افحص سيرتك الحالية أولاً لتعرف ما يحتاج تحسيناً.</p></div>
    <div class="final-cta-actions">
      <a class="btn btn-primary btn-cta" href="#/builder"><span>ابدأ إنشاء سيرتك الذاتية</span>${homeIcon("arrow")}</a>
      <a class="btn btn-outline btn-cta-ghost" href="#/ats"><span>افحص سيرتك الذاتية مجانًا</span></a>
    </div>
  </div></div></section>
  <section class="block faq home-faq"><div class="container faq-grid">
    <div class="section-head reveal"><p class="section-kicker">قبل أن تبدأ</p><h2>الأسئلة الشائعة</h2><p class="sub">إجابات سريعة عن المنصة وفحص ATS وحدود الدرجة بصراحة.</p></div>
    <div class="faq-list reveal">${faqs.map(f=>`<details><summary>${f[0]}</summary><p>${f[1]}</p></details>`).join("")}</div>
  </div></section>`;
  initHomeMotion();
}
function initHomeMotion(){
  const items=[...main.querySelectorAll(".reveal")];
  if(!items.length)return;
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches||!("IntersectionObserver" in window)){
    items.forEach(el=>el.classList.add("is-visible"));return;
  }
  const io=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("is-visible");io.unobserve(entry.target);}});
  },{threshold:.12,rootMargin:"0px 0px -6% 0px"});
  items.forEach(el=>io.observe(el));
}
function templateCards(list){
  return (list||activeTemplates()).map(t=>{
    const ex={...EXAMPLE,template:t.slug};
    return `<div class="tpl-card"><div class="tpl-thumb">${cvHTML(ex)}</div>
      <div class="tpl-body"><div><h3>${esc(t.name)}</h3><p>${esc(t.desc||"")}</p>${t.cat?`<span class="tpl-cat">${esc(t.cat)}</span>`:""}</div>
      <a class="btn btn-primary btn-sm" href="#/builder/new-${esc(t.slug)}">استخدم القالب</a></div></div>`;
  }).join("")||`<p class="muted">لا توجد قوالب مفعّلة حالياً.</p>`;
}
function pageTemplates(){
  const cats=["الكل",...new Set(activeTemplates().map(t=>t.cat).filter(Boolean))];
  main.innerHTML=`<div class="container page"><h1>قوالب السيرة الذاتية (${activeTemplates().length})</h1>
    <p class="muted">اختر قالباً وابدأ التحرير فوراً. يمكنك تغيير القالب والألوان لاحقاً دون فقدان بياناتك. المعاينات بيانات مثال توضيحية.</p>
    <div class="tpl-tools panel">
      <div class="field" style="flex:1;min-width:200px"><label for="tpl-search">ابحث عن قالب</label>
        <input id="tpl-search" type="search" placeholder="مثال: تقني، أنيق، مبيعات…"></div>
      <div class="tabs" id="tpl-cats" role="group" aria-label="تصفية القوالب بالتصنيف" style="margin:0">
        ${cats.map((c,i)=>`<button type="button" class="tab ${i===0?"active":""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}
      </div>
    </div>
    <p class="muted" id="tpl-count" aria-live="polite"></p>
    <div class="tpl-grid" id="tpl-grid" style="margin-top:10px"></div></div>`;
  let cat="الكل";
  const grid=document.getElementById("tpl-grid"),count=document.getElementById("tpl-count"),search=document.getElementById("tpl-search");
  function apply(){
    const q=search.value.trim().toLowerCase();
    const list=activeTemplates().filter(t=>(cat==="الكل"||t.cat===cat)&&
      (!q||(t.name+" "+(t.desc||"")+" "+(t.cat||"")).toLowerCase().includes(q)));
    grid.innerHTML=templateCards(list);
    count.textContent="عرض "+list.length+" من "+activeTemplates().length+" قالباً";
  }
  search.addEventListener("input",apply);
  document.querySelectorAll("#tpl-cats [data-cat]").forEach(b=>b.onclick=()=>{
    cat=b.dataset.cat;
    document.querySelectorAll("#tpl-cats [data-cat]").forEach(x=>x.classList.toggle("active",x===b));
    apply();});
  apply();
}

/* ============ المحرر ============ */
const ITEM_FIELDS={
  experience:[["title","المسمى الوظيفي"],["company","اسم الشركة"],["start","تاريخ البداية"],["end","تاريخ النهاية (أو: حتى الآن)"],["desc","وصف المهام والإنجازات — كل إنجاز في سطر","textarea"]],
  education:[["school","اسم الجامعة / المؤسسة"],["field","التخصص"],["degree","الدرجة العلمية"],["year","سنة التخرج"]],
  languages:[["name","اللغة"],["level","مستوى الإتقان"]],
  certifications:[["name","اسم الشهادة / الدورة"],["issuer","الجهة المانحة"],["year","السنة"]],
  projects:[["name","اسم المشروع / الإنجاز"],["desc","الوصف — كل نقطة في سطر","textarea"]]
};
const ITEM_LABEL={experience:"خبرة",education:"مؤهل",languages:"لغة",certifications:"شهادة",projects:"مشروع"};

async function pageBuilder(param){
  main.innerHTML=`<div class="container page"><p class="muted">جارٍ تجهيز المحرر…</p></div>`;
  try{
    if(param&&param.startsWith("new-")){
      currentResume=CV.newResume("سيرة ذاتية جديدة",param.slice(4));
      await CV.saveResume(currentResume).catch(()=>{});
    } else if(param){
      currentResume=await CV.getResume(param);
      if(!currentResume){main.innerHTML=`<div class="container page"><h1>لم تُعثر على السيرة</h1><p>قد تكون حُذفت أو لا تملك صلاحية الوصول إليها.</p><p><a class="btn btn-primary" href="#/builder">إنشاء سيرة جديدة</a></p></div>`;return;}
    } else if(!currentResume){
      const list=await CV.listResumes().catch(()=>[]);
      currentResume=list[0]||CV.newResume();
      if(!list.length)await CV.saveResume(currentResume).catch(()=>{});
    }
  }catch(e){currentResume=CV.newResume();}
  renderBuilder();
}
function fieldHTML(label,value,attrs,type){
  const id="f-"+Math.random().toString(36).slice(2,8);
  const input=type==="textarea"
    ?`<textarea id="${id}" ${attrs}>${esc(value||"")}</textarea>`
    :`<input id="${id}" type="text" value="${esc(value||"")}" ${attrs}>`;
  return `<div class="field ${type==="textarea"?"full":""}"><label for="${id}">${label}</label>${input}</div>`;
}
function sectionEditor(key){
  const d=currentResume.data,p=d.personal;
  const label=CV.SECTIONS.find(s=>s.key===key).label;
  let body="";
  if(key==="summary"){
    body=`<div class="form-grid">${fieldHTML("نبذة شخصية قصيرة",p.summary,`data-bind="personal.summary"`,"textarea")}</div>`;
  } else if(key==="skills"){
    body=`<div class="chips" id="skill-chips">${(d.skills||[]).map((s,i)=>`<span class="chip">${esc(s)}<button type="button" data-del-skill="${i}" aria-label="حذف ${esc(s)}">×</button></span>`).join("")}</div>
      <form id="skill-form" style="display:flex;gap:8px;margin-top:12px">
        <div class="field" style="flex:1"><label for="skill-input">إضافة مهارة</label><input id="skill-input" type="text" placeholder="مثال: إدارة المشاريع"></div>
        <button class="btn btn-primary btn-sm" type="submit" style="align-self:end">إضافة</button></form>`;
  } else {
    const items=d[key]||[];
    body=items.map((item,i)=>`<div class="item-box"><div class="form-grid">
      ${ITEM_FIELDS[key].map(([f,l,t])=>fieldHTML(l,item[f],`data-item="${key}" data-index="${i}" data-field="${f}"`,t)).join("")}
      </div><button class="btn btn-danger btn-sm" type="button" data-del-item="${key}:${i}">حذف ${ITEM_LABEL[key]}</button></div>`).join("")
      +`<button class="btn btn-outline btn-sm" type="button" data-add-item="${key}">+ إضافة ${ITEM_LABEL[key]}</button>`;
  }
  return `<section class="edit-section" draggable="true" data-section="${key}" aria-label="${label}">
    <header><span aria-hidden="true" title="اسحب لترتيب القسم">⠿</span><h3>${label}</h3>
      <button class="icon-btn" type="button" data-move="${key}:-1" aria-label="نقل ${label} لأعلى">↑</button>
      <button class="icon-btn" type="button" data-move="${key}:1" aria-label="نقل ${label} لأسفل">↓</button></header>
    <div class="body">${body}</div></section>`;
}
function renderBuilder(){
  const r=currentResume,p=r.data.personal;
  main.innerHTML=`<div class="container page">
    <h1>محرر السيرة الذاتية</h1>
    <p class="muted" id="save-status">${CV.state.user?"يُحفظ تلقائياً في حسابك.":"يُحفظ تلقائياً في هذا المتصفح. أنشئ حساباً لحفظ مشاريعك والعودة إليها."}</p>
    <div class="builder-tools panel" style="padding:16px">
      <div class="field" style="flex:1;min-width:180px"><label for="resume-title">عنوان المشروع</label>
        <input id="resume-title" type="text" value="${esc(r.title)}"></div>
      <div class="field"><label for="tpl-select">القالب</label>
        <select id="tpl-select">${[...new Set(activeTemplates().map(t=>t.cat||"أخرى"))].map(c=>`<optgroup label="${esc(c)}">${activeTemplates().filter(t=>(t.cat||"أخرى")===c).map(t=>`<option value="${esc(t.slug)}" ${t.slug===r.template?"selected":""}>${esc(t.name)}</option>`).join("")}</optgroup>`).join("")}</select></div>
      <div class="field"><label>اللون</label><div class="color-dots" role="group" aria-label="لون القالب">
        ${CV.COLORS.map(c=>`<button type="button" class="color-dot ${c===r.color?"active":""}" data-color="${c}" style="background:${c}" aria-label="لون ${c}"></button>`).join("")}
      </div></div>
      <button class="btn btn-success" id="export-btn" type="button">⬇ تحميل PDF</button>
      <button class="btn btn-outline" id="ats-btn" type="button">🎯 فحص ATS</button>
      <button class="btn btn-outline" id="new-btn" type="button">+ سيرة جديدة</button>
    </div>
    <div style="margin-bottom:18px"><div style="display:flex;justify-content:space-between;font-weight:700;color:var(--navy)">
      <span>نسبة اكتمال السيرة</span><span id="complete-pct">${completeness(r)}%</span></div>
      <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${completeness(r)}" id="complete-bar">
      <div style="width:${completeness(r)}%"></div></div></div>
    <div class="builder-layout">
      <div>
        <section class="edit-section"><header><h3>المعلومات الشخصية</h3></header><div class="body"><div class="form-grid">
          ${fieldHTML("الاسم الكامل",p.fullName,`data-bind="personal.fullName"`)}
          ${fieldHTML("المسمى الوظيفي",p.jobTitle,`data-bind="personal.jobTitle"`)}
          ${fieldHTML("البريد الإلكتروني",p.email,`data-bind="personal.email" type="email"`)}
          ${fieldHTML("رقم الهاتف",p.phone,`data-bind="personal.phone" type="tel"`)}
          ${fieldHTML("الموقع الجغرافي",p.location,`data-bind="personal.location"`)}
          ${fieldHTML("رابط LinkedIn",p.linkedin,`data-bind="personal.linkedin"`)}
        </div></div></section>
        <div id="sections-wrap">${r.sectionOrder.map(sectionEditor).join("")}</div>
      </div>
      <div class="preview-sticky"><h2 style="color:var(--navy);margin-top:0">المعاينة المباشرة</h2>
        <div class="preview-scroll" id="preview">${cvHTML(r)}</div></div>
    </div></div>`;
  bindBuilder();
}
function refreshPreview(){
  const r=currentResume,pct=completeness(r);
  document.getElementById("preview").innerHTML=cvHTML(r);
  document.getElementById("complete-pct").textContent=pct+"%";
  const bar=document.getElementById("complete-bar");
  bar.setAttribute("aria-valuenow",pct);bar.firstElementChild.style.width=pct+"%";
  clearTimeout(saveTimer);
  saveTimer=setTimeout(async()=>{
    const st=document.getElementById("save-status");
    try{await CV.saveResume(r);if(st)st.textContent="حُفظ تلقائياً • "+fmtDate(r.updated_at);}
    catch(e){if(st)st.textContent="تعذّر الحفظ: "+e.message;}
  },600);
}
function bindBuilder(){
  const r=currentResume;
  document.getElementById("resume-title").addEventListener("input",e=>{r.title=e.target.value;refreshPreview();});
  document.getElementById("tpl-select").addEventListener("change",e=>{r.template=e.target.value;refreshPreview();toast("طُبّق قالب "+tplName(r.template));});
  document.querySelectorAll("[data-color]").forEach(b=>b.onclick=()=>{
    r.color=b.dataset.color;
    document.querySelectorAll("[data-color]").forEach(x=>x.classList.toggle("active",x===b));
    refreshPreview();});
  document.getElementById("export-btn").onclick=()=>{exportPDF(r);CV.logEvent("export_pdf",r.title);};
  document.getElementById("ats-btn").onclick=()=>{sessionStorage.setItem("cvcreate_ats_text",resumeToText(r));location.hash="#/ats";};
  document.getElementById("new-btn").onclick=async()=>{currentResume=CV.newResume();await CV.saveResume(currentResume).catch(()=>{});renderBuilder();toast("بدأت سيرة ذاتية جديدة.");};
  main.querySelectorAll("[data-bind]").forEach(el=>el.addEventListener("input",()=>{
    const [,field]=el.dataset.bind.split(".");r.data.personal[field]=el.value;refreshPreview();}));
  main.querySelectorAll("[data-item]").forEach(el=>el.addEventListener("input",()=>{
    r.data[el.dataset.item][+el.dataset.index][el.dataset.field]=el.value;refreshPreview();}));
  main.querySelectorAll("[data-add-item]").forEach(b=>b.onclick=()=>{
    const key=b.dataset.addItem;const item={};ITEM_FIELDS[key].forEach(([f])=>item[f]="");
    r.data[key].push(item);renderBuilder();refreshPreview();});
  main.querySelectorAll("[data-del-item]").forEach(b=>b.onclick=()=>{
    const [key,i]=b.dataset.delItem.split(":");r.data[key].splice(+i,1);renderBuilder();refreshPreview();});
  const sf=document.getElementById("skill-form");
  if(sf)sf.onsubmit=e=>{e.preventDefault();
    const v=document.getElementById("skill-input").value.trim();if(!v)return;
    r.data.skills.push(v);renderBuilder();refreshPreview();
    const inp=document.getElementById("skill-input");if(inp)inp.focus();};
  main.querySelectorAll("[data-del-skill]").forEach(b=>b.onclick=()=>{
    r.data.skills.splice(+b.dataset.delSkill,1);renderBuilder();refreshPreview();});
  main.querySelectorAll("[data-move]").forEach(b=>b.onclick=()=>{
    const [key,dir]=b.dataset.move.split(":");const i=r.sectionOrder.indexOf(key),j=i+ +dir;
    if(j<0||j>=r.sectionOrder.length)return;
    [r.sectionOrder[i],r.sectionOrder[j]]=[r.sectionOrder[j],r.sectionOrder[i]];
    renderBuilder();refreshPreview();});
  /* السحب والإفلات لترتيب الأقسام */
  let dragKey=null;
  main.querySelectorAll(".edit-section[data-section]").forEach(sec=>{
    sec.addEventListener("dragstart",e=>{dragKey=sec.dataset.section;sec.classList.add("dragging");e.dataTransfer.effectAllowed="move";});
    sec.addEventListener("dragend",()=>sec.classList.remove("dragging"));
    sec.addEventListener("dragover",e=>e.preventDefault());
    sec.addEventListener("drop",e=>{e.preventDefault();
      const target=sec.dataset.section;if(!dragKey||dragKey===target)return;
      const order=r.sectionOrder.filter(k=>k!==dragKey);
      order.splice(order.indexOf(target),0,dragKey);r.sectionOrder=order;
      renderBuilder();refreshPreview();});
  });
}

/* ============ فحص ATS ============ */
function pageATS(){
  const prefill=sessionStorage.getItem("cvcreate_ats_text")||"";
  sessionStorage.removeItem("cvcreate_ats_text");
  main.innerHTML=`<div class="container page"><h1>فحص توافق ATS</h1>
    <p class="muted">ارفع سيرتك PDF أو DOCX أو الصق نصها، وأضف الوصف الوظيفي اختيارياً لمقارنة الكلمات المفتاحية.
    التحليل بقواعد محلية واضحة داخل متصفحك، وكل مكوّن من الدرجة مشروح.</p>
    <div class="ats-grid" style="margin-top:20px">
      <div class="panel">
        <div class="dropzone" id="dropzone" role="button" tabindex="0" aria-label="رفع ملف السيرة الذاتية">
          <div style="font-size:2.2rem" aria-hidden="true">📄</div>
          <strong>اسحب ملف PDF أو DOCX هنا أو اضغط للاختيار</strong>
          <div class="muted" id="file-name">الحد الأقصى 10MB — يُقرأ الملف في متصفحك</div>
        </div>
        <input type="file" id="ats-file" accept=".pdf,.docx,.txt" hidden>
        <div class="field" style="margin-top:16px"><label for="ats-text">أو الصق نص السيرة الذاتية</label>
          <textarea id="ats-text" rows="9" placeholder="الصق نص سيرتك هنا…">${esc(prefill)}</textarea></div>
        <div class="field"><label for="ats-jd">الوصف الوظيفي المستهدف (اختياري)</label>
          <textarea id="ats-jd" rows="6" placeholder="الصق إعلان الوظيفة لاستخراج كلماته المفتاحية ومقارنتها بسيرتك…"></textarea></div>
        <div id="ats-error"></div>
        <button class="btn btn-primary" id="ats-run" type="button" style="width:100%">🎯 افحص التوافق الآن</button>
      </div>
      <div id="ats-result"><div class="panel"><h2 style="margin-top:0;color:var(--navy)">النتيجة</h2>
        <p class="muted">ستظهر هنا درجة التوافق المحسوبة من قواعد واضحة، مع نقاط القوة والمشكلات والكلمات المفتاحية المفقودة وتوصيات التحسين.</p></div></div>
    </div></div>`;
  const fileInput=document.getElementById("ats-file"),dz=document.getElementById("dropzone");
  const errBox=document.getElementById("ats-error");
  const showErr=m=>errBox.innerHTML=`<div class="alert alert-error" role="alert">${esc(m)}</div>`;
  async function handleFile(file){
    if(!file)return;
    errBox.innerHTML="";document.getElementById("file-name").textContent="جارٍ قراءة: "+file.name+" …";
    try{
      const text=await CVATS.extractText(file);
      document.getElementById("ats-text").value=text;
      document.getElementById("file-name").textContent="✓ قُرئ الملف: "+file.name+" ("+text.split(/\s+/).filter(Boolean).length+" كلمة مستخرجة)";
      toast("استُخرج نص الملف بنجاح.");
    }catch(e){document.getElementById("file-name").textContent="تعذّرت قراءة الملف.";showErr(e.message);}
  }
  dz.onclick=()=>fileInput.click();
  dz.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();fileInput.click();}};
  fileInput.onchange=()=>handleFile(fileInput.files[0]);
  dz.ondragover=e=>{e.preventDefault();dz.style.borderColor="var(--blue)";};
  dz.ondragleave=()=>dz.style.borderColor="";
  dz.ondrop=e=>{e.preventDefault();handleFile(e.dataTransfer.files[0]);};
  document.getElementById("ats-run").onclick=async()=>{
    errBox.innerHTML="";
    const text=document.getElementById("ats-text").value;
    const jd=document.getElementById("ats-jd").value;
    let result;
    try{result=CVATS.analyze(text,jd);}
    catch(e){showErr(e.message);return;}
    renderAtsResult(result);
    CV.saveAtsCheck(result).catch(()=>{});
  };
  if(prefill)document.getElementById("ats-run").click();
}
function renderAtsResult(r){
  const list=(items,empty)=>items.length?`<ul class="tight">${items.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:`<p class="muted">${empty}</p>`;
  document.getElementById("ats-result").innerHTML=`<div class="panel">
    <div class="score-ring" style="--p:${r.score}" role="img" aria-label="درجة التوافق ${r.score} من 100">
      <div><div><b>${r.score}</b><br><span>من 100</span></div></div></div>
    <p class="muted" style="text-align:center">${r.wordCount} كلمة • ${fmtDate(r.analyzedAt)}</p>
    <div class="alert alert-info">${esc(r.disclaimer)}</div>
    <h3 style="color:var(--navy)">مكوّنات الدرجة</h3>
    <div class="table-wrap"><table class="data"><thead><tr><th>المكوّن</th><th>الدرجة</th><th>التفسير</th></tr></thead>
    <tbody>${r.components.map(c=>`<tr><td><strong>${esc(c.label)}</strong></td>
      <td>${c.score===null?"لم تُحسب":c.score+" / "+c.max}</td><td>${esc(c.detail)}</td></tr>`).join("")}</tbody></table></div>
    <h3 style="color:var(--success)">✅ نقاط القوة</h3>${list(r.strengths,"لا نقاط قوة بارزة بعد — طبّق التوصيات أدناه.")}
    <h3 style="color:var(--danger)">⚠️ المشكلات المكتشفة</h3>${list(r.issues,"لم تُكتشف مشكلات في القواعد المفحوصة.")}
    ${r.hasJobDescription?`<h3 style="color:var(--navy)">الكلمات المفتاحية</h3>
      <p><strong>موجودة في سيرتك:</strong></p><div class="chips">${r.foundKeywords.map(k=>`<span class="chip kw-found">${esc(k)}</span>`).join("")||'<span class="muted">لا شيء</span>'}</div>
      <p style="margin-top:12px"><strong>مفقودة من سيرتك:</strong></p><div class="chips">${r.missingKeywords.map(k=>`<span class="chip kw-missing">${esc(k)}</span>`).join("")||'<span class="muted">لا شيء — مطابقة كاملة للكلمات المستخرجة</span>'}</div>`:""}
    <h3 style="color:var(--navy)">💡 توصيات التحسين</h3>${list(r.recommendations,"سيرتك متوافقة جيداً مع القواعد المفحوصة.")}
    <p style="margin-top:16px"><a class="btn btn-primary" href="#/builder">عدّل سيرتك في المحرر</a></p>
  </div>`;
}

/* ============ الحسابات ============ */
function pageAuth(mode){
  if(CV.state.user){location.hash="#/dashboard";return;}
  const isLogin=mode==="login";
  main.innerHTML=`<div class="container page"><div class="auth-wrap panel">
    <h1 style="text-align:center">${isLogin?"تسجيل الدخول":"إنشاء حساب"}</h1>
    <p class="muted" style="text-align:center">${isLogin?"مرحباً بعودتك إلى CV CREATE.":"أنشئ حسابك لحفظ سيرك الذاتية وإدارة مشاريعك."}</p>
    ${!CV.configured?`<div class="alert alert-info">وضع محلي قبل الربط بـ Supabase: يُحفظ الحساب في هذا المتصفح فقط للاختبار.</div>`:""}
    <form id="auth-form" novalidate>
      ${isLogin?"":`<div class="field"><label for="auth-name">الاسم الكامل</label><input id="auth-name" type="text" required autocomplete="name"></div>`}
      <div class="field"><label for="auth-email">البريد الإلكتروني</label><input id="auth-email" type="email" required autocomplete="email"></div>
      <div class="field"><label for="auth-password">كلمة المرور</label><input id="auth-password" type="password" required minlength="6" autocomplete="${isLogin?"current-password":"new-password"}"></div>
      <div id="auth-error"></div>
      <button class="btn btn-primary" type="submit" style="width:100%" id="auth-submit">${isLogin?"تسجيل الدخول":"إنشاء الحساب"}</button>
    </form>
    ${isLogin?`<p style="text-align:center"><a href="#/forgot">نسيت كلمة المرور؟</a></p>
      <p style="text-align:center" class="muted">ليس لديك حساب؟ <a href="#/register">إنشاء حساب</a></p>
      ${!CV.configured?`<hr><button class="btn btn-outline" id="local-admin" type="button" style="width:100%">دخول كمشرف محلي للاختبار (قبل الربط فقط)</button>`:""}`
    :`<p style="text-align:center" class="muted">لديك حساب؟ <a href="#/login">تسجيل الدخول</a></p>`}
  </div></div>`;
  const err=m=>document.getElementById("auth-error").innerHTML=`<div class="alert alert-error" role="alert">${esc(m)}</div>`;
  document.getElementById("auth-form").onsubmit=async e=>{
    e.preventDefault();
    const email=document.getElementById("auth-email").value.trim();
    const password=document.getElementById("auth-password").value;
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return err("أدخل بريداً إلكترونياً صحيحاً.");
    if(password.length<6)return err("كلمة المرور 6 أحرف على الأقل.");
    const btn=document.getElementById("auth-submit");btn.disabled=true;btn.textContent="جارٍ التنفيذ…";
    try{
      if(isLogin){await CV.signIn(email,password);toast("تم تسجيل الدخول.");}
      else{
        const name=document.getElementById("auth-name").value.trim();
        if(!name)throw new Error("أدخل اسمك الكامل.");
        const r=await CV.signUp(name,email,password);
        if(r.needsConfirm){main.querySelector(".auth-wrap").innerHTML=`<h1 style="text-align:center">تحقق من بريدك</h1>
          <div class="alert alert-ok">أرسلنا رابط تأكيد إلى ${esc(email)}. افتحه ثم سجّل الدخول.</div>
          <p style="text-align:center"><a class="btn btn-primary" href="#/login">تسجيل الدخول</a></p>`;return;}
        toast("أُنشئ حسابك بنجاح.");
      }
      renderChrome();location.hash="#/dashboard";
    }catch(ex){err(ex.message);btn.disabled=false;btn.textContent=isLogin?"تسجيل الدخول":"إنشاء الحساب";}
  };
  const la=document.getElementById("local-admin");
  if(la)la.onclick=async()=>{await CV.localAdminLogin();renderChrome();toast("دخلت كمشرف محلي للاختبار.");location.hash="#/admin";};
}
function pageForgot(){
  main.innerHTML=`<div class="container page"><div class="auth-wrap panel">
    <h1 style="text-align:center">استعادة كلمة المرور</h1>
    <form id="forgot-form"><div class="field"><label for="forgot-email">البريد الإلكتروني</label>
      <input id="forgot-email" type="email" required autocomplete="email"></div>
      <div id="forgot-msg"></div>
      <button class="btn btn-primary" type="submit" style="width:100%">إرسال رابط الاستعادة</button></form>
    <p style="text-align:center"><a href="#/login">عودة لتسجيل الدخول</a></p></div></div>`;
  document.getElementById("forgot-form").onsubmit=async e=>{
    e.preventDefault();
    const email=document.getElementById("forgot-email").value.trim();
    const box=document.getElementById("forgot-msg");
    try{const m=await CV.resetPassword(email);
      box.innerHTML=`<div class="alert alert-ok">${esc(m)}</div>
      ${!CV.configured?`<p style="text-align:center"><a class="btn btn-outline" href="#/reset">تعيين كلمة مرور جديدة (وضع محلي)</a></p>`:""}`;
    }catch(ex){box.innerHTML=`<div class="alert alert-error">${esc(ex.message)}</div>`;}
  };
}
function pageReset(){
  main.innerHTML=`<div class="container page"><div class="auth-wrap panel">
    <h1 style="text-align:center">تعيين كلمة مرور جديدة</h1>
    <form id="reset-form">
      ${!CV.configured?`<div class="field"><label for="reset-email">البريد الإلكتروني (وضع محلي)</label><input id="reset-email" type="email" required></div>`:""}
      <div class="field"><label for="reset-password">كلمة المرور الجديدة</label><input id="reset-password" type="password" required minlength="6" autocomplete="new-password"></div>
      <div id="reset-msg"></div>
      <button class="btn btn-primary" type="submit" style="width:100%">حفظ كلمة المرور</button></form></div></div>`;
  document.getElementById("reset-form").onsubmit=async e=>{
    e.preventDefault();
    const pw=document.getElementById("reset-password").value;
    const box=document.getElementById("reset-msg");
    if(pw.length<6){box.innerHTML=`<div class="alert alert-error">كلمة المرور 6 أحرف على الأقل.</div>`;return;}
    try{
      await CV.updatePassword(pw,CV.configured?"":document.getElementById("reset-email").value.trim());
      box.innerHTML=`<div class="alert alert-ok">حُفظت كلمة المرور الجديدة. <a href="#/login">سجّل الدخول</a></div>`;
    }catch(ex){box.innerHTML=`<div class="alert alert-error">${esc(ex.message)}</div>`;}
  };
}

/* ============ لوحة المستخدم ============ */
async function pageDashboard(){
  if(!CV.state.user){
    main.innerHTML=`<div class="container page"><div class="auth-wrap panel" style="text-align:center">
      <h1>لوحة المستخدم</h1><p class="muted">سجّل الدخول لعرض سيرك المحفوظة وإدارة مشاريعك.</p>
      <p><a class="btn btn-primary" href="#/login">تسجيل الدخول</a> <a class="btn btn-outline" href="#/register">إنشاء حساب</a></p></div></div>`;
    return;
  }
  main.innerHTML=`<div class="container page"><p class="muted">جارٍ تحميل لوحتك…</p></div>`;
  let resumes=[],checks=[];
  try{resumes=await CV.listResumes();checks=await CV.listMyAtsChecks();}
  catch(e){main.innerHTML=`<div class="container page"><div class="alert alert-error">${esc(e.message)}</div></div>`;return;}
  const name=(CV.state.profile&&CV.state.profile.full_name)||CV.state.user.email;
  main.innerHTML=`<div class="container page">
    <h1>مرحباً، ${esc(name)}</h1>
    <p class="muted">${esc(CV.state.user.email)}${CV.isAdmin()?' • <strong>مشرف</strong> — <a href="#/admin">لوحة الإدارة</a>':""}</p>
    <div class="builder-tools">
      <a class="btn btn-primary" href="#/builder/new-professional">+ إنشاء سيرة ذاتية</a>
      <a class="btn btn-outline" href="#/ats">🎯 فحص ATS</a>
    </div>
    <h2 style="color:var(--navy)">سيري الذاتية (${resumes.length})</h2>
    ${resumes.length?`<div class="resume-list">${resumes.map(r=>`<div class="resume-card">
      <h3>${esc(r.title)}</h3>
      <div class="muted">القالب: ${esc(tplName(r.template))} • اكتمال ${completeness(r)}%<br>آخر تعديل: ${fmtDate(r.updated_at)}</div>
      <div class="row-actions">
        <a class="btn btn-primary btn-sm" href="#/builder/${esc(r.id)}">تعديل</a>
        <button class="btn btn-outline btn-sm" data-act="pdf" data-id="${esc(r.id)}">PDF</button>
        <button class="btn btn-outline btn-sm" data-act="copy" data-id="${esc(r.id)}">نسخ</button>
        <button class="btn btn-danger btn-sm" data-act="del" data-id="${esc(r.id)}">حذف</button>
      </div></div>`).join("")}</div>`
    :`<div class="panel"><p class="muted">لا سير محفوظة بعد.</p><a class="btn btn-primary" href="#/builder">ابدأ أول سيرة ذاتية</a></div>`}
    <h2 style="color:var(--navy);margin-top:34px">آخر فحوصات ATS</h2>
    ${checks.length?`<div class="table-wrap"><table class="data"><thead><tr><th>التاريخ</th><th>الدرجة</th></tr></thead>
      <tbody>${checks.map(c=>`<tr><td>${fmtDate(c.created_at)}</td><td><strong>${esc(c.score)}</strong> / 100</td></tr>`).join("")}</tbody></table></div>`
    :`<p class="muted">لم تجرِ فحص ATS بعد. <a href="#/ats">افحص سيرتك الآن</a></p>`}
    <h2 style="color:var(--navy);margin-top:34px">الملف الشخصي</h2>
    <div class="panel" style="max-width:520px"><form id="profile-form">
      <div class="field"><label for="profile-name">الاسم الكامل</label>
        <input id="profile-name" type="text" value="${esc((CV.state.profile&&CV.state.profile.full_name)||"")}"></div>
      <div id="profile-msg"></div>
      <button class="btn btn-primary" type="submit">حفظ الملف الشخصي</button></form></div>
  </div>`;
  main.querySelectorAll("[data-act]").forEach(b=>b.onclick=async()=>{
    const id=b.dataset.id;
    try{
      if(b.dataset.act==="pdf"){const r=await CV.getResume(id);if(r)exportPDF(r);}
      if(b.dataset.act==="copy"){await CV.duplicateResume(id);toast("نُسخت السيرة.");pageDashboard();}
      if(b.dataset.act==="del"){if(confirm("حذف هذه السيرة نهائياً؟")){await CV.deleteResume(id);toast("حُذفت السيرة.");pageDashboard();}}
    }catch(e){toast(e.message);}
  });
  document.getElementById("profile-form").onsubmit=async e=>{
    e.preventDefault();
    try{await CV.updateProfile(document.getElementById("profile-name").value.trim());
      renderChrome();toast("حُفظ الملف الشخصي.");}
    catch(ex){document.getElementById("profile-msg").innerHTML=`<div class="alert alert-error">${esc(ex.message)}</div>`;}
  };
}

/* ============ لوحة الإدارة ============ */
async function pageAdmin(){
  if(!CV.isAdmin()){
    main.innerHTML=`<div class="container page"><div class="auth-wrap panel" style="text-align:center">
      <h1>لوحة الإدارة</h1><p class="muted">هذه الصفحة للمشرفين فقط بصلاحية admin في قاعدة البيانات.</p>
      ${CV.state.user?"":`<p><a class="btn btn-primary" href="#/login">تسجيل الدخول</a></p>`}</div></div>`;
    return;
  }
  const tabs=[["stats","الإحصائيات"],["users","المستخدمون"],["templates","القوالب"],["resumes","السير الذاتية"],
    ["content","المحتوى"],["subscriptions","الاشتراكات"],["logs","سجل الأحداث"]];
  main.innerHTML=`<div class="container page"><h1>لوحة تحكم الإدارة</h1>
    ${!CV.configured?`<div class="alert alert-info">وضع محلي قبل الربط: تعرض اللوحة بيانات هذا المتصفح فقط.</div>`:""}
    <div class="tabs" role="tablist">${tabs.map(([k,l])=>`<button class="tab ${adminTab===k?"active":""}" data-tab="${k}" role="tab">${l}</button>`).join("")}</div>
    <div id="admin-body"><p class="muted">جارٍ التحميل…</p></div></div>`;
  main.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{adminTab=b.dataset.tab;pageAdmin();});
  const body=document.getElementById("admin-body");
  try{
    if(adminTab==="stats"){
      const s=await CV.adminStats();
      body.innerHTML=`<div class="stat-grid">
        <div class="stat"><b>${s.users}</b><span>مستخدم</span></div>
        <div class="stat"><b>${s.resumes}</b><span>سيرة ذاتية</span></div>
        <div class="stat"><b>${s.ats}</b><span>فحص ATS</span></div>
        <div class="stat"><b>${s.subscriptions}</b><span>اشتراك</span></div></div>
        <p class="muted">أرقام حقيقية من ${CV.configured?"قاعدة البيانات":"التخزين المحلي في هذا المتصفح"}.</p>`;
    }
    else if(adminTab==="users"){
      const users=await CV.adminListUsers();
      body.innerHTML=`<div class="table-wrap"><table class="data"><thead><tr><th>الاسم</th><th>البريد</th><th>الصلاحية</th><th>تاريخ التسجيل</th><th>إجراء</th></tr></thead>
        <tbody>${users.map(u=>`<tr><td>${esc(u.full_name||"—")}</td><td>${esc(u.email)}</td><td><strong>${esc(u.role)}</strong></td>
          <td>${fmtDate(u.created_at)}</td>
          <td>${u.id===CV.state.user.id?'<span class="muted">حسابك</span>':
            `<button class="btn btn-outline btn-sm" data-role="${esc(u.id)}:${u.role==="admin"?"user":"admin"}">${u.role==="admin"?"إلغاء الإشراف":"جعله مشرفاً"}</button>`}</td></tr>`).join("")}</tbody></table></div>`;
      body.querySelectorAll("[data-role]").forEach(b=>b.onclick=async()=>{
        const [id,role]=b.dataset.role.split(":");
        try{await CV.adminSetRole(id,role);toast("حُدّثت الصلاحية.");pageAdmin();}catch(e){toast(e.message);}});
    }
    else if(adminTab==="templates"){
      body.innerHTML=`<div class="table-wrap"><table class="data"><thead><tr><th>القالب</th><th>الوصف</th><th>الحالة</th><th>إجراء</th></tr></thead>
        <tbody>${CV.state.templates.map(t=>`<tr><td><strong>${esc(t.name)}</strong></td><td>${esc(t.desc||"")}</td>
          <td>${t.active!==false?'<span style="color:var(--success);font-weight:700">مفعّل</span>':'<span style="color:var(--danger);font-weight:700">معطّل</span>'}</td>
          <td><button class="btn btn-outline btn-sm" data-tpl="${esc(t.slug)}:${t.active!==false?"0":"1"}">${t.active!==false?"تعطيل":"تفعيل"}</button></td></tr>`).join("")}</tbody></table></div>
        <p class="muted">تعطيل قالب يخفيه من معرض القوالب والمحرر فوراً.</p>`;
      body.querySelectorAll("[data-tpl]").forEach(b=>b.onclick=async()=>{
        const [slug,on]=b.dataset.tpl.split(":");
        try{await CV.adminSetTemplateActive(slug,on==="1");toast("حُدّث القالب.");pageAdmin();}catch(e){toast(e.message);}});
    }
    else if(adminTab==="resumes"){
      const resumes=await CV.adminListResumes();
      body.innerHTML=resumes.length?`<div class="table-wrap"><table class="data"><thead><tr><th>العنوان</th><th>القالب</th><th>آخر تعديل</th><th>إجراء</th></tr></thead>
        <tbody>${resumes.map(r=>`<tr><td>${esc(r.title)}</td><td>${esc(tplName(r.template))}</td><td>${fmtDate(r.updated_at)}</td>
          <td><button class="btn btn-danger btn-sm" data-del-resume="${esc(r.id)}" data-owner="${esc(r.owner_id||"")}">حذف</button></td></tr>`).join("")}</tbody></table></div>`
        :`<p class="muted">لا سير ذاتية بعد.</p>`;
      body.querySelectorAll("[data-del-resume]").forEach(b=>b.onclick=async()=>{
        if(!confirm("حذف هذه السيرة نهائياً؟"))return;
        try{await CV.adminDeleteResume(b.dataset.delResume,b.dataset.owner);toast("حُذفت.");pageAdmin();}catch(e){toast(e.message);}});
    }
    else if(adminTab==="content"){
      const s=CV.state.settings,social=s.social||{};
      body.innerHTML=`<div class="panel" style="max-width:640px"><form id="content-form">
        <div class="field"><label for="set-about">نبذة المنصة (تظهر في التذييل)</label>
          <textarea id="set-about" rows="3">${esc(s.about||"")}</textarea></div>
        <div class="field"><label for="set-fb">رابط فيسبوك</label><input id="set-fb" type="url" value="${esc(social["فيسبوك"]||"")}" placeholder="https://…"></div>
        <div class="field"><label for="set-x">رابط X / تويتر</label><input id="set-x" type="url" value="${esc(social["X"]||"")}" placeholder="https://…"></div>
        <div class="field"><label for="set-li">رابط LinkedIn</label><input id="set-li" type="url" value="${esc(social["LinkedIn"]||"")}" placeholder="https://…"></div>
        <div id="content-msg"></div>
        <button class="btn btn-primary" type="submit">حفظ المحتوى</button></form></div>`;
      document.getElementById("content-form").onsubmit=async e=>{
        e.preventDefault();
        const socialOut={};
        const fb=document.getElementById("set-fb").value.trim(),x=document.getElementById("set-x").value.trim(),li=document.getElementById("set-li").value.trim();
        if(fb)socialOut["فيسبوك"]=fb;if(x)socialOut["X"]=x;if(li)socialOut["LinkedIn"]=li;
        try{await CV.adminSaveSettings({about:document.getElementById("set-about").value.trim(),social:socialOut});
          renderChrome();toast("حُفظ محتوى الموقع.");}
        catch(ex){document.getElementById("content-msg").innerHTML=`<div class="alert alert-error">${esc(ex.message)}</div>`;}
      };
    }
    else if(adminTab==="subscriptions"){
      const subs=await CV.adminSubscriptions();
      body.innerHTML=subs.length?`<div class="table-wrap"><table class="data"><thead><tr><th>المستخدم</th><th>الخطة</th><th>الحالة</th><th>التاريخ</th></tr></thead>
        <tbody>${subs.map(s=>`<tr><td>${esc(s.user_id)}</td><td>${esc(s.plan)}</td><td>${esc(s.status)}</td><td>${fmtDate(s.created_at)}</td></tr>`).join("")}</tbody></table></div>`
        :`<div class="panel"><p><strong>لا توجد اشتراكات مفعّلة بعد.</strong></p>
          <p class="muted">جدول الاشتراكات جاهز في قاعدة البيانات، لكن لا نظام دفع مربوطاً حالياً، فلا تُعرض أي بيانات اشتراك وهمية.</p></div>`;
    }
    else if(adminTab==="logs"){
      const logs=await CV.adminLogs();
      body.innerHTML=logs.length?`<div class="table-wrap"><table class="data"><thead><tr><th>الوقت</th><th>الحدث</th><th>التفاصيل</th></tr></thead>
        <tbody>${logs.map(l=>`<tr><td>${fmtDate(l.created_at)}</td><td>${esc(l.type)}</td><td>${esc(l.detail||"")}</td></tr>`).join("")}</tbody></table></div>`
        :`<p class="muted">لا أحداث مسجلة بعد.</p>`;
    }
  }catch(e){body.innerHTML=`<div class="alert alert-error">${esc(e.message)}</div>`;}
}

/* ============ صفحات قانونية وتواصل ============ */
function pageLegal(kind){
  const privacy=kind==="privacy";
  main.innerHTML=`<div class="container page" style="max-width:820px">
    <h1>${privacy?"سياسة الخصوصية":"شروط الاستخدام"}</h1>
    <p class="muted">آخر تحديث: ${new Date().toLocaleDateString("ar",{dateStyle:"long"})}</p>
    <div class="panel">${privacy?`
      <h3>البيانات التي نجمعها</h3><p>عند إنشاء حساب نجمع اسمك وبريدك الإلكتروني، والسير الذاتية التي تنشئها وتحفظها، ونتائج فحوصات ATS التي تجريها. لا نجمع بيانات دفع لأن المنصة لا تفعّل اشتراكات مدفوعة حالياً.</p>
      <h3>كيف تُستخدم بياناتك</h3><p>تُستخدم بياناتك لتشغيل حسابك وحفظ مشاريعك وعرضها لك. لا نبيع بياناتك الشخصية ولا نشارك سيرتك الذاتية مع جهات عمل دون إذنك.</p>
      <h3>فحص ATS والملفات</h3><p>يُقرأ ملف السيرة الذي ترفعه لفحص ATS داخل متصفحك لاستخراج النص، ويُحسب التحليل محلياً. عند تسجيل الدخول قد تُحفظ نتيجة الفحص (الدرجة وملخصها) في حسابك.</p>
      <h3>حماية البيانات</h3><p>تُحمى البيانات بسياسات صلاحيات في قاعدة البيانات تجعل كل مستخدم يصل إلى بياناته فقط، والمشرفون وحدهم يصلون إلى لوحة الإدارة. كلمات المرور لا تُخزن كنص صريح.</p>
      <h3>حقوقك</h3><p>يمكنك تعديل سيرك وحذفها في أي وقت من لوحتك، وتعديل اسمك من الملف الشخصي. لطلب حذف حسابك بالكامل تواصل معنا عبر صفحة التواصل.</p>`
    :`
      <h3>استخدام المنصة</h3><p>توفر CV CREATE أدوات لإنشاء السير الذاتية وتحريرها وفحص توافقها مع أنظمة ATS وتصديرها PDF. أنت مسؤول عن دقة المعلومات التي تدخلها في سيرتك.</p>
      <h3>الحسابات</h3><p>أنت مسؤول عن الحفاظ على سرية كلمة مرورك وعن الأنشطة التي تتم عبر حسابك.</p>
      <h3>درجة ATS</h3><p>درجة التوافق تقدير بقواعد محلية واضحة للمساعدة على التحسين، وليست ضماناً لاجتياز أي نظام توظيف أو للحصول على وظيفة.</p>
      <h3>المحتوى</h3><p>تبقى ملكية محتوى سيرتك الذاتية لك. القوالب والتصاميم ملك للمنصة وتُستخدم لإنتاج سيرتك الشخصية.</p>
      <h3>إخلاء المسؤولية</h3><p>تُقدَّم المنصة كما هي، ونسعى لاستمراريتها دون ضمان خلوها من الانقطاعات. قد تتغير الميزات مع تطوير المنصة.</p>`}
    </div></div>`;
}
function pageContact(){
  const social=CV.state.settings.social||{};
  const links=Object.entries(social).filter(([,v])=>v);
  main.innerHTML=`<div class="container page" style="max-width:720px"><h1>تواصل معنا</h1>
    <div class="panel">
      <p>يسعدنا سماع ملاحظاتك واقتراحاتك لتطوير CV CREATE، ومساعدتك إن واجهت مشكلة في حسابك أو سيرتك.</p>
      ${links.length?`<h3>قنوات التواصل</h3><div class="chips">${links.map(([k,v])=>`<a class="chip" href="${esc(v)}" target="_blank" rel="noopener">${esc(k)}</a>`).join("")}</div>`
      :`<div class="alert alert-info">قنوات التواصل الرسمية تُعلن قريباً. حتى ذلك الحين، يمكنك استخدام المنصة كاملة من المتصفح.</div>`}
      <h3>أسئلة شائعة</h3><p>قد تجد إجابتك في <a href="#/">قسم الأسئلة الشائعة بالصفحة الرئيسية</a>.</p>
    </div></div>`;
}

boot();
})();
