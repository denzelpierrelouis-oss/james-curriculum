#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

// Utility functions
const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

const readJSON = (filePath) => {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
};

const writeHTML = (filePath, content) => {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, content, 'utf-8');
};

// Read style from old index.html (for now, we'll extract it manually)
const getStyles = () => {
  const styleMatch = fs.readFileSync('index.html', 'utf-8').match(/<style>([\s\S]*?)<\/style>/);
  return styleMatch ? styleMatch[1] : '';
};

// Get scripts
const getScripts = () => {
  const scriptMatch = fs.readFileSync('index.html', 'utf-8').match(/<script>([\s\S]*?)<\/script>/);
  return scriptMatch ? scriptMatch[1] : '';
};

// Render week HTML
const renderWeek = (curriculum, week) => {
  const nav = curriculum.weeks.map((w, idx) => {
    const isActive = w.n === week.n ? 'active' : '';
    const navNum = w.n === 0 ? '◎' : w.n;
    return `<div class="navLink ${isActive}" onclick="show('w${w.n}')"><span class="navNum">${navNum}</span> ${w.title}</div>`;
  }).join('');

  const sections = (week.sections || []).map(sec => renderSection(sec)).join('');

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${week.title} - ${curriculum.title} · Forge Teens</title>
  <link href="https://fonts.googleapis.com/css2?family=Antonio:wght@700&family=League+Spartan:wght@400;500;600;700;900&display=swap" rel="stylesheet">
  <style>${getStyles()}</style>
</head>
<body>

<header id="topbar">
  <button onclick="toggleSidebar()">☰</button>
  <div id="topTitle">FORGE TEENS · ${curriculum.title.toUpperCase()}</div>
  <button onclick="openBibleModal()">📖</button>
  <button onclick="window.print()">🖨</button>
</header>

<nav id="sidebar">
  <div id="sideHead">
    <img src="../forge-teens-logo.png" alt="Forge Teens" style="width:160px;margin-bottom:14px;display:block;filter:brightness(0)">
    <div id="seriesLabel">13-Week Series</div>
    <div id="seriesTitle">${curriculum.title}</div>
    <div id="seriesSub">${curriculum.subtitle}</div>
    <div id="seriesBook">A Study Through ${curriculum.book} (${curriculum.translation})</div>
  </div>
  <div id="weekNav">
    <div class="navLink" onclick="showOverview()"><span class="navNum">◎</span> Series Overview</div>
    <div class="navDivider"></div>
    ${curriculum.weeks.map((w, idx) => `<div class="navLink" onclick="show('w${w.n}')"><span class="navNum">${w.n}</span> ${w.title}</div>`).join('')}
  </div>
</nav>

<main id="main">
  <div class="page active" id="w${week.n}">
    <div class="weekHero">
      <div class="wkBadge">Week ${week.n} · ${week.passage}</div>
      <h1>${week.title}</h1>
      <div class="passage">${week.passage} · Theme: ${week.theme}</div>
      <div class="bigIdea"><strong>Big Idea:</strong> ${week.bigIdea}</div>
      <div class="mv"><span>"${week.memoryVerse.text}"</span> — ${week.memoryVerse.ref}</div>
    </div>
    <button class="expandAll" onclick="expandAll('w${week.n}')">Expand All Sections</button>
    ${sections}
  </div>
</main>

<button class="printBtn" onclick="window.print()">🖨 Print</button>

<!-- BIBLE LOOKUP MODAL -->
<div id="bibleModal">
  <div class="bibleContent">
    <div class="bibleHead">
      <h2>KJV Bible Lookup</h2>
      <button class="bibleClose" onclick="closeBibleModal()">✕</button>
    </div>
    <div class="bibleTabs">
      <button class="bibleTab active" onclick="switchBibleMode('search',this)">🔍 Search</button>
      <button class="bibleTab" onclick="switchBibleMode('picker',this)">📚 Browse</button>
    </div>
    <div id="bibleSearchMode" class="bibleMode active">
      <div class="bibleSearch">
        <input type="text" class="bibleSearchInput" id="bibleInput" placeholder="e.g., John 3:16 or James 1:5" onkeypress="if(event.key==='Enter')searchBible()">
      </div>
      <div class="bibleVerses" id="bibleVerses">
        <div class="bibleLoading">Enter a verse to search (e.g., James 1:2-5, John 3:16)</div>
      </div>
    </div>
    <div id="biblePickerMode" class="bibleMode">
      <div class="biblePicker">
        <div class="biblePickerCol">
          <label>Book</label>
          <select id="bibleBook" onchange="updateBibleChapters()">
            <option value="">Choose a book...</option>
          </select>
        </div>
        <div class="biblePickerCol">
          <label>Chapter</label>
          <select id="bibleChapter" onchange="updateBibleVerses()">
            <option value="">Choose chapter...</option>
          </select>
        </div>
        <div class="biblePickerCol">
          <label>Verse</label>
          <select id="bibleVerse" onchange="loadPickedVerse()">
            <option value="">Choose verse...</option>
          </select>
        </div>
      </div>
      <div class="bibleVerses" id="biblePickerResult">
        <div class="bibleLoading">Select a book, chapter, and verse</div>
      </div>
    </div>
  </div>
</div>

<script>${getScripts()}</script>

</body>
</html>
  `;
};

const renderSection = (section) => {
  const { type, html, items, takeaway, keyVerse, challenge, actionStep } = section;

  const icons = {
    overview: '📖',
    outline: '🎯',
    apply: '🙋',
    discuss: '💬',
    illus: '💡',
    cross: '📚',
    obj: '❓',
    prep: '📝',
    summary: '✅'
  };

  const titles = {
    overview: 'Passage Overview',
    outline: 'Expositional Teaching Outline',
    apply: 'Teen Application',
    discuss: 'Discussion Questions',
    illus: 'Object Lessons & Illustrations',
    cross: 'Cross References (KJV)',
    obj: 'Common Teen Objections & Questions',
    prep: 'Teacher Prep Notes',
    summary: 'Lesson-at-a-Glance'
  };

  let body = '';

  switch (type) {
    case 'discuss':
      body = items.map(q => `
        <div class="qBlock">
          <div class="qLabel"><span class="diffBadge ${q.difficulty}">${q.difficulty.charAt(0).toUpperCase() + q.difficulty.slice(1)}</span></div>
          <div class="q">${q.q}</div>
        </div>
      `).join('');
      break;

    case 'cross':
      body = items.map(ref => `
        <div class="refItem">
          <span class="refVerse">${ref.ref}</span>
          <span class="refNote">${ref.note}</span>
        </div>
      `).join('');
      break;

    case 'illus':
      body = items.map(ill => `
        <div class="illusBlock">
          <strong>${ill.title}</strong>
          <p>${ill.body}</p>
        </div>
      `).join('');
      break;

    case 'obj':
      body = items.map(obj => `
        <div class="qBlock">
          <div class="q">${obj.q}</div>
          <div class="a">${obj.a}</div>
        </div>
      `).join('');
      break;

    case 'prep':
      body = items.map(note => `
        <div class="prep-note">${note}</div>
      `).join('');
      break;

    case 'summary':
      body = `
        <div class="summaryBox">
          <div class="sBox">
            <div class="sLabel">Main Takeaway</div>
            <div class="sVal">${takeaway}</div>
          </div>
          <div class="sBox">
            <div class="sLabel">Key Verse</div>
            <div class="sVal">${keyVerse}</div>
          </div>
          <div class="sBox">
            <div class="sLabel">One-Sentence Challenge</div>
            <div class="sVal">${challenge}</div>
          </div>
          <div class="sBox full">
            <div class="sLabel">Action Step</div>
            <div class="sVal">${actionStep}</div>
          </div>
        </div>
      `;
      break;

    default:
      body = html || '';
  }

  return `
    <div class="acc" data-type="${type}">
      <div class="accHead" onclick="tog(this)">
        <span class="accIcon">${icons[type] || '•'}</span>
        <span class="accTitle">${titles[type] || type}</span>
        <span class="accChev">▼</span>
      </div>
      <div class="accBody">${body}</div>
    </div>
  `;
};

// Main build process
const main = () => {
  console.log('🔨 Building multi-curriculum site...\n');

  ensureDir('dist');

  // Find all curriculums
  const contentDir = 'content';
  if (!fs.existsSync(contentDir)) {
    console.error('❌ No /content directory found. Please run extraction first.');
    process.exit(1);
  }

  const curriculums = fs.readdirSync(contentDir).filter(f => {
    return fs.statSync(path.join(contentDir, f)).isDirectory();
  });

  if (curriculums.length === 0) {
    console.error('❌ No curriculums found in /content.');
    process.exit(1);
  }

  let totalWeeks = 0;

  curriculums.forEach(currId => {
    const currPath = path.join(contentDir, currId);
    const currData = readJSON(path.join(currPath, 'curriculum.json'));
    const weeksDir = path.join(currPath, 'weeks');

    if (!fs.existsSync(weeksDir)) {
      console.warn(`⚠️  No weeks found for ${currId}`);
      return;
    }

    const weekFiles = fs.readdirSync(weeksDir).filter(f => f.endsWith('.json'));

    console.log(`📖 Building "${currData.title}" (${weekFiles.length} weeks):`);

    const distCurrDir = path.join('dist', currId);
    ensureDir(distCurrDir);

    weekFiles.forEach(file => {
      const week = readJSON(path.join(weeksDir, file));
      const weekNum = week.n;
      const weekFile = `week-${weekNum}.html`;
      const weekPath = path.join(distCurrDir, weekFile);

      const html = renderWeek(currData, week);
      writeHTML(weekPath, html);

      console.log(`  ✓ Week ${weekNum}: ${week.title}`);
      totalWeeks++;
    });
  });

  console.log(`\n✅ Build complete! ${curriculums.length} curriculum(s), ${totalWeeks} weeks total.`);
  console.log('📍 Output: /dist');
};

main();
