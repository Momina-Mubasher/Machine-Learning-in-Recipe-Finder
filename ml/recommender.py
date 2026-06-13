from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.neighbors import NearestNeighbors

class RecipeKNNRecommender:
    def __init__(self, recipes):
        self.recipes = recipes

        # convert ingredients to text
        self.texts = [
            " ".join(r["ingredients"]) for r in recipes
        ]

        self.vectorizer = TfidfVectorizer()
        self.X = self.vectorizer.fit_transform(self.texts)

        # KNN model
        self.model = NearestNeighbors(n_neighbors=3, metric="cosine")
        self.model.fit(self.X)

    def recommend(self, user_ingredients):
        user_text = " ".join(user_ingredients)
        user_vec = self.vectorizer.transform([user_text])

        distances, indices = self.model.kneighbors(user_vec)

        results = []
        for idx in indices[0]:
            recipe = self.recipes[idx]
            results.append(recipe)

        return results