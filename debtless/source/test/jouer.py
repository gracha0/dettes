import random,sys,time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); er=[];vus=set();jx={};deb=set(); t0=time.time()
    for g,(w,h) in enumerate([tuple(map(int,a.split('x'))) for a in sys.argv[1:]]):
        random.seed(g+w); cx=b.new_context(viewport={'width':w,'height':h}); pg=cx.new_page(); pg.on('pageerror',lambda e:er.append(str(e)[:300]))
        pg.goto('file:///home/claude/game/dist/artifact.html'); pg.wait_for_timeout(500)
        # le temps du monde va 6x plus vite pour le test
        pg.evaluate("()=>{const o=window.setTimeout;window.__vite=6;window.setTimeout=(f,m,...a)=>o(f,(m||0)/6,...a)}")
        pg.click('[data-a=creer]'); pg.wait_for_selector('#nom0'); pg.fill('#nom0','<b>Zo'); pg.locator('[data-a=look]').nth(g%3).click(); pg.click('[data-a=lancer]'); n=0; bl=0; fin=False
        while n<700 and not fin:
            n+=1; pg.wait_for_timeout(60)
            st=pg.evaluate("()=>{const s=__jeu.etat(),u=__jeu.ui(),c=document.getElementById('carte');return s?{j:s.jour,p:s.phase,e:s.evt,f:s.fini,b:!!u.bilan,r:!!u.res,o:__jeu.occupe(),g:!!__jeu.jeu(),n:!!s.nego,t:c?c.innerText:''}:null}")
            if not st: continue
            if any(x in st['t'] for x in('undefined','NaN','null')): er.append('texte '+st['t'][:80])
            o=pg.evaluate("()=>{const a=document.getElementById('app').getBoundingClientRect();return [...document.querySelectorAll('#carte *,#hud *')].filter(e=>!e.closest('svg')&&!e.closest('.acts')&&(e.getBoundingClientRect().right>a.right+1||e.scrollWidth>e.clientWidth+2&&e.clientWidth&&getComputedStyle(e).overflow==='visible'&&getComputedStyle(e).display!=='inline'&&!e.closest('.tete,.rondb,i'))).map(e=>e.className+e.tagName+':'+e.textContent.slice(0,24)).slice(0,2)}")
            for x in o: deb.add((w,x))
            if st['f'] and not st['b']: pg.wait_for_timeout(300); pg.screenshot(path=f'shots/fin{g}.png'); fin=True; break
            if st['p'].startswith('evt') and st['t'] and not st['r'] and st['e'] not in vus: vus.add(st['e']); pg.wait_for_timeout(350); pg.screenshot(path=f"shots/e_{st['e']}.png")
            if st['g']:
                k=pg.evaluate("()=>document.querySelector('#passer')&&__jeu.jeu()._etat()"); 
                if k=='avant': pg.mouse.click(w/2,h/2)
                else:
                    if random.random()<.1: pg.locator('#passer').click(timeout=2000) if pg.locator('#passer').count() else None
                    else: pg.mouse.click(random.random()*min(w,500)+(w-min(w,500))/2,h*(.55+random.random()*.4)); pg.wait_for_timeout(120)
                bl=0; continue
            if st['o']: bl+=1; 
            else:
                sl=pg.locator('#carte input[type=range]')
                if sl.count() and random.random()<.85:
                    for r in sl.all():
                        if r.is_enabled() and random.random()<.7: r.evaluate("(e,v)=>{e.value=v*e.max;e.dispatchEvent(new Event('input',{bubbles:true}))}",random.choice([.3,.6,1]))
                    if '−' in pg.locator('#reste').inner_text(): er.append('reste négatif')
                q=pg.locator('#carte button:not([disabled])'); k=q.count()
                if st['p']=='actions' and not st['r'] and not st['n'] and (k==0 or random.random()<.6): q=pg.locator('#lieux button'); k=q.count()
                if n%41==0: pg.reload(); pg.wait_for_selector('[data-a=continuer]'); pg.evaluate("()=>{const o=window.setTimeout;window.__vite=6;window.setTimeout=(f,m,...a)=>o(f,(m||0)/6,...a)}"); pg.click('[data-a=continuer]'); bl=0; continue
                if k:
                    try: e=q.nth(random.randrange(k)); e.click(timeout=700); bl=0
                    except Exception as x: bl+=1
                else: bl+=1
            if bl>160: er.append(f'bloqué {st}'); pg.screenshot(path=f'shots/bloc{g}.png'); break
        print(g,'tours',n,'fini',fin,round(time.time()-t0)); cx.close()
    print('erreurs',er[:6],len(er),'\ndébords',sorted(deb)[:14],'\névénements',len(vus),sorted(vus)); b.close()
