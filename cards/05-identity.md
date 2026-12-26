# Pairing attacks across tracks

Use channel, pitch and chronological occurrence to find a counterpart. Pairing by list position alone breaks when a chord is serialized in another order. An attack here means a Note On with nonzero velocity. A zero velocity Note On releases a note. Changes in velocity magnitude, instrument and note duration fall outside this test.

For the same channel and pitch, two simultaneous attacks have ambiguous identity. Missing attacks and excess repetitions also need review. Never call a partial alignment a match. When repeated notes exchange roles, even the same occurrence count can be misleading. Check a voice-isolated export.

This lab assumes one port and a shared time origin. It declines port selection, external offsets, asynchronous songs and device-specific SysEx. Compare stems separately if the performance depends on routing.

References
- [MIDI 1.0 messages](https://midi.org/summary-of-midi-1-0-messages)
- [Standard MIDI File format guide](https://caml.music.mcgill.ca/~gary/306/week10/smf.html)
