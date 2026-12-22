# Sahih al-Bukhari — Hadith Examination Preparation Project

A self-contained, zero-dependency study guide generator that compiles modular Sahih al-Bukhari Q&A files (sourced from [readhadith.app](https://readhadith.app/)) into a single printable, RTL-aware HTML file:

- **Output:** `Sahih-al-Bukhari-Exam-Preparation.html`

## Project Structure

```text
sahih-bukhari-exam-prep/
├── Sahih-al-Bukhari-Exam-Preparation.html   # Generated printable HTML study guide
├── package.json                             # `npm run build` shortcut
├── README.md                                # This guide
├── scripts/
│   └── build.js                             # Standalone Node.js builder (zero dependencies)
└── src/
    ├── styles.css                           # Typography, RTL, print & theme CSS
    └── data/
        ├── _template.py                     # Blank template for adding a new book/chapter
        ├── part_adahi.py                    # کتاب الاضاحی (4 questions)
        ├── part_ashriba1.py                 # کتاب الاشربہ (Q1–Q4)
        ├── part_ashriba2.py                 # کتاب الاشربہ (Q5–Q8)
        ├── part_marda.py                    # کتاب المرضیٰ (4 questions)
        └── part_revision.py                 # Final Revision Section (A–F)
```

## Current Settings

- **Sections per question:** A (Original Question), B (Primary Hadith from `readhadith.app` — Arabic, Urdu, and verbatim `تشریح` if available), C (Detailed English Explanation), D (Examination-Ready Urdu Answer), E (Points to Memorize).
- **Primary Hadiths only:** Supplementary narration cards and follow-up exam questions are excluded by default so each question stays focused on its assigned narration.
- **Final Revision Section (A–F):** Terminology, Hadith Reference Index, Incidents & Stories, Rulings, Wisdoms, and Last-Minute Revision Sheet.

## How to Rebuild

From this folder (requiring only Node.js):

```bash
npm run build
```

*(or directly: `node scripts/build.js`)*

## How to Add a New Book or Chapter

1. Copy `src/data/_template.py` to `src/data/part_<newbook>.py` and fill in the verified Arabic text, Urdu translation, `تشریح` (or mark `commentary_status: "unavailable"`), English explanation, Urdu exam answer, and revision notes.
2. In `scripts/build.js`:
   - Load your module near the top:
     ```js
     const NEWBOOK_QUESTIONS = loadPyModule('part_<newbook>.py', 'BOOK_QUESTIONS');
     ```
   - Add it to the `BOOKS` array in the order you want it displayed:
     ```js
     ['kitab-al-<newbook>', 'کتاب ...', 'Kitab al-... — Book of ...', NEWBOOK_QUESTIONS],
     ```
3. Add the matching quick-jump link in the `<div class="topbar-left">` section of `scripts/build.js` (optional) and update the tables/cards in `src/data/part_revision.py`.
4. Run `npm run build` and refresh `Sahih-al-Bukhari-Exam-Preparation.html` in your browser.
