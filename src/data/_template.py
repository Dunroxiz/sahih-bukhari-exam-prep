# -*- coding: utf-8 -*-
# Copy this file to e.g. src/data/part_<bookname>.py, fill in your questions,
# then register it in BOOKS inside scripts/build.js and run `npm run build`.

BOOK_QUESTIONS = [
    {
        "id": "book-1",
        "book_ur": "کتاب ...",
        "q_num": 1,
        "ref_label": "0000",  # Leave "" if no Hadith number was supplied
        "has_readhadith_commentary": False,  # Set True if ReadHadith has Urdu تشریح
        "original_q": "سوال کا مکمل متن یہاں لکھیں؟ (0000)",
        "english_q_gloss": "English translation/gloss of the examination question.",
        # Optional: uncomment if no Hadith # was supplied or there is a numbering note
        # "verification_note": "<strong>Verification Note:</strong> ...",
        "primary_hadiths": [
            {
                "number": 0,
                "url": "https://readhadith.app/hadith/bukhari-0000",
                "kitab_ar": "كتاب ...",
                "kitab_en": "Kitab-ul-...",
                "bab_ar": "باب ۱ : ...",
                "bab_ur": "باب کا اردو عنوان",
                "bab_en": "1. Chapter title in English",
                "bottom_ref": "صحیح البخاری, كتاب ..., باب نمبر ۱, حدیث نمبر ..., جلد نمبر ... صفحہ نمبر ...",
                # Optional chapter-heading commentary:
                # "bab_commentary_ar": "",
                # "bab_commentary_ur": "",
                "arabic": "مکمل عربی متن مع اعراب",
                "urdu": "مکمل اردو ترجمہ (ریڈ حدیث)",
                # Optional English translation if shown on ReadHadith:
                # "english_tr": "",
                "commentary_status": "unavailable",  # "present" | "partial" | "unavailable"
                # If commentary_status == "present":
                # "commentary_ref": "صحیح البخاری، جلد نمبر ...، صفحہ ...",
                # "commentary_ur": """<p>اردو تشریح یہاں درج کریں</p>"""
            }
        ],
        "explanation_en": """
<h5>1. Key Terms &amp; Background</h5>
<p>Detailed English explanation here.</p>
""",
        "exam_answer_ur": """<p>جامع اور امتحانی اردو جواب یہاں درج کریں۔</p>""",
        "memorize_essential": """<ul>
  <li><strong>Key point:</strong> ...</li>
</ul>""",
        "memorize_supp": """<ul>
  <li><strong>Context / Source note:</strong> ...</li>
</ul>"""
    }
]
