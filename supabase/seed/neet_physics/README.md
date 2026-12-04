# NEET Physics PYQ Bank — Classified for CEE Prep Nepal

Validated, solution-enriched Physics MCQs mapped to CEE Prep Nepal's official MEC-aligned syllabus taxonomy defined in `supabase/migrations/0005_seed_syllabus_and_plans.sql`.

## Dataset Summary

- **Total valid exported MCQs:** **1286** across **8 / 8** official Physics syllabus topics
- **Status breakdown:** 1283 `approved` + 3 `pending_review`
- **Skipped (diagram/circuit/bonus/typo/duplicate):** 149 (see [`SKIPPED_QUESTIONS.md`](./SKIPPED_QUESTIONS.md))
- **Chapters included from Disha 33 Years (1988–2020):** Chapters 8–28 (21 chapters) *(Pending: Chapters 1, 2, 3, 4, 5, 6, 7)*
- **Math notation:** Contains balanced inline LaTeX delimiters (`$...$`), rendered natively in CEE Prep Nepal via `<MathText />` (KaTeX).

## CEE Physics Syllabus Topic Breakdown

| Unit / Topic Slug | Questions | Topic CSV |
| --- | ---: | --- |
| Unit 1: `mechanics` | 301 | [`topics/physics__mechanics.csv`](./topics/physics__mechanics.csv) |
| Unit 2: `heat-thermodynamics` | 123 | [`topics/physics__heat-thermodynamics.csv`](./topics/physics__heat-thermodynamics.csv) |
| Unit 3: `optics` | 111 | [`topics/physics__optics.csv`](./topics/physics__optics.csv) |
| Unit 4: `electricity-magnetism` | 289 | [`topics/physics__electricity-magnetism.csv`](./topics/physics__electricity-magnetism.csv) |
| Unit 5: `waves-electrostatics` | 151 | [`topics/physics__waves-electrostatics.csv`](./topics/physics__waves-electrostatics.csv) |
| Unit 6: `modern-nuclear-physics` | 221 | [`topics/physics__modern-nuclear-physics.csv`](./topics/physics__modern-nuclear-physics.csv) |
| Unit 7: `semiconductors` | 82 | [`topics/physics__semiconductors.csv`](./topics/physics__semiconductors.csv) |
| Unit 8: `particle-physics-universe` | 8 | [`topics/physics__particle-physics-universe.csv`](./topics/physics__particle-physics-universe.csv) |

## Chapter Breakdown

