# Template packs

JH SlideCraft ships with 54 built-in palettes. The app can also sync extra
palettes from any public JSON file on GitHub, on demand:

> Input page → Theme → **Sync more from GitHub**

The bundled pack lives at `templates/packs/extra-templates.json` and is fetched
from this repository's `master` branch.

## Pack format

```json
{
  "version": 1,
  "name": "JH SlideCraft — Extra Templates",
  "templates": [
    {
      "id": "aurora",
      "name": "Aurora",
      "category": "pitch",
      "layoutPreset": "kpi",
      "palette": {
        "background": "0A0F1E",
        "surface": "131A2E",
        "text": "EEF2FF",
        "muted": "9FB0CE",
        "accent": "2DD4BF",
        "accentSoft": "0F3B3A",
        "font": "Manrope"
      },
      "tone": "Optional art direction for the AI."
    }
  ]
}
```

| Field | Rules |
| --- | --- |
| `id` | lowercase letters, digits and `-`; 2–49 chars. Prefixed with `gh-` when installed, so it never overwrites a bundled palette. |
| `name` | 2–42 characters, shown as a brand name in both languages. |
| `category` | `academic`, `business`, `engineering`, `medical`, `pitch` or `minimal`. |
| `layoutPreset` | `blank`, `title`, `twoColumn`, `comparison`, `kpi`, `timeline`, `arrowFlow`, `pyramid`, `table` or `chart`. |
| `palette` | Six `RRGGBB` colours (a leading `#` is allowed) plus an optional font name. |
| `tone` | Optional, max 220 characters, fed to the AI design prompt. |

Limits: at most 120 templates per pack; invalid entries are skipped, and a
pack with no valid templates is rejected as a whole.

## Pointing the app at another pack

Set `VITE_TEMPLATE_PACK_URL` at build time:

```bash
VITE_TEMPLATE_PACK_URL=https://raw.githubusercontent.com/<owner>/<repo>/main/pack.json npm run build
```

Synced packs are cached in Capacitor Preferences, so they survive restarts and
work offline. **Remove synced** clears the cache and unregisters the palettes.
