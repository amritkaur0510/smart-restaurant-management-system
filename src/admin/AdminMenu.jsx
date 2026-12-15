import "../styles/AdminMenu.css"
import { useEffect, useState } from "react";
import "../styles/AdminMenu.css";

const API_URL = "http://localhost:5000/api/menu";

function AdminMenu() {

    const emptyForm = {
        name: "",
        category: "",
        cuisine: "",
        description: "",
        ingredients: "",
        price: "",
        dietary_info: "",
        allergens: "",
        is_available: 1
    };

    const [menuItems, setMenuItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [formData, setFormData] = useState(emptyForm);

    // Get all menu items
    async function getMenuItems() {
        try {
            setLoading(true);

            const response = await fetch(API_URL);

            if (!response.ok) {
                throw new Error("Unable to load menu items.");
            }

            const data = await response.json();
            setMenuItems(data);

        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
    async function loadMenuItems() {
        try {
            const response = await fetch(API_URL);

            if (!response.ok) {
                throw new Error("Unable to load menu items.");
            }

            const data = await response.json();
            setMenuItems(data);
        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    }

    loadMenuItems();
}, []);

    // Handle form input changes
    function handleInputChange(event) {
        const { name, value } = event.target;

        setFormData(previousData => ({
            ...previousData,
            [name]: value
        }));
    }

    // Open add dish form
    function handleAddItem() {
        setEditingItem(null);
        setFormData(emptyForm);
        setShowForm(true);
        setMessage("");
    }

    // Open edit dish form
    function handleEditItem(item) {
        setEditingItem(item.item_id);

        setFormData({
            name: item.name || "",
            category: item.category || "",
            cuisine: item.cuisine || "",
            description: item.description || "",
            ingredients: item.ingredients || "",
            price: item.price ?? "",
            dietary_info: item.dietary_info || "",
            allergens: item.allergens || "",
            is_available: item.is_available
        });

        setShowForm(true);
        setMessage("");
    }

    // Add or update a menu item
    async function handleSaveItem(event) {
        event.preventDefault();

        try {
            const isEditing = editingItem !== null;

            const response = await fetch(
                isEditing ? `${API_URL}/${editingItem}` : API_URL,
                {
                    method: isEditing ? "PUT" : "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "include",
                    body: JSON.stringify({
                        ...formData,
                        price: Number(formData.price)
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to save menu item.");
            }

            setMessage(data.message);
            setShowForm(false);
            setEditingItem(null);
            setFormData(emptyForm);

            await getMenuItems();

        } catch (error) {
            setMessage(error.message);
        }
    }

    // Change dish availability
    async function handleAvailability(item) {
        try {
            const response = await fetch(`${API_URL}/${item.item_id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    name: item.name,
                    category: item.category,
                    cuisine: item.cuisine,
                    description: item.description,
                    ingredients: item.ingredients,
                    price: Number(item.price),
                    dietary_info: item.dietary_info,
                    allergens: item.allergens,
                   is_available: item.is_available === 1 ? 0 : 1
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to update availability.");
            }

            setMessage(data.message);
            await getMenuItems();

        } catch (error) {
            setMessage(error.message);
        }
    }

    // Delete a menu item
    async function handleDeleteItem(itemId) {
        const confirmed = window.confirm(
            "Are you sure you want to delete this menu item?"
        );

        if (!confirmed) return;

        try {
            const response = await fetch(`${API_URL}/${itemId}`, {
                method: "DELETE",
                credentials: "include"
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to delete menu item.");
            }

            setMessage(data.message);
            await getMenuItems();

        } catch (error) {
            setMessage(error.message);
        }
    }

    if (loading) {
        return <p>Loading menu items...</p>;
    }

    return (
        <div className="adminMenuPage">

            <div className="adminMenuHeader">
                <div>
                    <h1>Menu Management</h1>
                    <p>Manage your restaurant menu items.</p>
                </div>

                <button onClick={handleAddItem}>
                    <i className="bi bi-plus-lg"></i> Add New Dish
                </button>
            </div>

            {message && (
                <p className="adminMenuMessage">{message}</p>
            )}

            {showForm && (
                <form className="adminMenuForm" onSubmit={handleSaveItem}>

                    <h2>
                        {editingItem !== null ? "Edit Dish" : "Add New Dish"}
                    </h2>

                    <div className="adminMenuFormGrid">

                        <label>
                            Dish Name
                            <input
                                name="name"
                                value={formData.name}
                                onChange={handleInputChange}
                                required
                            />
                        </label>

                        <label>
                            Category
                            <input
                                name="category"
                                value={formData.category}
                                onChange={handleInputChange}
                                required
                            />
                        </label>

                        <label>
                            Cuisine
                            <input
                                name="cuisine"
                                value={formData.cuisine}
                                onChange={handleInputChange}
                                required
                            />
                        </label>

                        <label>
                            Price
                            <input
                                type="number"
                                name="price"
                                value={formData.price}
                                onChange={handleInputChange}
                                min="0"
                                step="0.01"
                                required
                            />
                        </label>

                        <label className="adminMenuFullWidth">
                            Description
                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleInputChange}
                            />
                        </label>

                        <label>
                            Ingredients
                            <input
                                name="ingredients"
                                value={formData.ingredients}
                                onChange={handleInputChange}
                                placeholder="Separate with commas"
                            />
                        </label>

                        <label>
                            Dietary Information
                            <input
                                name="dietary_info"
                                value={formData.dietary_info}
                                onChange={handleInputChange}
                                placeholder="e.g. Vegetarian, Vegan"
                            />
                        </label>

                        <label className="adminMenuFullWidth">
                            Allergens
                            <input
                                name="allergens"
                                value={formData.allergens}
                                onChange={handleInputChange}
                                placeholder="Separate with commas"
                            />
                        </label>

                        {editingItem !== null && (
                            <label>
                                Availability
                                <select
                                    name="is_available"
                                    value={String(formData.is_available)}
                                    onChange={event =>
                                        setFormData(previousData => ({
                                            ...previousData,
                                            is_available: Number(event.target.value)
                                        }))
                                    }
                                >
                                    <option value="1">Available</option>
                                    <option value="0">Unavailable</option>
                                </select>
                            </label>
                        )}

                    </div>

                    <div className="adminMenuFormButtons">
                        <button type="submit">
                            {editingItem !== null ? "Save Changes" : "Add Dish"}
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setShowForm(false);
                                setEditingItem(null);
                                setFormData(emptyForm);
                            }}
                        >
                            Cancel
                        </button>
                    </div>

                </form>
            )}

            <div className="adminMenuList">

                {menuItems.length === 0 ? (
                    <p>No menu items found.</p>
                ) : (
                    menuItems.map(item => (
                        <div className="adminMenuCard" key={item.item_id}>

                            <div className="adminMenuCardInfo">
                                <h3>{item.name}</h3>

                                <p>{item.category} · {item.cuisine}</p>

                                <p>{item.description}</p>

                                <strong>
                                    ${Number(item.price).toFixed(2)}
                                </strong>

                                <span className={
                                    item.is_available
                                        ? "availableStatus"
                                        : "unavailableStatus"
                                }>
                                    {item.is_available ? "Available" : "Unavailable"}
                                </span>
                            </div>

                            <div className="adminMenuCardActions">

                                <button onClick={() => handleEditItem(item)}>
                                    Edit
                                </button>

                                <button onClick={() => handleAvailability(item)}>
                                    {item.is_available
                                        ? "Mark Unavailable"
                                        : "Mark Available"}
                                </button>

                                <button onClick={() => handleDeleteItem(item.item_id)}>
                                    Delete
                                </button>

                            </div>

                        </div>
                    ))
                )}

            </div>

        </div>
    );
}

export default AdminMenu;
