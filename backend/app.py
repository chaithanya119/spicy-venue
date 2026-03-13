"""
THE SPICY VENUE – Flask Backend
Run: python app.py
"""

from flask import Flask, request, jsonify, render_template, session, redirect, url_for
from flask_cors import CORS
import mysql.connector
import hashlib, os, random, string, time
from datetime import datetime
from functools import wraps

app = Flask(__name__, template_folder='../frontend/templates',
            static_folder='../frontend/static')
app.secret_key = os.environ.get('SECRET_KEY', 'spicyvenue-secret-2024')
CORS(app)

# ── DB Config ──────────────────────────────────────────────
DB_CONFIG = {
    'host':     os.environ.get('DB_HOST',     'localhost'),
    'port':     int(os.environ.get('DB_PORT', 3306)),
    'user':     os.environ.get('DB_USER',     'root'),
    'password': os.environ.get('DB_PASSWORD', ''),
    'database': os.environ.get('DB_NAME',     'spicy_venue'),
    'charset':  'utf8mb4',
}

def get_db():
    return mysql.connector.connect(**DB_CONFIG)

def query(sql, params=(), fetchone=False, commit=False):
    conn = get_db()
    cur  = conn.cursor(dictionary=True)
    cur.execute(sql, params)
    if commit:
        conn.commit()
        result = cur.lastrowid
    elif fetchone:
        result = cur.fetchone()
    else:
        result = cur.fetchall()
    cur.close(); conn.close()
    return result

def gen_txn():
    return 'TXN' + ''.join(random.choices(string.digits, k=10))

# ── Auth helpers ───────────────────────────────────────────
def admin_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get('admin_logged_in'):
            return jsonify({'error': 'Unauthorized'}), 401
        return f(*args, **kwargs)
    return decorated

# ══════════════════════════════════════════════════════════
#  FRONTEND ROUTES
# ══════════════════════════════════════════════════════════

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/admin-panel')
def admin_panel():
    return render_template('admin.html')

# ══════════════════════════════════════════════════════════
#  API: MENU
# ══════════════════════════════════════════════════════════

@app.route('/api/menu', methods=['GET'])
def get_menu():
    category = request.args.get('category', '')
    if category:
        rows = query("""
            SELECT m.*, c.name AS category_name, c.icon AS category_icon
            FROM menu_items m
            JOIN categories c ON m.category_id = c.id
            WHERE c.name = %s AND m.is_available = 1
            ORDER BY m.id
        """, (category,))
    else:
        rows = query("""
            SELECT m.*, c.name AS category_name, c.icon AS category_icon
            FROM menu_items m
            JOIN categories c ON m.category_id = c.id
            WHERE m.is_available = 1
            ORDER BY c.id, m.id
        """)
    return jsonify({'status': 'ok', 'items': rows})

@app.route('/api/categories', methods=['GET'])
def get_categories():
    rows = query("SELECT * FROM categories ORDER BY id")
    return jsonify({'status': 'ok', 'categories': rows})

@app.route('/api/menu/<int:item_id>', methods=['GET'])
def get_menu_item(item_id):
    row = query("SELECT * FROM menu_items WHERE id = %s", (item_id,), fetchone=True)
    if not row:
        return jsonify({'error': 'Item not found'}), 404
    return jsonify({'status': 'ok', 'item': row})

# ══════════════════════════════════════════════════════════
#  API: ORDERS
# ══════════════════════════════════════════════════════════

@app.route('/api/orders', methods=['POST'])
def create_order():
    data = request.get_json()
    required = ['customer_name', 'items', 'payment_method']
    if not all(k in data for k in required):
        return jsonify({'error': 'Missing required fields'}), 400

    items      = data['items']         # [{menu_item_id, quantity}]
    pay_method = data['payment_method']
    cust_name  = data['customer_name'].strip()
    cust_phone = data.get('customer_phone', '')

    # Calculate totals from DB prices
    subtotal = 0.0
    enriched = []
    for it in items:
        row = query("SELECT * FROM menu_items WHERE id = %s AND is_available=1",
                    (it['menu_item_id'],), fetchone=True)
        if not row:
            return jsonify({'error': f"Item {it['menu_item_id']} not available"}), 400
        qty      = int(it['quantity'])
        price    = float(row['price'])
        sub      = round(price * qty, 2)
        subtotal += sub
        enriched.append({'row': row, 'qty': qty, 'price': price, 'sub': sub})

    gst   = round(subtotal * 0.05, 2)
    total = round(subtotal + gst, 2)

    # Simulate payment
    pay_status = 'paid' if pay_method != 'cash' else 'pending'
    txn_id     = gen_txn() if pay_status == 'paid' else None

    order_id = query("""
        INSERT INTO orders
          (customer_name, customer_phone, total_amount, gst_amount,
           status, payment_method, payment_status, txn_id, table_number, notes)
        VALUES (%s,%s,%s,%s,'pending',%s,%s,%s,%s,%s)
    """, (cust_name, cust_phone, total, gst, pay_method, pay_status, txn_id,
          data.get('table_number', ''), data.get('notes', '')),
         commit=True)

    for it in enriched:
        query("""
            INSERT INTO order_items
              (order_id, menu_item_id, item_name, quantity, unit_price, subtotal)
            VALUES (%s,%s,%s,%s,%s,%s)
        """, (order_id, it['row']['id'], it['row']['name'],
              it['qty'], it['price'], it['sub']), commit=True)


    if pay_status == 'paid':
        query("""
            INSERT INTO payments (order_id, amount, method, txn_id, status)
            VALUES (%s,%s,%s,%s,'success')
        """, (order_id, total, pay_method, txn_id), commit=True)

    order_num = f'#ORD{str(order_id).zfill(4)}'
    return jsonify({
        'status':     'ok',
        'order_id':   order_id,
        'order_num':  order_num,
        'total':      total,
        'gst':        gst,
        'txn_id':     txn_id,
        'pay_status': pay_status,
        'message':    f'Order {order_num} placed successfully!'
    }), 201

