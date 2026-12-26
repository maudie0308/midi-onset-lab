# Retiming an attack while keeping the tempo map

A musician wants to keep the tempo automation but put a hit back at 2.000 seconds. Which tick should it use?

Find the map segment containing the target time. Multiply the elapsed microseconds since its start by PPQ and divide by the current microseconds per quarter. Add that offset to the segment's first tick.

The middle segment of bend.mid starts at tick 3840, time 1800000 μs, with PPQ 960 and a cost of 600000. A further 200000 μs takes 320 ticks. Moving the hit to tick 4160 restores 2.000 s. In corrected.mid the three middle attacks use ticks 3120, 4160 and 4960. All eight attacks then share the original clock even though the map differs.

If the offset is fractional, test the adjacent integer ticks against the target in elapsed time. Check note ends, pedal and other automation separately before moving anything. This lab reads files and never writes a repair.
