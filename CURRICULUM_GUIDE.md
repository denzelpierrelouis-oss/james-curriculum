# Forge Teens Curriculum Platform

This is a multi-curriculum platform for Bible teaching materials. The site is built from structured JSON content using a simple Node.js build script.

## 🏗️ Architecture

### Directory Structure

```
/content/
  /james/                          # Each curriculum gets a folder
    curriculum.json               # Metadata: title, weeks index, etc.
    /weeks/
      01-when-life-hits-hard.json  # Complete week structure
      02-ask-for-it.json           # Metadata + TODO for remaining weeks
      ...
      13-the-power-youre-not-using.json

/dist/                            # Generated output (don't commit)
  /james/
    week-1.html
    week-2.html
    ...

build.js                          # Renderer: JSON → HTML
netlify.toml                      # Netlify deployment config
index.html                        # Original HTML (kept for reference)
```

### Build Process

1. **Local development:** `node build.js` generates `/dist/`
2. **Netlify:** Automatically runs build on push, deploys `/dist/`
3. **No dependencies:** Pure Node.js, zero npm packages

## 📚 Adding a New Curriculum

### 1. Create the Curriculum Folder

```bash
mkdir -p content/your-curriculum/weeks
```

### 2. Create `curriculum.json`

Based on `/content/james/curriculum.json`:

```json
{
  "id": "your-curriculum",
  "title": "Curriculum Title",
  "subtitle": "Subtitle",
  "book": "Book Name",
  "translation": "KJV",
  "audience": "Description",
  "keyVerse": { "ref": "Book 1:1", "text": "Verse text" },
  "about": ["Paragraph 1", "Paragraph 2"],
  "howToUse": "How to use this curriculum",
  "sectionTypes": ["overview", "outline", "apply", "discuss", "illus", "cross", "obj", "prep", "summary"],
  "weeks": [
    {
      "n": 1,
      "slug": "slug-for-url",
      "title": "Week Title",
      "passage": "Book 1:1-4",
      "teaser": "One-sentence description"
    }
    // ... more weeks
  ]
}
```

### 3. Create Week JSON Files

Follow the structure in `/content/james/weeks/01-when-life-hits-hard.json`.

Each week has:
- **Metadata:** `n`, `title`, `passage`, `theme`, `bigIdea`, `memoryVerse`
- **Sections array:** Each section has a `type` and type-specific fields

### Section Types

| Type | Fields | Use |
|------|--------|-----|
| `overview` | `html` | Prose introduction to passage |
| `outline` | `html` | Teaching outline / commentary |
| `apply` | `html` | Teen application suggestions |
| `discuss` | `items: [{difficulty, q}]` | Discussion questions (easy/med/deep) |
| `cross` | `items: [{ref, note}]` | Scripture cross-references |
| `illus` | `items: [{title, body}]` | Object lessons / illustrations |
| `obj` | `items: [{q, a}]` | Objections + responses |
| `prep` | `items: [...]` | Teacher prep notes (strings) |
| `summary` | `takeaway, keyVerse, challenge, actionStep` | Lesson-at-a-glance |

## 🔄 Extracting from PDFs/Books

### Workflow

1. **You provide:** PDF of a curriculum
2. **Claude extracts:** Structured into week JSON files (with your review)
3. **You review:** Check accuracy, doctrinal precision, word-for-word scripture
4. **Push to repo:** `git add content/ && git push`
5. **Netlify deploys:** Automatically

### The Review Step

Extraction → LLM is ~90% accurate. The review step is non-negotiable:
- Check Greek/Hebrew transliterations
- Verify scripture references (especially if non-standard)
- Ensure doctrinal distinctions are preserved
- Budget ~1 hour per 13-week curriculum

## 🛠️ Building & Testing Locally

### Build the site

```bash
node build.js
```

This generates `/dist/james/week-*.html` files.

### View locally

```bash
# Simple HTTP server
python3 -m http.server 8000
# Or: npx http-server dist
```

Then visit `http://localhost:8000/james/week-1.html`

## 📝 Current Status

### Complete
- ✅ Phase 0: Bug fixes (print, deep linking, etc.)
- ✅ Phase 1: James extracted to JSON format
- ✅ Phase 2: Renderer (JSON → HTML)
- ✅ Week 1 data: Complete with all 9 sections
- ✅ Build system: Zero-dependency, Netlify-ready

### To Do
- ⏳ Extract content for weeks 2-13 (follow Week 1 pattern)
- ⏳ Phase 3: Multi-curriculum home page (if adding more curriculums)
- ⏳ Phase 4: PDF import pipeline
- ⏳ Phase 5: Clickable scripture refs, search, filtering (later)

## 💡 Tips for Adding Content

### Deep Linking
Week URLs work with hash routing: `#/w1`, `#/w5`, `#/overview`
These are shareable: `https://example.com#/w3`

### Bible Lookup
Students can search verses while studying (built-in KJV modal)

### Print Friendly
Print button now correctly prints only the current week (fixed!)

### Styling
All CSS is in the rendered HTML. Curriculum colors can be customized via CSS custom properties in build.js.

## 📞 Questions?

The architecture is designed to be simple and maintainable:
- No database = no ops overhead
- JSON = readable, diffable in git
- Static HTML = fast, resilient
- Build script = transparent, debuggable

Refer to `/content/james/weeks/01-when-life-hits-hard.json` as the template for new content.
