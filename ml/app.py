
from flask import Flask, request, jsonify
from flask_cors import CORS
import requests

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.neighbors import NearestNeighbors
from sklearn.naive_bayes import MultinomialNB

app = Flask(__name__)
CORS(app)

# =========================
# 🔹 LOAD + LABEL RECIPES
# =========================
def load_recipes():
    try:
        response = requests.get("http://localhost:5000/api/recipes")
        data = response.json()

        recipes = []

        for r in data:
            name = r["name"].lower()
            ingredients_text = " ".join(r.get("ingredients", [])).lower()

            # =========================
            # 🍰 LABELING LOGIC
            # =========================
            if "cookie" in name:
                label = "cookies"
            elif "brownie" in name:
                label = "brownies"
            elif "cake" in name:
                label = "cake"
            else:
                label = "others"

            r["ingredients_text"] = ingredients_text
            r["category"] = label

            recipes.append(r)

        return recipes

    except Exception as e:
        print("Error loading recipes:", e)
        return []

# Load data
recipes = load_recipes()

# =========================
# 🔹 FEATURE ENGINEERING
# =========================
vectorizer = TfidfVectorizer(stop_words="english", lowercase=True)
X = vectorizer.fit_transform([r["ingredients_text"] for r in recipes])

# =========================
# 🔥 KNN MODEL
# =========================
knn = NearestNeighbors(n_neighbors=3, metric="cosine")
knn.fit(X)

# =========================
# 🔥 NAIVE BAYES MODEL
# =========================
labels = [r["category"] for r in recipes]
nb = MultinomialNB()
nb.fit(X, labels)

# =========================
# 🔥 KNN ROUTE
# =========================
@app.route("/recommend", methods=["POST"])
def recommend():
    data = request.json
    ingredients = " ".join(data["ingredients"]).lower()

    vec = vectorizer.transform([ingredients])
    distances, indices = knn.kneighbors(vec)

    results = [recipes[i] for i in indices[0]]
    return jsonify(results)

# =========================
# 🔥 NAIVE BAYES ROUTE
# =========================
@app.route("/classify", methods=["POST"])
def classify():
    data = request.json
    ingredients = " ".join(data["ingredients"]).lower()

    vec = vectorizer.transform([ingredients])
    prediction = nb.predict(vec)[0]

    print("INPUT:", ingredients)
    print("PREDICTED:", prediction)

    return jsonify({
        "predictedType": prediction
    })

# =========================
# 🚀 RUN SERVER
# =========================
if __name__ == "__main__":
    app.run(port=8000, debug=True)
