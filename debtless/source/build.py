import base64,os,json,zipfile,hashlib
b=lambda p:base64.b64encode(open(p,'rb').read()).decode()
fam=b('polices/familjen-grotesk-latin-wght-normal.woff2')
han=b('polices/hanken-grotesk-latin-wght-normal.woff2')
font=f"@font-face{{font-family:Familjen;src:url(data:font/woff2;base64,{fam}) format('woff2');font-weight:400 700;font-display:swap}}@font-face{{font-family:Hanken;src:url(data:font/woff2;base64,{han}) format('woff2');font-weight:100 900;font-display:swap}}"
r=lambda p:open(p).read()
import subprocess
JS=subprocess.run(['npx','esbuild','--target=es2018','--charset=utf8','--minify-whitespace','--minify-syntax'],input=''.join(r('src/'+f+'.js') for f in ('eco','vie','evts','dessin','gens','monde','son','jeux','app')),capture_output=True,text=True,check=True).stdout
def page(extra):
  return f'''<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Debtless</title>
<meta name="claude:search" content="Jeu mobile de finance et de stratégie en français. Simulation de vie dans une ville africaine fictive et animée : on part endetté, on travaille, on négocie, on fonde des entreprises et une famille dans une économie qui change à chaque partie. Six chapitres, aucune fin écrite. Illustration 2D, jour et nuit, mini-jeux. Simulation de vie, gestion de budget.">
<meta name="theme-color" content="#121618">{extra}<style>{r('src/style.css')}</style></head><body><div id="app"><div id="attente"><b>Debtless</b>Le jeu se charge…</div></div><script>{r('src/secours.js')}</script><script>{JS}</script><style>{font}</style></body></html>'''
open('dist/artifact.html','w').write(page(''))
os.makedirs('dist/pwa',exist_ok=True)
pw=page('<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">')
open('dist/pwa/index.html','w').write(pw)
json.dump({"name":"Debtless","short_name":"Debtless","lang":"fr","start_url":"./","scope":"./","display":"standalone","orientation":"portrait","background_color":"#121618","theme_color":"#121618","icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png","purpose":"any"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]},open('dist/pwa/manifest.webmanifest','w'),ensure_ascii=False,indent=1)
v=hashlib.md5(pw.encode()).hexdigest()[:8]
open('dist/pwa/sw.js','w').write(f'''const C='debtless-{v}',F=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('debtless-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{{const q=e.request;if(q.method!=='GET'||new URL(q.url).origin!==location.origin)return;
const garde=n=>{{if(n.ok){{const x=n.clone();caches.open(C).then(c=>c.put(q.mode==='navigate'?'./':q,x))}}return n}},copie=()=>caches.open(C).then(c=>c.match(q.mode==='navigate'?'./':q,{{ignoreSearch:true}}));
if(q.mode==='navigate')e.respondWith(new Promise(ok=>{{const t=setTimeout(()=>copie().then(r=>r&&ok(r)),3000);fetch(q,{{cache:'no-cache'}}).then(n=>{{clearTimeout(t);ok(garde(n))}}).catch(()=>{{clearTimeout(t);copie().then(r=>ok(r||Response.error()))}})}}));
else e.respondWith(copie().then(r=>r||fetch(q).then(garde)))}});
''')
print(len(pw)//1024,'Ko')
