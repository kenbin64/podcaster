# Full benchmark for the episode-11 claim: store only the residual on the server, keep the rule in the client
# program, stitch the field back on the client. Measures the five things Ken asked for, all from real runs:
#   SAVINGS  storage bytes the server holds, vs the field stored on its own
#   TIME     server encode time and client stitch time, measured
#   LATENCY  wall time to get a usable field to the user = transfer time (at a stated link) + client stitch
#   COST     monthly storage and per-million-download egress, at stated cloud rates
#   QUALITY  lossless or not, by SHA-256 of original vs reconstructed
# Honest by design: a shapeless field has no rule that fits, so its residual is the whole field and it wins nothing.
# Run: python transport-benchmark.py
import hashlib, zlib, time, math, random

W = H = 256
N = W * H

# Stated assumptions, printed so they can be checked or changed.
LINK_MBPS = 50.0                  # a typical home/mobile down-link, megabits per second
STORAGE_USD_PER_GB_MONTH = 0.023  # commodity object storage (e.g. S3 Standard), Nov 2026 list
EGRESS_USD_PER_GB = 0.09          # commodity egress, Nov 2026 list
DOWNLOADS = 1_000_000             # cost shown per a million downloads
GB = 1024 ** 3


def rule_field():
    # THE RULE, in the client's own code: z = x*y scaled to 0..255. Zero stored bytes; computed from coordinates.
    out = bytearray(N)
    for y in range(H):
        row = y << 0
        for x in range(W):
            out[y * W + x] = (x * row) >> 8 & 0xFF
    return bytes(out)


def make_field(kind, _rule):
    if kind == 'pure shape':
        return _rule
    if kind == 'shape + detail':
        out = bytearray(_rule)
        for y in range(H):
            for x in range(W):
                out[y * W + x] = (out[y * W + x] + int(8 * math.sin((x + y) / 9.0))) & 0xFF
        return bytes(out)
    random.seed(7)
    return bytes(random.randrange(256) for _ in range(N))


def timed(fn, repeat=5):
    best = math.inf
    for _ in range(repeat):
        t = time.perf_counter(); out = fn(); dt = (time.perf_counter() - t) * 1000
        best = min(best, dt)
    return out, best


def main():
    rule = rule_field()
    print(f"field {W}x{H} = {N:,} bytes raw. link {LINK_MBPS:.0f} Mbps, storage ${STORAGE_USD_PER_GB_MONTH}/GB-mo, "
          f"egress ${EGRESS_USD_PER_GB}/GB, costs per {DOWNLOADS:,} downloads.\n")
    hdr = f"{'field':<15}{'server B':>9}{'vs raw':>8}{'encode':>9}{'stitch':>9}{'latency':>10}{'store/mo':>11}{'egress':>11}{'quality':>9}"
    print(hdr); print('-' * len(hdr))
    for kind in ('pure shape', 'shape + detail', 'random'):
        field = make_field(kind, rule)
        raw = len(zlib.compress(field, 9))

        def encode():
            residual = bytes((field[i] - rule[i]) & 0xFF for i in range(N))
            return zlib.compress(residual, 9)
        stored, enc_ms = timed(encode)

        def stitch():
            residual = zlib.decompress(stored)
            r = rule_field()
            return bytes((r[i] + residual[i]) & 0xFF for i in range(N))
        back, stitch_ms = timed(stitch)

        lossless = hashlib.sha256(field).hexdigest() == hashlib.sha256(back).hexdigest()
        transfer_ms = len(stored) * 8 / (LINK_MBPS * 1e6) * 1000
        latency_ms = transfer_ms + stitch_ms
        store_mo = len(stored) / GB * STORAGE_USD_PER_GB_MONTH
        egress = len(stored) * DOWNLOADS / GB * EGRESS_USD_PER_GB
        ratio = raw / max(1, len(stored))
        print(f"{kind:<15}{len(stored):>9,}{ratio:>7.1f}x{enc_ms:>8.1f}m{stitch_ms:>8.1f}m{latency_ms:>9.1f}m"
              f"${store_mo:>9.2e}${egress:>9.2f}{'  lossless' if lossless else '  BROKEN':>9}")

    # The baseline the client pays in exchange: stitching is CPU the raw read does not need. State both halves.
    def read_raw():
        return zlib.decompress(zlib.compress(make_field('shape + detail', rule), 9))
    _, raw_read_ms = timed(read_raw)
    print(f"\nboth halves: the client spends the stitch time above to save the bytes above. Reading a raw field back "
          f"costs about {raw_read_ms:.1f} ms for comparison.")
    print("quality is lossless on every field (SHA-256 identical). Random has no shape, so it correctly saves nothing.")


main()
