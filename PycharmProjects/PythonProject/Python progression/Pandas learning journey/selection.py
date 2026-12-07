import pandas as pd

df = pd.read_csv("original-151-pokemons.csv")
df = df.dropna(subset = ["Type2"])

print(df.to_string())