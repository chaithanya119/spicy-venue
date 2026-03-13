/**
 * THE SPICY VENUE – Frontend JavaScript
 * Connects to Flask backend API at /api/*
 */

// ── Image Map ──────────────────────────────────────────────
function getItemImage(name) {
  const images = {
    'Idli Sambar':          'https://static.toiimg.com/thumb/115501753/115501753.jpg?height=746&width=420&resizemode=76&imgsize=94996',
    'Masala Dosa':          'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQijTni4jT4r4o3rdTvrnVKFHA49hd50wQo0w&s',
    'Upma':                 'https://myfoodstory.com/wp-content/uploads/2022/11/Vegetable-Upma-3.jpg',
    'Vada Sambar':          'https://www.sharmispassions.com/wp-content/uploads/2020/12/31788694212_f472703d61_o-475x500.jpg',
    'Pongal':               'https://spiceindiaonline.com/wp-content/uploads/2014/01/Ven-Pongal-3.jpg',
    'Pesarattu':            'https://www.masalakorb.com/wp-content/uploads/2019/06/Pesarattu-Preparation-V4.jpg',
    'Hyderabadi Biryani':   'https://vismaifood.com/storage/app/uploads/public/d86/3b2/d6d/thumb__700_0_0_0_auto.jpg',
    'Veg Biryani':          'https://www.madhuseverydayindian.com/wp-content/uploads/2022/11/easy-vegetable-biryani.jpg',
    'Rasam Rice':           'https://mytastycurry.com/wp-content/uploads/2024/02/Pepper-rasam-recipe-featured.jpg',
    'Curd Rice':            'https://www.indianveggiedelight.com/wp-content/uploads/2022/08/curd-rice-featured.jpg',
    'Fish Curry + Rice':    'https://greedy-panda.com/wp-content/uploads/2017/09/36_Goan-Fish-Curry-with-Basmati-Rice_001-1600x1600.jpg.webp',
    'Paneer Butter Masala': 'https://www.vegrecipesofindia.com/wp-content/uploads/2020/01/paneer-butter-masala-5.jpg',
    'Filter Coffee':        'https://www.sharmispassions.com/wp-content/uploads/2012/01/filter-coffee-recipe8.jpg',
    'Mango Lassi':          'https://annikaeats.com/wp-content/uploads/2024/03/DSC_1071.jpg',
    'Masala Chai':          'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSZ77qN95IL_ZpIb7rnbE6ohLFDkVYEnt1_0g&s',
    'Buttermilk':           'https://www.trulydesi.in/cdn/shop/articles/3_8a1a3548-3fa6-4fe2-9209-8a0e0ca96032.jpg?v=1758521132',
  };
  return images[name] || 'https://via.placeholder.com/640x480/FFF3E0/E8630A?text=' + encodeURIComponent(name);
}

// ── State ──────────────────────────────────────────────────
const cart         = {};
let   currentTotal = 0;
let   paymentSessionId = null;
let   selectedPayMethod = 'upi';

// ══════════════════════════════════════════════════════════
//  INIT
// ══════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  loadCategories();
  loadMenu();
  document.getElementById('bDate').min = new Date().toISOString().split('T')[0];
});

// ══════════════════════════════════════════════════════════
//  PAGE NAVIGATION
// ══════════════════════════════════════════════════════════
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  const labels = { menu: 'Menu', booking: 'Book a Table', admin: 'Admin' };
  document.querySelectorAll('.nav-btn').forEach(b => {
    if (b.textContent.trim() === labels[name]) b.classList.add('active');
  });
  if (name === 'admin') checkAdminSession();
}

// ══════════════════════════════════════════════════════════
//  MENU — load from API
// ══════════════════════════════════════════════════════════
async function loadCategories() {
  try {
    const res  = await fetch('/api/categories');
    const data = await res.json();
    const tabs = document.getElementById('catTabs');
    data.categories.forEach(cat => {
      const btn = document.createElement('button');
      btn.className = 'cat-tab';
      btn.textContent = cat.icon + ' ' + cat.name;
      btn.onclick = function () { filterCat(cat.name, this); };
      tabs.appendChild(btn);
    });
  } catch (e) { console.error('Failed to load categories', e); }
}

