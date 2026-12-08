(() => {
  // Integração segura com cartLogic.js (com fallback caso executado isoladamente)
  const fallbackLogic = {
    formatPriceBRL(value) {
      return Number(value || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      });
    },
    clampQuantity(value, min = 1, max = 10) {
      const parsed = Number.parseInt(value, 10);
      if (Number.isNaN(parsed)) return min;
      return Math.min(max, Math.max(min, parsed));
    },
    calculateNextQuantity(current, delta, min = 1, max = 10) {
      return this.clampQuantity(this.clampQuantity(current, min, max) + delta, min, max);
    },
    addItemToCart(currentCart, product) {
      const existingIndex = currentCart.findIndex((item) => item.name === product.name);
      if (existingIndex >= 0) {
        const updated = [...currentCart];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + product.quantity,
        };
        return updated;
      }
      return [...currentCart, { ...product }];
    },
    removeItemFromCart(currentCart, index) {
      return currentCart.filter((_, idx) => idx !== index);
    },
    calculateCartTotal(currentCart) {
      return currentCart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    },
  };

  const cartHelpers =
    typeof logic !== "undefined"
      ? logic
      : window.cartLogic || fallbackLogic;

  // Catálogo dos dois cafés conforme design.md
  const PRODUCTS = {
    "cafe-preto": {
      id: "cafe-preto",
      name: "Café Preto",
      price: 5.0,
      shortDesc: "Grãos selecionados, torra média e sabor intenso.",
      fullDesc:
        "Grãos selecionados 100% arábica, torra média equilibrada e extração limpa que preserva notas naturais de chocolate e caramelo.",
      image: "cafepreto.png",
      fallbackImage: "cafe.webp",
      alt: "Xícara preta minimalista com café preto recém-coado sobre mesa de madeira",
      origin: "Sul de Minas, Brasil",
      roast: "Média Artesanal",
      volume: "180 ml",
      brew: "Filtrado na hora",
    },
    "cafe-com-leite": {
      id: "cafe-com-leite",
      name: "Café com Leite",
      price: 7.5,
      shortDesc: "O equilíbrio perfeito entre o nosso espresso e leite vaporizado.",
      fullDesc:
        "Nosso espresso encorpado combinado com leite vaporizado na textura cremosa ideal para um sabor suave e reconfortante.",
      image: "cafecomleite.png",
      fallbackImage: "cafe.jpeg",
      alt: "Xícara artesanal com café com leite cremoso e latte art de coração",
      origin: "Cerrado Mineiro, Brasil",
      roast: "Média Escura",
      volume: "220 ml",
      brew: "Espresso + Vaporizado",
    },
  };

  let cart = [];
  let activeProductId = "cafe-preto";

  // Estado padrão de acessibilidade
  const DEFAULT_A11Y = {
    darkMode: window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches,
    textSize: "default",
    comfortableSpacing: false,
    highContrast: false,
    reducedMotion: window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    strongFocus: false,
  };

  let a11yState = loadA11yState();

  function loadA11yState() {
    try {
      const saved = localStorage.getItem("dois-cafes-a11y");
      return saved ? { ...DEFAULT_A11Y, ...JSON.parse(saved) } : { ...DEFAULT_A11Y };
    } catch {
      return { ...DEFAULT_A11Y };
    }
  }

  function saveA11yState() {
    try {
      localStorage.setItem("dois-cafes-a11y", JSON.stringify(a11yState));
    } catch {
      // Ignora erro de armazenamento indisponível
    }
  }

  // Referências de DOM
  const rootEl = document.documentElement;
  const themeToggleBtn = document.getElementById("theme-toggle");
  const themeIcon = document.getElementById("theme-icon");
  const toastEl = document.getElementById("status-toast");

  const views = {
    menu: document.getElementById("view-menu"),
    details: document.getElementById("view-details"),
    accessibility: document.getElementById("view-accessibility"),
  };

  let toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 3200);
  }

  // ==========================================================================
  // 1. Acessibilidade & Tema
  // ==========================================================================
  function applyA11yState() {
    const theme = a11yState.darkMode ? "dark" : "light";
    rootEl.setAttribute("data-theme", theme);
    rootEl.setAttribute("data-text-size", a11yState.textSize);
    rootEl.setAttribute("data-comfortable-spacing", String(a11yState.comfortableSpacing));
    rootEl.setAttribute("data-high-contrast", String(a11yState.highContrast));
    rootEl.setAttribute("data-reduced-motion", String(a11yState.reducedMotion));
    rootEl.setAttribute("data-strong-focus", String(a11yState.strongFocus));

    if (themeToggleBtn) {
      themeToggleBtn.setAttribute("aria-pressed", String(a11yState.darkMode));
      themeToggleBtn.setAttribute(
        "aria-label",
        a11yState.darkMode ? "Alternar para modo claro" : "Alternar para modo escuro"
      );
    }
    if (themeIcon) {
      themeIcon.textContent = a11yState.darkMode ? "light_mode" : "dark_mode";
    }

    // Sincroniza switches da tela de acessibilidade e do painel rápido
    document.querySelectorAll("[data-a11y-setting]").forEach((input) => {
      const key = input.dataset.a11ySetting;
      input.checked = Boolean(a11yState[key]);
    });

    document.querySelectorAll("[data-a11y-sync]").forEach((input) => {
      const key = input.dataset.a11ySync;
      if (key === "largeTextQuick") {
        input.checked = a11yState.textSize !== "default";
      } else {
        input.checked = Boolean(a11yState[key]);
      }
    });

    document.querySelectorAll('input[name="text-size"]').forEach((radio) => {
      radio.checked = radio.value === a11yState.textSize;
    });

    saveA11yState();
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      a11yState.darkMode = !a11yState.darkMode;
      applyA11yState();
    });
  }

  // Painel rápido no cabeçalho
  const a11yQuickToggle = document.getElementById("a11y-quick-toggle");
  const a11yQuickPanel = document.getElementById("a11y-quick-panel");
  const a11yQuickClose = document.getElementById("a11y-quick-close");

  function setQuickPanelOpen(isOpen) {
    if (!a11yQuickPanel || !a11yQuickToggle) return;
    a11yQuickPanel.hidden = !isOpen;
    a11yQuickToggle.setAttribute("aria-expanded", String(isOpen));
  }

  if (a11yQuickToggle) {
    a11yQuickToggle.addEventListener("click", () => {
      const isCurrentlyOpen = !a11yQuickPanel.hidden;
      setQuickPanelOpen(!isCurrentlyOpen);
    });
  }

  if (a11yQuickClose) {
    a11yQuickClose.addEventListener("click", () => {
      setQuickPanelOpen(false);
      a11yQuickToggle?.focus();
    });
  }

  document.addEventListener("click", (event) => {
    if (
      a11yQuickPanel &&
      !a11yQuickPanel.hidden &&
      !event.target.closest(".a11y-menu-wrapper")
    ) {
      setQuickPanelOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && a11yQuickPanel && !a11yQuickPanel.hidden) {
      setQuickPanelOpen(false);
      a11yQuickToggle?.focus();
    }
  });

  document.querySelectorAll("[data-a11y-sync]").forEach((input) => {
    input.addEventListener("change", () => {
      const key = input.dataset.a11ySync;
      if (key === "largeTextQuick") {
        a11yState.textSize = input.checked ? "large" : "default";
      } else {
        a11yState[key] = input.checked;
      }
      applyA11yState();
    });
  });

  document.querySelectorAll("[data-a11y-setting]").forEach((input) => {
    input.addEventListener("change", () => {
      a11yState[input.dataset.a11ySetting] = input.checked;
      applyA11yState();
    });
  });

  document.querySelectorAll('input[name="text-size"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      if (radio.checked) {
        a11yState.textSize = radio.value;
        applyA11yState();
      }
    });
  });

  const resetA11yBtn = document.getElementById("a11y-reset-btn");
  if (resetA11yBtn) {
    resetA11yBtn.addEventListener("click", () => {
      a11yState = {
        darkMode: false,
        textSize: "default",
        comfortableSpacing: false,
        highContrast: false,
        reducedMotion: false,
        strongFocus: false,
      };
      applyA11yState();
      showToast("Preferências de acessibilidade restauradas para o padrão.");
    });
  }

  // ==========================================================================
  // 2. Navegação entre as 3 Telas (Menu, Detalhes, Acessibilidade)
  // ==========================================================================
  function switchView(targetView, scrollTargetId = null) {
    Object.entries(views).forEach(([key, section]) => {
      if (section) section.hidden = key !== targetView;
    });

    setQuickPanelOpen(false);

    document.querySelectorAll(".nav-link").forEach((link) => {
      const isHome = link.dataset.nav === "menu" && targetView === "menu" && scrollTargetId !== "produtos";
      const isProducts =
        link.dataset.nav === "products" &&
        (targetView === "details" || (targetView === "menu" && scrollTargetId === "produtos"));
      const active = isHome || isProducts;
      link.classList.toggle("active", active);
      if (active) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    if (scrollTargetId) {
      const targetEl = document.getElementById(scrollTargetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: a11yState.reducedMotion ? "auto" : "smooth" });
      }
    } else {
      window.scrollTo({ top: 0, behavior: a11yState.reducedMotion ? "auto" : "smooth" });
    }

    const heading = views[targetView]?.querySelector("h1, h2");
    if (heading) {
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    }
  }

  document.querySelectorAll("[data-nav]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const navTarget = link.dataset.nav;
      if (navTarget === "products") {
        switchView("menu", "produtos");
      } else {
        switchView("menu", "home");
      }
    });
  });

  document.querySelectorAll("[data-back-menu]").forEach((btn) => {
    btn.addEventListener("click", () => switchView("menu"));
  });

  const openA11yViewBtn = document.getElementById("open-a11y-view");
  if (openA11yViewBtn) {
    openA11yViewBtn.addEventListener("click", () => switchView("accessibility"));
  }

  // ==========================================================================
  // 3. Tela de Detalhes do Produto
  // ==========================================================================
  const detailImg = document.getElementById("detail-img");
  const detailTitle = document.getElementById("detail-title");
  const detailPrice = document.getElementById("detail-price");
  const detailDesc = document.getElementById("detail-desc");
  const detailOrigin = document.getElementById("detail-origin");
  const detailRoast = document.getElementById("detail-roast");
  const detailVolume = document.getElementById("detail-volume");
  const detailBrew = document.getElementById("detail-brew");
  const detailQtyInput = document.getElementById("detail-qty-input");

  function renderProductDetails(productId) {
    const product = PRODUCTS[productId] || PRODUCTS["cafe-preto"];
    activeProductId = product.id;

    if (detailImg) {
      detailImg.onerror = () => {
        detailImg.onerror = null;
        detailImg.src = product.fallbackImage;
      };
      detailImg.src = product.image;
      detailImg.alt = product.alt;
    }
    if (detailTitle) detailTitle.textContent = product.name;
    if (detailPrice) detailPrice.textContent = cartHelpers.formatPriceBRL(product.price);
    if (detailDesc) detailDesc.textContent = product.fullDesc;
    if (detailOrigin) detailOrigin.textContent = product.origin;
    if (detailRoast) detailRoast.textContent = product.roast;
    if (detailVolume) detailVolume.textContent = product.volume;
    if (detailBrew) detailBrew.textContent = product.brew;
    if (detailQtyInput) detailQtyInput.value = "1";

    document.querySelectorAll("[data-switch-product]").forEach((tab) => {
      const isSelected = tab.dataset.switchProduct === product.id;
      tab.classList.toggle("active", isSelected);
      tab.setAttribute("aria-pressed", String(isSelected));
    });
  }

  document.querySelectorAll(".btn-details").forEach((btn) => {
    btn.addEventListener("click", () => {
      renderProductDetails(btn.dataset.productId);
      switchView("details");
    });
  });

  document.querySelectorAll("[data-switch-product]").forEach((tab) => {
    tab.addEventListener("click", () => {
      renderProductDetails(tab.dataset.switchProduct);
    });
  });

  const detailQtyDec = document.getElementById("detail-qty-dec");
  const detailQtyInc = document.getElementById("detail-qty-inc");
  const detailAddBtn = document.getElementById("detail-add-btn");

  if (detailQtyDec && detailQtyInput) {
    detailQtyDec.addEventListener("click", () => {
      detailQtyInput.value = String(cartHelpers.calculateNextQuantity(detailQtyInput.value, -1));
    });
  }

  if (detailQtyInc && detailQtyInput) {
    detailQtyInc.addEventListener("click", () => {
      detailQtyInput.value = String(cartHelpers.calculateNextQuantity(detailQtyInput.value, 1));
    });
  }

  if (detailQtyInput) {
    detailQtyInput.addEventListener("change", () => {
      detailQtyInput.value = String(cartHelpers.clampQuantity(detailQtyInput.value));
    });
  }

  if (detailAddBtn) {
    detailAddBtn.addEventListener("click", () => {
      const baseProduct = PRODUCTS[activeProductId];
      if (!baseProduct) return;

      const selectedSweetness =
        document.querySelector('input[name="sweetness"]:checked')?.value || "Sem açúcar";
      const quantity = cartHelpers.clampQuantity(detailQtyInput?.value || 1);

      cart = cartHelpers.addItemToCart(cart, {
        name: `${baseProduct.name} (${selectedSweetness})`,
        unitPrice: baseProduct.price,
        quantity,
      });

      if (detailQtyInput) detailQtyInput.value = "1";
      renderCart();
      showToast(`${quantity}x ${baseProduct.name} (${selectedSweetness}) adicionado ao pedido.`);
    });
  }

  // ==========================================================================
  // 4. Cards do Menu & Carrinho (<dialog>)
  // ==========================================================================
  document.querySelectorAll(".product-card").forEach((card) => {
    const productId = card.dataset.productId;
    const product = PRODUCTS[productId];
    if (!product) return;

    const qtyInput = card.querySelector(".qty-input");
    const qtyButtons = card.querySelectorAll(".btn-qty");
    const addBtn = card.querySelector(".btn-add-cart");

    qtyButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const delta = btn.dataset.action === "increase" ? 1 : -1;
        qtyInput.value = String(cartHelpers.calculateNextQuantity(qtyInput.value, delta));
      });
    });

    qtyInput.addEventListener("change", () => {
      qtyInput.value = String(cartHelpers.clampQuantity(qtyInput.value));
    });

    addBtn.addEventListener("click", () => {
      const quantity = cartHelpers.clampQuantity(qtyInput.value);
      cart = cartHelpers.addItemToCart(cart, {
        name: product.name,
        unitPrice: product.price,
        quantity,
      });
      qtyInput.value = "1";
      renderCart();
      showToast(`${quantity}x ${product.name} adicionado ao pedido.`);
    });
  });

  const cartModal = document.getElementById("cart-modal");
  const cartToggleBtn = document.getElementById("cart-toggle");
  const cartCloseBtn = cartModal?.querySelector(".btn-close");
  const cartContentEl = cartModal?.querySelector(".cart-dialog-content");
  const cartTotalEl = cartModal?.querySelector(".cart-total span");
  const cartCountEl = document.querySelector(".cart-count");
  const checkoutBtn = document.getElementById("checkout-btn");

  function renderCart() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    if (cartCountEl) cartCountEl.textContent = String(totalItems);

    const totalAmount =
      typeof cartHelpers.calculateCartTotal === "function"
        ? cartHelpers.calculateCartTotal(cart)
        : fallbackLogic.calculateCartTotal(cart);

    if (cartTotalEl) {
      cartTotalEl.textContent = cartHelpers.formatPriceBRL(totalAmount);
    }

    if (checkoutBtn) {
      checkoutBtn.disabled = cart.length === 0;
    }

    if (!cartContentEl) return;

    if (cart.length === 0) {
      cartContentEl.innerHTML = '<p class="empty-cart-msg">Seu carrinho está vazio.</p>';
      return;
    }

    cartContentEl.innerHTML = cart
      .map(
        (item, index) => `
          <div class="cart-item">
            <span class="cart-item-name">${item.quantity}x ${item.name}</span>
            <span class="cart-item-subtotal">${cartHelpers.formatPriceBRL(
              item.unitPrice * item.quantity
            )}</span>
            <button
              type="button"
              class="btn-remove-item"
              data-remove-index="${index}"
              aria-label="Remover ${item.name} do carrinho"
            >&times;</button>
          </div>
        `
      )
      .join("");

    cartContentEl.querySelectorAll(".btn-remove-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const index = Number.parseInt(btn.dataset.removeIndex, 10);
        cart =
          typeof cartHelpers.removeItemFromCart === "function"
            ? cartHelpers.removeItemFromCart(cart, index)
            : fallbackLogic.removeItemFromCart(cart, index);
        renderCart();
      });
    });
  }

  if (cartToggleBtn && cartModal) {
    cartToggleBtn.addEventListener("click", () => {
      if (typeof cartModal.showModal === "function") {
        cartModal.showModal();
      } else {
        cartModal.setAttribute("open", "");
      }
    });
  }

  if (cartCloseBtn && cartModal) {
    cartCloseBtn.addEventListener("click", () => {
      if (typeof cartModal.close === "function") {
        cartModal.close();
      } else {
        cartModal.removeAttribute("open");
      }
    });
  }

  if (cartModal) {
    cartModal.addEventListener("click", (event) => {
      if (event.target === cartModal) {
        cartModal.close();
      }
    });
  }

  if (checkoutBtn && cartModal) {
    checkoutBtn.addEventListener("click", () => {
      cart = [];
      renderCart();
      cartModal.close();
      showToast("Pedido confirmado! Seu café está sendo preparado.");
    });
  }

  // Inicialização
  applyA11yState();
  renderCart();
})();