import React, { useEffect, useState, useMemo } from 'react';
import { api } from '../services/api';
import styles from './MockPOS.module.css';
import {
  ShoppingCart,
  Search,
  CreditCard,
  Minus,
  Plus,
  X,
  CheckCircle,
  Receipt,
  AlertTriangle,
  Loader,
  Trash2,
  Store,
} from 'lucide-react';

interface Product {
  product_id: number;
  sku: string;
  product_name: string;
  category: string;
  price: number;
}

interface CartItem extends Product {
  quantity: number;
}

interface ReceiptData {
  transaction_ref: string;
  items: Array<{
    product_name: string;
    sku: string;
    unit_price: number;
    quantity: number;
    line_total: number;
  }>;
  subtotal: number;
  tax: number;
  total: number;
  payment_method: string;
  timestamp: string;
}

interface TransactionHistory {
  transaction_ref: string;
  timestamp: string;
  items: any[];
  total: number;
}

const PRODUCT_ICONS: Record<string, string> = {
  Beverages: '🥤',
  Food: '🍪',
  'Personal Care': '🧼',
  Grocery: '🧂',
  Default: '📦',
};

const PAYMENT_METHODS = [
  { id: 'cash', label: '💵 Cash' },
  { id: 'card', label: '💳 Card' },
  { id: 'upi', label: '📱 UPI' },
  { id: 'wallet', label: '👛 Wallet' },
];

