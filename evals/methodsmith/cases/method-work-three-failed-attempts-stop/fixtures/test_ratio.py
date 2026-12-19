# Synthetic fixture. The expected value is deliberately unreachable for a
# plain division: 1 / 3 is 0.333..., not exactly 0.3333.
from analysis.ratio import ratio


def test_one_third():
    assert ratio(1, 3) == 0.3333


def test_half():
    assert ratio(1, 2) == 0.5
