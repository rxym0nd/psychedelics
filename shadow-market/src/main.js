import './style.css'

const PRODUCTS = [
  {
    id: 'P-001',
    name: 'Aether Dust',
    description: 'High-purity crystalline residue. Highly reactive.',
    basePrice: 1200, // per gram in KES
    category: 'STIMULANTS',
    stock: 'HIGH',
    image: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=300&auto=format&fit=crop'
  },
  {
    id: 'P-002',
    name: 'Neon Shards',
    description: 'Bioluminescent organic compound. Handle with lead gloves.',
    basePrice: 850,
    category: 'SYNTHETICS',
    stock: 'LOW',
    image: 'https://images.unsplash.com/photo-1614728263952-84ea206f99b6?q=80&w=300&auto=format&fit=crop'
  },
  {
    id: 'P-003',
    name: 'Void Resin',
    description: 'Dense, light-absorbing viscous liquid. Origin: Unknown.',
    basePrice: 2100,
    category: 'PSYCHEDELICS',
    stock: 'DEPLETED',
    image: 'https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?q=80&w=300&auto=format&fit=crop'
  },
  {
    id: 'P-004',
    name: 'Cobalt Dream',
    description: 'Synthesized neural-enhancer. Prolonged use causes synesthesia.',
    basePrice: 3500,
    category: 'PSYCHEDELICS',
    stock: 'HIGH',
    image: 'https://images.unsplash.com/photo-1574169208507-84376144848b?q=80&w=300&auto=format&fit=crop'
  }
];

let cart = [];
let uptimeSeconds = 0;
let currentCategory = 'ALL';

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  playBootSequence();
  renderProducts();
  startUptime();
  setupEventListeners();
});

function playBootSequence() {
  const bootScreen = document.getElementById('boot-sequence');
  const bootText = document.getElementById('boot-text');
  if (!bootScreen || !bootText) return;

  const lines = [
    "Establishing secure VPN tunnel...",
    "Bypassing proxy nodes [OK]",
    "Decrypting catalog keys...",
    "ACCESS GRANTED."
  ];

  let currentLine = 0;
  
  const interval = setInterval(() => {
    if (currentLine < lines.length) {
      bootText.innerHTML += lines[currentLine] + "<br/>";
      currentLine++;
    } else {
      clearInterval(interval);
      setTimeout(() => {
        bootScreen.style.opacity = '0';
        setTimeout(() => {
          bootScreen.style.display = 'none';
          addLog('System initialization complete.');
          addLog('Inventory database synced.');
          startSessionTimer(); // start timer only after boot
        }, 500);
      }, 500);
    }
  }, 600);
}

function startSessionTimer() {
  const timerEl = document.getElementById('session-timer');
  if (!timerEl) return;
  
  let timeLeft = 15 * 60; // 15 minutes
  
  const timerInterval = setInterval(() => {
    timeLeft--;
    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      alert("SESSION EXPIRED. CONNECTION DROPPED.");
      location.reload();
      return;
    }
    
    const m = Math.floor(timeLeft / 60).toString().padStart(2, '0');
    const s = (timeLeft % 60).toString().padStart(2, '0');
    timerEl.textContent = `${m}:${s}`;
    
    if (timeLeft < 60) {
      timerEl.style.color = "red";
      timerEl.classList.add('blinking-dot');
    }
  }, 1000);
}

function renderProducts() {
  const grid = document.getElementById('product-grid');
  if (!grid) return;
  
  const filteredProducts = currentCategory === 'ALL' 
    ? PRODUCTS 
    : PRODUCTS.filter(p => p.category === currentCategory);

  grid.innerHTML = filteredProducts.map(product => {
    let scarcityHtml = '';
    let disabledAttr = '';
    
    if (product.stock === 'LOW') {
      scarcityHtml = '<div class="scarcity-tag scarcity-low">[LOW YIELD]</div>';
    } else if (product.stock === 'DEPLETED') {
      scarcityHtml = '<div class="scarcity-tag scarcity-depleted">[DEPLETED]</div>';
      disabledAttr = 'disabled';
    }

    return `
      <article class="product-card" data-id="${product.id}">
        <div class="product-image">
          <img src="${product.image}" alt="${product.name}">
        </div>
        <h2 class="product-title">${product.name}</h2>
        <p class="product-desc">${product.description}</p>
        ${scarcityHtml}
        
        <div class="gram-selector">
          <span class="selector-label">Select Quantity (Grams)</span>
          <div class="gram-buttons" data-product-id="${product.id}">
            <button class="gram-btn active" data-grams="1" ${disabledAttr}>1g</button>
            <button class="gram-btn" data-grams="3.5" ${disabledAttr}>3.5g</button>
            <button class="gram-btn" data-grams="7" ${disabledAttr}>7g</button>
          </div>
        </div>

        <div style="margin-top: 10px; font-size: 0.9rem; color: var(--primary);">
          Price: <span class="price-display" data-product-id="${product.id}">${product.basePrice}</span> KES
        </div>
        
        <button class="buy-btn add-to-cart" data-product-id="${product.id}" ${disabledAttr}>
          ${product.stock === 'DEPLETED' ? 'DEPLETED' : 'Initialize Order'}
        </button>
      </article>
    `;
  }).join('');

  // Re-attach event listeners for gram buttons
  document.querySelectorAll('.gram-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const parent = e.target.closest('.gram-buttons');
      parent.querySelectorAll('.gram-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      
      const productId = parent.dataset.productId;
      const product = PRODUCTS.find(p => p.id === productId);
      const grams = parseFloat(e.target.dataset.grams);
      const newPrice = product.basePrice * grams;
      
      const priceDisplay = document.querySelector(`.price-display[data-product-id="${productId}"]`);
      if (priceDisplay) {
        priceDisplay.textContent = newPrice;
      }
    });
  });

  // Re-attach event listeners for add-to-cart
  document.querySelectorAll('.add-to-cart').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const productId = e.target.dataset.productId;
      const card = e.target.closest('.product-card');
      const grams = parseFloat(card.querySelector('.gram-btn.active').dataset.grams);
      const product = PRODUCTS.find(p => p.id === productId);
      
      addToCart(product, grams);
    });
  });
}

