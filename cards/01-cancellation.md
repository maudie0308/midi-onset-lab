# Cancellation inside a loop

Two exports both finish at four seconds. Can the drummer drift in the middle?

Take eight quarter notes. Keep A at 500,000 microseconds per quarter. In B give each pair of beats a different cost in microseconds.

| Beat interval | B cost per quarter | B clock at right edge | B minus A |
| --- | ---: | ---: | ---: |
| 0 to 2 | 500000 | 1.000 s | 0 ms |
| 2 to 4 | 400000 | 1.800 s | -200 ms |
| 4 to 6 | 600000 | 3.000 s | 0 ms |
| 6 to 8 | 500000 | 4.000 s | 0 ms |

An attack on beat 3 lands at 1.400 s, 100 ms early. The gap doubles on beat 4, shrinks on beat 5, then cancels. Record the first changed attack, the peak signed difference and the end separately. Negative means B arrived earlier.

Use the fixture pair straight.mid and bend.mid to reproduce this cancellation. Compare bend.mid with corrected.mid to hear the distinction between following a musical grid and preserving wall-clock attacks. Equal endpoints say little about the interior.
