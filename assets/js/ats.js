/* فحص ATS بقواعد محلية واضحة — لا درجة عشوائية، وكل مكوّن مشروح. */
(function(){
"use strict";
function loadScript(src){return new Promise((res,rej)=>{
  if(document.querySelector(`script[src="${src}"]`))return res();
  const s=document.createElement("script");s.src=src;s.onload=res;s.onerror=()=>rej(new Error("تعذّر تحميل مكتبة قراءة الملف؛ تحقق من الاتصال وحاول مجدداً."));
  document.head.appendChild(s);});}

async function extractText(file){
  const name=(file.name||"").toLowerCase();
  if(file.size>10*1024*1024) throw new Error("حجم الملف أكبر من 10MB. جرّب ملفاً أصغر.");
  if(name.endsWith(".pdf")){
    await loadScript("https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js");
    if(!window.pdfjsLib) throw new Error("تعذّر تحميل قارئ PDF.");
    window.pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
    const buf=await file.arrayBuffer();
    let pdf;
    try{pdf=await window.pdfjsLib.getDocument({data:buf}).promise;}
    catch(e){throw new Error("تعذّرت قراءة ملف PDF؛ قد يكون محمياً بكلمة مرور أو تالفاً.");}
    let text="";
    for(let i=1;i<=pdf.numPages;i++){
      const page=await pdf.getPage(i);
      const tc=await page.getTextContent();
      text+=tc.items.map(it=>it.str).join(" ")+"\n";
    }
    if(text.trim().length<30) throw new Error("لم يُستخرج نص كافٍ من PDF؛ قد يكون صورة ممسوحة ضوئياً. الصق النص يدوياً بدلاً من ذلك.");
    return text;
  }
  if(name.endsWith(".docx")){
    await loadScript("https://cdn.jsdelivr.net/npm/mammoth@1.6.0/mammoth.browser.min.js");
    if(!window.mammoth) throw new Error("تعذّر تحميل قارئ DOCX.");
    try{
      const r=await window.mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()});
      if(!r.value||r.value.trim().length<30) throw new Error("empty");
      return r.value;
    }catch(e){throw new Error("تعذّرت قراءة ملف DOCX أو أنه فارغ. تأكد من الملف أو الصق النص يدوياً.");}
  }
  if(name.endsWith(".txt")) return await file.text();
  throw new Error("صيغة غير مدعومة. ارفع PDF أو DOCX، أو الصق نص السيرة مباشرة.");
}

