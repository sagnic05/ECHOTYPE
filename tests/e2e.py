"""Browser tests. Run: pip install playwright && playwright install chromium && python3 tests/e2e.py"""
import functools, http.server, json, pathlib, tempfile, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(tempfile.mkdtemp(prefix='echotype-'))
fails, errors, passed = [], [], 0


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(name, condition, extra=''):
    global passed
    if condition:
        passed += 1
    else:
        fails.append(name)
        print('FAIL', name, extra)


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/index.html'


def watch(page):
    page.on('console', lambda m: m.type in ('error', 'warning') and errors.append(m.text))
    page.on('pageerror', lambda e: errors.append(str(e)))


with sync_playwright() as p:
    browser = p.chromium.launch()
    context = browser.new_context(viewport={'width': 1280, 'height': 900}, accept_downloads=True)
    pg = context.new_page()
    watch(pg)
    pg.goto(url)
    text = lambda: pg.text_content('#targetText')
    t = lambda s: pg.text_content(s)
    hidden = lambda s: pg.locator(s).is_hidden()
    data = lambda: pg.evaluate("JSON.parse(localStorage.getItem('echotype.v2'))")
    nav = lambda v: pg.click(f'.tab[data-view={v}]')
    mode = lambda m: (nav('studio'), pg.click(f'[data-mode={m}]'))

    def finish(delay=25):
        pg.keyboard.type(text(), delay=delay)
        pg.wait_for_selector('#results', state='visible')

    # Calculations with a controlled clock
    clocked = browser.new_page()
    watch(clocked)
    clocked.clock.install()
    clocked.goto(url)
    clocked.click('[data-mode=t15]')
    clocked.keyboard.type(clocked.text_content('#targetText')[:50])
    clocked.click('#pauseBtn')
    frozen = clocked.text_content('#liveTime')
    clocked.clock.run_for(8000)
    check('pause freezes timer', clocked.text_content('#liveTime') == frozen)
    clocked.click('#resumeOverlay')
    clocked.clock.run_for(16000)
    check('timed test completes', clocked.locator('#results').is_visible())
    clocked.clock.run_for(1500)
    check('50 correct characters in 15s is 40 WPM', clocked.text_content('#rWpm') == '40', clocked.text_content('#rWpm'))
    check('raw equals WPM with no errors', clocked.text_content('#rRaw') == '40')
    check('time taken', clocked.text_content('#rTime') == '15.0s')
    clocked.evaluate('localStorage.clear()')
    clocked.close()

    # Accuracy, backspace, shortcuts, paste, focus loss
    pg.click('[data-mode=t30]')
    first = text()
    pg.keyboard.type('#')
    pg.keyboard.press('Backspace')
    pg.keyboard.type(first[:9])
    check('accuracy counts fixed errors', t('#liveAcc') == '90%', t('#liveAcc'))
    pg.keyboard.press('Tab')
    pg.keyboard.press('Enter')
    check('tab+enter restarts', t('#liveCorrect') == '0' and text() != first)
    pg.keyboard.press('Control+Enter')
    pg.wait_for_timeout(1300)
    check('ctrl+enter starts', int(t('#liveTime')) < 30)
    pg.keyboard.press('Alt+p')
    check('alt+p pauses', t('#pauseBtn') == 'Resume')
    pg.keyboard.press('Alt+p')
    check('alt+p resumes', t('#pauseBtn') == 'Pause')
    pg.keyboard.press('Control+Enter')
    check('ctrl+enter restarts', t('#liveTime') == '30')
    check('paste blocked', pg.evaluate("!document.getElementById('input').dispatchEvent(new ClipboardEvent('paste', {cancelable: true}))"))
    pg.keyboard.type(text()[:3])
    pg.evaluate("document.getElementById('input').blur()")
    check('focus loss pauses', t('#pauseBtn') == 'Resume')
    pg.click('#restartBtn')
    check('restart button', t('#liveCorrect') == '0')

    # Keyboard guide
    check('expected key lit', pg.locator('#keyboard .key.next').count() >= 1)
    pg.evaluate("""() => { window.flashes = new Set(); new MutationObserver((list) => list.forEach((m) => ['hit', 'miss'].forEach((c) => m.target.classList.contains(c) && flashes.add(c))))
        .observe(document.getElementById('keyboard'), { subtree: true, attributeFilter: ['class'] }); }""")
    pg.keyboard.type(text()[0])
    pg.keyboard.type('#')
    seen = pg.evaluate('[...flashes].sort()')
    check('correct and wrong keys flash', seen == ['hit', 'miss'], seen)
    pg.keyboard.press('Alt+k')
    check('alt+k hides keyboard', hidden('#keyboardWrap'))
    pg.click('#keyboardBtn')
    check('keyboard button shows it', not hidden('#keyboardWrap'))
    pg.keyboard.press('Alt+f')
    check('focus mode', hidden('.masthead') and not hidden('#exitFocus'))
    pg.keyboard.press('Escape')
    check('escape exits focus', not hidden('.masthead'))
    pg.click('#focusBtn')
    pg.click('#exitFocus')
    check('exit focus button', not hidden('.masthead'))

    check('highlighted key stays a normal key', pg.evaluate("getComputedStyle(document.querySelector('#keyboard .key.next')).display") == 'grid')
    for number, view in (('2', 'practice'), ('3', 'stats'), ('4', 'progress'), ('5', 'settings'), ('1', 'studio')):
        pg.keyboard.press(f'Alt+{number}')
        check(f'alt+{number} opens {view}', not hidden(f'#{view}'))

    # Every timed and word mode sets up correctly
    for m, seconds in (('t15', '15'), ('t30', '30'), ('t60', '60'), ('t120', '120'), ('endurance', '300')):
        mode(m)
        check(f'{m} duration', t('#liveTime') == seconds)
    for source in ('words', 'passages'):
        pg.click(f'[data-source={source}]')
        for m, n in (('w25', 25), ('w50', 50), ('w100', 100), ('sprint', 10), ('accuracy', 40)):
            mode(m)
            check(f'{m} {source} word count', len(text().split()) == n, len(text().split()))
    pg.click('[data-source=words]')

    # Each completable mode, run to the results screen
    for m in ('w25', 'quote', 'sprint', 'adaptive', 'daily'):
        mode(m)
        finish()
        check(f'{m} completes', not hidden('#results'))
        check(f'{m} saved', data()['sessions'][0]['mode'] == m)
    check('daily marked complete', 'complete' in t('#dailyNote'))
    check('adaptive level rose', data()['level'] == 3, data()['level'])
    d = data()
    check('xp earned', d['totals']['xp'] > 100)
    check('achievements unlocked', 'first' in d['achievements'] and 'daily' in d['achievements'])
    check('comparison text', 'Finish this mode again' in t('#compare'))
    pg.click('#retryBtn')
    daily_text = text()
    finish()
    check('comparison after repeat', 'previous run' in t('#compare'))
    mode('daily')
    check('daily text stable', text() == daily_text)

    # Accuracy mode holds on a wrong key
    mode('accuracy')
    pg.keyboard.type('#')
    check('accuracy mode does not advance', t('#liveCorrect') == '0' and t('#liveWrong') == '1')

    # Timed mode to completion (real time)
    mode('t15')
    start = text()
    for i in range(0, 150, 10):
        pg.keyboard.type(text()[i:i + 10], delay=20)
        pg.wait_for_timeout(850)
    pg.wait_for_selector('#results', state='visible', timeout=20000)
    check('real 15s test', t('#rTime') == '15.0s')
    check('consistency reported', t('#rCons').endswith('%'), t('#rCons'))
    pg.wait_for_timeout(1000)
    pg.screenshot(path=OUT / 'results.png', full_page=True)
    pg.click('#nextBtn')
    check('recommended practice starts', not hidden('#studio'))

    # Practice studio
    nav('practice')
    check('practice heading focused', pg.evaluate('document.activeElement.id') == 'practiceTitle')
    pg.screenshot(path=OUT / 'practice.png', full_page=True)
    for level in (1, 3):
        nav('practice')
        pg.click(f'[data-difficulty="{level}"]')
        for drill in ('weak', 'common', 'code', 'numbers', 'capitals', 'punctuation'):
            nav('practice')
            pg.click(f'#drills [data-start=drill-{drill}]')
            check(f'drill {drill} {level} starts', not hidden('#studio') and len(text()) > 20)
    nav('practice')
    pg.click('#drills [data-start=drill-common]')
    finish()
    check('drill saved', data()['sessions'][0]['mode'] == 'drill-common')
    nav('practice')
    pg.click('#recommendations [data-start] >> nth=0')
    check('recommendation card starts', not hidden('#studio'))

    # Custom passage
    mode('custom')
    pg.fill('#customText', 'short')
    pg.click('#useCustom')
    check('custom validation', pg.locator('#customDialog').is_visible())
    pg.fill('#customText', 'Hello, \u201cworld\u201d \u2014 it\u2019s\n\n<b>fine</b>.')
    pg.click('#useCustom')
    pg.wait_for_timeout(300)
    check('custom normalised', text() == 'Hello, "world" - it\'s <b>fine</b>.', text())
    finish()
    check('custom completes without record', 'custom' not in data()['records'])

    # Analytics, progress, persistence
    pg.reload()
    count = data()['totals']['tests']
    nav('stats')
    check('persisted after reload', t('#sTests') == str(count), (t('#sTests'), count))
    for chart in ('wpmChart', 'accChart', 'consChart', 'compareChart', 'activity'):
        check(f'{chart} drawn', pg.locator(f'#{chart} :is(path, rect)').count() > 0)
    check('records listed per mode', pg.locator('#records tr').count() >= 6)
    check('heatmap rendered', pg.locator('#heatKeyboard .key').count() > 40)
    pg.select_option('#chartMode', 'w25')
    pg.wait_for_timeout(1500)
    pg.screenshot(path=OUT / 'analytics.png', full_page=True)
    nav('progress')
    check('daily status', 'Completed' in t('#dailyStatus'))
    check('badges shown', pg.locator('.badge-card.got').count() >= 2)
    pg.wait_for_timeout(700)
    pg.screenshot(path=OUT / 'progress.png', full_page=True)

    # Settings persist
    nav('settings')
    for name, value in (('fontSize', 'xl'), ('font', 'mono'), ('caret', 'block'), ('motion', 'reduce'), ('layout', 'dvorak')):
        pg.select_option(f'[data-setting={name}]', value)
    pg.screenshot(path=OUT / 'settings.png', full_page=True)
    pg.reload()
    html = pg.evaluate('({...document.documentElement.dataset, c: document.documentElement.className})')
    check('settings persist', html == {'size': 'xl', 'font': 'mono', 'caret': 'block', 'c': 'reduce-motion'}, html)
    check('reduced motion setting stops animation', pg.evaluate("getComputedStyle(document.querySelector('.ambient')).animationName") == 'none')
    check('dvorak guide', pg.locator('#keyboard .row').nth(2).text_content().startswith('aoeu'))
    pg.keyboard.type(text()[:40])
    check('caret inside window', pg.evaluate("(() => { const c = caret.getBoundingClientRect(), w = textWindow.getBoundingClientRect(); return c.top >= w.top - 2 && c.bottom <= w.bottom + 2 })()"))
    pg.screenshot(path=OUT / 'xl-mono.png')

    # Export, reset, import
    nav('settings')
    with pg.expect_download() as download:
        pg.click('#exportBtn')
    backup = OUT / 'backup.json'
    download.value.save_as(backup)
    before = json.loads(backup.read_text())['data']['totals']
    pg.click('#resetBtn')
    pg.click('#confirmDialog button[value=cancel]')
    pg.wait_for_timeout(200)
    check('cancel keeps data', data()['totals']['tests'] == before['tests'])
    pg.click('#resetBtn')
    pg.click('#confirmDialog button[value=clear]')
    pg.wait_for_timeout(200)
    check('reset clears', data()['totals']['tests'] == 0)
    bad = OUT / 'bad.json'
    bad.write_text('{"nope": 1}')
    pg.set_input_files('#importFile', str(bad))
    pg.wait_for_timeout(200)
    check('bad import rejected', 'not an ECHOTYPE' in t('#dataNote'))
    pg.set_input_files('#importFile', str(backup))
    pg.wait_for_selector('#importDialog[open]')
    pg.click('#importDialog button[value=import]')
    pg.wait_for_timeout(300)
    check('import restores', data()['totals'] == before)

    # Version 1 migration in a fresh profile
    old = browser.new_page()
    watch(old)
    old.goto(url)
    old.evaluate("""() => { localStorage.clear(); localStorage.setItem('echotype.v1', JSON.stringify({history:[{mode:'t30',wpm:44,accuracy:97,seconds:30,date:Date.now()}],
        records:{t30:{mode:'t30',wpm:44,accuracy:97,seconds:30,date:Date.now()}},totals:{tests:1,chars:110,scored:1,wpmSum:44,bestAccuracy:97}})); }""")
    old.reload()
    old.click('.tab[data-view=stats]')
    check('v1 history migrated', old.text_content('#sTests') == '1' and old.text_content('#sBest') == '44')
    old.close()

    # Offline reload through the service worker
    pg.evaluate('navigator.serviceWorker.ready.then(() => true)')
    pg.reload()
    context.set_offline(True)
    pg.reload()
    check('works offline after first load', pg.locator('#keyboard .key').count() > 40 and len(text()) > 0)
    context.set_offline(False)

    # system reduced motion
    calm = browser.new_page(reduced_motion='reduce')
    watch(calm)
    calm.goto(url)
    check('system reduced motion', calm.evaluate("getComputedStyle(document.querySelector('.ambient')).animationName") == 'none')
    calm.close()

    # Responsive layouts
    for width, height in ((320, 640), (390, 844), (768, 1024), (1440, 900)):
        small = width < 700
        m = browser.new_page(viewport={'width': width, 'height': height}, has_touch=small, is_mobile=small)
        watch(m)
        m.goto(url)
        over = lambda: m.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
        check(f'{width} studio fits', over() <= 0, over())
        m.wait_for_timeout(1500)
        m.screenshot(path=OUT / f'studio-{width}.png', full_page=True)
        if width == 390:
            check('phone navigation fits one row', m.evaluate("new Set([...document.querySelectorAll('.tab')].map(t => t.offsetTop)).size") == 1)
        m.click('[data-mode=sprint]')
        m.keyboard.type(m.text_content('#targetText'), delay=20)
        m.wait_for_selector('#results', state='visible')
        m.wait_for_timeout(1300)
        check(f'{width} results fits', over() <= 0, over())
        m.screenshot(path=OUT / f'results-{width}.png', full_page=True)
        for view in ('practice', 'stats', 'progress', 'settings'):
            m.click(f'.tab[data-view={view}]')
            m.wait_for_timeout(100)
            check(f'{width} {view} fits', over() <= 0, over())
        m.close()

    browser.close()
server.shutdown()
for e in errors:
    print('CONSOLE', e)
print(f'{passed} passed, {len(fails)} failed, {len(errors)} console messages. Screenshots: {OUT}')
raise SystemExit(1 if fails or errors else 0)
