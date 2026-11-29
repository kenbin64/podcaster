# Proves the claim in episode 11: the server (database) stores ONLY the residual; the client program holds the
# rule (the maths) and stitches the full field back, bit for bit. Run: python transport-test.py
#
# The split is real, not pretend:
#   SERVER side  -> computes the residual (original minus what the rule predicts) and stores ONLY that, as bytes.
#                   It never stores the rule or the field. We measure exactly how many bytes the database holds.
#   CLIENT side  -> has the rule in its own code (the generator function below). It receives the residual bytes,
#                   regenerates the rule's field locally, adds the residual, and gets the original back.
#   We then SHA-256 both ends: identical means lossless.
#
# Three fields, to show the honest bound the video states: a pure-shape field (z = x*y), a shape plus some
# structure, and pure random. The win is exactly the geometry present.
import hashlib, zlib

W = H = 256            # a 256 x 256 field of 8-bit values = 65,536 bytes raw
N = W * H


def rule_field():
    # THE RULE. This function is the generator. It lives in the CLIENT program, not in the database.
    # z = x*y scaled into 0..255. Pure geometry, zero stored bytes: the client computes it from coordinates.
    out = bytearray(N)
    for y in range(H):
        for x in range(W):
            out[y * W + x] = (x * y) >> 8 & 0xFF
    return bytes(out)


def make_field(kind):
    base = rule_field()
    if kind == 'pure shape':
        return base
    if kind == 'shape + detail':
        # the rule plus a little real structure (a few diagonal ripples), so the residual is small but not zero
        import math
        out = bytearray(base)
        for y in range(H):
            for x in range(W):
                out[y * W + x] = (out[y * W + x] + int(8 * math.sin((x + y) / 9.0))) & 0xFF
        return bytes(out)
    if kind == 'random':
        import random
        random.seed(7)
        return bytes(random.randrange(256) for _ in range(N))


def server_store(field):
    # SERVER: residual = field - rule, byte by byte (mod 256). Store ONLY the residual, compressed. Return the bytes
    # the database actually holds. The server does NOT store the rule and does NOT store the field.
    rule = rule_field()
    residual = bytes((field[i] - rule[i]) & 0xFF for i in range(N))
    return zlib.compress(residual, 9)


def client_reconstruct(stored):
    # CLIENT: has the rule in its own program. Regenerate the rule's field, add the received residual back.
    rule = rule_field()
    residual = zlib.decompress(stored)
    return bytes((rule[i] + residual[i]) & 0xFF for i in range(N))


def main():
    raw_baseline = len(zlib.compress(b'', 9))  # just to show zlib overhead is counted honestly
    print(f"field is {W}x{H} = {N:,} bytes raw, 8-bit values\n")
    print(f"{'field':<16}{'raw bytes':>12}{'server holds':>14}{'ratio':>9}{'  lossless?'}")
    for kind in ('pure shape', 'shape + detail', 'random'):
        field = make_field(kind)
        raw = len(zlib.compress(field, 9))          # what you would store WITHOUT the rule, best effort
        stored = server_store(field)                 # what the database holds WITH the rule on the client
        back = client_reconstruct(stored)
        ok = hashlib.sha256(field).hexdigest() == hashlib.sha256(back).hexdigest()
        ratio = raw / max(1, len(stored))
        print(f"{kind:<16}{raw:>12,}{len(stored):>14,}{ratio:>8.1f}x   {'yes, SHA match' if ok else 'NO, MISMATCH'}")
    print("\nraw bytes = the field compressed on its own (no rule).")
    print("server holds = only the residual, compressed; the rule is zero bytes on the server (it is in the client program).")
    print("ratio = how much less the database holds once the rule lives on the client.")
    print("Random has no shape, so the residual is the whole field and the ratio is ~1: it honestly wins nothing.")


main()