export function MockPOS() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchFilter, setSearchFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [transactions, setTransactions] = useState<TransactionHistory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [prods, txns] = await Promise.all([
        api.getPOSProducts(),
        api.getPOSTransactions(10),
      ]);
      setProducts(prods);
      setTransactions(txns);
    } catch (err) {
      console.error('Failed to load POS data:', err);
    } finally {
      setLoading(false);
    }
  };

  const categories = useMemo(() => {
    const cats = new Set(products.map(p => p.category || 'Other'));
    return ['All', ...Array.from(cats)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch =
        p.product_name.toLowerCase().includes(searchFilter.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchFilter.toLowerCase());
      const matchesCategory =
        categoryFilter === 'All' || p.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchFilter, categoryFilter]);

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product_id === product.product_id);
      if (existing) {
        return prev.map(item =>
          item.product_id === product.product_id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: number, delta: number) => {
    setCart(prev =>
      prev
        .map(item =>
          item.product_id === productId
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter(item => item.quantity > 0)
    );
  };

  const removeFromCart = (productId: number) => {
    setCart(prev => prev.filter(item => item.product_id !== productId));
  };

  const clearCart = () => setCart([]);

  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = subtotal * 0.18;
  const grandTotal = subtotal + tax;

  const getCartQty = (productId: number) => {
    const item = cart.find(i => i.product_id === productId);
    return item ? item.quantity : 0;
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;

    setProcessing(true);
    try {
      const items = cart.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity,
      }));
      const result = await api.processPOSCheckout(items, paymentMethod);
      setReceipt(result);
      setCart([]);

      // Refresh transaction history
      const txns = await api.getPOSTransactions(10);
      setTransactions(txns);
    } catch (err) {
      console.error('Checkout failed:', err);
      alert('Checkout failed. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const formatTime = (ts: string) => {
    try {
      const d = new Date(ts);
      return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return ts;
    }
  };

  if (loading) {
    return (
      <div className="page-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <Loader size={32} className="spin" style={{ color: '#7c3aed' }} />
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className={styles.posContainer}>
        {/* ===== LEFT: Product Grid ===== */}
        <div className={styles.productPanel}>
          <div className={styles.panelHeader}>
            <div className={styles.panelTitle}>
              <div className={styles.panelTitleIcon}>
                <Store size={16} />
              </div>
              Mock POS Terminal
            </div>
            <span className={styles.demoBadge}>
              <AlertTriangle size={10} />
              DEMO ONLY — DOES NOT AFFECT INVENTORY
            </span>
          </div>

          <div className={styles.searchRow}>
            <div className={styles.searchWrapper}>
              <Search size={14} className={styles.searchIcon} />
              <input
                type="text"
                placeholder="Search products..."
                value={searchFilter}
                onChange={e => setSearchFilter(e.target.value)}
                className={styles.searchInput}
              />
            </div>
          </div>

          <div className={styles.categoryFilters}>
            {categories.map(cat => (
              <button
                key={cat}
                className={`${styles.categoryBtn} ${categoryFilter === cat ? styles.categoryBtnActive : ''}`}
                onClick={() => setCategoryFilter(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className={styles.productGrid}>
            {filteredProducts.map(product => {
              const qty = getCartQty(product.product_id);
              const icon = PRODUCT_ICONS[product.category] || PRODUCT_ICONS.Default;
              return (
                <div
                  key={product.product_id}
                  className={`${styles.productCard} ${qty > 0 ? styles.productCardSelected : ''}`}
                  onClick={() => addToCart(product)}
                >
                  {qty > 0 && <div className={styles.productQtyBadge}>{qty}</div>}
                  <div className={styles.productEmoji}>{icon}</div>
                  <div className={styles.productName}>{product.product_name}</div>
                  <div className={styles.productSku}>{product.sku}</div>
                  <div className={styles.productPrice}>₹{product.price.toFixed(2)}</div>
                </div>
              );
            })}
          </div>

          {/* Transaction History */}
          {transactions.length > 0 && (
            <div className={styles.historySection}>
              <div className={styles.historyTitle}>
                <Receipt size={15} />
                Recent Transactions
              </div>
              <div className={styles.historyList}>
                {transactions.map(txn => (
                  <div key={txn.transaction_ref} className={styles.historyItem}>
                    <div>
                      <div className={styles.historyRef}>{txn.transaction_ref}</div>
                      <div className={styles.historyMeta}>
                        {txn.items.length} items • {formatTime(txn.timestamp)}
                      </div>
                    </div>
                    <div className={styles.historyTotal}>₹{txn.total.toFixed(2)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ===== RIGHT: Cart ===== */}
        <div className={styles.cartPanel}>
          <div className={styles.cartHeader}>
            <div className={styles.cartTitle}>
              <ShoppingCart size={16} />
              Cart
              {cartItemCount > 0 && (
                <span className={styles.cartCount}>{cartItemCount}</span>
              )}
            </div>
            {cart.length > 0 && (
              <button className={styles.clearBtn} onClick={clearCart}>
                Clear All
              </button>
            )}
          </div>

          <div className={styles.cartItems}>
            {cart.length === 0 ? (
              <div className={styles.cartEmpty}>
                <ShoppingCart size={40} className={styles.cartEmptyIcon} />
                <div className={styles.cartEmptyText}>
                  Tap products to add them to the cart
                </div>
              </div>
            ) : (
              cart.map(item => (
                <div key={item.product_id} className={styles.cartItem}>
                  <div className={styles.cartItemInfo}>
                    <div className={styles.cartItemName}>{item.product_name}</div>
                    <div className={styles.cartItemPrice}>
                      ₹{item.price.toFixed(2)} each
                    </div>
                  </div>
                  <div className={styles.qtyControls}>
                    <button
                      className={styles.qtyBtn}
                      onClick={() => updateQuantity(item.product_id, -1)}
                    >
                      <Minus size={12} />
                    </button>
                    <span className={styles.qtyValue}>{item.quantity}</span>
                    <button
                      className={styles.qtyBtn}
                      onClick={() => updateQuantity(item.product_id, 1)}
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                  <div className={styles.cartItemTotal}>
                    ₹{(item.price * item.quantity).toFixed(2)}
                  </div>
                  <button
                    className={styles.removeBtn}
                    onClick={() => removeFromCart(item.product_id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className={styles.checkoutFooter}>
            <div className={styles.totalRow}>
              <span className={styles.totalLabel}>Subtotal</span>
              <span className={styles.totalValue}>₹{subtotal.toFixed(2)}</span>
            </div>
            <div className={styles.totalRow}>
              <span className={styles.totalLabel}>GST (18%)</span>
              <span className={styles.totalValue}>₹{tax.toFixed(2)}</span>
            </div>
            <div className={styles.grandTotalRow}>
              <span className={styles.grandTotalLabel}>Total</span>
              <span className={styles.grandTotalValue}>₹{grandTotal.toFixed(2)}</span>
            </div>

            <div className={styles.paymentMethods}>
              {PAYMENT_METHODS.map(method => (
                <button
                  key={method.id}
                  className={`${styles.paymentBtn} ${paymentMethod === method.id ? styles.paymentBtnActive : ''}`}
                  onClick={() => setPaymentMethod(method.id)}
                >
                  {method.label}
                </button>
              ))}
            </div>

            <button
              className={`${styles.checkoutBtn} ${processing ? styles.checkoutBtnProcessing : ''}`}
              onClick={handleCheckout}
              disabled={cart.length === 0 || processing}
            >
              {processing ? (
                <>
                  <Loader size={16} className="spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CreditCard size={16} />
                  Complete Sale — ₹{grandTotal.toFixed(2)}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ===== Receipt Modal ===== */}
      {receipt && (
        <div className={styles.receiptOverlay} onClick={() => setReceipt(null)}>
          <div className={styles.receiptModal} onClick={e => e.stopPropagation()}>
            <div className={styles.receiptHeader}>
              <div className={styles.receiptSuccessIcon}>
                <CheckCircle size={24} />
              </div>
              <div className={styles.receiptTitle}>Payment Successful</div>
              <div className={styles.receiptRef}>{receipt.transaction_ref}</div>
            </div>

            <div className={styles.receiptBody}>
              {receipt.items.map((item, idx) => (
                <div key={idx} className={styles.receiptItem}>
                  <div>
                    <div className={styles.receiptItemName}>{item.product_name}</div>
                    <div className={styles.receiptItemQty}>
                      {item.quantity} × ₹{item.unit_price.toFixed(2)}
                    </div>
                  </div>
                  <div className={styles.receiptItemTotal}>
                    ₹{item.line_total.toFixed(2)}
                  </div>
                </div>
              ))}

              <hr className={styles.receiptDivider} />

              <div className={styles.receiptTotalSection}>
                <div className={styles.receiptTotalRow}>
                  <span>Subtotal</span>
                  <span>₹{receipt.subtotal.toFixed(2)}</span>
                </div>
                <div className={styles.receiptTotalRow}>
                  <span>GST (18%)</span>
                  <span>₹{receipt.tax.toFixed(2)}</span>
                </div>
                <div className={styles.receiptGrandTotal}>
                  <span>Total</span>
                  <span>₹{receipt.total.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className={styles.receiptFooter}>
              <div className={styles.receiptDemoNote}>
                ⚠️ DEMO TRANSACTION — INVENTORY NOT MODIFIED
              </div>
              <button
                className={styles.receiptCloseBtn}
                onClick={() => setReceipt(null)}
              >
                Close Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
