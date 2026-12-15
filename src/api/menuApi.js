const API_URL = "http://localhost:5000/api/menu";

async function getMenu() {
    const response = await fetch(API_URL);

    if (!response.ok) {
        throw new Error("Failed to fetch menu");
    }

    const data = await response.json();

    return data
        .filter((dish) => dish.is_available)
        .map((dish) => ({
            id: dish.item_id,
            name: dish.name,
            category: dish.category,
            cuisine: dish.cuisine,
            price: Number(dish.price),
            description: dish.description,
            ingredients: dish.ingredients
                ? dish.ingredients.split(",").map((item) => item.trim())
                : [],
            dietaryInfo: dish.dietary_info
                ? dish.dietary_info.split(",").map((item) => item.trim())
                : [],
            allergens: dish.allergens
                ? dish.allergens.split(",").map((item) => item.trim())
                : []
        }));
}

export default getMenu;