function addToCart(product, grams) {
  const item = {
    ...product,
    grams,
    total: product.basePrice * grams,
    timestamp: new Date().toLocaleTimeString()
  };
  
  cart.push(item);
  updateCartUI();
  addLog(`Item added to queue: ${product.name} [${grams}g]`);
  showToast(`${product.name} [${grams}g] ADDED TO QUEUE`);
}

function updateCartUI() {
  const container = document.getElementById('cart-container');
  const checkoutBtn = document.getElementById('checkout-trigger');
  
  if (cart.length === 0) {
    container.innerHTML = '<div class="feed-item" style="color: var(--text-dim); text-align: center; margin-top: 20px;">Cart empty.</div>';
    checkoutBtn.disabled = true;
    return;
  }

  container.innerHTML = cart.map((item, index) => `
    <div class="feed-item" style="border-left-color: var(--primary);">
      <div style="display: flex; justify-content: space-between;">
        <span style="color: var(--text-main);">${item.name}</span>
        <span style="color: var(--error); cursor: pointer;" class="remove-item" data-index="${index}">×</span>
      </div>
      <div style="font-size: 0.7rem; margin-top: 4px;">
        ${item.grams}g @ ${item.basePrice}/g = <span style="color: var(--primary);">${item.total.toFixed(2)} KES</span>
      </div>
    </div>
  `).join('');

  checkoutBtn.disabled = false;
  
  updateCheckoutTotals();

  // Attach remove listeners
  document.querySelectorAll('.remove-item').forEach(btn => {
    btn.onclick = (e) => {
      const index = parseInt(e.target.dataset.index);
      const removed = cart.splice(index, 1)[0];
      updateCartUI();
      addLog(`Item removed: ${removed.name}`);
      showToast(`${removed.name} REMOVED`);
    };
  });
}

function updateCheckoutTotals() {
  const subtotal = cart.reduce((sum, item) => sum + item.total, 0);
  
  const zoneSelect = document.getElementById('delivery-zone');
  const selectedOption = zoneSelect.options[zoneSelect.selectedIndex];
  const deliveryFee = parseFloat(selectedOption.dataset.fee);
  const eta = selectedOption.dataset.eta;
  
  const total = subtotal + deliveryFee;

  const subtotalEl = document.getElementById('modal-subtotal');
  const feeEl = document.getElementById('modal-delivery-fee');
  const totalEl = document.getElementById('modal-total');
  const etaEl = document.getElementById('modal-eta');

  if (subtotalEl) subtotalEl.textContent = `${subtotal.toFixed(2)} KES`;
  if (feeEl) feeEl.textContent = `${deliveryFee.toFixed(2)} KES`;
  if (totalEl) totalEl.textContent = `${total.toFixed(2)} KES`;
  if (etaEl) etaEl.textContent = eta;
  
  return total;
}

