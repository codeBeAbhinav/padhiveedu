# Padhiveedu House to House

A house-to-house waste record for Kallukuttai, Perungudi (Zone 14, Chennai). English first, with a Tamil toggle.

## What is in this folder

| Path | What it holds |
|---|---|
| `index.html` | The page and all its styles |
| `js/app.js` | Views, recording flow, map, reader, sign-up and admin |
| `js/content.js` | All wording in English and Tamil, problem list, offices, sources, icons |
| `js/motion.js` | Scroll animations (GSAP) |
| `js/story.js` | Hero waste field, tapes and highlighted words |
| `data/osm.js` | Kallukuttai lane lines from OpenStreetMap (ODbL) |
| `doc/` | Docbook pages, thumbnails, contents, search text and the PDF |
| `news/` | Newspaper Issue 01 pages, contents and search text |
| `pc/` | The eight post cards, front (`f`) and back (`b`) |
| `how/` | The four field photos in "What you do" (GPS data removed) |
| `logo/` | Padhiveedu lockups and mark |

## Running it

Open it through a local web server, not by double-clicking `index.html`:

```
cd padhiveedu-house-to-house
python3 -m http.server 8000
```

Then visit http://localhost:8000. GSAP loads from cdnjs, so the animations need an internet connection.

## Where data is saved

The published version on Claude saves everything in the site's shared database and identifies people by their Claude login. Run anywhere else, there is no database: records stay on the phone that made them (browser storage), and the sign-up and admin approval steps are skipped.

Database collections: `applications` (organiser sign-ups, admin only), `organisers` (approval status and codes), `households`, `lanes`, `diary`, `issues`, `feedback`, `fvotes`, `site`.

## Still to check

- Tamil text needs a native speaker's read
- Office phone numbers and the Ward 184 number should be confirmed before printing
- The newspaper is screen draft v03
