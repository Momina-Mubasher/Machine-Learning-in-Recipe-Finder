
from flask import Flask, request, jsonify
import requests
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.neighbors import NearestNeighbors
from sklearn.naive_bayes import MultinomialNB

app = Flask(__name__)

# =========================
# 🔹 GLOBAL MODELS
# =========================
vectorizer = TfidfVectorizer(lowercase=True, stop_words="english")
knn = None
nb = None
recipes = []

# =========================
# 🔹 LOAD + LABEL DATA
# ====================
def load_recipes():
    try:
        recipes = []

        response = requests.get("http://localhost:5000/api/recipes")
        data = response.json()

        for r in data:
            name = r["name"].lower()
            ingredients_text = " ".join(r.get("ingredients", [])).lower()

            # =========================
            # 🍰 LABELING RULES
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

        return recipes   # ✅ FIXED (was wrong before)

    except Exception as e:
        print("Error loading recipes:", e)
        return []
# =========================
# 🔥 TRAIN MODEL
# =========================
def train_model():
    global recipes, knn, nb

    recipes = load_recipes()

    if len(recipes) == 0:
        print("❌ No recipes loaded")
        return

    texts = [r["ingredients_text"] for r in recipes]
    labels = [r["category"] for r in recipes]

    # TF-IDF
    X = vectorizer.fit_transform(texts)

    # KNN (recommendation)
    knn = NearestNeighbors(n_neighbors=3, metric="cosine")
    knn.fit(X)

    # Naive Bayes (classification)
    nb = MultinomialNB()
    nb.fit(X, labels)

    print("✅ Model trained successfully")
    print("Total recipes:", len(recipes))
    print("Labels:", set(labels))

# Train on startup
train_model()

# =========================
# 🔥 KNN RECOMMENDATION
# =========================
@app.route("/recommend", methods=["POST"])
def recommend():
    data = request.json
    user_items = " ".join(data["ingredients"]).lower()

    user_vec = vectorizer.transform([user_items])
    distances, indices = knn.kneighbors(user_vec)

    results = [recipes[i] for i in indices[0]]
    return jsonify(results)

# =========================
# 🔥 NAIVE BAYES CLASSIFIER
# =========================
@app.route("/classify", methods=["POST"])
def classify():
    data = request.json
    user_text = " ".join(data["ingredients"]).lower()

    vec = vectorizer.transform([user_text])
    prediction = nb.predict(vec)[0]

    # 🔍 DEBUG
    print("INPUT:", user_text)
    print("PREDICTION:", prediction)

    return jsonify({
        "predictedType": prediction
    })

# =========================
# 🔄 RELOAD MODEL
# =========================
@app.route("/reload", methods=["GET"])
def reload():
    train_model()
    return jsonify({"message": "Model reloaded"})

# =========================
# 🚀 RUN SERVER
# =========================
if __name__ == "__main__":
    app.run(port=5001, debug=True)