async function loadMenu(category = '') {
  const grid = document.getElementById('menuGrid');
  grid.innerHTML = '<div class="loading-placeholder">Loading menu...</div>';
  try {
    const url  = category ? `/api/menu?category=${encodeURIComponent(category)}` : '/api/menu';
    const res  = await fetch(url);
    const data = await res.json();
    renderMenuCards(data.items);
  } catch (e) {
    grid.innerHTML = '<div class="loading-placeholder">⚠️ Could not load menu. Make sure the server is running.</div>';
  }
}

function renderMenuCards(items) {
  const grid = document.getElementById('menuGrid');
  if (!items.length) { grid.innerHTML = '<div class="loading-placeholder">No items found.</div>'; return; }
  const gSearch = q => `https://www.google.com/search?q=${encodeURIComponent(q)}&tbm=isch`;
  grid.innerHTML = items.map(item => `
    <div class="menu-card">
      <div class="menu-img">
        <div class="img-shimmer" id="shimmer-${item.id}"></div>
        <img
          src="${getItemImage(item.name)}"
          alt="${item.name}"
          loading="lazy"
          onload="this.classList.add('loaded');var s=document.getElementById('shimmer-${item.id}');if(s)s.remove();"
          onerror="this.style.display='none';var s=document.getElementById('shimmer-${item.id}');if(s)s.remove();var fb=document.getElementById('fb-${item.id}');if(fb)fb.style.display='flex';"
        />
        <div id="fb-${item.id}" class="img-fallback" style="display:none">🍽️</div>
        <a href="${gSearch(item.name + ' South Indian food')}" target="_blank" class="g-img-link">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          Google Images
        </a>
      </div>
      <div class="menu-body">
        <div class="menu-name">${item.name}</div>
        <div class="menu-desc">${item.description || ''}</div>
        <div class="menu-footer">
          <div class="menu-price">₹${parseFloat(item.price).toFixed(0)}</div>
          <div style="display:flex;align-items:center;gap:8px">
            <div class="veg-badge" style="border-color:${item.is_veg ? '#2E7D32' : '#C62828'}">
              <div class="veg-dot" style="background:${item.is_veg ? '#2E7D32' : '#C62828'}"></div>
            </div>
            <button class="add-btn" onclick="addToCart(${item.id},'${item.name.replace(/'/g,"\\'")}',${item.price},'${getItemImage(item.name)}')">Add +</button>
          </div>
        </div>
      </div>
    </div>
  `).join('');
}

