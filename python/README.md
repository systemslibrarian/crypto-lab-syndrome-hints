# Syndrome Hints Python kit

This kit plays the same game as the
[Challenge on the page](https://systemslibrarian.github.io/crypto-lab-syndrome-hints/#challenge),
on your own computer. You need Python 3.10 or newer. There is nothing to install.

Run only your own or trusted Python files. The native runner executes the selected file with your
local account’s permissions, including access to files and the network available to that account.

## Start here

1. Open `starters/decode_with_hints.py` and read it. It already turns the rows of H and the
   syndrome into Python numbers for you.
2. Run it. It returns the all-zero vector, so it wins no games yet.

   ```sh
   python3 run_game.py starters/decode_with_hints.py
   ```

3. Change the program until it wins every game. Then find out how few hints it really needs.

On Windows, type `py` instead of `python3`.

## The exercise

Every game makes a new random parity-check matrix H with r = 100 rows and n = 200 columns,
plants a new error vector e with exactly w = 22 ones, and computes the syndrome
s = H·e over GF(2) (every sum is taken mod 2). Your program receives H and s, but not e.

| Call | Cost | What it returns |
| --- | --- | --- |
| `oracle.info()` | free, at most 4 calls | a dictionary with `n`, `k`, `r`, `w`, `max_hints` and `H`, a list of r texts of n characters `0` or `1` (character j of row i is H[i][j]), and `s`, one text of r characters |
| `oracle.hint()` | one hint, at most 18 per game | one position j (0 to 199) where e has a 1. A hint never repeats a position. The order is random |

Call both with nothing between the parentheses. A 19th hint, a 5th `info()` call or an argument
ends the game as an error, never as a win.

`recover(oracle)` must return one text string of exactly 200 characters, each `0` or `1`:
character j is `1` when your vector has a 1 at position j. You win when

1. H·e equals s, bit for bit, and
2. your vector has at most w = 22 ones.

Any vector that passes both checks counts, also one that is not the planted vector. On these
sizes another such vector exists in about 1 game in 10.

A Python number can hold a whole row of H: bit j of the number is column j, and the operator
`^` adds two rows over GF(2). The starter's `to_int` makes such numbers for you.

`run_game.py` prints what happened in each game, then your success rate with a 95% interval.
Add `--trials 20` to play more games.

Your program runs in a separate Python process. The runner keeps the game state and exposes the
oracle methods through the classroom interface. The file you select still runs with your local
account’s permissions, including its access to files and the network. Run only your own or
trusted Python files.

Your program may use 4 seconds for each game. An error, a broken rule or more time than that ends
the whole run. Stopped games are excluded from the win and loss counts.

## A number to work out first

After h hints, n − h positions and w − h error positions remain unknown. One guess of
information-set decoding picks r of those n − h columns at random and assumes that every unknown
error position is among them. Work out the chance that this is true, for each number of hints.
To check your formula: with no hints it is about 1 in 15 million. Then let your program print
how many guesses it needed, and compare.

## What is in the kit

- `starters/`: the program for you to finish.
- `solutions/`: one worked answer. Try it yourself first.
- `oracle.py`: the game: the random instance, the hints and the two checks.
- `run_game.py`: plays the games and counts the wins.
- `labkit/separate_process.py`: runs your program in its own process.
- `labkit/`: small helper functions. You do not need to read them.
- `tests/` and `fixtures/`: checks for the kit itself. Run them with
  `python3 -m unittest discover -s tests`.

These are small teaching instances. Real code-based schemes such as Classic McEliece and HQC use
far longer codes, and this game says nothing about their security.
