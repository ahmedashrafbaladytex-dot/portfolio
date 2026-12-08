# صفحة تقييم أفكار الفريق

- **الرابط:** https://claude.ai/artifact/6wAeDkNnVpJM8NvM44NQBr (slug: 300dcc7e-3e7b-4c7f-aeae-f76d5f88da89)
- `index.html` هو كود الصفحة المنشورة.
- **قاعدة البيانات:**
  - `models/<id>`: الموديلات. Claude بيكتبها من ملفات `research/models/*.json`.
  - `ratings/<id>`: تقييم صاحب الشغل بالشكل ده: `{v: yes|edit|no, note, at}`. Claude بينقلها لـ `research/feedback.md` ويحط `syncedAt`.
