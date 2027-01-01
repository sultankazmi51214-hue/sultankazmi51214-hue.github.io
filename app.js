(() => {
 const url=window.SUPABASE_URL, key=window.SUPABASE_PUBLISHABLE_KEY;
 const ready=url && key && !url.includes("یہاں") && !key.includes("یہاں");
 const $=id=>document.getElementById(id);

 $("year").textContent=new Date().getFullYear();

 if(!ready || !window.supabase){
  $("articles").innerHTML='<p class="muted">ڈیٹابیس منسلک نہیں ہوا۔</p>';
  $("gallery-items").innerHTML="";
  $("genealogy").innerHTML="";
  $("auth-message").textContent="Supabase کی ترتیب چیک کریں۔";
  return;
 }

 const db=window.supabase.createClient(url,key);
 let currentUser=null;
 let allEntries=[];
 let editingId=null;
 const fields=["entry-title","entry-body","entry-date","entry-place","entry-source","entry-file"];

 const tools=x=>currentUser?`<div class="tools">
   <button type="button" data-edit="${esc(x.id)}">ترمیم</button>
   <button type="button" class="danger" data-delete="${esc(x.id)}">حذف</button>
   </div>`:"";

 const text=s=>{
  const t=String(s??"");
  if(t.length<=300) return `<p>${esc(t)}</p>`;
  return `<details><summary><span>${esc(t.slice(0,300))}…</span> <b>مزید پڑھیں</b></summary><p>${esc(t)}</p></details>`;
 };

 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
 }[c]));

 async function load(){

  const {data,error}=await db.from("archive_entries")
   .select("*")
   .eq("status","published")
   .order("created_at",{ascending:false});

  if(error){
   $("articles").innerHTML='<p class="muted">مواد لوڈ نہیں ہو سکا۔</p>';
   return;
  }

  allEntries=data||[];
  render();
 }

 function render(){

  const q=$("search").value.trim().toLowerCase();
  const entries=allEntries.filter(x=>!q||[x.title,x.body,x.place,x.source,x.date_text]
   .join(" ").toLowerCase().includes(q));
  const none=q?'<p class="muted">کوئی نتیجہ نہیں ملا۔</p>':null;

  $("articles").innerHTML=entries.filter(x=>x.kind==="article")
   .map(x=>`<article class="item">
   <h3>${esc(x.title)}</h3>
   <small>${esc(x.date_text||"")} ${esc(x.place||"")}</small>
   ${text(x.body)}
   <small>ماخذ: ${esc(x.source||"درج نہیں")}</small>
   ${tools(x)}
   </article>`).join("")||none||'<p class="muted">ابھی کوئی مضمون شائع نہیں ہوا۔</p>';

  $("genealogy").innerHTML=entries.filter(x=>x.kind==="genealogy")
   .map(x=>`<article class="item">
   <h3>${esc(x.title)}</h3>
   ${text(x.body)}
   <small>ماخذ: ${esc(x.source||"درج نہیں")}</small>
   ${tools(x)}
   </article>`).join("")||none||'<p class="muted">نسبی اندراجات جلد شامل ہوں گے۔</p>';

  $("gallery-items").innerHTML=entries.filter(x=>x.kind==="image"&&x.image_url)
   .map(x=>`<figure>
   <img loading="lazy" src="${esc(x.image_url)}" alt="${esc(x.title)}">
   <figcaption>${esc(x.title)}${tools(x)}</figcaption>
   </figure>`).join("")||none||'<p class="muted">ابھی تصاویر شامل نہیں کی گئیں۔</p>';

  $("pdf-library").innerHTML=entries.filter(x=>x.kind==="pdf"&&x.pdf_url)
   .map(x=>`<article class="item">
   <h3>${esc(x.title)}</h3>
   <p>${esc(x.body||"تاریخی دستاویز")}</p>
   <small>${esc(x.date_text||"")} ${esc(x.place||"")}</small>
   <p>ماخذ: ${esc(x.source||"درج نہیں")}</p>
   <a href="${esc(x.pdf_url)}" target="_blank" rel="noopener">PDF پڑھیں / ڈاؤن لوڈ کریں</a>
   ${tools(x)}
   </article>`).join("")||none||'<p class="muted">ابھی کوئی PDF دستاویز شامل نہیں کی گئی۔</p>';
 }

 async function checkSession(){

  const {data}=await db.auth.getSession();
  currentUser=data.session?.user||null;

  $("auth-box").hidden=!!currentUser;
  $("admin-tools").hidden=!currentUser;

  if(currentUser){
   const {data:p}=await db.from("profiles")
    .select("role,approval_status")
    .eq("id",currentUser.id).single();

   if(!p||p.role!=="admin"||p.approval_status!=="approved"){
    await db.auth.signOut();
    currentUser=null;
    $("auth-box").hidden=false;
    $("admin-tools").hidden=true;
    $("auth-message").textContent="یہ اکاؤنٹ منظور شدہ منتظم نہیں ہے۔";
    return;
   }
  }
 }

 $("login").onclick=async()=>{
  $("auth-message").textContent="لاگ اِن ہو رہا ہے…";

  const {error}=await db.auth.signInWithPassword({
   email:$("email").value.trim(),
   password:$("password").value
  });

  if(error){
   $("auth-message").textContent="لاگ اِن ناکام: "+error.message;
   return;
  }

  await checkSession();
  render();
 };

 $("logout").onclick=async()=>{
  await db.auth.signOut();
  resetForm();
  await checkSession();
  render();
 };

 $("kind").onchange=()=>{
  const kind=$("kind").value;
  const file=$("entry-file");

  $("file-label").hidden=kind!=="image"&&kind!=="pdf";

  if(kind==="image"){
   file.accept="image/*";
  }else if(kind==="pdf"){
   file.accept="application/pdf,.pdf";
  }else{
   file.accept="";
  }
 };

 $("file-label").hidden=true;

 $("publish").onclick=async()=>{

  const msg=$("publish-message");
  msg.textContent="محفوظ کیا جا رہا ہے…";

  if(!currentUser){
   msg.textContent="پہلے ایڈمن لاگ اِن کریں۔";
   return;
  }

  const kind=$("kind").value;
  const title=$("entry-title").value.trim();
  const body=$("entry-body").value.trim();
  const file=$("entry-file").files[0];

  if(!title){
   msg.textContent="عنوان یا نام ضرور لکھیں۔";
   return;
  }

  let image_url=null;
  let pdf_url=null;

  if(kind==="image"||kind==="pdf"){

   const old=allEntries.find(x=>String(x.id)===editingId);
   const hasOld=old&&(kind==="image"?old.image_url:old.pdf_url);

   if(!file&&!hasOld){
    msg.textContent="فائل منتخب کریں۔";
    return;
   }

   if(file&&kind==="image"&&!file.type.startsWith("image/")){
    msg.textContent="صرف تصویر منتخب کریں۔";
    return;
   }

   if(file&&kind==="pdf"&&file.type!=="application/pdf"){
    msg.textContent="صرف PDF فائل منتخب کریں۔";
    return;
   }

   if(file){

   const bucket=kind==="image"?"archive-images":"historical-pdfs";

   const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,"_");
   const path=`${currentUser.id}/${Date.now()}-${safe}`;

   msg.textContent="فائل اپلوڈ ہو رہی ہے…";

   const up=await db.storage.from(bucket).upload(path,file,{
    upsert:false
   });

   if(up.error){
    msg.textContent="فائل اپلوڈ نہیں ہوئی: "+up.error.message;
    return;
   }

   const publicUrl=db.storage.from(bucket).getPublicUrl(path).data.publicUrl;

   if(kind==="image"){
    image_url=publicUrl;
   }else{
    pdf_url=publicUrl;
   }
   }
  }

  const row={
   kind,
   title,
   body,
   date_text:$("entry-date").value.trim(),
   place:$("entry-place").value.trim(),
   source:$("entry-source").value.trim()
  };
  if(image_url) row.image_url=image_url;
  if(pdf_url) row.pdf_url=pdf_url;

  const table=db.from("archive_entries");
  const {data:saved,error}=await (editingId
   ?table.update(row).eq("id",editingId)
   :table.insert({...row,status:"published",created_by:currentUser.id})
  ).select("id");

  if(error||!saved?.length){
   msg.textContent="محفوظ نہیں ہوا: "+(error?.message||"اجازت نہیں ملی۔");
   return;
  }

  resetForm();
  msg.textContent="اندراج کامیابی سے محفوظ اور شائع ہو گیا۔";

  await load();
 };

 function resetForm(){
  editingId=null;
  fields.forEach(id=>$(id).value="");
  $("publish").textContent="محفوظ اور شائع کریں";
  $("cancel-edit").hidden=true;
 }

 $("cancel-edit").onclick=()=>{
  resetForm();
  $("publish-message").textContent="";
 };

 document.querySelector("main").addEventListener("click",async e=>{
  const button=e.target.closest("[data-edit],[data-delete]");
  if(!button||!currentUser) return;

  const id=button.dataset.edit||button.dataset.delete;
  const x=allEntries.find(x=>String(x.id)===id);
  if(!x) return;

  if(button.dataset.edit){
   resetForm();
   editingId=id;
   $("kind").value=x.kind;
   $("kind").onchange();
   $("entry-title").value=x.title||"";
   $("entry-body").value=x.body||"";
   $("entry-date").value=x.date_text||"";
   $("entry-place").value=x.place||"";
   $("entry-source").value=x.source||"";
   $("publish").textContent="تبدیلی محفوظ کریں";
   $("cancel-edit").hidden=false;
   $("publish-message").textContent="";
   $("admin").scrollIntoView();
   return;
  }

  if(!confirm(`کیا آپ "${x.title}" کو حذف کرنا چاہتے ہیں؟`)) return;

  const {data,error}=await db.from("archive_entries").delete().eq("id",id).select("id");
  if(error||!data?.length){
   alert("حذف نہیں ہوا: "+(error?.message||"اجازت نہیں ملی۔"));
   return;
  }
  if(editingId===id) resetForm();
  await load();
 });

 $("search").oninput=render;

 checkSession().then(load);

console.log("AlKazmiMPS App Loaded");
console.log("Publish Button:", document.getElementById("publish"));
console.log("Supabase:", window.SUPABASE_URL);})();
