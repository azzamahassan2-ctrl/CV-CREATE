/* CV CREATE — طبقة البيانات: Supabase عند الربط، ووضع محلي واضح قبله. */
(function(){
"use strict";
const cfg = window.CVCREATE_CONFIG || {};
const configured = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes("YOUR_") && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("YOUR_");
let sb = null;
if (configured && window.supabase) sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);

const TEMPLATES = [
  {slug:"professional", name:"Professional", desc:"تنسيق مهني كلاسيكي يناسب معظم الوظائف", cat:"مهنية"},
  {slug:"modern", name:"Modern", desc:"تصميم عصري بأقسام مظللة وشريط علوي", cat:"مهنية"},
  {slug:"minimal", name:"Minimal", desc:"بساطة ومساحات بيضاء وتركيز على المحتوى", cat:"بسيطة"},
  {slug:"executive", name:"Executive", desc:"حضور قيادي بترويسة ملوّنة بارزة", cat:"مهنية"},
  {slug:"creative", name:"Creative", desc:"لمسة إبداعية للمجالات الفنية والتسويقية", cat:"إبداعية"},
  {slug:"ats", name:"ATS Friendly", desc:"نصي بسيط مصمم لاجتياز أنظمة الفرز", cat:"بسيطة"},
  {slug:"elegant", name:"Elegant", desc:"طابع أنيق بخط كلاسيكي وخطوط رفيعة مزدوجة", cat:"إبداعية"},
  {slug:"bold", name:"Bold", desc:"حضور جريء بعناوين كبيرة وأشرطة ملوّنة قوية", cat:"إبداعية"},
  {slug:"compact", name:"Compact", desc:"مدمج واقتصادي في المساحة لصفحة واحدة مركّزة", cat:"بسيطة"},
  {slug:"academic", name:"Academic", desc:"تنسيق أكاديمي رسمي مناسب للجامعات والبحث", cat:"قطاعية"},
  {slug:"tech", name:"Tech", desc:"طابع تقني داكن بلمسات برمجية ومهارات بارزة", cat:"تقنية"},
  {slug:"two-column", name:"Two Column", desc:"تخطيط عمودين يوازن بين الخبرة والمهارات", cat:"مهنية"},
  {slug:"horizon", name:"Horizon", desc:"ترويسة مائلة متدرجة الألوان بحضور عصري واثق", cat:"إبداعية"},
  {slug:"sidebar-pro", name:"Sidebar Pro", desc:"شريط جانبي ملوّن للبيانات ومحتوى رئيسي واسع", cat:"مهنية"},
  {slug:"timeline", name:"Timeline", desc:"خط زمني بنقاط يبرز تسلسل خبراتك وإنجازاتك", cat:"مهنية"},
  {slug:"cards", name:"Cards", desc:"كل قسم في بطاقة مستقلة بظل خفيف وحواف دائرية", cat:"مهنية"},
  {slug:"mono", name:"Mono", desc:"خط أحادي المسافة وطابع آلة كاتبة بسيط وصريح", cat:"تقنية"},
  {slug:"gradient", name:"Gradient", desc:"ترويسة بتدرج لوني غني وعناوين متدرجة", cat:"إبداعية"},
  {slug:"outline", name:"Outline", desc:"اسم ضخم مفرّغ الحروف ومساحات بيضاء جريئة", cat:"إبداعية"},
  {slug:"numbered", name:"Numbered", desc:"أقسام مرقّمة بأرقام كبيرة كفصول كتاب", cat:"مهنية"},
  {slug:"split", name:"Split Header", desc:"ترويسة منقسمة: الاسم يميناً وبيانات التواصل يساراً", cat:"مهنية"},
  {slug:"ribbon", name:"Ribbon", desc:"عناوين أقسام على هيئة أشرطة مطوية ملونة", cat:"إبداعية"},
  {slug:"customer-care", name:"Customer Care", desc:"طابع ودود دائري مناسب لخدمة العملاء والدعم", cat:"قطاعية"},
  {slug:"dark", name:"Dark", desc:"ورقة داكنة بالكامل بنص فاتح ولمسات لونية", cat:"تقنية"},
  {slug:"sports", name:"Sports", desc:"عناوين مائلة وخطوط سرعة لطاقة رياضية وحماس", cat:"قطاعية"},
  {slug:"infographic", name:"Infographic", desc:"مهارات وبيانات في مربعات بصرية سريعة القراءة", cat:"إبداعية"},
  {slug:"project", name:"Project", desc:"أشرطة تقدم ومهام منجزة بروح إدارة المشاريع", cat:"قطاعية"},
  {slug:"startup", name:"Startup", desc:"ألوان مرحة ووسوم دائرية بروح الشركات الناشئة", cat:"إبداعية"},
  {slug:"healthcare", name:"Healthcare", desc:"نظيف وموثوق بلمسة طبية للمجالات الصحية", cat:"قطاعية"},
  {slug:"engineering", name:"Engineering", desc:"خلفية مخططات هندسية وخطوط قياس دقيقة", cat:"قطاعية"},
  {slug:"finance", name:"Finance", desc:"دفتر حسابات بخطوط مسطرة وأرقام بارزة", cat:"قطاعية"},
  {slug:"legal", name:"Legal", desc:"رسمية قانونية بخطوط ثقيلة وحروف صغيرة كبيرة", cat:"قطاعية"},
  {slug:"marketing", name:"Marketing", desc:"عنوان تسويقي صارخ وتمييز بقلم التحديد", cat:"قطاعية"},
  {slug:"studio", name:"Studio", desc:"اسم عملاق وتكوين غير متماثل لاستوديوهات التصميم", cat:"إبداعية"},
  {slug:"data", name:"Data", desc:"نقاط شبكية ووسوم بيانات للمحللين وعلماء البيانات", cat:"تقنية"},
  {slug:"people", name:"People", desc:"بطاقات دافئة دائرية للموارد البشرية والعلاقات", cat:"قطاعية"},
  {slug:"sales", name:"Sales", desc:"وسم سعر للمنصب وأسهم نمو لرجال المبيعات", cat:"قطاعية"},
  {slug:"hospitality", name:"Hospitality", desc:"زخارف راقية وطابع ضيافة وفنادق فاخر", cat:"قطاعية"},
  {slug:"education", name:"Education", desc:"سبورة وخطوط دفتر للمعلمين والأكاديميين", cat:"قطاعية"},
  {slug:"logistics", name:"Logistics", desc:"أشرطة تحذير وصناديق شحن للوجستيات والمخازن", cat:"قطاعية"},
  {slug:"journalism", name:"Journalism", desc:"ترويسة صحيفة وأعمدة خبرية للصحافة والإعلام", cat:"قطاعية"},
  {slug:"real-estate", name:"Real Estate", desc:"سقف منزل وبطاقات عقارية لوكلاء العقارات", cat:"قطاعية"}
];
const COLORS = ["#2563EB","#172554","#16A34A","#7C3AED","#DB2777","#D97706","#0F766E","#334155"];
const SECTIONS = [
  {key:"summary", label:"النبذة الشخصية"},
  {key:"experience", label:"الخبرات العملية"},
  {key:"education", label:"المؤهلات التعليمية"},
  {key:"skills", label:"المهارات"},
  {key:"languages", label:"اللغات"},
  {key:"certifications", label:"الشهادات والدورات"},
  {key:"projects", label:"المشاريع والإنجازات"}
];
function uid(){return "id-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,9);}
function emptyData(){return {personal:{fullName:"",jobTitle:"",email:"",phone:"",location:"",linkedin:"",summary:""},experience:[],education:[],skills:[],languages:[],certifications:[],projects:[]};}
function newResume(title,template){
  return {id:uid(),title:title||"سيرة ذاتية جديدة",template:template||"professional",color:COLORS[0],
    sectionOrder:SECTIONS.map(s=>s.key),data:emptyData(),updated_at:new Date().toISOString()};
}
/* ---------- التخزين المحلي ---------- */
const LS_KEY="cvcreate_local_v1";
function loadLocal(){
  try{const raw=localStorage.getItem(LS_KEY); if(raw) return JSON.parse(raw);}catch(e){}
  return {users:[],session:null,resumes:{},guestResumes:[],atsChecks:[],templates:TEMPLATES.map(t=>({...t,active:true})),
    settings:{about:"",social:{}},logs:[],subscriptions:[]};
}
let local = loadLocal();
function saveLocal(){try{localStorage.setItem(LS_KEY,JSON.stringify(local));}catch(e){}}
function logEvent(type,detail){
  const entry={id:uid(),type,detail:String(detail||"").slice(0,300),created_at:new Date().toISOString()};
  if(sb){ sb.from("event_logs").insert({type,detail:entry.detail}).then(()=>{},()=>{}); }
  else { local.logs.unshift(entry); local.logs=local.logs.slice(0,200); saveLocal(); }
}
async function hashPw(pw){
  try{const buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("cvcreate-local:"+pw));
    return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("");}
  catch(e){return "plain:"+pw;}
}
/* ---------- الحالة ---------- */
const state={user:null,profile:null,templates:TEMPLATES.map(t=>({...t,active:true})),settings:{about:"",social:{}}};
function isAdmin(){return !!(state.profile && state.profile.role==="admin");}
async function refreshSession(){
  if(sb){
    const {data}=await sb.auth.getSession();
    state.user=data.session?data.session.user:null;
    if(state.user){
      const {data:prof}=await sb.from("profiles").select("*").eq("id",state.user.id).maybeSingle();
      state.profile=prof||{id:state.user.id,email:state.user.email,full_name:"",role:"user"};
    } else state.profile=null;
  } else {
    const u=local.users.find(x=>x.id===local.session);
    state.user=u?{id:u.id,email:u.email}:null;
    state.profile=u?{id:u.id,email:u.email,full_name:u.full_name,role:u.role}:null;
  }
  return state.user;
}
function mergeTemplates(stored){
  const bySlug=new Map((stored||[]).map(t=>[t.slug,t]));
  const merged=TEMPLATES.map((t,i)=>({...t,active:true,sort_order:i+1,...(bySlug.get(t.slug)||{})}));
  (stored||[]).forEach(t=>{if(!TEMPLATES.some(d=>d.slug===t.slug))merged.push(t);});
  return merged.sort((a,b)=>(a.sort_order||99)-(b.sort_order||99));
}
async function loadPublic(){
  if(sb){
    const [{data:tpls},{data:sets}]=await Promise.all([
      sb.from("templates").select("*").order("sort_order"),
      sb.from("site_settings").select("*")
    ]);
    state.templates=mergeTemplates(tpls||[]);
    if(sets) sets.forEach(s=>{state.settings[s.key]=s.value;});
  } else {
    local.templates=mergeTemplates(local.templates);
    saveLocal();
    state.templates=local.templates;
    state.settings=local.settings;
  }
}
/* ---------- الحسابات ---------- */
async function signUp(name,email,password){
  if(sb){
    const {data,error}=await sb.auth.signUp({email,password,options:{data:{full_name:name},
      emailRedirectTo:(cfg.SITE_URL||location.origin+location.pathname)}});
    if(error) throw new Error(translateAuthError(error.message));
    logEvent("signup",email);
    return {needsConfirm:!data.session};
  }
  if(local.users.some(u=>u.email.toLowerCase()===email.toLowerCase())) throw new Error("يوجد حساب بهذا البريد في الوضع المحلي. سجّل الدخول.");
  const user={id:uid(),full_name:name,email,passwordHash:await hashPw(password),role:"user",created_at:new Date().toISOString()};
  local.users.push(user); local.session=user.id;
  if(local.guestResumes.length){local.resumes[user.id]=(local.resumes[user.id]||[]).concat(local.guestResumes);local.guestResumes=[];}
  saveLocal(); await refreshSession(); logEvent("signup_local",email);
  return {needsConfirm:false};
}
async function signIn(email,password){
  if(sb){
    const {error}=await sb.auth.signInWithPassword({email,password});
    if(error) throw new Error(translateAuthError(error.message));
  } else {
    const u=local.users.find(x=>x.email.toLowerCase()===email.toLowerCase());
    if(!u||u.passwordHash!==await hashPw(password)) throw new Error("البريد أو كلمة المرور غير صحيحة.");
    local.session=u.id; saveLocal();
  }
  await refreshSession(); logEvent("login",email);
}
async function signOut(){
  if(sb) await sb.auth.signOut(); else {local.session=null;saveLocal();}
  state.user=null;state.profile=null;
}
async function resetPassword(email){
  if(sb){
    const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:(cfg.SITE_URL||location.origin+location.pathname)+"#/reset"});
    if(error) throw new Error(translateAuthError(error.message));
    return "أرسلنا رابط استعادة كلمة المرور إلى بريدك إن كان مسجلاً.";
  }
  const u=local.users.find(x=>x.email.toLowerCase()===email.toLowerCase());
  if(!u) return "إن كان هذا البريد مسجلاً في الوضع المحلي، يمكنك تعيين كلمة مرور جديدة من صفحة الاستعادة.";
  return "وضع محلي: لا بريد يُرسل. انتقل إلى صفحة الاستعادة لتعيين كلمة مرور جديدة مباشرة.";
}
async function updatePassword(newPassword,emailForLocal){
  if(sb){
    const {error}=await sb.auth.updateUser({password:newPassword});
    if(error) throw new Error(translateAuthError(error.message));
  } else {
    const u=local.users.find(x=>x.email.toLowerCase()===(emailForLocal||"").toLowerCase());
    if(!u) throw new Error("لم يُعثر على حساب بهذا البريد في الوضع المحلي.");
    u.passwordHash=await hashPw(newPassword); saveLocal();
  }
}
async function updateProfile(name){
  if(sb){
    const {error}=await sb.from("profiles").update({full_name:name}).eq("id",state.user.id);
    if(error) throw new Error(error.message);
  } else {
    const u=local.users.find(x=>x.id===state.user.id); if(u)u.full_name=name; saveLocal();
  }
  await refreshSession();
}
function translateAuthError(m){
  if(/invalid login/i.test(m))return "البريد أو كلمة المرور غير صحيحة.";
  if(/already registered/i.test(m))return "يوجد حساب بهذا البريد. سجّل الدخول.";
  if(/password/i.test(m)&&/6|short|weak/i.test(m))return "كلمة المرور قصيرة؛ استخدم 6 أحرف على الأقل.";
  if(/email/i.test(m)&&/invalid/i.test(m))return "صيغة البريد الإلكتروني غير صحيحة.";
  return m;
}
/* دخول مشرف محلي للاختبار — متاح فقط قبل ربط Supabase */
async function localAdminLogin(){
  if(sb) throw new Error("غير متاح بعد الربط؛ صلاحية المشرف من قاعدة البيانات.");
  let u=local.users.find(x=>x.email==="admin@local");
  if(!u){u={id:uid(),full_name:"مشرف محلي (اختبار)",email:"admin@local",passwordHash:"-",role:"admin",created_at:new Date().toISOString()};local.users.push(u);}
  local.session=u.id;saveLocal();await refreshSession();
}
/* ---------- السير الذاتية ---------- */
function ownerBucket(){
  if(state.user) return local.resumes[state.user.id]||(local.resumes[state.user.id]=[]);
  return local.guestResumes;
}
async function listResumes(){
  if(sb){
    if(!state.user) return [];
    const {data,error}=await sb.from("resumes").select("*").eq("owner_id",state.user.id).order("updated_at",{ascending:false});
    if(error) throw new Error(error.message);
    return data.map(fromRow);
  }
  return [...ownerBucket()].sort((a,b)=>b.updated_at.localeCompare(a.updated_at));
}
function fromRow(r){return {id:r.id,title:r.title,template:r.template,color:r.color,sectionOrder:r.section_order||SECTIONS.map(s=>s.key),data:r.data||emptyData(),updated_at:r.updated_at,owner_id:r.owner_id};}
async function getResume(id){
  if(sb){
    const {data,error}=await sb.from("resumes").select("*").eq("id",id).maybeSingle();
    if(error) throw new Error(error.message);
    return data?fromRow(data):null;
  }
  return ownerBucket().find(r=>r.id===id)||null;
}
async function saveResume(resume){
  resume.updated_at=new Date().toISOString();
  if(sb){
    if(!state.user) throw new Error("سجّل الدخول لحفظ سيرتك في حسابك.");
    const row={owner_id:state.user.id,title:resume.title,template:resume.template,color:resume.color,
      section_order:resume.sectionOrder,data:resume.data,updated_at:resume.updated_at};
    if(resume.id&&!resume.id.startsWith("id-")) row.id=resume.id;
    const {data,error}=await sb.from("resumes").upsert(row).select().single();
    if(error) throw new Error(error.message);
    resume.id=data.id; return resume;
  }
  const bucket=ownerBucket();
  const i=bucket.findIndex(r=>r.id===resume.id);
  const copy=JSON.parse(JSON.stringify(resume));
  if(i>=0)bucket[i]=copy;else bucket.unshift(copy);
  saveLocal(); return resume;
}
async function deleteResume(id){
  if(sb){const {error}=await sb.from("resumes").delete().eq("id",id);if(error)throw new Error(error.message);}
  else{const b=ownerBucket();const i=b.findIndex(r=>r.id===id);if(i>=0)b.splice(i,1);saveLocal();}
}
async function duplicateResume(id){
  const r=await getResume(id); if(!r) throw new Error("لم يُعثر على السيرة.");
  const copy=JSON.parse(JSON.stringify(r)); copy.id=uid(); copy.title=r.title+" (نسخة)";
  return saveResume(copy);
}
/* ---------- ATS ---------- */
async function saveAtsCheck(result){
  const entry={id:uid(),score:result.score,summary:result,created_at:new Date().toISOString()};
  if(sb){
    const {error}=await sb.from("ats_checks").insert({owner_id:state.user?state.user.id:null,score:result.score,summary:result});
    if(error) console.warn("ats save",error.message);
  } else {local.atsChecks.unshift(entry);saveLocal();}
  logEvent("ats_check","score="+result.score);
}
async function listMyAtsChecks(){
  if(sb){
    if(!state.user)return[];
    const {data}=await sb.from("ats_checks").select("*").eq("owner_id",state.user.id).order("created_at",{ascending:false}).limit(20);
    return data||[];
  }
  return local.atsChecks.slice(0,20);
}
/* ---------- الإدارة ---------- */
async function adminStats(){
  if(sb){
    const counts=await Promise.all(["profiles","resumes","ats_checks","subscriptions"].map(t=>
      sb.from(t).select("id",{count:"exact",head:true})));
    return {users:counts[0].count||0,resumes:counts[1].count||0,ats:counts[2].count||0,subscriptions:counts[3].count||0};
  }
  const resumes=Object.values(local.resumes).reduce((n,a)=>n+a.length,0)+local.guestResumes.length;
  return {users:local.users.length,resumes,ats:local.atsChecks.length,subscriptions:local.subscriptions.length};
}
async function adminListUsers(){
  if(sb){const {data,error}=await sb.from("profiles").select("*").order("created_at",{ascending:false});if(error)throw new Error(error.message);return data;}
  return local.users.map(u=>({id:u.id,email:u.email,full_name:u.full_name,role:u.role,created_at:u.created_at}));
}
async function adminSetRole(userId,role){
  if(sb){const {error}=await sb.from("profiles").update({role}).eq("id",userId);if(error)throw new Error(error.message);}
  else{const u=local.users.find(x=>x.id===userId);if(u)u.role=role;saveLocal();}
}
async function adminListResumes(){
  if(sb){const {data,error}=await sb.from("resumes").select("id,title,template,updated_at,owner_id").order("updated_at",{ascending:false}).limit(100);if(error)throw new Error(error.message);return data;}
  const out=[];
  Object.entries(local.resumes).forEach(([owner,arr])=>arr.forEach(r=>out.push({id:r.id,title:r.title,template:r.template,updated_at:r.updated_at,owner_id:owner})));
  local.guestResumes.forEach(r=>out.push({id:r.id,title:r.title+" (زائر محلي)",template:r.template,updated_at:r.updated_at,owner_id:"guest"}));
  return out;
}
async function adminDeleteResume(id,ownerId){
  if(sb){const {error}=await sb.from("resumes").delete().eq("id",id);if(error)throw new Error(error.message);}
  else{
    if(ownerId==="guest")local.guestResumes=local.guestResumes.filter(r=>r.id!==id);
    else if(local.resumes[ownerId])local.resumes[ownerId]=local.resumes[ownerId].filter(r=>r.id!==id);
    saveLocal();
  }
}
async function adminSetTemplateActive(slug,active){
  if(sb){
    const t=state.templates.find(x=>x.slug===slug)||TEMPLATES.find(x=>x.slug===slug);
    const row={slug,name:t?t.name:slug,desc:t?t.desc||"":"",active,sort_order:t&&t.sort_order?t.sort_order:TEMPLATES.findIndex(x=>x.slug===slug)+1};
    const {error}=await sb.from("templates").upsert(row,{onConflict:"slug"});if(error)throw new Error(error.message);
  }
  else{const t=local.templates.find(x=>x.slug===slug);if(t)t.active=active;saveLocal();}
  await loadPublic();
}
async function adminSaveSettings(settings){
  if(sb){
    for(const [key,value] of Object.entries(settings)){
      const {error}=await sb.from("site_settings").upsert({key,value});
      if(error)throw new Error(error.message);
    }
  } else {local.settings={...local.settings,...settings};saveLocal();}
  await loadPublic();
}
async function adminLogs(){
  if(sb){const {data}=await sb.from("event_logs").select("*").order("created_at",{ascending:false}).limit(50);return data||[];}
  return local.logs.slice(0,50);
}
async function adminSubscriptions(){
  if(sb){const {data}=await sb.from("subscriptions").select("*").order("created_at",{ascending:false}).limit(50);return data||[];}
  return local.subscriptions;
}

window.CV={configured:!!sb,state,TEMPLATES,COLORS,SECTIONS,uid,emptyData,newResume,isAdmin,
  refreshSession,loadPublic,signUp,signIn,signOut,resetPassword,updatePassword,updateProfile,localAdminLogin,
  listResumes,getResume,saveResume,deleteResume,duplicateResume,saveAtsCheck,listMyAtsChecks,
  adminStats,adminListUsers,adminSetRole,adminListResumes,adminDeleteResume,adminSetTemplateActive,
  adminSaveSettings,adminLogs,adminSubscriptions,logEvent};
})();
