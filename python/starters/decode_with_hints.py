def to_int(bits: str) -> int:
    """Text of 0s and 1s -> a number whose bit j is character j."""
    return int(bits[::-1], 2)


def to_text(number: int, length: int) -> str:
    """The reverse of to_int: character j is bit j of the number."""
    return "".join("1" if number >> j & 1 else "0" for j in range(length))


def recover(oracle) -> str:
    info = oracle.info()
    n, r, w = info["n"], info["r"], info["w"]
    rows = [to_int(row) for row in info["H"]]  # rows[i] >> j & 1 is H[i][j]
    s = to_int(info["s"])  # s >> i & 1 is syndrome bit i
    print(f"n = {n}, r = {r}, w = {w}, at most {info['max_hints']} hints")
    print("row 0 of H starts with", info["H"][0][:40])

    # j = oracle.hint() gives you one position j where the planted error vector e has a 1.

    # TODO: find a vector e with H·e = s and at most w ones, using as few hints as you can.
    # Return it as text of n characters: character j is "1" when e has a 1 at position j.
    # For now this returns the all-zero vector, whose syndrome is all zeros, not s.
    return to_text(0, n)
