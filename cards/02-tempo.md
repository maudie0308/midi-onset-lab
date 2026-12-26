# Integrating a tempo map at a boundary

For pulses per quarter (PPQ), keep an integer accumulator. At each change first add (new tick minus previous tick) times the old microseconds per quarter. The tempo at that tick prices the following interval. Divide the accumulated value by this file's PPQ for elapsed microseconds. The initial tempo is 500000 until specified.

Example for bend.mid at PPQ 960. At tick 3840, the elapsed numerator is 1920 × 500000 + 1920 × 400000. Dividing by 960 gives 1800000 μs. The new value 600000 cannot retroactively slow that interval. Every attack at the change shares this time, whatever its track order.

In this lab, format 1 has one conductor map on track zero. A change elsewhere needs review. Use the maximum end tick across tracks for the container duration. A sequencer may show a different clip length. SMPTE division needs a different clock.

References
- [Timing information](https://learn.microsoft.com/en-us/windows/win32/multimedia/timing-information)
- [Standard MIDI Files](https://midi.org/standard-midi-files)
