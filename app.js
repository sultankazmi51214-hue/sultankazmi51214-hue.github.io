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

  const entries=data||[];

  $("articles").innerHTML=entries.filter(x=>x.kind==="article")
   .map(x=>`<article class="item">
   <h3>${esc(x.title)}</h3>
   <small>${esc(x.date_text||"")} ${esc(x.place||"")}</small>
   <p>${esc(x.body)}</p>
   <small>ماخذ: ${esc(x.source||"درج نہیں")}</small>
   </article>`).join("")||'<p class="muted">ابھی کوئی مضمون شائع نہیں ہوا۔</p>';

  $("genealogy").innerHTML=entries.filter(x=>x.kind==="genealogy")
   .map(x=>`<article class="item">
   <h3>${esc(x.title)}</h3>
   <p>${esc(x.body)}</p>
   <small>ماخذ: ${esc(x.source||"درج نہیں")}</small>
   </article>`).join("")||'<p class="muted">نسبی اندراجات جلد شامل ہوں گے۔</p>';

  $("gallery-items").innerHTML=entries.filter(x=>x.kind==="image"&&x.image_url)
   .map(x=>`<figure>
   <img loading="lazy" src="${esc(x.image_url)}" alt="${esc(x.title)}">
   <figcaption>${esc(x.title)}</figcaption>
   </figure>`).join("")||'<p class="muted">ابھی تصاویر شامل نہیں کی گئیں۔</p>';

  $("pdf-library").innerHTML=entries.filter(x=>x.kind==="pdf"&&x.pdf_url)
   .map(x=>`<article class="item">
   <h3>${esc(x.title)}</h3>
   <p>${esc(x.body||"تاریخی دستاویز")}</p>
   <small>${esc(x.date_text||"")} ${esc(x.place||"")}</small>
   <p>ماخذ: ${esc(x.source||"درج نہیں")}</p>
   <a href="${esc(x.pdf_url)}" target="_blank" rel="noopener">PDF پڑھیں / ڈاؤن لوڈ کریں</a>
   </article>`).join("")||'<p class="muted">ابھی کوئی PDF دستاویز شامل نہیں کی گئی۔</p>';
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
 };

 $("logout").onclick=async()=>{
  await db.auth.signOut();
  await checkSession();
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

   if(!file){
    msg.textContent="فائل منتخب کریں۔";
    return;
   }

   if(kind==="image"&&!file.type.startsWith("image/")){
    msg.textContent="صرف تصویر منتخب کریں۔";
    return;
   }

   if(kind==="pdf"&&file.type!=="application/pdf"){
    msg.textContent="صرف PDF فائل منتخب کریں۔";
    return;
   }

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

  const {error}=await db.from("archive_entries").insert({
   kind,
   title,
   body,
   date_text:$("entry-date").value.trim(),
   place:$("entry-place").value.trim(),
   source:$("entry-source").value.trim(),
   image_url,
   pdf_url,
   status:"published",
   created_by:currentUser.id
  });

  if(error){
   msg.textContent="محفوظ نہیں ہوا: "+error.message;
   return;
  }

  msg.textContent="اندراج کامیابی سے محفوظ اور شائع ہو گیا۔";

  ["entry-title","entry-body","entry-date","entry-place","entry-source","entry-file"]
   .forEach(id=>$(id).value="");

  await load();
 };

 checkSession().then(load);

console.log("AlKazmiMPS App Loaded");
console.log("Publish Button:", document.getElementById("publish"));
console.log("Supabase:", window.SUPABASE_URL);})();
