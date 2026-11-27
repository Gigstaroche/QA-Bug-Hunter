/**
 * QA Bug Hunter & Visual Assistant Pro v2.0.0
 * The Autonomous QA Co-Pilot for uTest & Digivante
 * 
 * Features:
 * - 🌐 Dual Platform Profile Switcher (uTest ◄► Digivante)
 * - 🎯 Strict uTest Compliance (Rules 3.1, 3.4, 3.6, 6, 12.1, 12.2)
 * - 🛡️ Strict Digivante Compliance (Page > Area > Desc, Severity Clamping, Video Checklist)
 * - ⚡ Active 1-Click Probes (Decimal 0.5, Negative -1, Stock 9999, Rapid 10x Race Test)
 * - 📖 Contextual High-Yield Test Playbook (PDP, PLP, Cart, Checkout, Profile)
 * - 🔍 Auto Price-Sorting Auditor (Detects numerical/alphabetical sorting violations)
 * - 📊 Auto Price-Filter Boundary Auditor (Catches products leaking outside filter range)
 * - 🔤 UTF-8 Encoding & Database Leak Detector (dÃ©cor, youâ€™ll, _x000D_, raw HTML)
 * - 🛒 Cart Financial & Subscription Auditor
 * - 🖼️ Broken Image & "No image found" Fallback Detector
 * - 🔄 Real-time Refresh & SPA Navigation Auto-Rescan
 */

