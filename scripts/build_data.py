"""Merge albums.json + mb_cache.json into src/data/collection.json (what the site ships).
Whitelist only: no paths, no tag ids, no listening data."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(HERE, "..", "data")
albums = json.load(open(os.path.join(D, "albums.json")))
mb = json.load(open(os.path.join(D, "mb_cache.json")))

def key_of(a):
    return a["mbArtistId"] or "name:" + re.sub(r"\W+", "", a["artist"].lower())

groups = {}
for a in albums:
    groups.setdefault(key_of(a), []).append(a)

artists, out_albums = [], []
located = 0
for k, items in groups.items():
    name = min((a["artist"] for a in items), key=len)
    rec = mb.get(k)
    if rec is None and k.startswith("name:"):
        for i in items:
            rec = mb.get("name:" + i["artist"]) or rec
    country = rec.get("country") if rec else None
    if rec and rec.get("searched") and (rec.get("score") or 0) < 90:
        country = None  # weak name-search match: leave unlocated rather than guess
    if country: located += 1
    artists.append({"key": k, "name": name, "country": country,
                    "city": (rec or {}).get("beginArea") if country else None, "albums": len(items)})
    for a in items:
        out_albums.append({
            "id": a["id"], "artist": name, "artistKey": k, "album": a["album"], "year": a["year"],
            "genres": a["genres"], "label": a["label"], "tracks": a["tracks"], "duration": a["duration"],
            "format": a["format"], "bits": a["bits"], "rate": a["rate"], "art": a["art"],
            "country": country, "longest": a["longestTrack"],
        })
out_albums.sort(key=lambda a: (a["artist"].lower(), a["year"] or 0))
json.dump({"artists": artists, "albums": out_albums}, open(os.path.join(HERE, "..", "src", "data", "collection.json"), "w"), ensure_ascii=False, separators=(",", ":"))
print(len(artists), "artists,", located, "located,", len(out_albums), "albums")
print("unlocated:", [a["name"] for a in artists if not a["country"]])
