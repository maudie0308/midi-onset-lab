# MIDI Onset Lab

**A four-second loop came back four seconds long. Why is the kick early?**

![Two four-second MIDI loops. The fifth hit in B arrives 200 milliseconds early.](lab/timing.svg)

Open [lab/index.html](lab/index.html) from a downloaded copy. Play both click tracks or select two local MIDI files. Switch from **Hidden drift** to **Retimed hits** to hear the same tempo map with the attacks restored. **Below one frame** shows a timing change that crosses a sample boundary at 96 kHz and disappears at 48 kHz. No server, upload, account or package install is needed for the page.

## Reproduce in a terminal

Use Node.js 22 or newer. The bare comparator also has no dependencies.

```sh
node skills/midi-onset-check/scripts/compare.mjs fixtures/straight.mid fixtures/bend.mid 48000
```

Exit 1 is expected for this pair. Attacks 4, 5 and 6 move by −100, −200 and −100 ms. The peak is the second pitch 36 on channel 10, 9,600 frames early. Both ends are at frame 192,000. The [retiming calculation](cards/03-retiming.md) explains why tick 4160 restores the middle kick.

## Ask a local agent for evidence

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run verify
npm run demo
```

The demo measures the pair, selects a public question, searches the pinned image over local MCP, reads the card, then exports, verifies and cites the search. Try a different pair and take the receipt to another machine.

```sh
node tools/explain.mjs fixtures/frame-a.mid fixtures/frame-b.mid 48000 --proof my-proof
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify my-proof/search.json --pack pack/midi-onsets.v5
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite my-proof/search.json --pack pack/midi-onsets.v5
```

Use a new output directory. Only the retrieval proof is saved. Queries come from a small public list. No MIDI data, filenames or free-form text go into the search. The choice of question can disclose the *kind* of discrepancy. Keep your JSON comparison private unless you intend to share notes and timing.

**What a reviewer can verify** · The [published search](proof/search.json) for “Can the drummer drift in the middle?” retrieves [Cancellation inside a loop](cards/01-cancellation.md). The [CLI verification](proof/verify.json) and [citation](proof/cite.json) cover the search. Reproduce the separate musical claim with the two MIDI files. A receipt alone cannot establish it.

| [V5 image](pack/midi-onsets.v5) | [Public pin](pack/pin.json) |
|---|---|
| sha256 | `02525c7f4a27decf1affe1ee7962fcdda1d6bc1f9de19758033772892ba618cf` |
| stateRoot | `sha256-9ecaa06e2347ab008db0c841977855ce3a244d95105ed65751e30f51d240dafe` |

`npm run verify` rebuilds six original [cards](cards) in a temporary directory, with all other scopes empty. It checks byte identity, reads every card over MCP, replays both stored and fresh receipts, and rejects a damaged copy. Each fresh receipt has its own timestamp. The plan and result must still match. See the upstream [mount](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/pack-share-mount.md), [receipt](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/receipt-bundle.md) and [citation](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/verified-answer.md) guides.

## Where the measurement stops

- Standard MIDI Files 0 and 1, single port, shared origin, positive PPQ. Format 1 tempos belong on track zero. Limits per file are 4 MiB, 256 tracks, 100,000 events and 20,000 attacks.
- Pair the nth positive-velocity Note On for each channel and pitch. Reordered chords are fine. Voice swaps can fool occurrence matching. Coincident repeats, missing notes, SysEx, port selection, SMPTE clocks and offsets need review.
- Integrate each [tempo segment](cards/02-tempo.md) as an integer fraction. Subtract B minus A after independently [rounding absolute frames](cards/04-frames.md), ties up. Time and frame verdicts are separate. Container end includes trailing silence. Note ends, pedal, latency and audible equivalence are outside scope.
- The comparator exits 0 for aligned attacks, 1 for movement, 2 for review, 64 for usage. The [optional agent skill](skills/midi-onset-check/SKILL.md) works independently. Rebuild the offline page with `npm run lab`.

Original code, examples and cards are under [Apache-2.0](LICENSE). Built and tested with OpenAI Codex. This is an independent entry in [Knolo’s open-source challenge](https://github.com/HiveForensics-AI/knolo-core/issues/294), lane 3.