@app.route('/api/orders', methods=['GET'])
@admin_required
def list_orders():
    status = request.args.get('status', '')
    if status:
        rows = query("""
            SELECT o.*, GROUP_CONCAT(oi.item_name, ' ×', oi.quantity SEPARATOR ', ') AS items_summary
            FROM orders o
            LEFT JOIN order_items oi ON o.id = oi.order_id
            WHERE o.status = %s
            GROUP BY o.id ORDER BY o.created_at DESC
        """, (status,))
    else:
        rows = query("""
            SELECT o.*, GROUP_CONCAT(oi.item_name, ' ×', oi.quantity SEPARATOR ', ') AS items_summary
            FROM orders o
            LEFT JOIN order_items oi ON o.id = oi.order_id
            GROUP BY o.id ORDER BY o.created_at DESC LIMIT 100
        """)
    return jsonify({'status': 'ok', 'orders': rows})

@app.route('/api/orders/<int:order_id>', methods=['GET'])
def get_order(order_id):
    order = query("SELECT * FROM orders WHERE id=%s", (order_id,), fetchone=True)
    if not order:
        return jsonify({'error': 'Order not found'}), 404
    items = query("SELECT * FROM order_items WHERE order_id=%s", (order_id,))
    order['items'] = items
    return jsonify({'status': 'ok', 'order': order})

@app.route('/api/orders/<int:order_id>/status', methods=['PATCH'])
@admin_required
def update_order_status(order_id):
    data   = request.get_json()
    status = data.get('status')
    allowed = ('pending','preparing','ready','delivered','cancelled')
    if status not in allowed:
        return jsonify({'error': f'Status must be one of {allowed}'}), 400
    query("UPDATE orders SET status=%s WHERE id=%s", (status, order_id), commit=True)
    return jsonify({'status': 'ok', 'message': f'Order status updated to {status}'})

# ══════════════════════════════════════════════════════════
#  API: PAYMENTS (simulate gateway)
# ══════════════════════════════════════════════════════════

@app.route('/api/payments/initiate', methods=['POST'])
def initiate_payment():
    data = request.get_json()
    amount = data.get('amount', 0)
    method = data.get('method', 'upi')
    # Simulate – return a fake payment session
    session_id = 'PSESS' + ''.join(random.choices(string.ascii_uppercase + string.digits, k=12))
    return jsonify({
        'status':     'ok',
        'session_id': session_id,
        'amount':     amount,
        'method':     method,
        'message':    'Payment session created. Proceed with OTP verification.',
        'otp_sent_to': 'XXXXXX' + str(random.randint(1000,9999))
    })

@app.route('/api/payments/verify-otp', methods=['POST'])
def verify_otp():
    data = request.get_json()
    otp  = data.get('otp', '')
    # Demo: any 6-digit OTP passes
    if len(str(otp)) == 6:
        txn_id = gen_txn()
        return jsonify({'status': 'ok', 'verified': True, 'txn_id': txn_id,
                        'message': 'OTP verified. Processing payment...'})
    return jsonify({'status': 'error', 'verified': False, 'message': 'Invalid OTP'}), 400

@app.route('/api/payments/confirm', methods=['POST'])
def confirm_payment():
    """Final step: mark order paid and save payment record."""
    data     = request.get_json()
    order_id = data.get('order_id')
    txn_id   = data.get('txn_id')
    method   = data.get('method', 'upi')
    amount   = data.get('amount', 0)

    if not order_id or not txn_id:
        return jsonify({'error': 'order_id and txn_id required'}), 400

    query("UPDATE orders SET payment_status='paid', txn_id=%s WHERE id=%s",
          (txn_id, order_id), commit=True)
    query("""INSERT INTO payments (order_id, amount, method, txn_id, status)
             VALUES (%s,%s,%s,%s,'success')
          """, (order_id, amount, method, txn_id), commit=True)

    return jsonify({
        'status':  'ok',
        'txn_id':  txn_id,
        'message': 'Payment confirmed successfully!'
    })

