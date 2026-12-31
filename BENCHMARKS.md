# Reproduce the analysis benchmark

Run `npm ci --ignore-scripts` followed by `npm run benchmark` on Node 24. A generated 200-file TypeScript ring exercises the compiler and architecture checks in memory. The runner asserts 200 symbols, 200 resolved calls, zero unresolved calls and one cycle. It excludes disk scanning, startup and browser layout.

One Apple M4 run with Node 24.13.0 measured 13.72, 14.06, 10.29, 11.38 and 7.59 ms after one warm-up. Median 11.38 ms. Process peak RSS was 212,640 KiB including the runtime. These are synthetic measurements, not a latency guarantee.
