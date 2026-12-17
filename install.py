from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import socket, ipaddress, secrets,sys,urllib.parse
root=Path(__file__).resolve().parent
if len(sys.argv)>1:
 ip=sys.argv[1]
else:
 with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as s:
  s.connect(('192.0.2.1',80))
  ip=s.getsockname()[0]
addr=ipaddress.IPv4Address(ip)
if not any(addr in ipaddress.ip_network(x) for x in ['192.168.0.0/16','10.0.0.0/8','172.16.0.0/12','127.0.0.0/8','100.64.0.0/10']):
 sys.exit('请指定本机私有地址，例如 python3 install.py 192.168.1.5')
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
  path=self.path.split('?')[0]
  if path not in files:return self.send_error(404)
  data=files[path]
  self.send_response(200)
  self.send_header('Content-Type',('application/javascript' if path.endswith('.js') else 'text/plain')+'; charset=utf-8')
  self.send_header('Content-Length',str(len(data)))
  self.end_headers()
  self.wfile.write(data)
  print('已下载',path.split('/')[-1],flush=True)
with ThreadingHTTPServer((ip,0),Handler) as server:
 token='/'+secrets.token_hex(16)
 base='http://%s:%s%s'%(ip,server.server_port,token)
 files={token+'/scripts/'+f.name:f.read_bytes() for f in (root/'scripts').glob('SiriLLM.*.js')}
 assert len(files)==5
 files[token+'/Siri.sgmodule']=(root/'module.template').read_text(encoding='utf8').replace('BASE_URL',base).encode()
 print('仅限可信私网。Clash → 模块 → 添加链接',flush=True)
 print(base+'/Siri.sgmodule',flush=True)
 print('请等五个 JS 都下载后按 Ctrl+C 停止。',flush=True)
 try:server.serve_forever()
 except KeyboardInterrupt:pass
