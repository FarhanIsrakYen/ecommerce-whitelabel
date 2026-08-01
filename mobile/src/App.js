import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { apiRequest } from './api';
import { getPushToken } from './notifications';

const TOKEN_KEY = 'seller_token';
const API_URL_KEY = 'seller_api_url';
const USER_KEY = 'seller_user';

const defaultApiUrl = Constants.expoConfig?.extra?.apiBaseUrl || 'http://127.0.0.1:8000/api';

const screens = [
  { key: 'overview', label: 'Overview', icon: 'grid-outline' },
  { key: 'orders', label: 'Orders', icon: 'receipt-outline' },
  { key: 'products', label: 'Products', icon: 'cube-outline' },
  { key: 'pos', label: 'POS', icon: 'calculator-outline' },
  { key: 'customers', label: 'Customers', icon: 'people-outline' },
  { key: 'store', label: 'Store', icon: 'storefront-outline' },
  { key: 'notifications', label: 'Alerts', icon: 'notifications-outline' },
];

const statusOptions = [
  { value: 'pending_confirmation', label: 'Pending confirmation' },
  { value: 'confirmed_in_progress', label: 'Confirmed & in-progress' },
  { value: 'ready_for_delivery', label: 'Ready for delivery' },
  { value: 'delivered', label: 'Delivered' },
];

const statusColors = {
  pending_confirmation: ['#fff7ed', '#9a3412'],
  confirmed_in_progress: ['#eff6ff', '#1d4ed8'],
  ready_for_delivery: ['#ecfdf5', '#047857'],
  delivered: ['#f1f5f9', '#475569'],
};

const emptyProduct = {
  name: '',
  slug: '',
  description: '',
  price: '',
  compare_at_price: '',
  sku: '',
  stock: '',
  image_url: '',
  active: true,
};

const emptyCustomer = {
  name: '',
  email: '',
  phone: '',
  address: '',
};

const emptyPos = {
  customerName: '',
  customerEmail: '',
  customerPhone: '',
  productId: '',
  quantity: '1',
  discount: '0',
  tax: '0',
  paymentStatus: 'paid',
};

function statusLabel(value) {
  return statusOptions.find((item) => item.value === value)?.label || value;
}

