-- ترقية حساب المدير: استبدل البريد أدناه ببريد حسابك المسجل في الموقع ثم شغّل هذا الكود مرة واحدة.
update public.profiles set role = 'admin'
where email = 'YOUR_ADMIN_EMAIL@example.com';
-- تحقق:
select email, role from public.profiles where email = 'YOUR_ADMIN_EMAIL@example.com';
