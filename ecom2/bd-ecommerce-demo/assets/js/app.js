const products=[];
let cart=JSON.parse(localStorage.getItem('bdCart')||'[]');
let wishlist=JSON.parse(localStorage.getItem('bdWishlist')||'[]');
const orders=()=>JSON.parse(localStorage.getItem('bdOrders')||'[]');
const money=n=>'৳'+Number(n).toLocaleString('en-BD');
const byId=id=>products.find(p=>p.id===Number(id));
const el=id=>document.getElementById(id);
cart=cart.filter(i=>byId(i.id));wishlist=wishlist.filter(id=>byId(id));
function persist(){localStorage.setItem('bdCart',JSON.stringify(cart));localStorage.setItem('bdWishlist',JSON.stringify(wishlist));updateBadges();}
function toast(msg){if(!el('liveToast'))return;el('toastMessage').textContent=msg;bootstrap.Toast.getOrCreateInstance(el('liveToast')).show();}
function updateBadges(){document.querySelectorAll('.js-cart-count,#cartCount').forEach(x=>x.textContent=cart.reduce((s,i)=>s+i.qty,0));document.querySelectorAll('.js-wishlist-count,#wishlistCount').forEach(x=>x.textContent=wishlist.length);}
function productCard(p){const liked=wishlist.includes(p.id);return `<div class="col-12 col-sm-6 col-lg-4 col-xl-3"><article class="product-card"><a href="product.html?id=${p.id}" class="text-decoration-none text-dark"><div class="product-image"><img src="${p.image}" alt="${p.name}"><span class="discount-badge">-${p.discount}%</span></div></a><button class="wish-btn ${liked?'active':''}" onclick="toggleWishlist(${p.id})"><i class="bi bi-heart${liked?'-fill':''}"></i></button><div class="product-body"><div class="rating mb-2"><i class="bi bi-star-fill"></i> ${p.rating} <span class="text-secondary">(120+)</span></div><a class="product-title d-block text-decoration-none text-dark" href="product.html?id=${p.id}">${p.name}</a><div class="d-flex align-items-center gap-2 my-2"><strong class="fs-5">${money(p.price)}</strong><span class="old-price">${money(p.oldPrice)}</span></div><button class="btn btn-outline-dark w-100" onclick="addToCart(${p.id})"><i class="bi bi-bag-plus me-2"></i>Add to cart</button></div></article></div>`;}
function addToCart(id,qty=1){const item=cart.find(i=>i.id===id);if(item)item.qty+=qty;else cart.push({id,qty});persist();renderAllCartViews();toast('Product added to cart');openCartDrawer();}
function updateQty(id,delta){const item=cart.find(i=>i.id===id);if(!item)return;item.qty+=delta;if(item.qty<=0)cart=cart.filter(i=>i.id!==id);persist();renderAllCartViews();}
function removeCart(id){cart=cart.filter(i=>i.id!==id);persist();renderAllCartViews();}
function toggleWishlist(id){wishlist=wishlist.includes(id)?wishlist.filter(x=>x!==id):[...wishlist,id];persist();renderHomeProducts();renderShop();renderWishlistPage();toast(wishlist.includes(id)?'Added to wishlist':'Removed from wishlist');}
function subtotal(){return cart.reduce((s,i)=>s+(byId(i.id)?.price||0)*i.qty,0)}

