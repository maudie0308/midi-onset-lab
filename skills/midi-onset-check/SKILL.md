---
name: midi-onset-check
description: Compare two local Standard MIDI Files for early or late note attacks after an export, tempo change, PPQ conversion or DAW transfer. Use for MIDI onset and sample-frame checks. Audio synchronization, transcriptions and controller or sustain analysis need other tools.
---

# MIDI onset check

Identify the reference A and comparison B from the request. Resolve ambiguity about their order before interpreting a signed shift. Use the user's sample rate if known, otherwise say you used 48000 Hz.

Run the bundled program with Node.js 22 or later. Resolve the script relative to this skill directory. It needs no package install.

```sh
node scripts/compare.mjs "reference.mid" "candidate.mid" 48000
```

Interpret stdout as JSON. Exit 0 means aligned attacks. Exit 1 is a completed measurement with moved attacks. Exit 2 means review is needed. Explain the reason and avoid inferring a match. Exit 64 is a usage error.

- Report how many attacks moved and how many changed frame. Give the first change and the largest absolute change using their 1-based row indices. Include channel, pitch and occurrence so a musician can find the hit. A negative B minus A means early. A positive value means late.
- Use the exact time flag even for a change hidden by frame rounding. The deltaUs fraction is exact in microseconds. Frame positions are rounded independently, halves up. Track indexes and frame positions start at zero.
- Distinguish end-of-track time from attack alignment. Specify the single-port, common-origin assumption. Pairing uses chronological occurrence per channel and pitch. When voices trade places, ask for isolated stems.
- Do not claim sonic equivalence. Releases, velocities, samples and device latency need separate checks. Leave the input files unchanged. Keep any report local unless the user requests sharing.

If the parent MIDI Onset Lab repository has its Knolo dependencies installed, run `node tools/explain.mjs A.mid B.mid 48000` from that repository for a verified rule lookup. The dynamic citation covers a fixed public question. For a portable example, use the repository's checked-in proof and label it as the synthetic example. Never present a search citation as proof of a music measurement.
