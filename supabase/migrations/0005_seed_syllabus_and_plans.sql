-- CEE Prep Nepal: 0005_seed_syllabus_and_plans.sql
-- Seeds programs, MECEE-BL subjects & syllabus topics, NPR subscription plans, and default public platform settings.

INSERT INTO public.programs (code, name, description, display_order)
VALUES
  ('MBBS', 'MBBS', 'Bachelor of Medicine, Bachelor of Surgery', 1),
  ('BDS', 'BDS', 'Bachelor of Dental Surgery', 2),
  ('BSC_NURSING', 'BSc Nursing', 'Bachelor of Science in Nursing', 3)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.plans (code, name, description, price_npr, duration_days, features, display_order)
VALUES
  (
    'monthly',
    'Monthly Premium',
    '30-day full access to unlimited mock tests, topic practice, and analytics.',
    200.00,
    30,
    '["Unlimited published mock tests", "Unlimited subject & topic practice", "Custom practice builder", "Weak-topic identification", "Performance analytics"]'::jsonb,
    1
  ),
  (
    'two_month',
    'Two-Month Premium',
    '60-day intensive preparation pass covering full mock cycles and analytics.',
    350.00,
    60,
    '["All Premium features for 60 days", "Saves NPR 50 over monthly renewals", "Unlimited mock examinations", "Topic-wise & weak-topic drills", "Full score & accuracy trends"]'::jsonb,
    2
  ),
  (
    'six_month',
    'Six-Month Premium',
    '180-day complete entrance cycle pass from early revision to final drills.',
    1000.00,
    180,
    '["All Premium features for 180 days", "Saves NPR 200 over monthly renewals", "Unlimited mock examinations", "Immediate & end-of-session practice modes", "Long-term progress analytics"]'::jsonb,
    3
  )
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price_npr = EXCLUDED.price_npr,
  duration_days = EXCLUDED.duration_days,
  features = EXCLUDED.features,
  display_order = EXCLUDED.display_order;

INSERT INTO public.subjects (slug, name, blueprint_question_count, blueprint_marks, description, display_order)
VALUES
  ('physics', 'Physics', 50, 50, 'Mechanics, Heat & Thermodynamics, Optics, Electricity & Magnetism, Waves, Electrostatics, Modern Physics & Electronics.', 1),
  ('chemistry', 'Chemistry', 50, 50, 'General & Physical Chemistry, Inorganic Chemistry, Organic Chemistry & Biomolecules.', 2),
  ('botany', 'Botany', 40, 40, 'Plant Diversity, Ecology & Environment, Cell Biology & Genetics, Plant Anatomy & Physiology, Applied Botany.', 3),
  ('zoology', 'Zoology', 40, 40, 'Origin & Evolution, Classification, Selected Organisms, Animal Tissues, Human Biology & Diseases, Applied Zoology.', 4),
  ('mental-agility', 'Mental Agility Test', 20, 20, 'Verbal Reasoning, Numerical Reasoning, Logical Sequencing, and Spatial / Abstract Reasoning.', 5)
ON CONFLICT (slug) DO NOTHING;

