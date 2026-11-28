#!/usr/bin/env python3
"""Run: python3 app.py [--port 8765] [--no-browser]. Python 3.9+, no pip install."""
import argparse,json,sys,threading,webbrowser
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from layouts import build_layout

BASE=Path(__file__).resolve().parent
MODELS={k:json.dumps(build_layout(k),ensure_ascii=False,separators=(',',':')).encode() for k in ['pusher','tractor']}
MODELS.update({k+'-refined':json.dumps(build_layout(k,'refined'),ensure_ascii=False,separators=(',',':')).encode() for k in ['pusher','tractor']})
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(BASE/'static'),**kwargs)
    def do_GET(self):
        path=urlsplit(self.path).path
        if path in ['/api/model','/api/health'] or path.startswith('/models/'):
            model_key=Path(path).stem if path.startswith('/models/') else None
            layout=parse_qs(urlsplit(self.path).query).get('layout',['pusher'])[0]
            layout=model_key or layout
            if layout not in MODELS:self.send_error(400,'Unknown layout');return
            payload=MODELS[layout] if path!='/api/health' else b'{"status":"ok","app":"hpa24-assembly"}'
            self.send_response(200);self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Content-Length',str(len(payload)));self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(payload);return
        if path=='/aero-geometry-refined.json':
            from export_aero_geometry import geometry
            payload=json.dumps(geometry('refined')).encode();self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload);return
        if path=='/':self.path='/index.html'
        super().do_GET()
    def end_headers(self):
        self.send_header('X-Content-Type-Options','nosniff');super().end_headers()
    def log_message(self,fmt,*args):
        if args and str(args[0]).startswith('GET /api/health'):return
        super().log_message(fmt,*args)

def main():
    parser=argparse.ArgumentParser(description='HPA-24 interactive assembly studio')
    parser.add_argument('--port',type=int,default=8765);parser.add_argument('--no-browser',action='store_true');args=parser.parse_args()
    if not (BASE/'static/vendor/three.module.js').exists():sys.exit('Missing bundled graphics files. Extract the entire project ZIP first.')
    try:server=ThreadingHTTPServer(('127.0.0.1',args.port),Handler)
    except OSError as ex:sys.exit(f'Cannot start port {args.port}: {ex}. Try --port 8766')
    url=f'http://127.0.0.1:{server.server_address[1]}'
    print(f'\nHPA-24 Assembly Studio\n{url}\nPython model ready. Press Ctrl+C to stop.\n',flush=True)
    if not args.no_browser:threading.Timer(.5,lambda:webbrowser.open(url)).start()
    try:server.serve_forever()
    except KeyboardInterrupt:print('\nStopped.')
    finally:server.server_close()
if __name__=='__main__':main()