function renderHomeProducts(){if(!el('productGrid'))return;let active=document.querySelector('.category-pill.active')?.dataset.category||'all';let term=(el('searchInput')?.value||'').toLowerCase();let list=products.filter(p=>(active==='all'||p.category===active)&&p.name.toLowerCase().includes(term));const sort=el('sortSelect')?.value;if(sort==='price-low')list.sort((a,b)=>a.price-b.price);if(sort==='price-high')list.sort((a,b)=>b.price-a.price);if(sort==='rating')list.sort((a,b)=>b.rating-a.rating);el('productGrid').innerHTML=list.map(productCard).join('');el('emptyState')?.classList.toggle('d-none',list.length>0);}
function renderCartCanvas(){if(!el('cartItems'))return;el('cartItems').innerHTML=cart.length?cart.map(i=>{const p=byId(i.id);return `<div class="cart-item"><img src="${p.image}"><div class="flex-grow-1"><strong>${p.name}</strong><div>${money(p.price)}</div><div class="d-flex justify-content-between align-items-center mt-2"><div class="qty-control"><button onclick="updateQty(${p.id},-1)">−</button><span>${i.qty}</span><button onclick="updateQty(${p.id},1)">+</button></div><button class="btn btn-sm text-danger" onclick="removeCart(${p.id})"><i class="bi bi-trash"></i></button></div></div></div>`}).join(''):'<div class="text-center py-5"><i class="bi bi-bag fs-1"></i><p class="mt-3 text-secondary">Your cart is empty.</p></div>';if(el('cartSubtotal'))el('cartSubtotal').textContent=money(subtotal());}
function renderWishlistCanvas(){if(!el('wishlistItems'))return;el('wishlistItems').innerHTML=wishlist.length?wishlist.map(id=>{const p=byId(id);return `<div class="wishlist-item"><img src="${p.image}"><div><strong>${p.name}</strong><div>${money(p.price)}</div><button class="btn btn-sm btn-brand mt-2" onclick="addToCart(${p.id})">Add to cart</button></div></div>`}).join(''):'<p class="text-center py-5 text-secondary">Your wishlist is empty.</p>';}
function renderCartPage(){if(!el('cartPageItems'))return;el('cartPageItems').innerHTML=cart.length?cart.map(i=>{const p=byId(i.id);return `<div class="page-cart-item"><img src="${p.image}"><div class="flex-grow-1"><h5>${p.name}</h5><div class="text-secondary">${money(p.price)} each</div><div class="d-flex justify-content-between align-items-end mt-3"><div class="qty-control"><button type="button" onclick="updateQty(${p.id},-1)">−</button><span>${i.qty}</span><button type="button" onclick="updateQty(${p.id},1)">+</button></div><div class="text-end"><strong class="d-block">${money(p.price*i.qty)}</strong><button class="btn btn-sm text-danger" onclick="removeCart(${p.id})">Remove</button></div></div></div></div>`}).join(''):'<div class="text-center py-5 border rounded-4"><i class="bi bi-cart-x fs-1"></i><h4 class="mt-3">Your cart is empty</h4><a class="btn btn-brand mt-2" href="shop.html">Start Shopping</a></div>';el('cartPageSubtotal').textContent=money(subtotal());if(el('cartCheckoutLink'))el('cartCheckoutLink').classList.toggle('disabled',!cart.length);}
function renderAllCartViews(){renderCartCanvas();renderCartPage();renderCheckout();}

