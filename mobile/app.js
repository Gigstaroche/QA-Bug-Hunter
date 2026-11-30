/**
 * QA Bug Hunter Mobile Pro v2.2.0
 * The Autonomous Mobile QA Co-Pilot for uTest & Digivante Native App Testing
 */

(function () {
  'use strict';

  // State
  const state = {
    platform: 'utest', // 'utest' | 'digivante'
    os: 'Android 14',
    appName: 'Target App',
    activeTab: 'tab-report',
    playbookFilter: 'all',
    lastGeneratedReport: null
  };

  // Register PWA Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // Sanitizer strictly per uTest Rule 3.4 (Zero quotes, zero apostrophes, zero backticks)
  function cleanText(str) {
    if (!str) return '';
    return str
      .replace(/['"“”‘’`«»]/g, '')
      .replace(/[<>]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const BANNED_STEP_WORDS = /\b(observe|check if|check whether|check that|check|view result|view|find|see if|see that|see|pay attention to|pay attention|notice that|notice)\b/gi;

  function sanitizeStep(step, idx) {
    if (!step) return '';
    let cleaned = cleanText(step);
    if (idx > 0) {
      cleaned = cleaned.replace(/https?:\/\/[^\s)]+/gi, '').replace(/\s*:\s*$/, '').trim();
    }
    cleaned = cleaned.replace(BANNED_STEP_WORDS, '').replace(/\s+/g, ' ').trim();
    cleaned = cleaned.replace(/[:\-,\s]+$/, '').trim();
    return cleaned;
  }

  // -------------------------------------------------------------
  // Universal Mobile Exploits Playbook (25+ High-Yield Mobile Bug Recipes)
  // -------------------------------------------------------------
  const MOBILE_PLAYBOOK = [
    // Mobile Edge Cases
    {
      id: 'mob-process-death',
      category: 'mobile',
      area: 'Cart & Checkout',
      title: 'App Backgrounding and Process Death Clears Active Cart State',
      difficulty: 'High-Yield (Mobile Lifecycle)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Tap the first product card on the homepage',
        'Tap Add to Bag',
        'Press the device Home button to send the app to background for 30 seconds',
        'Tap the [App Name] app icon to resume the application'
      ],
      expected: 'The shopping bag retains added items and previous session state upon resuming.',
      actual: 'The shopping bag resets to empty and the session state is lost after backgrounding.'
    },
    {
      id: 'mob-airplane-mode',
      category: 'mobile',
      area: 'Checkout',
      title: 'Network Loss During Order Submission Triggers Infinite Spinner Without Retry',
      difficulty: 'Critical (Network Resilience)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Add any item to the shopping bag and proceed to Checkout',
        'Swipe down from the top of the screen to open quick settings',
        'Tap the Airplane Mode toggle to disconnect internet connection',
        'Tap the Place Order button'
      ],
      expected: 'A user-friendly network offline error banner is displayed with a Retry option.',
      actual: 'The screen freezes indefinitely on a loading spinner with no error message.'
    },
    {
      id: 'mob-keyboard-overlap',
      category: 'mobile',
      area: 'Checkout',
      title: 'Soft Keyboard Obscures Primary Submit Action Button in Form',
      difficulty: 'Common (UI / Layout)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Navigate to the delivery address entry screen',
        'Tap into the Postal Code text input field at the bottom of the form'
      ],
      expected: 'The screen viewport scrolls smoothly upward so the input field and Continue button remain visible.',
      actual: 'The native Android soft keyboard covers the input field and blocks the Continue button.'
    },
    {
      id: 'mob-orientation-flip',
      category: 'mobile',
      area: 'Product Details',
      title: 'Device Rotation While Modal Dialog Is Open Dismisses Dialog Without Saving',
      difficulty: 'High-Yield (Configuration Change)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Tap on any product card to open Product Details',
        'Tap the Size Guide link to open the modal overlay',
        'Rotate the mobile device from Portrait to Landscape orientation'
      ],
      expected: 'The Size Guide modal remains open and adapts smoothly to landscape orientation.',
      actual: 'The modal dialog dismisses automatically and user view resets to the top of the page.'
    },
    {
      id: 'mob-permission-denial',
      category: 'mobile',
      area: 'Search',
      title: 'Denying Camera Permission Triggers App Crash Instead of Informative Prompt',
      difficulty: 'Critical (Permissions)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Tap the Barcode / Camera Search icon in the search bar',
        'Tap Deny on the native system camera permission dialog'
      ],
      expected: 'An informative message explains that camera access is required with an option to enable in settings.',
      actual: 'The application crashes immediately and closes to the Android home screen.'
    },
    {
      id: 'mob-dark-mode-contrast',
      category: 'mobile',
      area: 'Homepage',
      title: 'System Dark Mode Inverts Background But Leaves Text in Low Contrast Color',
      difficulty: 'Visual (Accessibility)',
      steps: [
        'Enable system Dark Mode in Android device settings',
        'Open the [App Name] app on [OS]',
        'Scroll down to promotional banner carousels and promotional badges'
      ],
      expected: 'All copy text colors dynamically adjust to maintain high contrast readability against dark backgrounds.',
      actual: 'Headings and badge text render in dark grey on black background making text unreadable.'
    },
    {
      id: 'mob-double-tap-race',
      category: 'mobile',
      area: 'Cart',
      title: 'Rapid Double Tap on Quantity Plus Button Triggers Out of Sync Multiplier',
      difficulty: 'High (Race Condition)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Tap the Shopping Bag icon in the header',
        'Double tap the quantity plus button rapidly'
      ],
      expected: 'The quantity increments smoothly by 1 per verified request with a debounce throttle.',
      actual: 'The counter skips increments and displays an inconsistent price subtotal.'
    },

    // Cart & Checkout
    {
      id: 'cart-bag-counter-desync',
      category: 'cart',
      area: 'Homepage',
      title: 'Shopping Bag Header Counter Badge Displays 1 After Removing All Items',
      difficulty: 'High-Yield (Logic / State) — Auto-Probed',
      steps: [
        'Open the [App Name] app on [OS]',
        'Tap on any product card',
        'Tap Add to Bag',
        'Tap the Shopping Bag icon in the top header',
        'Tap the Remove button to delete the item from the bag',
        'Tap the back arrow or store logo to navigate back to the Homepage'
      ],
      expected: 'The shopping bag counter icon in the top header updates to 0 after all items are removed.',
      actual: 'The shopping bag counter icon continues to display the previous count badge of 1.'
    },
    {
      id: 'cart-shipping-contradiction',
      category: 'cart',
      area: 'Shopping Bag',
      title: 'Free Delivery Banner Text Contradicts Applied Shipping Fee',
      difficulty: 'High-Yield (Financial)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Add items qualifying for free shipping to the shopping bag',
        'Tap the Shopping Bag icon in the header',
        'Scroll down to the order summary breakdown'
      ],
      expected: 'Delivery charge displays 0.00 when the cart total exceeds the free delivery threshold.',
      actual: 'A standard shipping fee is still added to the total despite the free delivery banner.'
    },
    {
      id: 'cart-payment-option-broken',
      category: 'cart',
      area: 'Checkout',
      title: 'Selected Payment Gateway Option Fails to Load or Freezes on Tap',
      difficulty: 'Critical (Payment Integration)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Proceed through Checkout to the payment selection screen',
        'Tap the alternative payment method option'
      ],
      expected: 'The payment gateway sheet or authentication modal opens smoothly.',
      actual: 'The payment option is unresponsive or freezes with a permanent loading indicator.'
    },
    {
      id: 'cart-wishlist-qty-drop',
      category: 'cart',
      area: 'Shopping Bag',
      title: 'Item Quantity Decreases to 1 When Moved from Wishlist to Shopping Bag',
      difficulty: 'High (State Mutation)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Add a product to the shopping bag with quantity set to 2',
        'Tap the Move to Wishlist icon on the item',
        'Tap the Wishlist icon in the header',
        'Tap Move to Bag'
      ],
      expected: 'The item returns to the shopping bag with its previously selected quantity of 2.',
      actual: 'The item quantity resets to 1 in the shopping bag.'
    },

    // Product Details Page (PDP)
    {
      id: 'pdp-currency-mismatch',
      category: 'pdp',
      area: 'Product Details',
      title: 'Product Price Displays in Default Store Currency While Store Is Set to Local Currency',
      difficulty: 'High-Yield (Localization)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Select a non-default regional country or currency setting in account preferences',
        'Tap on any product tile from the category list',
        'Scroll to the product price display'
      ],
      expected: 'The product price displays consistently in the selected localized currency.',
      actual: 'The product price reverts to the default store base currency symbol.'
    },
    {
      id: 'pdp-swatch-image-freeze',
      category: 'pdp',
      area: 'Product Details',
      title: 'Tapping Color Swatch Fails to Update Product Image Gallery',
      difficulty: 'High-Yield (Visual)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Navigate to any product detail screen offering multiple color variants',
        'Tap the second color swatch'
      ],
      expected: 'The main product image carousel updates to showcase the selected color variant.',
      actual: 'The image carousel remains stuck displaying the initial default color image.'
    },
    {
      id: 'pdp-size-unit-swap',
      category: 'pdp',
      area: 'Product Details',
      title: 'Size Guide Modal Unit Toggle Fails to Convert Measurements',
      difficulty: 'Medium (Functional)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Tap on any apparel product to open Product Details',
        'Tap the Size Guide link to open modal dialog',
        'Tap the IN (Inches) measurement unit toggle button'
      ],
      expected: 'All measurement numbers in the size guide table recalculate to inch measurements.',
      actual: 'The table values remain in centimeter values despite selecting the inches unit.'
    },
    {
      id: 'pdp-write-review-unresponsive',
      category: 'pdp',
      area: 'Product Details',
      title: 'Write a Review Button Fails to Respond to Tap Interaction',
      difficulty: 'Medium (Functional)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Navigate to any product detail screen',
        'Scroll down to the Reviews section',
        'Tap the Write a Review button'
      ],
      expected: 'The review submission form or rating modal opens.',
      actual: 'The Write a Review button does not trigger any action.'
    },
    {
      id: 'pdp-notify-me-broken',
      category: 'pdp',
      area: 'Product Details',
      title: 'Out of Stock Notify Me Button Fails to Open Notification Prompt',
      difficulty: 'Medium (Functional)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Navigate to an out-of-stock product size or item',
        'Tap the Notify Me When in Stock button'
      ],
      expected: 'An email or push notification subscription prompt opens.',
      actual: 'The button does not trigger any response or visual confirmation.'
    },

    // Catalog & Search (PLP)
    {
      id: 'plp-color-filter-leak',
      category: 'plp',
      area: 'Category Listing',
      title: 'Color Filter Selection Displays Non-Matching Colored Product Items',
      difficulty: 'High-Yield (Filtering) — High Priority',
      steps: [
        'Open the [App Name] app on [OS]',
        'Tap on any apparel category to open the product listing',
        'Tap the Filters button',
        'Tap the Colour filter and select a specific colour',
        'Tap Apply Filters',
        'Scroll down through the filtered results grid'
      ],
      expected: 'Only products corresponding to the selected colour filter are displayed in the grid.',
      actual: 'Products of completely different and non-matching colors appear in the filtered results.'
    },
    {
      id: 'plp-price-range-offset',
      category: 'plp',
      area: 'Category Listing',
      title: 'Price Range Filter Excludes Products Below Lower Threshold',
      difficulty: 'High-Yield (Filtering)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Open any category listing screen',
        'Tap the Filters button',
        'Select the lowest tier price filter option',
        'Tap Apply Filters'
      ],
      expected: 'All items priced from zero up to the maximum threshold are displayed.',
      actual: 'Items in the lowest price bracket are omitted from the filtered grid.'
    },
    {
      id: 'plp-sort-inversion',
      category: 'plp',
      area: 'Category Listing',
      title: 'Price Sort Orders Lowest to Highest When Selecting Price High to Low',
      difficulty: 'High-Yield (Sorting)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Open any category listing screen',
        'Tap the Sort dropdown',
        'Tap the Price High to Low option'
      ],
      expected: 'Products sort descending from highest price to lowest price.',
      actual: 'Products sort in reverse order with the lowest price items appearing first.'
    },
    {
      id: 'plp-sku-search-failure',
      category: 'plp',
      area: 'Search',
      title: 'Search Bar Fails to Return Results for Exact Valid Product Code or SKU',
      difficulty: 'High (Search Engine)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Tap into the search input field at the top of the screen',
        'Type an exact valid product code or SKU number into the search field',
        'Tap the Search key on the keyboard'
      ],
      expected: 'The specific product matching the code is displayed in search results or opened directly.',
      actual: 'The search returns zero results with a no products found message.'
    },
    {
      id: 'plp-sale-badge-no-discount',
      category: 'plp',
      area: 'Category Listing',
      title: 'Product Tile Displays On Sale Badge Without Showing Discounted Price',
      difficulty: 'Medium (Pricing Logic)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Tap on the Sale or Offers category',
        'Scroll through the product grid'
      ],
      expected: 'Products bearing a sale badge display an original strikethrough price alongside the reduced price.',
      actual: 'Product tile displays a sale badge but shows only one standard non-discounted price.'
    },

    // Account & Auth
    {
      id: 'acct-store-map-error',
      category: 'auth',
      area: 'Store Finder',
      title: 'Store Locator Map Displays API Credential Authentication Failure',
      difficulty: 'Medium (API Integration)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Tap the Store Finder or Our Stores menu item',
        'Tap the Search button'
      ],
      expected: 'The interactive map loads correctly and displays nearby store locations.',
      actual: 'The map area displays an API credential error message preventing map tiles from rendering.'
    },
    {
      id: 'acct-icons-disappear-login',
      category: 'auth',
      area: 'Header Navigation',
      title: 'Header Navigation Icons Disappear After User Logs In',
      difficulty: 'High (State Transition)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Tap the Sign In link',
        'Type valid login credentials into the email and password fields',
        'Tap Sign In'
      ],
      expected: 'Header navigation items update to display account status while retaining navigation icons.',
      actual: 'The Wishlist and Account navigation icons disappear completely from the header.'
    },
    {
      id: 'acct-undefined-heading',
      category: 'auth',
      area: 'Category Menu',
      title: 'Raw JavaScript Keyword undefined Displayed as Category Group Heading',
      difficulty: 'Low (Content / Data Leak)',
      steps: [
        'Open the [App Name] app on [OS]',
        'Tap the hamburger navigation menu icon to open categories',
        'Scroll down through the category group headings'
      ],
      expected: 'All category headings display verified localized strings.',
      actual: 'Category group heading literally displays the text undefined.'
    }
  ];

  // -------------------------------------------------------------
  // UI Handlers & Formatting
  // -------------------------------------------------------------

  function initUI() {
    // Select elements
    const platformBtn = document.getElementById('btn-toggle-platform');
    const platformIcon = document.getElementById('platform-icon');
    const platformName = document.getElementById('platform-name');
    const selectOS = document.getElementById('select-os');
    const inputApp = document.getElementById('input-app-name');

    const navTabs = document.querySelectorAll('.nav-tab');
    const tabContents = document.querySelectorAll('.tab-content');

    const bugArea = document.getElementById('bug-area');
    const bugSeverity = document.getElementById('bug-severity');
    const bugDesc = document.getElementById('bug-desc');
    const bugSteps = document.getElementById('bug-steps');
    const bugExpected = document.getElementById('bug-expected');
    const bugActual = document.getElementById('bug-actual');

    const btnGenerate = document.getElementById('btn-generate-report');
    const previewCard = document.getElementById('preview-card');
    const outTitle = document.getElementById('out-title');
    const charCountBadge = document.getElementById('title-char-count');

    const btnCopyTitle = document.getElementById('btn-copy-title');
    const btnCopySteps = document.getElementById('btn-copy-steps');
    const btnCopyFull = document.getElementById('btn-copy-full');

    // Quick Step Helper buttons
    document.getElementById('btn-add-step-tap').onclick = () => appendStep('Tap ');
    document.getElementById('btn-add-step-swipe').onclick = () => appendStep('Swipe down ');
    document.getElementById('btn-add-step-type').onclick = () => appendStep('Type  into field');
    document.getElementById('btn-add-step-back').onclick = () => appendStep('Tap the back arrow to return to ');

    function appendStep(text) {
      const current = bugSteps.value.trim();
      const lines = current ? current.split('\n') : [];
      const nextNum = lines.length + 1;
      bugSteps.value = current ? `${current}\n${nextNum}. ${text}` : `${nextNum}. ${text}`;
      bugSteps.focus();
    }

    // Platform switcher
    platformBtn.onclick = () => {
      state.platform = state.platform === 'utest' ? 'digivante' : 'utest';
      if (state.platform === 'utest') {
        platformIcon.innerText = '🌐';
        platformName.innerText = 'uTest Mode';
        document.getElementById('rule-badge').innerText = 'Track 17 Strict';
      } else {
        platformIcon.innerText = '🛡️';
        platformName.innerText = 'Digivante Mode';
        document.getElementById('rule-badge').innerText = 'Page > Area > Desc';
      }
      generateReport();
    };

    selectOS.onchange = (e) => {
      state.os = e.target.value;
      generateReport();
    };

    inputApp.oninput = (e) => {
      state.appName = e.target.value.trim() || 'Target App';
    };

    // Bottom Tab navigation
    navTabs.forEach((tab) => {
      tab.onclick = () => {
        navTabs.forEach((t) => t.classList.remove('active'));
        tabContents.forEach((c) => c.classList.remove('active'));
        tab.classList.add('active');
        const targetId = tab.dataset.tab;
        document.getElementById(targetId).classList.add('active');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };
    });

    // Generate & Sanitize Report
    btnGenerate.onclick = generateReport;

    function generateReport() {
      const os = state.os;
      const area = cleanText(bugArea.value) || 'Homepage';
      const desc = cleanText(bugDesc.value) || 'Defect observed';
      const sev = bugSeverity.value;

      // Title Generation
      let title = '';
      if (state.platform === 'utest') {
        // Track 17 Point 1.2: OS - Area - Description (No brackets, no quotes, <85 chars)
        title = `${os} - ${area} - ${desc}`;
      } else {
        // Digivante: Page > Area > Description
        title = `${area} > ${desc}`;
      }

      // Steps sanitization
      const rawSteps = bugSteps.value.split('\n').filter((l) => l.trim().length > 0);
      const cleanSteps = [];

      // Step 1: Entry Point (Rule 3.3)
      if (rawSteps.length === 0 || !rawSteps[0].toLowerCase().includes('open')) {
        cleanSteps.push(`1. Open the ${state.appName} app on ${os}`);
      }

      rawSteps.forEach((raw, i) => {
        // Strip existing numbers
        const stepBody = raw.replace(/^\d+[\.\)]\s*/, '').trim();
        if (stepBody.toLowerCase().includes('open the') && cleanSteps.length > 0) return;
        const cleaned = sanitizeStep(stepBody, cleanSteps.length);
        if (cleaned.length > 2) {
          cleanSteps.push(`${cleanSteps.length + 1}. ${cleaned}`);
        }
      });

      const expected = cleanText(bugExpected.value) || 'The element functions properly without state corruption.';
      const actual = cleanText(bugActual.value) || 'The element fails to update state as observed.';

      state.lastGeneratedReport = {
        title,
        steps: cleanSteps.join('\n'),
        expected,
        actual,
        severity: sev,
        os,
        area
      };

      outTitle.innerText = title;
      charCountBadge.innerText = `${title.length} chars`;
      if (title.length > 85 && state.platform === 'utest') {
        charCountBadge.className = 'badge badge-rose';
        charCountBadge.innerText = `${title.length} chars (Limit: 85!)`;
      } else {
        charCountBadge.className = 'badge badge-green';
      }

      previewCard.style.display = 'block';
      previewCard.scrollIntoView({ behavior: 'smooth' });
    }

    // Copy Handlers
    btnCopyTitle.onclick = () => {
      if (!state.lastGeneratedReport) return;
      navigator.clipboard.writeText(state.lastGeneratedReport.title);
      flashBtn(btnCopyTitle, 'Copied!');
    };

    btnCopySteps.onclick = () => {
      if (!state.lastGeneratedReport) return;
      navigator.clipboard.writeText(state.lastGeneratedReport.steps);
      flashBtn(btnCopySteps, 'Copied!');
    };

    btnCopyFull.onclick = () => {
      if (!state.lastGeneratedReport) return;
      const r = state.lastGeneratedReport;
      const fullText =
        `Issue Title:\n${r.title}\n\n` +
        `Environment:\n${r.os}\n\n` +
        `Severity:\n${r.severity}\n\n` +
        `Action Performed:\n${r.steps}\n\n` +
        `Expected Result:\n${r.expected}\n\n` +
        `Actual Result:\n${r.actual}`;
      navigator.clipboard.writeText(fullText);
      flashBtn(btnCopyFull, '✅ Full Report Copied!');
    };

    function flashBtn(btn, text) {
      const orig = btn.innerText;
      btn.innerText = text;
      setTimeout(() => (btn.innerText = orig), 2000);
    }

    // Render Playbook
    renderPlaybook();
    initPlaybookFilters();
  }

  // -------------------------------------------------------------
  // Playbook Rendering & Applying to Report Builder
  // -------------------------------------------------------------
  function renderPlaybook(filter = 'all') {
    const list = document.getElementById('playbook-list');
    list.innerHTML = '';

    const filtered = filter === 'all'
      ? MOBILE_PLAYBOOK
      : MOBILE_PLAYBOOK.filter((item) => item.category === filter);

    filtered.forEach((recipe, idx) => {
      const card = document.createElement('div');
      card.className = 'recipe-card';

      // Format steps replacing [App Name] and [OS] dynamically
      const formattedSteps = recipe.steps
        .map((s, i) => `${i + 1}. ${s.replace(/\[App Name\]/g, state.appName).replace(/\[OS\]/g, state.os)}`)
        .join('\n');

      card.innerHTML = `
        <div class="recipe-header">
          <div class="recipe-title">#${idx + 1}. ${recipe.title}</div>
          <span class="badge badge-blue">${recipe.difficulty}</span>
        </div>
        <pre class="recipe-steps-pre">${formattedSteps}</pre>
        <div class="action-row">
          <button type="button" class="btn btn-secondary btn-copy-rec-steps" style="flex: 1;">Copy Steps</button>
          <button type="button" class="btn btn-primary btn-apply-recipe" style="flex: 1.5;">⚡ Apply to Report</button>
        </div>
      `;

      card.querySelector('.btn-copy-rec-steps').onclick = (e) => {
        navigator.clipboard.writeText(formattedSteps);
        e.target.innerText = 'Copied!';
        setTimeout(() => (e.target.innerText = 'Copy Steps'), 2000);
      };

      card.querySelector('.btn-apply-recipe').onclick = () => {
        applyRecipeToForm(recipe, formattedSteps);
      };

      list.appendChild(card);
    });
  }

  function applyRecipeToForm(recipe, formattedSteps) {
    document.getElementById('bug-area').value = recipe.area;
    document.getElementById('bug-desc').value = recipe.title;
    document.getElementById('bug-steps').value = formattedSteps;
    document.getElementById('bug-expected').value = recipe.expected;
    document.getElementById('bug-actual').value = recipe.actual;

    // Switch to Report Tab
    document.querySelectorAll('.nav-tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));
    document.querySelector('[data-tab="tab-report"]').classList.add('active');
    document.getElementById('tab-report').classList.add('active');

    // Trigger generate
    document.getElementById('btn-generate-report').click();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function initPlaybookFilters() {
    const pills = document.querySelectorAll('#playbook-filter-bar .filter-pill');
    pills.forEach((p) => {
      p.onclick = () => {
        pills.forEach((pill) => pill.classList.remove('active'));
        p.classList.add('active');
        renderPlaybook(p.dataset.filter);
      };
    });
  }

  // Global logcat helper
  window.copyLogCmd = function (id) {
    const pre = document.getElementById(id);
    if (!pre) return;
    navigator.clipboard.writeText(pre.innerText);
    alert('Copied ADB Command to clipboard!\n\nPaste in terminal/PowerShell connected to your phone.');
  };

  // Run when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initUI);
  } else {
    initUI();
  }
})();
