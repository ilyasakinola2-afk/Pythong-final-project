import numpy as np

rng = np.random.default_rng(42)



rng.integers(1, 10, size=5)
rng.random((2, 3))
rng.uniform(10, 20, size=5)
rng.choice([10, 20, 30], size=2)