AlkazmiMPS ویب سائٹ — ابتدائی فعال ورژن

اہم:
1) supabase-config.js میں اپنا Project URL اور Publishable Key درج کریں۔
2) Secret Key / service_role key ہرگز فرنٹ اینڈ میں نہ ڈالیں۔
3) Supabase SQL Editor میں setup.sql چلائیں۔
4) اس کے بعد تمام فائلیں GitHub repository کے root میں اپ لوڈ کریں۔
5) GitHub Pages پر سائٹ کھلنے کے بعد ایڈمن سیکشن میں اپنے منظور شدہ admin ای میل اور پاس ورڈ سے لاگ اِن کریں۔

موجودہ ورژن:
- عوامی تعارف، مضامین، نسبی اندراجات اور تصویری گیلری
- ایڈمن لاگ اِن (profiles میں role=admin اور approval_status=approved ضروری)
- مضامین/نسب/تصاویر شامل کرنے کا فارم
- تصاویر Supabase Storage میں محفوظ ہوتی ہیں

حفاظتی نوٹ:
- Publishable key عوامی ویب سائٹ میں استعمال ہونے کے لیے ہے؛ اصل تحفظ RLS پالیسیوں سے آتا ہے۔
- Secret/service_role key کبھی GitHub یا اس فائل میں شامل نہ کریں۔
- اس ورژن میں ممبر رجسٹریشن اور منظوری کا عوامی فارم ابھی شامل نہیں؛ اسے اگلے مرحلے میں بنایا جائے گا۔
