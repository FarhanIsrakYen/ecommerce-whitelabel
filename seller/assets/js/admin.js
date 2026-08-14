const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const API_BASE=localStorage.getItem('sellerApiBase')||'http://127.0.0.1:8000';
const token=localStorage.getItem('sellerToken')||localStorage.getItem('userToken')||'';
const money=n=>'Tk '+Number(n||0).toLocaleString('en-BD');
const slug=v=>String(v||'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
const imgFallback='https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80';
let seller=null, dashboard={}, products=[], categories=[], orders=[], customers=[], notifications=[], settings={};
let uploadedLogo='', uploadedBanner='', productUpload='';

const defaults={
  slides:[{id:1,title:'Made for everyday moments',eyebrow:'CURATED STORE',description:'Your storefront hero slide.',button:'Shop now',link:'shop',image:'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=85',active:true}],
  zones:[{id:1,name:'Inside Dhaka',areas:'Dhaka City Corporation areas',charge:80,estimate:'1-2 days',active:true},{id:2,name:'Outside Dhaka',areas:'All other districts',charge:150,estimate:'3-5 days',active:true}],
  coupons:[], media:[], pages:{}, social:[], checkout:{cod:true,tracking:true,freeDelivery:1500}, product_discount:{type:'none',value:0}
};
function normalizeDiscount(d){const type=['percentage','amount'].includes(d?.type)?d.type:'none', value=Math.max(0,Number(d?.value||0));return {type,value:type==='percentage'?Math.min(value,100):value};}
function productDiscount(p){const own=normalizeDiscount({type:p.discount_type,value:p.discount_value});return own.type!=='none'&&own.value>0?own:normalizeDiscount(settings.product_discount);}
function productPricing(p){const discount=productDiscount(p), base=Number((p.basePrice??p.price)||0);let price=base;if(discount.type==='percentage')price=Math.max(0,base-(base*discount.value/100));if(discount.type==='amount')price=Math.max(0,base-discount.value);const compare=price<base?base:Number(p.oldPrice||p.compare_at_price||0);return {price,compareAt:compare>price?compare:null,discount,discountPercent:compare>price?Math.round(((compare-price)/compare)*100):0};}

async function api(path,options={}){
  const res=await fetch(`${API_BASE}${path}`,{...options,headers:{accept:'application/json','content-type':'application/json',authorization:`Bearer ${token}`,...(options.headers||{})}});
  const payload=await res.json().catch(()=>({}));
  if(!res.ok)throw new Error(payload.message||'Request failed.');
  return payload;
}
async function fileData(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(new Error('Could not read image.'));r.readAsDataURL(file);});}
function patchTemplateControls(){
  const profileRow=$('#view-profile .profile-editor .row');
  if(profileRow&&!$('#storeDomain')){
    profileRow.insertAdjacentHTML('afterbegin',`<div class="col-md-6"><label class="form-label">Store domain</label><input class="form-control" id="storeDomain" placeholder="my-store"></div><div class="col-md-6"><label class="form-label">Ecommerce template</label><select class="form-select" id="storeTemplate"><option value="ecom1">Ecom 1</option><option value="ecom2">Ecom 2</option></select></div><div class="col-12"><label class="form-label">Banner image URL</label><input class="form-control" id="storeBannerUrl" placeholder="https://..."></div><div class="col-md-6"><label class="form-label">Logo image URL</label><input class="form-control" id="storeLogoUrl" placeholder="https://..."></div><div class="col-md-6"><label class="form-label">Upload banner</label><input class="form-control" id="bannerUpload" type="file" accept="image/*"></div>`);
  }
  const productImage=$('#productForm input[name="image"]');
  if(productImage&&!$('#productImageUpload'))productImage.closest('.col-12').insertAdjacentHTML('afterend','<div class="col-12"><label class="form-label">Upload product image</label><input class="form-control" id="productImageUpload" type="file" accept="image/*"></div>');
  const categoryImage=$('#categoryForm input[name="image"]');
  if(categoryImage&&!$('#categoryAssetType'))categoryImage.insertAdjacentHTML('beforebegin','<label class="form-label">Asset type</label><select class="form-select mb-2" id="categoryAssetType" name="asset_type"><option value="icon">Bootstrap icon</option><option value="image">Image</option></select>');
  const settingsPane=$('#setting-checkout');
  if(settingsPane&&!$('#globalDiscountType'))settingsPane.insertAdjacentHTML('beforeend',`<hr><h4>All product discount</h4><div class="row g-2 mb-2"><div class="col-md-6"><select class="form-select" id="globalDiscountType"><option value="none">No all-product discount</option><option value="percentage">Discount by percentage</option><option value="amount">Discount by amount</option></select></div><div class="col-md-6"><input class="form-control" id="globalDiscountValue" type="number" min="0" placeholder="Discount value"></div></div><p class="text-secondary small mb-0">Applies to every product unless that product has its own discount.</p>`);
}
function toast(msg,type='success'){
  const box=$('#adminToast'), text=$('#toastText');
  if(!box||!text)return;
  box.className=`toast seller-toast border-0 shadow-lg seller-toast-${type}`;
  text.textContent=msg;
  box.querySelector('i').className=`bi ${type==='danger'?'bi-exclamation-octagon-fill':'bi-check-circle-fill'}`;
  bootstrap.Toast.getOrCreateInstance(box,{delay:3200}).show();
}
function statusLabel(s){return ({pending_confirmation:'New',confirmed_in_progress:'Processing',ready_for_delivery:'Shipped',delivered:'Delivered',cancelled:'Cancelled'})[s]||s;}
function statusValue(label){return ({New:'pending_confirmation',Processing:'confirmed_in_progress',Shipped:'ready_for_delivery',Delivered:'delivered',Cancelled:'cancelled'})[label]||label;}
function statusClass(s){return 'status-'+statusLabel(s).replaceAll(' ','-')}
function productView(p){return {id:p.id,name:p.name,category:p.category_slug||'Uncategorized',basePrice:p.base_price??p.price,price:p.price,oldPrice:p.old_price||p.compare_at_price,discount_type:p.discount_type||'none',discount_value:p.discount_value||0,stock:p.stock,status:p.active?(p.stock>0?'Active':'Out of stock'):'Draft',sku:p.sku||p.slug,updated:new Date(p.updated_at||p.created_at||Date.now()).toLocaleDateString('en-BD'),image:p.image_url||imgFallback,raw:p};}
function orderView(o){
  const items=o.items||[];
  const productSearchText=items.map(i=>[i.product_name,i.name,i.sku,i.product?.name,i.product?.sku].filter(Boolean).join(' ')).join(' ');
  return {id:o.order_number,rawId:o.id,customer:o.customer?.name||'Walk-in',phone:o.customer?.phone||'',date:new Date(o.created_at||Date.now()).toLocaleString('en-BD'),payment:o.payment_status||'unpaid',total:o.total,status:statusLabel(o.status),address:o.customer?.address||o.shipping_address?.address||'',items,productSearchText,raw:o};
}
function previewProductsPayload(){return products.filter(p=>p.status!=='Draft').map(p=>{const pricing=productPricing(p);return {id:p.id,name:p.name,slug:p.raw?.slug,description:p.raw?.description,category:p.category,category_slug:p.category,base_price:p.basePrice,price:pricing.price,oldPrice:pricing.compareAt,old_price:pricing.compareAt,compare_at_price:pricing.compareAt,discount:pricing.discountPercent,discount_type:p.discount_type,discount_value:p.discount_value,stock:p.stock,sku:p.sku,image:p.image,image_url:p.image,rating:4.8,created_at:p.raw?.created_at,active:p.status!=='Draft'}})}
function syncPreviewProductCache(){
  const cached=localStorage.getItem('powerhouseStorePreview');
  if(!cached)return;
  try{
    const preview=JSON.parse(cached);
    if(!preview?.expiresAt||preview.expiresAt<=Date.now()){localStorage.removeItem('powerhouseStorePreview');return;}
    localStorage.setItem('powerhouseStorePreview',JSON.stringify({
      ...preview,
      store:{
        ...(preview.store||{}),
        name:seller.store_name||seller.name||preview.store?.name||'Store',
        domain:seller.domain||preview.store?.domain||'preview',
        template:seller.template||preview.store?.template||'ecom1',
        description:seller.store_description||preview.store?.description||'',
        logo_url:seller.logo_url||preview.store?.logo_url||'',
        banner_url:seller.banner_url||preview.store?.banner_url||'',
        categories:categories.map(c=>({name:c.name,slug:c.slug||slug(c.name),asset_type:c.asset_type||'icon',image_url:c.image_url||c.image||'',icon:c.icon||'bi-tags'})),
        settings:preview.store?.settings||settings
      },
      products:previewProductsPayload()
    }));
  }catch{localStorage.removeItem('powerhouseStorePreview')}
}
function saveContent(){return api('/api/seller/store/content-settings',{method:'PUT',body:JSON.stringify({settings})});}
async function loadAll(){
  if(!token){location.href='/';return;}
  const [dash,prods,ords,custs,notifs,content]=await Promise.all([
    api('/api/seller/dashboard'),api('/api/seller/products'),api('/api/seller/orders?include_delivered=true'),api('/api/seller/customers'),api('/api/seller/notifications'),api('/api/seller/store/content-settings')
  ]);
  dashboard=dash;seller=dash.seller||{};products=prods.map(productView);orders=ords.map(orderView);customers=custs;notifications=notifs.notifications||[];settings={...defaults,...content};
  categories=(seller.categories||[]).map((c,i)=>({id:i+1,status:'Active',...c,icon:c.icon||'bi-tags'}));
  syncPreviewProductCache();
  hydrateProfile();renderEverything();
}
function hydrateProfile(){
  $('#storeName').value=seller.store_name||seller.name||'';
  $('#storeTagline').value=seller.store_description||'';
  $('#storeAbout').value=seller.store_description||'';
  $('#storeDomain').value=seller.domain||'';
  $('#storeTemplate').value=['ecom1','ecom2'].includes(seller.template)?seller.template:'ecom1';
  $('#storeLogoUrl').value=seller.logo_url||'';
  $('#storeBannerUrl').value=seller.banner_url||'';
  const logo=seller.logo_url||imgFallback;
  $('#profileLogoPreview').src=logo;$('#overviewLogo').src=logo;
  if($('#globalDiscountType')){$('#globalDiscountType').value=settings.product_discount?.type||'none';$('#globalDiscountValue').value=settings.product_discount?.value||'';}
  $$('.sidebar-brand strong,.toast-header strong').forEach(x=>x.textContent=seller.store_name||seller.name||'Store');
  $('.sidebar-profile strong').textContent=seller.name||'Seller';
  $('.sidebar-profile small').textContent=seller.email||'Store owner';
}
async function saveProfile(){
  const payload={domain:slug($('#storeDomain').value),template:$('#storeTemplate').value,store_name:$('#storeName').value,store_description:$('#storeAbout').value||$('#storeTagline').value,logo_url:$('#storeLogoUrl').value,banner_url:$('#storeBannerUrl').value,logoImageData:uploadedLogo,bannerImageData:uploadedBanner,categories:categories.map(c=>({name:c.name,slug:c.slug||slug(c.name),asset_type:c.asset_type||'icon',image_url:c.image_url||c.image,icon:c.icon||'bi-tags'}))};
  seller=await api('/api/seller/store',{method:'PUT',body:JSON.stringify(payload)});
  uploadedLogo='';uploadedBanner='';hydrateProfile();toast('Store profile saved');
}
function renderProducts(){
  const q=($('#productSearch')?.value||'').toLowerCase(),cat=$('#productCategoryFilter')?.value||'all',status=$('#productStatusFilter')?.value||'all';
  const list=products.filter(p=>(cat==='all'||p.category===cat)&&(status==='all'||p.status===status)&&(p.name.toLowerCase().includes(q)||String(p.sku||'').toLowerCase().includes(q)));
  $('#productTable').innerHTML=list.map(p=>{const pricing=productPricing(p);return `<tr><td><input type="checkbox"></td><td><div class="product-cell"><img src="${p.image}"><div><strong>${p.name}</strong><small>${p.sku}</small></div></div></td><td>${p.category}</td><td><strong>${money(pricing.price)}</strong>${pricing.compareAt?`<small class="d-block text-decoration-line-through text-secondary">${money(pricing.compareAt)}</small>`:''}</td><td>${p.stock}</td><td><span class="status-pill ${statusClass(p.status)}">${p.status}</span></td><td>${p.updated}</td><td><div class="dropdown"><button class="btn icon-btn" data-bs-toggle="dropdown"><i class="bi bi-three-dots"></i></button><ul class="dropdown-menu dropdown-menu-end"><li><button class="dropdown-item" onclick="editProduct(${p.id})">Edit</button></li><li><button class="dropdown-item" onclick="duplicateProduct(${p.id})">Duplicate</button></li><li><button class="dropdown-item text-danger" onclick="deleteProduct(${p.id})">Delete</button></li></ul></div></td></tr>`}).join('');
  $('#productResultCount').textContent=`Showing ${list.length} of ${products.length} products`;$('#productNavCount').textContent=products.length;$('#metricProductCount').textContent=products.length;
}
function renderCategoryOptions(){const opts=categories.map(c=>`<option value="${c.slug||slug(c.name)}">${c.name}</option>`).join('');$('#productCategorySelect').innerHTML=opts;$('#productCategoryFilter').innerHTML='<option value="all">All categories</option>'+opts}
function renderCategories(){const q=($('#categorySearch')?.value||'').toLowerCase();$('#categoryGrid').innerHTML=categories.filter(c=>c.name.toLowerCase().includes(q)).map(c=>`<div class="category-admin-card"><div class="category-icon">${(c.asset_type==='image'&&(c.image_url||c.image))?`<img src="${c.image_url||c.image}">`:`<i class="bi ${c.icon||'bi-tags'}"></i>`}</div><div class="flex-grow-1"><strong>${c.name}</strong><small>${products.filter(p=>p.category===(c.slug||slug(c.name))).length} products - ${c.status||'Active'}</small></div><div class="dropdown"><button class="btn icon-btn" data-bs-toggle="dropdown"><i class="bi bi-three-dots-vertical"></i></button><ul class="dropdown-menu dropdown-menu-end"><li><button class="dropdown-item" onclick="toggleCategory(${c.id})">${c.status==='Hidden'?'Activate':'Hide'}</button></li><li><button class="dropdown-item text-danger" onclick="deleteCategory(${c.id})">Delete</button></li></ul></div></div>`).join('');renderCategoryOptions()}
function renderOrders(){
  const q=($('#orderSearch')?.value||'').toLowerCase(), active=$('.order-tabs button.active')?.dataset.orderFilter||'all';
  const list=orders.filter(o=>(active==='all'||o.status===active)&&(`${o.id} ${o.customer} ${o.phone} ${o.productSearchText||''}`.toLowerCase().includes(q)));
  $('.order-tabs').innerHTML=['all','New','Processing','Shipped','Delivered','Cancelled'].map(s=>`<button class="${s===active?'active':''}" data-order-filter="${s}">${s==='all'?'All':s} <span>${s==='all'?orders.length:orders.filter(o=>o.status===s).length}</span></button>`).join('');
  $$('.order-tabs button').forEach(b=>b.onclick=()=>{$$('.order-tabs button').forEach(x=>x.classList.remove('active'));b.classList.add('active');renderOrders()});
  $('#orderTable').innerHTML=list.map(o=>`<tr><td><strong>${o.id}</strong></td><td><div><strong>${o.customer}</strong><small class="d-block text-secondary">${o.phone}</small></div></td><td>${o.date}</td><td>${o.payment}</td><td><strong>${money(o.total)}</strong></td><td><select class="form-select form-select-sm" onchange="updateOrderStatus('${o.rawId}',this.value)">${['New','Processing','Shipped','Delivered','Cancelled'].map(s=>`<option ${s===o.status?'selected':''}>${s}</option>`).join('')}</select></td><td><button class="btn icon-btn" onclick="showOrder('${o.rawId}')"><i class="bi bi-eye"></i></button></td></tr>`).join('');
  $('#overviewOrders').innerHTML=orders.slice(0,4).map(o=>`<tr><td><strong>${o.id}</strong></td><td>${o.customer}</td><td>${money(o.total)}</td><td><span class="status-pill ${statusClass(o.status)}">${o.status}</span></td><td><button class="btn icon-btn" onclick="showOrder('${o.rawId}')"><i class="bi bi-chevron-right"></i></button></td></tr>`).join('');
}
function renderTopProducts(){$('#topProducts').innerHTML=products.slice().sort((a,b)=>productPricing(b).price-productPricing(a).price).slice(0,4).map((p,i)=>`<div class="mini-product"><img src="${p.image}"><div><strong>${p.name}</strong><small>${p.stock} in stock - ${money(productPricing(p).price)}</small></div><strong>#${i+1}</strong></div>`).join('')}
function renderCustomers(){const q=($('#customerSearch')?.value||'').toLowerCase();$('#customerTable').innerHTML=customers.filter(c=>(`${c.name}${c.email||''}${c.phone||''}`).toLowerCase().includes(q)).map(c=>`<tr><td><div class="product-cell"><div class="avatar-initial">${c.name.split(' ').map(x=>x[0]).join('').slice(0,2)}</div><div><strong>${c.name}</strong><small>${c.email||'No email'}</small></div></div></td><td>${c.phone||''}</td><td>${c.orders_count||0}</td><td><strong>${money(c.total_spent||0)}</strong></td><td>${c.updated_at?new Date(c.updated_at).toLocaleDateString('en-BD'):'-'}</td><td><button class="btn icon-btn"><i class="bi bi-chevron-right"></i></button></td></tr>`).join('')}
function renderSlides(){$('#sliderList').innerHTML=(settings.slides||[]).map((s,i)=>`<div class="slider-admin-card"><div class="drag"><i class="bi bi-grip-vertical"></i></div><img src="${s.image}" alt="${s.title}"><div><span class="eyebrow">SLIDE ${i+1} - ${s.eyebrow||''}</span><h4>${s.title}</h4><p>${s.description||''}</p><span class="status-pill ${s.active?'status-Active':'status-Draft'} mt-2">${s.active?'Visible':'Hidden'}</span></div><div class="dropdown"><button class="btn icon-btn" data-bs-toggle="dropdown"><i class="bi bi-three-dots-vertical"></i></button><ul class="dropdown-menu dropdown-menu-end"><li><button class="dropdown-item" onclick="toggleSlide(${s.id})">${s.active?'Hide slide':'Show slide'}</button></li><li><button class="dropdown-item text-danger" onclick="deleteSlide(${s.id})">Delete</button></li></ul></div></div>`).join('')}
function renderZones(){$('#deliveryZones').innerHTML=(settings.zones||[]).map(z=>`<div class="zone-card"><div class="zone-icon"><i class="bi bi-geo-alt"></i></div><div><strong>${z.name}</strong><small>${z.areas} - ${z.estimate}</small></div><div class="zone-price"><strong>${money(z.charge)}</strong><small>per order</small></div><div class="dropdown"><button class="btn icon-btn" data-bs-toggle="dropdown"><i class="bi bi-three-dots-vertical"></i></button><ul class="dropdown-menu dropdown-menu-end"><li><button class="dropdown-item text-danger" onclick="deleteZone(${z.id})">Delete</button></li></ul></div></div>`).join('')}
function renderMedia(extra=[]){settings.media=[...(settings.media||[]),...extra];$('#mediaGrid').innerHTML=(settings.media||[]).map(src=>`<div class="media-item"><img src="${src}"><button class="btn btn-sm btn-light position-absolute bottom-0 end-0 m-2" onclick="navigator.clipboard?.writeText('${src}');toast('Image URL copied')"><i class="bi bi-link-45deg"></i></button></div>`).join('')}
function renderCoupons(){$('#couponGrid').innerHTML=(settings.coupons||[]).map(c=>`<div class="col-md-6 col-xl-4"><div class="coupon-card"><div class="d-flex justify-content-between"><span class="status-pill ${c.active?'status-Active':'status-Draft'}">${c.active?'Active':'Paused'}</span><div class="dropdown"><button class="btn icon-btn" data-bs-toggle="dropdown"><i class="bi bi-three-dots"></i></button><ul class="dropdown-menu dropdown-menu-end"><li><button class="dropdown-item" onclick="toggleCoupon('${c.code}')">${c.active?'Pause':'Activate'}</button></li><li><button class="dropdown-item text-danger" onclick="deleteCoupon('${c.code}')">Delete</button></li></ul></div></div><div class="coupon-code mt-3">${c.code}</div><h4>${c.type}</h4><small>Minimum order ${money(c.minimum)}</small></div></div>`).join('')}
function renderSocial(){const socials=settings.social?.length?settings.social:[['Facebook','bi-facebook',''],['Instagram','bi-instagram',''],['WhatsApp','bi-whatsapp',''],['YouTube','bi-youtube',''],['TikTok','bi-tiktok','']].map(x=>({name:x[0],icon:x[1],url:'',active:false}));$('#socialEditor').innerHTML=socials.map(s=>`<div class="social-row"><span class="social-icon"><i class="bi ${s.icon}"></i></span><strong>${s.name}</strong><input class="form-control" value="${s.url||''}" placeholder="Paste profile URL"><input class="form-check-input" type="checkbox" ${s.active?'checked':''}></div>`).join('')}
function renderFaq(){const rows=settings.pages?.faq||[['How long does delivery take?','Inside Dhaka 1-2 days; outside Dhaka 3-5 days.']];$('#faqRows').innerHTML=rows.map(r=>`<div class="faq-row"><input class="form-control" value="${r[0]}"><input class="form-control" value="${r[1]}"><button class="btn icon-btn text-danger" onclick="this.parentElement.remove()"><i class="bi bi-trash"></i></button></div>`).join('')}
function renderMetrics(){const stats=dashboard.stats||{};const cards=$$('#metricCards .metric-card h3');if(cards[0])cards[0].textContent=stats.orders||0;if(cards[1])cards[1].textContent=money(orders.reduce((s,o)=>s+Number(o.total||0),0));if(cards[2])cards[2].textContent=stats.products||products.length;if(cards[3])cards[3].textContent=stats.customers||customers.length;}
function renderNotifications(){$('#notifications .offcanvas-body').innerHTML=notifications.length?notifications.map(n=>`<div><span class="notif-icon"><i class="bi bi-bell"></i></span><p><strong>${n.title}</strong><small>${n.body}</small></p><time>${new Date(n.created_at).toLocaleDateString('en-BD')}</time></div>`).join(''):'<p class="text-secondary">No notifications yet.</p>'}
function renderEverything(){renderMetrics();renderProducts();renderCategories();renderSlides();renderOrders();renderTopProducts();renderZones();renderMedia();renderCustomers();renderCoupons();renderSocial();renderFaq();renderNotifications();}
function switchView(name){$$('.admin-view').forEach(v=>v.classList.remove('active'));$('#view-'+name)?.classList.add('active');$$('.side-nav a').forEach(a=>a.classList.toggle('active',a.dataset.view===name));location.hash=name;window.scrollTo({top:0,behavior:'smooth'});closeSidebar()}
function openSidebar(){$('#sidebar').classList.add('show');$('#sidebarBackdrop').classList.add('show')}
function closeSidebar(){$('#sidebar').classList.remove('show');$('#sidebarBackdrop').classList.remove('show')}
window.deleteProduct=async id=>{await api(`/api/seller/products/${id}`,{method:'DELETE'});toast('Product deleted');await loadAll()};
window.duplicateProduct=async id=>{const p=products.find(x=>x.id===id).raw;await api('/api/seller/products',{method:'POST',body:JSON.stringify({name:p.name+' Copy',slug:slug(p.name+' Copy '+Date.now()),description:p.description,category_slug:p.category_slug,price:p.price,compare_at_price:p.compare_at_price,sku:(p.sku||'SKU')+'-C',stock:p.stock,image_url:p.image_url,active:false})});toast('Product duplicated');await loadAll()};
window.editProduct=id=>toast('Use delete/duplicate or create a revised product for now.','info');
window.toggleCategory=async id=>{const c=categories.find(x=>x.id===id);c.status=c.status==='Hidden'?'Active':'Hidden';await saveProfile();renderCategories();toast('Category updated')};
window.deleteCategory=async id=>{categories=categories.filter(c=>c.id!==id);await saveProfile();renderCategories();toast('Category deleted')};
window.toggleSlide=async id=>{settings.slides.find(s=>s.id===id).active=!settings.slides.find(s=>s.id===id).active;await saveContent();renderSlides();toast('Slide updated')};
window.deleteSlide=async id=>{settings.slides=settings.slides.filter(s=>s.id!==id);await saveContent();renderSlides();toast('Slide deleted')};
window.deleteZone=async id=>{settings.zones=settings.zones.filter(z=>z.id!==id);await saveContent();renderZones();toast('Delivery zone deleted')};
window.toggleCoupon=async code=>{const c=settings.coupons.find(x=>x.code===code);c.active=!c.active;await saveContent();renderCoupons();toast('Coupon updated')};
window.deleteCoupon=async code=>{settings.coupons=settings.coupons.filter(c=>c.code!==code);await saveContent();renderCoupons();toast('Coupon deleted')};
window.updateOrderStatus=async(id,label)=>{const o=orders.find(x=>String(x.rawId)===String(id));await api(`/api/seller/orders/${id}`,{method:'PUT',body:JSON.stringify({status:statusValue(label),payment_status:o.raw.payment_status||'unpaid',notes:o.raw.notes||''})});toast('Order updated');await loadAll()};
window.showOrder=id=>{const o=orders.find(x=>String(x.rawId)===String(id));$('#orderModalTitle').textContent=o.id;$('#orderModalBody').innerHTML=`<div class="order-detail-grid"><div class="order-info-box"><small>Customer</small><strong>${o.customer}</strong><div>${o.phone}</div></div><div class="order-info-box"><small>Delivery address</small><strong>${o.address}</strong><div>${o.status}</div></div><div class="order-info-box"><small>Payment</small><strong>${o.payment}</strong></div><div class="order-info-box"><small>Order total</small><strong>${money(o.total)}</strong></div></div><div class="order-items"><h6>Items</h6>${o.items.map(i=>`<div class="order-item"><div><strong>${i.product_name}</strong><small class="d-block text-secondary">Quantity: ${i.quantity}</small></div></div>`).join('')}</div>`;bootstrap.Modal.getOrCreateInstance($('#orderModal')).show()};
function bindEvents(){
  $$('[data-view]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();switchView(a.dataset.view)}));$$('[data-jump]').forEach(b=>b.addEventListener('click',()=>switchView(b.dataset.jump)));$('#openSidebar').onclick=openSidebar;$('#closeSidebar').onclick=closeSidebar;$('#sidebarBackdrop').onclick=closeSidebar;
  $('#saveProfile').onclick=()=>saveProfile().catch(e=>toast(e.message,'danger'));
  $('#previewBtn').onclick=()=>{
    const template=$('#storeTemplate')?.value||seller.template||'ecom1';
    const domain=slug($('#storeDomain')?.value||seller.domain||'preview');
    const base=template==='ecom2'?'/?templatePreview=ecom2':'/?templatePreview=ecom1';
    localStorage.setItem('powerhouseStorePreview',JSON.stringify({
      expiresAt:Date.now()+30*60*1000,
      store:{
        name:$('#storeName')?.value||seller.store_name||seller.name||'Store',
        domain,
        template,
        description:$('#storeAbout')?.value||$('#storeTagline')?.value||seller.store_description||'',
        logo_url:uploadedLogo||$('#storeLogoUrl')?.value||seller.logo_url||'',
        banner_url:uploadedBanner||$('#storeBannerUrl')?.value||seller.banner_url||'',
        categories:categories.map(c=>({name:c.name,slug:c.slug||slug(c.name),asset_type:c.asset_type||'icon',image_url:c.image_url||c.image||'',icon:c.icon||'bi-tags'}))
      },
      products:previewProductsPayload()
    }));
    window.open(`${base}&preview=1&store=${domain}`,'_blank','noopener,noreferrer');
  };
  $('#logoUpload').onchange=async e=>{const f=e.target.files[0];if(f){uploadedLogo=await fileData(f);$('#profileLogoPreview').src=uploadedLogo;$('#overviewLogo').src=uploadedLogo}};
  $('#bannerUpload').onchange=async e=>{const f=e.target.files[0];if(f)uploadedBanner=await fileData(f)};
  $('#productImageUpload').onchange=async e=>{const f=e.target.files[0];productUpload=f?await fileData(f):''};
  $('#productForm').onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));await api('/api/seller/products',{method:'POST',body:JSON.stringify({name:d.name,slug:slug(d.name),description:d.description,category_slug:d.category,price:+d.price,compare_at_price:+d.oldPrice||null,discount_type:d.discount_type||'none',discount_value:+d.discount_value||0,sku:d.sku,stock:+d.stock,image_url:productUpload?'':d.image,imageData:productUpload||null,imageName:'product.png',active:d.status==='Active'})});productUpload='';bootstrap.Modal.getInstance($('#productModal')).hide();e.target.reset();toast('Product saved');await loadAll()};
  $('#categoryForm').onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));categories.push({id:Date.now(),name:d.name,slug:slug(d.name),asset_type:d.asset_type||'icon',icon:d.icon||'bi-tags',image_url:d.image||null,status:'Active'});await saveProfile();bootstrap.Modal.getInstance($('#categoryModal')).hide();e.target.reset();renderCategories();toast('Category saved')};
  $('#sliderForm').onsubmit=async e=>{e.preventDefault();settings.slides.unshift({id:Date.now(),...Object.fromEntries(new FormData(e.target)),active:true});await saveContent();bootstrap.Modal.getInstance($('#sliderModal')).hide();e.target.reset();renderSlides();toast('Hero slide saved')};
  $('#zoneForm').onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));settings.zones.push({id:Date.now(),name:d.name,areas:d.areas,charge:+d.charge,estimate:d.estimate,active:true});await saveContent();bootstrap.Modal.getInstance($('#zoneModal')).hide();e.target.reset();renderZones();toast('Delivery zone saved')};
  $('#couponForm').onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));settings.coupons.push({code:d.code.toUpperCase(),type:d.type==='Percentage'?`${d.value}% off`:`${money(d.value)} off`,minimum:+d.minimum,limit:+d.limit,used:0,active:true});await saveContent();bootstrap.Modal.getInstance($('#couponModal')).hide();e.target.reset();renderCoupons();toast('Coupon saved')};
  $('#mediaUpload').onchange=async e=>{const files=[...e.target.files];const urls=await Promise.all(files.map(fileData));renderMedia(urls);await saveContent();toast('Media uploaded')};
  $('#saveSocial').onclick=async()=>{settings.social=$$('#socialEditor .social-row').map(r=>({name:r.querySelector('strong').textContent,icon:r.querySelector('i').className.replace('bi ','').trim(),url:r.querySelector('input.form-control').value,active:r.querySelector('input[type="checkbox"]').checked}));await saveContent();toast('Social links saved')};
  $('#saveContent').onclick=async()=>{settings.pages={faq:$$('#faqRows .faq-row').map(r=>[r.children[0].value,r.children[1].value])};await saveContent();toast('Content saved')};
  $('#saveSettings').onclick=async()=>{settings.checkout={cod:$('#cod').checked,tracking:$('#tracking').checked,freeDelivery:Number($('#view-delivery .input-group input').value||0)};settings.product_discount=normalizeDiscount({type:$('#globalDiscountType')?.value||'none',value:$('#globalDiscountValue')?.value||0});await saveContent();renderProducts();renderTopProducts();toast('Settings saved')};
  $('#addFaq').onclick=()=>$('#faqRows').insertAdjacentHTML('beforeend','<div class="faq-row"><input class="form-control" placeholder="Question"><input class="form-control" placeholder="Answer"><button class="btn icon-btn text-danger" onclick="this.parentElement.remove()"><i class="bi bi-trash"></i></button></div>');
  ['productSearch','productCategoryFilter','productStatusFilter'].forEach(id=>$('#'+id).addEventListener(id==='productSearch'?'input':'change',renderProducts));$('#categorySearch').addEventListener('input',renderCategories);$('#orderSearch').addEventListener('input',renderOrders);$('#customerSearch').addEventListener('input',renderCustomers);
  $$('.settings-nav button').forEach(b=>b.onclick=()=>{$$('.settings-nav button').forEach(x=>x.classList.remove('active'));$$('.setting-pane').forEach(x=>x.classList.remove('active'));b.classList.add('active');$('#setting-'+b.dataset.settings).classList.add('active')});
  $('#globalSearch').addEventListener('keydown',e=>{if(e.key==='Enter'){const q=e.target.value.toLowerCase();if(q.includes('order'))switchView('orders');else if(q.includes('slider')||q.includes('hero'))switchView('sliders');else if(q.includes('category'))switchView('categories');else if(q.includes('footer')||q.includes('page'))switchView('pages');else switchView('products')}});
  $$('.dropdown-item').forEach(b=>{if(b.textContent.trim()==='Sign out')b.onclick=()=>{localStorage.removeItem('sellerToken');localStorage.removeItem('userToken');location.href='/'}});
}
patchTemplateControls();bindEvents();loadAll().then(()=>{const initial=location.hash.slice(1);if(initial&&$('#view-'+initial))switchView(initial);toast('Seller dashboard loaded','info')}).catch(e=>toast(e.message,'danger'));