let shopCategory='all';
function renderShop(){if(!el('shopGrid'))return;const max=Number(el('priceRange').value);const term=el('shopSearch').value.toLowerCase();let list=products.filter(p=>(shopCategory==='all'||p.category===shopCategory)&&p.price<=max&&p.name.toLowerCase().includes(term));const sort=el('shopSort').value;if(sort==='price-low')list.sort((a,b)=>a.price-b.price);if(sort==='price-high')list.sort((a,b)=>b.price-a.price);if(sort==='rating')list.sort((a,b)=>b.rating-a.rating);el('shopGrid').innerHTML=list.map(productCard).join('');el('shopEmpty').classList.toggle('d-none',list.length>0);}
function setupShop(){if(!el('shopCategories'))return;const cats=['all',...new Set(products.map(p=>p.category))];el('shopCategories').innerHTML=cats.map(c=>`<button class="shop-category-btn ${c==='all'?'active':''}" data-shop-cat="${c}">${c[0].toUpperCase()+c.slice(1)}</button>`).join('');document.querySelectorAll('[data-shop-cat]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-shop-cat]').forEach(x=>x.classList.remove('active'));b.classList.add('active');shopCategory=b.dataset.shopCat;renderShop();});['shopSearch','shopSort','priceRange'].forEach(id=>el(id).addEventListener(id==='shopSearch'?'input':'change',()=>{if(id==='priceRange')el('priceLabel').textContent=money(el(id).value);renderShop();}));renderShop();}
function renderWishlistPage(){if(!el('wishlistPageGrid'))return;el('wishlistPageGrid').innerHTML=wishlist.length?wishlist.map(id=>productCard(byId(id))).join(''):'<div class="col-12 text-center py-5"><i class="bi bi-heart fs-1"></i><h4 class="mt-3">No saved products</h4><a href="shop.html" class="btn btn-brand">Browse Products</a></div>';}
function delivery(){return el('districtSelect')?.value==='Dhaka'?80:150;}
function renderCheckout(){if(!el('checkoutItems'))return;if(!cart.length){el('checkoutItems').innerHTML='<div class="alert alert-warning">Your cart is empty. <a href="shop.html">Shop now</a></div>';return;}el('checkoutItems').innerHTML=cart.map(i=>{const p=byId(i.id);return `<div class="checkout-line"><img src="${p.image}"><div class="flex-grow-1"><strong>${p.name}</strong><div class="small text-secondary">Qty: ${i.qty}</div></div><strong>${money(p.price*i.qty)}</strong></div>`}).join('');el('checkoutSubtotal').textContent=money(subtotal());el('deliveryCharge').textContent=money(delivery());el('checkoutTotal').textContent=money(subtotal()+delivery());}
function setupCheckout(){if(!el('checkoutForm'))return;document.querySelectorAll('[name=payment]').forEach(r=>r.onchange=()=>{const manual=r.checked&&r.value!=='Cash on Delivery';el('manualPaymentFields').classList.toggle('d-none',!manual);el('trxId').required=manual;el('senderPhone').required=manual;});el('districtSelect').onchange=renderCheckout;el('checkoutForm').onsubmit=e=>{e.preventDefault();if(!cart.length)return toast('Your cart is empty.');const data=new FormData(e.target);const payment=data.get('payment');if(payment!=='Cash on Delivery' && String(data.get('trxId')).trim().length<6)return toast('Enter a valid transaction ID.');const order={id:'BC-2026-'+Math.floor(100000+Math.random()*900000),date:new Date().toLocaleString('en-BD'),customer:data.get('name'),phone:data.get('phone'),address:data.get('address')+', '+data.get('area')+', '+data.get('district'),payment,status:payment==='Cash on Delivery'?'Confirmed':'Payment verification pending',total:subtotal()+delivery(),items:[...cart]};const all=orders();all.unshift(order);localStorage.setItem('bdOrders',JSON.stringify(all));localStorage.setItem('bdLastOrder',order.id);cart=[];persist();location.href='order-success.html';};renderCheckout();}
function setupTrack(){
  if(!el('trackForm'))return;
  el('trackForm').onsubmit=e=>{
    e.preventDefault();
    const query=el('trackInput').value.trim().toLowerCase();
    const order=orders().find(o=>o.id.toLowerCase()===query);
    el('trackResult').innerHTML=order?`<article class="tracking-result-card">
      <div class="tracking-result-head"><div><span class="eyebrow text-brand">FOUND ORDER</span><h2>${order.id}</h2><p>${order.date}</p></div><span class="tracking-status">${order.status}</span></div>
      <div class="tracking-summary-grid"><div><small>Deliver to</small><strong>${order.address}</strong></div><div><small>Payment</small><strong>${order.payment}</strong></div><div><small>Total</small><strong>${money(order.total)}</strong></div></div>
      <div class="tracking-step active"><i class="bi bi-info-circle"></i><span><strong>Current status</strong><small>${order.status}</small></span></div>
    </article>`:'<div class="tracking-empty"><i class="bi bi-search"></i><strong>Order not found</strong><p>Check the order number and try again. Demo orders are stored in this browser.</p></div>';
  };
  const initialOrder=new URLSearchParams(location.search).get('order');
  if(initialOrder){el('trackInput').value=initialOrder;el('trackForm').dispatchEvent(new Event('submit',{cancelable:true}));}
}
function renderAccount(){if(!el('accountOrders'))return;const list=orders();el('accountOrders').innerHTML=list.length?list.map(o=>`<div class="order-row d-flex justify-content-between align-items-center"><div><strong>${o.id}</strong><div class="small text-secondary">${o.date} · ${o.status}</div></div><strong>${money(o.total)}</strong></div>`).join(''):'<p class="text-secondary">No demo orders yet.</p>';el('demoLoginBtn')?.addEventListener('click',()=>toast('Signed in as demo customer.'));}
function renderSuccess(){if(!el('successDetails'))return;const id=localStorage.getItem('bdLastOrder');const o=orders().find(x=>x.id===id);el('successDetails').innerHTML=o?`<div class="order-row text-start"><div class="d-flex justify-content-between"><span>Order number</span><strong>${o.id}</strong></div><div class="d-flex justify-content-between mt-2"><span>Payment</span><strong>${o.payment}</strong></div><div class="d-flex justify-content-between mt-2"><span>Status</span><strong>${o.status}</strong></div><div class="d-flex justify-content-between mt-2"><span>Total</span><strong>${money(o.total)}</strong></div></div>`:'<p>No recent order found.</p>';}