const ACTION_VERBS=["قاد","طوّر","طور","أدار","ادار","حقق","زاد","خفّض","خفض","صمّم","صمم","نفّذ","نفذ","أنشأ","انشا","حسّن","حسن","بنى","أطلق","اطلق","درّب","درب","باع","تفاوض","حلّل","حلل","أشرف","اشرف","نسّق","نسق","led","developed","managed","achieved","increased","reduced","designed","implemented","created","improved","built","launched","trained","analyzed","delivered","supervised"];
const SECTION_PATTERNS=[
  {key:"experience",label:"الخبرات العملية",re:/(خبرات|خبرة عملية|experience|employment|work history)/i},
  {key:"education",label:"التعليم",re:/(تعليم|مؤهلات|جامعة|education|degree|university)/i},
  {key:"skills",label:"المهارات",re:/(مهارات|skills|competenc)/i},
  {key:"summary",label:"النبذة/الملخص",re:/(نبذة|ملخص|هدف وظيفي|summary|profile|objective)/i},
  {key:"languages",label:"اللغات",re:/(لغات|languages|العربية|english)/i},
  {key:"certifications",label:"الشهادات",re:/(شهادات|دورات|certificat|courses)/i}
];
const STOP=new Set("في من إلى على عن أن إن ما لا لم لن هو هي كان كانت يكون تكون مع بعد قبل عند لدى بين غير كل أي هذا هذه ذلك التي الذي وهو وهي كما أو ثم قد لقد يتم تمت ذو ذات نحو لدى عليه عليها فيه فيها منه منها له لها به بها the and for with you your are will our this that from have has who can all any per job work team years year experience required requirements skills ability strong good excellent including etc".split(/\s+/));
function keywordsFrom(jd){
  const words=(jd.toLowerCase().match(/[\p{L}][\p{L}\p{N}+#.-]{2,}/gu)||[]);
  const freq={};
  words.forEach(w=>{if(!STOP.has(w))freq[w]=(freq[w]||0)+1;});
  return Object.entries(freq).sort((a,b)=>b[1]-a[1]).slice(0,25).map(([w])=>w);
}
function analyze(text,jobDescription){
  const t=String(text||"").trim();
  if(t.length<80) throw new Error("النص قصير جداً للتحليل (أقل من 80 حرفاً). الصق سيرة كاملة أو ارفع ملفها.");
  const lower=t.toLowerCase();
  const words=t.split(/\s+/).filter(Boolean);
  const strengths=[],issues=[],recommendations=[],components=[];

  /* 1) اكتمال الأقسام — 25 */
  const foundSections=SECTION_PATTERNS.filter(s=>s.re.test(t));
  const missingSections=SECTION_PATTERNS.filter(s=>!s.re.test(t));
  const secScore=Math.round(foundSections.length/SECTION_PATTERNS.length*25);
  components.push({label:"اكتمال الأقسام الأساسية",score:secScore,max:25,
    detail:`وُجدت ${foundSections.length} من ${SECTION_PATTERNS.length} أقسام: ${foundSections.map(s=>s.label).join("، ")||"لا شيء"}.`});
  if(foundSections.length>=5)strengths.push("الأقسام الأساسية موجودة بعناوين واضحة تساعد أنظمة ATS على التصنيف.");
  missingSections.forEach(s=>{issues.push(`قسم «${s.label}» غير ظاهر بعنوان واضح.`);});
  if(missingSections.length)recommendations.push("أضف عناوين أقسام قياسية واضحة (الخبرات العملية، التعليم، المهارات...) بدل عناوين مبتكرة قد لا تتعرف عليها أنظمة ATS.");

  /* 2) بيانات التواصل — 15 */
  const hasEmail=/[\w.+-]+@[\w-]+\.[\w.]+/.test(t);
  const hasPhone=/(\+?\d[\d\s-]{7,}\d)/.test(t);
  const hasLink=/(linkedin\.com|https?:\/\/)/i.test(t);
  const contactScore=(hasEmail?6:0)+(hasPhone?6:0)+(hasLink?3:0);
  components.push({label:"بيانات التواصل",score:contactScore,max:15,
    detail:`بريد: ${hasEmail?"موجود":"مفقود"}، هاتف: ${hasPhone?"موجود":"مفقود"}، رابط مهني: ${hasLink?"موجود":"مفقود"}.`});
  if(hasEmail&&hasPhone)strengths.push("بيانات التواصل الأساسية (بريد وهاتف) موجودة.");
  if(!hasEmail){issues.push("لا يظهر بريد إلكتروني في النص.");recommendations.push("أضف بريداً إلكترونياً مهنياً في أعلى السيرة.");}
  if(!hasPhone){issues.push("لا يظهر رقم هاتف في النص.");recommendations.push("أضف رقم هاتف بصيغة واضحة مع رمز الدولة.");}
  if(!hasLink)recommendations.push("أضف رابط LinkedIn أو معرض أعمالك إن وُجد.");

  /* 3) طول النص — 10 */
  let lenScore,lenDetail;
  if(words.length>=300&&words.length<=900){lenScore=10;lenDetail=`${words.length} كلمة — ضمن النطاق المناسب عادة (300–900).`;strengths.push("طول السيرة ضمن نطاق مناسب للقراءة والفرز.");}
  else if(words.length>=180&&words.length<300){lenScore=7;lenDetail=`${words.length} كلمة — قصيرة نسبياً.`;issues.push("السيرة قصيرة نسبياً؛ قد ينقصها تفصيل الخبرات والمهارات.");recommendations.push("وسّع وصف الخبرات بإنجازات ومهام محددة حتى تقترب من 300 كلمة على الأقل.");}
  else if(words.length>900&&words.length<=1400){lenScore=7;lenDetail=`${words.length} كلمة — طويلة نسبياً.`;issues.push("السيرة طويلة نسبياً؛ قد تُضعف التركيز على الأهم.");recommendations.push("اختصر التكرار وركّز على الخبرات الأقرب للوظيفة المستهدفة.");}
  else if(words.length<180){lenScore=4;lenDetail=`${words.length} كلمة — قصيرة جداً.`;issues.push("السيرة قصيرة جداً مقارنة بسيرة مهنية مكتملة.");recommendations.push("أضف تفاصيل الخبرات والتعليم والمهارات؛ الهدف التقريبي 300–900 كلمة.");}
  else{lenScore=4;lenDetail=`${words.length} كلمة — طويلة جداً.`;issues.push("السيرة طويلة جداً.");recommendations.push("اختصر إلى صفحتين كحد أقصى غالباً مع إبراز الأحدث والأهم.");}
  components.push({label:"طول النص",score:lenScore,max:10,detail:lenDetail});

  /* 4) أفعال الإنجاز والأرقام — 20 */
  const verbHits=ACTION_VERBS.filter(v=>lower.includes(v));
  const numbers=(t.match(/\d+(?:[.,]\d+)?\s*(%|٪)?/g)||[]).length;
  const verbScore=Math.min(12,verbHits.length*2);
  const numScore=numbers>=5?8:numbers>=3?6:numbers>=1?3:0;
  components.push({label:"أفعال الإنجاز والنتائج الرقمية",score:verbScore+numScore,max:20,
    detail:`أفعال إنجاز مكتشفة: ${verbHits.length} (${verbHits.slice(0,8).join("، ")||"لا شيء"})، أرقام/نسب: ${numbers}.`});
  if(verbHits.length>=4)strengths.push("تستخدم أفعال إنجاز قوية في وصف خبراتك.");
  else{issues.push("أفعال الإنجاز قليلة؛ الوصف يميل لذكر المهام فقط.");recommendations.push("ابدأ نقاط الخبرة بأفعال مثل: قاد، طوّر، حقق، زاد، خفّض، صمّم.");}
  if(numbers>=3)strengths.push("توجد نتائج مدعومة بأرقام تقوّي مصداقية الإنجازات.");
  else{issues.push("النتائج الرقمية قليلة أو غائبة.");recommendations.push("ادعم الإنجازات بأرقام: نسب مئوية، عدد عملاء، حجم مبيعات، مدة زمنية.");}

  /* 5) المهارات — 15 */
  const skillSection=/(مهارات|skills)/i.test(t);
  const commas=(t.match(/[،,•|]/g)||[]).length;
  const skillScore=skillSection?Math.min(15,8+Math.min(7,Math.floor(commas/2))):Math.min(6,Math.floor(commas/3));
  components.push({label:"قسم المهارات",score:skillScore,max:15,
    detail:skillSection?"يوجد قسم مهارات ظاهر مع عناصر مفصولة بفواصل/نقاط.":"لا يظهر قسم مهارات بعنوان واضح."});
  if(skillSection&&skillScore>=12)strengths.push("قسم المهارات واضح وغني بالعناصر.");
  if(!skillSection){issues.push("لا يوجد قسم مهارات واضح.");recommendations.push("أضف قسم «المهارات» بقائمة مهارات تقنية ومهنية مطابقة لمجالك.");}

  /* 6) الكلمات المفتاحية مقابل الوصف الوظيفي — 15 */
  let foundKw=[],missingKw=[],kwScore=null;
  const jd=String(jobDescription||"").trim();
  if(jd.length>=40){
    const kws=keywordsFrom(jd);
    foundKw=kws.filter(k=>lower.includes(k));
    missingKw=kws.filter(k=>!lower.includes(k));
    kwScore=kws.length?Math.round(foundKw.length/kws.length*15):0;
    components.push({label:"مطابقة كلمات الوصف الوظيفي",score:kwScore,max:15,
      detail:`طابقت ${foundKw.length} من ${kws.length} كلمة مفتاحية مستخرجة من الوصف الوظيفي.`});
    if(kwScore>=11)strengths.push("مطابقة جيدة لكلمات الوصف الوظيفي.");
    if(missingKw.length)recommendations.push("أدرج الكلمات المفتاحية المفقودة بصياغة طبيعية داخل خبراتك ومهاراتك إن كانت تنطبق عليك فعلاً؛ لا تضف مهارات لا تملكها.");
  } else {
    components.push({label:"مطابقة كلمات الوصف الوظيفي",score:null,max:15,
      detail:"لم تُدخل وصفاً وظيفياً، فلم تُحسب هذه المكوّنة ووُزّعت الدرجة على بقية المكوّنات."});
    recommendations.push("لتحليل أدق، الصق الوصف الوظيفي للوظيفة المستهدفة لمقارنة الكلمات المفتاحية.");
  }

  const scored=components.filter(c=>c.score!==null);
  const got=scored.reduce((n,c)=>n+c.score,0), max=scored.reduce((n,c)=>n+c.max,0);
  const score=Math.round(got/max*100);
  return {score,components,strengths,issues,recommendations,foundKeywords:foundKw,missingKeywords:missingKw,
    wordCount:words.length,hasJobDescription:jd.length>=40,analyzedAt:new Date().toISOString(),
    disclaimer:"هذه الدرجة تقدير بقواعد محلية واضحة داخل متصفحك، وليست نتيجة نظام ATS بعينه ولا ضماناً للقبول أو الرفض."};
}
window.CVATS={extractText,analyze};
})();
