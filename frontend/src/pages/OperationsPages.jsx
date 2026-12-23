import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Camera, Eye, FileSearch, Pencil, Plus, ShoppingCart, Trash2, Upload } from 'lucide-react'
import { Badge, Button, Card, PageHeader, TableCard } from '../components/UI'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'
import { apiErrorMessage } from '../services/apiError'

export function ProductsPage() {
  const { user } = useAuth()
  const canManage = user.role === 'seller' || user.role === 'admin'
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [editing, setEditing] = useState(null)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [orderingProductId, setOrderingProductId] = useState('')
  const [form, setForm] = useState({ name: '', description: '', SKU: '', category: '', price: '', stock: '0', images: '', status: 'active' })
  const [quantities, setQuantities] = useState({})

  async function loadProducts() {
    setLoading(true)
    setError('')
    try {
      const response = await api.get('/products')
      setProducts(response.data.data.products)
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Unable to load products.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadProducts() }, [])

  function openCreateForm() {
    setEditing(null)
    setForm({ name: '', description: '', SKU: '', category: '', price: '', stock: '0', images: '', status: 'active' })
    setFormOpen(true)
  }

  function openEditForm(product) {
    setEditing(product)
    setForm({
      name: product.name,
      description: product.description || '',
      SKU: product.SKU,
      category: product.category,
      price: String(product.price),
      stock: String(product.stock),
      images: product.images?.join('\n') || '',
      status: product.status,
    })
    setFormOpen(true)
  }

  async function saveProduct(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')
    const payload = {
      name: form.name,
      description: form.description,
      SKU: form.SKU,
      category: form.category,
      price: Number(form.price),
      stock: Number(form.stock),
      images: form.images.split(/\r?\n/).map(image => image.trim()).filter(Boolean),
      status: form.status,
    }
    try {
      if (editing) {
        await api.patch(`/products/${editing._id}`, payload)
        setMessage('Product updated.')
      } else {
        await api.post('/products', payload)
        setMessage('Product created.')
      }
      setFormOpen(false)
      setEditing(null)
      await loadProducts()
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Unable to save product.'))
    } finally {
      setSaving(false)
    }
  }

  async function archiveProduct(product) {
    if (!window.confirm(`Remove "${product.name}" from the active catalogue?`)) return
    setError('')
    setMessage('')
    try {
      await api.delete(`/products/${product._id}`)
      setMessage('Product archived. Past order records are preserved.')
      await loadProducts()
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Unable to archive product.'))
    }
  }

  async function viewProduct(product) {
    setError('')
    setDetailsLoading(true)
    try {
      const response = await api.get(`/products/${product._id}`)
      setSelectedProduct(response.data.data.product)
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Unable to load product details.'))
    } finally {
      setDetailsLoading(false)
    }
  }

  async function placeOrder(product) {
    setError('')
    setMessage('')
    setOrderingProductId(product._id)
    try {
      const response = await api.post('/orders', {
        products: [{ productId: product._id, quantity: Number(quantities[product._id] || 1) }],
      })
      setMessage(`Order ${response.data.data.order.orderNumber} placed.`)
      await loadProducts()
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Unable to place the order.'))
    } finally {
      setOrderingProductId('')
    }
  }

  return <>
    <PageHeader
      title="Products"
      description={canManage ? 'Manage your catalogue and inventory.' : 'Browse products currently available to order.'}
      action={canManage
        ? <Button onClick={openCreateForm}><Plus size={16}/>Add product</Button>
        : <Button as={Link} to="/orders" variant="secondary">My orders</Button>}
    />
    {message && <p role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</p>}
    {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

    {formOpen && <Card className="mb-5 p-5">
      <h2 className="text-lg font-semibold">{editing ? 'Edit product' : 'Create product'}</h2>
      <form onSubmit={saveProduct} className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">Product name<input required maxLength={180} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" /></label>
        <label className="text-sm font-medium">SKU<input required maxLength={80} value={form.SKU} onChange={event => setForm({ ...form, SKU: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" /></label>
        <label className="text-sm font-medium">Category<input required maxLength={100} value={form.category} onChange={event => setForm({ ...form, category: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" /></label>
        <label className="text-sm font-medium">Price<input required type="number" min="0" step="0.01" value={form.price} onChange={event => setForm({ ...form, price: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" /></label>
        <label className="text-sm font-medium">Stock quantity<input required type="number" min="0" step="1" value={form.stock} onChange={event => setForm({ ...form, stock: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" /></label>
        <label className="text-sm font-medium">Image URLs (one per line)<textarea value={form.images} onChange={event => setForm({ ...form, images: event.target.value })} className="mt-1 min-h-20 w-full rounded-lg border border-slate-200 px-3 py-2" placeholder="https://..." /></label>
        <label className="text-sm font-medium sm:col-span-2">Description<textarea maxLength={5000} value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} className="mt-1 min-h-24 w-full rounded-lg border border-slate-200 px-3 py-2" /></label>
        <label className="text-sm font-medium">Catalogue status<select value={form.status} onChange={event => setForm({ ...form, status: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"><option value="active">Active</option><option value="draft">Draft</option><option value="inactive">Inactive</option><option value="archived">Archived</option></select></label>
        <div className="flex items-end gap-2"><Button type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create product'}</Button><Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>Cancel</Button></div>
      </form>
    </Card>}

    {selectedProduct && <Card className="mb-5 flex flex-col gap-4 p-5 sm:flex-row">
      {selectedProduct.images?.[0] && <img src={selectedProduct.images[0]} alt="" className="size-24 rounded-lg object-cover" />}
      <div className="flex-1"><h2 className="text-lg font-semibold">{selectedProduct.name}</h2><p className="mt-1 text-sm text-slate-600">{selectedProduct.description || 'No description provided.'}</p><p className="mt-2 text-sm text-slate-500">SKU {selectedProduct.SKU} · {selectedProduct.category} · Stock {selectedProduct.stock}</p></div>
      <Button variant="secondary" onClick={() => setSelectedProduct(null)}>Close details</Button>
    </Card>}

    {loading ? <p role="status" className="py-10 text-center text-sm text-slate-500">Loading products…</p>
      : products.length === 0 ? <Card className="p-8 text-center text-sm text-slate-500">No products are currently available.</Card>
        : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {products.map(product => <Card key={product._id} className="overflow-hidden">
            {product.images?.[0] && <img src={product.images[0]} alt="" className="h-44 w-full bg-slate-100 object-cover" />}
            <div className="p-5">
              <div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold text-slate-900">{product.name}</h2><p className="mt-1 text-sm text-slate-500">{product.category} · SKU {product.SKU}</p></div><Badge tone={product.status === 'active' ? 'green' : 'slate'}>{product.status}</Badge></div>
              <p className="mt-3 line-clamp-2 min-h-10 text-sm text-slate-600">{product.description || 'No description provided.'}</p>
              <div className="mt-4 flex items-center justify-between"><strong className="text-lg text-slate-950">${Number(product.price).toFixed(2)}</strong><span className="text-sm text-slate-500">{product.stock} in stock</span></div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => viewProduct(product)} disabled={detailsLoading}>{detailsLoading ? 'Loading…' : <><Eye size={15}/>Details</>}</Button>
                {canManage && <><Button variant="secondary" onClick={() => openEditForm(product)}><Pencil size={15}/>Edit</Button><Button variant="danger" onClick={() => archiveProduct(product)} disabled={product.status === 'archived'}><Trash2 size={15}/>Remove</Button></>}
                {user.role === 'customer' && product.status === 'active' && product.stock > 0 && <div className="flex gap-2"><input aria-label={`Quantity for ${product.name}`} type="number" min="1" max={product.stock} value={quantities[product._id] || 1} onChange={event => setQuantities({ ...quantities, [product._id]: event.target.value })} className="w-16 rounded-lg border border-slate-200 px-2" /><Button onClick={() => placeOrder(product)} disabled={orderingProductId === product._id}>{orderingProductId === product._id ? 'Ordering…' : <><ShoppingCart size={15}/>Order</>}</Button></div>}
              </div>
            </div>
          </Card>)}
        </div>}
  </>
}

export function OrdersPage() {
  const { user } = useAuth()
  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [updatingOrderId, setUpdatingOrderId] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function loadOrders() {
    setLoading(true)
    setError('')
    try {
      const [orderResponse, productResponse] = await Promise.all([
        api.get('/orders'),
        user.role === 'customer' ? api.get('/products') : Promise.resolve(null),
      ])
      setOrders(orderResponse.data.data.orders)
      if (productResponse) {
        setProducts(productResponse.data.data.products)
        setProductId(current => current || productResponse.data.data.products[0]?._id || '')
      }
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Unable to load orders.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadOrders() }, [])

  async function placeOrder(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setMessage('')
    try {
      const response = await api.post('/orders', {
        products: [{ productId, quantity: Number(quantity) }],
      })
      setMessage(`Order ${response.data.data.order.orderNumber} placed successfully.`)
      await loadOrders()
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Unable to place the order.'))
    } finally {
      setSubmitting(false)
    }
  }

  async function changeStatus(order, orderStatus) {
    setError('')
    setMessage('')
    setUpdatingOrderId(order._id)
    try {
      await api.patch(`/orders/${order._id}/status`, { orderStatus })
      setMessage(`Order ${order.orderNumber} updated to ${orderStatus}.`)
      await loadOrders()
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Unable to update order status.'))
    } finally {
      setUpdatingOrderId('')
    }
  }

  function availableTransitions(order) {
    if (user.role === 'customer') return order.orderStatus === 'pending' ? ['cancelled'] : []
    if (order.orderStatus === 'pending') return ['confirmed', 'cancelled']
    if (order.orderStatus === 'confirmed') return ['shipped', 'cancelled']
    if (order.orderStatus === 'shipped') return ['delivered']
    return []
  }

  return <>
    <PageHeader title="Orders" description={user.role === 'customer' ? 'Place orders and review your order history.' : user.role === 'seller' ? 'Orders containing products from your catalogue.' : 'All customer orders.'} />
    {message && <p role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</p>}
    {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

    {user.role === 'customer' && <Card className="mb-5 p-5">
      <h2 className="font-semibold">Place an order</h2>
      {products.length === 0 ? <p className="mt-2 text-sm text-slate-500">No in-stock products are available.</p>
        : <form onSubmit={placeOrder} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1 text-sm font-medium">Product<select required value={productId} onChange={event => setProductId(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2">{products.map(product => <option key={product._id} value={product._id}>{product.name} · ${Number(product.price).toFixed(2)} · {product.stock} available</option>)}</select></label>
          <label className="text-sm font-medium">Quantity<input required type="number" min="1" max={products.find(product => product._id === productId)?.stock || 1} value={quantity} onChange={event => setQuantity(event.target.value)} className="mt-1 w-28 rounded-lg border border-slate-200 px-3 py-2" /></label>
          <Button type="submit" disabled={submitting || !productId}>{submitting ? 'Placing…' : 'Place order'}</Button>
        </form>}
    </Card>}

    {loading ? <p role="status" className="py-10 text-center text-sm text-slate-500">Loading orders…</p>
      : orders.length === 0 ? <Card className="p-8 text-center text-sm text-slate-500">No orders found.</Card>
        : <Card className="overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Order</th>{user.role !== 'customer' && <th className="px-4 py-3">Customer</th>}<th className="px-4 py-3">Products</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{orders.map(order => {
            const transitions = availableTransitions(order)
            const tone = order.orderStatus === 'delivered' ? 'green' : order.orderStatus === 'cancelled' ? 'red' : order.orderStatus === 'shipped' ? 'blue' : 'amber'
            return <tr key={order._id}>
              <td className="px-4 py-4 font-semibold text-slate-900">{order.orderNumber}</td>
              {user.role !== 'customer' && <td className="px-4 py-4">{order.customerId?.name || 'Customer'}</td>}
              <td className="px-4 py-4">{order.products.map(item => `${item.productId?.name || 'Product'} × ${item.quantity}`).join(', ')}</td>
              <td className="px-4 py-4">{new Date(order.purchaseDate).toLocaleDateString()}</td>
              <td className="px-4 py-4">${Number(order.totalAmount).toFixed(2)}</td>
              <td className="px-4 py-4"><Badge tone={tone}>{order.orderStatus}</Badge></td>
              <td className="px-4 py-4"><div className="flex flex-wrap gap-2">{transitions.map(status => <Button key={status} variant={status === 'cancelled' ? 'danger' : 'secondary'} disabled={updatingOrderId === order._id} onClick={() => changeStatus(order, status)}>{updatingOrderId === order._id ? 'Updating…' : status[0].toUpperCase() + status.slice(1)}</Button>)}</div></td>
            </tr>
          })}</tbody>
        </table></div></Card>}
  </>
}

export function ReturnsPage() {
  const { user } = useAuth()
  const [returnRequests, setReturnRequests] = useState([])
  const [orders, setOrders] = useState([])
  const [selectedItem, setSelectedItem] = useState('')
  const [reason, setReason] = useState('damaged')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [updatingId, setUpdatingId] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function loadReturnData() {
    setLoading(true)
    setError('')
    try {
      const [returnsResponse, ordersResponse] = await Promise.all([
        api.get('/returns'),
        user.role === 'customer' ? api.get('/orders') : Promise.resolve(null),
      ])
      const requests = returnsResponse.data.data.returnRequests
      setReturnRequests(requests)
      setOrders(ordersResponse?.data.data.orders || [])
      setSelectedItem(current => {
        if (current) return current
        const activeItems = new Set(requests
          .filter(request => ['requested', 'under_review', 'inspection', 'appealed'].includes(request.returnStatus))
          .map(request => `${request.orderId?._id || request.orderId}:${request.productId?._id || request.productId}`))
        const firstItem = (ordersResponse?.data.data.orders || [])
          .filter(order => order.orderStatus === 'delivered')
          .flatMap(order => order.products
            .filter(item => item.productId)
            .map(item => ({ orderId: order._id, productId: item.productId._id })))
          .find(item => !activeItems.has(`${item.orderId}:${item.productId}`))
        return firstItem ? `${firstItem.orderId}:${firstItem.productId}` : ''
      })
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Unable to load return requests.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadReturnData() }, [])

  const activeItems = new Set(returnRequests
    .filter(request => ['requested', 'under_review', 'inspection', 'appealed'].includes(request.returnStatus))
    .map(request => `${request.orderId?._id || request.orderId}:${request.productId?._id || request.productId}`))
  const eligibleItems = orders
    .filter(order => order.orderStatus === 'delivered')
    .flatMap(order => order.products
      .filter(item => item.productId)
      .map(item => ({
        key: `${order._id}:${item.productId._id}`,
        order,
        product: item.productId,
      })))
    .filter(item => !activeItems.has(item.key))

  async function submitReturn(event) {
    event.preventDefault()
    const [orderId, productId] = selectedItem.split(':')
    if (!orderId || !productId) return
    setSubmitting(true)
    setError('')
    setMessage('')
    try {
      await api.post('/returns', { orderId, productId, reason, description })
      setMessage('Return request submitted successfully.')
      setDescription('')
      setSelectedItem('')
      await loadReturnData()
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Unable to submit the return request.'))
    } finally {
      setSubmitting(false)
    }
  }

  async function updateStatus(returnRequest, returnStatus) {
    setUpdatingId(returnRequest._id)
    setError('')
    setMessage('')
    try {
      await api.patch(`/returns/${returnRequest._id}/status`, { returnStatus })
      setMessage(`Return request updated to ${returnStatus.replace('_', ' ')}.`)
      await loadReturnData()
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Unable to update the return request.'))
    } finally {
      setUpdatingId('')
    }
  }

  const reasons = [
    ['wrong_size', 'Wrong size'],
    ['wrong_product', 'Wrong product'],
    ['damaged', 'Damaged'],
    ['defective', 'Defective'],
    ['missing_accessories', 'Missing accessories'],
    ['not_as_described', 'Not as described'],
    ['change_of_mind', 'Change of mind'],
    ['other', 'Other'],
  ]
  const statusTone = status => ({
    requested: 'amber',
    under_review: 'blue',
    approved: 'green',
    rejected: 'red',
    inspection: 'blue',
    completed: 'green',
    appealed: 'amber',
    cancelled: 'slate',
  }[status] || 'slate')

  return <>
    <PageHeader
      title="Return requests"
      description={user.role === 'customer'
        ? 'Submit and track returns for your delivered orders.'
        : user.role === 'seller'
          ? 'Review return requests for products in your catalogue.'
          : 'View return requests across the platform.'}
    />
    {message && <p role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</p>}
    {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

    {user.role === 'customer' && <Card className="mb-5 p-5">
      <h2 className="font-semibold">Request a return</h2>
      {eligibleItems.length === 0
        ? <p className="mt-2 text-sm text-slate-500">No eligible delivered order items are available for return.</p>
        : <form onSubmit={submitReturn} className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium sm:col-span-2">Delivered order item
            <select required value={selectedItem} onChange={event => setSelectedItem(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2">
              <option value="">Select an order item</option>
              {eligibleItems.map(item => <option key={item.key} value={item.key}>{item.order.orderNumber} · {item.product.name}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">Reason
            <select value={reason} onChange={event => setReason(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2">
              {reasons.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">Description
            <textarea maxLength={5000} value={description} onChange={event => setDescription(event.target.value)} className="mt-1 min-h-20 w-full rounded-lg border border-slate-200 px-3 py-2" placeholder="Add relevant details (optional)" />
          </label>
          <div className="sm:col-span-2"><Button type="submit" disabled={submitting || !selectedItem}>{submitting ? 'Submitting…' : 'Submit return request'}</Button></div>
        </form>}
    </Card>}

    {loading ? <p role="status" className="py-10 text-center text-sm text-slate-500">Loading return requests…</p>
      : returnRequests.length === 0 ? <Card className="p-8 text-center text-sm text-slate-500">No return requests found.</Card>
        : <div className="space-y-4">{returnRequests.map(returnRequest => {
          const canReview = user.role === 'seller' && ['requested', 'under_review'].includes(returnRequest.returnStatus)
          const nextStatuses = returnRequest.returnStatus === 'requested'
            ? ['under_review', 'approved', 'rejected']
            : returnRequest.returnStatus === 'under_review' ? ['approved', 'rejected'] : []
          return <Card key={returnRequest._id} className="p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="font-semibold text-slate-900">{returnRequest.productId?.name || 'Product'} · {returnRequest.orderId?.orderNumber || 'Order'}</h2>
                <p className="mt-1 text-sm text-slate-500">{user.role === 'seller' && `${returnRequest.customerId?.name || 'Customer'} · `}{reasons.find(([value]) => value === returnRequest.reason)?.[1] || returnRequest.reason} · {new Date(returnRequest.submittedAt).toLocaleDateString()}</p>
              </div>
              <Badge tone={statusTone(returnRequest.returnStatus)}>{returnRequest.returnStatus.replaceAll('_', ' ')}</Badge>
            </div>
            {returnRequest.description && <p className="mt-3 whitespace-pre-wrap text-sm text-slate-600">{returnRequest.description}</p>}
            {canReview && <div className="mt-4 flex flex-wrap gap-2">
              {nextStatuses.map(status => <Button key={status} variant={status === 'rejected' ? 'danger' : 'secondary'} disabled={updatingId === returnRequest._id} onClick={() => updateStatus(returnRequest, status)}>
                {updatingId === returnRequest._id ? 'Updating…' : status.replace('_', ' ')}
              </Button>)}
            </div>}
          </Card>
        })}</div>}
  </>
}

export function AIVerificationPage() {
  return <>
    <PageHeader title="AI verification" description="Assistance preview only. No AI provider or decision-making is active." />
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <Card className="p-6">
        <div className="flex items-start gap-3"><span className="rounded-lg bg-blue-50 p-2 text-blue-700"><FileSearch size={20}/></span><div><h2 className="font-bold">Verification report</h2><p className="mt-1 text-sm text-slate-500">FR-1048 sample report</p></div></div>
        <div className="mt-6 space-y-3">
          {['Product identity appears consistent','No invoice OCR data available','Potential visible damage requires manual confirmation','Missing accessory evidence was not supplied'].map((item,index)=><div key={item} className="flex items-start gap-3 rounded-lg border border-slate-100 p-3 text-sm text-slate-600"><AlertTriangle size={16} className={index===2?'mt-0.5 text-amber-600':'mt-0.5 text-slate-400'} /><span>{item}</span></div>)}
        </div>
      </Card>
      <Card className="p-6">
        <h2 className="font-bold">Recommendation</h2><Badge tone="amber">Manual inspection required</Badge>
        <p className="mt-4 text-sm leading-6 text-slate-600">AI assistance cannot determine dishonesty or make a final rejection. A qualified reviewer should examine available evidence and policy context.</p>
        <div className="mt-5 border-t border-slate-100 pt-5"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Uncertainty</p><p className="mt-2 text-sm text-slate-600">Image quality and limited comparison records reduce confidence.</p></div>
      </Card>
    </div>
  </>
}

export function InspectionPage() {
  const [complete, setComplete] = useState(false)
  return <>
    <PageHeader title="Return inspection" description="Record condition and evidence for an assigned return." action={<Button variant="secondary" onClick={() => setComplete(false)}><Camera size={16}/>Upload photos</Button>} />
    {complete && <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">Sample inspection report saved locally for this UI preview.</div>}
    <div className="grid gap-5 lg:grid-cols-2">
      <Card className="p-5"><h2 className="font-bold">Inspection checklist</h2><div className="mt-5 space-y-4">{['Item identity verified','Original packaging present','Accessories checked','Visible damage recorded'].map(label => <label key={label} className="flex items-center gap-3 text-sm text-slate-700"><input type="checkbox" className="size-4 accent-blue-600"/>{label}</label>)}</div></Card>
      <Card className="p-5"><h2 className="font-bold">Inspector notes</h2><textarea className="mt-4 h-32 w-full resize-none rounded-lg border border-slate-200 p-3 text-sm" placeholder="Document observations and uncertainty..." /><Button className="mt-4" onClick={() => setComplete(true)}>Submit sample report</Button></Card>
    </div>
  </>
}

export function AppealsPage() {
  return <>
    <PageHeader title="Appeals" description="Review disputed decisions and request human consideration." action={<Button onClick={() => window.alert('Sample UI: appeal form would open here.') }><Plus size={16}/>Create appeal</Button>} />
    <TableCard headers={['Appeal','Decision','Reason','Review status']} rows={[
      ['APP-318','FR-1048','Additional evidence supplied',<Badge tone="amber">Human review</Badge>],
      ['APP-301','FR-1024','Policy applicability disputed',<Badge tone="green">Resolved</Badge>],
    ]} />
  </>
}

export function NotificationsPage() {
  const [items, setItems] = useState([
    ['Return evidence received','FR-1048 has new customer evidence.','10 min ago',true],
    ['Inspection assigned','Inspection INS-208 is ready for review.','1 hour ago',true],
    ['Decision updated','FR-1031 was approved.','Yesterday',false],
  ])
  return <>
    <PageHeader title="Notifications" action={<Button variant="secondary" onClick={() => setItems(rows => rows.map(row => [row[0],row[1],row[2],false]))}>Mark all read</Button>} />
    <Card className="divide-y divide-slate-100">{items.map(([title,detail,time,unread],index)=><button key={title} onClick={() => setItems(rows => rows.map((row,i)=>i===index?[row[0],row[1],row[2],false]:row))} className="flex w-full items-start gap-3 p-5 text-left hover:bg-slate-50"><span className={`mt-2 size-2 rounded-full ${unread?'bg-blue-600':'bg-slate-200'}`}/><div className="flex-1"><p className="font-semibold text-slate-900">{title}</p><p className="mt-1 text-sm text-slate-500">{detail}</p></div><span className="text-xs text-slate-400">{time}</span></button>)}</Card>
  </>
}

export function AuditLogsPage() {
  return <>
    <PageHeader title="Audit logs" description="Immutable activity history is planned for backend integration." />
    <TableCard headers={['Timestamp','Actor','Action','Entity']} rows={[
      ['2026-06-20 14:32','Customer A','Submitted evidence','FR-1048'],
      ['2026-06-20 13:18','Inspector J','Assigned inspection','INS-208'],
      ['2026-06-19 09:44','Seller M','Reviewed evidence','FR-1042'],
    ]} />
  </>
}

export function ReportsPage() {
  return <>
    <PageHeader title="Reports" description="Operational reports and export previews." action={<Button onClick={() => window.alert('Sample UI: report export started.') }><Upload size={16}/>Export report</Button>} />
    <div className="grid gap-4 md:grid-cols-3">
      {['Return trends','Category analysis','Financial impact'].map(title => <Card key={title} className="p-5"><h2 className="font-bold">{title}</h2><p className="mt-2 text-sm text-slate-500">Preview report generated from sample UI data.</p><Button variant="secondary" className="mt-5" onClick={() => window.alert(`Sample UI: ${title} report opened.`)}>Open report</Button></Card>)}
    </div>
  </>
}

export function UserManagementPage() {
  return <>
    <PageHeader title="Users and roles" action={<Button onClick={() => window.alert('Sample UI: invite form would open here.') }><Plus size={16}/>Invite user</Button>} />
    <TableCard headers={['Name','Email','Role','Status']} rows={[
      ['Alex Morgan','alex@example.com','Customer',<Badge tone="green">Active</Badge>],
      ['Metro Retail','seller@example.com','Seller',<Badge tone="green">Active</Badge>],
      ['Jamie Chen','inspector@example.com','Inspector',<Badge tone="amber">Pending setup</Badge>],
    ]} />
  </>
}
