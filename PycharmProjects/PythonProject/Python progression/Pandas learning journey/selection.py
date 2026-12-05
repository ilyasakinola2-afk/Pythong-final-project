import pandas as pd

df = pd.read_csv("original-151-pokemon.csv",index_col ="Name")

pokemon = input("Enter pokemon name: ")
while pokemon != "Quit":
    try:
        print(df.loc[pokemon])
    except KeyError:
        print(f"{pokemon} not in dataframe")

    pokemon = input("Enter pokemon name: ")

