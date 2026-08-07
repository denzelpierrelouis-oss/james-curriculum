#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const htmlContent = fs.readFileSync('index.html', 'utf-8');

// Extract using regex (works without dependencies)
const extractWithRegex = () => {
  const weeks = [];

  // Find all week divs
  const weekPattern = /<div class="page" id="w(\d+)">([\s\S]*?)<\/div>\n\s+<\/main>/g;
  let match;

  while ((match = weekPattern.exec(htmlContent)) !== null) {
    const weekNum = parseInt(match[1]);
    const weekHtml = match[2];

    console.log(`📖 Extracting Week ${weekNum}...`);

    // Extract metadata
    const title = extractText(weekHtml, /<h1>(.*?)<\/h1>/);
    const passage = extractText(weekHtml, /<div class="passage">(.*?) · Theme:/);
    const theme = extractText(weekHtml, /Theme: (.*?)<\/div>/);
    const bigIdea = extractHTML(weekHtml, /<div class="bigIdea"><strong>Big Idea:<\/strong> ([\s\S]*?)<\/div>/);
    const memVerseText = extractText(weekHtml, /<div class="mv"><span>"(.*?)"<\/span>/);
    const memVerseRef = extractText(weekHtml, /— (.*?)<\/div>/);

    // Extract sections
    const sections = [];
    const accPattern = /<div class="acc" data-type="(overview|outline|apply|discuss|illus|cross|obj|prep|summary)">([\s\S]*?)<\/div>\n\s+<div class="acc"/g;

    let accMatch;
    while ((accMatch = accPattern.exec(weekHtml + '<div class="acc"')) !== null) {
      const type = accMatch[1];
      const accHtml = accMatch[2];

      const section = extractSection(type, accHtml);
      if (section) {
        sections.push(section);
      }
    }

    // Also get the last section (summary)
    const lastAccMatch = /<div class="acc" data-type="summary">([\s\S]*?)<\/div>\s*<\/div>\s*<\/main>/.exec(weekHtml);
    if (lastAccMatch && !sections.find(s => s.type === 'summary')) {
      const section = extractSection('summary', lastAccMatch[1]);
      if (section) {
        sections.push(section);
      }
    }

    weeks.push({
      n: weekNum,
      title,
      passage,
      theme,
      bigIdea,
      memoryVerse: {
        ref: memVerseRef,
        text: memVerseText
      },
      sections
    });
  }

  return weeks;
};

const extractText = (html, regex) => {
  const match = html.match(regex);
  if (!match) return '';
  return match[1].trim().replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'");
};

const extractHTML = (html, regex) => {
  const match = html.match(regex);
  if (!match) return '';
  return match[1].trim();
};

const extractSection = (type, accHtml) => {
  const bodyMatch = accHtml.match(/<div class="accBody">([\s\S]*?)<\/div>/);
  if (!bodyMatch) return null;

  const bodyHtml = bodyMatch[1];

  switch (type) {
    case 'discuss': {
      const items = [];
      const qBlockRegex = /<div class="qBlock"><div class="qLabel"><span class="diffBadge ([^"]+)">([^<]+)<\/span><\/div><div class="q">(.*?)<\/div><\/div>/g;
      let qMatch;
      while ((qMatch = qBlockRegex.exec(accHtml)) !== null) {
        items.push({
          difficulty: qMatch[1],
          q: qMatch[3].replace(/<[^>]+>/g, '').trim()
        });
      }
      return { type, items };
    }

    case 'cross': {
      const items = [];
      const refRegex = /<div class="refItem"><span class="refVerse">(.*?)<\/span><span class="refNote">(.*?)<\/span><\/div>/g;
      let refMatch;
      while ((refMatch = refRegex.exec(accHtml)) !== null) {
        items.push({
          ref: refMatch[1].trim(),
          note: refMatch[2].trim()
        });
      }
      return { type, items };
    }

    case 'illus': {
      const items = [];
      const illusRegex = /<div class="illusBlock"><strong>(.*?)<\/strong><p>(.*?)<\/p><\/div>/g;
      let illusMatch;
      while ((illusMatch = illusRegex.exec(accHtml)) !== null) {
        items.push({
          title: illusMatch[1].trim(),
          body: illusMatch[2].trim()
        });
      }
      return { type, items };
    }

    case 'obj': {
      const items = [];
      const objRegex = /<div class="qBlock"><div class="q">(.*?)<\/div><div class="a">(.*?)<\/div><\/div>/g;
      let objMatch;
      while ((objMatch = objRegex.exec(accHtml)) !== null) {
        items.push({
          q: objMatch[1].replace(/<[^>]+>/g, '').trim(),
          a: objMatch[2].replace(/<[^>]+>/g, '').trim()
        });
      }
      return { type, items };
    }

    case 'prep': {
      const items = [];
      const prepRegex = /<div class="prep-note">([\s\S]*?)<\/div>/g;
      let prepMatch;
      while ((prepMatch = prepRegex.exec(accHtml)) !== null) {
        const text = prepMatch[1].replace(/<[^>]+>/g, '').trim();
        if (text) items.push(text);
      }
      return { type, items };
    }

    case 'summary': {
      const takeawayMatch = bodyHtml.match(/<div class="sBox"><div class="sLabel">Main Takeaway<\/div><div class="sVal">([\s\S]*?)<\/div><\/div>/);
      const keyVerseMatch = bodyHtml.match(/<div class="sBox"><div class="sLabel">Key Verse<\/div><div class="sVal">([\s\S]*?)<\/div><\/div>/);
      const challengeMatch = bodyHtml.match(/<div class="sBox"><div class="sLabel">One-Sentence Challenge<\/div><div class="sVal">([\s\S]*?)<\/div><\/div>/);
      const actionMatch = bodyHtml.match(/<div class="sBox full"><div class="sLabel">Action Step<\/div><div class="sVal">([\s\S]*?)<\/div><\/div>/);

      return {
        type,
        takeaway: takeawayMatch ? takeawayMatch[1].trim() : '',
        keyVerse: keyVerseMatch ? keyVerseMatch[1].trim() : '',
        challenge: challengeMatch ? challengeMatch[1].trim() : '',
        actionStep: actionMatch ? actionMatch[1].trim() : ''
      };
    }

    default:
      // Prose sections (overview, outline, apply)
      return { type, html: bodyHtml };
  }
};

const main = () => {
  console.log('🔄 Extracting all weeks from HTML...\n');

  const weeks = extractWithRegex();

  const destDir = 'content/james/weeks';
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }

  console.log(`\n📝 Writing ${weeks.length} week files...\n`);

  weeks.forEach(week => {
    const fileName = `${String(week.n).padStart(2, '0')}-${week.title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')}.json`;
    const filePath = path.join(destDir, fileName);

    fs.writeFileSync(filePath, JSON.stringify(week, null, 2));
    console.log(`✓ Week ${week.n}: ${week.title}`);
  });

  console.log(`\n✅ Successfully extracted ${weeks.length} weeks!`);
};

main();
