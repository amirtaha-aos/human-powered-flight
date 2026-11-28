"""Serve only this independent simulation package on localhost."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from functools import partial
import argparse,webbrowser
p=argparse.ArgumentParser();p.add_argument('--port',type=int,default=8777);p.add_argument('--open',action='store_true');a=p.parse_args()
server=ThreadingHTTPServer(('127.0.0.1',a.port),partial(SimpleHTTPRequestHandler,directory=str(Path(__file__).resolve().parent)))
url=f'http://127.0.0.1:{server.server_port}/viewer/'
print(url,flush=True)
if a.open:webbrowser.open(url)
try:server.serve_forever()
except KeyboardInterrupt:server.server_close()
