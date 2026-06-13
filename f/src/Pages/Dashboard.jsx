import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const Dashboard = () => {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [kitchenItem, setKitchenItem] = useState("");
  const [shoppingItem, setShoppingItem] = useState("");
  const [loading, setLoading] = useState(true);
  const [suggestedRecipe, setSuggestedRecipe] = useState(null);
  const [allRecipes, setAllRecipes] = useState([]);

  // =========================
  // 🔄 LOAD USER + RECIPES
  // =========================
  useEffect(() => {
    const email = localStorage.getItem("activeUser");

    if (!email) {
      alert("Please login first!");
      navigate("/login");
      return;
    }

    // 🔹 Load user
    fetch(`http://localhost:5000/api/user/${email}`)
      .then((res) => {
        if (!res.ok) throw new Error("User not found!");
        return res.json();
      })
      .then((data) => {
        setUser(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        alert("Error loading user data!");
        navigate("/login");
      });

    // 🔹 Load recipes
    fetch("http://localhost:5000/api/recipes")
      .then((res) => res.json())
      .then((data) => {
        setAllRecipes(data);
      })
      .catch((err) => console.error("Error fetching recipes:", err));
  }, [navigate]);

  // =========================
  // 🍴 KITCHEN ITEMS
  // =========================
  const addKitchenItem = async () => {
    if (!kitchenItem.trim()) return;

    const updatedItems = [...user.kitchenItems, kitchenItem];
    await updateUser(updatedItems, user.shoppingList);
    setUser({ ...user, kitchenItems: updatedItems });
    setKitchenItem("");
  };

  const removeKitchenItem = async (index) => {
    const updated = user.kitchenItems.filter((_, i) => i !== index);
    await updateUser(updated, user.shoppingList);
    setUser({ ...user, kitchenItems: updated });
  };

  // =========================
  // 🛒 SHOPPING LIST
  // =========================
  const addShoppingItem = async () => {
    if (!shoppingItem.trim()) return;

    const updatedList = [...user.shoppingList, shoppingItem];
    await updateUser(user.kitchenItems, updatedList);
    setUser({ ...user, shoppingList: updatedList });
    setShoppingItem("");
  };

  const removeShoppingItem = async (index) => {
    const updated = user.shoppingList.filter((_, i) => i !== index);
    await updateUser(user.kitchenItems, updated);
    setUser({ ...user, shoppingList: updated });
  };

  // =========================
  // 🔄 UPDATE USER
  // =========================
  const updateUser = async (kitchenItems, shoppingList) => {
    try {
      await fetch(`http://localhost:5000/api/user/${user.email}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kitchenItems, shoppingList }),
      });
    } catch (err) {
      console.error("Update failed:", err);
    }
  };

  // =========================
  // 🤖 ML: KNN + NAIVE BAYES
  // =========================
  const suggestRecipe = async () => {
    const ingredients = user.kitchenItems.map((item) =>
      item.toLowerCase()
    );

    if (ingredients.length === 0) {
      alert("Please add some kitchen items first!");
      return;
    }

    try {
      // 🔹 KNN Recommendation
      const recRes = await fetch("http://localhost:8000/recommend", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ingredients }),
      });

      // 🔹 Naive Bayes Classification
      const nbRes = await fetch("http://localhost:8000/classify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ingredients }),
      });

      if (!recRes.ok || !nbRes.ok) {
        throw new Error("ML API failed");
      }

      const recommendations = await recRes.json();
      const nbData = await nbRes.json();

      if (!recommendations || recommendations.length === 0) {
        alert("No recipes found!");
        return;
      }

      // 🔥 Merge both results
      setSuggestedRecipe({
        ...recommendations[0],
        predictedType: nbData.predictedType,
      });

    } catch (err) {
      console.error(err);
      alert("Could not connect to ML service.");
    }
  };

  // =========================
  // 🚪 LOGOUT
  // =========================
  const handleLogout = () => {
    localStorage.removeItem("activeUser");
    localStorage.removeItem("username");
    navigate("/login");
  };

  if (loading) return <h2>Loading dashboard...</h2>;

  return (
    <main className="dashboard">
      <h1>
        Welcome, <span>{user.username}</span>!
      </h1>

      {/* 🍴 Kitchen */}
      <section>
        <h2>🍴 Kitchen Items</h2>

        <input
          type="text"
          placeholder="Add kitchen item..."
          value={kitchenItem}
          onChange={(e) => setKitchenItem(e.target.value)}
        />

        <button onClick={addKitchenItem}>Add</button>

        <ul>
          {user.kitchenItems.map((item, i) => (
            <li key={i}>
              {item}
              <button onClick={() => removeKitchenItem(i)}> x </button>
            </li>
          ))}
        </ul>
      </section>

      {/* 🛒 Shopping */}
      <section>
        <h2>🛒 Shopping List</h2>

        <input
          type="text"
          placeholder="Add shopping item..."
          value={shoppingItem}
          onChange={(e) => setShoppingItem(e.target.value)}
        />

        <button onClick={addShoppingItem}>Add</button>

        <ul>
          {user.shoppingList.map((item, i) => (
            <li key={i}>
              {item}
              <button onClick={() => removeShoppingItem(i)}> x </button>
            </li>
          ))}
        </ul>
      </section>

      {/* 🤖 ML Section */}
      <section className="suggest-section">
        <h2>📅 Meal Planner Tool</h2>
        <h3>🍳 Aj Kia Pakaey?</h3>

        <button onClick={suggestRecipe}>
          Suggest Recipe
        </button>

        {suggestedRecipe && (
  <div className="suggested-recipe">
    <h3>{suggestedRecipe.name}</h3>

    <p>
      <strong>Ingredients:</strong>{" "}
      {suggestedRecipe.ingredients?.join(", ")}
    </p>

    <h4>Steps:</h4>
    <ol>
      {suggestedRecipe.steps?.map((step, i) => (
        <li key={i}>{step}</li>
      ))}
    </ol>

    {/* ✅ CATEGORY FIXED */}
    {suggestedRecipe?.predictedType && (
      <div style={{ marginTop: "10px", fontWeight: "bold" }}>
        🍽️ Category: {suggestedRecipe.predictedType}
      </div>
    )}
  </div>
)}
      </section>

      <div style={{ textAlign: "center", marginTop: "40px" }}>
        <button onClick={handleLogout}>Logout</button>
      </div>
    </main>
  );
};

export default Dashboard;