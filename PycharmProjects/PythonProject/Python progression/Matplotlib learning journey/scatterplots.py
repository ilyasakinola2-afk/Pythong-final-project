import matplotlib.pyplot as plt
import numpy as np

x = np.array([0,1,1,2,3,4,5,6,7,7,8])
y = np.array([55,60,65,62,68,70,75,78,82,85,87])

plt.scatter(x,y, color = "red",
            )
plt.title("Test scores")
plt.xlabel("Hours_studied")
plt.ylabel("scores")


plt.show()