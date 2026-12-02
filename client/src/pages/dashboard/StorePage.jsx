import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getProducts, redeemProduct, getOrders } from '../../services/storeService';
import { useAuth } from '../../context/AuthContext';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import {
  FadeIn,
  StaggerGrid,
  StaggerItem,
  AnimatedCounter,
} from '../../components/common/MotionPrimitives';
import {
  ShoppingBag,
  Coins,
  Package,
  Sparkles,
  Crown,
  Award,
  Palette,
} from 'lucide-react';
import { formatDate } from '../../utils/formatters';
import toast from 'react-hot-toast';

export default function StorePage() {
  const { user, loadUser } = useAuth();
  const [activeTab, setActiveTab] = useState('products'); // 'products' or 'orders'
  const [selectedCategory, setSelectedCategory] = useState('All');

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // Redemption Modal
  const [redeemProductItem, setRedeemProductItem] = useState(null);
  const [deliveryInfo, setDeliveryInfo] = useState({
    name: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    phone: '',
  });
  const [redeemLoading, setRedeemLoading] = useState(false);

  useEffect(() => {
    if (activeTab === 'products') {
      fetchProducts();
    } else {
      fetchOrders();
    }
  }, [activeTab, selectedCategory]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await getProducts({ category: selectedCategory });
      const items = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
        ? res.data
        : [];
      setProducts(items);
    } catch {
      toast.error('Failed to load store products.');
    } finally {
      setLoading(false);
    }
  };

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await getOrders();
      const items = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
        ? res.data
        : [];
      setOrders(items);
    } catch {
      toast.error('Failed to load order history.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenRedeem = (product) => {
    if ((user?.tokenBalance || 0) < product.tokenPrice) {
      toast.error(
        `Insufficient tokens! You need ${product.tokenPrice} ACE Tokens (Balance: ${user?.tokenBalance || 0}).`
      );
      return;
    }
    setRedeemProductItem(product);
    setDeliveryInfo({
      name: user?.name || '',
      address: '',
      city: '',
      state: '',
      pincode: '',
      phone: '',
    });
  };

  const handleConfirmRedeem = async (e) => {
    e.preventDefault();
    if (!redeemProductItem) return;

    if (redeemProductItem.category === 'Physical' && !deliveryInfo.address) {
      toast.error('Shipping address is required for physical merchandise.');
      return;
    }

    try {
      setRedeemLoading(true);
      await redeemProduct({
        productId: redeemProductItem._id,
        deliveryInfo: redeemProductItem.category === 'Physical' ? deliveryInfo : undefined,
      });

      toast.success(`Redeemed ${redeemProductItem.name} successfully! 🎉`);
      setRedeemProductItem(null);
      await loadUser();
      if (activeTab === 'orders') fetchOrders();
      else fetchProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Redemption failed.');
    } finally {
      setRedeemLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <FadeIn className="page-header">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-widest text-[#FF6B00] mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            ACE COIN MARKETPLACE
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1814] tracking-tight">
            ACE Reward Store
          </h1>
          <p className="text-sm text-[#6B7280] mt-1">
            Redeem earned ACE Coins from daily streaks, achievements, and goals for physical swag and upgrades.
          </p>
        </div>

        {/* Obsidian Coin Wallet Pill */}
        <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-[#171310] text-white border border-white/10 shadow-studio">
          <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/20 text-[#FFA116] flex items-center justify-center">
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono text-gray-400 uppercase font-bold block -mb-0.5">
              Available Balance
            </span>
            <span className="text-lg font-black font-mono text-[#FFA116]">
              <AnimatedCounter value={user?.tokenBalance || 0} /> ACE Coins
            </span>
          </div>
        </div>
      </FadeIn>

      {/* Tabs + Category Filter Bar */}
      <div className="card p-3 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-xl">
          {[
            { id: 'products', label: 'Store Catalog' },
            { id: 'orders', label: 'My Orders' },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                  active ? 'text-white' : 'text-[#6B7280] hover:text-[#1C1814]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="storeMainTab"
                    className="absolute inset-0 bg-[#9F8566] rounded-lg shadow-sm"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'products' && (
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
            {['All', 'Physical', 'Premium', 'Badge', 'Theme'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#F3FBF3] text-[#57C76F] font-bold border border-[#D4F0DA]'
                    : 'text-[#6B7280] hover:bg-gray-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Product Catalog */}
      {activeTab === 'products' ? (
        loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="card h-64 animate-pulse bg-gray-100" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="No products available in this category"
            description="Switch category or check back soon for new merchandise and digital themes."
          />
        ) : (
          <StaggerGrid stagger={0.05} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((p) => {
              const canAfford = (user?.tokenBalance || 0) >= p.tokenPrice;
              return (
                <StaggerItem key={p._id}>
                  <motion.div
                    whileHover={{ y: -4 }}
                    className="h-full card hover:shadow-card-hover hover:border-[#9F8566]/70 flex flex-col justify-between group !p-4"
                  >
                    <div>
                      <div className="aspect-square bg-[#F4EEE4] rounded-xl border border-[#E6DFD3] flex items-center justify-center text-4xl mb-4 relative overflow-hidden">
                        {p.image ? (
                          <img
                            src={p.image}
                            alt={p.name}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : p.category === 'Premium' ? (
                          <div className="w-full h-full bg-gradient-to-br from-[#FBF1E1] via-[#F2D3A4] to-[#D99B4E] flex flex-col items-center justify-center p-4 text-center">
                            <div className="w-16 h-16 rounded-2xl bg-[#171310] text-[#FFA116] flex items-center justify-center shadow-lg mb-2.5 group-hover:scale-110 transition-transform">
                              <Crown className="w-8 h-8" />
                            </div>
                            <span className="font-serif text-lg font-bold text-[#171310]">
                              30 Days Pass
                            </span>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#6E563D] mt-0.5">
                              Unlock Cheatsheets &amp; Exams
                            </span>
                          </div>
                        ) : p.category === 'Badge' ? (
                          <div className="w-full h-full bg-gradient-to-br from-[#171310] via-[#2C241D] to-[#463628] flex flex-col items-center justify-center p-4 text-center">
                            <div className="w-16 h-16 rounded-2xl bg-[#FF6B00]/20 border border-[#FFA116]/40 text-[#FFA116] flex items-center justify-center shadow-lg mb-2.5 group-hover:scale-110 transition-transform">
                              <Award className="w-8 h-8" />
                            </div>
                            <span className="font-serif text-lg font-bold text-[#FAF7F2]">
                              ACE PRO
                            </span>
                            <span className="text-[10px] font-mono uppercase tracking-wider text-[#D8B692] mt-0.5">
                              Profile &amp; Rank Crest
                            </span>
                          </div>
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-[#1C1814] to-[#32271E] flex flex-col items-center justify-center p-4 text-center">
                            <div className="w-14 h-14 rounded-2xl bg-white/10 text-[#D8B692] flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                              <Palette className="w-7 h-7" />
                            </div>
                            <span className="text-xs font-bold text-white uppercase tracking-wider">
                              {p.name}
                            </span>
                          </div>
                        )}
                        <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-[#171310]/85 backdrop-blur-sm border border-white/15 text-[10px] font-semibold text-[#E5DFD6] shadow-sm">
                          {p.category}
                        </span>
                      </div>

                      <h3 className="font-serif text-base font-semibold text-[#1C1814] mb-1">{p.name}</h3>
                      <p className="text-xs text-[#645D54] line-clamp-2 mb-3 leading-relaxed">{p.description}</p>
                    </div>

                    <div className="pt-3 border-t border-[#E6DFD3]">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-1.5 text-sm font-black font-mono text-[#9F8566]">
                          <Coins className="w-4 h-4 text-[#FF6B00]" />
                          <span>{p.tokenPrice.toLocaleString()} ACE Coins</span>
                        </div>
                        {p.stock >= 0 && (
                          <span className="text-[10px] font-mono text-[#645D54]">{p.stock} left</span>
                        )}
                      </div>

                      <button
                        onClick={() => handleOpenRedeem(p)}
                        disabled={!canAfford || p.stock === 0}
                        className={`w-full !py-2.5 !text-xs font-bold rounded-xl transition-all ${
                          canAfford && p.stock !== 0
                            ? 'btn-primary shadow-none'
                            : 'bg-[#EFEAE2] text-[#8B8175] cursor-not-allowed'
                        }`}
                      >
                        {p.stock === 0
                          ? 'Out of Stock'
                          : canAfford
                          ? 'Redeem Now'
                          : `Need ${(p.tokenPrice - (user?.tokenBalance || 0)).toLocaleString()} More`}
                      </button>
                    </div>
                  </motion.div>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        )
      ) : (
        <div className="space-y-4">
          {loading ? (
            <div className="card h-40 animate-pulse bg-gray-100" />
          ) : orders.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No redemptions yet"
              description="Browse the store catalog and redeem your ACE Coins to see your orders here."
              actionLabel="Browse Catalog"
              onAction={() => setActiveTab('products')}
            />
          ) : (
            <div className="card p-0 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF7F2] border-b border-[#E6DFD3] text-[#6B7280] font-mono uppercase tracking-wider font-bold">
                    <tr>
                      <th className="p-4">Item</th>
                      <th className="p-4">ACE Coins Spent</th>
                      <th className="p-4">Redeemed Date</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6DFD3]">
                    {orders.map((o) => (
                      <tr key={o._id} className="hover:bg-[#FAF7F2] transition-colors">
                        <td className="p-4 font-bold text-[#1C1814]">
                          {o.product?.name || 'Store Item'}
                        </td>
                        <td className="p-4 font-mono font-bold text-[#FF6B00]">
                          {o.tokensSpent} ACE Coins
                        </td>
                        <td className="p-4 text-[#6B7280]">{formatDate(o.createdAt)}</td>
                        <td className="p-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase ${
                              o.status === 'completed'
                                ? 'bg-[#F3FBF3] text-[#57C76F]'
                                : 'bg-[#FFF1E6] text-[#FF6B00]'
                            }`}
                          >
                            {o.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Redemption Modal */}
      <Modal
        isOpen={!!redeemProductItem}
        onClose={() => setRedeemProductItem(null)}
        title="Confirm Redemption"
        maxWidth="max-w-md"
      >
        {redeemProductItem && (
          <form onSubmit={handleConfirmRedeem} className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#171310] text-white border border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {redeemProductItem.image && (
                  <img
                    src={redeemProductItem.image}
                    alt={redeemProductItem.name}
                    className="w-12 h-12 rounded-xl object-cover border border-white/15 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-white truncate">{redeemProductItem.name}</h4>
                  <p className="text-xs text-[#B8B0A6]">{redeemProductItem.category} Reward</p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="text-base font-extrabold font-mono text-[#D8B692]">
                  {redeemProductItem.tokenPrice.toLocaleString()} ACE Coins
                </span>
                <span className="block text-[10px] text-[#57C76F] font-bold">Eligible ✓</span>
              </div>
            </div>

            {redeemProductItem.category === 'Physical' && (
              <div className="space-y-3 pt-2">
                <h5 className="text-xs font-bold uppercase tracking-wider text-[#1C1814]">
                  Shipping Address
                </h5>
                <input
                  type="text"
                  required
                  placeholder="Recipient Full Name"
                  value={deliveryInfo.name}
                  onChange={(e) => setDeliveryInfo({ ...deliveryInfo, name: e.target.value })}
                  className="input-field"
                />
                <input
                  type="text"
                  required
                  placeholder="Street Address / Hostel / Room No."
                  value={deliveryInfo.address}
                  onChange={(e) => setDeliveryInfo({ ...deliveryInfo, address: e.target.value })}
                  className="input-field"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="City"
                    value={deliveryInfo.city}
                    onChange={(e) => setDeliveryInfo({ ...deliveryInfo, city: e.target.value })}
                    className="input-field"
                  />
                  <input
                    type="text"
                    required
                    placeholder="PIN Code"
                    value={deliveryInfo.pincode}
                    onChange={(e) => setDeliveryInfo({ ...deliveryInfo, pincode: e.target.value })}
                    className="input-field"
                  />
                </div>
                <input
                  type="text"
                  required
                  placeholder="Contact Phone Number"
                  value={deliveryInfo.phone}
                  onChange={(e) => setDeliveryInfo({ ...deliveryInfo, phone: e.target.value })}
                  className="input-field"
                />
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4 border-t border-[#E6DFD3]">
              <button
                type="button"
                onClick={() => setRedeemProductItem(null)}
                className="btn-secondary !py-2.5 !px-5 !text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={redeemLoading}
                className="btn-primary !py-2.5 !px-6 !text-sm"
              >
                {redeemLoading
                  ? 'Processing...'
                  : `Redeem for ${redeemProductItem.tokenPrice} ACE Coins`}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