| Chapter | Primary CEE Topic(s) | Questions | Chapter CSV |
| --- | --- | ---: | --- |
| Ch 1: Units and Measurements | `mechanics` | 28 | [`chapters/ch01_units_and_measurements.csv`](./chapters/ch01_units_and_measurements.csv) |
| Ch 2: Motion in a Straight Line | `mechanics` | 15 | [`chapters/ch02_motion_in_a_straight_line.csv`](./chapters/ch02_motion_in_a_straight_line.csv) |
| Ch 3: Motion in a Plane | `mechanics` | 21 | [`chapters/ch03_motion_in_a_plane.csv`](./chapters/ch03_motion_in_a_plane.csv) |
| Ch 4: Laws of Motion | `mechanics` | 35 | [`chapters/ch04_laws_of_motion.csv`](./chapters/ch04_laws_of_motion.csv) |
| Ch 5: Work, Energy and Power | `mechanics` | 37 | [`chapters/ch05_work_energy_and_power.csv`](./chapters/ch05_work_energy_and_power.csv) |
| Ch 6: System of Particles and Rotational Motion | `mechanics` | 40 | [`chapters/ch06_system_of_particles_and_rotational_motion.csv`](./chapters/ch06_system_of_particles_and_rotational_motion.csv) |
| Ch 7: Gravitation | `mechanics` | 35 | [`chapters/ch07_gravitation.csv`](./chapters/ch07_gravitation.csv) |
| Ch 8: Mechanical Properties of Solids | `mechanics` | 10 | [`chapters/ch08_mechanical_properties_of_solids.csv`](./chapters/ch08_mechanical_properties_of_solids.csv) |
| Ch 9: Mechanical Properties of Fluids | `mechanics` | 17 | [`chapters/ch09_mechanical_properties_of_fluids.csv`](./chapters/ch09_mechanical_properties_of_fluids.csv) |
| Ch 10: Thermal Properties of Matter | `heat-thermodynamics`, `particle-physics-universe` | 47 | [`chapters/ch10_thermal_properties_of_matter.csv`](./chapters/ch10_thermal_properties_of_matter.csv) |
| Ch 11: Thermodynamics | `heat-thermodynamics` | 42 | [`chapters/ch11_thermodynamics.csv`](./chapters/ch11_thermodynamics.csv) |
| Ch 12: Kinetic Theory | `heat-thermodynamics` | 37 | [`chapters/ch12_kinetic_theory.csv`](./chapters/ch12_kinetic_theory.csv) |
| Ch 13: Oscillations | `mechanics` | 63 | [`chapters/ch13_oscillations.csv`](./chapters/ch13_oscillations.csv) |
| Ch 14: Waves | `particle-physics-universe`, `waves-electrostatics` | 81 | [`chapters/ch14_waves.csv`](./chapters/ch14_waves.csv) |
| Ch 15: Electric Charges and Fields | `waves-electrostatics` | 38 | [`chapters/ch15_electric_charges_and_fields.csv`](./chapters/ch15_electric_charges_and_fields.csv) |
| Ch 16: Electrostatic Potential and Capacitance | `waves-electrostatics` | 33 | [`chapters/ch16_electrostatic_potential_and_capacitance.csv`](./chapters/ch16_electrostatic_potential_and_capacitance.csv) |
| Ch 17: Current Electricity | `electricity-magnetism` | 80 | [`chapters/ch17_current_electricity.csv`](./chapters/ch17_current_electricity.csv) |
| Ch 18: Moving Charges and Magnetism | `electricity-magnetism` | 77 | [`chapters/ch18_moving_charges_and_magnetism.csv`](./chapters/ch18_moving_charges_and_magnetism.csv) |
| Ch 19: Magnetism and Matter | `electricity-magnetism` | 28 | [`chapters/ch19_magnetism_and_matter.csv`](./chapters/ch19_magnetism_and_matter.csv) |
| Ch 20: Electromagnetic Induction | `electricity-magnetism` | 30 | [`chapters/ch20_electromagnetic_induction.csv`](./chapters/ch20_electromagnetic_induction.csv) |
| Ch 21: Alternating Current | `electricity-magnetism` | 40 | [`chapters/ch21_alternating_current.csv`](./chapters/ch21_alternating_current.csv) |
| Ch 22: Electromagnetic Waves | `electricity-magnetism` | 34 | [`chapters/ch22_electromagnetic_waves.csv`](./chapters/ch22_electromagnetic_waves.csv) |
| Ch 23: Ray Optics and Optical Instruments | `optics` | 72 | [`chapters/ch23_ray_optics_and_optical_instruments.csv`](./chapters/ch23_ray_optics_and_optical_instruments.csv) |
| Ch 24: Wave Optics | `optics` | 39 | [`chapters/ch24_wave_optics.csv`](./chapters/ch24_wave_optics.csv) |
| Ch 25: Dual Nature of Radiation and Matter | `modern-nuclear-physics` | 77 | [`chapters/ch25_dual_nature_of_radiation_and_matter.csv`](./chapters/ch25_dual_nature_of_radiation_and_matter.csv) |
| Ch 26: Atoms | `modern-nuclear-physics` | 46 | [`chapters/ch26_atoms.csv`](./chapters/ch26_atoms.csv) |
| Ch 27: Nuclei | `modern-nuclear-physics`, `particle-physics-universe` | 102 | [`chapters/ch27_nuclei.csv`](./chapters/ch27_nuclei.csv) |
| Ch 28: Semiconductor Electronics | `semiconductors` | 82 | [`chapters/ch28_semiconductor_electronics.csv`](./chapters/ch28_semiconductor_electronics.csv) |

## Available Files

- [`neet_physics_all.csv`](./neet_physics_all.csv) — Combined Physics CSV (1286 rows)
- `topics/physics__*.csv` — Per-CEE-topic CSVs aligned with `supabase/migrations/0005_seed_syllabus_and_plans.sql`
- `chapters/ch*.csv` — Per-chapter CSV files for granular Admin Portal upload (`/admin/questions`)
- [`SKIPPED_QUESTIONS.md`](./SKIPPED_QUESTIONS.md) — Transparent audit of skipped diagrams, bonus keys, duplicate options, and flagged keys