-- Seed official MECEE-BL topics per subject
WITH subj AS (SELECT id, slug FROM public.subjects)
INSERT INTO public.topics (subject_id, name, slug, syllabus_unit, display_order)
SELECT s.id, t.name, t.slug, t.unit, t.ord
FROM subj s
JOIN (
  VALUES
    ('physics', 'Mechanics', 'mechanics', 'Unit 1', 1),
    ('physics', 'Heat and Thermodynamics', 'heat-thermodynamics', 'Unit 2', 2),
    ('physics', 'Geometrical and Physical Optics', 'optics', 'Unit 3', 3),
    ('physics', 'Current Electricity and Magnetism', 'electricity-magnetism', 'Unit 4', 4),
    ('physics', 'Sound Waves, Electrostatics and Capacitors', 'waves-electrostatics', 'Unit 5', 5),
    ('physics', 'Modern and Nuclear Physics', 'modern-nuclear-physics', 'Unit 6', 6),
    ('physics', 'Solid State and Semiconductor Devices', 'semiconductors', 'Unit 7', 7),
    ('physics', 'Particle Physics, Energy and Universe', 'particle-physics-universe', 'Unit 8', 8),

    ('chemistry', 'General and Physical Chemistry', 'general-physical-chemistry', 'Unit 1', 1),
    ('chemistry', 'States of Matter, Thermodynamics and Kinetics', 'thermodynamics-kinetics', 'Unit 2', 2),
    ('chemistry', 'Chemical Equilibrium, Ionic Equilibrium and Electrochemistry', 'equilibrium-electrochemistry', 'Unit 3', 3),
    ('chemistry', 'Inorganic Chemistry (Metallurgy, s-Block and p-Block)', 'inorganic-s-p-block', 'Unit 4', 4),
    ('chemistry', 'Transition Elements and Coordination Compounds', 'd-block-coordination', 'Unit 5', 5),
    ('chemistry', 'Organic Principles and Hydrocarbons', 'hydrocarbons', 'Unit 6', 6),
    ('chemistry', 'Organic Functional Groups', 'functional-groups', 'Unit 7', 7),
    ('chemistry', 'Biomolecules and Polymers', 'biomolecules-polymers', 'Unit 8', 8),

    ('botany', 'Basic Components of Life and Plant Diversity', 'plant-diversity', 'Unit 1', 1),
    ('botany', 'Ecology and Environment', 'ecology-environment', 'Unit 2', 2),
    ('botany', 'Cell Biology and Genetics', 'cell-biology-genetics', 'Unit 3', 3),
    ('botany', 'Plant Anatomy and Physiology', 'plant-anatomy-physiology', 'Unit 4', 4),
    ('botany', 'Developmental and Applied Botany', 'applied-botany', 'Unit 5', 5),

    ('zoology', 'Origin and Evolution of Life', 'origin-evolution', 'Unit 1', 1),
    ('zoology', 'Animal Diversity and Classification', 'animal-classification', 'Unit 2', 2),
    ('zoology', 'Study of Selected Organisms (Plasmodium, Earthworm, Frog)', 'selected-organisms', 'Unit 3', 3),
    ('zoology', 'Animal Tissues', 'animal-tissues', 'Unit 4', 4),
    ('zoology', 'Human Biology, Physiology and Diseases', 'human-biology-diseases', 'Unit 5', 5),
    ('zoology', 'Adaptation, Animal Behavior and Applied Zoology', 'applied-zoology', 'Unit 6', 6),

    ('mental-agility', 'Verbal Reasoning', 'verbal-reasoning', 'Unit 1', 1),
    ('mental-agility', 'Numerical Reasoning', 'numerical-reasoning', 'Unit 2', 2),
    ('mental-agility', 'Logical Sequencing', 'logical-sequencing', 'Unit 3', 3),
    ('mental-agility', 'Spatial and Abstract Reasoning', 'spatial-abstract-reasoning', 'Unit 4', 4)
) AS t(subject_slug, name, slug, unit, ord)
  ON s.slug = t.subject_slug
ON CONFLICT (subject_id, slug) DO NOTHING;

INSERT INTO public.platform_settings (key, value, description, is_public)
VALUES
  (
    'bank_transfer_instructions',
    '{
      "enabled": true,
      "bank_name": "Configure Official Bank Account in Admin Settings",
      "account_name": "CEE Prep Nepal",
      "account_number": "CONFIGURE-IN-ADMIN-SETTINGS",
      "branch": "Kathmandu",
      "instructions": "Transfer exact plan NPR amount and upload receipt or enter transaction reference ID for admin verification."
    }'::jsonb,
    'Manual bank transfer details displayed during checkout when direct gateways are disabled.',
    true
  ),
  (
    'exam_disclaimer',
    '{
      "text": "CEE Prep Nepal is an independent educational preparation platform. It is not affiliated with, endorsed by or operated by the Medical Education Commission or the Government of Nepal."
    }'::jsonb,
    'Mandatory non-affiliation legal disclaimer.',
    true
  ),
  (
    'maintenance_mode',
    '{"enabled": false, "message": ""}'::jsonb,
    'Platform maintenance banner toggle.',
    true
  )
ON CONFLICT (key) DO NOTHING;
