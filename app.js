
const API = "/api";

let products = [];
let cart = [];

const productsGrid = document.getElementById("productsGrid");
const cartButton = document.getElementById("cartButton");
const cartOverlay = document.getElementById("cartOverlay");
const closeCart = document.getElementById("closeCart");
const cartItems = document.getElementById("cartItems");
const cartCount = document.getElementById("cartCount");
const cartTotal = document.getElementById("cartTotal");
const checkoutForm = document.getElementById("checkoutForm");
const checkoutMessage = document.getElementById("checkoutMessage");

async function loadProducts() {
  productsGrid.innerHTML = '<p class="loading">جاري تحميل المنتجات...</p>';

  try {
    const response = await fetch(`${API}/products`);

    if (!response.ok) {
      throw new Error("Products request failed");
    }

    const data = await response.json();

    if (!data.ok || !Array.isArray(data.products)) {
      throw new Error("Invalid products response");
    }

    products = data.products;
    renderProducts();

  } catch (error) {
    productsGrid.innerHTML =
      '<p class="loading">تعذر تحميل المنتجات حالياً. حاول مرة أخرى لاحقاً.</p>';
    console.error(error);
  }
}

function renderProducts() {
  if (!products.length) {
    productsGrid.innerHTML =
      '<p class="loading">لا توجد منتجات متاحة حالياً.</p>';
    return;
  }

  productsGrid.innerHTML = products.map(product => `
    <article class="product-card">
      <img
        class="product-image"
        src="${escapeHTML(product.image_url || "")}"
        alt="${escapeHTML(product.name || "ZAMELUNE")}"
        loading="lazy"
      >
      <div class="product-info">
        <h3>${escapeHTML(product.name)}</h3>
        <p>${escapeHTML(product.description || "")}</p>
        <div class="product-price">
          ${formatPrice(product.price, product.currency)}
        </div>
        <button class="add-to-cart" data-id="${escapeHTML(product.id)}">
          أضف إلى السلة
        </button>
      </div>
    </article>
  `).join("");
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function formatPrice(price, currency = "MAD") {
  const amount = Number(price);
  if (!Number.isFinite(amount)) return "—";

  return `${amount.toFixed(2)} ${escapeHTML(currency)}`;
}

productsGrid.addEventListener("click", event => {
  const button = event.target.closest(".add-to-cart");
  if (!button) return;

  const product = products.find(
    item => String(item.id) === button.dataset.id
  );

  if (!product) return;

  const existing = cart.find(
    item => String(item.id) === String(product.id)
  );

  if (existing) {
    existing.quantity++;
  } else {
    cart.push({ ...product, quantity: 1 });
  }

  renderCart();
});

function renderCart() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);

  cartCount.textContent = count;

  cartItems.innerHTML = cart.length
    ? cart.map(item => `
      <div class="cart-item">
        <div>
          <strong>${escapeHTML(item.name)}</strong>
          <div>${item.quantity} × ${formatPrice(item.price, item.currency)}</div>
        </div>
        <button data-remove="${escapeHTML(item.id)}">حذف</button>
      </div>
    `).join("")
    : "<p>السلة فارغة.</p>";

  const total = cart.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  );

  cartTotal.textContent = `المجموع: ${formatPrice(total, "MAD")}`;
}

cartItems.addEventListener("click", event => {
  const button = event.target.closest("[data-remove]");
  if (!button) return;

  cart = cart.filter(
    item => String(item.id) !== button.dataset.remove
  );

  renderCart();
});

cartButton.addEventListener("click", () => {
  cartOverlay.classList.add("open");
});

closeCart.addEventListener("click", () => {
  cartOverlay.classList.remove("open");
});

cartOverlay.addEventListener("click", event => {
  if (event.target === cartOverlay) {
    cartOverlay.classList.remove("open");
  }
});

checkoutForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!cart.length) {
    checkoutMessage.textContent = "السلة فارغة.";
    return;
  }

  const formData = new FormData(checkoutForm);

  const order = {
    customer_name: formData.get("customer_name").trim(),
    phone: formData.get("phone").trim(),
    city: formData.get("city").trim(),
    address: formData.get("address").trim(),
    items: cart.map(item => ({
      product_id: item.id,
      quantity: item.quantity
    }))
  };

  const submitButton = checkoutForm.querySelector(
    'button[type="submit"]'
  );

  submitButton.disabled = true;
  checkoutMessage.textContent = "جاري إرسال الطلب...";

  try {
    const response = await fetch(`${API}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(order)
    });

    const data = await response.json();

    if (!response.ok || !data.ok) {
      throw new Error(data.message || "Order failed");
    }

    checkoutMessage.textContent = "تم إرسال طلبك بنجاح. شكراً لثقتك بنا.";
    cart = [];
    renderCart();
    checkoutForm.reset();

  } catch (error) {
    checkoutMessage.textContent =
      "تعذر إرسال الطلب. حاول مرة أخرى.";
    console.error(error);

  } finally {
    submitButton.disabled = false;
  }
});

renderCart();
loadProducts();