function money(value) {
  return `BDT ${Number(value || 0).toFixed(2)}`;
}

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function App() {
  const [baseUrl, setBaseUrl] = useState(defaultApiUrl);
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('mobile-seller@example.com');
  const [password, setPassword] = useState('password123');
  const [screen, setScreen] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [customerForm, setCustomerForm] = useState(emptyCustomer);
  const [posForm, setPosForm] = useState(emptyPos);
  const [storeForm, setStoreForm] = useState({ domain: '', template: 'modern' });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const authed = Boolean(token);
  const activeOrders = useMemo(() => orders.filter((order) => order.status !== 'delivered'), [orders]);
  const activeProducts = useMemo(() => products.filter((product) => product.active), [products]);
  const selectedProduct = activeProducts.find((product) => String(product.id) === String(posForm.productId));
  const productLimit = dashboard?.limits?.productLimit ?? null;
  const productsUsed = dashboard?.limits?.productsUsed ?? products.length;
  const remainingProducts = productLimit === null ? 'Unlimited' : Math.max(productLimit - productsUsed, 0);

  useEffect(() => {
    restoreSession();
  }, []);

  useEffect(() => {
    if (!token) {
      return undefined;
    }

    const received = Notifications.addNotificationReceivedListener(() => refreshData(false));
    const response = Notifications.addNotificationResponseReceivedListener(() => {
      setScreen('orders');
      refreshData(false);
    });

    return () => {
      received.remove();
      response.remove();
    };
  }, [token, baseUrl]);

  async function restoreSession() {
    try {
      const [savedToken, savedUrl, savedUser] = await Promise.all([
        AsyncStorage.getItem(TOKEN_KEY),
        AsyncStorage.getItem(API_URL_KEY),
        AsyncStorage.getItem(USER_KEY),
      ]);

      const restoredUrl = savedUrl || baseUrl;
      if (savedUrl) {
        setBaseUrl(savedUrl);
      }
      if (savedUser) {
        const parsedUser = JSON.parse(savedUser);
        setUser(parsedUser);
        setStoreForm({
          domain: parsedUser.domain || '',
          template: parsedUser.template || 'modern',
        });
      }
      if (savedToken) {
        setToken(savedToken);
        await refreshData(false, savedToken, restoredUrl);
      }
    } finally {
      setLoading(false);
    }
  }

  async function login() {
    setSubmitting(true);
    setError('');
    try {
      const response = await apiRequest(baseUrl, '/auth/login', {
        method: 'POST',
        body: { email, password },
      });

      if (response.role !== 'seller') {
        throw new Error('Only seller accounts can use this app.');
      }

      await AsyncStorage.multiSet([
        [TOKEN_KEY, response.token],
        [API_URL_KEY, baseUrl],
        [USER_KEY, JSON.stringify(response.user || {})],
      ]);

      setToken(response.token);
      setUser(response.user || null);
      setStoreForm({
        domain: response.user?.domain || '',
        template: response.user?.template || 'modern',
      });
      await registerDevice(response.token);
      await refreshData(false, response.token, baseUrl);
    } catch (exception) {
      setError(exception.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function registerDevice(authToken = token) {
    try {
      const pushToken = await getPushToken();
      if (!pushToken) {
        return;
      }

      await apiRequest(baseUrl, '/seller/device-tokens', {
        method: 'POST',
        token: authToken,
        body: {
          token: pushToken,
          platform: Device.osName?.toLowerCase().includes('ios') ? 'ios' : 'android',
          device_name: Device.deviceName || Device.modelName || 'Seller device',
        },
      });
    } catch (exception) {
      console.warn('Push token registration failed', exception);
    }
  }

  async function refreshData(showSpinner = true, authToken = token, url = baseUrl) {
    if (!authToken) {
      return;
    }

    if (showSpinner) {
      setRefreshing(true);
    }

    try {
      const [dashboardPayload, ordersPayload, productsPayload, customersPayload, notificationPayload] = await Promise.all([
        apiRequest(url, '/seller/dashboard', { token: authToken }),
        apiRequest(url, '/seller/orders', { token: authToken }),
        apiRequest(url, '/seller/products', { token: authToken }),
        apiRequest(url, '/seller/customers', { token: authToken }),
        apiRequest(url, '/seller/notifications', { token: authToken }),
      ]);

      setDashboard(dashboardPayload);
      setUser(dashboardPayload?.seller || user);
      setStoreForm({
        domain: dashboardPayload?.seller?.domain || '',
        template: dashboardPayload?.seller?.template || 'modern',
      });
      setOrders(ordersPayload || []);
      setProducts(productsPayload || []);
      setCustomers(customersPayload || []);
      setNotifications(notificationPayload?.notifications || []);
      setUnreadCount(notificationPayload?.unreadCount || 0);
      setError('');
    } catch (exception) {
      setError(exception.message);
    } finally {
      setRefreshing(false);
    }
  }

  async function updateOrderStatus(order, status) {
    setSubmitting(true);
    try {
      const updated = await apiRequest(baseUrl, `/seller/orders/${order.id}`, {
        method: 'PUT',
        token,
        body: {
          status,
          payment_status: order.payment_status || 'unpaid',
          notes: order.notes,
        },
      });

      setOrders((current) =>
        current
          .map((item) => (item.id === updated.id ? updated : item))
          .filter((item) => item.status !== 'delivered'),
      );
      await refreshData(false);
    } catch (exception) {
      Alert.alert('Status update failed', exception.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function saveStore() {
    setSubmitting(true);
    try {
      const updated = await apiRequest(baseUrl, '/seller/store', {
        method: 'PUT',
        token,
        body: storeForm,
      });
      setUser(updated);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(updated));
      Alert.alert('Store updated', 'Domain and template were saved.');
      await refreshData(false);
    } catch (exception) {
      Alert.alert('Store update failed', exception.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function createProduct() {
    setSubmitting(true);
    try {
      const body = {
        ...productForm,
        slug: productForm.slug || slugify(productForm.name),
        price: Number(productForm.price || 0),
        compare_at_price: productForm.compare_at_price ? Number(productForm.compare_at_price) : null,
        stock: Number(productForm.stock || 0),
        image_url: productForm.image_url || null,
      };
      await apiRequest(baseUrl, '/seller/products', {
        method: 'POST',
        token,
        body,
      });
      setProductForm(emptyProduct);
      await refreshData(false);
      Alert.alert('Product created', 'The product is now available for this seller.');
    } catch (exception) {
      Alert.alert('Product creation failed', exception.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function createCustomer() {
    setSubmitting(true);
    try {
      await apiRequest(baseUrl, '/seller/customers', {
        method: 'POST',
        token,
        body: {
          name: customerForm.name,
          email: customerForm.email || null,
          phone: customerForm.phone || null,
          address: customerForm.address || null,
        },
      });
      setCustomerForm(emptyCustomer);
      await refreshData(false);
      Alert.alert('Customer created', 'The customer was added to this seller account.');
    } catch (exception) {
      Alert.alert('Customer creation failed', exception.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function createPosOrder() {
    if (!selectedProduct) {
      Alert.alert('Choose a product', 'Select an active product before creating a POS order.');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest(baseUrl, '/seller/pos/orders', {
        method: 'POST',
        token,
        body: {
          customer: {
            name: posForm.customerName || 'Walk-in customer',
            email: posForm.customerEmail || null,
            phone: posForm.customerPhone || null,
          },
          items: [
            {
              product_id: selectedProduct.id,
              quantity: Number(posForm.quantity || 1),
            },
          ],
          discount: Number(posForm.discount || 0),
          tax: Number(posForm.tax || 0),
          payment_status: posForm.paymentStatus,
          notes: 'Created from seller mobile POS.',
        },
      });
      setPosForm(emptyPos);
      await refreshData(false);
      Alert.alert('POS order created', 'The order is now waiting in the active order queue.');
    } catch (exception) {
      Alert.alert('POS order failed', exception.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function markNotificationsRead() {
    try {
      await apiRequest(baseUrl, '/seller/notifications/read-all', {
        method: 'PATCH',
        token,
      });
      await refreshData(false);
    } catch (exception) {
      Alert.alert('Notification update failed', exception.message);
    }
  }

  async function logout() {
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
    setToken(null);
    setUser(null);
    setDashboard(null);
    setOrders([]);
    setProducts([]);
    setCustomers([]);
    setNotifications([]);
    setUnreadCount(0);
    setScreen('overview');
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color="#0f766e" />
      </SafeAreaView>
    );
  }

  if (!authed) {
    return (
      <SafeAreaView style={styles.page}>
        <StatusBar barStyle="dark-content" />
        <ScrollView contentContainerStyle={styles.loginPanel} keyboardShouldPersistTaps="handled">
          <View style={styles.loginMark}>
            <Ionicons name="storefront-outline" size={34} color="#0f766e" />
          </View>
          <Text style={styles.appTitle}>Seller Console</Text>
          <Text style={styles.muted}>Sign in with an approved seller account.</Text>

          <LabeledInput label="API server" value={baseUrl} onChangeText={setBaseUrl} autoCapitalize="none" />
          <LabeledInput label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          <LabeledInput label="Password" value={password} onChangeText={setPassword} secureTextEntry />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <ActionButton icon="log-in-outline" label={submitting ? 'Signing in...' : 'Sign in'} onPress={login} disabled={submitting} primary />
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.page}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => refreshData(true)} />}
        contentContainerStyle={styles.shell}
        keyboardShouldPersistTaps="handled"
      >
        <ProfileHeader
          user={user}
          dashboard={dashboard}
          unreadCount={unreadCount}
          activeOrders={activeOrders.length}
          productLimit={productLimit}
          productsUsed={productsUsed}
          onLogout={logout}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.navRow}>
          {screens.map((item) => (
            <Pressable
              key={item.key}
              onPress={() => setScreen(item.key)}
              style={({ pressed }) => [styles.navPill, screen === item.key && styles.navPillActive, pressed && styles.pressed]}
            >
              <Ionicons name={item.icon} size={17} color={screen === item.key ? '#ffffff' : '#475569'} />
              <Text style={[styles.navText, screen === item.key && styles.navTextActive]}>{item.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {error ? <Text style={styles.inlineError}>{error}</Text> : null}

        {screen === 'overview' && (
          <OverviewScreen
            dashboard={dashboard}
            activeOrders={activeOrders}
            products={products}
            customers={customers}
            remainingProducts={remainingProducts}
            onOpenOrders={() => setScreen('orders')}
          />
        )}

        {screen === 'orders' && (
          <OrdersScreen orders={activeOrders} submitting={submitting} onStatusChange={updateOrderStatus} />
        )}

        {screen === 'products' && (
          <ProductsScreen
            products={products}
            productForm={productForm}
            setProductForm={setProductForm}
            submitting={submitting}
            createProduct={createProduct}
            productLimit={productLimit}
            productsUsed={productsUsed}
            remainingProducts={remainingProducts}
          />
        )}

        {screen === 'pos' && (
          <PosScreen
            products={activeProducts}
            selectedProduct={selectedProduct}
            posForm={posForm}
            setPosForm={setPosForm}
            submitting={submitting}
            createPosOrder={createPosOrder}
          />
        )}

        {screen === 'customers' && (
          <CustomersScreen
            customers={customers}
            customerForm={customerForm}
            setCustomerForm={setCustomerForm}
            submitting={submitting}
            createCustomer={createCustomer}
          />
        )}

        {screen === 'store' && (
          <StoreScreen
            user={user}
            dashboard={dashboard}
            storeForm={storeForm}
            setStoreForm={setStoreForm}
            submitting={submitting}
            saveStore={saveStore}
          />
        )}

        {screen === 'notifications' && (
          <NotificationsScreen
            notifications={notifications}
            unreadCount={unreadCount}
            markNotificationsRead={markNotificationsRead}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function ProfileHeader({ user, dashboard, unreadCount, activeOrders, productLimit, productsUsed, onLogout }) {
  const initials = (user?.name || 'Seller')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <View style={styles.profilePanel}>
      <View style={styles.profileTop}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <View style={styles.profileCopy}>
          <Text style={styles.profileName}>{user?.name || 'Seller'}</Text>
          <Text style={styles.profileMeta}>{user?.domain || 'no-domain'} · {user?.template || 'classic'} template</Text>
          <Text style={styles.profileMeta}>{dashboard?.plan?.name || 'No active plan'}</Text>
        </View>
        <Pressable onPress={onLogout} style={styles.iconButton}>
          <Ionicons name="log-out-outline" size={20} color="#334155" />
        </Pressable>
      </View>

      <View style={styles.profileStats}>
        <MiniStat label="Active orders" value={activeOrders} />
        <MiniStat label="Products" value={productLimit === null ? productsUsed : `${productsUsed}/${productLimit || 0}`} />
        <MiniStat label="Unread alerts" value={unreadCount} />
      </View>
    </View>
  );
}

function OverviewScreen({ dashboard, activeOrders, products, customers, remainingProducts, onOpenOrders }) {
  const stats = dashboard?.stats || {};
  const revenue = activeOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Today at a glance</Text>
      <View style={styles.metricGrid}>
        <Metric icon="receipt-outline" label="Orders" value={stats.orders || activeOrders.length} />
        <Metric icon="cube-outline" label="Products" value={stats.products || products.length} />
        <Metric icon="people-outline" label="Customers" value={stats.customers || customers.length} />
        <Metric icon="cash-outline" label="Open value" value={money(revenue)} />
      </View>

      <View style={styles.callout}>
        <View style={styles.calloutIcon}>
          <Ionicons name="speedometer-outline" size={22} color="#0f766e" />
        </View>
        <View style={styles.flex}>
          <Text style={styles.cardTitle}>Product capacity</Text>
          <Text style={styles.muted}>{remainingProducts} products remaining on the current plan.</Text>
        </View>
      </View>

      <View style={styles.subHeader}>
        <Text style={styles.sectionTitle}>Recent active orders</Text>
        <Pressable onPress={onOpenOrders}>
          <Text style={styles.linkText}>Open all</Text>
        </Pressable>
      </View>
      {activeOrders.slice(0, 3).length ? (
        activeOrders.slice(0, 3).map((order) => <CompactOrder key={order.id} order={order} />)
      ) : (
        <EmptyState title="No active orders" body="Delivered orders stay out of the mobile queue." />
      )}
    </View>
  );
}

function OrdersScreen({ orders, submitting, onStatusChange }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Active order queue</Text>
      {orders.length === 0 ? (
        <EmptyState title="No active orders" body="Pending, in-progress, and ready orders will appear here." />
      ) : (
        orders.map((order) => (
          <OrderCard key={order.id} disabled={submitting} order={order} onStatusChange={(status) => onStatusChange(order, status)} />
        ))
      )}
    </View>
  );
}

function ProductsScreen({ products, productForm, setProductForm, submitting, createProduct, productLimit, productsUsed, remainingProducts }) {
  const limitReached = productLimit !== null && productsUsed >= productLimit;

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Products</Text>
      <View style={styles.callout}>
        <Ionicons name="cube-outline" size={22} color="#0f766e" />
        <Text style={styles.muted}>{productLimit === null ? 'Unlimited product creation' : `${productsUsed}/${productLimit} used · ${remainingProducts} remaining`}</Text>
      </View>

      <View style={styles.formPanel}>
        <Text style={styles.cardTitle}>Create product</Text>
        <LabeledInput label="Name" value={productForm.name} onChangeText={(name) => setProductForm((current) => ({ ...current, name, slug: current.slug || slugify(name) }))} />
        <LabeledInput label="Slug" value={productForm.slug} onChangeText={(slug) => setProductForm((current) => ({ ...current, slug }))} autoCapitalize="none" />
        <View style={styles.twoCol}>
          <LabeledInput label="Price" value={productForm.price} onChangeText={(price) => setProductForm((current) => ({ ...current, price }))} keyboardType="numeric" compact />
          <LabeledInput label="Stock" value={productForm.stock} onChangeText={(stock) => setProductForm((current) => ({ ...current, stock }))} keyboardType="numeric" compact />
        </View>
        <LabeledInput label="SKU" value={productForm.sku} onChangeText={(sku) => setProductForm((current) => ({ ...current, sku }))} autoCapitalize="characters" />
        <LabeledInput label="Image URL" value={productForm.image_url} onChangeText={(image_url) => setProductForm((current) => ({ ...current, image_url }))} autoCapitalize="none" />
        <View style={styles.switchRow}>
          <Text style={styles.label}>Active</Text>
          <Switch value={productForm.active} onValueChange={(active) => setProductForm((current) => ({ ...current, active }))} />
        </View>
        <ActionButton icon="add-circle-outline" label={limitReached ? 'Plan limit reached' : 'Create product'} onPress={createProduct} disabled={submitting || limitReached} primary />
      </View>

      {products.map((product) => (
        <View key={product.id} style={styles.itemCard}>
          <View style={styles.itemIcon}>
            <Ionicons name="cube-outline" size={22} color="#0f766e" />
          </View>
          <View style={styles.flex}>
            <Text style={styles.cardTitle}>{product.name}</Text>
            <Text style={styles.muted}>{product.sku || product.slug} · stock {product.stock}</Text>
          </View>
          <Text style={styles.amount}>{money(product.price)}</Text>
        </View>
      ))}
    </View>
  );
}

function PosScreen({ products, selectedProduct, posForm, setPosForm, submitting, createPosOrder }) {
  const quantity = Number(posForm.quantity || 1);
  const subtotal = selectedProduct ? Number(selectedProduct.price || 0) * quantity : 0;
  const total = Math.max(0, subtotal - Number(posForm.discount || 0) + Number(posForm.tax || 0));

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Point of sale</Text>
      <View style={styles.formPanel}>
        <Text style={styles.cardTitle}>Customer</Text>
        <LabeledInput label="Name" value={posForm.customerName} onChangeText={(customerName) => setPosForm((current) => ({ ...current, customerName }))} placeholder="Walk-in customer" />
        <View style={styles.twoCol}>
          <LabeledInput label="Phone" value={posForm.customerPhone} onChangeText={(customerPhone) => setPosForm((current) => ({ ...current, customerPhone }))} compact />
          <LabeledInput label="Email" value={posForm.customerEmail} onChangeText={(customerEmail) => setPosForm((current) => ({ ...current, customerEmail }))} compact autoCapitalize="none" />
        </View>

        <Text style={styles.label}>Product</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.choiceRow}>
          {products.map((product) => (
            <Pressable
              key={product.id}
              onPress={() => setPosForm((current) => ({ ...current, productId: String(product.id) }))}
              style={[styles.choiceChip, String(product.id) === String(posForm.productId) && styles.choiceChipActive]}
            >
              <Text style={[styles.choiceText, String(product.id) === String(posForm.productId) && styles.choiceTextActive]}>{product.name}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.twoCol}>
          <LabeledInput label="Quantity" value={posForm.quantity} onChangeText={(quantity) => setPosForm((current) => ({ ...current, quantity }))} keyboardType="numeric" compact />
          <LabeledInput label="Discount" value={posForm.discount} onChangeText={(discount) => setPosForm((current) => ({ ...current, discount }))} keyboardType="numeric" compact />
        </View>
        <LabeledInput label="Tax" value={posForm.tax} onChangeText={(tax) => setPosForm((current) => ({ ...current, tax }))} keyboardType="numeric" />

        <View style={styles.choiceRow}>
          {['paid', 'unpaid'].map((status) => (
            <Pressable
              key={status}
              onPress={() => setPosForm((current) => ({ ...current, paymentStatus: status }))}
              style={[styles.choiceChip, posForm.paymentStatus === status && styles.choiceChipActive]}
            >
              <Text style={[styles.choiceText, posForm.paymentStatus === status && styles.choiceTextActive]}>{status}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.totalLine}>
          <Text style={styles.muted}>Total</Text>
          <Text style={styles.totalText}>{money(total)}</Text>
        </View>
        <ActionButton icon="cart-outline" label="Create POS order" onPress={createPosOrder} disabled={submitting || products.length === 0} primary />
      </View>
    </View>
  );
}

function CustomersScreen({ customers, customerForm, setCustomerForm, submitting, createCustomer }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Customer management</Text>
      <View style={styles.formPanel}>
        <Text style={styles.cardTitle}>Add customer</Text>
        <LabeledInput label="Name" value={customerForm.name} onChangeText={(name) => setCustomerForm((current) => ({ ...current, name }))} />
        <LabeledInput label="Email" value={customerForm.email} onChangeText={(email) => setCustomerForm((current) => ({ ...current, email }))} autoCapitalize="none" />
        <LabeledInput label="Phone" value={customerForm.phone} onChangeText={(phone) => setCustomerForm((current) => ({ ...current, phone }))} />
        <LabeledInput label="Address" value={customerForm.address} onChangeText={(address) => setCustomerForm((current) => ({ ...current, address }))} multiline />
        <ActionButton icon="person-add-outline" label="Add customer" onPress={createCustomer} disabled={submitting} primary />
      </View>

      {customers.map((customer) => (
        <View key={customer.id} style={styles.itemCard}>
          <View style={styles.itemIcon}>
            <Ionicons name="person-outline" size={21} color="#0f766e" />
          </View>
          <View style={styles.flex}>
            <Text style={styles.cardTitle}>{customer.name}</Text>
            <Text style={styles.muted}>{customer.phone || customer.email || 'No contact saved'}</Text>
          </View>
          <Text style={styles.amount}>{customer.orders_count || 0} orders</Text>
        </View>
      ))}
    </View>
  );
}

function StoreScreen({ user, dashboard, storeForm, setStoreForm, submitting, saveStore }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Store profile</Text>
      <View style={styles.formPanel}>
        <Text style={styles.cardTitle}>{user?.name || 'Seller'}</Text>
        <Text style={styles.muted}>{user?.email}</Text>
        <LabeledInput label="Subdomain" value={storeForm.domain} onChangeText={(domain) => setStoreForm((current) => ({ ...current, domain: slugify(domain) }))} autoCapitalize="none" />
        <Text style={styles.label}>Template</Text>
        <View style={styles.choiceRow}>
          {['classic', 'modern'].map((template) => (
            <Pressable
              key={template}
              onPress={() => setStoreForm((current) => ({ ...current, template }))}
              style={[styles.choiceChip, storeForm.template === template && styles.choiceChipActive]}
            >
              <Text style={[styles.choiceText, storeForm.template === template && styles.choiceTextActive]}>{template}</Text>
            </Pressable>
          ))}
        </View>
        <ActionButton icon="save-outline" label="Save store profile" onPress={saveStore} disabled={submitting} primary />
      </View>

      <View style={styles.formPanel}>
        <Text style={styles.cardTitle}>Plan</Text>
        <Text style={styles.muted}>{dashboard?.plan?.name || 'No active plan'}</Text>
        <View style={styles.metricGrid}>
          <Metric icon="cube-outline" label="Product limit" value={dashboard?.limits?.productLimit ?? 'Unlimited'} />
          <Metric icon="albums-outline" label="Products used" value={dashboard?.limits?.productsUsed ?? 0} />
        </View>
      </View>
    </View>
  );
}

function NotificationsScreen({ notifications, unreadCount, markNotificationsRead }) {
  return (
    <View style={styles.section}>
      <View style={styles.subHeader}>
        <Text style={styles.sectionTitle}>Notifications</Text>
        <Pressable onPress={markNotificationsRead} style={styles.smallButton}>
          <Text style={styles.smallButtonText}>Mark read</Text>
        </Pressable>
      </View>
      <Text style={styles.muted}>{unreadCount} unread notifications</Text>
      {notifications.length === 0 ? (
        <EmptyState title="No notifications" body="New order alerts will appear here and as push notifications." />
      ) : (
        notifications.map((notification) => (
          <View key={notification.id} style={styles.notificationCard}>
            <View style={styles.itemIcon}>
              <Ionicons name={notification.read_at ? 'notifications-outline' : 'notifications'} size={21} color="#0f766e" />
            </View>
            <View style={styles.flex}>
              <Text style={styles.cardTitle}>{notification.title}</Text>
              <Text style={styles.muted}>{notification.body}</Text>
              <Text style={styles.timestamp}>{new Date(notification.created_at).toLocaleString()}</Text>
            </View>
          </View>
        ))
      )}
    </View>
  );
}

function OrderCard({ order, disabled, onStatusChange }) {
  const [background, color] = statusColors[order.status] || statusColors.pending_confirmation;

  return (
    <View style={styles.orderCard}>
      <View style={styles.orderTop}>
        <View style={styles.flex}>
          <Text style={styles.cardTitle}>{order.order_number}</Text>
          <Text style={styles.muted}>{order.customer?.name || 'Walk-in customer'}</Text>
        </View>
        <View style={[styles.statusPill, { backgroundColor: background }]}>
          <Text style={[styles.statusText, { color }]}>{statusLabel(order.status)}</Text>
        </View>
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.metaText}>{money(order.total)}</Text>
        <Text style={styles.metaText}>{order.items?.length || 0} items</Text>
        <Text style={styles.metaText}>{order.source}</Text>
      </View>

      <View style={styles.items}>
        {(order.items || []).map((item) => (
          <Text key={item.id} style={styles.itemText}>
            {item.quantity} x {item.product_name}
          </Text>
        ))}
      </View>

      <View style={styles.statusActions}>
        {statusOptions
          .filter((option) => option.value !== order.status)
          .map((option) => (
            <Pressable
              key={option.value}
              disabled={disabled}
              onPress={() => onStatusChange(option.value)}
              style={({ pressed }) => [styles.statusButton, pressed && styles.pressed]}
            >
              <Text style={styles.statusButtonText}>{option.label}</Text>
            </Pressable>
          ))}
      </View>
    </View>
  );
}

function CompactOrder({ order }) {
  const [background, color] = statusColors[order.status] || statusColors.pending_confirmation;
  return (
    <View style={styles.itemCard}>
      <View style={styles.itemIcon}>
        <Ionicons name="receipt-outline" size={21} color="#0f766e" />
      </View>
      <View style={styles.flex}>
        <Text style={styles.cardTitle}>{order.order_number}</Text>
        <Text style={styles.muted}>{order.customer?.name || 'Walk-in customer'}</Text>
      </View>
      <View style={[styles.statusPill, { backgroundColor: background }]}>
        <Text style={[styles.statusText, { color }]}>{statusLabel(order.status)}</Text>
      </View>
    </View>
  );
}

function Metric({ icon, label, value }) {
  return (
    <View style={styles.metricCard}>
      <Ionicons name={icon} size={20} color="#0f766e" />
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function MiniStat({ label, value }) {
  return (
    <View style={styles.miniStat}>
      <Text style={styles.miniValue}>{value}</Text>
      <Text style={styles.miniLabel}>{label}</Text>
    </View>
  );
}

function LabeledInput({ label, compact, ...props }) {
  return (
    <View style={compact ? styles.compactInputWrap : styles.inputWrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor="#94a3b8"
        style={[styles.input, props.multiline && styles.textArea]}
        {...props}
      />
    </View>
  );
}

function ActionButton({ icon, label, onPress, disabled, primary }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        primary ? styles.primaryButton : styles.secondaryButton,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Ionicons name={icon} size={18} color={primary ? '#ffffff' : '#0f172a'} />
      <Text style={primary ? styles.primaryButtonText : styles.secondaryButtonText}>{label}</Text>
    </Pressable>
  );
}

function EmptyState({ title, body }) {
  return (
    <View style={styles.empty}>
      <Ionicons name="file-tray-outline" size={28} color="#94a3b8" />
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.muted}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#f6f8fb',
  },
  centered: {
    alignItems: 'center',
    backgroundColor: '#f6f8fb',
    flex: 1,
    justifyContent: 'center',
  },
  shell: {
    gap: 14,
    padding: 14,
    paddingBottom: 32,
  },
  loginPanel: {
    gap: 12,
    padding: 20,
  },
  loginMark: {
    alignItems: 'center',
    backgroundColor: '#ccfbf1',
    borderRadius: 8,
    height: 62,
    justifyContent: 'center',
    marginTop: 24,
    width: 62,
  },
  appTitle: {
    color: '#0f172a',
    fontSize: 30,
    fontWeight: '800',
  },
  profilePanel: {
    backgroundColor: '#ffffff',
    borderColor: '#dbe4ee',
    borderRadius: 8,
    borderWidth: 1,
    padding: 14,
  },
  profileTop: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: '#0f766e',
    borderRadius: 8,
    height: 58,
    justifyContent: 'center',
    width: 58,
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '900',
  },
  profileCopy: {
    flex: 1,
    gap: 2,
  },
  profileName: {
    color: '#0f172a',
    fontSize: 22,
    fontWeight: '900',
  },
  profileMeta: {
    color: '#64748b',
    fontSize: 13,
    fontWeight: '600',
  },
  iconButton: {
    alignItems: 'center',
    borderColor: '#dbe4ee',
    borderRadius: 8,
    borderWidth: 1,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  profileStats: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  miniStat: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    flex: 1,
    padding: 10,
  },
  miniValue: {
    color: '#0f172a',
    fontSize: 18,
    fontWeight: '900',
  },
  miniLabel: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '700',
  },
  navRow: {
    gap: 8,
    paddingRight: 8,
  },
  navPill: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#dbe4ee',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    minHeight: 42,
    paddingHorizontal: 12,
  },
  navPillActive: {
    backgroundColor: '#0f766e',
    borderColor: '#0f766e',
  },
  navText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '800',
  },
  navTextActive: {
    color: '#ffffff',
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    color: '#0f172a',
    fontSize: 20,
    fontWeight: '900',
  },
  subHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metricCard: {
    backgroundColor: '#ffffff',
    borderColor: '#dbe4ee',
    borderRadius: 8,
    borderWidth: 1,
    gap: 5,
    minHeight: 106,
    padding: 12,
    width: '48%',
  },
  metricValue: {
    color: '#0f172a',
    fontSize: 20,
    fontWeight: '900',
  },
  metricLabel: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '700',
  },
  callout: {
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    padding: 12,
  },
  calloutIcon: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 8,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  formPanel: {
    backgroundColor: '#ffffff',
    borderColor: '#dbe4ee',
    borderRadius: 8,
    borderWidth: 1,
    gap: 10,
    padding: 14,
  },
  itemCard: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#dbe4ee',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    padding: 12,
  },
  itemIcon: {
    alignItems: 'center',
    backgroundColor: '#ccfbf1',
    borderRadius: 8,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  orderCard: {
    backgroundColor: '#ffffff',
    borderColor: '#dbe4ee',
    borderRadius: 8,
    borderWidth: 1,
    padding: 14,
  },
  notificationCard: {
    alignItems: 'flex-start',
    backgroundColor: '#ffffff',
    borderColor: '#dbe4ee',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    padding: 12,
  },
  orderTop: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
  },
  flex: {
    flex: 1,
  },
  cardTitle: {
    color: '#0f172a',
    fontSize: 16,
    fontWeight: '900',
  },
  muted: {
    color: '#64748b',
    fontSize: 14,
  },
  statusPill: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '900',
    maxWidth: 120,
    textAlign: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 12,
  },
  metaText: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  items: {
    gap: 3,
    marginTop: 10,
  },
  itemText: {
    color: '#475569',
    fontSize: 13,
  },
  statusActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  statusButton: {
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  statusButtonText: {
    color: '#0f172a',
    fontSize: 12,
    fontWeight: '900',
  },
  inputWrap: {
    gap: 5,
  },
  compactInputWrap: {
    flex: 1,
    gap: 5,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  label: {
    color: '#334155',
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: '#f8fafc',
    borderColor: '#cbd5e1',
    borderRadius: 8,
    borderWidth: 1,
    color: '#0f172a',
    fontSize: 15,
    minHeight: 46,
    paddingHorizontal: 12,
  },
  textArea: {
    minHeight: 82,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  switchRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    alignItems: 'center',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 14,
  },
  primaryButton: {
    backgroundColor: '#0f766e',
  },
  secondaryButton: {
    backgroundColor: '#f1f5f9',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '900',
  },
  secondaryButtonText: {
    color: '#0f172a',
    fontSize: 15,
    fontWeight: '900',
  },
  smallButton: {
    backgroundColor: '#0f172a',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  smallButtonText: {
    color: '#ffffff',
    fontWeight: '900',
  },
  choiceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choiceChip: {
    backgroundColor: '#f1f5f9',
    borderColor: '#e2e8f0',
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  choiceChipActive: {
    backgroundColor: '#0f766e',
    borderColor: '#0f766e',
  },
  choiceText: {
    color: '#475569',
    fontWeight: '900',
    textTransform: 'capitalize',
  },
  choiceTextActive: {
    color: '#ffffff',
  },
  totalLine: {
    alignItems: 'center',
    borderTopColor: '#e2e8f0',
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
  },
  totalText: {
    color: '#0f172a',
    fontSize: 22,
    fontWeight: '900',
  },
  amount: {
    color: '#0f172a',
    fontSize: 13,
    fontWeight: '900',
    maxWidth: 92,
    textAlign: 'right',
  },
  empty: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#dbe4ee',
    borderRadius: 8,
    borderWidth: 1,
    gap: 7,
    padding: 24,
  },
  emptyTitle: {
    color: '#0f172a',
    fontSize: 17,
    fontWeight: '900',
  },
  linkText: {
    color: '#0f766e',
    fontWeight: '900',
  },
  error: {
    color: '#b91c1c',
    fontWeight: '800',
  },
  inlineError: {
    color: '#b91c1c',
    fontWeight: '800',
  },
  timestamp: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  disabled: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.75,
  },
});
