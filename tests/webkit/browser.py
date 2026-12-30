# A bare WebKit window, the open-source engine behind Safari. browser.py url datadir outdir script.js [width height]
# Needs: apt-get install gir1.2-webkit2-4.1 python3-gi python3-gi-cairo xvfb
import sys, os, json, gi
os.environ.setdefault('WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS', '1')
gi.require_version('Gtk', '3.0'); gi.require_version('WebKit2', '4.1')
from gi.repository import Gtk, WebKit2, GLib
url, data, out, script = sys.argv[1:5]; w, h = (int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else (393, 852)
os.makedirs(out, exist_ok=True)
ctx = WebKit2.WebContext.new_with_website_data_manager(WebKit2.WebsiteDataManager(base_data_directory=data, base_cache_directory=f'{data}/cache'))
m = WebKit2.UserContentManager(); view = WebKit2.WebView(web_context=ctx, user_content_manager=m)
s = view.get_settings(); s.set_enable_write_console_messages_to_stdout(True)
s.set_user_agent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
win = Gtk.Window(); win.set_default_size(w, h); win.add(view); win.show_all()
run = lambda js: view.evaluate_javascript(js, -1, None, None, None, None)
def heard(_, r):
    msg = json.loads(r.get_js_value().to_string())
    if msg['do'] == 'snap':
        def done(v, res): v.get_snapshot_finish(res).write_to_png(f"{out}/{msg['name']}.png"); run('window.__go && window.__go()')
        view.get_snapshot(WebKit2.SnapshotRegion.VISIBLE, WebKit2.SnapshotOptions.NONE, None, done)
    else:
        print(msg['text'], flush=True)
        if msg['do'] == 'end': Gtk.main_quit()
m.register_script_message_handler('test'); m.connect('script-message-received::test', heard)
post = "window.webkit.messageHandlers.test.postMessage(JSON.stringify({ do: 'say', text: %s }))"
head = "window.addEventListener('error', e => " + post % "`FAIL error ${e.message || ''} ${e.filename || e.target?.src || ''}:${e.lineno || ''}`" + ", true); window.addEventListener('unhandledrejection', e => " + post % "`FAIL rejected ${e.reason} ${e.reason?.stack}`" + ");"
for code, when in ((head, WebKit2.UserScriptInjectionTime.START), (open(script).read(), WebKit2.UserScriptInjectionTime.END)):
    m.add_script(WebKit2.UserScript.new(code, WebKit2.UserContentInjectedFrames.TOP_FRAME, when, None, None))
view.connect('load-failed', lambda v, e, u, err: print('FAIL load', u, err.message, flush=True))
view.connect('web-process-terminated', lambda v, r: (print('FAIL web process died', r, flush=True), Gtk.main_quit()))
GLib.timeout_add_seconds(int(os.environ.get('LIMIT', '80')), lambda: (print('FAIL time ran out', flush=True), Gtk.main_quit()))
view.load_uri(url); Gtk.main()
