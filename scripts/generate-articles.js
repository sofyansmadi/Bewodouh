/* ============================================================
   بوضوح — مولّد المقالات (يعمل داخل GitHub Actions)
   ------------------------------------------------------------
   هذا السكربت يجلب كل المقالات المنشورة من جدول articles على
   Supabase، ويولّد لكل واحد ملف article-{slug}/index.html ثابت
   بنفس تصميم وقالب المقالات الحالية بالضبط — بما في ذلك وسوم
   Open Graph الصحيحة، حتى تعمل معاينة المشاركة على واتساب/فيسبوك
   بشكل صحيح دائماً، لأن البوتات تقرأ الملف الثابت مباشرة ولا
   تُشغّل أي جافاسكربت.

   لا يلمس هذا السكربت أي صفحة أخرى غير مجلدات article-* —
   باقي الموقع (الصفحة الرئيسية، الاختبارات، إلخ) يبقى كما هو.
   ============================================================ */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const SITE_URL = 'https://bewoduh.com';

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('خطأ: SUPABASE_URL أو SUPABASE_ANON_KEY غير موجودين كمتغيرات بيئة.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const CSS = `  :root{
    --ink:#0B4A4E; --ink-soft:#0F5F63; --plum:#0F7C75;
    --fog:#FFF8EC; --fog-dim:#F0E7D4;
    --clarity:#FFB89A; --clarity-soft:#FFCDB8; --rose:#2F7F76; --alert:#B5555B;
    --text-on-dark:#F4F7F3; --text-muted-dark:#A9CFC8;
    --text-on-light:#0A393D; --text-muted-light:#4A6B6C;
    --radius:14px; --max:760px;
  }
  *{box-sizing:border-box;margin:0;padding:0;}
  body{ font-family:'IBM Plex Sans Arabic', sans-serif; background:var(--fog); color:var(--text-on-light); line-height:2; -webkit-font-smoothing:antialiased; }
  h1,h2,.kufi{ font-family:'Noto Kufi Arabic', sans-serif; }
  a{ color:inherit; }
  .wrap{ max-width:var(--max); margin:0 auto; padding:0 24px; }

  nav{ position:sticky; top:0; z-index:50; background:rgba(11,74,78,.92); backdrop-filter:blur(8px); border-bottom:1px solid rgba(255,255,255,.06); }
  nav .wrap{ display:flex; align-items:center; justify-content:space-between; padding:16px 24px; max-width:1080px; }
  .brand{ font-family:'Noto Kufi Arabic',sans-serif; font-weight:900; font-size:22px; color:var(--fog); text-decoration:none; }
  .brand span{ color:var(--clarity); }
  .nav-links{ display:flex; align-items:center; gap:28px; }
  .nav-links a{ color:var(--text-muted-dark); font-size:14px; font-weight:500; text-decoration:none; transition:color .2s; }
  .nav-links a:hover{ color:var(--fog); }
  a.nav-cta{ background:var(--clarity); color:var(--ink); font-weight:700; font-size:14px; padding:9px 20px; border-radius:100px; transition:transform .15s ease, background .2s ease; }
  a.nav-cta:hover{ background:var(--clarity-soft); transform:translateY(-1px); }
  @media (max-width:780px){ .nav-links{ display:none; } }

  .article-hero{ position:relative; width:100%; height:500px; overflow:hidden; }
  .article-hero img{ width:100%; height:100%; object-fit:cover; display:block; }
  .hero-overlay{ position:absolute; inset:0; background:linear-gradient(180deg, rgba(11,74,78,.05) 0%, rgba(11,74,78,.35) 55%, rgba(11,74,78,.92) 100%); display:flex; align-items:flex-end; }
  .hero-overlay .wrap{ width:100%; padding-bottom:44px; text-align:center; }
  .tag{ display:inline-block; font-size:12px; font-weight:700; color:#0F7C75; background:var(--clarity-soft); padding:5px 14px; border-radius:100px; margin-bottom:18px; }
  .article-hero h1{ color:var(--fog); font-size:clamp(28px,4.4vw,42px); font-weight:900; max-width:22ch; margin:0 auto; line-height:1.4; }
  .article-meta{ color:var(--text-muted-dark); font-size:13.5px; margin-top:18px; }
  @media (max-width:700px){ .article-hero{ height:400px; } }

  main{ padding:52px 0 40px; }
  article p{ font-size:17px; color:var(--text-on-light); max-width:70ch; }
  article p + p{ margin-top:18px; }
  article h2{ font-size:22px; margin:40px 0 14px; }
  .lede{ font-size:19px; color:var(--text-muted-light); }
  .pull{ border-right:3px solid var(--clarity); padding-right:20px; margin:32px 0; font-family:'Noto Kufi Arabic',sans-serif; font-weight:700; font-size:20px; line-height:1.7; max-width:34ch; }
  ul.plain{ margin-top:10px; display:flex; flex-direction:column; gap:14px; padding-right:20px; }
  ul.plain li{ font-size:16.5px; color:var(--text-on-light); }

  .cta-box{
    margin:52px 0; background:var(--ink); border-radius:20px; padding:38px 34px; text-align:center;
    background:radial-gradient(140% 140% at 50% 0%, var(--ink-soft), var(--ink));
  }
  .cta-box h3{ color:var(--fog); font-size:21px; margin-bottom:10px; }
  .cta-box p{ color:var(--text-muted-dark); font-size:14.5px; max-width:44ch; margin:0 auto 22px; }
  .btn-primary{ background:var(--clarity); color:var(--ink); font-weight:700; font-size:15px; padding:14px 28px; border-radius:100px; display:inline-block; text-decoration:none; }

  .disclaimer{ background:#fff; border:1px solid var(--fog-dim); border-radius:var(--radius); padding:20px 24px; font-size:13.5px; color:var(--text-muted-light); margin-top:44px; }

  .related{ margin-top:56px; }
  .related h3{ font-size:15px; color:var(--text-muted-light); margin-bottom:16px; }
  .related a{ display:block; text-decoration:none; color:var(--text-on-light); font-weight:600; font-size:15px; padding:14px 0; border-bottom:1px solid var(--fog-dim); }

  footer{ background:var(--ink); color:var(--text-muted-dark); padding:44px 0 28px; text-align:center; font-size:12.5px; margin-top:60px; }
  footer .brand{ display:block; margin-bottom:10px; font-size:18px; }
  footer a{ text-decoration:none; }
  article img{ display:block; width:100%; height:auto; max-height:460px; object-fit:cover; border-radius:var(--radius); margin:30px 0; }
  article h3{ font-family:'Noto Kufi Arabic', sans-serif; font-size:17.5px; margin:26px 0 8px; line-height:1.8; }
  article blockquote{ border-right:3px solid var(--clarity); padding-right:20px; margin:32px 0; font-family:'Noto Kufi Arabic',sans-serif; font-weight:700; font-size:19px; line-height:1.8; max-width:40ch; }
  article p a{ color:var(--plum); }`;

function esc(str) {
  return (str || '').replace(/"/g, '&quot;');
}

// عنوان مقال ثابت (غير موجود بقاعدة البيانات) يُقرأ من صفحته نفسها
function staticTitle(slug) {
  try {
    const html = fs.readFileSync(path.join(process.cwd(), slug, 'index.html'), 'utf-8');
    const m = html.match(/<title>([^<]*)<\/title>/);
    return m ? m[1].replace(/\s*—\s*بوضوح\s*$/, '') : null;
  } catch {
    return null;
  }
}

const stripTags = str => (str || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

// بيانات منظّمة (schema.org) لمحركات البحث
function jsonLd(article, url) {
  const org = { '@type': 'Organization', name: 'بوضوح', url: `${SITE_URL}/` };
  const graph = [
    {
      '@type': 'Article',
      headline: article.title,
      description: article.meta_description,
      image: [article.hero_image_url],
      inLanguage: 'ar',
      datePublished: article.created_at,
      dateModified: article.updated_at || article.created_at,
      author: org,
      publisher: org,
      articleSection: article.tag_label,
      mainEntityOfPage: url
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'المدونة', item: `${SITE_URL}/blog/` },
        { '@type': 'ListItem', position: 3, name: article.title, item: url }
      ]
    }
  ];
  const faqPart = (article.body_html || '').split(/<h2[^>]*>\s*أسئلة شائعة\s*<\/h2>/)[1];
  if (faqPart) {
    const faq = [...faqPart.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/g)]
      .map(m => ({ '@type': 'Question', name: stripTags(m[1]), acceptedAnswer: { '@type': 'Answer', text: stripTags(m[2]) } }));
    if (faq.length) graph.push({ '@type': 'FAQPage', mainEntity: faq });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

function renderArticle(article, titleBySlug) {
  const url = `${SITE_URL}/${article.slug}/`;

  const relatedLinks = [article.related_slug_1, article.related_slug_2]
    .filter(Boolean)
    .map(slug => `        <a href="/${slug}/">${titleBySlug[slug] || staticTitle(slug) || slug}</a>`)
    .join('\n');

  const ctaBlock = article.cta_title ? `
      <div class="cta-box">
        <h3>${article.cta_title}</h3>
        <p>${article.cta_desc || ''}</p>
        <a href="${article.cta_link || '/match/'}" class="btn-primary">${article.cta_label || 'احجز استشارتك الأولى'}</a>
      </div>` : '';

  const pullBlock = article.pull_quote ? `\n      <div class="pull">${article.pull_quote}</div>\n` : '';

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${article.title} — بوضوح</title>
<meta name="description" content="${esc(article.meta_description)}">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(article.title)} — بوضوح">
<meta property="og:description" content="${esc(article.meta_description)}">
<meta property="og:image" content="${article.hero_image_url}">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="بوضوح">
<meta property="og:locale" content="ar_AR">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(article.title)} — بوضوح">
<meta name="twitter:description" content="${esc(article.meta_description)}">
<meta name="twitter:image" content="${article.hero_image_url}">
<link rel="canonical" href="${url}">
<meta property="article:published_time" content="${article.created_at || ''}">
<meta property="article:section" content="${esc(article.tag_label)}">
<script type="application/ld+json">${jsonLd(article, url)}</script>

<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Noto+Kufi+Arabic:wght@500;700;900&family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<style>
${CSS}
</style>
</head>
<body>

<site-nav active="blog"></site-nav>

<header class="article-hero">
  <img src="${article.hero_image_url}" alt="${esc(article.hero_image_alt)}" fetchpriority="high">
  <div class="hero-overlay">
    <div class="wrap">
      <span class="tag">${article.tag_label}</span>
      <h1>${article.title}</h1>
      <p class="article-meta">قراءة ${article.read_time} · فريق بوضوح</p>
    </div>
  </div>
</header>

<main>
  <div class="wrap">
    <article>
      <p class="lede">${article.lede}</p>

${article.body_html}
${pullBlock}${ctaBlock}

      <div class="disclaimer">هذا المقال محتوى توعوي عام، وليس بديلاً عن استشارة أو تشخيص مع مختص نفسي مرخّص.</div>

      <div class="related">
        <h3>مقالات ذات صلة</h3>
${relatedLinks}
      </div>
    </article>
  </div>
</main>

<site-footer></site-footer>

<app-bottom-nav active="blog"></app-bottom-nav>
<script>
  document.write('<scr' + 'ipt src="/components.js?v=' + Date.now() + '"></scr' + 'ipt>');
</script>
</body>
</html>
`;
}

const MANIFEST_PATH = path.join(__dirname, '.generated-articles.json');

function readManifest() {
  try {
    return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf-8'));
  } catch {
    return [];
  }
}

async function main() {
  const { data: articles, error } = await supabase
    .from('articles')
    .select('*')
    .eq('is_published', true)
    .order('sort_order', { ascending: true });

  if (error) {
    console.error('تعذّر جلب المقالات من Supabase:', error);
    process.exit(1);
  }

  console.log(`تم جلب ${articles.length} مقال منشور من قاعدة البيانات.`);

  const titleBySlug = {};
  articles.forEach(a => { titleBySlug[a.slug] = a.title; });

  let written = 0;
  for (const article of articles) {
    const dir = path.join(process.cwd(), article.slug);
    fs.mkdirSync(dir, { recursive: true });
    const html = renderArticle(article, titleBySlug);
    fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf-8');
    written++;
  }

  console.log(`تم توليد ${written} ملف مقال بنجاح.`);

  // خريطة موقع خاصة بمقالات قاعدة البيانات (اسمها يبدأ بـ article- ليلتقطها git add بالـ workflow)
  const urls = articles.map(a => `  <url>\n    <loc>${SITE_URL}/${a.slug}/</loc>\n    <lastmod>${String(a.updated_at || a.created_at || '').slice(0, 10)}</lastmod>\n  </url>`).join('\n');
  fs.writeFileSync(path.join(process.cwd(), 'article-sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, 'utf-8');

  // نحذف مجلد أي مقال كنا ولّدناه بتشغيل سابق وما عاد موجوداً أو منشوراً الآن —
  // بدون هذا، حذف مقال من لوحة التحكم ما كان يحذف ملفه الثابت أبداً.
  const newSlugs = articles.map(a => a.slug);
  const oldSlugs = readManifest();
  let removed = 0;
  for (const slug of oldSlugs) {
    if (!newSlugs.includes(slug)) {
      fs.rmSync(path.join(process.cwd(), slug), { recursive: true, force: true });
      removed++;
    }
  }
  if (removed) console.log(`تم حذف ${removed} مجلد مقال لم يعد منشوراً.`);

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(newSlugs, null, 2), 'utf-8');
}

main();
