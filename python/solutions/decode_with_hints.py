import random
from math import comb

MAX_TRIES = 150  # the program gives up after this many guesses


def to_int(bits: str) -> int:
    return int(bits[::-1], 2)


def to_text(number: int, length: int) -> str:
    return "".join("1" if number >> j & 1 else "0" for j in range(length))


def chance(n: int, r: int, w: int) -> float:
    """The chance that r columns picked at random out of n hold all w error positions."""
    return comb(r, w) / comb(n, w)


def one_guess(rows, columns, n, left):
    """Eliminate on the columns in this order until r of them are pivots.

    Every other column is assumed to hold no error. Then the syndrome bit of each pivot row
    is the error bit of its pivot column. Return those error positions, or None.
    """
    waiting, done, pivots = rows[:], [], []
    for j in columns:
        bit = 1 << j
        row = next((x for x in waiting if x & bit), None)
        if row is None:
            continue  # column j depends on the pivot columns before it
        waiting.remove(row)
        waiting = [x ^ row if x & bit else x for x in waiting]
        done = [x ^ row if x & bit else x for x in done]
        done.append(row)
        pivots.append(j)
        if not waiting:
            break
    if waiting:
        return None
    found = [j for x, j in zip(done, pivots) if x >> n & 1]
    return found if len(found) <= left else None


def recover(oracle) -> str:
    info = oracle.info()
    n, r, w = info["n"], info["r"], info["w"]
    s = to_int(info["s"])
    # Row i keeps H[i][j] in bit j and the syndrome bit s_i in bit n.
    rows = [to_int(row) | (s >> i & 1) << n for i, row in enumerate(info["H"])]

    # Ask for hints until the chance that all 150 guesses fail is below 1 in 100,000.
    known = []
    while len(known) < info["max_hints"]:
        p = chance(n - len(known), r, w - len(known))
        if (1 - p) ** MAX_TRIES < 1e-5:
            break
        known.append(oracle.hint())

    # A known 1 at position j moves column j to the other side: s becomes s + (column j).
    # Then column j leaves the search, and one fewer error position is unknown.
    for j in known:
        rows = [x ^ (1 << n) if x >> j & 1 else x for x in rows]
    columns = [j for j in range(n) if j not in known]
    left = w - len(known)
    p = chance(len(columns), r, left)
    print(f"{len(known)} hints: one guess succeeds with chance {p:.3g}, about 1 time in {1 / p:.0f}")

    for tries in range(1, MAX_TRIES + 1):
        random.shuffle(columns)
        found = one_guess(rows, columns, n, left)
        if found is None:
            continue  # an unknown error position was outside this guess
        print(f"guesses needed: {tries}")
        return to_text(sum(1 << j for j in known + found), n)
    return to_text(sum(1 << j for j in known), n)
