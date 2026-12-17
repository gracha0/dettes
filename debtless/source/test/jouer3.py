import random,sys,time,json
from playwright.sync_api import sync_playwright
W,H,J,G=[int(x) for x in sys.argv[1:5]]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); er=[];t0=time.time();random.seed(G)
    cx=b.new_context(viewport={'width':W,'height':H}); pg=cx.new_page(); pg.on('pageerror',lambda e:er.append(str(e)[:260]+' '+str(e.stack or '')[-260:]))
    VITE="()=>{const o=window.setTimeout,i=window.setInterval;window.__vite=8;window.setTimeout=(f,m,...a)=>o(f,(m||0)/8,...a)}"
    pg.goto('file:///home/claude/game/dist/artifact.html'); pg.wait_for_timeout(400); pg.evaluate(VITE); pg.click('[data-a=creer]'); pg.wait_for_selector('#nom0'); pg.fill('#nom0','<b>Zo'); pg.locator('[data-a=metier]').nth(G%5).click(); pg.click('[data-a=lancer]')
    n=bl=0; vus=set(); larg=set(); pages=0
    while time.time()-t0<float(sys.argv[5]) and bl<220:
        n+=1; pg.wait_for_timeout(45)
        st=pg.evaluate("()=>{const s=__jeu.etat(),u=__jeu.ui();const c=document.getElementById('carte'),f=document.getElementById('feuille');return s?{j:s.j,p:s.phase,o:__jeu.occupe(),g:!!__jeu.jeu(),r:!!u.res,f:!!f,t:(c?c.innerText:'')+(f?f.innerText:''),e:s.evt&&s.evt.id,ok:isFinite(s.cumul)&&Math.abs(Vie.net(s)-s.depart-s.cumul)<3}:null}")
        if not st: bl+=1; continue
        if st['e']: vus.add(st['e'])
        if not st['ok']: er.append('comptes faux j%d %s'%(st['j'],st['e'])); break
        if any(x in st['t'] for x in('undefined','NaN','null','[object')): er.append('texte '+st['t'][:160]); break
        if n%6==0:
            for x in pg.evaluate("()=>{const a=document.getElementById('app').getBoundingClientRect();return [...document.querySelectorAll('#carte *,#hud *,#feuille *,#nav *')].filter(e=>!e.closest('svg,.acts,.seg,.tete')&&e.getBoundingClientRect().width&&e.getBoundingClientRect().right>a.right+1).map(e=>e.className+e.tagName+':'+e.textContent.slice(0,30)).slice(0,2)}"): larg.add(x)
        if st['j']>=J: break
        if st['g']:
            k=pg.evaluate("()=>__jeu.jeu()&&__jeu.jeu()._etat()")
            if k=='avant': pg.mouse.click(W/2,H/2)
            elif random.random()<.2 and pg.locator('#passer').count():
                try: pg.locator('#passer').click(timeout=500)
                except Exception: pass
            else: pg.mouse.click(random.random()*min(W,480)+(W-min(W,480))/2,H*(.5+random.random()*.4))
            bl=0; continue
        if st['o']: bl+=1; continue
        if n%97==0: pg.reload(); pg.wait_for_selector('[data-a=continuer]'); pg.evaluate(VITE); pg.click('[data-a=continuer]'); bl=0; continue
        if st['f']:
            q=pg.locator('#feuille button:not([disabled]):not([data-a=rejouer]):not([data-a=charger]):not([data-a=son]):not([data-a=copier]):not([data-a=vitfixe]):not([data-a=demission])'); k=q.count(); pages+=1
            try: (q.nth(random.randrange(k)) if random.random()<.75 else pg.locator('#feuille .fermer')).click(timeout=900); bl=0
            except Exception: bl+=1
            continue
        if random.random()<.1:
            try: pg.locator('#nav button').nth(random.randrange(5)).click(timeout=600)
            except Exception: pass
            continue
        sl=pg.locator('#carte input[type=range]')
        if sl.count():
            for r in sl.all():
                if r.is_enabled() and random.random()<.4: r.evaluate("(e,v)=>{e.value=v*e.max;e.dispatchEvent(new Event('input',{bubbles:true}))}",random.choice([.3,.6,1]))
            if '−' in pg.locator('#reste').inner_text(): er.append('reste négatif')
        q=pg.locator('#carte button:not([disabled])'); k=q.count()
        if st['p']=='jour' and not st['r'] and (k==0 or random.random()<.35): q=pg.locator('#lieux button'); k=q.count()
        if not k: bl+=1; continue
        try: q.nth(random.randrange(k)).click(timeout=700); bl=0
        except Exception: bl+=1
    if bl>=220: pg.screenshot(path='shots/bloc.png'); er.append('bloqué '+json.dumps(st,ensure_ascii=False)[:400])
    print('jour',st and st['j'],'tours',n,'pages',pages,'evts',len(vus),round(time.time()-t0),'s\nerreurs',er[:4],'\ndébords',sorted(larg)[:8]); b.close()