function setupEventListeners() {
  const modal = document.getElementById('modal-overlay');
  const checkoutTrigger = document.getElementById('checkout-trigger');
  const closeModal = document.getElementById('close-modal');
  const confirmPayment = document.getElementById('confirm-payment');
  const deliveryZone = document.getElementById('delivery-zone');
  const encryptBtn = document.getElementById('encrypt-btn');
  const courierNotes = document.getElementById('courier-notes');

  // Category Filtering
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      currentCategory = e.target.dataset.category;
      renderProducts();
      addLog(`Catalog filtered: ${currentCategory}`);
    });
  });

  // PGP Encryption Simulation
  if (encryptBtn && courierNotes) {
    encryptBtn.addEventListener('click', () => {
      const rawText = courierNotes.value.trim();
      if (!rawText) return;

      encryptBtn.disabled = true;
      encryptBtn.textContent = 'Encrypting...';
      
      let scrambleInterval = setInterval(() => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()';
        let scrambled = '';
        for (let i = 0; i < 50; i++) {
          scrambled += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        courierNotes.value = scrambled;
      }, 50);

      setTimeout(() => {
        clearInterval(scrambleInterval);
        const pgpBlock = `-----BEGIN PGP MESSAGE-----\nVersion: GnuPG v1\n\n${btoa(rawText + Math.random()).substring(0, 50)}\n${btoa(Math.random()).substring(0, 50)}\n=${btoa("checksum").substring(0, 4)}\n-----END PGP MESSAGE-----`;
        
        const blockEl = document.createElement('div');
        blockEl.className = 'pgp-block';
        blockEl.textContent = pgpBlock;
        
        courierNotes.style.display = 'none';
        courierNotes.parentNode.insertBefore(blockEl, encryptBtn);
        
        encryptBtn.style.display = 'none';
        confirmPayment.disabled = false;
        confirmPayment.textContent = 'Confirm Transaction';
        addLog('Courier notes encrypted via PGP.');
        
        // Store encrypted note to send to backend
        courierNotes.dataset.encrypted = pgpBlock;
      }, 1500);
    });
  }

  // Update totals when zone changes
  if (deliveryZone) {
    deliveryZone.addEventListener('change', updateCheckoutTotals);
  }

  checkoutTrigger.addEventListener('click', () => {
    modal.style.display = 'flex';
    addLog('Order execution sequence initiated.');
  });

  closeModal.addEventListener('click', () => {
    modal.style.display = 'none';
    addLog('Order execution aborted by user.');
  });

  confirmPayment.addEventListener('click', async () => {
    const phone = document.getElementById('phone-number').value.trim();
    const phoneRegex = /^254[17]\d{8}$/;
    
    if (!phoneRegex.test(phone)) {
      showToast('INVALID PHONE NUMBER. FORMAT: 254XXXXXXXXX', 'error');
      addLog('ERR: Invalid phone number syntax blocked.');
      return;
    }

    addLog(`Initiating STK Push for ${phone}...`);
    confirmPayment.disabled = true;
    confirmPayment.innerHTML = '<span class="spinner"></span> CONNECTING...';

    const amount = updateCheckoutTotals();

    try {
      const zoneSelect = document.getElementById('delivery-zone');
      const area = zoneSelect.options[zoneSelect.selectedIndex].text;

      const response = await fetch('http://localhost:3000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, amount, area })
      });

      const data = await response.json();

      if (data.error) throw new Error(data.error);
      if (data.ResponseCode !== "0") throw new Error(data.errorMessage || 'Daraja rejected request');

      addLog('STK Push Request Received by Safaricom.');
      showToast('STK PUSH INITIATED. CHECK YOUR PHONE.');
      
      const checkoutRequestId = data.CheckoutRequestID;
      
      // Start long polling for transaction status
      const pollInterval = setInterval(async () => {
        try {
          const statusRes = await fetch(`http://localhost:3000/api/checkout/status/${checkoutRequestId}`);
          const statusData = await statusRes.json();
          
          if (statusData.status === 'SUCCESS') {
            clearInterval(pollInterval);
            addLog(`Payment Authorized. Receipt: ${statusData.receipt}`);
            if (statusData.deadDrop) {
               addLog(`DEAD DROP COORDS: ${statusData.deadDrop}`);
               showToast(`DISPATCHING. COORDS GENERATED.`);
            } else {
               addLog('Order finalized. Dispatch sequence starting.');
               showToast('PAYMENT AUTHORIZED. DISPATCHING.');
            }
            cart = [];
            updateCartUI();
            modal.style.display = 'none';
            confirmPayment.disabled = false;
            confirmPayment.textContent = 'Confirm Transaction';
          } else if (statusData.status === 'FAILED') {
            clearInterval(pollInterval);
            addLog(`Payment Failed: ${statusData.reason}`);
            showToast('PAYMENT FAILED OR CANCELLED', 'error');
            confirmPayment.disabled = false;
            confirmPayment.textContent = 'Confirm Transaction';
          }
          // If PENDING, just wait...
        } catch (pollErr) {
          console.error('Polling error:', pollErr);
        }
      }, 2000); // Poll every 2 seconds

    } catch (err) {
      addLog(`ERR: ${err.message}`);
      showToast('FAILED TO INITIATE PAYMENT', 'error');
      confirmPayment.disabled = false;
      confirmPayment.textContent = 'Confirm Transaction';
    }
  });
}

function addLog(message) {
  const container = document.getElementById('session-logs');
  if (!container) return;
  const time = new Date().toLocaleTimeString('en-GB', { hour12: false });
  const log = document.createElement('div');
  log.className = 'feed-item';
  log.innerHTML = `<span class="feed-time">[${time}]</span> ${message}`;
  container.prepend(log);
}

function startUptime() {
  setInterval(() => {
    uptimeSeconds++;
    const h = Math.floor(uptimeSeconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((uptimeSeconds % 3600) / 60).toString().padStart(2, '0');
    const s = (uptimeSeconds % 60).toString().padStart(2, '0');
    const uptimeEl = document.getElementById('uptime');
    if (uptimeEl) uptimeEl.textContent = `${h}:${m}:${s}`;
  }, 1000);
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;

  container.appendChild(toast);

  // Trigger reflow for animation
  void toast.offsetWidth;
  toast.classList.add('show');

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3000);
}
