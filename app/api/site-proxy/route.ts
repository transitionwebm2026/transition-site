import type { NextRequest } from 'next/server';
import { SITES } from '@/lib/work';

/**
 * Shows our own client sites inside the Web Development device viewer when they refuse to be framed
 * (X-Frame-Options / frame-ancestors). It fetches the page from the site, drops the framing headers, and serves it
 * from here, so the iframe is same-origin with us.
 *
 * Only the document, its stylesheets, fonts and Next.js data requests come through here. Scripts and images load
 * straight from the site (a <base> tag points relative URLs there); fonts and stylesheets cannot, because fonts need
 * CORS, which these sites do not send. A small script injected first in <head> keeps navigation inside the proxy.
 *
 * Only hosts listed in lib/work.ts (SITES) are served: this must never become an open proxy.
 */

const PATH = '/api/site-proxy';
const PREFIX = `${PATH}?url=`;

const bare = (host: string) => host.toLowerCase().replace(/^www\./, '');
const ALLOWED = new Set(
  Object.values(SITES)
    .flat()
    .map((s) => bare(new URL(s.url).hostname)),
);
const allowed = (u: URL) => u.protocol === 'https:' && ALLOWED.has(bare(u.hostname));

/**
 * Proxy URLs are absolute: inside the framed page a <base> points at the site, so a bare `/api/...` would resolve
 * there instead of here.
 */
const proxied = (self: string, abs: string) => `${self}${PREFIX}${encodeURIComponent(abs)}`;

/** Request headers passed on: content negotiation and the Next.js router's data requests. */
const FORWARD = [
  'accept',
  'accept-language',
  'user-agent',
  'rsc',
  'next-router-state-tree',
  'next-router-prefetch',
  'next-router-segment-prefetch',
  'next-url',
];

/** Response headers never passed back. */
const DROP = new Set([
  'x-frame-options',
  'content-security-policy',
  'content-security-policy-report-only',
  'set-cookie',
  'content-encoding',
  'content-length',
  'transfer-encoding',
  'connection',
  'strict-transport-security',
  'alt-svc',
  'report-to',
  'nel',
  'link',
]);

