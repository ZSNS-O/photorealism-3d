## 12. Construction K — embedded visual verification and production gates

### K.1 Evidence-based reviews

Integrate screenshot capture and comparison into the engine/CI, not a separate optional afterthought. Render same camera, framing, time and exposure before/after. Produce neutral material balls, asset turntables, hero close-ups, six representative frames per shot plus a short clip at normal speed and slow motion. Include beginning/end, peak action and camera/lighting extremes. Reviewer sees references, anonymized A/B candidates and criteria, not author claims. Where exact reference views are available, compare landmarks/silhouette/depth/color patches; SSIM/LPIPS may be diagnostic only for aligned appropriate images, not photorealism certification. Automated checks catch missing textures, invalid geometry, out-of-range values, frame gaps, NaNs, clipping, shader errors, contact/slip issues and motion discontinuities. Visual reviewers must inspect actual pixels and motion; no scores from source code alone.

| Category | Weight | Evidence |
|---|---:|---|
| Geometry and scale | 12 | silhouette overlay/measurements, close-ups |
| Surface and materials | 12 | calibrated turntables, multi-light renders |
| Texture/detail | 8 | crops, UV and repetition inspection |
| Environment/vegetation/terrain | 12 | reference comparisons, depth and scale |
| Lighting/GI/shadows/reflections | 15 | matched light, contact and reflection tests |
| Color/exposure | 7 | gray/color references and output checks |
| Water/physics | 10 | motion clip, contact and simulation evidence |
| Character/object motion | 8 | gait/wheel/rigging and continuity |
| Camera/composition | 7 | focal-length/framing and motion review |
| Atmosphere | 5 | depth haze, scattering, clouds |
| Temporal stability | 4 | frame sequence and playback |

Score 0–10 per applicable category; weighted mean normalized over applicable weights. Proposed release policy: ≥9 overall, no category below 8, no critical or major visible defects, all technical/license checks pass. Numerical scores are subjective, calibrated with examples; they cannot override obvious defects. A missing test is `not evaluated`, not `N/A` or a pass. Separate verified documentary facts and estimates. Review budget: at most 3 targeted correction cycles initially, fix 1–2 highest-impact causes per iteration, re-render matching evidence, regress shared systems. On limit exhaustion report blocked/quality-limited rather than lowering the gate silently.

### K.2 Gate sequence

| Gate | Owner | Required evidence |
|---|---|---|
| G0 Intake | L0 | script, constraints, budget, deliverables |
| G1 Evidence | S01/S02, L2 | reference dossier, license approval, uncertainty ledger |
| G2 Architecture | L1 | baseline, renderer capability matrix, DAG, tests |
| G3 Asset | specialists + independent review | geometry, scale, material and turntable evidence |
| G4 World | L2 | assembled scene, terrain/lighting/atmosphere checks |
| G5 Motion | L1/L2 | deterministic simulation, camera and short playback |
| G6 Lookdev | L2 | neutral and graded comparison, defect report |
| G7 Final render | S19/S21 | frame completeness, actual GPU/render timings, no silent fallback |
| G8 Release | L0 + human as required | independent pass, license credits, final MP4, limitations |

Defect contract: shot/frame/time, screenshot or clip path, reference ID, category, severity, observed symptom, suspected cause (label as hypothesis), owner, proposed fix, before/after evidence and reviewer status. Critical = invalid/legal/major physical or visual failure; major = obvious defect at normal playback; minor = nonblocking small issue documented. No self-approval. If reviewer cannot inspect a clip, G5/G8 remain open.