function filterCat(cat, btn) {
  document.querySelectorAll('.cat-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  loadMenu(cat);
}

// ══════════════════════════════════════════════════════════
//  CART
// ══════════════════════════════════════════════════════════
function addToCart(id, name, price, img) {
  if (cart[id]) {
    cart[id].qty++;
  } else {
    cart[id] = { id, name, price: parseFloat(price), img, qty: 1 };
  }
  updateCartUI();
  showToast(`✅ ${name} added to cart`);
}

function changeQty(id, delta) {
  if (!cart[id]) return;
  cart[id].qty += delta;
  if (cart[id].qty <= 0) delete cart[id];
  updateCartUI();
}

function updateCartUI() {
  const keys = Object.keys(cart);
  const totalQty = keys.reduce((s, k) => s + cart[k].qty, 0);
  document.getElementById('cartCount').textContent = totalQty;

  const container = document.getElementById('cartItems');
  const footer    = document.getElementById('cartFooter');

  if (!keys.length) {
    container.innerHTML = `<div class="cart-empty"><div class="cart-empty-icon">🍽️</div>Your cart is empty.<br>Add something delicious!</div>`;
    footer.style.display = 'none';
    return;
  }

  let subtotal = 0;
  container.innerHTML = keys.map(k => {
    const it  = cart[k];
    const sub = it.price * it.qty;
    subtotal += sub;
    return `
      <div class="cart-item">
        <img class="cart-item-img" src="${it.img}" alt="${it.name}"
          onerror="this.style.display='none'" loading="lazy"/>
        <div class="cart-item-info">
          <div class="cart-item-name">${it.name}</div>
          <div class="cart-item-price">₹${it.price} × ${it.qty} = ₹${sub.toFixed(0)}</div>
        </div>
        <div class="qty-control">
          <button class="qty-btn" onclick="changeQty(${k},-1)">−</button>
          <span class="qty-num">${it.qty}</span>
          <button class="qty-btn" onclick="changeQty(${k},1)">+</button>
        </div>
      </div>`;
  }).join('');

  const gst   = Math.round(subtotal * 0.05);
  const total = subtotal + gst;
  currentTotal = total;

  document.getElementById('cartSubtotal').textContent = `₹${subtotal.toFixed(0)}`;
  document.getElementById('cartGst').textContent       = `₹${gst.toFixed(0)}`;
  document.getElementById('cartTotal').textContent     = `₹${total.toFixed(0)}`;
  footer.style.display = 'block';
}

function toggleCart() {
  document.getElementById('cartPanel').classList.toggle('open');
  document.getElementById('overlay').classList.toggle('open');
}

// ══════════════════════════════════════════════════════════
//  PAYMENT GATEWAY
// ══════════════════════════════════════════════════════════
function openPayment() {
  if (!Object.keys(cart).length) return;
  document.getElementById('payAmountBadge').textContent = `₹${currentTotal}`;
  ['payStep1','payStep2','payStep3','payStep4'].forEach((id, i) => {
    document.getElementById(id).style.display = i === 0 ? 'block' : 'none';
  });
  switchMethod('upi', document.querySelector('.pay-method-btn'));
  document.getElementById('payOverlay').classList.add('open');
}

function closePayment() {
  document.getElementById('payOverlay').classList.remove('open');
}

function switchMethod(method, btn) {
  document.querySelectorAll('.pay-method-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('.pay-section').forEach(s => s.classList.remove('active'));
  document.getElementById('sec-' + method).classList.add('active');
  selectedPayMethod = method;
}

function selUpi(btn)    { document.querySelectorAll('.upi-app-btn').forEach(b=>b.classList.remove('selected')); btn.classList.add('selected'); }
function selBank(btn)   { document.querySelectorAll('.bank-btn').forEach(b=>b.classList.remove('selected')); btn.classList.add('selected'); }
function selWallet(btn) { document.querySelectorAll('.wallet-btn').forEach(b=>b.classList.remove('selected')); btn.classList.add('selected'); }

function fmtCard(input) {
  let v = input.value.replace(/\D/g,'').substring(0,16);
  input.value = v.replace(/(.{4})/g,'$1  ').trim();
}
function fmtExp(input) {
  let v = input.value.replace(/\D/g,'');
  if (v.length >= 2) v = v.substring(0,2) + ' / ' + v.substring(2,4);
  input.value = v;
}

async function initiatePayment(method) {
  selectedPayMethod = method;
  try {
    const res  = await fetch('/api/payments/initiate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: currentTotal, method })
    });
    const data = await res.json();
    paymentSessionId = data.session_id;
    document.getElementById('payStep1').style.display = 'none';
    document.getElementById('payStep2').style.display = 'block';
    setTimeout(() => document.getElementById('otp0').focus(), 100);
  } catch (e) {
    showToast('⚠️ Could not initiate payment. Check server.');
  }
}

function otpNext(input, idx) {
  if (input.value.length === 1 && idx < 5) {
    document.getElementById('otp' + (idx + 1)).focus();
  }
  const allFilled = [0,1,2,3,4,5].every(i => document.getElementById('otp'+i).value.length === 1);
  if (allFilled) setTimeout(verifyOTP, 300);
}

async function verifyOTP() {
  const otp = [0,1,2,3,4,5].map(i => document.getElementById('otp'+i).value).join('');
  if (otp.length < 6) { showToast('Please enter all 6 digits'); return; }
  try {
    const res  = await fetch('/api/payments/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ otp, session_id: paymentSessionId })
    });
    const data = await res.json();
    if (data.verified) {
      processPayment(data.txn_id);
    } else {
      showToast('❌ Invalid OTP. Try again.');
    }
  } catch (e) {
    showToast('⚠️ OTP verification failed.');
  }
}

function processPayment(txnId) {
  document.getElementById('payStep2').style.display = 'none';
  document.getElementById('payStep3').style.display = 'block';
  const msgs = ['Connecting to your bank','Authenticating transaction','Verifying OTP','Communicating with gateway','Almost done...'];
  let i = 0;
  const iv = setInterval(() => {
    document.getElementById('processingMsg').textContent = msgs[Math.min(i++, msgs.length - 1)];
  }, 700);
  setTimeout(() => { clearInterval(iv); placeOrderWithPayment(txnId); }, 3500);
}

async function placeOrderWithPayment(txnId) {
  const items = Object.values(cart).map(it => ({ menu_item_id: it.id, quantity: it.qty }));
  try {
    const orderRes  = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_name:  'Guest Customer',
        customer_phone: '',
        items,
        payment_method: selectedPayMethod
      })
    });
    const orderData = await orderRes.json();
    await fetch('/api/payments/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_id: orderData.order_id,
        txn_id:   txnId,
        method:   selectedPayMethod,
        amount:   currentTotal
      })
    });
    showReceipt(orderData, txnId);
  } catch (e) {
    document.getElementById('payStep3').style.display = 'none';
    document.getElementById('payStep1').style.display = 'block';
    showToast('⚠️ Order placement failed. Check server.');
  }
}