const FONT = /\.(woff2?|ttf|otf|eot)(\?|#|$)/i;

/** Every url() in a stylesheet made absolute; fonts (and @imported sheets) through the proxy. */
function rewriteCss(css: string, base: string, self: string) {
  const abs = (raw: string) => {
    try {
      return new URL(raw, base).href;
    } catch {
      return null;
    }
  };
  return css
    .replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q: string, raw: string) => {
      if (/^(data:|#)/i.test(raw)) return m;
      const a = abs(raw);
      if (!a) return m;
      const u = new URL(a);
      return `url(${q}${allowed(u) && (FONT.test(u.pathname) || /\.css$/i.test(u.pathname)) ? proxied(self, a) : a}${q})`;
    })
    .replace(/@import\s+(['"])([^'"]+)\1/g, (m, q: string, raw: string) => {
      const a = abs(raw);
      return a && allowed(new URL(a)) ? `@import ${q}${proxied(self, a)}${q}` : m;
    });
}

/**
 * Runs before anything else in the framed page (`page` is the site URL it shows):
 * - the frame's address becomes the page's own path on our origin, so the site's router sees the path it expects
 *   (a path of /api/site-proxy made some sites fail hydration and re-render without our <base>);
 * - the site's data requests (fetch / XHR) go through the proxy; history entries stay on our origin;
 * - a link click or a full navigation inside the site reloads through the proxy; links elsewhere open a new tab;
 * - stylesheets the site adds later are fetched through the proxy (their fonts need it), and the <base> is put back
 *   if the site's framework replaces <head>.
 */
const boot = (page: string, base: string) => `(function(){
var H=location.origin,P=H+${JSON.stringify(PREFIX)},PG=new URL(${JSON.stringify(page)}),T=PG.origin,PATH=${JSON.stringify(PATH)};
var host=function(u){return u.hostname.replace(/^www\./,'');},TH=host(PG);
var rs=history.replaceState,ps=history.pushState;
try{rs.call(history,history.state,'',H+PG.pathname+PG.search+PG.hash);}catch(e){}
function ours(u){return typeof u==='string'&&u.indexOf(PATH)===0;}
function abs(u){try{return new URL(u,document.baseURI);}catch(e){return null;}}
function target(u){if(ours(u))return null;var x=abs(u);if(!x)return null;
if(x.origin===H){if(x.pathname===PATH)return null;x=new URL(x.pathname+x.search+x.hash,T);}
return host(x)===TH?x:null;}
function via(u){var x=target(u);return x?P+encodeURIComponent(x.href):null;}
function local(u){if(ours(u))return H+u;var x=target(u);return x?H+x.pathname+x.search+x.hash:u;}
var f=window.fetch;window.fetch=function(i,o){try{var u=typeof i==='string'?i:i instanceof URL?i.href:i.url;var p=via(u);
if(p){if(typeof i==='string'||i instanceof URL)return f.call(this,p,o);return f.call(this,new Request(p,i),o);}}catch(e){}return f.apply(this,arguments);};
var xo=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u){var a=[].slice.call(arguments);var p=via(u);if(p)a[1]=p;return xo.apply(this,a);};
[['pushState',ps],['replaceState',rs]].forEach(function(k){history[k[0]]=function(s,t,u){
if(u!=null)u=local(String(u));try{return k[1].call(this,s,t,u);}catch(e){try{return k[1].call(this,s,t);}catch(_){}}};});
function go(x){location.href=P+encodeURIComponent(x.href);}
document.addEventListener('click',function(e){if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
var a=e.target&&e.target.closest&&e.target.closest('a[href]');if(!a||(a.target&&a.target!=='_self'))return;
var raw=a.getAttribute('href');if(!raw||raw.charAt(0)==='#'||/^(mailto|tel|whatsapp|sms|javascript):/i.test(raw))return;
var x=target(a.href);e.preventDefault();e.stopPropagation();if(x)go(x);else window.open(a.href,'_blank','noopener');},true);
if(window.navigation)navigation.addEventListener('navigate',function(e){try{if(e.destination.sameDocument||!e.cancelable)return;
var u=new URL(e.destination.url);if(u.origin===H&&u.pathname===PATH)return;var x=target(u.href);if(x){e.preventDefault();go(x);}}catch(_){}});
function fix(n){if(n.tagName!=='LINK')return;var r=(n.rel||'').toLowerCase(),as=(n.getAttribute('as')||'').toLowerCase();
if(r.indexOf('stylesheet')<0&&as!=='font'&&as!=='style')return;var h=n.getAttribute('href');if(!h||h.indexOf(P)===0)return;var p=via(h);if(p)n.setAttribute('href',p);}
function keepBase(){var hd=document.head;if(hd&&!hd.querySelector('base')){var b=document.createElement('base');b.href=${JSON.stringify(base)};hd.insertBefore(b,hd.firstChild);}}
new MutationObserver(function(ms){keepBase();ms.forEach(function(m){m.addedNodes.forEach(function(n){if(n.nodeType===1){fix(n);if(n.querySelectorAll)n.querySelectorAll('link').forEach(fix);}});});}).observe(document.documentElement,{childList:true,subtree:true});
})();`;

function rewriteHtml(html: string, finalUrl: string, self: string) {
  let out = html
    // The page's own CSP (meta form) and <base> would fight ours.
    .replace(/<meta[^>]+http-equiv=["']?content-security-policy["']?[^>]*>/gi, '')
    .replace(/<base\b[^>]*>/gi, '')
    // Inline styles (Next.js can inline its CSS): their fonts too.
    .replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (_, open: string, css: string, close: string) => open + rewriteCss(css, finalUrl, self) + close)
    // Stylesheets, and font / style preloads, through the proxy (their fonts need it).
    .replace(/<link\b[^>]*>/gi, (tag) => {
      const rel = /\brel=["']?([^"'\s>]+)/i.exec(tag)?.[1]?.toLowerCase() ?? '';
      const as = /\bas=["']?([^"'\s>]+)/i.exec(tag)?.[1]?.toLowerCase() ?? '';
      if (!rel.includes('stylesheet') && as !== 'font' && as !== 'style') return tag;
      return tag.replace(/\bhref=(["'])([^"']+)\1/i, (m, q: string, href: string) => {
        try {
          const abs = new URL(href.replace(/&amp;/g, '&'), finalUrl);
          return allowed(abs) ? `href=${q}${proxied(self, abs.href)}${q}` : m;
        } catch {
          return m;
        }
      });
    });
  const head = `<base href="${finalUrl.replace(/"/g, '&quot;')}"><script>${boot(finalUrl, finalUrl)}</script>`;
  out = /<head\b[^>]*>/i.test(out) ? out.replace(/<head\b[^>]*>/i, (m) => m + head) : head + out;
  return out;
}

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get('url');
  let url: URL;
  try {
    url = new URL(raw ?? '');
  } catch {
    return new Response('Bad url', { status: 400 });
  }
  if (!allowed(url)) return new Response('Not allowed', { status: 403 });
  const self = request.nextUrl.origin;

  const headers = new Headers();
  for (const h of FORWARD) {
    const v = request.headers.get(h);
    if (v) headers.set(h, v);
  }
  const isData = request.headers.has('rsc');

  let res: Response;
  try {
    res = await fetch(url, { headers, redirect: 'follow', cache: 'no-store' });
  } catch {
    return new Response('Upstream unreachable', { status: 502 });
  }
  // A redirect may not leave our own sites.
  const finalUrl = new URL(res.url || url.href);
  if (!allowed(finalUrl)) return new Response('Not allowed', { status: 403 });

  const out = new Headers();
  res.headers.forEach((v, k) => {
    const key = k.toLowerCase();
    // x-middleware-* from a Next.js upstream would be read as a rewrite of this route.
    if (!DROP.has(key) && !/^x-(middleware|nextjs|vercel)/.test(key)) out.set(k, v);
  });
  out.set('Vary', 'rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, accept');
  out.set('X-Robots-Tag', 'noindex');
  const type = res.headers.get('content-type') ?? '';
  if (isData) out.set('Cache-Control', 'private, no-store');

  if (type.includes('text/html') && !isData) {
    const html = rewriteHtml(await res.text(), finalUrl.href, self);
    out.set('Cache-Control', 'public, max-age=0, s-maxage=600, stale-while-revalidate=86400');
    return new Response(html, { status: res.status, headers: out });
  }
  if (type.includes('text/css')) {
    const css = rewriteCss(await res.text(), finalUrl.href, self);
    return new Response(css, { status: res.status, headers: out });
  }
  return new Response(res.body, { status: res.status, headers: out });
}
