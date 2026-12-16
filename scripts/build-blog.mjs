import { cp, mkdir, readFile, writeFile, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

const root = process.cwd();
const out = path.join(root, 'dist');
const site = (process.env.SITE_URL || 'https://piyustripathi.github.io/creatiobs').replace(/\/$/, '');
const siteUrl = new URL(site);
const basePath = siteUrl.pathname.replace(/\/$/, '');
const staging = siteUrl.hostname.endsWith('.github.io');
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateString = value => value instanceof Date ? value.toISOString().slice(0, 10) : String(value || '').slice(0, 10);
const files = await readdir(root, { withFileTypes: true });
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const entry of files) {
  if ((entry.isFile() && (/\.html$/.test(entry.name) || ['robots.txt','sitemap.xml','CNAME'].includes(entry.name))) ||
      (entry.isDirectory() && ['assets','css','js','blog','admin'].includes(entry.name))) {
    await cp(path.join(root, entry.name), path.join(out, entry.name), { recursive: true });
  }
}
let listing = await readFile(path.join(out, 'blog.html'), 'utf8');
let sitemap = await readFile(path.join(out, 'sitemap.xml'), 'utf8');
const cards = [];
const urls = [];
for (const filename of (await readdir('content/articles')).filter(f => f.endsWith('.md'))) {
  const slug = filename.slice(0, -3);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Invalid article filename: ' + filename);
  const target = path.join(out, 'blog', slug + '.html');
  if (await readFile(target, 'utf8').then(() => true, () => false)) throw new Error('Article URL already exists: ' + slug);
  const { data: d, content } = matter(await readFile(path.join('content/articles', filename), 'utf8'));
  for (const key of ['title','description','heading','category','author','date']) {
    if (!d[key]) throw new Error(filename + ': missing ' + key);
  }
  const date = dateString(d.date), updated = dateString(d.updated || d.date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{4}-\d{2}-\d{2}$/.test(updated)) throw new Error(filename + ': invalid date');
  const url = site + '/blog/' + slug + '.html';
  const body = sanitizeHtml(marked.parse(content), {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img','h1','h2','h3','figure','figcaption']),
    allowedAttributes: { a: ['href','title'], img: ['src','alt','title'], '*': [] },
    allowedSchemes: ['http','https','mailto']
  }).replace(/(src|href)="\/(?!\/)/g, '$1="../');
  const imagePath = String(d.image || '');
  const uploadPath = basePath && imagePath.startsWith(basePath + '/') ? imagePath.slice(basePath.length) : imagePath;
  const image = /^\/assets\/images\/blog-uploads\/[a-zA-Z0-9_./%-]+$/.test(uploadPath) && !uploadPath.includes('..') ? '..' + uploadPath : '';
  const imageHtml = image ? `<img class="article-cover" src="${escape(image)}" alt="${escape(d.image_alt || d.heading)}">` : '';
  const schema = JSON.stringify({'@context':'https://schema.org','@type':'Article',headline:d.heading,description:d.description,author:{'@type':'Person',name:d.author},datePublished:date,dateModified:updated,mainEntityOfPage:url}).replace(/</g,'\\u003c');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="index, follow"><title>${escape(d.title)} | Creatiobs Journal</title><meta name="description" content="${escape(d.description)}"><link rel="canonical" href="${url}"><link rel="stylesheet" href="../css/style.css"><script type="application/ld+json">${schema}</script></head><body>
  <header class="site-header"><div class="container nav-wrap"><a class="brand" href="../index.html"><img class="brand-logo" src="../assets/images/creatiobs-logo.svg" alt="Creatiobs Academy"></a><nav class="main-nav" aria-label="Main navigation"><a href="../courses.html">Courses</a><a href="../blog.html">Journal</a><a href="../contact.html">Contact</a></nav></div></header>
  <main><nav class="breadcrumb container" aria-label="Breadcrumb"><a href="../index.html">Home</a><span>/</span><a href="../blog.html">Journal</a></nav><article class="article-page section-light"><div class="container article-layout"><div class="article-main"><span class="section-kicker">${escape(d.category)}</span><h1>${escape(d.heading)}</h1><p class="article-meta">By ${escape(d.author)} / Published ${date} / Updated ${updated}</p>${imageHtml}${body}</div><aside class="article-sidebar"><h2>Journal</h2><a class="sidebar-link" href="../blog.html">All articles</a><a class="sidebar-link" href="../contact.html#demo-form">Admission Enquiry</a></aside></div></article></main><footer class="site-footer"><div class="container footer-bottom"><span>Creatiobs Creative Academy</span><a href="../blog.html">Back to Journal</a></div></footer></body></html>`;
  await writeFile(target, html);
  const cardImage = image ? `<img class="blog-image" src="${escape(uploadPath.slice(1))}" alt="${escape(d.image_alt || d.heading)}">` : `<div class="blog-image">${escape(d.category)}</div>`;
  cards.push({date, html:`<article class="blog-card" data-category="${escape(d.category)}"><a href="blog/${slug}.html">${cardImage}<span>${escape(d.category)}</span><h2>${escape(d.heading)}</h2><p>${escape(d.description)}</p><small>${escape(d.author)} / ${date}</small></a></article>`});
  urls.push(`  <url><loc>${url}</loc><lastmod>${updated}</lastmod></url>`);
}
cards.sort((a,b) => b.date.localeCompare(a.date));
listing = listing.replace('<div class="blog-grid" id="blogGrid">', '<div class="blog-grid" id="blogGrid">\n' + cards.map(c => c.html).join('\n'));
await writeFile(path.join(out, 'blog.html'), listing);
await writeFile(path.join(out, 'sitemap.xml'), sitemap.replaceAll('https://creatiobs.com', site).replace('</urlset>', urls.join('\n') + '\n</urlset>'));
await writeFile(path.join(out, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + site + '/sitemap.xml\n');
for (const folder of [out, path.join(out, 'blog')]) {
  for (const name of await readdir(folder)) {
    if (!name.endsWith('.html')) continue;
    const file = path.join(folder, name);
    let html = (await readFile(file, 'utf8')).replaceAll('https://creatiobs.com/', site + '/');
    if (staging) html = html.replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/gi, '').replace(/<head>/i, '<head><meta name="robots" content="noindex, nofollow">');
    await writeFile(file, html);
  }
}
await writeFile(path.join(out, '.nojekyll'), '');
