-- نقطة 18: قيود رفع الملفات على حاوية media
-- النوع: صور وفيديو فقط (لا svg — يمكن أن يحمل سكربتات XSS، لا ملفات تنفيذية)
-- الحجم: 50MB كحد أقصى (يكفي لفيديوهات الريلز، ويمنع إغراق التخزين)
begin;

update storage.buckets
set
  file_size_limit = 52428800, -- 50MB
  allowed_mime_types = array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/avif',
    'video/mp4',
    'video/webm',
    'video/quicktime'
  ]
where id = 'media';

commit;