(function () {
  if (window.__qaBugHunterLoaded) return;
  window.__qaBugHunterLoaded = true;

  const PLATFORMS = {
    utest: {
      id: 'utest',
      name: 'uTest',
      icon: '🌐',
      formatTitle: (device, page, area, title) => `${device} - ${area} - ${cleanUtestText(title)}`,
      clampSeverity: (sev) => sev,
      guidelines: {
        titleRule: 'Rules 3.1, 3.4, 3.6: [OS] - [Area] - [Description], strictly NO quotes, <85 chars',
        stepsRule: 'Rule 6: Step 1 starts with base URL, sequential, reproducible',
        attachmentRule: 'Rules 12.1 & 12.2: Full desktop (URL bar + taskbar with clock) + neat red rectangle'
      }
    },
    digivante: {
      id: 'digivante',
      name: 'Digivante',
      icon: '🛡️',
      formatTitle: (device, page, area, title) => `${page} > ${area} > ${cleanUtestText(title)}`,
      clampSeverity: (sev) => (sev === 'Critical' || sev === 'Highest' ? 'High' : (sev === 'Lowest' ? 'Medium' : sev)),
      guidelines: {
        titleRule: 'Page affected > Area affected > Description',
        stepsRule: 'Step-by-step reproduction with URL in scope',
        attachmentRule: 'Desktop date & time mandatory. Functional High REQUIRES video evidence!'
      }
    }
  };

  const state = {
    platform: 'utest', // 'utest' | 'digivante'
    currentTab: 'bugs', // 'bugs' | 'playbook'
    playbookFilter: 'current', // 'current' | 'all' | 'pdp' | 'plp' | 'cart' | 'home'
    isDrawerOpen: false,
    isGhostMode: false,
    isCollapsed: false,
    drawerPos: null, // { left: number, top: number }
    badgePos: null, // { left: number, top: number }
    bugs: [],
    isOOS: false,
    oosReason: '',
    settings: {
      checkMath: true,
      checkContent: true,
      checkMedia: true,
      checkLinks: true,
      checkSorting: true,
      checkEncoding: true,
      probesEnabled: true,
      oosShield: true
    }
  };

  function getDeviceInfo() {
    const ua = navigator.userAgent;
    let os = 'Windows 11 Pro';
    if (ua.includes('Macintosh')) os = 'macOS';
    if (ua.includes('Android')) os = 'Android';
    if (ua.includes('iPhone')) os = 'iOS';
    return os;
  }

  // -------------------------------------------------------------
  // 🛡️ Out-of-Scope (OOS) Shield
  // -------------------------------------------------------------
  const GENERAL_OOS_RULES = [
    { regex: /contact|customer-service-contact|send-message|call-us|email-us/i, label: 'Contact Us / Customer Service (Excluded / OOS)' },
    { regex: /careers|jobs|recruitment|work-with-us/i, label: 'Careers & Recruitment (External / OOS)' },
    { regex: /about-group|corporate|investor|press-release|clarinsgroup/i, label: 'Corporate / Partner Site (External / OOS)' },
    { regex: /terms-of-use|privacy-policy|legal|cookie-policy/i, label: 'Legal & Privacy Policies (Excluded / OOS)' }
  ];

  const DIGIVANTE_STRICT_OOS = [
    { regex: /footer|\/blogs\/|\/articles\/|terms|privacy|contact-us|chat|support/i, label: 'Footer, Blogs, Articles & Chat (Strictly Out of Scope on Digivante)' }
  ];

  function evaluateOOS() {
    const url = window.location.href.toLowerCase();
    const path = window.location.pathname.toLowerCase();

    const rules = state.platform === 'digivante' 
      ? [...GENERAL_OOS_RULES, ...DIGIVANTE_STRICT_OOS] 
      : GENERAL_OOS_RULES;

    for (const rule of rules) {
      if (rule.regex.test(url) || rule.regex.test(path)) {
        state.isOOS = true;
        state.oosReason = rule.label;
        return;
      }
    }
    state.isOOS = false;
    state.oosReason = '';
  }

  evaluateOOS();

  function getPageArea() {
    const path = window.location.pathname.toLowerCase();
    const title = document.title || '';
    if (path.includes('find-bugs') || title.includes('Find Bugs')) return 'Store Catalog';
    if (path.includes('cart') || path.includes('bag') || path.includes('basket')) return 'Cart & Checkout';
    if (path.includes('checkout')) return 'Checkout Page';
    if (path.includes('reward')) return 'Rewards Page';
    if (path.includes('spa')) return 'Spa Services';
    if (path.includes('account') || path.includes('profile') || path.includes('login') || path.includes('register') || path.includes('sign-in')) return 'Account Management';
    if (path.includes('product') || path.includes('/p/') || document.querySelector('.product-detail, .pdp-main, #product-detail, [data-testid*="pdp" i]')) return 'Product Details Page';
    if (path.includes('collection') || path.includes('category') || path.includes('search') || path.includes('/c/') || path.includes('/l/')) return 'Collection Page';
    if (path.length <= 1) return 'Homepage';
    return 'Store Page';
  }

  const BASE_URL = window.location.origin;
  const CURRENT_URL = window.location.href;
  const OS_NAME = getDeviceInfo();
  const PAGE_AREA = getPageArea();

  const TRACKING_DOMAINS = [
    'bat.bing.com',
    'bing.com',
    'google-analytics.com',
    'googletagmanager.com',
    'doubleclick.net',
    'facebook.com',
    'facebook.net'
  ];

  // Helper to sanitize strings strictly per Rule 3.4 (No quotes, no apostrophes)
  function cleanUtestText(str) {
    if (!str) return '';
    return str
      .replace(/['"“”‘’]/g, '') // Strip quotes
      .replace(/[<>]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function getNearbyName(el) {
    if (!el) return '';
    const card = el.closest('[class*="product"], [class*="card"], [class*="item"], [class*="tile"], article, li, div') || el.parentElement;
    if (card) {
      const titleEl = card.querySelector('h1, h2, h3, h4, [class*="name"], [class*="title"], [class*="heading"]');
      if (titleEl && titleEl.innerText.trim()) {
        return cleanUtestText(titleEl.innerText.split('\n')[0].substring(0, 40));
      }
      const lines = card.innerText.split('\n').map(l => cleanUtestText(l)).filter(l => l.length > 2 && !l.includes('$') && !l.includes('£'));
      if (lines.length > 0) return lines[0].substring(0, 40);
    }
    return '';
  }

  // -------------------------------------------------------------
  // 1. Crash Listener
  // -------------------------------------------------------------
  window.addEventListener('error', (event) => {
    const file = event.filename || '';
    if (TRACKING_DOMAINS.some((d) => file.includes(d))) return;

    addBug({
      type: 'Crash',
      area: PAGE_AREA,
      title: 'JavaScript runtime error occurs on page interaction',
      steps: [
        `Open Google Chrome on Windows 11 and navigate to: ${BASE_URL}/`,
        `In the URL address bar, navigate to: ${CURRENT_URL}`,
        `Interact with page elements or click buttons`,
        `Observe the browser response`
      ],
      expected: 'Page scripts should execute smoothly without unhandled exceptions.',
      actual: `JavaScript runtime exception occurred at ${cleanUtestText(file)} line ${event.lineno || 0}.`,
      element: null,
      severity: 'Critical'
    });
  });

  // -------------------------------------------------------------
  // 2. Media & Broken Images
  // -------------------------------------------------------------
  function checkMediaBugs() {
    document.querySelectorAll('img').forEach((img) => {
      if (img.closest('#qa-bug-hunter-root')) return;

      const src = (img.currentSrc || img.src || '').toLowerCase();
      const alt = (img.alt || '').toLowerCase();

      if (TRACKING_DOMAINS.some((d) => src.includes(d))) return;

      const hasLazyAttr = img.getAttribute('data-src') || img.getAttribute('data-lazy') || img.classList.contains('lazyload') || img.getAttribute('loading') === 'lazy';
      const isRootUrl = src === BASE_URL.toLowerCase() || src === (BASE_URL + '/').toLowerCase() || src === '';

      if (isRootUrl || (hasLazyAttr && !img.complete)) return;

      const rect = img.getBoundingClientRect();
      const style = window.getComputedStyle(img);
      const isHidden =
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        style.opacity === '0' ||
        (img.offsetWidth <= 8 && img.offsetHeight <= 8) ||
        (rect.width <= 8 && rect.height <= 8);

      if (isHidden) return;

      if (src.includes('no-image') || src.includes('noimage') || src.includes('placeholder') || alt.includes('no image')) {
        const rawName = getNearbyName(img) || 'Product';
        const name = cleanUtestText(rawName);
        addBug({
          type: 'Visual',
          area: PAGE_AREA,
          title: `No image found placeholder displayed on ${name} product card`,
          steps: [
            `Open Google Chrome on Windows 11 and navigate to: ${BASE_URL}/`,
            `In the URL address bar, navigate to: ${CURRENT_URL}`,
            `Scroll down to locate the product card for ${name}`,
            `Observe the product image area`
          ],
          expected: `The product card for ${name} should display a valid product photograph.`,
          actual: `The product card displays a placeholder graphic with text No image found instead of the product photo.`,
          element: img,
          severity: 'Medium'
        });
        return;
      }

      const hasImageExtension = /\.(jpg|jpeg|png|webp|gif|svg|avif)(\?.*)?$/i.test(src);
      const isInViewport = rect.top < (window.innerHeight + 200) && rect.bottom > -200;

      if (hasImageExtension && isInViewport && img.complete && img.naturalWidth === 0 && !src.startsWith('data:')) {
        const rawName = getNearbyName(img) || 'Banner';
        const name = cleanUtestText(rawName);
        addBug({
          type: 'Visual',
          area: PAGE_AREA,
          title: `${name} image asset failed to load`,
          steps: [
            `Open Google Chrome on Windows 11 and navigate to: ${BASE_URL}/`,
            `In the URL address bar, navigate to: ${CURRENT_URL}`,
            `Scroll down to locate the section for ${name}`,
            `Observe the image area`
          ],
          expected: `The image for ${name} should load and render properly without breaking.`,
          actual: `Image asset failed to load (HTTP 404): ${cleanUtestText(img.src.substring(0, 80))}`,
          element: img,
          severity: 'Medium'
        });
      }
    });
  }

  // -------------------------------------------------------------
  // 3. UTF-8 Encoding & Database Leak Detector
  // -------------------------------------------------------------
  function checkEncodingAndLeaks() {
    const CORRUPT_PATTERNS = [
      { regex: /dÃ©cor/gi, label: 'corrupted character dÃ©cor (should be décor)' },
      { regex: /youâ€™ll/gi, label: 'corrupted apostrophe youâ€™ll (should be you’ll)' },
      { regex: /wonâ€™t/gi, label: 'corrupted apostrophe wonâ€™t (should be won’t)' },
      { regex: /doesnâ€™t/gi, label: 'corrupted apostrophe doesnâ€™t (should be doesn’t)' },
      { regex: /â€™/gi, label: 'corrupted apostrophe â€™' },
      { regex: /â€˜/gi, label: 'corrupted opening quote â€˜' },
      { regex: /â€œ|â€/gi, label: 'corrupted quotation mark' },
      { regex: /_x000D_/gi, label: 'unprocessed Excel carriage return _x000D_ leaked in text' },
      { regex: /&nbsp\b/gi, label: 'raw HTML entity &nbsp displayed in user text' },
      { regex: /\[object Object\]/gi, label: 'raw JavaScript object [object Object] leaked in UI' }
    ];

    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node) => {
          if (!node.parentElement || node.parentElement.closest('#qa-bug-hunter-root, script, style')) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    let node;
    while ((node = walker.nextNode())) {
      const text = node.textContent;
      if (text.length < 3) continue;

      for (const pattern of CORRUPT_PATTERNS) {
        if (pattern.regex.test(text)) {
          const rawName = cleanUtestText(getNearbyName(node.parentElement) || PAGE_AREA);
          addBug({
            type: 'Content',
            area: PAGE_AREA,
            title: `Corrupted character artifact ${pattern.label} displayed on ${rawName}`,
            steps: [
              `Open Google Chrome on Windows 11 and navigate to: ${BASE_URL}/`,
              `In the URL address bar, navigate to: ${CURRENT_URL}`,
              `Locate the section for ${rawName}`,
              `Observe the text content and character encoding`
            ],
            expected: 'All copy should render clean typographic characters without UTF-8 encoding corruptions.',
            actual: `Text renders corrupted database/encoding artifact: "${cleanUtestText(text.substring(0, 70))}".`,
            element: node.parentElement,
            severity: 'Low'
          });
          break;
        }
      }
    }
  }

  // -------------------------------------------------------------
  // 4. Price Sorting Order Auditor
  // -------------------------------------------------------------
  function checkPriceSorting() {
    const url = window.location.href.toLowerCase();
    const isSortAsc = url.includes('sort=price-asc') || url.includes('price-low-to-high') || url.includes('srule=price-low-to-high');
    const isSortDesc = url.includes('sort=price-desc') || url.includes('price-high-to-low') || url.includes('srule=price-high-to-low');

    if (!isSortAsc && !isSortDesc) return;

    const cards = document.querySelectorAll('[class*="product-tile"], [class*="product-card"], [class*="product-item"], article');
    const items = [];

    cards.forEach((card) => {
      if (card.closest('#qa-bug-hunter-root')) return;
      const priceEl = card.querySelector('[class*="price"], .sales, .value');
      if (priceEl) {
        const text = priceEl.innerText || '';
        const match = text.match(/[\$£€]?\s*([\d,]+\.?\d*)/);
        if (match) {
          const val = parseFloat(match[1].replace(/,/g, ''));
          const name = getNearbyName(card) || 'Product';
          if (!isNaN(val) && val > 0) {
            items.push({ name, price: val, element: card });
          }
        }
      }
    });

    if (items.length < 3) return;

    for (let i = 0; i < items.length - 1; i++) {
      const current = items[i];
      const next = items[i + 1];

      if (isSortAsc && current.price > next.price + 0.05) {
        addBug({
          type: 'Functional',
          area: 'Collection Page',
          title: `Price Low to High sorting displays higher priced ${current.name} before ${next.name}`,
          steps: [
            `Open Google Chrome on Windows 11 and navigate to: ${BASE_URL}/`,
            `Navigate to: ${CURRENT_URL}`,
            `Select Sort By Price Low to High`,
            `Observe product listing order`
          ],
          expected: 'Products must be strictly ordered from lowest price to highest price.',
          actual: `Product ${current.name} priced at ${current.price} appears before ${next.name} priced at ${next.price}.`,
          element: next.element,
          severity: 'Medium'
        });
        break;
      }

      if (isSortDesc && current.price < next.price - 0.05) {
        addBug({
          type: 'Functional',
          area: 'Collection Page',
          title: `Price High to Low sorting displays lower priced ${current.name} before ${next.name}`,
          steps: [
            `Open Google Chrome on Windows 11 and navigate to: ${BASE_URL}/`,
            `Navigate to: ${CURRENT_URL}`,
            `Select Sort By Price High to Low`,
            `Observe product listing order`
          ],
          expected: 'Products must be strictly ordered from highest price to lowest price.',
          actual: `Product ${current.name} priced at ${current.price} appears before ${next.name} priced at ${next.price}.`,
          element: next.element,
          severity: 'Medium'
        });
        break;
      }
    }
  }

  // -------------------------------------------------------------
  // 5. Cart Math & Financial Auditor
  // -------------------------------------------------------------
  function checkCartMath() {
    const fullText = document.body.innerText;
    const subtotalMatch = fullText.match(/(?:subtotal|items total|product total)[^\d$£€]*[\$£€]?\s*([\d,]+\.\d{2})/i);
    const totalMatch = fullText.match(/(?:estimated total|order total|grand total|total)\s*:?[^\d$£€]*[\$£€]?\s*([\d,]+\.\d{2})/i);
    const shippingMatch = fullText.match(/shipping[^\d$£€]*[\$£€]?\s*([\d,]+\.\d{2})/i);
    const discountMatch = fullText.match(/(?:discount|rewards|promo|coupon)[^\d$£€]*-[\$£€]?\s*([\d,]+\.\d{2})/i);

    if (subtotalMatch && totalMatch) {
      const subtotal = parseFloat(subtotalMatch[1].replace(/,/g, ''));
      const total = parseFloat(totalMatch[1].replace(/,/g, ''));
      const shipping = shippingMatch ? parseFloat(shippingMatch[1].replace(/,/g, '')) : 0.0;
      const discount = discountMatch ? parseFloat(discountMatch[1].replace(/,/g, '')) : 0.0;

      const expectedTotal = Number((subtotal - discount + shipping).toFixed(2));
      const diff = Math.abs(expectedTotal - total);

      if (diff > 0.05) {
        const isPreDiscountSubtotal = Math.abs(subtotal - total) < 0.05 && discount > 0;
        
        const title = isPreDiscountSubtotal
          ? 'Order summary subtotal displays already discounted amount alongside separate discount deduction'
          : 'Calculated total does not match item breakdown in cart summary';

        const expected = isPreDiscountSubtotal
          ? `The subtotal line should display pre-discount item total (${(subtotal + discount).toFixed(2)}) when a discount line item (-${discount.toFixed(2)}) is shown.`
          : `The Total should equal Subtotal minus Discounts plus Shipping (${expectedTotal.toFixed(2)}).`;

        const actual = isPreDiscountSubtotal
          ? `The subtotal displays discounted price (${subtotal.toFixed(2)}) while also displaying -${discount.toFixed(2)} discount, creating a confusing breakdown with total (${total.toFixed(2)}).`
          : `The Total displays ${total.toFixed(2)}, creating an arithmetic discrepancy of ${diff.toFixed(2)}.`;

        addBug({
          type: 'Functional',
          area: 'Cart & Checkout',
          title: cleanUtestText(title),
          steps: [
            `Open Google Chrome on Windows 11 and navigate to: ${BASE_URL}/`,
            `Add items to cart and navigate to the cart page: ${CURRENT_URL}`,
            `Review the breakdown under order summary (Subtotal: ${subtotal.toFixed(2)}, Discount: -${discount.toFixed(2)}, Shipping: ${shipping.toFixed(2)})`,
            `Observe the displayed Total`
          ],
          expected: expected,
          actual: actual,
          element: findElementWithText(totalMatch[1]),
          severity: 'Critical'
        });
      }
    }
  }

  // -------------------------------------------------------------
  // 5b. Empty Bag Header Counter Desync Auditor
  // -------------------------------------------------------------
  function checkCartCounterDesync() {
    const path = window.location.pathname.toLowerCase();
    const isCartPage = path.includes('cart') || path.includes('bag') || path.includes('basket');
    if (!isCartPage) return;

    // Check if bag is empty in UI
    const bodyText = document.body.innerText;
    const emptyMatch = bodyText.match(/(?:your\s+)?(?:shopping\s+)?(?:bag|basket|cart)\s+is\s+empty|no\s+items\s+in\s+your\s+(?:bag|basket|cart)|you\s+have\s+no\s+items\s+in\s+your\s+(?:bag|basket|cart)/i);
    if (!emptyMatch) return;

    // Verify there are no active item cards in cart body
    const activeItems = document.querySelectorAll(
      '[data-testid*="cart-item" i], [class*="cart-item" i], [class*="bag-item" i], [data-component*="lineitem" i], [data-component*="cart-item" i]'
    );
    if (activeItems.length > 0) return;

    // Search header for bag/basket/cart icons with non-zero counters
    const headerEl = document.querySelector('header, nav, [class*="header" i], [id*="header" i], [role="banner"]') || document.body;
    const bagButtons = headerEl.querySelectorAll(
      'a[href*="bag" i], a[href*="cart" i], a[href*="basket" i], button[aria-label*="bag" i], button[aria-label*="cart" i], button[aria-label*="basket" i], [class*="bag" i], [class*="cart" i], [class*="basket" i]'
    );

    for (const bagBtn of bagButtons) {
      if (bagBtn.closest('#qa-bug-hunter-root')) continue;

      // Check aria-label e.g. "Shopping Bag (1)", "Bag 1 items"
      const aria = bagBtn.getAttribute('aria-label') || '';
      const ariaMatch = aria.match(/(?:bag|cart|basket|items?)[^\d]*(\d+)/i);
      let count = 0;
      let targetEl = bagBtn;

      if (ariaMatch) {
        count = parseInt(ariaMatch[1], 10);
      }

      // Check badge/count elements inside
      const badge = bagBtn.querySelector('[class*="count" i], [class*="badge" i], [class*="qty" i], [class*="quantity" i], [data-testid*="count" i], span, div');
      if (badge && !badge.closest('#qa-bug-hunter-root')) {
        const textVal = parseInt((badge.innerText || '').trim(), 10);
        if (!isNaN(textVal) && textVal > 0) {
          count = textVal;
          targetEl = badge;
        }
      }

      if (count > 0) {
        addBug({
          type: 'Functional',
          area: 'Shopping Bag',
          title: `Bag counter badge in header displays count ${count} when shopping bag is empty`,
          steps: [
            `Open Google Chrome on Windows 11 and navigate to: ${BASE_URL}/`,
            `Add items to the shopping bag`,
            `Click the Shopping Bag icon in the header to view the bag: ${CURRENT_URL}`,
            `Remove all items from the shopping bag`,
            `Observe the shopping bag page and the header bag icon counter`
          ],
          expected: 'When all items are removed from the bag, the header bag icon counter should update to 0 or disappear.',
          actual: `The shopping bag displays an empty bag message, but the header bag icon counter badge continues to display ${count}.`,
          element: targetEl,
          severity: 'Medium'
        });
        break;
      }
    }
  }

  // -------------------------------------------------------------
  // 6. Dead Links Checker
  // -------------------------------------------------------------
  function checkDeadLinks() {
    document.querySelectorAll('a[href]').forEach((a) => {
      if (a.closest('#qa-bug-hunter-root')) return;

      const href = (a.getAttribute('href') || '').trim();
      const text = (a.innerText || a.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ');

      if (href.startsWith('#') || href === 'javascript:void(0);' || href === 'javascript:;') {
        return;
      }

      if (href.includes('undefined') || href.includes('null') || href.includes('[object') || href.includes('localhost') || href.includes('staging.')) {
        const cleanT = cleanUtestText(text.substring(0, 30));
        addBug({
          type: 'Functional',
          area: PAGE_AREA,
          title: `Interactive link ${cleanT} points to invalid test target`,
          steps: [
            `Open Google Chrome on Windows 11 and navigate to: ${BASE_URL}/`,
            `In the URL address bar, navigate to: ${CURRENT_URL}`,
            `Locate the link labeled ${cleanT}`,
            `Observe the destination link URL`
          ],
          expected: 'All links should point to valid, live production endpoints.',
          actual: `Link target contains broken value: href=${cleanUtestText(href.substring(0, 40))}.`,
          element: a,
          severity: 'High'
        });
        return;
      }

      if (href === '' && text.length > 5) {
        const isCard = a.closest('.card, .product, .tile, .item');
        if (isCard) {
          const cleanT = cleanUtestText(text.substring(0, 30));
          addBug({
            type: 'Functional',
            area: PAGE_AREA,
            title: `Card ${cleanT} contains empty href target and fails to navigate`,
            steps: [
              `Open Google Chrome on Windows 11 and navigate to: ${BASE_URL}/`,
              `In the URL address bar, navigate to: ${CURRENT_URL}`,
              `Locate the card labeled ${cleanT}`,
              `Click on the card`
            ],
            expected: 'Clicking the card should navigate to the details page.',
            actual: 'The card has an empty href target (href="") and does not navigate when clicked.',
            element: a,
            severity: 'Low'
          });
        }
      }
    });
  }

  // -------------------------------------------------------------
  // ⚡ ACTIVE 1-CLICK PROBES (Tier 2 Engagement Testing)
  // -------------------------------------------------------------
  function injectActiveProbes() {
    if (!state.settings.probesEnabled) return;

    // A. Quantity Inputs (standard inputs & text fields for qty)
    const qtyInputs = document.querySelectorAll(
      'input[type="number"], input[name*="qty" i], input[name*="quantity" i], input[id*="qty" i], input[id*="quantity" i], .quantity-input, [aria-label*="quantity" i], [data-testid*="quantity-input" i]'
    );
    qtyInputs.forEach((input) => {
      if (input.closest('#qa-bug-hunter-root') || input.dataset.qaProbeInjected) return;
      input.dataset.qaProbeInjected = 'true';

      const bar = document.createElement('div');
      bar.className = 'qa-probe-toolbar';
      bar.innerHTML = `
        <span class="qa-probe-drag-handle" title="Drag to move probe toolbar">⠿</span>
        <span class="qa-probe-title">⚡ PROBES:</span>
        <button type="button" class="qa-probe-btn" data-type="decimal" title="Test Decimal 0.5">0.5</button>
        <button type="button" class="qa-probe-btn" data-type="negative" title="Test Negative -1">-1</button>
        <button type="button" class="qa-probe-btn" data-type="stock" title="Test Stock Limit 9999">9999</button>
        <button type="button" class="qa-probe-btn" data-type="rapid" title="Rapid 10x Clicks (Race Test)">10x ⚡</button>
        <button type="button" class="qa-probe-close" title="Dismiss probe">✕</button>
      `;

      if (input.parentElement) {
        input.parentElement.insertBefore(bar, input);
      }

      bar.querySelectorAll('.qa-probe-btn').forEach((btn) => {
        btn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const probeType = btn.dataset.type;
          executeQuantityProbe(input, probeType);
        };
      });

      const closeBtn = bar.querySelector('.qa-probe-close');
      if (closeBtn) {
        closeBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          bar.remove();
        };
      }
      makeDraggable(bar, bar.querySelector('.qa-probe-drag-handle') || bar);
    });

    // B. Quantity Select Dropdowns (Marks & Spencer, ASOS, Shopify, etc.)
    const qtySelects = document.querySelectorAll(
      'select[name*="quantity" i], select[name*="qty" i], select[aria-label*="quantity" i], select[id*="quantity" i], select[data-testid*="quantity" i], select.quantity-select'
    );
    qtySelects.forEach((select) => {
      if (select.closest('#qa-bug-hunter-root') || select.dataset.qaProbeInjected) return;
      select.dataset.qaProbeInjected = 'true';

      const bar = document.createElement('div');
      bar.className = 'qa-probe-toolbar';
      bar.innerHTML = `
        <span class="qa-probe-drag-handle" title="Drag to move probe toolbar">⠿</span>
        <span class="qa-probe-title">⚡ QTY SELECT:</span>
        <button type="button" class="qa-probe-btn" data-type="max-select" title="Select maximum available quantity">Max Qty</button>
        <button type="button" class="qa-probe-btn" data-type="audit-select" title="Verify options are valid positive integers">Audit</button>
        <button type="button" class="qa-probe-close" title="Dismiss probe">✕</button>
      `;

      if (select.parentElement) {
        select.parentElement.insertBefore(bar, select);
      }

      bar.querySelectorAll('.qa-probe-btn').forEach((btn) => {
        btn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          executeSelectProbe(select, btn.dataset.type);
        };
      });

      const closeBtn = bar.querySelector('.qa-probe-close');
      if (closeBtn) {
        closeBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          bar.remove();
        };
      }
      makeDraggable(bar, bar.querySelector('.qa-probe-drag-handle') || bar);
    });

    // C. Custom Button Steppers (e.g. M&S / modern React steppers)
    const steppers = document.querySelectorAll(
      '[data-testid*="quantity-stepper" i], [class*="quantity-stepper" i], [class*="qty-stepper" i], [data-component*="quantity" i]'
    );
    steppers.forEach((stepper) => {
      if (stepper.closest('#qa-bug-hunter-root') || stepper.dataset.qaProbeInjected) return;
      if (stepper.querySelector('[data-qa-probe-injected]')) return;
      stepper.dataset.qaProbeInjected = 'true';

      const bar = document.createElement('div');
      bar.className = 'qa-probe-toolbar';
      bar.innerHTML = `
        <span class="qa-probe-drag-handle" title="Drag to move probe toolbar">⠿</span>
        <span class="qa-probe-title">⚡ STEPPER:</span>
        <button type="button" class="qa-probe-btn" data-type="rapid-stepper" title="Test 10x Rapid Clicks on Stepper">10x ⚡</button>
        <button type="button" class="qa-probe-close" title="Dismiss probe">✕</button>
      `;

      if (stepper.parentElement) {
        stepper.parentElement.insertBefore(bar, stepper);
      }

      const btn = bar.querySelector('.qa-probe-btn');
      if (btn) {
        btn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const plus = stepper.querySelector('button:last-of-type, [class*="increase" i], [class*="plus" i], [aria-label*="increase" i]');
          if (plus) {
            showProbeToast('Firing 10 Rapid Clicks on Stepper...');
            let count = 0;
            const interval = setInterval(() => {
              plus.click();
              count++;
              if (count >= 10) clearInterval(interval);
            }, 80);
          } else {
            showProbeToast('Plus button not found in stepper.');
          }
        };
      }

      const closeBtn = bar.querySelector('.qa-probe-close');
      if (closeBtn) {
        closeBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          bar.remove();
        };
      }
      makeDraggable(bar, bar.querySelector('.qa-probe-drag-handle') || bar);
    });

    // D. Header Bag Counter Probe
    const isCartPage = window.location.pathname.toLowerCase().includes('bag') || window.location.pathname.toLowerCase().includes('cart') || window.location.pathname.toLowerCase().includes('basket');
    const headerBag = document.querySelector('header a[href*="bag" i], header a[href*="cart" i], [aria-label*="bag" i], [aria-label*="cart" i], [class*="bag-icon" i], [class*="cart-icon" i]');
    if (headerBag && isCartPage && !headerBag.dataset.qaProbeInjected) {
      headerBag.dataset.qaProbeInjected = 'true';
      const bar = document.createElement('div');
      bar.className = 'qa-probe-toolbar';
      bar.innerHTML = `
        <span class="qa-probe-drag-handle" title="Drag probe anywhere">⠿</span>
        <span class="qa-probe-title">⚡ BAG PROBE:</span>
        <button type="button" class="qa-probe-btn" data-type="audit-bag" title="Audit header bag count against empty bag">Audit Counter</button>
        <button type="button" class="qa-probe-close" title="Dismiss probe">✕</button>
      `;
      if (headerBag.parentElement) {
        headerBag.parentElement.appendChild(bar);
      }
      bar.querySelector('.qa-probe-btn').onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        executeBagCounterProbe();
      };
      const closeBtn = bar.querySelector('.qa-probe-close');
      if (closeBtn) {
        closeBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          bar.remove();
        };
      }
      makeDraggable(bar, bar.querySelector('.qa-probe-drag-handle') || bar);
    }
  }

  function executeQuantityProbe(input, probeType) {
    const originalVal = input.value;
    const name = cleanUtestText(getNearbyName(input) || 'Product');

    if (probeType === 'decimal') {
      input.value = '0.5';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      
      setTimeout(() => {
        try {
          if (!input || !document.contains(input)) return;

          // Check if site natively rejected it or marked it invalid
          const isInvalid = !input.checkValidity() || input.getAttribute('aria-invalid') === 'true' || input.classList.contains('error') || input.classList.contains('is-invalid');
          const errorMsg = input.parentElement ? input.parentElement.querySelector('[class*="error" i], [role="alert"]') : null;

          if (isInvalid || errorMsg || input.value !== '0.5') {
            showProbeToast('✅ Site correctly rejected 0.5: Validation active.');
          } else {
            // Field accepts 0.5 in UI: prompt tester to check if Add to Bag actually processes it
            showProbeToast(
              `⚡ Injected 0.5 into ${name}! Click "Add to Bag" to verify checkout.`,
              'Log as Bug if Cart Accepted',
              () => {
                addBug({
                  type: 'Functional',
                  area: PAGE_AREA,
                  title: `Quantity input accepts decimal value 0.5 on ${name}`,
                  steps: [
                    `Open Google Chrome on Windows 11 and navigate to: ${BASE_URL}/`,
                    `Navigate to: ${CURRENT_URL}`,
                    `Locate the quantity input field for ${name}`,
                    `Enter decimal quantity 0.5 and add product to bag`
                  ],
                  expected: 'Quantity input must reject decimal numbers and enforce positive integers.',
                  actual: 'The system accepts decimal quantity 0.5 and adds item without whole-integer validation.',
                  element: input,
                  severity: 'Medium'
                });
              }
            );
          }
        } catch (e) {
          console.warn('[QA Bug Hunter] Decimal probe error:', e);
        }
      }, 500);
    } else if (probeType === 'negative') {
      input.value = '-1';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      
      setTimeout(() => {
        try {
          if (!input || !document.contains(input)) return;
          const isInvalid = !input.checkValidity() || input.getAttribute('aria-invalid') === 'true' || input.classList.contains('error');
          if (isInvalid || input.value !== '-1') {
            showProbeToast('✅ Site correctly rejected negative -1.');
          } else {
            showProbeToast(
              `⚡ Injected -1 into ${name}! Check if Add to Bag allows negative quantity.`,
              'Log as Bug if Cart Accepted',
              () => {
                addBug({
                  type: 'Functional',
                  area: PAGE_AREA,
                  title: `Quantity input accepts negative value -1 on ${name}`,
                  steps: [
                    `Open Google Chrome on Windows 11 and navigate to: ${BASE_URL}/`,
                    `Navigate to: ${CURRENT_URL}`,
                    `Locate the quantity selector for ${name}`,
                    `Enter negative value -1 and attempt to add to cart`
                  ],
                  expected: 'Quantity input should reject negative numbers.',
                  actual: 'The field accepts negative value -1 without rejection, risking financial cart discrepancy.',
                  element: input,
                  severity: 'High'
                });
              }
            );
          }
        } catch (e) {
          console.warn('[QA Bug Hunter] Negative probe error:', e);
        }
      }, 500);
    } else if (probeType === 'stock') {
      input.value = '9999';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      showProbeToast(`⚡ Injected 9999 into ${name}. Click Add to Bag to check stock limits.`);
    } else if (probeType === 'rapid') {
      const card = input.closest('[class*="product"], [class*="card"], [class*="item"], form, div') || input.parentElement;
      const plusBtn = card ? card.querySelector('[class*="plus"], [aria-label*="increase" i], [aria-label*="plus" i], button:last-of-type') : null;
      if (plusBtn) {
        showProbeToast('Firing 10 Rapid Clicks (Race Test)...');
        let count = 0;
        const interval = setInterval(() => {
          plusBtn.click();
          count++;
          if (count >= 10) clearInterval(interval);
        }, 80);
      } else {
        showProbeToast('Plus button not found nearby for rapid click test.');
      }
    }
  }

  function executeSelectProbe(select, type) {
    if (type === 'max-select') {
      const options = select.options;
      if (options.length > 0) {
        select.selectedIndex = options.length - 1;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        showProbeToast(`⚡ Selected Max Quantity: ${options[options.length - 1].text}`);
      }
    } else if (type === 'audit-select') {
      const vals = Array.from(select.options).map((o) => parseFloat(o.value)).filter((v) => !isNaN(v));
      const hasInvalid = vals.some((v) => v <= 0 || !Number.isInteger(v));
      if (hasInvalid) {
        addBug({
          type: 'Functional',
          area: PAGE_AREA,
          title: 'Quantity dropdown contains non-integer or zero values',
          steps: [
            `Open Google Chrome on Windows 11 and navigate to: ${BASE_URL}/`,
            `Navigate to: ${CURRENT_URL}`,
            `Inspect the quantity dropdown options`
          ],
          expected: 'Quantity dropdown should only list positive integers (1, 2, 3...).',
          actual: `Dropdown options include invalid values: ${vals.join(', ')}.`,
          element: select,
          severity: 'Medium'
        });
      } else {
        showProbeToast(`✅ Dropdown safe: integers only (1 to ${vals[vals.length - 1]}). Decimals prevented by design.`);
      }
    }
  }

  function executeBagCounterProbe() {
    const headerEl = document.querySelector('header, nav, [class*="header" i], [id*="header" i], [role="banner"]') || document.body;
    const bagButtons = headerEl.querySelectorAll(
      'a[href*="bag" i], a[href*="cart" i], a[href*="basket" i], button[aria-label*="bag" i], button[aria-label*="cart" i], button[aria-label*="basket" i], [class*="bag" i], [class*="cart" i], [class*="basket" i]'
    );

    let count = 0;
    let targetEl = null;

    for (const bagBtn of bagButtons) {
      if (bagBtn.closest('#qa-bug-hunter-root')) continue;
      const aria = bagBtn.getAttribute('aria-label') || '';
      const ariaMatch = aria.match(/(?:bag|cart|basket|items?)[^\d]*(\d+)/i);
      if (ariaMatch) {
        count = parseInt(ariaMatch[1], 10);
        targetEl = bagBtn;
      }
      const badge = bagBtn.querySelector('[class*="count" i], [class*="badge" i], [class*="qty" i], [class*="quantity" i], [data-testid*="count" i], span, div');
      if (badge && !badge.closest('#qa-bug-hunter-root')) {
        const textVal = parseInt((badge.innerText || '').trim(), 10);
        if (!isNaN(textVal)) {
          count = textVal;
          targetEl = badge;
        }
      }
      if (targetEl) break;
    }

    const bodyText = document.body.innerText;
    const isEmptyBagText = /(?:your\s+)?(?:shopping\s+)?(?:bag|basket|cart)\s+is\s+empty|no\s+items\s+in\s+your\s+(?:bag|basket|cart)|you\s+have\s+no\s+items\s+in\s+your\s+(?:bag|basket|cart)/i.test(bodyText);
    const activeItems = document.querySelectorAll(
      '[data-testid*="cart-item" i], [class*="cart-item" i], [class*="bag-item" i], [data-component*="lineitem" i], [data-component*="cart-item" i]'
    );

    if (isEmptyBagText && activeItems.length === 0 && count > 0) {
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetEl.classList.add('qa-bug-highlight', 'qa-flash-highlight');
      }
      addBug({
        type: 'Functional',
        area: 'Shopping Bag',
        title: `Bag counter badge in header displays count ${count} when shopping bag is empty`,
        steps: [
          `Open Google Chrome on Windows 11 and navigate to: ${BASE_URL}/`,
          `Add items to the shopping bag`,
          `Click the Shopping Bag icon in the header to view the bag: ${CURRENT_URL}`,
          `Remove all items from the shopping bag`,
          `Observe the shopping bag page and the header bag icon counter`
        ],
        expected: 'When all items are removed from the bag, the header bag icon counter should update to 0 or disappear.',
        actual: `The shopping bag displays an empty bag message, but the header bag icon counter badge continues to display ${count}.`,
        element: targetEl,
        severity: 'Medium'
      });
      showProbeToast(`🎉 DESYNC CONFIRMED! Header shows (${count}) but Bag is Empty. Logged to Bug List!`);
    } else if (count > 0 && activeItems.length > 0) {
      showProbeToast(
        `⚡ Header currently shows (${count}). Click "Remove" on your item to see if counter fails to update to 0!`,
        'Log as Bug if Desynced',
        () => {
          executeBagCounterProbe();
        }
      );
    } else if (count === 0 && isEmptyBagText) {
      showProbeToast('✅ Bag is empty and header counter correctly displays 0. No desync detected.');
    } else {
      showProbeToast(`⚡ Header Bag Counter: ${count}. Add items and remove to test desync.`);
    }
  }

  function showProbeToast(msg, btnText, btnCallback) {
    let toast = document.querySelector('#qa-probe-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'qa-probe-toast';
      document.body.appendChild(toast);
    }
    
    toast.innerHTML = `<span>${msg}</span>`;
    
    if (btnText && btnCallback) {
      const btn = document.createElement('button');
      btn.className = 'qa-toast-btn';
      btn.innerText = btnText;
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        btnCallback();
        btn.innerText = '✅ Logged to Bug List!';
        setTimeout(() => toast.classList.remove('qa-toast-visible'), 1500);
      };
      toast.appendChild(btn);
    }

    toast.classList.add('qa-toast-visible');
    setTimeout(() => {
      if (toast) toast.classList.remove('qa-toast-visible');
    }, btnText ? 6000 : 3000);
  }

  // -------------------------------------------------------------
  // 📖 CONTEXTUAL TEST PLAYBOOK (Tier 3 Exploratory Recipes)
  // -------------------------------------------------------------
  const PLAYBOOKS = {
    'Product Details Page': [
      {
        id: 'pdp-size-fit-matrix',
        title: 'Size / Fit Matrix Desync (Waist vs Leg Length vs Out of Stock)',
        difficulty: 'High-Yield (Logic)',
        steps: '1. On PDP (e.g. trousers or suit with 2-axis size: Waist & Leg Length, or shoes/dress).\n2. Select an Out of Stock size combination (observe "Add to Bag" disables or displays "Out of Stock").\n3. Switch to an In-Stock Waist size.\n4. Check if "Add to Bag" remains permanently disabled or displays wrong stock/price state.'
      },
      {
        id: 'pdp-decimal-qty',
        title: 'Decimal & Zero Quantity Exploit (0.5, 0, Negative)',
        difficulty: 'High-Yield (Functional)',
        steps: '1. Click into Quantity box or use the ⚡ PROBE buttons.\n2. Enter 0.5 or -1 and click "Add to Bag".\n3. Verify if cart allows buying fractional items or alters subtotal unexpectedly.'
      },
      {
        id: 'pdp-variant-desync',
        title: 'Variant Swatch State Desynchronization',
        difficulty: 'Common (Logic)',
        steps: '1. Switch rapidly between 2-3 different colour/pattern swatches.\n2. Observe if gallery images, SKU code, or delivery availability get stuck on the previous variant.'
      },
      {
        id: 'pdp-landscape-scroll',
        title: 'Size Guide / Specifications Modal Scroll Lock',
        difficulty: 'Cosmetic / Functional',
        steps: '1. Open Size Guide or Full Specifications modal.\n2. Resize browser window height to <700px (or rotate mobile device to landscape).\n3. Check if modal lacks vertical scrolling, trapping user or cutting off dimensions.'
      },
      {
        id: 'pdp-dimension-mismatch',
        title: 'Title vs Specifications Unit Contradiction',
        difficulty: 'Content',
        steps: '1. Read dimensions, fabric, or sizing in product title.\n2. Open "Details & Care" / Specifications section.\n3. Verify if conflicting specs (e.g. 100% Wool vs Polyester blend) are displayed.'
      }
    ],
    'Cart & Checkout': [
      {
        id: 'cart-empty-counter-desync',
        title: 'Empty Bag Header Counter Desynchronization',
        difficulty: 'High-Yield (Logic / State)',
        steps: '1. Add any product to the shopping bag.\n2. Observe header bag badge displays count 1.\n3. Navigate to the bag page and click Remove to delete the item.\n4. Check if header bag icon continues to display count badge (1) despite the bag being empty.'
      },
      {
        id: 'cart-click-collect-spinner',
        title: 'Click & Collect Remote Postcode Spinner Freeze',
        difficulty: 'High-Yield (Functional)',
        steps: '1. In Basket / Checkout, select "Click & Collect".\n2. Enter an offshore or remote UK postcode (e.g. BT1 1AA for Belfast, ZE1 0AA for Shetland, or IM1 1AA for Isle of Man).\n3. Observe: Does the store finder freeze with an infinite loading spinner instead of listing stores or displaying a clear notice?'
      },
      {
        id: 'cart-crosstalk',
        title: 'Cross-Item Row Index Mutation (Crosstalk)',
        difficulty: 'Critical (Logic)',
        steps: '1. Add 2 different items to the shopping bag.\n2. Increase the quantity or remove Item 1.\n3. Observe: Does Item 2 quantity or price unexpectedly change or decrease?'
      },
      {
        id: 'cart-rapid-click',
        title: 'Rapid Plus Button Race Condition',
        difficulty: 'High (Functional)',
        steps: '1. In shopping bag / basket, rapidly click the + button 10 times (or use ⚡ STEPPER probe).\n2. Observe if quantity counter freezes, desyncs from subtotal, or throws network errors.'
      },
      {
        id: 'cart-back-button',
        title: 'Back-Button Item Resurrection',
        difficulty: 'Medium (Functional)',
        steps: '1. Remove an item from the shopping bag.\n2. Click the browser Back button.\n3. Check if deleted item reappears in the cart and allows checkout.'
      },
      {
        id: 'cart-shipping-matrix',
        title: 'Remote Postcode Freight Surcharge Test',
        difficulty: 'High-Yield (Financial)',
        steps: '1. Enter Aberdeenshire/Highlands postcode (e.g. AB39 2BQ, BT, ZE).\n2. Check if delivery tool confirms deliverable but checkout shows Delivery Not Available.'
      }
    ],
    'Collection Page': [
      {
        id: 'plp-clear-all-stuck',
        title: 'Filter "Clear All" Stuck Product Grid',
        difficulty: 'High-Yield (Functional)',
        steps: '1. On any category/listing page, apply 3 different filters (e.g. Size, Colour, Fit).\n2. Click the "Clear All" / "Reset All Filters" button.\n3. Observe: Does the filter pill UI clear, but the product grid fails to re-query and remains filtered?'
      },
      {
        id: 'plp-sort-numeric',
        title: 'Price High-to-Low Alphabetical Sort Glitch',
        difficulty: 'High-Yield (Functional)',
        steps: '1. Select Sort by: Price (High to Low).\n2. Inspect the first 8 items in the grid.\n3. Check if items are sorted alphabetically by string (£9.00 above £100.00) or if sale markdown prices break order.'
      },
      {
        id: 'plp-filter-collision',
        title: 'Price Filter Range Collision (Min = Max)',
        difficulty: 'Medium (Functional)',
        steps: '1. Drag minimum price slider to equal maximum price.\n2. Check if filter closes unexpectedly, displays 0 products, or crashes query.'
      },
      {
        id: 'plp-double-click',
        title: 'Double-Clicking Filter Button Reloads Page',
        difficulty: 'Low (Functional)',
        steps: '1. Locate Filters toggle or facet accordion.\n2. Double-click it rapidly.\n3. Check if page reloads or query parameters corrupt in address bar.'
      }
    ],
    'Homepage': [
      {
        id: 'home-megamenu-sticky',
        title: 'Header Mega-Menu Sticky Overlay Trap',
        difficulty: 'Functional',
        steps: '1. Rapidly move mouse back and forth across top category tabs (Women, Men, Lingerie, Home).\n2. Quickly move cursor down onto the main page.\n3. Check if mega-menu dropdown or dark backdrop remains stuck open, blocking page interaction.'
      },
      {
        id: 'home-search-special-chars',
        title: 'Search Bar Auto-suggest Crash on Special Characters',
        difficulty: 'Functional / Crash',
        steps: '1. Click into main search bar.\n2. Enter special characters: & " \' % <script>\n3. Check if auto-suggest crashes, disappears completely, or shows unformatted raw JSON.'
      },
      {
        id: 'gen-utf8-leak',
        title: 'Double UTF-8 Encoding & HTML Entity Audit',
        difficulty: 'Content',
        steps: '1. Read feature banners, promotional ribbons, and footer links.\n2. Look for dÃ©cor, youâ€™ll, _x000D_, or raw &nbsp; entities.'
      },
      {
        id: 'gen-dead-anchors',
        title: 'Unlinked Menu Items with href="#" Placeholders',
        difficulty: 'Functional',
        steps: '1. Click all ribbon links in navigation or promotional strips.\n2. Check if clicking appends "#" to URL without navigating.'
      }
    ],
    'Default': [
      {
        id: 'gen-utf8-leak',
        title: 'Double UTF-8 Encoding & HTML Entity Audit',
        difficulty: 'Content',
        steps: '1. Read feature bullets and tooltips.\n2. Look for dÃ©cor, youâ€™ll, _x000D_, or raw &nbsp; entities.'
      },
      {
        id: 'gen-dead-anchors',
        title: 'Unlinked Menu Items with href="#" Placeholders',
        difficulty: 'Functional',
        steps: '1. Click all ribbon links in navigation.\n2. Check if clicking appends "#" to URL without navigating.'
      }
    ]
  };

  function getActivePlaybook() {
    const filter = state.playbookFilter || 'current';
    if (filter === 'all') {
      const all = [];
      const sections = ['Product Details Page', 'Collection Page', 'Cart & Checkout', 'Homepage'];
      for (const area of sections) {
        if (PLAYBOOKS[area]) {
          PLAYBOOKS[area].forEach((item) => all.push({ ...item, pageArea: area }));
        }
      }
      return all;
    }
    if (filter === 'pdp') return PLAYBOOKS['Product Details Page'].map((i) => ({ ...i, pageArea: 'Product Details Page' }));
    if (filter === 'plp') return PLAYBOOKS['Collection Page'].map((i) => ({ ...i, pageArea: 'Collection Page' }));
    if (filter === 'cart') return PLAYBOOKS['Cart & Checkout'].map((i) => ({ ...i, pageArea: 'Cart & Checkout' }));
    if (filter === 'home') return (PLAYBOOKS['Homepage'] || PLAYBOOKS['Default']).map((i) => ({ ...i, pageArea: 'Homepage' }));

    // 'current'
    const currentList = PLAYBOOKS[PAGE_AREA] || PLAYBOOKS['Homepage'] || PLAYBOOKS['Default'];
    return currentList.map((i) => ({ ...i, pageArea: PAGE_AREA }));
  }

  // -------------------------------------------------------------
  // Bug Registry (STRICT DEDUPLICATION BY TITLE & TYPE)
  // -------------------------------------------------------------
  function addBug(bug) {
    const cleanTitle = cleanUtestText(bug.title).replace(/\.+$/, '');
    bug.title = cleanTitle;

    const isDup = state.bugs.some((b) => b.type === bug.type && b.title === bug.title);
    if (isDup) return;

    const currentProfile = PLATFORMS[state.platform];
    bug.formattedTitle = currentProfile.formatTitle(OS_NAME, PAGE_AREA, bug.area, cleanTitle);
    bug.severity = currentProfile.clampSeverity(bug.severity);
    bug.isOOS = state.isOOS;
    bug.oosWarning = state.oosReason;

    state.bugs.push(bug);

    if (bug.element && bug.element.style) {
      bug.element.classList.add('qa-bug-highlight');
    }

    renderUI();
  }

  function findElementWithText(text) {
    const xpath = `//*[contains(text(), '${text}')]`;
    const res = document.evaluate(xpath, document.body, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
    return res.singleNodeValue;
  }

  // -------------------------------------------------------------
  // 🖐️ Smooth Draggable System (Drawer & Floating Badge)
  // -------------------------------------------------------------
  function makeDraggable(el, handle, onDragEnd, isClickable = false, onClickCallback = null) {
    if (!el || !handle) return;

    handle.addEventListener('mousedown', (e) => {
      // Don't drag if clicking interactive child elements inside handle
      if (e.target.closest('button, input, select, a, textarea')) return;

      e.preventDefault();
      e.stopPropagation();

      const rect = el.getBoundingClientRect();
      const startX = e.clientX;
      const startY = e.clientY;
      const initialLeft = rect.left;
      const initialTop = rect.top;
      let hasMoved = false;

      handle.style.cursor = 'grabbing';
      document.body.style.userSelect = 'none';

      // Set explicit position in px so transition doesn't jump
      el.style.left = `${initialLeft}px`;
      el.style.top = `${initialTop}px`;
      el.style.right = 'auto';
      el.style.bottom = 'auto';

      function onMouseMove(moveEvent) {
        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;

        if (Math.hypot(dx, dy) > 4) {
          hasMoved = true;
        }

        if (hasMoved) {
          const maxLeft = Math.max(10, window.innerWidth - el.offsetWidth - 10);
          const maxTop = Math.max(10, window.innerHeight - el.offsetHeight - 10);

          const newLeft = Math.max(10, Math.min(maxLeft, initialLeft + dx));
          const newTop = Math.max(10, Math.min(maxTop, initialTop + dy));

          el.style.left = `${newLeft}px`;
          el.style.top = `${newTop}px`;
        }
      }

      function onMouseUp(upEvent) {
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        handle.style.cursor = 'grab';
        document.body.style.userSelect = '';

        if (hasMoved) {
          const finalRect = el.getBoundingClientRect();
          if (onDragEnd) {
            onDragEnd(finalRect.left, finalRect.top);
          }
        } else if (isClickable && onClickCallback) {
          onClickCallback(upEvent);
        }
      }

      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    });
  }

  // -------------------------------------------------------------
  // UI & Drawer
  // -------------------------------------------------------------
  let uiRoot = null;

  function renderUI() {
    if (!uiRoot) {
      uiRoot = document.createElement('div');
      uiRoot.id = 'qa-bug-hunter-root';
      document.body.appendChild(uiRoot);
    }

    const bugCount = state.bugs.length;
    let badgeBg = '#10b981';
    let badgeText = `${bugCount} ${bugCount === 1 ? 'Issue' : 'Issues'}`;
    let icon = '🐞';

    if (state.isOOS) {
      badgeBg = '#d97706';
      badgeText = '🛡️ OUT OF SCOPE';
      icon = '🛡️';
    } else if (bugCount > 0) {
      badgeBg = '#dc2626';
    }

    const currentProfile = PLATFORMS[state.platform];
    const playbookRecipes = getActivePlaybook();

    uiRoot.innerHTML = `
      <div id="qa-badge" style="background: ${badgeBg};">
        <span class="qa-icon">${icon}</span>
        <span class="qa-count">${badgeText}</span>
      </div>

      <div id="qa-drawer" class="${state.isDrawerOpen ? '' : 'qa-hidden'} ${state.isGhostMode ? 'qa-ghost-mode' : ''} ${state.isCollapsed ? 'qa-collapsed' : ''}">
        <div class="qa-drawer-header">
          <div class="qa-header-left">
            <span class="qa-drag-handle" title="Click & Drag to move drawer anywhere on screen">⠿ Drag</span>
            <div>
              <h3>🐞 QA Bug Hunter Pro</h3>
              <span class="qa-profile-badge">${currentProfile.icon} ${currentProfile.name} Mode</span>
            </div>
          </div>
          <div class="qa-header-actions">
            <button type="button" class="qa-ghost-btn ${state.settings.probesEnabled ? 'qa-ghost-active' : ''}" id="qa-toggle-probes-btn" title="Toggle 1-Click in-page probe toolbars ON / OFF">⚡ Probes: ${state.settings.probesEnabled ? 'ON' : 'OFF'}</button>
            <button type="button" class="qa-ghost-btn ${state.isGhostMode ? 'qa-ghost-active' : ''}" id="qa-ghost-btn" title="Toggle click-through transparent Ghost Mode">${state.isGhostMode ? '👁️ Opaque' : '👻 Ghost'}</button>
            <button type="button" class="qa-header-icon-btn" id="qa-collapse-btn" title="${state.isCollapsed ? 'Expand drawer' : 'Minimize drawer to titlebar'}">${state.isCollapsed ? '🗖' : '🗕'}</button>
            <button type="button" id="qa-refresh-btn" title="Clear and rescan current page">🔄</button>
            <button type="button" id="qa-close-drawer">✕</button>
          </div>
        </div>

        <!-- Platform Switcher Header -->
        <div class="qa-platform-switch">
          <span class="qa-switch-label">Platform Mode:</span>
          <button type="button" class="qa-platform-pill ${state.platform === 'utest' ? 'qa-pill-active' : ''}" data-platform="utest">🌐 uTest Standard</button>
          <button type="button" class="qa-platform-pill ${state.platform === 'digivante' ? 'qa-pill-active' : ''}" data-platform="digivante">🛡️ Digivante Standard</button>
        </div>

        <!-- Navigation Tabs: Bugs vs Playbook -->
        <div class="qa-tabs-nav">
          <button type="button" class="qa-tab-btn ${state.currentTab === 'bugs' ? 'qa-tab-active' : ''}" data-tab="bugs">🐞 Bugs Found (${bugCount})</button>
          <button type="button" class="qa-tab-btn ${state.currentTab === 'playbook' ? 'qa-tab-active' : ''}" data-tab="playbook">🎯 Test Playbook (${playbookRecipes.length})</button>
        </div>

        ${
          state.isOOS
            ? `
          <div class="qa-oos-alert-banner">
            <strong>🛡️ OUT OF SCOPE WARNING (${currentProfile.name})</strong>
            <p>${state.oosReason}</p>
          </div>
        `
            : ''
        }

        <div class="qa-drawer-body">
          ${
            state.currentTab === 'playbook'
              ? `
              <div class="qa-playbook-section">
                <div class="qa-playbook-header">
                  <strong>🎯 High-Yield Exploits: <em>${state.playbookFilter === 'all' ? 'All Areas (19 Recipes)' : state.playbookFilter === 'pdp' ? 'Product Page (PDP)' : state.playbookFilter === 'plp' ? 'Collection Page (PLP)' : state.playbookFilter === 'cart' ? 'Cart & Checkout' : state.playbookFilter === 'home' ? 'Homepage' : PAGE_AREA}</em></strong>
                  <p>Derived from real uTest & Digivante approved bugs. Try these interactive edge cases right now:</p>
                </div>

                <!-- Playbook Category Filter Pills -->
                <div class="qa-playbook-filter-bar">
                  <button type="button" class="qa-pb-filter-pill ${state.playbookFilter === 'current' ? 'qa-pb-active' : ''}" data-filter="current">📌 Current (${PAGE_AREA})</button>
                  <button type="button" class="qa-pb-filter-pill ${state.playbookFilter === 'all' ? 'qa-pb-active' : ''}" data-filter="all">🌐 All Recipes (19)</button>
                  <button type="button" class="qa-pb-filter-pill ${state.playbookFilter === 'pdp' ? 'qa-pb-active' : ''}" data-filter="pdp">👗 Product (PDP)</button>
                  <button type="button" class="qa-pb-filter-pill ${state.playbookFilter === 'plp' ? 'qa-pb-active' : ''}" data-filter="plp">🗂️ Category (PLP)</button>
                  <button type="button" class="qa-pb-filter-pill ${state.playbookFilter === 'cart' ? 'qa-pb-active' : ''}" data-filter="cart">🛒 Cart / Checkout</button>
                  <button type="button" class="qa-pb-filter-pill ${state.playbookFilter === 'home' ? 'qa-pb-active' : ''}" data-filter="home">🏠 Homepage</button>
                </div>

                ${playbookRecipes
                  .map(
                    (recipe, idx) => `
                  <div class="qa-playbook-card">
                    <div class="qa-playbook-top">
                      <span class="qa-playbook-idx">#${idx + 1}</span>
                      ${state.playbookFilter === 'all' ? `<span class="qa-playbook-area-tag">${escapeHtml(recipe.pageArea)}</span>` : ''}
                      <strong class="qa-playbook-title">${recipe.title}</strong>
                      <span class="qa-playbook-diff">${recipe.difficulty}</span>
                    </div>
                    <pre class="qa-playbook-steps">${recipe.steps}</pre>
                    <div style="display: flex; gap: 6px; align-items: center; flex-wrap: wrap;">
                      <button type="button" class="qa-btn-copy-recipe" data-recipe="${encodeURIComponent(recipe.steps)}">📋 Copy Test Recipe</button>
                      ${recipe.id === 'cart-empty-counter-desync' ? '<button type="button" class="qa-btn-run-probe" data-probe="bag-desync">⚡ Run Live Bag Probe</button>' : ''}
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            `
              : bugCount === 0
              ? '<p class="qa-empty">No bugs discovered yet. Use the <strong>Test Playbook</strong> tab above or click the ⚡ Probes on quantity inputs to trigger edge cases!</p>'
              : state.bugs
                  .map(
                    (b, i) => `
              <div class="qa-bug-card ${b.isOOS ? 'qa-card-oos-flagged' : ''}">
                ${
                  b.isOOS
                    ? '<div class="qa-card-oos-badge">⚠️ OUT OF SCOPE: Do NOT report this bug!</div>'
                    : ''
                }
                <div class="qa-card-top">
                  <span class="qa-tag qa-tag-${b.type.toLowerCase()}">${b.type}</span>
                  <span class="qa-severity qa-sev-${b.severity.toLowerCase()}">${b.severity}</span>
                </div>
                
                <div class="qa-utest-section">
                  <div class="qa-utest-label">${currentProfile.name} Title:</div>
                  <div class="qa-card-title">${escapeHtml(currentProfile.formatTitle(OS_NAME, PAGE_AREA, b.area, b.title))}</div>
                </div>

                <div class="qa-utest-section">
                  <div class="qa-utest-label">Action Performed (Steps):</div>
                  <div class="qa-card-steps">${b.steps.map((s, idx) => `<div>${idx + 1}. ${escapeHtml(s)}</div>`).join('')}</div>
                </div>

                <div class="qa-utest-section">
                  <div class="qa-utest-label">Expected Result:</div>
                  <div class="qa-card-desc">${escapeHtml(b.expected)}</div>
                </div>

                <div class="qa-utest-section">
                  <div class="qa-utest-label">Actual Result:</div>
                  <div class="qa-card-desc" style="color: #b91c1c;">${escapeHtml(b.actual)}</div>
                </div>

                <div class="qa-utest-compliance-box">
                  <div class="qa-compliance-title">📋 ${currentProfile.name} Quality Checklist:</div>
                  <div class="qa-compliance-item">• <strong>Title:</strong> ${currentProfile.guidelines.titleRule}</div>
                  <div class="qa-compliance-item">• <strong>Evidence:</strong> ${currentProfile.guidelines.attachmentRule}</div>
                </div>

                <div class="qa-card-actions">
                  ${b.element ? `<button type="button" class="qa-btn-locate" data-index="${i}">🎯 Locate on Screen</button>` : ''}
                  <button type="button" class="qa-btn-copy-title" data-index="${i}">Copy Title</button>
                  <button type="button" class="qa-btn-copy-steps" data-index="${i}">Copy Steps</button>
                  <button type="button" class="qa-btn-copy-all" data-index="${i}" style="background: #2563eb; color: #fff;">📋 Copy Full Report</button>
                </div>
              </div>
            `
                  )
                  .join('')
          }
        </div>
      </div>
    `;

    // Event Bindings
    const badge = uiRoot.querySelector('#qa-badge');
    const drawer = uiRoot.querySelector('#qa-drawer');
    const closeBtn = uiRoot.querySelector('#qa-close-drawer');
    const refreshBtn = uiRoot.querySelector('#qa-refresh-btn');
    const ghostBtn = uiRoot.querySelector('#qa-ghost-btn');
    const header = uiRoot.querySelector('.qa-drawer-header');

    // Restore dragged positions if user previously moved them
    if (state.drawerPos && drawer) {
      drawer.style.left = `${state.drawerPos.left}px`;
      drawer.style.top = `${state.drawerPos.top}px`;
      drawer.style.right = 'auto';
      drawer.style.bottom = 'auto';
    }

    if (state.badgePos && badge) {
      badge.style.left = `${state.badgePos.left}px`;
      badge.style.top = `${state.badgePos.top}px`;
      badge.style.right = 'auto';
      badge.style.bottom = 'auto';
    }

    // Stop all clicks inside the drawer from bubbling to the underlying webpage
    drawer.onclick = (e) => e.stopPropagation();

    // Draggable Badge: Drag to move freely; Click to toggle drawer
    makeDraggable(
      badge,
      badge,
      (left, top) => {
        state.badgePos = { left, top };
      },
      true,
      () => {
        state.isDrawerOpen = !state.isDrawerOpen;
        drawer.classList.toggle('qa-hidden', !state.isDrawerOpen);
      }
    );

    // Draggable Drawer: Drag by header bar
    makeDraggable(
      drawer,
      header,
      (left, top) => {
        state.drawerPos = { left, top };
      }
    );

    // Ghost Mode Toggle Button
    if (ghostBtn) {
      ghostBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        state.isGhostMode = !state.isGhostMode;
        drawer.classList.toggle('qa-ghost-mode', state.isGhostMode);
        ghostBtn.innerText = state.isGhostMode ? '👁️ Opaque' : '👻 Ghost';
        ghostBtn.classList.toggle('qa-ghost-active', state.isGhostMode);
      };
    }

    // Collapse Toggle Button
    const collapseBtn = uiRoot.querySelector('#qa-collapse-btn');
    if (collapseBtn) {
      collapseBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        state.isCollapsed = !state.isCollapsed;
        drawer.classList.toggle('qa-collapsed', state.isCollapsed);
        collapseBtn.innerText = state.isCollapsed ? '🗖' : '🗕';
        collapseBtn.title = state.isCollapsed ? 'Expand drawer' : 'Minimize drawer to titlebar';
      };
    }

    // Toggle In-Page Probes Button
    const toggleProbesBtn = uiRoot.querySelector('#qa-toggle-probes-btn');
    if (toggleProbesBtn) {
      toggleProbesBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        state.settings.probesEnabled = !state.settings.probesEnabled;
        if (!state.settings.probesEnabled) {
          document.querySelectorAll('.qa-probe-toolbar').forEach((t) => t.remove());
          document.querySelectorAll('[data-qa-probe-injected]').forEach((el) => el.removeAttribute('data-qa-probe-injected'));
          showProbeToast('⚡ In-page probes hidden.');
        } else {
          injectActiveProbes();
          showProbeToast('⚡ In-page probes enabled.');
        }
        renderUI();
      };
    }

    // Playbook Live Probe Run
    uiRoot.querySelectorAll('.qa-btn-run-probe').forEach((btn) => {
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (btn.dataset.probe === 'bag-desync') {
          executeBagCounterProbe();
        }
      };
    });

    closeBtn.onclick = (e) => {
      e.stopPropagation();
      state.isDrawerOpen = false;
      drawer.classList.add('qa-hidden');
    };

    if (refreshBtn) {
      refreshBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        state.isDrawerOpen = true;
        refreshBtn.innerText = 'Refreshing...';
        resetAndRescan();
        setTimeout(() => {
          const newRefreshBtn = uiRoot.querySelector('#qa-refresh-btn');
          if (newRefreshBtn) newRefreshBtn.innerText = '🔄 Refresh';
        }, 600);
      };
    }

    // Platform Switcher
    uiRoot.querySelectorAll('.qa-platform-pill').forEach((pill) => {
      pill.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        state.platform = pill.dataset.platform;
        state.isDrawerOpen = true;
        evaluateOOS();
        renderUI();
      };
    });

    // Tab Switcher
    uiRoot.querySelectorAll('.qa-tab-btn').forEach((tab) => {
      tab.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        state.currentTab = tab.dataset.tab;
        state.isDrawerOpen = true;
        renderUI();
      };
    });

    // Playbook Category Filter Switcher
    uiRoot.querySelectorAll('.qa-pb-filter-pill').forEach((pill) => {
      pill.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        state.playbookFilter = pill.dataset.filter;
        state.isDrawerOpen = true;
        renderUI();
      };
    });

    // Playbook Copy
    uiRoot.querySelectorAll('.qa-btn-copy-recipe').forEach((btn) => {
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const text = decodeURIComponent(btn.dataset.recipe);
        navigator.clipboard.writeText(text);
        btn.innerText = '✅ Copied!';
        setTimeout(() => (btn.innerText = '📋 Copy Test Recipe'), 2000);
      };
    });

    // Bug Card Action Buttons
    uiRoot.querySelectorAll('.qa-btn-locate').forEach((btn) => {
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const b = state.bugs[parseInt(btn.dataset.index, 10)];
        if (b && b.element) {
          b.element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          b.element.classList.add('qa-flash-highlight');
          setTimeout(() => b.element.classList.remove('qa-flash-highlight'), 3500);
        }
      };
    });

    uiRoot.querySelectorAll('.qa-btn-copy-title').forEach((btn) => {
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const b = state.bugs[parseInt(btn.dataset.index, 10)];
        const formatted = currentProfile.formatTitle(OS_NAME, PAGE_AREA, b.area, b.title);
        navigator.clipboard.writeText(formatted);
        btn.innerText = 'Copied!';
        setTimeout(() => (btn.innerText = 'Copy Title'), 2000);
      };
    });

    uiRoot.querySelectorAll('.qa-btn-copy-steps').forEach((btn) => {
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const b = state.bugs[parseInt(btn.dataset.index, 10)];
        const stepsText = b.steps.map((s, idx) => `${idx + 1}. ${s}`).join('\n');
        navigator.clipboard.writeText(stepsText);
        btn.innerText = 'Copied!';
        setTimeout(() => (btn.innerText = 'Copy Steps'), 2000);
      };
    });

    uiRoot.querySelectorAll('.qa-btn-copy-all').forEach((btn) => {
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const b = state.bugs[parseInt(btn.dataset.index, 10)];
        const formatted = currentProfile.formatTitle(OS_NAME, PAGE_AREA, b.area, b.title);
        const fullReport =
          `Title:\n${formatted}\n\n` +
          `Platform: ${currentProfile.name}\n` +
          `Type: ${b.type}\n` +
          `Frequency: Every Time\n` +
          `Severity: ${b.severity}\n\n` +
          `Action Performed:\n${b.steps.map((s, idx) => `${idx + 1}. ${s}`).join('\n')}\n\n` +
          `Expected Result:\n${b.expected}\n\n` +
          `Actual Result:\n${b.actual}`;
        navigator.clipboard.writeText(fullReport);
        btn.innerText = '✅ Report Copied!';
        setTimeout(() => (btn.innerText = '📋 Copy Full Report'), 2000);
      };
    });
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.innerText = text || '';
    return div.innerHTML;
  }

  function resetAndRescan() {
    document.querySelectorAll('.qa-bug-highlight, .qa-flash-highlight').forEach((el) => {
      el.classList.remove('qa-bug-highlight', 'qa-flash-highlight');
    });
    state.bugs = [];
    triggerScan();
    renderUI();
  }

  function triggerScan() {
    evaluateOOS();
    checkMediaBugs();
    checkEncodingAndLeaks();
    checkPriceSorting();
    checkCartMath();
    checkCartCounterDesync();
    checkDeadLinks();
    injectActiveProbes();
  }

  // Auto-refresh when single-page application URL changes
  let lastObservedUrl = window.location.href;
  setInterval(() => {
    if (window.location.href !== lastObservedUrl) {
      lastObservedUrl = window.location.href;
      resetAndRescan();
    }
  }, 1000);

  const observer = new MutationObserver(() => triggerScan());
  observer.observe(document.body, { childList: true, subtree: true });
  window.addEventListener('scroll', triggerScan, { passive: true });

  setTimeout(() => {
    triggerScan();
    renderUI();
  }, 1000);
})();
