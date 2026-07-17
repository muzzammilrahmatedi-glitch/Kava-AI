# KAVA — Kamadjaja Logistics AI Assistant (static site)

Struktur folder ini siap di-deploy ke Vercel sebagai situs statis.

```
public/
  index.html          -> halaman Landing (/)
  login.html          -> halaman Login (/login)
  dashboard.html      -> halaman Dashboard (/dashboard)
  chat.html           -> halaman AI Chat (/chat)
  knowledge-base.html -> halaman Knowledge Base (/knowledge-base)
vercel.json           -> konfigurasi (clean URLs tanpa akhiran .html)
```

Semua data di halaman ini masih **mock/dummy** (belum tersambung ke database
atau AI sungguhan). Cari komentar `APPS SCRIPT HOOK` di masing-masing file
HTML — itu adalah titik yang perlu diganti dengan pemanggilan API
sungguhan, misalnya lewat Vercel Serverless Functions di folder `/api`.

Lihat tutorial lengkap deploy ke Vercel dari chat.
