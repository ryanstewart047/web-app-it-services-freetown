'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ShoppingCart, Trash2, CreditCard, Smartphone, DollarSign, ArrowLeft, Check } from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';

import { useCart } from '@/contexts/CartContext';
import { detectDevice } from '@/utils/deviceDetection';

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, removeFromCart, cartTotal, clearCart, isHydrated } = useCart();
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'mobile_money' | 'cash'>('mobile_money');
  const [isDesktop, setIsDesktop] = useState(false);
  
  const [discountCode, setDiscountCode] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState<{ code: string; amount: number; type: string } | null>(null);
  const [validatingDiscount, setValidatingDiscount] = useState(false);
  const [outOfStockProductIds, setOutOfStockProductIds] = useState<string[]>([]);
  const [checkingStock, setCheckingStock] = useState(true);

  useEffect(() => {
    setIsDesktop(detectDevice().isDesktop);
  }, []);

  useEffect(() => {
    if (!isHydrated) return;

    const checkStockLevels = async () => {
      try {
        if (cart.length > 0) {
          const res = await fetch('/api/products');
          if (res.ok) {
            const allProducts = await res.json();
            const oosIds: string[] = [];
            cart.forEach(item => {
              const product = allProducts.find((p: any) => p.id === item.productId);
              if (!product || product.stock < item.quantity) {
                oosIds.push(item.productId);
              }
            });
            setOutOfStockProductIds(oosIds);
          }
        } else {
          setOutOfStockProductIds([]);
        }
      } catch (err) {
        console.error('Error checking stock levels:', err);
      } finally {
        setCheckingStock(false);
      }
    };

    checkStockLevels();
  }, [cart, isHydrated]);

  const hasOutOfStock = outOfStockProductIds.length > 0;
  
  const [formData, setFormData] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    customerAddress: '',
    mobileMoneyNumber: '',
    notes: ''
  });

  const subtotal = cartTotal;
  const gst = subtotal * 0.02; // 2% GST
  const shipping = 0; // Free shipping - cost included in product prices
  let total = subtotal + gst + shipping;

  if (appliedDiscount) {
    total -= appliedDiscount.amount;
  }
  if (total < 0) total = 0;

  const handleApplyDiscount = async () => {
    if (!discountCode.trim()) return;
    setValidatingDiscount(true);
    try {
      const res = await fetch('/api/discount/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: discountCode, email: formData.customerEmail, subtotal })
      });
      const data = await res.json();
      if (res.ok) {
        setAppliedDiscount({ code: discountCode.toUpperCase(), amount: data.calculatedDiscount, type: data.discountType });
        toast.success('Discount applied!');
      } else {
        toast.error(data.error || 'Invalid discount code');
        setAppliedDiscount(null);
      }
    } catch (error) {
      toast.error('Failed to validate code');
    } finally {
      setValidatingDiscount(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Check if any items are out of stock first
    if (hasOutOfStock) {
      toast.error('Some items in your cart are currently out of stock or have insufficient inventory. Please update your cart.');
      return;
    }
    
    // Form Validation
    if (!formData.customerName.trim()) {
      toast.error('Please enter your full name');
      return;
    }
    if (!formData.customerEmail.trim() || !formData.customerEmail.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }
    if (!formData.customerPhone.trim()) {
      toast.error('Please enter your phone number');
      return;
    }
    if (!formData.customerAddress.trim()) {
      toast.error('Please enter your delivery address');
      return;
    }
    if ((paymentMethod === 'mobile_money' || (paymentMethod as string) === 'afrimoney') && !formData.mobileMoneyNumber.trim()) {
      const method = (paymentMethod as string) === 'afrimoney' ? 'AfriMoney' : 'Orange Money';
      toast.error(`Please enter your ${method} number`);
      return;
    }

    setLoading(true);

    try {
      // Create order
      const orderData = {
        customerName: formData.customerName,
        customerEmail: formData.customerEmail,
        customerPhone: formData.customerPhone,
        customerAddress: formData.customerAddress,
        items: cart.map(item => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.price
        })),
        subtotal,
        tax: gst,
        total,
        discountCode: appliedDiscount?.code || null,
        discountAmount: appliedDiscount?.amount || 0,
        paymentMethod: (paymentMethod as string) === 'afrimoney' ? 'afrimoney' : paymentMethod,
        mobileMoneyNumber: (paymentMethod === 'mobile_money' || (paymentMethod as string) === 'afrimoney') ? formData.mobileMoneyNumber : null,
        notes: formData.notes
      };

      console.log('[Checkout] Submitting order:', orderData);

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData)
      });

      console.log('[Checkout] Response status:', response.status);

      if (response.ok) {
        const order = await response.json();
        console.log('[Checkout] Order created:', order);
        toast.success('Order placed successfully!');
        
        clearCart();
        const tokenQuery = order.receiptToken ? `?token=${encodeURIComponent(order.receiptToken)}` : '';
        router.push(`/order-confirmation/${order.orderNumber}${tokenQuery}`);
      } else {
        const errorData = await response.json();
        console.error('[Checkout] Error response:', errorData);
        toast.error(errorData.error || 'Failed to place order. Please try again.');
      }
    } catch (error) {
      console.error('[Checkout] Error placing order:', error);
      toast.error('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-500 font-medium">Loading checkout...</p>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <ShoppingCart className="w-24 h-24 text-gray-200 mx-auto mb-6" />
          <h2 className="text-3xl font-black text-gray-900 mb-4">Your cart is empty</h2>
          <p className="text-gray-600 mb-8">Add some products to get started!</p>
          <Link
            href="/marketplace"
            className="inline-flex items-center gap-2 px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-600/20"
          >
            <ArrowLeft className="w-5 h-5" />
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white py-12">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <Link href="/marketplace" className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4 font-medium">
            <ArrowLeft className="w-5 h-5" />
            Continue Shopping
          </Link>
          <h1 className="text-4xl font-black text-gray-900">Checkout</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Customer Information */}
            <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
              <h2 className="text-2xl font-black text-gray-900 mb-6">Customer Information</h2>
              
              <form onSubmit={handleSubmit} className="space-y-4" data-no-analytics="true">
                <div>
                  <label className="block text-gray-700 font-bold mb-2">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.customerName}
                    onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 text-gray-900 rounded-lg border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
                    placeholder="John Doe"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-700 font-bold mb-2">Email *</label>
                    <input
                      type="email"
                      required
                      value={formData.customerEmail}
                      onChange={(e) => setFormData({ ...formData, customerEmail: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 text-gray-900 rounded-lg border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
                      placeholder="john@example.com"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-bold mb-2">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      value={formData.customerPhone}
                      onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 text-gray-900 rounded-lg border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
                      placeholder="+232 XX XXX XXX"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-gray-700 font-bold mb-2">Delivery Address *</label>
                  <textarea
                    required
                    value={formData.customerAddress}
                    onChange={(e) => setFormData({ ...formData, customerAddress: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 text-gray-900 rounded-lg border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
                    rows={3}
                    placeholder="Street address, city, postal code"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-bold mb-2">Order Notes (Optional)</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 text-gray-900 rounded-lg border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
                    rows={2}
                    placeholder="Any special instructions..."
                  />
                </div>
              </form>
            </div>

            {/* Payment Method */}
            <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
              <h2 className="text-2xl font-black text-gray-900 mb-6">Payment Method</h2>
              
              <div className="space-y-4">
                {/* Orange Money */}
                <button
                  type="button"
                  onClick={() => setPaymentMethod('mobile_money')}
                  className={`w-full p-5 rounded-xl border-2 transition-all ${
                    paymentMethod === 'mobile_money'
                      ? 'border-orange-500 bg-orange-50'
                      : 'border-gray-100 bg-gray-50 hover:border-orange-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center overflow-hidden ${
                        paymentMethod === 'mobile_money' ? 'bg-[#FF7900]' : 'bg-gray-100'
                      }`}>
                        <img 
                          src="https://upload.wikimedia.org/wikipedia/commons/c/c8/Orange_logo.svg" 
                          alt="Orange Money"
                          className="w-6 h-6 object-contain"
                        />
                      </div>
                      <div className="text-left">
                        <h3 className="text-gray-900 font-bold text-lg">🟠 Orange Money</h3>
                        <p className="text-gray-500 text-sm">Pay securely via Orange Money USSD</p>
                      </div>
                    </div>
                    {paymentMethod === 'mobile_money' && (
                      <Check className="w-6 h-6 text-orange-500" />
                    )}
                  </div>
                </button>

                {/* AfriMoney */}
                <button
                  type="button"
                  onClick={() => setPaymentMethod('afrimoney' as any)}
                  className={`w-full p-5 rounded-xl border-2 transition-all ${
                    (paymentMethod as string) === 'afrimoney'
                      ? 'border-emerald-500 bg-emerald-50'
                      : 'border-gray-100 bg-gray-50 hover:border-emerald-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center font-black text-lg ${
                        (paymentMethod as string) === 'afrimoney' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-500'
                      }`}>
                        💚
                      </div>
                      <div className="text-left">
                        <h3 className="text-gray-900 font-bold text-lg">💚 AfriMoney</h3>
                        <p className="text-gray-500 text-sm">Pay securely via AfriMoney mobile wallet</p>
                      </div>
                    </div>
                    {(paymentMethod as string) === 'afrimoney' && (
                      <Check className="w-6 h-6 text-emerald-500" />
                    )}
                  </div>
                </button>

                {(paymentMethod === 'mobile_money' || (paymentMethod as string) === 'afrimoney') && (
                  <div className="pl-4 space-y-3">
                    <label className="block text-gray-700 font-bold mb-2">
                      {(paymentMethod as string) === 'afrimoney' ? 'AfriMoney' : 'Orange Money'} Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.mobileMoneyNumber}
                      onChange={(e) => setFormData({ ...formData, mobileMoneyNumber: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 text-gray-900 rounded-lg border border-gray-200 focus:border-[#FF7900] focus:outline-none"
                      placeholder="+232 7X XXX XXX"
                    />
                    <p className="text-gray-500 text-sm">
                      You will receive a mobile money prompt on this number to confirm payment.
                    </p>

                    {isDesktop && paymentMethod === 'mobile_money' && (
                      <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 shadow-sm space-y-4">
                        <div className="flex items-start gap-3">
                          <Smartphone className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0 animate-bounce" />
                          <div>
                            <h4 className="font-bold text-sm">USSD Payment System Notice</h4>
                            <p className="text-xs text-amber-700 mt-1 leading-relaxed">
                              Since you are currently on a computer, please note that mobile payments can only be completed easily on your mobile device using the USSD system. Please have your mobile phone nearby to dial the code or approve the prompt.
                            </p>
                          </div>
                        </div>

                        <div className="border-t border-amber-200 pt-3 flex flex-col sm:flex-row items-center gap-4">
                          <div className="bg-white p-2 rounded-lg border border-amber-200/50 flex-shrink-0">
                            <img
                              src={`https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${encodeURIComponent('tel:*144*2*2*241586#')}`}
                              alt="Orange Money USSD QR Code"
                              className="w-[110px] h-[110px]"
                            />
                          </div>
                          <div className="text-center sm:text-left">
                            <p className="text-amber-800 text-xs font-bold mb-1">Scan to Pay via Orange Money</p>
                            <p className="text-amber-700 text-[11px] leading-relaxed">
                              Scan this QR code with your mobile phone camera or scanner to quickly dial the USSD code: <code className="text-amber-900 font-mono bg-amber-200/50 px-1 py-0.5 rounded">*144*2*2*241586#</code>
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Cash on Delivery */}
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cash')}
                  className={`w-full p-5 rounded-xl border-2 transition-all ${
                    paymentMethod === 'cash'
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-100 bg-gray-50 hover:border-gray-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        paymentMethod === 'cash' ? 'bg-blue-600' : 'bg-gray-200'
                      }`}>
                        <DollarSign className={`w-6 h-6 ${paymentMethod === 'cash' ? 'text-white' : 'text-gray-600'}`} />
                      </div>
                      <div className="text-left">
                        <h3 className="text-gray-900 font-bold text-lg">Cash on Delivery</h3>
                        <p className="text-gray-500 text-sm">Pay when you receive your order</p>
                      </div>
                    </div>
                    {paymentMethod === 'cash' && (
                      <Check className="w-6 h-6 text-blue-500" />
                    )}
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column - Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-gray-50 border border-gray-100 rounded-2xl p-6 sticky top-4 shadow-sm">
              <h2 className="text-2xl font-black text-gray-900 mb-6">Order Summary</h2>

              {/* Cart Items */}
              <div className="space-y-4 mb-6">
                {cart.map((item) => {
                  const isOOS = outOfStockProductIds.includes(item.productId);
                  return (
                    <div key={item.productId} className={`flex gap-4 p-2 rounded-xl transition-all ${isOOS ? 'bg-red-50/50 border border-red-100' : ''}`}>
                      <div className="relative flex-shrink-0">
                        <img
                          src={item.image}
                          alt={item.name}
                          className={`w-16 h-16 object-cover rounded-lg ${isOOS ? 'grayscale' : ''}`}
                        />
                        {isOOS && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-lg">
                            <span className="text-red-400 font-bold text-[9px] text-center px-0.5">OUT OF STOCK</span>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-gray-900 font-bold text-sm truncate">{item.name}</h4>
                        <p className="text-gray-500 text-sm font-medium">
                          Le {item.price.toLocaleString()} × {item.quantity}
                        </p>
                        {isOOS && (
                          <span className="inline-block text-[10px] text-red-600 font-bold mt-1">
                            ⚠️ Insufficient Inventory
                          </span>
                        )}
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-gray-900 font-black">Le {(item.price * item.quantity).toLocaleString()}</p>
                        <button
                          onClick={() => removeFromCart(item.productId)}
                          className="text-red-400 hover:text-red-300 text-xs font-semibold"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Discount Code */}
              <div className="border-t border-gray-200 pt-4 mb-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={discountCode}
                    onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
                    placeholder="Discount code"
                    className="flex-1 px-4 py-2 bg-white text-gray-900 rounded-xl border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all uppercase"
                  />
                  <button
                    onClick={handleApplyDiscount}
                    disabled={validatingDiscount || !discountCode.trim()}
                    className="px-4 py-2 bg-gray-900 hover:bg-black text-white font-bold rounded-xl transition-all disabled:opacity-50"
                  >
                    {validatingDiscount ? '...' : 'Apply'}
                  </button>
                </div>
              </div>

              {/* Totals */}
              <div className="border-t border-gray-200 pt-4 space-y-3">
                <div className="flex justify-between text-gray-600 font-medium">
                  <span>Subtotal</span>
                  <span className="text-gray-900 font-bold">Le {subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-green-600 font-bold text-sm uppercase">
                  <span>Shipping</span>
                  <span>FREE</span>
                </div>
                {gst > 0 && (
                  <div className="flex justify-between text-gray-600 font-medium">
                    <span>GST (2%)</span>
                    <span className="text-gray-900 font-bold">Le {gst.toLocaleString()}</span>
                  </div>
                )}
                {appliedDiscount && (
                  <div className="flex justify-between text-green-600 font-medium">
                    <span>Discount ({appliedDiscount.code})</span>
                    <span className="font-bold">- Le {appliedDiscount.amount.toLocaleString()}</span>
                  </div>
                )}
                <div className="border-t border-gray-200 pt-3 flex justify-between text-xl font-black text-gray-900">
                  <span>Total</span>
                  <span className="text-blue-600">Le {total.toLocaleString()}</span>
                </div>
              </div>

              {hasOutOfStock && (
                <div className="mb-4 mt-6 bg-red-500/20 border border-red-500 rounded-xl p-4">
                  <p className="text-red-600 text-sm font-bold text-center">
                    ⚠️ Cannot place order: Some items in your cart are currently out of stock or have insufficient inventory.
                  </p>
                </div>
              )}

              {/* Place Order Button */}
              <button
                onClick={handleSubmit}
                disabled={loading || hasOutOfStock}
                className="w-full mt-6 py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:cursor-not-allowed text-white font-black rounded-xl transition-all transform shadow-lg shadow-blue-600/20 hover:shadow-xl hover:-translate-y-1"
              >
                {loading ? 'Processing...' : 'Place Order'}
              </button>

              <p className="text-gray-400 text-xs text-center mt-4">
                By placing this order, you agree to our terms and conditions
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
