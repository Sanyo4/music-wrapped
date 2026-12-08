"""Look up artist origin on MusicBrainz for artists in data/albums.json. Cached, 1 request/second.
Generic User-Agent, no personal details."""
import json, os, time, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "..", "data")
CACHE = os.path.join(DATA, "mb_cache.json")
UA = "MusicWrappedStaticSite/1.0 (open-source hobby project)"
cache = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
last = [0.0]

def get(url):
    wait = 1.1 - (time.time() - last[0])
    if wait > 0:
        time.sleep(wait)
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                last[0] = time.time()
                return json.load(r)
        except Exception as e:
            last[0] = time.time()
            print("retry", url, e, flush=True)
            time.sleep(3 * (attempt + 1))
    return None

def slim(j):
    area = j.get("area") or {}
    begin = j.get("begin-area") or {}
    return {
        "name": j.get("name"),
        "country": (j.get("country") or (area.get("iso-3166-1-codes") or [None])[0]),
        "area": area.get("name"),
        "beginArea": begin.get("name"),
        "type": j.get("type"),
    }

albums = json.load(open(os.path.join(DATA, "albums.json")))
todo = {}
for a in albums:
    key = a["mbArtistId"] or "name:" + a["artist"]
    todo.setdefault(key, a["artist"])
print(len(todo), "artists to resolve", flush=True)
for key, name in todo.items():
    if key in cache:
        continue
    if key.startswith("name:"):
        j = get("https://musicbrainz.org/ws/2/artist?fmt=json&limit=1&query=" + urllib.parse.quote('artist:"%s"' % name))
        hits = (j or {}).get("artists") or []
        hit = hits[0] if hits else None
        cache[key] = dict(slim(hit), searched=True, score=hit.get("score")) if hit else None
    else:
        j = get("https://musicbrainz.org/ws/2/artist/%s?fmt=json" % key)
        cache[key] = slim(j) if j else None
    json.dump(cache, open(CACHE, "w"), ensure_ascii=False, indent=1)
    print(key, name, "->", cache[key], flush=True)
print("done")
