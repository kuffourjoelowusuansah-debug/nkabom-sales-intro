/* ==========================================================================
   Nkabom Sales — intro site script (vanilla JS, no build step)
   ========================================================================== */
(function (root) {
  'use strict';

  /* ------------------------------------------------------------------------
     SETTINGS — edit these before you go live
     ------------------------------------------------------------------------ */
  var CONFIG = {
    // TODO: Joel's real WhatsApp number in international format, digits only (e.g. 233241234567)
    whatsappNumber: '233000000000',
    // TODO: Joel's real email address
    email: 'hello@nkabomsales.example',
    // Link to the live Nkabom Sales web app
    appUrl: 'https://nkabom-sales.vercel.app',

    // Waitlist storage. Fill in ONE of the two options below (see README.md).
    // Option A — Supabase (same backend as the app). Run waitlist.sql first.
    supabaseUrl: '',          // e.g. 'https://abcdxyz.supabase.co'
    supabaseAnonKey: '',      // the public "anon" key (safe to use in the browser)
    supabaseTable: 'waitlist',
    // Option B — any form service that accepts a JSON POST (Formspree, Getform, Google Apps Script…)
    formEndpoint: ''          // e.g. 'https://formspree.io/f/abcdwxyz'
  };

  /* ------------------------------------------------------------------------
     Fee rules — mirror src/utils/pricing.ts in the Nkabom Sales app
     ------------------------------------------------------------------------ */
  var FEES = {
    standardPesewas: 10,
    largePesewas: 20,
    largeAmountPesewas: 10000, // GH₵ 100.00 or more
    largeItemCount: 10,        // 10 or more items in one sale
    packPesewas: 10            // charged once when an opened bag/pack is used up
  };
  var DAYS_PER_MONTH = 30;

  /* ------------------------------------------------------------------------
     Demo shop catalogue (prices in pesewas)
     ------------------------------------------------------------------------ */
  var SHOP_CATALOG = [
    { id: 'milo-400', name: 'Milo Tin', size: '400g', price: 4800, stock: 14, low: 5, aliases: ['melo', 'meelo', 'chocolate'] },
    { id: 'milo-800', name: 'Milo Refill Pack', size: '800g', price: 8600, stock: 6, low: 4, aliases: ['melo', 'meelo', 'refill'] },
    { id: 'milo-20', name: 'Milo Sachet', size: '20g', price: 300, low: 12, aliases: ['melo', 'sashay', 'sachet'],
      pack: { unitsPerPack: 20, sealed: 2, open: 2, label: 'strip of 20' } },
    { id: 'water-unit', name: 'Pure Sachet Water', size: '500ml single', price: 50, low: 20, aliases: ['water', 'pure water', 'sashay', 'sach'],
      pack: { unitsPerPack: 30, sealed: 4, open: 3, label: 'bag of 30' } },
    { id: 'water-bag', name: 'Pure Sachet Water Bag', size: 'Bag of 30', price: 1500, stock: 7, low: 3, aliases: ['water', 'pure water', 'bag'] },
    { id: 'frytol-5l', name: 'Frytol Cooking Oil', size: '5 litre gallon', price: 21500, stock: 3, low: 4, aliases: ['frytal', 'oil', 'gallon'] },
    { id: 'frytol-1l', name: 'Frytol Cooking Oil', size: '1 litre bottle', price: 4600, stock: 8, low: 4, aliases: ['frytal', 'oil', 'cooking oil'] },
    { id: 'indomie-70', name: 'Indomie Chicken', size: '70g', price: 750, stock: 36, low: 10, aliases: ['indome', 'endomi', 'noodles'] },
    { id: 'indomie-120', name: 'Indomie Super Pack', size: '120g', price: 1200, stock: 19, low: 6, aliases: ['indome', 'endomi', 'noodles', 'superpack'] },
    { id: 'ideal-milk', name: 'Ideal Evaporated Milk', size: '160g tin', price: 1650, stock: 22, low: 6, aliases: ['milk', 'tin milk', 'idel'] },
    { id: 'peak-sachet', name: 'Peak Milk Powder', size: '14g sachet', price: 250, low: 10, aliases: ['milk', 'peek', 'sashay'],
      pack: { unitsPerPack: 10, sealed: 3, open: 4, label: 'packet of 10' } },
    { id: 'gino-70', name: 'Gino Tomato Paste', size: '70g sachet', price: 500, stock: 38, low: 10, aliases: ['jeeno', 'tomato', 'paste'] },
    { id: 'gino-400', name: 'Gino Tomato Paste', size: '400g tin', price: 2600, stock: 9, low: 4, aliases: ['jeeno', 'tomato', 'paste'] },
    { id: 'geisha-125', name: 'Geisha Bath Soap', size: '125g bar', price: 1100, stock: 4, low: 5, aliases: ['gesha', 'soap'] }
  ];

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function $(sel, ctx) {
    return (ctx || document).querySelector(sel);
  }

  function $all(sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  }

  function formatCedis(pesewas) {
    var num = Number(pesewas) / 100;
    if (!isFinite(num) || num < 0) num = 0;
    return 'GH₵ ' + num.toFixed(2);
  }

  function formatFee(pesewas) {
    return pesewas >= 100 ? formatCedis(pesewas) : pesewas + 'p';
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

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
    for (j = 0; j <= n; j += 1) prev[j] = j;
    for (i = 1; i <= m; i += 1) {
      curr[0] = i;
      for (j = 1; j <= n; j += 1) {
        var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      }
      for (j = 0; j <= n; j += 1) prev[j] = curr[j];
    }
    return prev[n];
  }

  function tokenMatchesWord(token, word) {
    if (!token || !word) return false;
    if (word.indexOf(token) !== -1 || (word.length >= 3 && token.indexOf(word) !== -1)) return true;
    if (token.length < 4 || word.length < 4) return false;
    var maxEdits = token.length >= 6 ? 2 : 1;
    var slice = word.length > token.length + 1 ? word.slice(0, token.length + 1) : word;
    return editDistance(token, word) <= maxEdits || editDistance(token, slice) <= 1;
  }

  function searchCatalog(items, query) {
    var list = Array.isArray(items) ? items : [];
    var cleaned = normalizeText(query);
    if (!cleaned) return list.slice(0, 7);

    var queryTokens = cleaned.split(' ');
    var directMatches = [];
    var fuzzyMatches = [];

    list.forEach(function (item, i) {
      var nameSizeWords = normalizeText(item.name + ' ' + item.size).split(' ');
      var fullText = normalizeText([item.name, item.size, (item.aliases || []).join(' ')].join(' '));
      var words = fullText.split(' ');

      var allDirect = queryTokens.every(function (tok) {
        return nameSizeWords.some(function (w) {
          return w.indexOf(tok) !== -1;
        });
      });

      if (allDirect) {
        directMatches.push({ item: item, score: normalizeText(item.name).indexOf(cleaned) === 0 ? 4 : 2, index: i });
        return;
      }

      var fuzzyScore = fullText.indexOf(cleaned) !== -1 ? 2 : 0;
      var allMatched = queryTokens.every(function (qt) {
        for (var w = 0; w < words.length; w += 1) {
          if (tokenMatchesWord(qt, words[w])) {
            if (words[w].indexOf(qt) === 0) fuzzyScore += 2;
            else if (words[w].indexOf(qt) !== -1) fuzzyScore += 1;
            return true;
          }
        }
        return false;
      });

      if (allMatched) fuzzyMatches.push({ item: item, score: fuzzyScore, index: i });
    });

    var chosen = directMatches.length ? directMatches : fuzzyMatches;
    chosen.sort(function (a, b) {
      return b.score !== a.score ? b.score - a.score : a.index - b.index;
    });
    return chosen.map(function (entry) {
      return entry.item;
    });
  }

  function unitsLeft(item) {
    return item.pack ? item.pack.sealed * item.pack.unitsPerPack + item.pack.open : item.stock;
  }

  /** Fee for a one-line sale of `qty` units, following the app's rules. */
  function feeForSingleLineSale(item, qty) {
    var count = qty || 1;
    if (item.pack) {
      // Single units from a bag: no per-sale fee; 10p when a bag is used up.
      var finished = 0;
      var open = item.pack.open;
      var sealed = item.pack.sealed;
      var remaining = count;
      while (remaining > 0) {
        if (open === 0) {
          sealed -= 1;
          open = item.pack.unitsPerPack;
        }
        if (remaining >= open) {
          remaining -= open;
          open = 0;
          finished += 1;
        } else {
          open -= remaining;
          remaining = 0;
        }
      }
      return { fee: finished * FEES.packPesewas, packsFinished: finished, open: open, sealed: sealed };
    }
    var total = item.price * count;
    var large = total >= FEES.largeAmountPesewas || count >= FEES.largeItemCount;
    return { fee: large ? FEES.largePesewas : FEES.standardPesewas, large: large };
  }

  /* ------------------------------------------------------------------------
     Header / mobile nav
     ------------------------------------------------------------------------ */
  function initHeaderNav() {
    var toggle = $('#nav-toggle');
    var panel = $('#mobile-nav');
    if (!toggle || !panel) return;

    function setOpen(open) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      panel.hidden = !open;
    }

    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    $all('a', panel).forEach(function (link) {
      link.addEventListener('click', function () {
        setOpen(false);
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });
  }

  /* ------------------------------------------------------------------------
     Hero phone demo
     ------------------------------------------------------------------------ */
  function initPhoneDemo() {
    var input = $('#demo-search');
    var list = $('#demo-list');
    if (!input || !list) return;

    var empty = $('#demo-empty');
    var totalEl = $('#demo-total');
    var feeEl = $('#demo-fee');
    var countEl = $('#demo-count');
    var netBtn = $('#demo-net');
    var toast = $('#demo-toast');
    var chips = $all('.app-chip');
    var toastTimer = null;

    var state;

    function reset() {
      state = {
        items: SHOP_CATALOG.map(function (item) {
          var copy = JSON.parse(JSON.stringify(item));
          return copy;
        }),
        query: '',
        total: 0,
        fees: 0,
        sales: 0,
        offline: false,
        queued: 0
      };
      input.value = '';
    }

    function showToast(msg) {
      if (!toast) return;
      toast.textContent = msg;
      toast.classList.add('is-visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        toast.classList.remove('is-visible');
      }, 2600);
    }

    function renderNet() {
      if (!netBtn) return;
      netBtn.classList.toggle('is-offline', state.offline);
      netBtn.textContent = state.offline
        ? 'Offline' + (state.queued ? ' · ' + state.queued + ' saved' : '')
        : 'Online';
      netBtn.setAttribute('aria-label', state.offline ? 'Offline. Tap to go back online' : 'Online. Tap to simulate losing data');
    }

    function render() {
      var results = searchCatalog(state.items, state.query);
      chips.forEach(function (chip) {
        chip.classList.toggle('is-active', normalizeText(chip.getAttribute('data-q')) === normalizeText(state.query));
      });

      if (!results.length) {
        list.innerHTML = '';
        empty.hidden = false;
      } else {
        empty.hidden = true;
        list.innerHTML = results
          .map(function (item) {
            var left = unitsLeft(item);
            var cls = left <= 0 ? 'is-out' : left <= item.low ? 'is-low' : '';
            var stockText = left <= 0 ? 'Out of stock' : left + ' left';
            var packText = item.pack
              ? '<span class="pack-pill">' + item.pack.sealed + ' sealed + ' + item.pack.open + ' loose</span>'
              : '';
            return (
              '<li class="app-item">' +
              '<div class="app-item-info">' +
              '<span class="app-item-name">' + escapeHtml(item.name) + '</span>' +
              '<div class="app-item-meta"><span>' + escapeHtml(item.size) + '</span>' +
              '<span class="stock-pill ' + cls + '">' + stockText + '</span>' + packText + '</div>' +
              '</div>' +
              '<div class="app-item-right">' +
              '<span class="app-price">' + formatCedis(item.price) + '</span>' +
              '<button type="button" class="app-sell" data-id="' + item.id + '"' + (left <= 0 ? ' disabled' : '') +
              ' aria-label="Sell one ' + escapeHtml(item.name + ' ' + item.size) + '">Sell 1</button>' +
              '</div></li>'
            );
          })
          .join('');
      }

      totalEl.textContent = formatCedis(state.total);
      feeEl.textContent = formatFee(state.fees);
      countEl.textContent = state.sales + (state.sales === 1 ? ' sale' : ' sales') + ' today';
      renderNet();
    }

    function sell(id) {
      var item = state.items.filter(function (it) {
        return it.id === id;
      })[0];
      if (!item || unitsLeft(item) <= 0) return;

      var outcome = feeForSingleLineSale(item, 1);
      if (item.pack) {
        item.pack.open = outcome.open;
        item.pack.sealed = outcome.sealed;
      } else {
        item.stock -= 1;
      }

      state.total += item.price;
      state.fees += outcome.fee;
      state.sales += 1;
      if (state.offline) state.queued += 1;

      var msg;
      if (item.pack) {
        msg = outcome.packsFinished
          ? item.pack.label.charAt(0).toUpperCase() + item.pack.label.slice(1) + ' used up — 10p pack fee recorded'
          : 'Single sold from ' + item.pack.label + ' — no fee until the ' + item.pack.label.split(' ')[0] + ' is used up';
      } else if (outcome.large) {
        msg = 'Big sale (GH₵ 100+) — 20p fee recorded';
      } else {
        msg = 'Sale recorded — 10p fee';
      }
      if (state.offline) msg += ' · saved on phone';
      if (unitsLeft(item) > 0 && unitsLeft(item) <= item.low) msg += ' · Low stock: ' + unitsLeft(item) + ' left';
      showToast(msg);
      render();
    }

    input.addEventListener('input', function () {
      state.query = input.value;
      render();
    });

    list.addEventListener('click', function (e) {
      var btn = e.target.closest('.app-sell');
      if (btn) sell(btn.getAttribute('data-id'));
    });

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var q = chip.getAttribute('data-q');
        state.query = normalizeText(state.query) === normalizeText(q) ? '' : q;
        input.value = state.query;
        render();
      });
    });

    var clear = $('#demo-clear');
    if (clear) {
      clear.addEventListener('click', function () {
        state.query = '';
        input.value = '';
        render();
        input.focus();
      });
    }

    var resetBtn = $('#demo-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        reset();
        render();
        showToast('Demo reset');
      });
    }

    if (netBtn) {
      netBtn.addEventListener('click', function () {
        if (state.offline) {
          var n = state.queued;
          state.offline = false;
          state.queued = 0;
          showToast(n ? n + (n === 1 ? ' sale' : ' sales') + ' synced to your shop backup' : 'Back online');
        } else {
          state.offline = true;
          showToast('Data off — keep selling, everything saves on the phone');
        }
        render();
      });
    }

    reset();
    render();
  }

  /* ------------------------------------------------------------------------
     Features page: offline simulator
     ------------------------------------------------------------------------ */
  function initOfflineSimulator() {
    var status = $('#sim-status');
    var count = $('#sim-count');
    var recordBtn = $('#sim-record');
    var modeBtns = $all('[data-sim-mode]');
    if (!status || !count || !recordBtn) return;

    var offline = true;
    var queued = 2;
    var synced = 0;

    function render() {
      modeBtns.forEach(function (b) {
        var active = (b.getAttribute('data-sim-mode') === 'offline') === offline;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      status.classList.toggle('is-offline', offline);
      status.textContent = offline ? 'Offline · saving on this phone' : 'Online · backed up';
      count.textContent = offline
        ? queued + (queued === 1 ? ' sale' : ' sales') + ' waiting to sync'
        : synced + (synced === 1 ? ' sale' : ' sales') + ' synced · nothing waiting';
    }

    modeBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var goOffline = b.getAttribute('data-sim-mode') === 'offline';
        if (!goOffline && offline) {
          synced += queued;
          queued = 0;
        }
        offline = goOffline;
        render();
      });
    });

    recordBtn.addEventListener('click', function () {
      if (offline) queued += 1;
      else synced += 1;
      render();
    });

    render();
  }

  /* ------------------------------------------------------------------------
     Pricing calculator
     ------------------------------------------------------------------------ */
  function calculateMonthlyCost(salesPerDay, largeSharePct, packsPerDay) {
    var sales = Math.max(0, Number(salesPerDay) || 0);
    var share = Math.min(100, Math.max(0, Number(largeSharePct) || 0)) / 100;
    var packs = Math.max(0, Number(packsPerDay) || 0);
    var large = Math.round(sales * share);
    var standard = sales - large;
    var dailyPesewas = standard * FEES.standardPesewas + large * FEES.largePesewas + packs * FEES.packPesewas;
    return {
      standard: standard,
      large: large,
      packs: packs,
      dailyPesewas: dailyPesewas,
      monthlyPesewas: dailyPesewas * DAYS_PER_MONTH,
      standardMonthly: standard * FEES.standardPesewas * DAYS_PER_MONTH,
      largeMonthly: large * FEES.largePesewas * DAYS_PER_MONTH,
      packsMonthly: packs * FEES.packPesewas * DAYS_PER_MONTH
    };
  }

  function setRangeFill(range) {
    var min = Number(range.min) || 0;
    var max = Number(range.max) || 100;
    var pct = ((Number(range.value) - min) / (max - min)) * 100;
    range.style.setProperty('--fill', pct + '%');
  }

  function initPricingCalculator() {
    var sales = $('#calc-sales');
    var share = $('#calc-large');
    var packs = $('#calc-packs');
    if (!sales || !share || !packs) return;

    var presets = $all('.preset');

    function update() {
      [sales, share, packs].forEach(setRangeFill);
      var r = calculateMonthlyCost(sales.value, share.value, packs.value);
      $('#calc-sales-out').textContent = sales.value + ' / day';
      $('#calc-large-out').textContent = share.value + '%';
      $('#calc-packs-out').textContent = packs.value + ' / day';
      $('#calc-monthly').textContent = formatCedis(r.monthlyPesewas);
      $('#calc-daily').textContent = formatCedis(r.dailyPesewas) + ' a day';
      $('#calc-b-standard').textContent = formatCedis(r.standardMonthly);
      $('#calc-b-large').textContent = formatCedis(r.largeMonthly);
      $('#calc-b-packs').textContent = formatCedis(r.packsMonthly);
      $('#calc-b-standard-label').textContent = r.standard + ' everyday sales × 10p';
      $('#calc-b-large-label').textContent = r.large + ' big sales × 20p';
      $('#calc-b-packs-label').textContent = r.packs + ' bags used up × 10p';
      presets.forEach(function (p) {
        p.classList.toggle(
          'is-active',
          p.getAttribute('data-sales') === sales.value &&
            p.getAttribute('data-large') === share.value &&
            p.getAttribute('data-packs') === packs.value
        );
      });
    }

    [sales, share, packs].forEach(function (r) {
      r.addEventListener('input', update);
    });

    presets.forEach(function (p) {
      p.addEventListener('click', function () {
        sales.value = p.getAttribute('data-sales');
        share.value = p.getAttribute('data-large');
        packs.value = p.getAttribute('data-packs');
        update();
      });
    });

    update();
  }

  /* ------------------------------------------------------------------------
     Waitlist
     ------------------------------------------------------------------------ */
  var SHOP_TYPE_LABELS = {
    container: 'Container / Kiosk',
    provision: 'Provision Shop',
    minimart: 'Mini-mart',
    supermarket: 'Small Supermarket'
  };

  function normalizeGhanaPhone(raw) {
    var digits = String(raw || '').replace(/\D/g, '');
    if (digits.indexOf('233') === 0) digits = digits.slice(3);
    if (digits.charAt(0) === '0') digits = digits.slice(1);
    return digits.length === 9 ? '+233' + digits : '';
  }

  function buildWaitlistMessage(d) {
    var lines = ['Hello Joel, I would like to join the Nkabom Sales waitlist.', ''];
    lines.push('Name: ' + d.name);
    lines.push('Phone: ' + d.phone);
    if (d.shop_name) lines.push('Shop: ' + d.shop_name);
    lines.push('Shop type: ' + (SHOP_TYPE_LABELS[d.shop_type] || d.shop_type));
    if (d.location) lines.push('Location: ' + d.location);
    if (d.daily_sales) lines.push('Sales per day: ' + d.daily_sales);
    if (d.current_method) lines.push('How I track sales now: ' + d.current_method);
    return lines.join('\n');
  }

  function whatsappLink(text) {
    return 'https://wa.me/' + CONFIG.whatsappNumber + (text ? '?text=' + encodeURIComponent(text) : '');
  }

  function emailLink(subject, body) {
    return 'mailto:' + CONFIG.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }

  function submitWaitlist(payload) {
    if (!root.fetch) return Promise.resolve('manual');

    if (CONFIG.supabaseUrl && CONFIG.supabaseAnonKey) {
      return fetch(CONFIG.supabaseUrl.replace(/\/$/, '') + '/rest/v1/' + CONFIG.supabaseTable, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: CONFIG.supabaseAnonKey,
          Authorization: 'Bearer ' + CONFIG.supabaseAnonKey,
          Prefer: 'return=minimal'
        },
        body: JSON.stringify(payload)
      }).then(function (res) {
        // 409 = this phone number is already on the list; treat as success.
        if (res.ok || res.status === 409) return 'saved';
        throw new Error('Supabase responded ' + res.status);
      });
    }

    if (CONFIG.formEndpoint) {
      return fetch(CONFIG.formEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (res) {
        if (res.ok) return 'saved';
        throw new Error('Form endpoint responded ' + res.status);
      });
    }

    return Promise.resolve('manual');
  }

  function initWaitlistForms() {
    $all('form.waitlist-form').forEach(function (form) {
      var card = form.closest('.waitlist-card');
      var success = card ? $('.waitlist-success', card) : null;
      var submitBtn = $('button[type="submit"]', form);
      var submitLabel = submitBtn ? submitBtn.innerHTML : '';

      function fieldError(name, msg) {
        var el = form.elements[name];
        var err = $('[data-error-for="' + name + '"]', form);
        if (el && el.setAttribute && !el.length) el.setAttribute('aria-invalid', msg ? 'true' : 'false');
        if (err) err.textContent = msg || '';
        return !msg;
      }

      form.addEventListener('submit', function (e) {
        e.preventDefault();

        // Honeypot: bots fill hidden fields, people do not.
        if (form.elements.company && form.elements.company.value) return;

        var get = function (n) {
          var el = form.elements[n];
          return el ? String(el.value || '').trim() : '';
        };

        var name = get('name');
        var phone = normalizeGhanaPhone(get('phone'));
        var shopType = get('shop_type');

        var ok = true;
        ok = fieldError('name', name ? '' : 'Please enter your name.') && ok;
        ok = fieldError('phone', phone ? '' : 'Enter a Ghana number, e.g. 024 123 4567.') && ok;
        ok = fieldError('shop_type', shopType ? '' : 'Choose the type of shop you run.') && ok;
        if (!ok) {
          var firstBad = $('[aria-invalid="true"]', form) || $('[data-error-for="shop_type"]:not(:empty)', form);
          if (firstBad && firstBad.focus) firstBad.focus();
          return;
        }

        var payload = {
          name: name,
          phone: phone,
          shop_name: get('shop_name') || null,
          shop_type: shopType,
          location: get('location') || null,
          daily_sales: get('daily_sales') || null,
          current_method: get('current_method') || null,
          source: form.getAttribute('data-source') || 'website'
        };

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Joining…';
        }

        submitWaitlist(payload)
          .catch(function () {
            return 'manual';
          })
          .then(function (result) {
            var message = buildWaitlistMessage(payload);
            try {
              localStorage.setItem('nkabom_waitlist_joined', JSON.stringify({ at: Date.now(), result: result }));
            } catch (err) {}

            if (success) {
              var title = $('.waitlist-success-title', success);
              var text = $('.waitlist-success-text', success);
              var icon = $('.success-icon', success);
              var wa = $('.waitlist-wa', success);
              var mail = $('.waitlist-mail', success);
              var firstName = escapeHtml(name.split(' ')[0]);

              if (result === 'saved') {
                title.innerHTML = 'You’re on the list, ' + firstName + '!';
                text.textContent =
                  'Joel will reach out on ' + phone + ' when early shop testing opens near you. Want to say hello now? Send a quick WhatsApp.';
                icon.classList.remove('is-pending');
              } else {
                title.innerHTML = 'One last step, ' + firstName;
                text.textContent =
                  'Tap below to send your details to Joel on WhatsApp (or by email). That puts you on the Nkabom Sales waitlist.';
                icon.classList.add('is-pending');
              }
              if (wa) wa.href = whatsappLink(message);
              if (mail) mail.href = emailLink('Nkabom Sales waitlist', message);

              form.hidden = true;
              var intro = card ? $('.waitlist-intro', card) : null;
              if (intro) intro.hidden = true;
              success.hidden = false;
              success.setAttribute('tabindex', '-1');
              success.focus();
            }
          })
          .then(function () {
            if (submitBtn) {
              submitBtn.disabled = false;
              submitBtn.innerHTML = submitLabel;
            }
          });
      });

      form.addEventListener('input', function (e) {
        if (e.target && e.target.name) fieldError(e.target.name, '');
      });
      form.addEventListener('change', function (e) {
        if (e.target && e.target.name) fieldError(e.target.name, '');
      });
    });
  }

  /* ------------------------------------------------------------------------
     Contact links, app links, year, reveal-on-scroll
     ------------------------------------------------------------------------ */
  function initLinks() {
    var hello = 'Hello Joel, I have a question about Nkabom Sales.';
    $all('[data-link="whatsapp"]').forEach(function (a) {
      a.href = whatsappLink(a.getAttribute('data-text') || hello);
    });
    $all('[data-link="email"]').forEach(function (a) {
      a.href = emailLink('Nkabom Sales', a.getAttribute('data-text') || hello);
    });
    $all('[data-link="app"]').forEach(function (a) {
      a.href = CONFIG.appUrl;
    });
    $all('[data-email-text]').forEach(function (el) {
      el.textContent = CONFIG.email;
    });
    var year = $('#footer-year');
    if (year) year.textContent = String(new Date().getFullYear());
  }

  function initReveal() {
    var els = $all('.reveal');
    if (!('IntersectionObserver' in root)) {
      els.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );
    els.forEach(function (el) {
      io.observe(el);
    });
  }

  function initSite() {
    initHeaderNav();
    initLinks();
    initPhoneDemo();
    initOfflineSimulator();
    initPricingCalculator();
    initWaitlistForms();
    initReveal();
  }

  // Exposed for quick testing in the browser console / Node.
  var api = {
    searchCatalog: searchCatalog,
    calculateMonthlyCost: calculateMonthlyCost,
    feeForSingleLineSale: feeForSingleLineSale,
    normalizeGhanaPhone: normalizeGhanaPhone,
    formatCedis: formatCedis
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.NkabomSalesSite = api;
  }

  if (typeof document !== 'undefined') {
    document.documentElement.classList.add('js');
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initSite);
    } else {
      initSite();
    }
  }
})(typeof window !== 'undefined' ? window : this);
