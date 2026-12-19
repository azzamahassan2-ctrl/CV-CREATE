/* عرض السيرة الذاتية بالقوالب الاثنين والأربعين + الاكتمال + التصدير PDF بالطباعة A4 */
(function(){
"use strict";
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function lines(s){return String(s||"").split(/\n+/).map(x=>x.trim()).filter(Boolean);}
function bullets(s){const l=lines(s);return l.length?`<ul>${l.map(x=>`<li>${esc(x.replace(/^[-•*]\s*/,""))}</li>`).join("")}</ul>`:"";}

const EXAMPLE={title:"مثال تصميم",template:"professional",color:"#2563EB",
  sectionOrder:CV.SECTIONS.map(s=>s.key),
  data:{personal:{fullName:"اسمك هنا",jobTitle:"المسمى الوظيفي",email:"name@example.com",phone:"+000 000 0000",location:"المدينة، الدولة",linkedin:"linkedin.com/in/you",summary:"نبذة قصيرة تلخص خبرتك وأبرز إنجازاتك والقيمة التي تقدمها لجهة العمل."},
  experience:[{company:"اسم الشركة",title:"المسمى الوظيفي",start:"2022",end:"حتى الآن",desc:"وصف مهامك وإنجازاتك القابلة للقياس.\nإنجاز آخر مدعوم برقم أو نتيجة واضحة."}],
  education:[{school:"اسم الجامعة",field:"التخصص",degree:"الدرجة العلمية",year:"2021"}],
  skills:["مهارة أولى","مهارة ثانية","مهارة ثالثة","مهارة رابعة"],
  languages:[{name:"العربية",level:"اللغة الأم"},{name:"English",level:"متقدم"}],
  certifications:[{name:"اسم الشهادة أو الدورة",issuer:"الجهة المانحة",year:"2024"}],
  projects:[{name:"اسم المشروع",desc:"وصف موجز للمشروع ونتيجته."}]}};

function sectionHTML(key,d){
  const p=d.personal||{};
  switch(key){
    case "summary": return p.summary?`<h2>النبذة الشخصية</h2><p>${esc(p.summary)}</p>`:"";
    case "experience": {
      const items=(d.experience||[]).filter(x=>x.company||x.title);
      if(!items.length)return "";
      return `<h2>الخبرات العملية</h2>`+items.map(x=>`<h3>${esc(x.title||"")}${x.company?" — "+esc(x.company):""}</h3>
        <div class="cv-meta">${esc([x.start,x.end].filter(Boolean).join(" – "))}</div>${bullets(x.desc)}`).join("");
    }
    case "education": {
      const items=(d.education||[]).filter(x=>x.school||x.field);
      if(!items.length)return "";
      return `<h2>المؤهلات التعليمية</h2>`+items.map(x=>`<h3>${esc(x.degree||"")}${x.field?" — "+esc(x.field):""}</h3>
        <div class="cv-meta">${esc([x.school,x.year].filter(Boolean).join(" • "))}</div>`).join("");
    }
    case "skills": {
      const items=(d.skills||[]).filter(Boolean);
      return items.length?`<h2>المهارات</h2><div class="cv-chips">${items.map(s=>`<span>${esc(s)}</span>`).join("")}</div>`:"";
    }
    case "languages": {
      const items=(d.languages||[]).filter(x=>x.name);
      return items.length?`<h2>اللغات</h2><div class="cv-chips">${items.map(x=>`<span>${esc(x.name)}${x.level?" — "+esc(x.level):""}</span>`).join("")}</div>`:"";
    }
    case "certifications": {
      const items=(d.certifications||[]).filter(x=>x.name);
      if(!items.length)return "";
      return `<h2>الشهادات والدورات</h2>`+items.map(x=>`<h3>${esc(x.name)}</h3><div class="cv-meta">${esc([x.issuer,x.year].filter(Boolean).join(" • "))}</div>`).join("");
    }
    case "projects": {
      const items=(d.projects||[]).filter(x=>x.name);
      if(!items.length)return "";
      return `<h2>المشاريع والإنجازات</h2>`+items.map(x=>`<h3>${esc(x.name)}</h3>${bullets(x.desc)}`).join("");
    }
  }
  return "";
}
function cvHTML(resume){
  const d=resume.data||CV.emptyData(), p=d.personal||{};
  const contact=[p.email,p.phone,p.location,p.linkedin].filter(Boolean)
    .map(x=>`<span>${esc(x)}</span>`).join("");
  const order=(resume.sectionOrder&&resume.sectionOrder.length?resume.sectionOrder:CV.SECTIONS.map(s=>s.key));
  const body=order.map(k=>{const html=sectionHTML(k,d);return html?`<section class="cv-section cv-section-${esc(k)}">${html}</section>`:"";}).join("");
  return `<article class="cv-sheet tpl-${esc(resume.template||"professional")}" style="--accent:${esc(resume.color||"#2563EB")}" aria-label="معاينة السيرة الذاتية">
    <header class="cv-header"><h1>${esc(p.fullName||"اسمك هنا")}</h1>
    ${p.jobTitle?`<div class="cv-title">${esc(p.jobTitle)}</div>`:""}
    ${contact?`<div class="cv-contact">${contact}</div>`:""}</header>
    ${body||'<p class="cv-empty">ابدأ بإدخال بياناتك وستظهر المعاينة هنا مباشرة.</p>'}
  </article>`;
}
function completeness(resume){
  const d=resume.data||{},p=d.personal||{};
  const checks=[
    !!p.fullName,!!p.jobTitle,!!p.email,!!p.phone,!!(p.summary&&p.summary.length>=40),
    (d.experience||[]).some(x=>x.company&&x.title),
    (d.experience||[]).some(x=>x.desc&&x.desc.length>=40),
    (d.education||[]).some(x=>x.school),
    (d.skills||[]).filter(Boolean).length>=3,
    (d.languages||[]).some(x=>x.name)
  ];
  return Math.round(checks.filter(Boolean).length/checks.length*100);
}
function resumeToText(resume){
  const d=resume.data||{},p=d.personal||{},out=[];
  out.push(p.fullName||"",p.jobTitle||"",[p.email,p.phone,p.location,p.linkedin].filter(Boolean).join(" | "),"",p.summary||"");
  (d.experience||[]).forEach(x=>out.push("",`${x.title||""} - ${x.company||""} (${x.start||""} - ${x.end||""})`,x.desc||""));
  (d.education||[]).forEach(x=>out.push("",`${x.degree||""} ${x.field||""} - ${x.school||""} ${x.year||""}`));
  if((d.skills||[]).length)out.push("","المهارات: "+d.skills.join("، "));
  (d.languages||[]).forEach(x=>out.push(`${x.name} - ${x.level}`));
  (d.certifications||[]).forEach(x=>out.push(`${x.name} - ${x.issuer||""} ${x.year||""}`));
  (d.projects||[]).forEach(x=>out.push("",x.name||"",x.desc||""));
  return out.join("\n").trim();
}
/* تصدير PDF: طباعة مضبوطة A4 للسيرة فقط؛ يختار المستخدم «حفظ كـ PDF» */
function exportPDF(resume){
  let area=document.getElementById("print-area");
  if(!area){area=document.createElement("div");area.id="print-area";document.body.appendChild(area);}
  area.innerHTML=cvHTML(resume);
  const oldTitle=document.title;
  document.title=(resume.data&&resume.data.personal&&resume.data.personal.fullName)||resume.title||"CV";
  setTimeout(()=>{window.print();document.title=oldTitle;},60);
}
window.CVRender={esc,cvHTML,completeness,resumeToText,exportPDF,EXAMPLE};
})();
