// GitHub OAuth bridge for Decap CMS. Store OAuth credentials as Worker secrets.
const cookie = (name, value, age) => `${name}=${value}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Lax`;
const readCookie = (request, name) => (request.headers.get('Cookie') || '').split('; ').find(v => v.startsWith(name + '='))?.slice(name.length + 1);
const response = (body, status = 200, headers = {}) => new Response(body, {
  status, headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', ...headers }
});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== 'GET') return response('Method not allowed', 405);
    if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET || !env.CMS_ORIGIN) return response('OAuth is not configured', 503);
    const origin = new URL(env.CMS_ORIGIN).origin;
    if (url.pathname === '/auth') {
      const state = crypto.randomUUID();
      const authorize = new URL('https://github.com/login/oauth/authorize');
      authorize.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
      authorize.searchParams.set('redirect_uri', url.origin + '/callback');
      authorize.searchParams.set('scope', 'repo,user');
      authorize.searchParams.set('state', state);
      return response(null, 302, { Location: authorize.href, 'Set-Cookie': cookie('cms_oauth_state', state, 600) });
    }
    if (url.pathname !== '/callback') return response('Not found', 404);
    const state = url.searchParams.get('state');
    const code = url.searchParams.get('code');
    if (!state || state !== readCookie(request, 'cms_oauth_state') || !code) return response('Invalid or expired login. Please try again.', 400);
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri: url.origin + '/callback' })
    });
    const token = await tokenResponse.json();
    if (!tokenResponse.ok || !token.access_token) return response('GitHub login failed. Please try again.', 502);
    const payload = JSON.stringify('authorization:github:success:' + JSON.stringify({ token: token.access_token, provider: 'github' })).replace(/</g, '\\u003c');
    const target = JSON.stringify(origin).replace(/</g, '\\u003c');
    const html = `<!doctype html><meta charset="utf-8"><title>GitHub login</title><p>Completing login. You can close this window if it does not close automatically.</p><script>
      const target = ${target};
      const message = ${payload};
      function receive(event) {
        if (event.origin !== target || event.source !== window.opener) return;
        window.opener.postMessage(message, target);
        window.close();
      }
      window.addEventListener('message', receive);
      if (window.opener) window.opener.postMessage('authorizing:github', target);
    </script>`;
    return response(html, 200, { 'Content-Type': 'text/html; charset=utf-8', 'Set-Cookie': cookie('cms_oauth_state', '', 0) });
  }
};
