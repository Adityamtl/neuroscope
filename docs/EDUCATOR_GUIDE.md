# NeuroScope — Educator guide

Live app: https://adityamtl.github.io/neuroscope/ · Student worksheet: [`STUDENT_WORKSHEET.md`](STUDENT_WORKSHEET.md)

NeuroScope is a free, browser-only computational-neuroscience lab (no sign-up, works on school Chromebooks,
keyboard-operable, works offline after first load). Five linked simulations take students from one spiking
axon to an original forgetting/replay experiment. This guide maps objectives, a 60-minute lesson, and
assessment. Everything quantitative below is computed live in the app — students reproduce the numbers
themselves rather than trusting the handout.

## Learning objectives

By the end, students can:

1. **Explain threshold longitudinally** — why a weak pulse fails (outward K⁺/leak currents win) and why
   amplitude × duration trade off (strength–duration curve; rheobase ≈2.3 µA/cm² in Lab 1).
2. **Distinguish induction from expression** — synaptic weight is the stored change; the measured test
   response also depends on receptor availability (Lab 2).
3. **Describe calcium-dependent bidirectionality** — moderate Ca²⁺ → phosphatases → LTD-like weakening;
   high Ca²⁺ → kinases → LTP-like strengthening.
4. **Explain attractor memory and its limits** — energy descent to stored patterns, capacity ≈0.14N, and
   spurious attractors as a failure mode, not a bug (Lab 3).
5. **Measure a stability–plasticity trade-off** — with bounded synapses, protecting old memories with replay
   eventually crowds out the newest one; the sweet spot (≈95% both at R=3, defaults) is an interior optimum
   found by sweeping a parameter across paired seeds (Lab 4).
6. **Evaluate an ordering-only manipulation honestly** — blocked vs interleaved replay spend identical update
   budgets; at defaults interleaving changes retention by ≤0.8 pts (a near-null result worth reporting as-is).
7. **Explain timing-dependent plasticity** — identical spike counts strengthen or weaken a synapse purely by
   millisecond order (Lab 5, STDP), connecting Hebb's rule to causality.

## 60-minute lesson plan

| Time | Trap | Activity |
|---|---|---|
| 0–5 min | Hook | Project the hero: “How does a spike become a memory — and why do new memories erase old ones?” Students predict: can one network both learn fast and never forget? |
| 5–15 min | Lab 1 + worksheet §1 | Pairs run Subthreshold → Strong pulse; find rheobase on the strength–duration curve. Debrief: threshold is a *balance*, not a voltage. |
| 15–25 min | Lab 2 + §2 | HFS then LFS; then move **Receptor availability** only and watch the test response move while weight stays put. Debrief induction ≠ expression. |
| 25–35 min | Lab 3 + §3 | Store presets, corrupt at 25% noise, watch energy fall; raise noise/patterns until recall fails into a spurious attractor. Debrief: failure is information about capacity. |
| 35–50 min | Lab 4 (headline) + §4 | Sweep replay effort; find the sweet spot; export the research brief. Then the honest-null exercise: toggle **Interleaved replay** and compare tables — same updates, different order, almost no difference. Ask: *what would you conclude, and what parameter might you change to give ordering its best chance?* (Try a tighter weight bound / more patterns.) Finish with the robustness panel: does the trade-off survive other bounds? |
| 50–57 min | Lab 5 + §5 | Causal vs anti-causal presets at identical pairings; point at the window crossing zero. Tie back: Lab 2 changed *rates*, Lab 5 changes *order* — timing itself is a signal. |
| 57–60 min | Reflect | Concept check (Mission 6) individually; collect worksheet predictions vs observations. |

Shorter variant (30 min): Labs 1, 4, 5 + concept check — the through-line “balance → trade-off → timing”.

## Discussion prompts

- “Threshold is where inward current first beats outward.” Where else in biology do you see a *balance* rather than a switch? (Resting potential, excitation/inhibition balance.)
- If receptor availability can halve the test response with no weight change, what would a naive experimenter conclude? Why do real papers separate induction from expression?
- A spurious attractor is the network working *exactly* as designed. When is a model's failure mode your best evidence you understand it?
- The interleaving result is a near-null. Is that a failed experiment or a successful measurement? What would make ordering matter more — and how would you test it fairly (identical budgets!)?
- Why would evolution keep a fast, forgetful hippocampus *and* a slow neocortex instead of one perfect learner? (Complementary learning systems; Lab 4's trade-off is the miniature.)
- STDP's window is only ±20 ms. Why would a cell “care” about such a narrow causal window? What does jittered timing (≈no net change) tell you about noise robustness?

## Assessment

- **Concept check (in-app, Mission 6):** six mechanism questions with explanations — threshold balance;
  calcium thresholds; induction vs expression; bounded-synapse trade-off; spurious attractors; STDP ordering.
  Suitable as a 5-minute exit ticket.
- **Worksheet (§4–§5):** students state a prediction *before* running Lab 4's sweeps, then reconcile. Grade the
  reconciliation, not the prediction.
- **Lab report export (.md):** each learner's latest readings + missions completed — a one-click formative record.
- **CSV exports** (every lab): for spreadsheet/notebook extensions — e.g. re-plot Lab 4 retention vs replay and
  fit the crossing point; compare SEM band widths as seed count grows.

## Practical notes

- **Shared devices:** “Reset mission progress” (Missions section) clears saved progress and the concept check.
- **Printing:** the page has a print stylesheet (navigation/buttons hidden); `STUDENT_WORKSHEET.md` prints cleanly on its own.
- **Accessibility:** all controls are native inputs/buttons (keyboard operable); every plot and diagram carries a
  text summary (screen-reader labels + prose readouts), so colour/plot-only learners still get the result.
- **Honesty boundary to teach:** Lab 1 is the published Hodgkin–Huxley model; Labs 2/3/5 are established
  simplifications; Lab 4 is a qualitative mechanism demo. The in-app *Model notes* state each model's equations,
  assumptions and limits — consider assigning students to find “what this model leaves out” per lab.

## Misconceptions to confront explicitly

- “Stronger stimulus = more learning.” (Lab 2: frequency history via Ca²⁺ decides direction; Lab 5: order decides.)
- “Falling test response = the synapse weakened.” (Expression ≠ induction.)
- “More replay is always better.” (Lab 4: heavy replay taxes the newest memory.)
- “Interleaving must help because it's more ‘natural’.” (Measured: ≤0.8 pts at defaults — intuition is a hypothesis, not a result.)
