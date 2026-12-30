# NeuroScope worksheet — predict, observe, explain

Name: ______________________  Date: ____________  Live lab: https://adityamtl.github.io/neuroscope/

> Rule of the lab: **write your prediction before you click.** A wrong prediction + a good explanation beats a
> lucky guess. Every number below comes from the live simulations — record your own runs.

## §1 Spike Lab — when does a neuron fire?

1. Click **Subthreshold**. Predict: will the voltage cross threshold? What do K⁺ and leak currents do meanwhile?
   - Prediction: _______________________________________________________________________________
   - Observed: _________________________________________________________________________________
2. Click **Strong pulse**. At the peak, which gate is most open — m, h, or n? Why is the trace's undershoot evidence for K⁺?
   - ___________________________________________________________________________________________
3. On the strength–duration curve: as pulse duration shrinks toward 0.5 ms, what happens to the minimum current needed?
   Rheobase (≈ long-pulse minimum) ≈ ______ µA/cm².

## §2 Synapse Lab — rates decide direction

4. Run **HFS · 100 Hz × 100**. Final weight = ______×. Run **LFS · 1 Hz × 900**. Final weight = ______×.
5. Now set receptor availability to 0.40× with HFS unchanged. Weight changes? Test response changes?
   - Weight: __________  Test response: __________  Explain in one sentence: _______________________________
6. Which hypothesis explains HFS vs LFS with a single dial? (Hint: what accumulates between pulses?)
   - ___________________________________________________________________________________________

## §3 Memory Net Lab — attractors and their failures

7. Store the presets, corrupt “A” by 25%, recall. Accuracy = ______%. Energy went from ______ to ______ (always down?).
8. Raise noise until recall fails. What did the network settle on instead? Name this failure mode: ______________.
9. Capacity rule of thumb here ≈ 0.14 × 64 ≈ ______ patterns. What happens past it, and why (in one line)? ___________

## §4 Forgetting & Replay — the trade-off (headline experiment)

10. **Predict first:** with *no* replay, after learning 5 patterns in sequence with bounded synapses, estimate:
    - Old memories retained ≈ ______%   Newest retained ≈ ______%
11. Run the sweep. No replay: old = ______%, new = ______%. Sweet spot at R = ______ epochs (old ______%, new ______%).
    Heavy replay R=6: old = ______%, new = ______%. Why can't both be 100% at R=6? ___________________________
12. **Order test:** switch to **Interleaved replay** (identical update budget, different order). At R=3 and R=6, how
    much did retention change vs blocked? ______________
    Verdict in your own words: __________________________________________________________________________
13. **Robustness:** in the weight-bound panel, does the R=0 forgetting + replay rescue persist at ±0.08 and ±0.20?
    What changes — the *shape* or just the *numbers*? _____________________________________________________

## §5 Timing Lab — order is a signal

14. Causal (+10 ms × 60): weight = ______×. Anti-causal (−10 ms × 60): weight = ______×.
    Spike counts are identical — so what, exactly, did the synapse detect? __________________________________
15. Alternating and jittered schedules both end ≈ ______×. Why do opposite-sign pairings cancel?
    ___________________________________________________________________________________________

## Reflect (Mission 6 concept check)

16. Answer the six in-app concept-check questions. For the one you got wrong: what was the trap?
    ___________________________________________________________________________________________
17. Pick the model whose *limitations* surprised you most. What does it leave out, and what would you add next?
    ___________________________________________________________________________________________

*Educational simulations only — simplified models, stated assumptions in the app's Model Notes. Export your lab
report (.md) from the hero and attach it to this worksheet.*
