"""Read-only scan of ~/Music. Writes data/albums.json and public/art/*.webp in this project.

Only whitelisted fields are copied. Listening data (play counts, ratings, last played,
skips) is never read: the Music.app library files are skipped and no such tag is copied.
"""
import hashlib, io, json, os, re, sys
from collections import defaultdict
import mutagen
from mutagen.flac import FLAC
from PIL import Image

ROOT = os.path.expanduser("~/Music")
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SKIP_TOP = {"Music"}  # Music.app library bundle, never opened
AUDIO = {".flac", ".mp3", ".m4a", ".wav"}
COVERS = ["cover", "folder", "front", "album", "artwork"]
os.makedirs(os.path.join(OUT, "data"), exist_ok=True)
os.makedirs(os.path.join(OUT, "public", "art"), exist_ok=True)

def first(tags, *keys):
    for k in keys:
        for kk in (k, k.upper(), k.lower()):
            v = tags.get(kk)
            if v:
                return str(v[0]).strip() if isinstance(v, list) else str(v).strip()
    return ""

def year_of(s):
    m = re.match(r"(\d{4})", s or "")
    return int(m.group(1)) if m else None

def split_genres(s):
    return [g.strip() for g in re.split(r"[;,/]", s) if g.strip()]

albums = defaultdict(lambda: {"tracks": []})
for dirpath, dirs, files in os.walk(ROOT):
    rel = os.path.relpath(dirpath, ROOT)
    if rel == ".":
        dirs[:] = [d for d in dirs if d not in SKIP_TOP and not d.startswith(".")]
        continue
    for fn in sorted(files):
        if os.path.splitext(fn)[1].lower() not in AUDIO or fn.startswith("."):
            continue
        p = os.path.join(dirpath, fn)
        try:
            m = mutagen.File(p, easy=False)
        except Exception as e:
            print("skip", p, e, file=sys.stderr); continue
        if m is None:
            continue
        t = dict(m.tags or {}) if m.tags is not None else {}
        info = m.info
        albums[dirpath]["tracks"].append({
            "file": p,
            "title": first(t, "TITLE"),
            "dur": float(getattr(info, "length", 0) or 0),
            "bits": getattr(info, "bits_per_sample", None),
            "rate": getattr(info, "sample_rate", None),
            "bitrate": getattr(info, "bitrate", None),
            "ext": os.path.splitext(fn)[1].lower().lstrip("."),
            "t": {k: first(t, k) for k in ("ARTIST", "ALBUMARTIST", "ALBUM", "DATE", "ORIGINALYEAR",
                  "ORIGINALDATE", "GENRE", "STYLE", "LABEL", "ORGANIZATION", "RELEASECOUNTRY",
                  "MUSICBRAINZ_ALBUMARTISTID", "MUSICBRAINZ_ARTISTID", "TOTALTRACKS", "TRACKTOTAL",
                  "RELEASETYPE")},
            "pic": [(pic.data) for pic in (m.pictures if isinstance(m, FLAC) else [])][:1],
        })

out = []
for dirpath, a in albums.items():
    tr = a["tracks"]
    if not tr:
        continue
    rel = os.path.relpath(dirpath, ROOT)
    parts = rel.split(os.sep)
    t0 = tr[0]["t"]
    def pick(key, *alts):
        for x in tr:
            v = first(x["t"], key, *alts)
            if v:
                return v
        return ""
    albumartist = pick("ALBUMARTIST") or pick("ARTIST") or parts[0]
    album = pick("ALBUM") or (parts[1] if len(parts) > 1 else parts[0])
    year = year_of(pick("ORIGINALYEAR")) or year_of(pick("ORIGINALDATE")) or year_of(pick("DATE"))
    genres = split_genres(pick("GENRE"))
    styles = split_genres(pick("STYLE"))
    label = pick("LABEL") or pick("ORGANIZATION")
    label = re.split(r",", label)[0].strip() if label else ""
    aid = hashlib.sha1(rel.encode()).hexdigest()[:10]
    # cover art: embedded first, else folder image
    img = None
    for x in tr:
        if x["pic"]:
            img = x["pic"][0]; break
    if img is None:
        for fn in os.listdir(dirpath):
            stem, ext = os.path.splitext(fn)
            if stem.lower() in COVERS and ext.lower() in (".jpg", ".jpeg", ".png", ".webp"):
                with open(os.path.join(dirpath, fn), "rb") as fh:
                    img = fh.read()
                break
    art = None
    if img:
        try:
            im = Image.open(io.BytesIO(img)).convert("RGB")
            im.thumbnail((300, 300))
            im.save(os.path.join(OUT, "public", "art", aid + ".webp"), "WEBP", quality=72)
            art = aid
        except Exception as e:
            print("art fail", rel, e, file=sys.stderr)
    bits = [x["bits"] for x in tr if x["bits"]]
    rates = [x["rate"] for x in tr if x["rate"]]
    longest = max(tr, key=lambda x: x["dur"])
    out.append({
        "id": aid,
        "artist": albumartist,
        "album": album,
        "year": year,
        "genres": genres,
        "styles": styles,
        "label": label,
        "releaseCountry": pick("RELEASECOUNTRY"),
        "mbArtistId": pick("MUSICBRAINZ_ALBUMARTISTID") or pick("MUSICBRAINZ_ARTISTID"),
        "type": pick("RELEASETYPE"),
        "tracks": len(tr),
        "duration": round(sum(x["dur"] for x in tr)),
        "format": sorted({x["ext"] for x in tr})[0],
        "bits": max(bits) if bits else None,
        "rate": max(rates) if rates else None,
        "longestTrack": {"title": longest["title"], "dur": round(longest["dur"])},
        "art": art,
    })

out.sort(key=lambda a: (a["artist"].lower(), a["year"] or 0))
with open(os.path.join(OUT, "data", "albums.json"), "w") as fh:
    json.dump(out, fh, ensure_ascii=False, indent=1)
print(len(out), "albums,", sum(a["tracks"] for a in out), "tracks,", sum(1 for a in out if a["art"]), "with art")
