let token = localStorage.getItem("adminToken");

// Show login or panel
window.onload = () => {
  if (token) {
    document.getElementById("login-section").classList.add("hidden");
    document.getElementById("admin-panel").classList.remove("hidden");
    loadProducts();
    loadOrders();
  }
};

// Login
async function login(e) {
  e.preventDefault();
  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;

  const res = await fetch("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });

  if (res.ok) {
    const data = await res.json();
    token = data.token;
    localStorage.setItem("adminToken", token);
    document.getElementById("login-section").classList.add("hidden");
    document.getElementById("admin-panel").classList.remove("hidden");
    loadProducts();
    loadOrders();
  } else {
    alert("Invalid credentials!");
  }
}

// Logout
function logout() {
  localStorage.removeItem("adminToken");
  window.location.reload();
}

// Load Products
async function loadProducts() {
  const res = await fetch("/api/products");
  const products = await res.json();
  const container = document.getElementById("products");
  container.innerHTML = "";

  products.forEach((p) => {
    const div = document.createElement("div");
    div.classList.add("product-card");
    div.innerHTML = `
      <img src="${p.image}" alt="${p.name}">
      <h3>${p.name}</h3>
      <p>${p.category} - $${p.price}</p>
      <p>${p.description}</p>
      <button onclick="deleteProduct(${p.id})">Delete</button>
    `;
    container.appendChild(div);
  });
}

// Add Product
async function addProduct(e) {
  e.preventDefault();
  const formData = new FormData();
  formData.append("name", document.getElementById("name").value);
  formData.append("category", document.getElementById("category").value);
  formData.append("price", document.getElementById("price").value);
  formData.append("description", document.getElementById("description").value);
  if (document.getElementById("image").files[0]) {
    formData.append("image", document.getElementById("image").files[0]);
  }

  const res = await fetch("/api/products", {
    method: "POST",
    headers: { Authorization: "Bearer " + token },
    body: formData,
  });

  if (res.ok) {
    alert("Product added!");
    loadProducts();
  } else {
    alert("Failed to add product.");
  }
}

// Delete Product
async function deleteProduct(id) {
  if (!confirm("Delete this product?")) return;

  const res = await fetch(/api/products/${id}, {
    method: "DELETE",
    headers: { Authorization: "Bearer " + token },
  });

  if (res.ok) {
    alert("Product deleted!");
    loadProducts();
  } else {
    alert("Failed to delete product.");
  }
}

// Load Orders
async function loadOrders() {
  const res = await fetch("/api/orders", {
    headers: { Authorization: "Bearer " + token },
  });
  const orders = await res.json();
  const container = document.getElementById("orders");
  container.innerHTML = "";

  orders.forEach((o) => {
    const div = document.createElement("div");
    div.classList.add("order-card");
    div.innerHTML = `
      <h4>Order #${o.id}</h4>
      <p><b>Name:</b> ${o.customerName}</p>
      <p><b>Phone:</b> ${o.phone}</p>
      <p><b>Address:</b> ${o.address}</p>
      <p><b>Payment:</b> ${o.payment}</p>
      <p><b>Total:</b> $${o.total}</p>
      <p><b>Items:</b> ${JSON.parse(o.items).map(i => i.name).join(", ")}</p>
    `;
    container.appendChild(div);
  });
}