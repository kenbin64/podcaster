# Transport test and benchmark (episode 11), measured 2026-11-23

Ken: "lets test it. only residual is stored in database or on server, that's it. On the computer we have the
program that stitches it together with the math and the rule." Then: "benchmarks savings latency cost time quality."

Two runnable files in this folder prove and measure the claim:

- `transport-test.py` proves the split is lossless: the server stores only the residual, the client holds the rule
  in its own code, and the reconstruction is SHA-256 identical to the original.
- `transport-benchmark.py` measures the five things, from real runs, with the assumptions printed.

## What the split is

The rule (the generator, `z = x*y` scaled to 8-bit) lives in the CLIENT program. The SERVER database stores ONLY
the residual (original minus what the rule predicts), compressed. The server never stores the rule or the field.
The client regenerates the rule's field locally and adds the received residual to get the original back.

## Measured (256 x 256 8-bit field; link 50 Mbps; storage $0.023/GB-month; egress $0.09/GB; per 1,000,000 downloads)

| field | server holds | vs raw stored alone | encode | client stitch | latency | egress / 1M | quality |
|---|---|---|---|---|---|---|---|
| pure shape (z = x*y) | 84 bytes | 96.7x smaller | 2.9 ms | 5.9 ms | 5.9 ms | $0.01 | lossless (SHA match) |
| shape + detail | 660 bytes | 30.9x smaller | 3.2 ms | 6.1 ms | 6.2 ms | $0.06 | lossless (SHA match) |
| random | 65,562 bytes | 1.0x (no win) | 4.1 ms | 6.1 ms | 16.6 ms | $5.50 | lossless (SHA match) |

Reading a raw field back for comparison: about 10.8 ms.

## How to read it

- SAVINGS: the database holds only the residual, so for a field that is pure shape it holds 84 bytes where storing
  the field on its own takes 8,126 compressed, about 97 times less. The rule is zero bytes on the server; it is in
  the client program.
- TIME: the server encodes in a few ms; the client stitches in about 6 ms.
- LATENCY: time to a usable field = transfer at the stated link + stitch. For the shape fields the residual is tiny,
  so latency is dominated by the stitch, about 6 ms. For random the residual is the whole field, so latency is the
  transfer, about 17 ms.
- COST: at list cloud rates, egress for a million downloads is about 1 cent for the pure-shape field and $5.50 for
  random. Storage per month is a rounding error for the shape fields.
- QUALITY: lossless on every field, SHA-256 of original and reconstruction identical.

## The honest bound (stated on screen too)

The win is exactly the geometry present. Random data has no rule that fits, so its residual is the whole field and
it saves nothing (1.0x). That is correct, not a failure: the method falls back to raw when there is no shape.
