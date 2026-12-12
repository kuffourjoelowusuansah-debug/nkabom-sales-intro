(function (root) {
  'use strict';

  var PESEWAS_PER_SALE = 10;
  var DAYS_PER_MONTH = 30;

  // TODO: Replace with Joel's real WhatsApp number and email address
  var CONTACT_WHATSAPP_NUMBER = '233000000000';
  var CONTACT_EMAIL = 'hello@nkabomsales.example';

  var SHOP_CATALOG = [
    {
      id: 'milo-400',
      name: 'Milo Tin',
      size: '400g',
      price: 48.0,
      stock: 14,
      lowThreshold: 5,
      aliases: ['melo', 'meelo', 'milo tin', 'chocolate']
    },
    {
      id: 'milo-800',
      name: 'Milo Refill Pack',
      size: '800g',
      price: 86.0,
      stock: 6,
      lowThreshold: 4,
      aliases: ['melo', 'meelo', 'refill']
    },
    {
      id: 'milo-20',
      name: 'Milo Sachet',
      size: '20g (single)',
      price: 3.0,
      stock: 42,
      lowThreshold: 12,
      packLabel: 'From 20-sachet strip',
      aliases: ['melo', 'sashay', 'sachet']
    },
    {
      id: 'sachet-water-unit',
      name: 'Pure Sachet Water',
      size: '500ml (single)',
      price: 0.5,
      stock: 24,
      lowThreshold: 8,
      packLabel: 'Counts as 1 bag for billing (30 in bag)',
      aliases: ['water', 'pure water', 'sashay', 'sach']
    },
    {
      id: 'frytol-5l',
      name: 'Frytol Cooking Oil',
      size: '5 litre gallon',
      price: 215.0,
      stock: 3,
      lowThreshold: 4,
      aliases: ['frytal', 'oil', 'gallon']
    },
    {
      id: 'sachet-water-bag',
      name: 'Pure Sachet Water Bag',
      size: 'Bag of 30',
      price: 15.0,
      stock: 7,
      lowThreshold: 3,
      aliases: ['water', 'pure water', 'bag']
    },
    {
      id: 'indomie-70',
      name: 'Indomie Chicken',
      size: '70g standard',
      price: 7.5,
      stock: 36,
      lowThreshold: 10,
      aliases: ['indome', 'endomi', 'noodles', 'indomie']
    },
    {
      id: 'indomie-120',
      name: 'Indomie Super Pack',
      size: '120g large',
      price: 12.0,
      stock: 19,
      lowThreshold: 6,
      aliases: ['indome', 'endomi', 'noodles', 'superpack']
    },
    {
      id: 'ideal-milk',
      name: 'Ideal Evaporated Milk',
      size: '160g tin',
      price: 16.5,
      stock: 22,
      lowThreshold: 6,
      aliases: ['milk', 'tin milk', 'idel']
    },
    {
      id: 'peak-milk-sachet',
      name: 'Peak Milk Powder',
      size: '14g sachet',
      price: 2.5,
      stock: 50,
      lowThreshold: 15,
      packLabel: 'Sold single from packet',
      aliases: ['milk', 'peek', 'sashay']
    },
    {
      id: 'frytol-1l',
      name: 'Frytol Cooking Oil',
      size: '1 litre bottle',
      price: 46.0,
      stock: 8,
      lowThreshold: 4,
      aliases: ['frytal', 'oil', 'cooking oil']
    },
    {
      id: 'gino-70',
      name: 'Gino Tomato Paste',
      size: '70g sachet',
      price: 5.0,
      stock: 38,
      lowThreshold: 10,
      aliases: ['jeeno', 'tomato', 'paste']
    },
    {
      id: 'gino-400',
      name: 'Gino Tomato Paste',
      size: '400g tin',
      price: 26.0,
      stock: 9,
      lowThreshold: 4,
      aliases: ['jeeno', 'tomato', 'paste']
    },
    {
      id: 'geisha-125',
      name: 'Geisha Bath Soap',
      size: '125g bar',
      price: 11.0,
      stock: 4,
      lowThreshold: 5,
      aliases: ['gesha', 'soap']
    }
  ];

  function normalizeText(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function editDistance(a, b) {
    var m = a.length;
    var n = b.length;
    if (!m) return n;
    if (!n) return m;
    var prev = [];
    var curr = [];
    var i;
    var j;

    for (j = 0; j <= n; j += 1) {
      prev[j] = j;
    }
    for (i = 1; i <= m; i += 1) {
      curr[0] = i;
      for (j = 1; j <= n; j += 1) {
        var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        curr[j] = Math.min(
          curr[j - 1] + 1,
          prev[j] + 1,
          prev[j - 1] + cost
        );
      }
      for (j = 0; j <= n; j += 1) {
        prev[j] = curr[j];
      }
    }
    return prev[n];
  }

  function tokenMatchesWord(token, word) {
    if (!token || !word) return false;
    if (word.indexOf(token) !== -1 || (word.length >= 3 && token.indexOf(word) !== -1)) {
      return true;
    }
    if (token.length < 4 || word.length < 4) {
      return false;
    }
    var maxEdits = token.length >= 6 ? 2 : 1;
    var slice = word.length > token.length + 1 ? word.slice(0, token.length + 1) : word;
    return editDistance(token, word) <= maxEdits || editDistance(token, slice) <= 1;
  }

  function searchCatalog(items, query) {
    var list = Array.isArray(items) ? items : [];
    var cleaned = normalizeText(query);
    if (!cleaned) {
      return list.slice(0, 6);
    }

    var queryTokens = cleaned.split(' ');
    var directMatches = [];
    var fuzzyMatches = [];

    for (var i = 0; i < list.length; i += 1) {
      var item = list[i];
      var nameSizeText = normalizeText(item.name + ' ' + item.size);
      var nameSizeWords = nameSizeText.split(' ');
      var fullText = normalizeText(
        [item.name, item.size, (item.aliases || []).join(' ')].join(' ')
      );
      var words = fullText.split(' ');

      var allDirect = true;
      for (var d = 0; d < queryTokens.length; d += 1) {
        var dToken = queryTokens[d];
        var hitDirect = false;
        for (var nw = 0; nw < nameSizeWords.length; nw += 1) {
          if (nameSizeWords[nw].indexOf(dToken) !== -1) {
            hitDirect = true;
            break;
          }
        }
        if (!hitDirect) {
          allDirect = false;
          break;
        }
      }

      if (allDirect) {
        var directScore = normalizeText(item.name).indexOf(cleaned) === 0 ? 4 : 2;
        directMatches.push({ item: item, score: directScore, index: i });
        continue;
      }

      var allMatched = true;
      var fuzzyScore = fullText.indexOf(cleaned) !== -1 ? 2 : 0;

      for (var t = 0; t < queryTokens.length; t += 1) {
        var qt = queryTokens[t];
        var matchedToken = false;
        for (var w = 0; w < words.length; w += 1) {
          if (tokenMatchesWord(qt, words[w])) {
            matchedToken = true;
            if (words[w].indexOf(qt) === 0) {
              fuzzyScore += 2;
            } else if (words[w].indexOf(qt) !== -1) {
              fuzzyScore += 1;
            }
            break;
          }
        }
        if (!matchedToken) {
          allMatched = false;
          break;
        }
      }

      if (allMatched) {
        fuzzyMatches.push({ item: item, score: fuzzyScore, index: i });
      }
    }

    var chosen = directMatches.length ? directMatches : fuzzyMatches;
    chosen.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.index - b.index;
    });

    return chosen.map(function (entry) {
      return entry.item;
    });
  }

  function formatCedis(amount) {
    var num = Number(amount);
    if (!isFinite(num) || num < 0) num = 0;
    return 'GH\u20B5 ' + num.toFixed(2);
  }

  function calculateMonthlyCost(salesPerDay, daysInMonth) {
    var count = Number(salesPerDay);
    if (!isFinite(count) || count < 0) count = 0;
    var days = Number(daysInMonth) > 0 ? Number(daysInMonth) : DAYS_PER_MONTH;
    var dailyFee = (count * PESEWAS_PER_SALE) / 100;
    var monthlyFee = dailyFee * days;
    return {
      salesPerDay: count,
      dailyFee: Number(dailyFee.toFixed(2)),
      monthlyFee: Number(monthlyFee.toFixed(2)),
      dailyFormatted: formatCedis(dailyFee),
      monthlyFormatted: formatCedis(monthlyFee)
    };
  }

  function buildEarlyAccessMessage(details) {
    var info = details || {};
    var shopType = String(info.shopType || 'Provision shop or mini-mart').trim();
    var shopName = String(info.shopName || '').trim();
    var location = String(info.location || '').trim();
    var lines = ['Hello Joel, I would like early access to Nkabom Sales.'];
    if (shopName) {
      lines.push('Shop name: ' + shopName);
    }
    lines.push('Shop type: ' + shopType);
    if (location) {
      lines.push('Location: ' + location);
    }
    lines.push('Please let me know when testing starts.');
    return lines.join('\n');
  }

  function cloneCatalog() {
    return SHOP_CATALOG.map(function (item) {
      return {
        id: item.id,
        name: item.name,
        size: item.size,
        price: item.price,
        stock: item.stock,
        lowThreshold: item.lowThreshold,
        packLabel: item.packLabel || '',
        aliases: item.aliases.slice()
      };
    });
  }

  function initHeaderNav() {
    var footerYear = document.getElementById('footer-year');
    if (footerYear) {
      footerYear.textContent = String(new Date().getFullYear());
    }

    var navToggle = document.getElementById('nav-toggle');
    var mobileNav = document.getElementById('mobile-nav');
    if (!navToggle || !mobileNav) return;

    navToggle.addEventListener('click', function () {
      var isOpen = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
      navToggle.setAttribute('aria-label', isOpen ? 'Open menu' : 'Close menu');
      mobileNav.hidden = isOpen;
    });

    var mobileLinks = mobileNav.querySelectorAll('a');
    for (var i = 0; i < mobileLinks.length; i += 1) {
      mobileLinks[i].addEventListener('click', function () {
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.setAttribute('aria-label', 'Open menu');
        mobileNav.hidden = true;
      });
    }
  }

  function initHeroDemo() {
    var searchInput = document.getElementById('demo-search-input');
    var resultsList = document.getElementById('demo-results-list');
    if (!searchInput || !resultsList) return;

    var catalog = cloneCatalog();
    var demoSalesCount = 0;
    var demoTotalEarned = 0;

    var resultsCountEl = document.getElementById('demo-results-count');
    var emptyBox = document.getElementById('demo-empty');
    var emptyText = document.getElementById('demo-empty-text');
    var clearBtn = document.getElementById('demo-clear-btn');
    var resetBtn = document.getElementById('demo-reset-btn');
    var totalEarnedEl = document.getElementById('demo-total-earned');
    var salesCountEl = document.getElementById('demo-sales-count');
    var quickBtns = document.querySelectorAll('.demo-quick-btn');

    function updateQuickHighlights(activeQuery) {
      var clean = normalizeText(activeQuery);
      for (var i = 0; i < quickBtns.length; i += 1) {
        var btnQuery = normalizeText(quickBtns[i].getAttribute('data-query'));
        if (clean && clean === btnQuery) {
          quickBtns[i].classList.add('is-active');
        } else {
          quickBtns[i].classList.remove('is-active');
        }
      }
    }

    function renderDemo() {
      var query = searchInput.value || '';
      var matches = searchCatalog(catalog, query);
      var visible = matches.slice(0, 5);

      updateQuickHighlights(query);
      resultsList.innerHTML = '';

      if (resultsCountEl) {
        if (!normalizeText(query)) {
          resultsCountEl.textContent = 'Showing ' + visible.length + ' of ' + catalog.length + ' sample shop items';
        } else {
          resultsCountEl.textContent = matches.length + (matches.length === 1 ? ' item matched' : ' items matched');
        }
      }

      if (!visible.length) {
        if (emptyBox && emptyText) {
          emptyText.textContent = 'No item matched \u201C' + query.trim() + '\u201D. Try \u201Cmilo\u201D, \u201Cmilk\u201D, or \u201Csachet\u201D.';
          emptyBox.hidden = false;
        }
      } else {
        if (emptyBox) emptyBox.hidden = true;

        for (var i = 0; i < visible.length; i += 1) {
          var item = visible[i];
          var li = document.createElement('li');
          li.className = 'demo-item';

          var info = document.createElement('div');
          info.className = 'demo-item-info';

          var title = document.createElement('div');
          title.className = 'demo-item-title';

          var nameSpan = document.createElement('span');
          nameSpan.textContent = item.name;
          var sizeSpan = document.createElement('span');
          sizeSpan.className = 'demo-item-size';
          sizeSpan.textContent = '\u00B7 ' + item.size;
          title.appendChild(nameSpan);
          title.appendChild(sizeSpan);

          var stock = document.createElement('div');
          stock.className = 'demo-item-stock';
          if (item.stock <= 0) {
            stock.className += ' is-out';
            stock.textContent = 'Out of stock';
          } else if (item.stock <= item.lowThreshold) {
            stock.className += ' is-low';
            stock.textContent = 'Low stock \u00B7 ' + item.stock + ' left';
          } else {
            stock.textContent = item.stock + ' in stock';
          }
          if (item.packLabel) {
            stock.textContent += ' \u00B7 ' + item.packLabel;
          }

          info.appendChild(title);
          info.appendChild(stock);

          var actions = document.createElement('div');
          actions.className = 'demo-item-actions';

          var priceTag = document.createElement('span');
          priceTag.className = 'price-tag';
          priceTag.textContent = formatCedis(item.price);

          var sellBtn = document.createElement('button');
          sellBtn.type = 'button';
          sellBtn.className = 'demo-sell-btn';
          sellBtn.setAttribute('data-item-id', item.id);
          sellBtn.setAttribute('aria-label', 'Record 1 sale of ' + item.name + ' ' + item.size);
          sellBtn.textContent = item.stock > 0 ? 'Sell 1' : 'Empty';
          sellBtn.disabled = item.stock <= 0;

          actions.appendChild(priceTag);
          actions.appendChild(sellBtn);

          li.appendChild(info);
          li.appendChild(actions);
          resultsList.appendChild(li);
        }
      }

      if (totalEarnedEl) totalEarnedEl.textContent = formatCedis(demoTotalEarned);
      if (salesCountEl) {
        salesCountEl.textContent = demoSalesCount + (demoSalesCount === 1 ? ' sale recorded' : ' sales recorded');
      }
    }

    searchInput.addEventListener('input', renderDemo);

    resultsList.addEventListener('click', function (event) {
      var target = event.target;
      if (!target || !target.closest) return;
      var btn = target.closest('.demo-sell-btn');
      if (!btn) return;
      var itemId = btn.getAttribute('data-item-id');
      for (var i = 0; i < catalog.length; i += 1) {
        if (catalog[i].id === itemId && catalog[i].stock > 0) {
          catalog[i].stock -= 1;
          demoSalesCount += 1;
          demoTotalEarned += catalog[i].price;
          break;
        }
      }
      renderDemo();
    });

    for (var q = 0; q < quickBtns.length; q += 1) {
      quickBtns[q].addEventListener('click', function () {
        searchInput.value = this.getAttribute('data-query') || '';
        renderDemo();
        searchInput.focus();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        searchInput.value = '';
        renderDemo();
        searchInput.focus();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        catalog = cloneCatalog();
        demoSalesCount = 0;
        demoTotalEarned = 0;
        searchInput.value = '';
        renderDemo();
      });
    }

    renderDemo();
  }

  function initOfflineSimulator() {
    var modeBtns = document.querySelectorAll('.sim-mode-btn');
    var recordBtn = document.getElementById('sim-record-btn');
    var statusText = document.getElementById('sim-queue-status');
    var countText = document.getElementById('sim-queue-count');
    if (!modeBtns.length || !recordBtn || !statusText || !countText) return;

    var isOffline = true;
    var queuedSales = 2;

    function renderSim() {
      for (var i = 0; i < modeBtns.length; i += 1) {
        var mode = modeBtns[i].getAttribute('data-mode');
        if ((mode === 'offline' && isOffline) || (mode === 'online' && !isOffline)) {
          modeBtns[i].classList.add('is-active');
        } else {
          modeBtns[i].classList.remove('is-active');
        }
      }

      if (isOffline) {
        statusText.className = 'offline-queue-state is-offline';
        statusText.textContent = 'Offline \u00B7 Saved safely on your Android phone';
        countText.textContent = queuedSales + (queuedSales === 1 ? ' sale waiting to sync' : ' sales waiting to sync');
      } else {
        queuedSales = 0;
        statusText.className = 'offline-queue-state';
        statusText.textContent = 'Back online \u00B7 All shop records synced';
        countText.textContent = '0 waiting to sync';
      }
    }

    for (var i = 0; i < modeBtns.length; i += 1) {
      modeBtns[i].addEventListener('click', function () {
        isOffline = this.getAttribute('data-mode') === 'offline';
        renderSim();
      });
    }

    recordBtn.addEventListener('click', function () {
      if (isOffline) {
        queuedSales += 1;
      }
      renderSim();
    });

    renderSim();
  }

  function initPricingCalculator() {
    var slider = document.getElementById('sales-slider');
    if (!slider) return;

    var salesDisplay = document.getElementById('calc-sales-display');
    var dailyCostEl = document.getElementById('calc-daily-cost');
    var monthlyCostEl = document.getElementById('calc-monthly-cost');
    var presetBtns = document.querySelectorAll('.preset-btn');

    function updateCalculator(value) {
      var res = calculateMonthlyCost(value, DAYS_PER_MONTH);
      if (salesDisplay) salesDisplay.textContent = res.salesPerDay + ' sales / day';
      if (dailyCostEl) dailyCostEl.textContent = res.dailyFormatted;
      if (monthlyCostEl) monthlyCostEl.textContent = res.monthlyFormatted;
      for (var p = 0; p < presetBtns.length; p += 1) {
        var presetVal = Number(presetBtns[p].getAttribute('data-sales'));
        if (presetVal === res.salesPerDay) {
          presetBtns[p].classList.add('is-active');
        } else {
          presetBtns[p].classList.remove('is-active');
        }
      }
    }

    slider.addEventListener('input', function () {
      updateCalculator(this.value);
    });
    updateCalculator(slider.value);

    for (var p = 0; p < presetBtns.length; p += 1) {
      presetBtns[p].addEventListener('click', function () {
        var val = this.getAttribute('data-sales');
        if (val) {
          slider.value = val;
          updateCalculator(val);
        }
      });
    }
  }

  function initContactBuilder() {
    var shopTypeEl = document.getElementById('contact-shop-type');
    var shopNameEl = document.getElementById('contact-shop-name');
    var locationEl = document.getElementById('contact-location');
    var previewEl = document.getElementById('contact-preview');
    var waBtn = document.getElementById('contact-whatsapp-btn');
    var emailBtn = document.getElementById('contact-email-btn');

    if (!shopTypeEl || !previewEl || !waBtn || !emailBtn) return;

    function updateLinks() {
      var msg = buildEarlyAccessMessage({
        shopType: shopTypeEl.value,
        shopName: shopNameEl ? shopNameEl.value : '',
        location: locationEl ? locationEl.value : ''
      });
      previewEl.textContent = msg;
      waBtn.href = 'https://wa.me/' + CONTACT_WHATSAPP_NUMBER + '?text=' + encodeURIComponent(msg);
      emailBtn.href =
        'mailto:' +
        CONTACT_EMAIL +
        '?subject=' +
        encodeURIComponent('Early access request for Nkabom Sales') +
        '&body=' +
        encodeURIComponent(msg);
    }

    shopTypeEl.addEventListener('change', updateLinks);
    if (shopNameEl) shopNameEl.addEventListener('input', updateLinks);
    if (locationEl) locationEl.addEventListener('input', updateLinks);
    updateLinks();
  }

  function initSite() {
    if (typeof document === 'undefined') return;
    initHeaderNav();
    initHeroDemo();
    initOfflineSimulator();
    initPricingCalculator();
    initContactBuilder();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initSite);
    } else {
      initSite();
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      SHOP_CATALOG: SHOP_CATALOG,
      searchCatalog: searchCatalog,
      calculateMonthlyCost: calculateMonthlyCost,
      formatCedis: formatCedis,
      buildEarlyAccessMessage: buildEarlyAccessMessage
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
