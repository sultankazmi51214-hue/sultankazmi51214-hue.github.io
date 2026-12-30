(() => {
 const url=window.SUPABASE_URL, key=window.SUPABASE_PUBLISHABLE_KEY;
 const ready=url && key && !url.includes("یہاں") && !key.includes("یہاں");
 const $=id=>document.getElementById(id);
 $("year").textContent=new Date().getFullYear();
 if(!ready || !window.supabase){$("articles").innerHTML='<p class="muted">ویب سائٹ کا ڈیٹا بیس ابھی منسلک نہیں ہوا۔</p>'; $("gallery-items").innerHTML=""; $("genealogy").innerHTML=""; $("auth-message").textContent="پہلے supabase-config.js میں Project URL اور Publishable Key درج کریں۔"; return;}
 const db=window.supabase.createClient(url,key);
 let currentUser=null;
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 async function load(){
  const {data,error}=await db.from("archive_entries").select("*").eq("status","published").order("created_at",{ascending:false});
  if(error){$("articles").innerHTML='<p class="muted">مواد لوڈ نہیں ہو سکا۔ ڈیٹابیس کی SQL ترتیب چیک کریں۔</p>';return;}
  const entries=data||[];
  $("articles").innerHTML=entries.filter(x=>x.kind==="article").map(x=>`<article class="item"><h3>${esc(x.title)}</h3><small>${esc(x.date_text||"")} ${esc(x.place||"")}</small><p>${esc(x.body)}</p><small>ماخذ: ${esc(x.source||"درج نہیں")}</small></article>`).join("")||'<p class="muted">ابھی کوئی مضمون شائع نہیں ہوا۔</p>';
  $("genealogy").innerHTML=entries.filter(x=>x.kind==="genealogy").map(x=>`<article class="item"><h3>${esc(x.title)}</h3><p>${esc(x.body)}</p><small>ماخذ: ${esc(x.source||"درج نہیں")}</small></article>`).join("")||'<p class="muted">نسبی اندراجات جلد شامل ہوں گے۔</p>';
  $("gallery-items").innerHTML=entries.filter(x=>x.kind==="image"&&x.image_url).map(x=>`<figure><img loading="lazy" src="${esc(x.image_url)}" alt="${esc(x.title)}"><figcaption>${esc(x.title)}</figcaption></figure>`).join("")||'<p class="muted">ابھی تصاویر شامل نہیں کی گئیں۔</p>';
 }
 async function checkSession(){
  const {data}=await db.auth.getSession(); currentUser=data.session?.user||null;
  $("auth-box").hidden=!!currentUser; $("admin-tools").hidden=!currentUser;
  if(currentUser){const {data:p}=await db.from("profiles").select("role,approval_status").eq("id",currentUser.id).single();
   if(!p||p.role!=="admin"||p.approval_status!=="approved"){await db.auth.signOut();currentUser=null;$("auth-box").hidden=false;$("admin-tools").hidden=true;$("auth-message").textContent="یہ اکاؤنٹ منظور شدہ منتظم نہیں ہے۔";return;}
  }
 }
 $("login").onclick=async()=>{ $("auth-message").textContent="لاگ اِن ہو رہا ہے…";const {error}=await db.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});if(error){$("auth-message").textContent="لاگ اِن ناکام: "+error.message;return;}await checkSession();};
 $("logout").onclick=async()=>{await db.auth.signOut();await checkSession();};
 $("kind").onchange=()=>{$("file-label").hidden=$("kind").value!=="image";};
 $("file-label").hidden=true;
 $("publish").onclick=async()=>{
  const msg=$("publish-message");msg.textContent="محفوظ کیا جا رہا ہے…";
  const kind=$("kind").value,title=$("entry-title").value.trim(),body=$("entry-body").value.trim(),file=$("entry-file").files[0];
  if(!title){msg.textContent="عنوان یا نام ضرور لکھیں۔";return;}
  let image_url=null;
  if(kind==="image"){
   if(!file){msg.textContent="تصویر منتخب کریں۔";return;}
   const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,"_"),path=`${currentUser.id}/${Date.now()}-${safe}`;
   const up=await db.storage.from("archive-images").upload(path,file,{upsert:false});
   if(up.error){msg.textContent="تصویر اپ لوڈ نہیں ہوئی: "+up.error.message;return;}
   image_url=db.storage.from("archive-images").getPublicUrl(path).data.publicUrl;
  }
  const {error}=await db.from("archive_entries").insert({kind,title,body,date_text:$("entry-date").value.trim(),place:$("entry-place").value.trim(),source:$("entry-source").value.trim(),image_url,status:"published",created_by:currentUser.id});
  if(error){msg.textContent="محفوظ نہیں ہوا: "+error.message;return;}
  msg.textContent="اندراج کامیابی سے محفوظ اور شائع ہو گیا۔";
  ["entry-title","entry-body","entry-date","entry-place","entry-source","entry-file"].forEach(id=>$(id).value="");await load();
 };
 checkSession().then(load);
})();