"""Serve only the built Astro site. No fallback to the legacy checkout."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
import argparse
ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--release',action='store_true')
parser.add_argument('--port',type=int,default=4323)
args=parser.parse_args()
BUILD=ROOT/('dist' if args.release else '.preview-dist')
class Handler(SimpleHTTPRequestHandler):
    protocol_version="HTTP/1.1"
    def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(BUILD),**kwargs)
    def translate_path(self,path:str)->str:
        standard=Path(super().translate_path(path))
        if not standard.exists() and not standard.suffix:
            html=standard.with_suffix('.html')
            if html.is_file():return str(html)
        return str(standard)
    def send_error(self,code:int,message=None,explain=None)->None:
        if code==404 and (BUILD/'404.html').is_file():
            content=(BUILD/'404.html').read_bytes();self.send_response(404);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(content)));self.end_headers()
            if self.command!='HEAD':self.wfile.write(content)
        else:super().send_error(code,message,explain)
    def end_headers(self)->None:
        self.send_header('X-Robots-Tag','noindex, nofollow');self.send_header('Cache-Control','no-store');super().end_headers()
if not BUILD.is_dir():raise SystemExit('Build first: npm run build:preview (or npm run build for --release).')
print(f'Astro site: http://127.0.0.1:{args.port}/ (built files only)',flush=True)
class Server(ThreadingHTTPServer):
    request_queue_size=128
    daemon_threads=True
Server(('127.0.0.1',args.port),Handler).serve_forever()