async function confirmCOD() {
  const items = Object.values(cart).map(it => ({ menu_item_id: it.id, quantity: it.qty }));
  document.getElementById('payStep1').style.display = 'none';
  document.getElementById('payStep3').style.display = 'block';
  document.getElementById('processingMsg').textContent = 'Confirming your order...';
  try {
    const res  = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_name:  'Guest Customer',
        items,
        payment_method: 'cash'
      })
    });
    const data = await res.json();
    setTimeout(() => showReceipt(data, null), 2000);
  } catch (e) {
    document.getElementById('payStep3').style.display = 'none';
    document.getElementById('payStep1').style.display = 'block';
    showToast('⚠️ Order placement failed.');
  }
}

function showReceipt(orderData, txnId) {
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  document.getElementById('receiptAmt').textContent = `₹${orderData.total || currentTotal}`;
  document.getElementById('receiptTable').innerHTML = `
    <div class="receipt-row"><span>Order ID</span><span>${orderData.order_num || '#ORD'}</span></div>
    ${txnId ? `<div class="receipt-row"><span>Transaction ID</span><span>${txnId}</span></div>` : ''}
    <div class="receipt-row"><span>Amount Paid</span><span>₹${orderData.total || currentTotal}</span></div>
    <div class="receipt-row"><span>GST (5%)</span><span>₹${orderData.gst || 0}</span></div>
    <div class="receipt-row"><span>Payment</span><span>${selectedPayMethod.toUpperCase()}</span></div>
    <div class="receipt-row"><span>Status</span><span style="color:#2E7D32;font-weight:700">✓ ${txnId ? 'Paid' : 'Cash on Delivery'}</span></div>
    <div class="receipt-row"><span>Time</span><span>${now}</span></div>
    <div class="receipt-row"><span>Est. Ready In</span><span>20–25 mins</span></div>
  `;
  Object.keys(cart).forEach(k => delete cart[k]);
  updateCartUI();
  if (document.getElementById('cartPanel').classList.contains('open')) toggleCart();
  document.getElementById('payStep3').style.display = 'none';
  document.getElementById('payStep4').style.display = 'block';
}

// ══════════════════════════════════════════════════════════
//  BOOKING
// ══════════════════════════════════════════════════════════
async function bookTable() {
  const name  = document.getElementById('bName').value.trim();
  const phone = document.getElementById('bPhone').value.trim();
  const date  = document.getElementById('bDate').value;
  if (!name || !phone || !date) { showToast('⚠️ Please fill all required fields'); return; }
  try {
    const res  = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_name:  name,
        phone,
        email:          document.getElementById('bEmail').value,
        guest_count:    parseInt(document.getElementById('bGuests').value) || 2,
        booking_date:   date,
        booking_time:   document.getElementById('bTime').value,
        special_notes:  document.getElementById('bNotes').value
      })
    });
    const data = await res.json();
    if (res.ok) {
      ['bName','bPhone','bEmail','bDate','bNotes'].forEach(id => document.getElementById(id).value = '');
      showModal('📅', 'Booking Confirmed!', data.message);
    } else {
      showToast('❌ ' + (data.error || 'Booking failed'));
    }
  } catch (e) {
    showToast('⚠️ Could not connect to server.');
  }
}

// ══════════════════════════════════════════════════════════
//  ADMIN
// ══════════════════════════════════════════════════════════
async function checkAdminSession() {
  try {
    const res  = await fetch('/api/admin/session');
    const data = await res.json();
    if (data.logged_in) {
      document.getElementById('adminLogin').style.display = 'none';
      document.getElementById('adminDash').style.display  = 'block';
      loadDashboard();
    }
  } catch (e) { /* not logged in */ }
}

async function adminLogin() {
  const username = document.getElementById('adminUser').value;
  const password = document.getElementById('adminPass').value;
  try {
    const res  = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (res.ok) {
      document.getElementById('adminLogin').style.display = 'none';
      document.getElementById('adminDash').style.display  = 'block';
      loadDashboard();
      showToast('✅ ' + data.message);
    } else {
      showToast('❌ ' + (data.error || 'Login failed'));
    }
  } catch (e) {
    showToast('⚠️ Could not connect to server.');
  }
}