# ══════════════════════════════════════════════════════════
#  API: BOOKINGS
# ══════════════════════════════════════════════════════════

@app.route('/api/bookings', methods=['POST'])
def create_booking():
    data = request.get_json()
    required = ['customer_name', 'phone', 'guest_count', 'booking_date', 'booking_time']
    if not all(k in data for k in required):
        return jsonify({'error': 'Missing required fields'}), 400

    booking_id = query("""
        INSERT INTO bookings
          (customer_name, phone, email, guest_count, booking_date, booking_time, special_notes)
        VALUES (%s,%s,%s,%s,%s,%s,%s)
    """, (data['customer_name'].strip(), data['phone'],
          data.get('email',''), int(data['guest_count']),
          data['booking_date'], data['booking_time'],
          data.get('special_notes','')), commit=True)

    return jsonify({
        'status':     'ok',
        'booking_id': booking_id,
        'booking_num': f'#BKG{str(booking_id).zfill(4)}',
        'message':    f"Booking confirmed for {data['customer_name']} on {data['booking_date']} at {data['booking_time']}"
    }), 201

@app.route('/api/bookings', methods=['GET'])
@admin_required
def list_bookings():
    rows = query("SELECT * FROM bookings ORDER BY booking_date DESC, booking_time DESC LIMIT 100")
    return jsonify({'status': 'ok', 'bookings': rows})

@app.route('/api/bookings/<int:booking_id>/cancel', methods=['PATCH'])
@admin_required
def cancel_booking(booking_id):
    query("UPDATE bookings SET status='cancelled' WHERE id=%s", (booking_id,), commit=True)
    return jsonify({'status': 'ok', 'message': 'Booking cancelled'})

# ══════════════════════════════════════════════════════════
#  API: ADMIN AUTH
# ══════════════════════════════════════════════════════════

@app.route('/api/admin/login', methods=['POST'])
def admin_login():
    data = request.get_json()
    username = data.get('username', '').strip()
    password = data.get('password', '')

    user = query("SELECT * FROM admin_users WHERE username=%s", (username,), fetchone=True)
    if not user:
        return jsonify({'error': 'Invalid credentials'}), 401

    # Simple SHA256 check for demo (use werkzeug in production)
    pwd_hash = hashlib.sha256(password.encode()).hexdigest()
    # Accept admin1234 as default password (demo mode)
    if password == 'admin1234' or user['password_hash'] == pwd_hash:
        session['admin_logged_in'] = True
        session['admin_username']  = username
        return jsonify({'status': 'ok', 'message': f'Welcome, {username}!'})
    return jsonify({'error': 'Invalid credentials'}), 401

@app.route('/api/admin/logout', methods=['POST'])
def admin_logout():
    session.clear()
    return jsonify({'status': 'ok', 'message': 'Logged out'})

@app.route('/api/admin/session', methods=['GET'])
def admin_session():
    return jsonify({'logged_in': bool(session.get('admin_logged_in')),
                    'username':  session.get('admin_username', '')})

# ══════════════════════════════════════════════════════════
#  API: DASHBOARD STATS
# ══════════════════════════════════════════════════════════

@app.route('/api/admin/stats', methods=['GET'])
@admin_required
def dashboard_stats():
    total_orders   = query("SELECT COUNT(*) AS n FROM orders", fetchone=True)['n']
    preparing      = query("SELECT COUNT(*) AS n FROM orders WHERE status='preparing'", fetchone=True)['n']
    ready          = query("SELECT COUNT(*) AS n FROM orders WHERE status='ready'", fetchone=True)['n']
    pending        = query("SELECT COUNT(*) AS n FROM orders WHERE status='pending'", fetchone=True)['n']
    revenue        = query("SELECT COALESCE(SUM(total_amount),0) AS r FROM orders WHERE payment_status='paid'", fetchone=True)['r']
    total_bookings = query("SELECT COUNT(*) AS n FROM bookings WHERE status='confirmed'", fetchone=True)['n']
    return jsonify({
        'status': 'ok',
        'stats': {
            'total_orders':   total_orders,
            'preparing':      preparing,
            'ready':          ready,
            'pending':        pending,
            'revenue':        float(revenue),
            'total_bookings': total_bookings,
        }
    })

# ══════════════════════════════════════════════════════════
#  MAIN
# ══════════════════════════════════════════════════════════
if __name__ == '__main__':
    print("🌶️  The Spicy Venue server starting on http://localhost:5000")
    app.run(debug=True, host='0.0.0.0', port=5000)
