"""Exercise exported pages with their real .htaccess under Apache before upload."""
from pathlib import Path
import grp
import os
import pwd
import shutil
import socket
import subprocess
import tempfile
import time
import urllib.error
import urllib.request


project = Path(__file__).resolve().parent.parent
www = project / "outputs/ovh/www"
apache = os.environ.get("OVH_APACHE_BIN") or shutil.which("apache2") or "/usr/sbin/apache2"
assert Path(apache).is_file(), "Installer apache2-bin pour les tests de routage OVH."
modules = Path(os.environ.get("OVH_APACHE_MODULES", "/usr/lib/apache2/modules"))


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


with tempfile.TemporaryDirectory(prefix="insur-apache-") as folder:
    temporary = Path(folder)
    with socket.socket() as socket_handle:
        socket_handle.bind(("127.0.0.1", 0))
        port = socket_handle.getsockname()[1]
    config = temporary / "httpd.conf"
    loaded = ["mpm_event", "authz_core", "dir", "mime", "rewrite", "headers"]
    config.write_text(f'''
ServerRoot "{temporary}"
PidFile "{temporary / 'pid'}"
Listen 127.0.0.1:{port}
ServerName 127.0.0.1
User {pwd.getpwuid(os.getuid()).pw_name}
Group {grp.getgrgid(os.getgid()).gr_name}
ErrorLog "{temporary / 'error.log'}"
LogLevel warn rewrite:trace3
''' + "\n".join(f'LoadModule {module}_module "{modules / ("mod_" + module + ".so")}"' for module in loaded) + f'''
TypesConfig /dev/null
AddType text/html .html
AddType text/plain .txt
AddType application/xml .xml
DocumentRoot "{www}"
<Directory />
    Require all denied
</Directory>
<Directory "{www}">
    AllowOverride All
    Options FollowSymLinks
    Require all granted
</Directory>
# The PHP API has separate integration tests; never serve its source here.
<FilesMatch "\\.php$">
    Require all denied
</FilesMatch>
''')
    process = subprocess.Popen([apache, "-f", str(config), "-DFOREGROUND"],
                               stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    opener = urllib.request.build_opener(NoRedirect())
    base = f"http://127.0.0.1:{port}"
    try:
        ready = False
        for _ in range(60):
            if process.poll() is not None:
                raise RuntimeError(process.stderr.read().decode() + (temporary / "error.log").read_text())
            try:
                with opener.open(base + "/", timeout=2):
                    ready = True
                    break
            except (OSError, urllib.error.URLError):
                time.sleep(0.1)
        assert ready, "Apache ne démarre pas."
        count = 0
        for file in sorted(www.rglob("*.html")):
            relative = file.relative_to(www).as_posix()
            if relative in ("404.html", "500.html", "_not-found.html"):
                continue
            route = "/" if relative == "index.html" else "/" + relative.removesuffix(".html")
            with opener.open(base + route, timeout=5) as response:
                assert response.status == 200, route
                assert response.read() == file.read_bytes(), route
            count += 1
        assert count > 0
        try:
            opener.open(base + "/expertises/?test=apache", timeout=5)
            raise AssertionError("Redirection de la barre finale manquante.")
        except urllib.error.HTTPError as error:
            assert error.code == 308
            assert error.headers["Location"] == "https://insur.sn/expertises?test=apache"
        try:
            opener.open(base + "/page-introuvable-apache", timeout=5)
            raise AssertionError("Statut 404 manquant.")
        except urllib.error.HTTPError as error:
            assert error.code == 404
            assert "noindex" in error.headers.get("X-Robots-Tag", "")
        print(f"Apache routing passed: {count} pages, RSC directory collisions, canonical redirects and 404s.")
    except Exception:
        log = temporary / "error.log"
        if log.exists():
            print(log.read_text()[-18000:], flush=True)
        raise
    finally:
        process.terminate()
        process.communicate(timeout=10)
