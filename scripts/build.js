const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'src', 'data');
const STYLES_FILE = path.join(ROOT, 'src', 'styles.css');
const OUT_FILE = path.join(ROOT, 'Sahih-al-Bukhari-Exam-Preparation.html');
const INDEX_FILE = path.join(ROOT, 'index.html');

function loadPyModule(filename, varName) {
  let src = fs.readFileSync(path.join(DATA_DIR, filename), 'utf8');
  src = src.replace(/^#.*$/gm, '');
  src = src.replace(/"""([\s\S]*?)"""/g, (_, inner) => JSON.stringify(inner));
  src = src.replace(/:\s*True\b/g, ': true').replace(/:\s*False\b/g, ': false').replace(/:\s*None\b/g, ': null');
  src = src.replace(/^([A-Z_0-9]+)\s*=/gm, 'var $1 =');
  const sandbox = {};
  vm.runInNewContext(src, sandbox, { filename });
  if (sandbox[varName] === undefined) {
    throw new Error(`Could not find ${varName} in ${filename}`);
  }
  return sandbox[varName];
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatQuestionHtml(text) {
  const s = String(text ?? '');
  // Split out double-quoted Arabic segments first, keeping quotes visible
  const parts = s.split(/("[^"]+")/g);
  return parts.map(part => {
    if (part.startsWith('"') && part.endsWith('"') && /[\u0600-\u06FF]/.test(part)) {
      return `<span class="inline-ar" dir="rtl" lang="ar">${part}</span>`;
    }
    // Wrap any unquoted consecutive words that contain Arabic tashkeel (harakat)
    // e.g. الْمُجَاهِرِينَ or كَأَنَّهُ كَرِهَهَا
    return part.replace(/((?:[\u0600-\u06FF\u064B-\u065F\u0670\uFDFD\uFDFA]+[\u064B-\u065F\u0670][\u0600-\u06FF\u064B-\u065F\u0670\uFDFD\uFDFA]*)(?:\s+[\u0600-\u06FF\u064B-\u065F\u0670\uFDFD\uFDFA]+[\u064B-\u065F\u0670][\u0600-\u06FF\u064B-\u065F\u0670\uFDFD\uFDFA]*)*)/g,
      '<span class="inline-ar" dir="rtl" lang="ar">$1</span>');
  }).join('');
}

// ---------------------------------------------------------------------------
// Load chapters/books (add new chapters here)
// ---------------------------------------------------------------------------
const ADAHI_QUESTIONS = loadPyModule('part_adahi.py', 'ADAHI_QUESTIONS');
const ASHRIBA_PART1 = loadPyModule('part_ashriba1.py', 'ASHRIBA_PART1');
const ASHRIBA_PART2 = loadPyModule('part_ashriba2.py', 'ASHRIBA_PART2');
const MARDA_QUESTIONS = loadPyModule('part_marda.py', 'MARDA_QUESTIONS');
const TIBB_QUESTIONS = loadPyModule('part_tibb.py', 'TIBB_QUESTIONS');
const LIBAS_QUESTIONS = loadPyModule('part_libas.py', 'LIBAS_QUESTIONS');
const ADAB_PART1 = loadPyModule('part_adab1.py', 'ADAB_PART1');
const ADAB_PART2 = loadPyModule('part_adab2.py', 'ADAB_PART2');
const ADAB_PART3 = loadPyModule('part_adab3.py', 'ADAB_PART3');
const ISTIDHAN_QUESTIONS = loadPyModule('part_istidhan.py', 'ISTIDHAN_QUESTIONS');
const REVISION_HTML = loadPyModule('part_revision.py', 'REVISION_HTML');

const BOOKS = [
  ['kitab-al-adahi', 'کتاب الاضاحی', 'Kitab al-Adahi — Book of Sacrifices', ADAHI_QUESTIONS],
  ['kitab-al-ashriba', 'کتاب الاشربہ', 'Kitab al-Ashriba — Book of Drinks', [...ASHRIBA_PART1, ...ASHRIBA_PART2]],
  ['kitab-al-marda', 'کتاب المرضیٰ', 'Kitab al-Marda — Book of Patients', MARDA_QUESTIONS],
  ['kitab-al-tibb', 'کتاب الطب', 'Kitab al-Tibb — Book of Medicine', TIBB_QUESTIONS],
  ['kitab-al-libas', 'کتاب اللباس', 'Kitab al-Libas — Book of Dress', LIBAS_QUESTIONS],
  ['kitab-al-adab', 'کتاب الادب', 'Kitab al-Adab — Book of Good Manners', [...ADAB_PART1, ...ADAB_PART2, ...ADAB_PART3]],
  ['kitab-al-istidhan', 'کتاب الاستئذان', "Kitab al-Isti'dhan — Book of Asking Permission", ISTIDHAN_QUESTIONS],
];

// ---------------------------------------------------------------------------
// Renderers
// ---------------------------------------------------------------------------
function renderHadithCard(h) {
  const babComm = (h.bab_commentary_ar || h.bab_commentary_ur)
    ? `<div class="sub-box bab-comm-box">
         <div class="sub-box-label">تشریح الباب (Chapter Heading Note) — ReadHadith</div>
         ${h.bab_commentary_ar ? `<div class="arabic-text" dir="rtl" lang="ar">${h.bab_commentary_ar}</div>` : ''}
         ${h.bab_commentary_ur ? `<div class="urdu-text" dir="rtl" lang="ur">${h.bab_commentary_ur}</div>` : ''}
       </div>`
    : '';

  const commStatus = h.commentary_status || 'unavailable';
  let commHtml = '';
  if (commStatus === 'present' && h.commentary_ur) {
    commHtml = `<details class="sub-box comm-box">
      <summary class="sub-box-label comm-summary"><span>اردو تشریح (Verbatim Commentary from ReadHadith) ${h.commentary_ref ? `<span class="comm-ref">— ${esc(h.commentary_ref)}</span>` : ''}</span></summary>
      <div class="urdu-text commentary-body" dir="rtl" lang="ur">${h.commentary_ur}</div>
    </details>`;
  } else if (commStatus === 'partial') {
    commHtml = `<div class="sub-box comm-note">
      <div class="sub-box-label">Commentary Status on ReadHadith</div>
      <p>${h.commentary_note || ''}</p>
    </div>`;
  } else {
    commHtml = `<div class="sub-box comm-note">
      <div class="sub-box-label">Commentary Status on ReadHadith</div>
      <p><strong>No Urdu commentary (<code>تشریح</code>) is available on ReadHadith for Sahih al-Bukhari ${esc(h.number)}.</strong> No commentary has been fabricated; explanations below are clearly separated as text-based analysis and supplementary scholarly notes.</p>
    </div>`;
  }

  const engTr = h.english_tr
    ? `<div class="sub-box eng-tr-box">
         <div class="sub-box-label">English Translation (as shown on ReadHadith)</div>
         <p>${h.english_tr}</p>
       </div>`
    : '';

  const babUrLine = h.bab_ur ? ` / <span dir="rtl" lang="ur">${h.bab_ur}</span>` : '';

  return `
  <div class="hadith-card">
    <div class="hadith-meta">
      <div class="meta-top">
        <span class="badge badge-primary">Primary Narration</span>
        <strong class="hadith-num">Sahih al-Bukhari #${esc(h.number)}</strong>
        <a class="source-link" href="${esc(h.url)}" target="_blank" rel="noopener noreferrer">${esc(h.url)} ↗</a>
      </div>
      <div class="meta-grid">
        <div><strong>Collection:</strong> Sahih al-Bukhari (صحیح البخاری)</div>
        <div><strong>Kitab:</strong> <span dir="rtl" lang="ar">${h.kitab_ar}</span> (${esc(h.kitab_en)})</div>
        <div class="meta-wide"><strong>Bab:</strong> <span dir="rtl" lang="ar">${h.bab_ar}</span>${babUrLine}<br><span class="meta-en">${esc(h.bab_en)}</span></div>
        ${h.bottom_ref ? `<div class="meta-wide"><strong>ReadHadith Ref:</strong> <span dir="rtl" lang="ur">${h.bottom_ref}</span></div>` : ''}
      </div>
    </div>
    ${babComm}
    <div class="sub-box arabic-box">
      <div class="sub-box-label">Arabic Text (المتن العربي)</div>
      <div class="arabic-text" dir="rtl" lang="ar">${h.arabic}</div>
    </div>
    <div class="sub-box urdu-tr-box">
      <div class="sub-box-label">Urdu Translation (اردو ترجمہ — ReadHadith)</div>
      <div class="urdu-text" dir="rtl" lang="ur">${h.urdu}</div>
    </div>
    ${engTr}
    ${commHtml}
  </div>`;
}

function renderQuestion(q) {
  const primaryHtml = (q.primary_hadiths || []).map(h => renderHadithCard(h)).join('');
  const discrepancyHtml = q.verification_note
    ? `<div class="callout callout-amber">
         <div class="callout-title">Source &amp; Numbering Verification Note</div>
         <div>${q.verification_note}</div>
       </div>`
    : '';
  const refTag = q.ref_label ? `(${q.ref_label})` : '(No Hadith # supplied)';
  const commPill = q.has_readhadith_commentary
    ? '<span class="pill pill-green">تشریح verified</span>'
    : '<span class="pill pill-slate">No تشریح on ReadHadith</span>';

  return `
  <article class="question-block" id="${q.id}">
    <div class="q-header">
      <div class="q-header-top">
        <span class="q-book-tag" dir="rtl" lang="ur">${q.book_ur} • سوال ${q.q_num}</span>
        <span class="q-ref-tag">${esc(refTag)}</span>
        ${commPill}
      </div>
      <h3 class="q-title-ur" dir="rtl" lang="ur">${q.q_num}. ${formatQuestionHtml(q.original_q)}</h3>
      <div class="q-title-en">${q.english_q_gloss}</div>
      ${discrepancyHtml}
    </div>
    <section class="q-section section-b">
      <h4 class="sec-heading"><span class="sec-letter">A</span> Relevant Hadith from Sahih al-Bukhari</h4>
      ${primaryHtml}
    </section>
    <section class="q-section section-c">
      <h4 class="sec-heading"><span class="sec-letter">B</span> Detailed Explanation (English)</h4>
      <div class="english-body">${q.explanation_en}</div>
    </section>
    <section class="q-section section-d">
      <h4 class="sec-heading"><span class="sec-letter">C</span> Examination-Ready Answer (Urdu) — <span dir="rtl" lang="ur">امتحانی جواب</span></h4>
      <div class="urdu-exam-box" dir="rtl" lang="ur">${q.exam_answer_ur}</div>
    </section>
    <section class="q-section section-e">
      <h4 class="sec-heading"><span class="sec-letter">D</span> Important Points to Memorize</h4>
      <div class="memorize-grid">
        <div class="mem-card mem-essential">
          <h5>Essential Examination Points</h5>
          ${q.memorize_essential}
        </div>
        <div class="mem-card mem-supp">
          <h5>Supplementary &amp; Context Notes</h5>
          ${q.memorize_supp}
        </div>
      </div>
    </section>
  </article>`;
}

function renderToc() {
  const items = BOOKS.map(([bookId, bookUr, bookEn, qs]) => {
    const qLinks = qs.map(q => {
      const ref = q.ref_label ? ` (${q.ref_label})` : ' (No #)';
      const dot = q.has_readhadith_commentary ? '●' : '○';
      const cls = q.has_readhadith_commentary ? 'dot-yes' : 'dot-no';
      const title = q.has_readhadith_commentary ? 'ReadHadith commentary verified' : 'No ReadHadith commentary on page';
      return `<li><a href="#${q.id}"><span class="${cls}" title="${title}">${dot}</span><span class="toc-q-ur" dir="rtl" lang="ur">${q.q_num}. ${formatQuestionHtml(q.original_q)}</span><span class="toc-ref">${esc(ref)}</span></a></li>`;
    }).join('');
    return `<div class="toc-book">
      <a class="toc-book-head" href="#${bookId}">
        <span dir="rtl" lang="ur">${bookUr}</span>
        <span class="toc-book-en">${bookEn} (${qs.length} Qs)</span>
      </a>
      <ul class="toc-list">${qLinks}</ul>
    </div>`;
  }).join('');

  return `<nav class="toc-panel" id="toc">
    <h2>Table of Contents &amp; Source Verification Status</h2>
    <p class="toc-legend">
      <span class="dot-yes">●</span> Urdu commentary (<code>تشریح</code>) verified on ReadHadith &nbsp;|&nbsp;
      <span class="dot-no">○</span> No <code>تشریح</code> on ReadHadith (explicitly noted; based on verified Hadith text + clearly labeled scholarly context)
    </p>
    <div class="toc-grid">${items}</div>
    <div class="toc-rev-bar">
      <strong>Final Examination Revision Section:</strong>
      <a href="#rev-a">A. Terminology</a>
      <a href="#rev-b">B. Hadith Index</a>
      <a href="#rev-c">C. Incidents &amp; Stories</a>
      <a href="#rev-d">D. Rulings</a>
      <a href="#rev-e">E. Wisdoms</a>
      <a href="#rev-f">F. Last-Minute Sheet</a>
    </div>
  </nav>`;
}

// ---------------------------------------------------------------------------
// Assemble HTML
// ---------------------------------------------------------------------------
const css = fs.readFileSync(STYLES_FILE, 'utf8');
const bodyParts = [];
const kitabNavButtons = BOOKS.map(([bookId, , bookEn, qs]) => {
  const shortName = bookEn.split('—')[0].replace(/^Kitab\s+(al-|ul-)?/i, '').trim();
  return `<button class="btn-kitab" data-panel="panel-${bookId}" onclick="togglePanel('panel-${bookId}')" aria-expanded="false">${esc(shortName)} (${qs.length}) ▾</button>`;
}).join('\n        ');

const kitabPanels = BOOKS.map(([bookId, bookUr, bookEn, qs]) => {
  const rows = qs.map(q => {
    const refBadge = q.ref_label ? `<span class="kitab-q-ref">${esc(q.ref_label)}</span>` : '';
    return `<li><a class="kitab-q-item" href="#${q.id}" onclick="closePanels()">
      <span class="kitab-q-num">Q${q.q_num}</span>
      ${refBadge}
      <span class="kitab-q-ur" dir="rtl" lang="ur">${q.q_num}. ${formatQuestionHtml(q.original_q)}</span>
    </a></li>`;
  }).join('\n        ');
  return `<div class="kitab-panel" id="panel-${bookId}">
      <div class="kitab-panel-head">
        <a class="kitab-panel-title" href="#${bookId}" onclick="closePanels()">Jump to ${esc(bookEn)} ↗</a>
        <span class="kitab-panel-title-ur" dir="rtl" lang="ur">${bookUr}</span>
      </div>
      <ul class="kitab-q-list">
        ${rows}
      </ul>
    </div>`;
}).join('\n      ');

const revisionPanel = `<div class="kitab-panel" id="panel-revision">
      <div class="kitab-panel-head">
        <a class="kitab-panel-title" href="#final-revision" onclick="closePanels()">Jump to Final Revision Section ↗</a>
        <span class="kitab-panel-title-ur" dir="rtl" lang="ur">آخری امتحانی دہرائی</span>
      </div>
      <div class="kitab-rev-grid">
        <a class="kitab-rev-link" href="#rev-a" onclick="closePanels()">A. Important Terminology</a>
        <a class="kitab-rev-link" href="#rev-b" onclick="closePanels()">B. Hadith Reference Index</a>
        <a class="kitab-rev-link" href="#rev-c" onclick="closePanels()">C. Key Incidents &amp; Stories</a>
        <a class="kitab-rev-link" href="#rev-d" onclick="closePanels()">D. Rulings, Conditions &amp; Exceptions</a>
        <a class="kitab-rev-link" href="#rev-e" onclick="closePanels()">E. Core Wisdoms</a>
        <a class="kitab-rev-link" href="#rev-f" onclick="closePanels()">F. Last-Minute Revision Sheet</a>
      </div>
    </div>`;

let totalQ = 0;
for (const [bookId, bookUr, bookEn, qs] of BOOKS) {
  totalQ += qs.length;
  bodyParts.push(`<div class="book-divider" id="${bookId}">
    <div class="book-divider-ar" dir="rtl" lang="ar">${bookUr}</div>
    <div class="book-divider-en">${bookEn}</div>
  </div>`);
  for (const q of qs) bodyParts.push(renderQuestion(q));
}

const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Sahih al-Bukhari - Hadith Examination Preparation</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&family=Crimson+Pro:ital,wght@0,400;0,600;0,700;1,400&family=Inter:wght@400;500;600;700&family=Noto+Naskh+Arabic:wght@400;500;600;700&family=Noto+Nastaliq+Urdu:wght@400;500;600;700&family=Scheherazade+New:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>${css}</style>
</head>
<body>
  <div class="sticky-header-wrap" id="sticky-header-wrap">
    <div class="topbar">
      <div class="topbar-mobile-row">
        <span class="topbar-brand">Sahih al-Bukhari</span>
        <div class="mobile-controls">
          <button class="btn" id="btn-theme-mobile" onclick="toggleTheme()" title="Toggle dark/light mode" style="padding:4px 8px;font-size:0.84rem;">🌙</button>
          <button class="btn-mobile-menu" id="btn-mobile-menu" onclick="toggleMobileMenu()" aria-expanded="false" aria-controls="topbar-collapsible">☰ Menu</button>
        </div>
      </div>
      <div class="topbar-collapsible" id="topbar-collapsible">
        <div class="topbar-left">
          <a href="#toc" onclick="closePanels();closeMobileMenu()">TOC</a>
          ${kitabNavButtons}
          <button class="btn-kitab" data-panel="panel-revision" onclick="togglePanel('panel-revision')" aria-expanded="false">Revision ▾</button>
        </div>
        <div class="topbar-actions">
          <button class="btn active" id="btn-all" onclick="setMode('all')">All</button>
          <button class="btn" id="btn-ur" onclick="setMode('urdu')">Urdu Focus</button>
          <button class="btn" id="btn-en" onclick="setMode('english')">English Focus</button>
          <button class="btn desktop-theme-btn" id="btn-theme" onclick="toggleTheme()" title="Toggle dark/light mode">🌙 Dark</button>
          <button class="btn btn-print" onclick="window.print()">Print / Save PDF</button>
        </div>
      </div>
    </div>
    <nav class="q-drawer" id="q-drawer" aria-label="Questions by Kitab">
      ${kitabPanels}
      ${revisionPanel}
    </nav>
  </div>

  <main class="container">
    <header class="cover">
      <div class="cover-kicker">Jamia-Level Hadith Examination Preparation</div>
      <h1>Sahih al-Bukhari — Hadith Examination Preparation</h1>
      <p class="cover-subtitle-ur" dir="rtl" lang="ur">صحیح البخاری — ${BOOKS.map(b => b[1]).join('، ')} (مکمل تحقیقی و امتحانی مطالعہ)</p>
      <div class="cover-meta">
        <div><strong>Primary Source</strong><a href="https://readhadith.app/" target="_blank" rel="noopener noreferrer">readhadith.app</a> (Sahih al-Bukhari only)</div>
        <div><strong>Total Questions</strong>${totalQ} Examination Questions (${BOOKS.length} Books)</div>
        <div><strong>Structure per Question</strong>Sections A–D (Hadith, Eng Explanation, Urdu Exam Answer, Notes)</div>
        <div><strong>Prepared Date</strong>December 22, 2026</div>
      </div>
    </header>

    ${renderToc()}
    ${bodyParts.join('\n')}
    ${REVISION_HTML}

    <footer class="footer">
      Compiled exclusively from verified Sahih al-Bukhari narrations and available Urdu commentaries (تشریح) on
      <a href="https://readhadith.app/" target="_blank" rel="noopener noreferrer">readhadith.app</a>.
      Where a narration had no Urdu commentary on ReadHadith, that limitation is explicitly documented and never fabricated.
    </footer>
  </main>

  <script>
    let activePanelId = null;
    function closeMobileMenu() {
      const m = document.getElementById('topbar-collapsible');
      const b = document.getElementById('btn-mobile-menu');
      if (m) m.classList.remove('open');
      if (b) { b.classList.remove('active'); b.setAttribute('aria-expanded', 'false'); b.textContent = '☰ Menu'; }
    }
    function toggleMobileMenu() {
      const m = document.getElementById('topbar-collapsible');
      const b = document.getElementById('btn-mobile-menu');
      if (!m || !b) return;
      const open = !m.classList.contains('open');
      m.classList.toggle('open', open);
      b.classList.toggle('active', open);
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.textContent = open ? '✕ Close' : '☰ Menu';
      if (!open) closePanels();
    }
    function closePanels(keepMobile) {
      const drawer = document.getElementById('q-drawer');
      drawer.classList.remove('open');
      document.querySelectorAll('.kitab-panel').forEach(p => p.classList.remove('open'));
      document.querySelectorAll('.btn-kitab').forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-expanded', 'false');
        b.textContent = b.textContent.replace('▴', '▾');
      });
      activePanelId = null;
      if (!keepMobile) closeMobileMenu();
    }
    function togglePanel(panelId) {
      if (activePanelId === panelId) {
        closePanels(true);
        return;
      }
      closePanels(true);
      const drawer = document.getElementById('q-drawer');
      const panel = document.getElementById(panelId);
      const btn = document.querySelector('[data-panel="' + panelId + '"]');
      if (panel && btn) {
        drawer.classList.add('open');
        panel.classList.add('open');
        btn.classList.add('active');
        btn.setAttribute('aria-expanded', 'true');
        btn.textContent = btn.textContent.replace('▾', '▴');
        activePanelId = panelId;
      }
    }
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closePanels(); });
    document.addEventListener('click', e => {
      const wrap = document.getElementById('sticky-header-wrap');
      if (wrap && !wrap.contains(e.target)) closePanels();
    });
    function applyThemeButtons(dark) {
      const btn = document.getElementById('btn-theme');
      const mBtn = document.getElementById('btn-theme-mobile');
      if (btn) { btn.textContent = dark ? '☀️ Light' : '🌙 Dark'; btn.classList.toggle('active', dark); }
      if (mBtn) { mBtn.textContent = dark ? '☀️' : '🌙'; mBtn.classList.toggle('active', dark); }
    }
    function toggleTheme() {
      const dark = document.body.classList.toggle('dark-mode');
      applyThemeButtons(dark);
      try { localStorage.setItem('bukhari-theme', dark ? 'dark' : 'light'); } catch (e) {}
    }
    (function initTheme() {
      try {
        if (localStorage.getItem('bukhari-theme') === 'dark') {
          document.body.classList.add('dark-mode');
          applyThemeButtons(true);
        }
      } catch (e) {}
    })();
    function setMode(mode) {
      document.body.classList.remove('mode-urdu', 'mode-english');
      ['btn-all', 'btn-ur', 'btn-en'].forEach(id => document.getElementById(id).classList.remove('active'));
      if (mode === 'urdu') {
        document.body.classList.add('mode-urdu');
        document.getElementById('btn-ur').classList.add('active');
      } else if (mode === 'english') {
        document.body.classList.add('mode-english');
        document.getElementById('btn-en').classList.add('active');
      } else {
        document.getElementById('btn-all').classList.add('active');
      }
    }
  </script>
</body>
</html>`;

fs.writeFileSync(OUT_FILE, fullHtml, 'utf8');
fs.writeFileSync(INDEX_FILE, fullHtml, 'utf8');
const readhadithLinks = (fullHtml.match(/https:\/\/readhadith\.app\/hadith\/bukhari-\d+/g) || []);
console.log(`SUCCESS: Built ${OUT_FILE} and ${INDEX_FILE} (${fullHtml.length.toLocaleString()} chars, ${totalQ} questions, ${BOOKS.length} books, ${new Set(readhadithLinks).size} unique ReadHadith URLs)`);