function ensureGlobalCartDrawer(){
  if(!el('cartCanvas')){
    document.body.insertAdjacentHTML('beforeend',`<div class="offcanvas offcanvas-end modern-cart-drawer" tabindex="-1" id="cartCanvas" aria-labelledby="cartCanvasLabel">
      <div class="offcanvas-header border-bottom"><div><span class="cart-drawer-kicker">YOUR BAG</span><h5 class="offcanvas-title mb-0" id="cartCanvasLabel">Shopping cart</h5></div><button class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button></div>
      <div class="offcanvas-body d-flex flex-column p-0"><div id="cartItems" class="flex-grow-1 cart-drawer-items p-3"></div><div class="cart-drawer-footer border-top p-3"><div class="free-delivery-note mb-3"><i class="bi bi-truck"></i><span>Free delivery inside Dhaka over ৳1,500</span></div><div class="d-flex justify-content-between mb-3"><span>Subtotal</span><strong id="cartSubtotal">৳0</strong></div><p class="small text-secondary">Delivery charge is calculated at checkout.</p><a href="checkout.html" class="btn btn-brand w-100 btn-lg">Proceed to checkout</a><button class="btn btn-link text-dark w-100 mt-2" data-bs-dismiss="offcanvas">Continue shopping</button></div></div>
    </div>`);
  }
  if(!document.querySelector('.mobile-cart-fab')){
    document.body.insertAdjacentHTML('beforeend',`<button class="mobile-cart-fab d-lg-none" type="button" aria-label="Open shopping cart"><i class="bi bi-bag"></i><span class="js-cart-count">0</span></button>`);
  }
}
function openCartDrawer(){
  ensureGlobalCartDrawer();
  renderCartCanvas();
  bootstrap.Offcanvas.getOrCreateInstance(el('cartCanvas')).show();
}
function setupGlobalCartTriggers(){
  ensureGlobalCartDrawer();
  document.addEventListener('click',e=>{
    const trigger=e.target.closest('[data-cart-drawer], a[href$="cart.html"], .mobile-cart-fab');
    if(!trigger)return;
    e.preventDefault();
    const openNav=trigger.closest('.navbar-collapse.show');
    if(openNav)bootstrap.Collapse.getOrCreateInstance(openNav).hide();
    openCartDrawer();
  });
  document.querySelectorAll('[data-bs-target="#cartCanvas"]').forEach(btn=>{
    btn.removeAttribute('data-bs-toggle');
    btn.removeAttribute('data-bs-target');
    btn.setAttribute('data-cart-drawer','');
  });
}

function setupHome(){document.querySelectorAll('.category-pill').forEach(btn=>btn.onclick=()=>{document.querySelectorAll('.category-pill').forEach(b=>b.classList.remove('active'));btn.classList.add('active');renderHomeProducts();});el('searchForm')?.addEventListener('submit',e=>{e.preventDefault();renderHomeProducts();el('products').scrollIntoView({behavior:'smooth'});});el('sortSelect')?.addEventListener('change',renderHomeProducts);el('newsletterForm')?.addEventListener('submit',e=>{e.preventDefault();toast('Subscribed! Demo coupon: DEMO200');e.target.reset();});el('loginForm')?.addEventListener('submit',e=>{e.preventDefault();bootstrap.Modal.getInstance(el('loginModal')).hide();toast('Demo login successful');});el('quickTrackForm')?.addEventListener('submit',e=>{e.preventDefault();const value=el('quickTrackInput')?.value.trim();if(!value)return;location.href=`track-order.html?order=${encodeURIComponent(value)}`;});if(el('countdown')){let end=Date.now()+8*3600000;setInterval(()=>{let d=Math.max(0,end-Date.now()),h=Math.floor(d/3600000),m=Math.floor(d%3600000/60000),s=Math.floor(d%60000/1000);el('countdown').textContent=[h,m,s].map(v=>String(v).padStart(2,'0')).join(':');},1000);}renderHomeProducts();renderCartCanvas();renderWishlistCanvas();}
function setupContact(){el('contactForm')?.addEventListener('submit',e=>{e.preventDefault();toast('Demo support request submitted.');e.target.reset();});}
ensureGlobalCartDrawer();setupGlobalCartTriggers();updateBadges();setupHome();setupShop();renderCartPage();renderWishlistPage();setupCheckout();setupTrack();renderAccount();renderSuccess();setupContact();renderCartCanvas();
