import matplotlib.pyplot as plt
import numpy as np

x = np.array([2023, 2024, 2025, 2026])
y1 = np.array([15, 25, 30, 20])

y2 = np.array([10, 5, 40, 25])

plt.plot(
    x, y1,
    marker="o",
    markerfacecolor="#62a69e",
    markeredgecolor="#62a69e",
    linestyle="dashdot",

)
plt.plot(x,y2,
         marker = ".",
         markersize = 10,
         markerfacecolor = "#62a69e",
         linestyle = "solid",
         )

plt.show()