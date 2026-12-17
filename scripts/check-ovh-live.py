"""Verify the exact deployed HTML against the compiled artifact, without email sends."""
from pathlib import Path
import json
import urllib.error
import urllib.parse
import urllib.request


root = Path(__file__).resolve().parent.parent / "outputs/ovh/www"
origin = "https://insur.sn"


def read(url):
    with urllib.request.urlopen(url, timeout=25) as response:
        return response.status, response.url, response.read(), response.headers


expected = json.loads((root / "deployment.json").read_text())
_, _, body, _ = read(origin + "/deployment.json?revision=" + str(expected["revision"]))
assert json.loads(body) == expected, "La version publiée ne correspond pas au paquet compilé."

count = 0
for file in sorted(root.rglob("*.html")):
    relative = file.relative_to(root).as_posix()
    if relative in ("404.html", "500.html", "_not-found.html"):
        continue
    route = "/" if relative == "index.html" else "/" + relative.removesuffix(".html")
    status, final_url, actual, _ = read(origin + urllib.parse.quote(route))
    assert status == 200, route
    assert final_url == origin + urllib.parse.quote(route), "Redirection inattendue : " + route
    assert actual == file.read_bytes(), "Contenu publié différent : " + route
    print("PASS public", route, flush=True)
    count += 1
assert count > 0, "Aucune page compilée à vérifier."


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


opener = urllib.request.build_opener(NoRedirect())
for source, target in [
    ("http://insur.sn/", origin + "/"),
    ("https://www.insur.sn/contact?verification=ovh", origin + "/contact?verification=ovh"),
    (origin + "/expertises/?verification=ovh", origin + "/expertises?verification=ovh"),
]:
    try:
        opener.open(source, timeout=25)
        raise AssertionError("Redirection manquante : " + source)
    except urllib.error.HTTPError as error:
        assert error.code == 308, (source, error.code)
        assert error.headers.get("Location") == target, (source, error.headers.get("Location"))

for route in ["/page-introuvable-verification-ovh", "/expertises/inconnue"]:
    try:
        read(origin + route)
        raise AssertionError("Erreur 404 manquante : " + route)
    except urllib.error.HTTPError as error:
        assert error.code == 404, (route, error.code)
        assert "noindex" in error.headers.get("X-Robots-Tag", ""), route

try:
    read(origin + "/api/contact")
    raise AssertionError("L’API doit refuser GET.")
except urllib.error.HTTPError as error:
    assert error.code == 405, error.code
    assert "application/json" in error.headers.get("Content-Type", "")

print(f"Public verification passed: {count} pages, deployed version, HTTPS redirects, 404s and API. No email sent.")
