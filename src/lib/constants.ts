export const APP_NAME = import.meta.env.VITE_APP_NAME || 'CEE Prep Nepal';
export const APP_URL = import.meta.env.VITE_APP_URL || 'https://ceeprepnepal.com';
export const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || 'support@ceeprepnepal.com';

export const OFFICIAL_DISCLAIMER =
  'CEE Prep Nepal is an independent educational preparation platform. It is not affiliated with, endorsed by or operated by the Medical Education Commission or the Government of Nepal.';

export const EXAM_BLUEPRINT = {
  totalQuestions: 200,
  totalMarks: 200,
  durationMinutes: 180,
  correctMark: 1,
  incorrectPenalty: 0.25,
  unansweredMark: 0,
  subjects: [
    {
      slug: 'physics',
      name: 'Physics',
      questions: 50,
      marks: 50,
      summary: 'Mechanics, Heat & Thermodynamics, Optics, Electricity & Magnetism, Waves, Electrostatics, Modern & Nuclear Physics, Electronics.',
      topics: [
        'Mechanics (Units, Kinematics, Laws of Motion, Work/Energy, Gravitation, Rotational Motion, SHM, Elasticity & Fluids)',
        'Heat and Thermodynamics (Thermal Expansion, Calorimetry, Heat Transfer, Laws of Thermodynamics, Kinetic Theory)',
        'Geometrical and Physical Optics (Reflection, Refraction, Prisms, Lenses, Interference, Diffraction, Polarization)',
        'Current Electricity and Magnetism (Ohm’s Law, Kirchhoff’s Laws, Magnetic Effects, Electromagnetic Induction)',
        'Sound Waves, Electrostatics and Capacitors (Wave Motion, Doppler Effect, Coulomb’s Law, Potential, Capacitance)',
        'Modern and Nuclear Physics (Photoelectric Effect, X-Rays, Atomic Structure, Radioactivity, Fission & Fusion)',
        'Solid State and Semiconductor Devices (Energy Bands, Diodes, Rectifiers, Transistors)',
        'Particle Physics, Sources of Energy and Universe',
      ],
    },
    {
      slug: 'chemistry',
      name: 'Chemistry',
      questions: 50,
      marks: 50,
      summary: 'General & Physical Chemistry, Inorganic Chemistry (s/p/d-block, Metallurgy, Coordination), and Organic Chemistry & Biomolecules.',
      topics: [
        'General & Physical Chemistry (Stoichiometry, Atomic Structure, Periodicity, Chemical Bonding & VSEPR, Redox)',
        'States of Matter, Thermodynamics & Chemical Kinetics',
        'Chemical & Ionic Equilibrium (Acids, Bases, pH, Buffers, Solubility Product) and Electrochemistry',
        'Inorganic Chemistry (Metallurgy, s-Block Elements, p-Block Boron/Carbon/Nitrogen/Oxygen/Halogen Families)',
        'Transition Elements (d-Block), Coordination Compounds and Environmental Chemistry',
        'Organic Chemistry Fundamentals & Hydrocarbons (Alkanes, Alkenes, Alkynes, Aromatic Compounds)',
        'Functional Groups (Haloalkanes, Alcohols, Phenols, Ethers, Aldehydes, Ketones, Carboxylic Acids, Amines)',
        'Biomolecules (Carbohydrates, Proteins, Nucleic Acids, Lipids) and Polymers',
      ],
    },
    {
      slug: 'botany',
      name: 'Botany',
      questions: 40,
      marks: 40,
      summary: 'Plant Diversity, Ecology & Environment, Cell Biology & Genetics, Plant Anatomy & Physiology, and Applied Botany.',
      topics: [
        'Basic Components of Life and Biodiversity (Viruses, Bacteria, Cyanobacteria, Fungi, Algae, Bryophytes, Pteridophytes, Gymnosperms, Angiosperms)',
        'Ecology and Environment (Ecosystems, Ecological Pyramids, Biogeochemical Cycles, Succession, Conservation)',
        'Cell Biology and Genetics (Cell Organelles, Mitosis & Meiosis, Mendelian Genetics, Linkage, Mutation, DNA)',
        'Plant Anatomy and Physiology (Tissues, Root/Stem/Leaf Anatomy, Transpiration, Photosynthesis, Respiration, Plant Hormones)',
        'Developmental and Applied Botany (Reproduction in Flowering Plants, Tissue Culture, Plant Breeding)',
      ],
    },
    {
      slug: 'zoology',
      name: 'Zoology',
      questions: 40,
      marks: 40,
      summary: 'Origin & Evolution, Animal Classification, Selected Organisms, Animal Tissues, Human Biology & Diseases, and Applied Zoology.',
      topics: [
        'Biology, Origin and Evolution of Life (Origin Theories, Lamarckism, Darwinism, Modern Synthetic Theory, Evidences)',
        'General Characteristics and Classification (Protozoa to Chordata)',
        'Study of Selected Organisms (Plasmodium vivax, Earthworm / Pheretima, Frog / Rana tigrina)',
        'Animal Tissues (Epithelial, Connective, Muscular, Nervous)',
        'Human Biology and Physiology (Digestive, Respiratory, Circulatory, Excretory, Nervous, Endocrine, Skeletal, Reproductive Systems)',
        'Human Health, Immunology and Diseases (Communicable & Non-Communicable Diseases, Immunity, HIV/AIDS, Cancer)',
        'Adaptation, Animal Behavior and Applied Zoology (Apiculture, Sericulture, Aquaculture, Environmental Pollution)',
      ],
    },
    {
      slug: 'mental-agility',
      name: 'Mental Agility Test',
      questions: 20,
      marks: 20,
      summary: 'Verbal Reasoning, Numerical Reasoning, Logical Sequencing, and Spatial / Abstract Pattern Recognition.',
      topics: [
        'Verbal Reasoning (Coding-Decoding, Blood Relations, Direction Sense, Syllogism, Word Analogies, Ranking)',
        'Numerical Reasoning (Number Series, Arithmetic Reasoning, Percentages, Ratios, Data Interpretation)',
        'Logical Sequencing (Sequential Order, Cause and Effect, Analytical Puzzles)',
        'Spatial and Abstract Reasoning (Figure Matrix, Pattern Completion, Paper Folding/Cutting, Mirror & Water Images)',
      ],
    },
  ],
} as const;

