import { createRemoteJWKSet, jwtVerify, SignJWT } from 'jose';
import { adminPage } from './admin-page.js';

const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const cookie = (name, value, age) => name + '=' + value + '; Path=/; Max-Age=' + age + '; Secure; HttpOnly; SameSite=Lax';
const getCookie = (request, name) => (request.headers.get('Cookie') || '').split('; ').find(v => v.startsWith(name + '='))?.slice(name.length + 1);
const secretKey = env => new TextEncoder().encode(env.SESSION_SECRET);
const approved = (email, env) => typeof email === 'string' && env.ALLOWED_EMAILS.split(',').some(v => v.trim().toLowerCase() === email.toLowerCase());
const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const encode = value => {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
};
const decode = value => new TextDecoder().decode(Uint8Array.from(atob(value.replace(/\s/g, '')), c => c.charCodeAt(0)));
const slugify = value => value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90);
const articlePath = slug => 'content/articles/' + slug + '.md';
const validSlug = s => typeof s === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && s.length <= 90;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.SESSION_SECRET || env.SESSION_SECRET.length < 32 || !env.GITHUB_TOKEN || !env.ALLOWED_EMAILS) return json({ error: 'Admin configuration incomplete' }, 503);
    const redirect = (location, cookies = []) => {
      const headers = new Headers({ Location: location, 'Cache-Control': 'no-store' });
      cookies.forEach(c => headers.append('Set-Cookie', c));
      return new Response(null, { status: 302, headers });
    };
    if (request.method === 'GET' && url.pathname === '/login') {
      const state = crypto.randomUUID();
      const auth = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      for (const [key, value] of Object.entries({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: url.origin + '/callback', response_type: 'code', scope: 'openid email', state, nonce: state, prompt: 'select_account' })) auth.searchParams.set(key, value);
      return redirect(auth.href, [cookie('login_state', state, 600)]);
    }
    if (request.method === 'GET' && url.pathname === '/callback') {
      const state = url.searchParams.get('state'), code = url.searchParams.get('code');
      if (!state || state !== getCookie(request, 'login_state') || !code) return json({ error: 'Invalid login state' }, 400);
      try {
        const res = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: url.origin + '/callback', grant_type: 'authorization_code' }) });
        const result = await res.json();
        if (!res.ok || !result.id_token) throw new Error();
        const { payload } = await jwtVerify(result.id_token, googleKeys, { issuer: ['https://accounts.google.com', 'accounts.google.com'], audience: env.GOOGLE_CLIENT_ID, algorithms: ['RS256'] });
        if (payload.nonce !== state || payload.email_verified !== true || !approved(payload.email, env)) return json({ error: 'Email not allowed' }, 403);
        const session = await new SignJWT({ email: payload.email }).setProtectedHeader({ alg: 'HS256' }).setIssuer(url.origin).setAudience('journal-admin').setIssuedAt().setExpirationTime('8h').sign(secretKey(env));
        return redirect('/', [cookie('login_state', '', 0), cookie('admin_session', session, 28800)]);
      } catch { return json({ error: 'Google login failed' }, 403); }
    }
    if (request.method === 'POST' && url.pathname === '/logout') {
      if (request.headers.get('Origin') !== url.origin) return json({ error: 'Invalid origin' }, 403);
      return redirect('/', [cookie('admin_session', '', 0)]);
    }
    try {
      const session = getCookie(request, 'admin_session');
      if (!session) return url.pathname.startsWith('/api/') ? json({ error: 'Sign in required' }, 401) : new Response('<!doctype html><meta name="robots" content="noindex"><title>Journal login</title><h1>Creatiobs Journal Admin</h1><a href="/login">Sign in with Google</a>', { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
      const { payload } = await jwtVerify(session, secretKey(env), { issuer: url.origin, audience: 'journal-admin', algorithms: ['HS256'] });
      if (!approved(payload.email, env)) throw new Error();
    } catch { return json({ error: 'Session expired. Clear the admin cookie and sign in again.' }, 403); }
    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/admin' || url.pathname === '/admin/')) {
      return new Response(adminPage, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'" } });
    }
    if (!url.pathname.startsWith('/api/')) return json({ error: 'Not found' }, 404);
    if (request.method !== 'GET' && (request.headers.get('Origin') !== url.origin || !request.headers.get('Content-Type')?.startsWith('application/json'))) return json({ error: 'Invalid request origin' }, 403);
    const repo = env.GITHUB_REPO || 'PiyusTripathi/creatiobs';
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return json({ error: 'Invalid repository configuration' }, 503);
    const api = async (path, method = 'GET', body) => {
      const res = await fetch('https://api.github.com/repos/' + repo + '/contents/' + path, {
        method, headers: { Authorization: 'Bearer ' + env.GITHUB_TOKEN, Accept: 'application/vnd.github+json', 'User-Agent': 'creatiobs-blog-admin', 'Content-Type': 'application/json' },
        ...(body ? { body: JSON.stringify(body) } : {})
      });
      if (!res.ok) throw new Error('GitHub request failed (' + res.status + ')');
      return res.json();
    };
    try {
      if (url.pathname === '/api/articles' && request.method === 'GET') {
        const entries = await api('content/articles?ref=main');
        return json(entries.filter(e => e.name.endsWith('.md')).map(e => ({ slug: e.name.slice(0, -3) })));
      }
      const match = url.pathname.match(/^\/api\/articles\/([a-z0-9-]+)$/);
      if (match && validSlug(match[1]) && request.method === 'GET') {
        const entry = await api(articlePath(match[1]) + '?ref=main');
        return json({ slug: match[1], content: decode(entry.content), sha: entry.sha });
      }
      if (match && validSlug(match[1]) && request.method === 'DELETE') {
        const data = await request.json();
        if (!/^[a-f0-9]{40}$/.test(data.sha || '')) return json({ error: 'Missing revision' }, 400);
        await api(articlePath(match[1]), 'DELETE', { message: 'Delete article ' + match[1], sha: data.sha, branch: 'main' });
        return json({ ok: true });
      }
      if (url.pathname === '/api/articles' && request.method === 'POST') {
        const data = await request.json();
        const slug = data.slug || slugify(String(data.title || ''));
        if (!validSlug(slug) || !['title','description','heading','author','body','date'].every(k => typeof data[k] === 'string' && data[k].trim()) ||
          !['Graphic Design','Video Editing','UI/UX','Career'].includes(data.category) || !/^\d{4}-\d{2}-\d{2}$/.test(data.date) ||
          data.body.length > 100000) return json({ error: 'Check required fields' }, 400);
        if (data.sha && !/^[a-f0-9]{40}$/.test(data.sha)) return json({ error: 'Invalid revision' }, 400);
        let image = '';
        if (data.image) {
          const m = String(data.image).match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
          if (!m || m[2].length > 2800000) return json({ error: 'Use a JPG, PNG or WebP under 2 MB' }, 400);
          const name = slug + '-' + crypto.randomUUID() + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]);
          await api('assets/images/blog-uploads/' + name, 'PUT', { message: 'Upload image ' + name, content: m[2], branch: 'main' });
          image = '/creatiobs/assets/images/blog-uploads/' + name;
        } else if (typeof data.existingImage === 'string' && /^\/creatiobs\/assets\/images\/blog-uploads\/[a-zA-Z0-9_.-]+$/.test(data.existingImage)) image = data.existingImage;
        const fields = { title: data.title.trim(), description: data.description.trim(), heading: data.heading.trim(), category: data.category, author: data.author.trim(), date: data.date };
        if (image) { fields.image = image; fields.image_alt = String(data.imageAlt || data.heading).trim(); }
        const content = '---\n' + Object.entries(fields).map(([k,v]) => k + ': ' + JSON.stringify(v)).join('\n') + '\n---\n' + data.body.trim() + '\n';
        await api(articlePath(slug), 'PUT', { message: 'Publish article ' + slug, content: encode(content), branch: 'main', ...(data.sha ? { sha: data.sha } : {}) });
        return json({ ok: true, slug });
      }
      return json({ error: 'Not found' }, 404);
    } catch (error) { return json({ error: error.message }, 502); }
  }
};
