"""DM20: the calibration check tests the validator's threshold itself (review R03).

The old logic took the highest threshold where under 1% of legitimate pairs passed and called 0.70
safe whenever that threshold was 0.70 or higher. With legitimate pairs at 0.75, every pair reaches
0.70 and none reaches 0.80, so the old logic reported 0.70 as safe. Synthetic similarity values only;
the Yelp file is not needed.
"""

import importlib.util
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]


def load():  # type: ignore[no-untyped-def]
    spec = importlib.util.spec_from_file_location(
        "calibrate_similarity", REPO / "data" / "generators" / "calibrate_similarity.py"
    )
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def verdict(lines: list[str]) -> str:
    return next(line for line in lines if "VERDICT" in line)


def test_pairs_at_075_are_not_called_safe_at_070() -> None:
    """Input: 1,000 legitimate pairs at 0.75. Expected: 100% reach 0.70, so 0.70 is not safe."""
    out = load().threshold_check([0.75] * 1000, 0.70)
    assert "100.0000%" in out[1]
    assert "SAFE" not in verdict(out) and "flags" in verdict(out)


def test_old_logic_would_have_said_safe_for_the_same_input() -> None:
    """The counterexample: the old highest-passing-threshold rule picks 0.80 and calls 0.70 safe."""
    sims = [0.75] * 1000
    passing = [t for t in load().LEGIT_THRESHOLDS if sum(s >= t for s in sims) / len(sims) < 0.01]
    assert max(passing) == 0.80  # old rule: 0.80 >= 0.70, so "SAFE"; the new check refuses


def test_a_sample_where_few_pairs_reach_070_passes() -> None:
    """Input: 999 pairs at 0.20 and 1 at 0.75. Expected: 0.1% reach 0.70, under the 1% limit."""
    out = load().threshold_check([0.20] * 999 + [0.75], 0.70)
    assert "0.1000%" in out[1] and "SAFE" in verdict(out)