async function adminLogout() {
  await fetch('/api/admin/logout', { method: 'POST' });
  document.getElementById('adminLogin').style.display = 'block';
  document.getElementById('adminDash').style.display  = 'none';
  document.getElementById('adminPass').value = '';
}

async function loadDashboard() {
  try {
    const [statsRes, ordersRes, bookingsRes] = await Promise.all([
      fetch('/api/admin/stats'),
      fetch('/api/orders'),
      fetch('/api/bookings')
    ]);
    const stats    = (await statsRes.json()).stats;
    const orders   = (await ordersRes.json()).orders;
    const bookings = (await bookingsRes.json()).bookings;

    document.getElementById('statsRow').innerHTML = `
      <div class="stat-card"><div class="stat-num">${stats.total_orders}</div><div class="stat-label">Total Orders</div></div>
      <div class="stat-card" style="border-color:#1565C0"><div class="stat-num" style="color:#1565C0">${stats.preparing}</div><div class="stat-label">Preparing</div></div>
      <div class="stat-card" style="border-color:#2E7D32"><div class="stat-num" style="color:#2E7D32">${stats.ready}</div><div class="stat-label">Ready</div></div>
      <div class="stat-card" style="border-color:#E65100"><div class="stat-num" style="color:#E65100">${stats.pending}</div><div class="stat-label">Pending</div></div>
      <div class="stat-card" style="border-color:#6A1B9A"><div class="stat-num" style="color:#6A1B9A">₹${Math.round(stats.revenue)}</div><div class="stat-label">Revenue</div></div>
      <div class="stat-card" style="border-color:#00838F"><div class="stat-num" style="color:#00838F">${stats.total_bookings}</div><div class="stat-label">Reservations</div></div>
    `;

    document.getElementById('liveOrders').innerHTML = orders.length
      ? orders.map(o => `
          <div class="order-card">
            <div style="flex:1;min-width:0">
              <div class="order-id">#ORD${String(o.id).padStart(4,'0')} · ${new Date(o.created_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</div>
              <div class="order-items">${o.items_summary || 'Items loading...'}</div>
              <div class="order-amt">₹${parseFloat(o.total_amount).toFixed(0)}</div>
            </div>
            <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px">
              <span class="order-status status-${o.status}">${o.status.charAt(0).toUpperCase()+o.status.slice(1)}</span>
              <select onchange="updateOrderStatus(${o.id},this.value)" style="font-size:11px;padding:3px 6px;border:1px solid #ddd;border-radius:6px;cursor:pointer;font-family:'DM Sans',sans-serif">
                <option value="">Update status</option>
                <option value="pending">Pending</option>
                <option value="preparing">Preparing</option>
                <option value="ready">Ready</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>`)
        .join('')
      : '<div class="loading-placeholder">No orders yet.</div>';

    document.getElementById('liveBookings').innerHTML = bookings.length
      ? bookings.map(b => `
          <div class="booking-card">
            <div>
              <div class="booking-name">${b.customer_name} <span style="color:#aaa;font-weight:400;font-size:12px">#BKG${String(b.id).padStart(4,'0')}</span></div>
              <div class="booking-detail">${b.guest_count} Guests · ${b.booking_date} at ${b.booking_time}</div>
              ${b.special_notes ? `<div class="booking-detail" style="margin-top:2px;font-style:italic">"${b.special_notes}"</div>` : ''}
            </div>
            <span class="badge-confirm">${b.status.charAt(0).toUpperCase()+b.status.slice(1)}</span>
          </div>`)
        .join('')
      : '<div class="loading-placeholder">No bookings yet.</div>';

  } catch (e) {
    showToast('⚠️ Failed to load dashboard data.');
  }
}

async function updateOrderStatus(orderId, status) {
  if (!status) return;
  try {
    const res = await fetch(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    const data = await res.json();
    showToast('✅ ' + data.message);
    setTimeout(loadDashboard, 500);
  } catch (e) {
    showToast('⚠️ Could not update order status.');
  }
}

// ══════════════════════════════════════════════════════════
//  UI UTILITIES
// ══════════════════════════════════════════════════════════
let toastTimer;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

function showModal(icon, title, msg) {
  document.getElementById('modalIcon').textContent  = icon;
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalMsg').textContent   = msg;
  document.getElementById('successModal').classList.add('open');
}
function closeModal() { document.getElementById('successModal').classList.remove('open'); }