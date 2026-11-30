import pandas as pd

data = {
    'Name' : ["Ilyas", "Azeez" ,"Mom"],
    "Age" : [16, 11, 45 ]
}

df = pd.DataFrame(data , index = ["a", "b" , "c"])

df["Occupation"] = [" Secondary student", "Primary student", "Secondary teacher"]

new_row = {
    'Name': ["Dad"],
    'Age': [50],
    'Occupation': ["Primary math teacher"]

}
nr = pd.DataFrame(new_row, index = [ "d"])
df = pd.concat([df, nr])
print(df)

# add a new column stating jobs
# add a new row for sandy