export const TARGET_PROGRAMS = [
  { code: 'MBBS', name: 'MBBS', fullTitle: 'Bachelor of Medicine, Bachelor of Surgery' },
  { code: 'BDS', name: 'BDS', fullTitle: 'Bachelor of Dental Surgery' },
  { code: 'BSC_NURSING', name: 'BSc Nursing', fullTitle: 'Bachelor of Science in Nursing' },
] as const;

export const INITIAL_PRICING_CATALOG = [
  {
    code: 'free',
    name: 'Free Starter',
    priceNpr: 0,
    durationLabel: 'Lifetime 1 Attempt',
    durationDays: null,
    highlighted: false,
    description: 'Try the full 200-question CEE exam simulation once on your registered account.',
    features: [
      '1 lifetime full-length mock test (200 MCQs, 180 min)',
      'Instant server-calculated score with -0.25 negative marking',
      'Subject-wise performance summary',
      'Post-submission answer key & explanations',
      'Permanent history of your free attempt',
    ],
  },
  {
    code: 'monthly',
    name: 'Monthly Premium',
    priceNpr: 200,
    durationLabel: '30 Days',
    durationDays: 30,
    highlighted: false,
    description: 'Focused short-term mock tests and topic-wise revision access.',
    features: [
      'Unlimited published full-length mock examinations',
      'Unlimited subject-wise & topic-wise MCQ practice',
      'Custom practice builder with randomized question sets',
      'Detailed analytics & weak-topic recommendations',
      'Full attempt history retained even after expiry',
    ],
  },
  {
    code: 'two_month',
    name: 'Two-Month Premium',
    priceNpr: 350,
    durationLabel: '60 Days',
    durationDays: 60,
    highlighted: true,
    description: 'Balanced preparation pass covering intensive syllabus revision and mock cycles.',
    features: [
      'Everything in Monthly Premium for 60 days',
      'Saves NPR 50 compared to two monthly renewals',
      'Unlimited full mocks across Physics, Chemistry, Biology & MAT',
      'Track accuracy & score trends across subjects',
      'Active renewals extend directly from current expiry',
    ],
  },
  {
    code: 'six_month',
    name: 'Six-Month Premium',
    priceNpr: 1000,
    durationLabel: '180 Days',
    durationDays: 180,
    highlighted: false,
    description: 'Full-cycle entrance preparation from foundational topics to final mock drills.',
    features: [
      'Everything in Premium for 180 consecutive days',
      'Saves NPR 200 compared to six monthly renewals',
      'Long-term weak-topic tracking & progress charts',
      'Immediate & end-of-session practice modes',
      'Priority support for verified technical issues',
    ],
  },
] as const;

export const FAQ_ITEMS = [
  {
    question: 'Is CEE Prep Nepal affiliated with the Medical Education Commission (MEC)?',
    answer:
      'No. CEE Prep Nepal is an independent educational preparation platform and is not affiliated with, endorsed by, or operated by MEC or the Government of Nepal. Official examination notices, registration, and merit results are published solely by MEC.',
  },
  {
    question: 'How does the Free Plan work?',
    answer:
      'Every registered account receives one lifetime full-length 200-question mock test attempt (180 minutes) at NPR 0, including instant scoring, subject-wise breakdown, and detailed post-submission explanations. Once started, the free entitlement is consumed permanently for that account.',
  },
  {
    question: 'Does CEE Prep Nepal use the official MEC negative marking scheme?',
    answer:
      'Yes. Each correct response awards +1 mark, each incorrect response deducts 0.25 marks, and unanswered questions carry 0 marks. Scores are calculated as Correct Answers - (Incorrect Answers x 0.25) on the server.',
  },
  {
    question: 'Do you predict my official MEC rank or admission percentile?',
    answer:
      'No. Platform practice scores reflect your accuracy on our mock tests only and must never be treated as an official MEC percentile, rank, or admission guarantee.',
  },
  {
    question: 'What happens if my internet disconnects during a mock test?',
    answer:
      'Selected answers are auto-saved to the backend as you work, and the exam timer runs from the server-issued expiry timestamp. If you refresh or reconnect before the 180-minute deadline expires, you can resume the same attempt where you left off.',
  },
  {
    question: 'What happens to my past test results if my Premium subscription expires?',
    answer:
      'Your historical attempt records, scores, and past result reviews remain accessible even after your Premium plan expires. Renewing while active extends from your current expiry date; renewing after expiry starts from the new activation date.',
  },
] as const;
