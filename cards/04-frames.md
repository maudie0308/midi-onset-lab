# Frame quantization and rounding

Can two attacks move in time but stay on the same sample frame?

Yes. Compare exact rational microseconds first. For an attack time N / D microseconds and sample rate R, compute the absolute frame by rounding N × R / (D × 1000000) to nearest, with ties toward the later frame. This convention is a lab choice. A renderer may differ.

At 48 kHz and 500000 μs per quarter, tick 1 of a 32767 PPQ file is about 15.259 μs, and tick 2 is about 30.519 μs. Both land on frame 1. The exact shift remains nonzero. Conversely a small move can cross a rounding boundary. Subtract independently rounded absolute frames for a frame delta. Rounding a time delta alone may give a different result.

Never add rounded tick lengths. At 44100 Hz and PPQ 480, a quarter is 22050 frames, while 480 copies of 46 give 22080. That spurious drift grows with the file.
