"""python dev_server.py  ->  http://localhost:8000
Uses Node when it is installed (site + API). Without Node it serves the site alone, which still works in full."""
import functools, http.server, os, shutil, subprocess, sys
here = os.path.dirname(os.path.abspath(__file__)); port = int(os.environ.get("PORT", 8000))
if shutil.which("node"):
    try: sys.exit(subprocess.call(["node", os.path.join(here, "server.js")], env={**os.environ, "PORT": str(port)}))
    except KeyboardInterrupt: sys.exit(0)
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".webp": "image/webp", ".woff2": "font/woff2"}
print(f"Kadi is at http://localhost:{port} (site only, install Node for the API)")
http.server.ThreadingHTTPServer(("", port), functools.partial(H, directory=os.path.join(here, "public"))).serve_forever()
