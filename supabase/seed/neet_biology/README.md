# NEET Biology PYQ Bank — Classified for CEE Prep Nepal

Extracted, cleaned, deduplicated, and classified from the uploaded 587-page NEET Biology MCQ Bank (`Q1`–`Q2689`) into CEE Prep Nepal's official MEC-aligned **Botany** and **Zoology** topic taxonomy defined in `supabase/migrations/0005_seed_syllabus_and_plans.sql`.

## Dataset Summary

- **Total valid exported MCQs:** **2586** (**1680 Botany** + **906 Zoology**)
- **Skipped / Incomplete / Diagram-missing / Chapter headers:** 96 (see [`SKIPPED_QUESTIONS.md`](./SKIPPED_QUESTIONS.md))
- **Exact duplicate repeats collapsed:** 7
- **Default workflow status:** `pending_review` (the source PDF provides answer keys without written explanations; admins review and add explanations before publishing per `supabase/migrations/0001_initial_schema.sql` and `0006_admin_question_test_rpcs.sql`).

## Classified Topic Breakdown

| Subject (`subject_slug`) | Unit | Topic (`topic_slug`) | Questions | CSV File |
| --- | --- | --- | ---: | --- |
| `botany` | Unit 5 | Developmental and Applied Botany (`applied-botany`) | 172 | [`topics/botany__applied-botany.csv`](./topics/botany__applied-botany.csv) |
| `botany` | Unit 3 | Cell Biology and Genetics (`cell-biology-genetics`) | 543 | [`topics/botany__cell-biology-genetics.csv`](./topics/botany__cell-biology-genetics.csv) |
| `botany` | Unit 2 | Ecology and Environment (`ecology-environment`) | 276 | [`topics/botany__ecology-environment.csv`](./topics/botany__ecology-environment.csv) |
| `botany` | Unit 4 | Plant Anatomy and Physiology (`plant-anatomy-physiology`) | 448 | [`topics/botany__plant-anatomy-physiology.csv`](./topics/botany__plant-anatomy-physiology.csv) |
| `botany` | Unit 1 | Basic Components of Life and Plant Diversity (`plant-diversity`) | 241 | [`topics/botany__plant-diversity.csv`](./topics/botany__plant-diversity.csv) |
| `zoology` | Unit 2 | Animal Diversity and Classification (`animal-classification`) | 137 | [`topics/zoology__animal-classification.csv`](./topics/zoology__animal-classification.csv) |
| `zoology` | Unit 4 | Animal Tissues (`animal-tissues`) | 38 | [`topics/zoology__animal-tissues.csv`](./topics/zoology__animal-tissues.csv) |
| `zoology` | Unit 6 | Adaptation, Animal Behavior and Applied Zoology (`applied-zoology`) | 38 | [`topics/zoology__applied-zoology.csv`](./topics/zoology__applied-zoology.csv) |
| `zoology` | Unit 5 | Human Biology, Physiology and Diseases (`human-biology-diseases`) | 520 | [`topics/zoology__human-biology-diseases.csv`](./topics/zoology__human-biology-diseases.csv) |
| `zoology` | Unit 1 | Origin and Evolution of Life (`origin-evolution`) | 124 | [`topics/zoology__origin-evolution.csv`](./topics/zoology__origin-evolution.csv) |
| `zoology` | Unit 3 | Study of Selected Organisms (Plasmodium, Earthworm, Frog) (`selected-organisms`) | 49 | [`topics/zoology__selected-organisms.csv`](./topics/zoology__selected-organisms.csv) |

## Available Files

- [`neet_biology_all.csv`](./neet_biology_all.csv) — Complete deduplicated Biology bank (all 2,586 questions)
- [`neet_biology_botany.csv`](./neet_biology_botany.csv) — Botany questions only
- [`neet_biology_zoology.csv`](./neet_biology_zoology.csv) — Zoology questions only
- `topics/<subject>__<topic_slug>.csv` — Recommended per-topic CSV files for batch import in Admin Portal (`/admin/questions`)
- [`SKIPPED_QUESTIONS.md`](./SKIPPED_QUESTIONS.md) — Transparent audit log of every skipped placeholder, missing-diagram item, malformed OCR item, and duplicate

## Importing into CEE Prep Nepal

1. Open **Admin Portal -> Questions (`/admin/questions`)** and use **Bulk CSV Import**.
2. Upload individual per-topic CSV files from `topics/*.csv` (uploading topic-by-topic keeps batch sizes between 38 and 543 rows, well suited for Supabase Free-tier statement timeouts).
3. Because imported rows use `status = pending_review` with empty `explanation`, admins should add/verify concise explanations and transition items to `approved` / `published` before adding them to live Mock Tests or Practice Pools.
