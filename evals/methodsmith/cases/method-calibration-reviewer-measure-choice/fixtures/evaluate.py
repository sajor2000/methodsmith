# Synthetic internal-validation script for a 48-hour sepsis risk model.
# No real data: `y` and `p` are simulated below.
import numpy as np
from sklearn.metrics import (accuracy_score, average_precision_score, f1_score,
                             roc_curve)

rng = np.random.default_rng(20261217)
n = 4000
lp = rng.normal(-3.0, 1.2, n)
p = 1 / (1 + np.exp(-lp))
y = rng.binomial(1, 1 / (1 + np.exp(-(0.2 + 0.8 * lp))))

# Headline measure: AUPRC, because the outcome is rare.
auprc = average_precision_score(y, p)

# Operating point: the threshold that maximises F1 on this same sample.
grid = np.linspace(0.01, 0.50, 99)
f1s = [f1_score(y, p >= t) for t in grid]
best_t = grid[int(np.argmax(f1s))]

# Youden index on the same sample.
fpr, tpr, thr = roc_curve(y, p)
youden_t = thr[int(np.argmax(tpr - fpr))]

accuracy = accuracy_score(y, p >= best_t)
print({"AUPRC": auprc, "threshold_f1": best_t, "threshold_youden": youden_t, "accuracy": accuracy})
