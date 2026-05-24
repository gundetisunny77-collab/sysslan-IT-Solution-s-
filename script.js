document.addEventListener('DOMContentLoaded', () => {

    // =========================================================================
    // 9. TOAST SYSTEM (defined first so other modules can use it)
    // =========================================================================
    function showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        if (!toast) return;

        toast.textContent = message;
        toast.classList.remove('success', 'error', 'info');
        toast.classList.add(type);
        toast.classList.add('show');

        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    // =========================================================================
    // 1. HERO 3D SCENE
    // =========================================================================
    function initHeroScene() {
        const canvas = document.getElementById('hero-canvas');
        if (!canvas || typeof THREE === 'undefined') return;

        try {
            const hero = canvas.parentElement;
            const width = hero.clientWidth || window.innerWidth;
            const height = hero.clientHeight || window.innerHeight;

            const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
            renderer.setSize(width, height);
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

            const scene = new THREE.Scene();
            scene.fog = new THREE.FogExp2(0x0a0e1a, 0.012);

            const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
            camera.position.set(0, 0, 30);

            // Floating geometric shapes
            const accentColors = [0x00d4ff, 0x7c3aed, 0xec4899, 0x10b981];
            const shapes = [];

            const geometries = [
                new THREE.IcosahedronGeometry(2, 0),
                new THREE.TorusGeometry(1.5, 0.5, 16, 32),
                new THREE.OctahedronGeometry(1.8, 0),
                new THREE.TorusKnotGeometry(1.2, 0.4, 64, 8),
                new THREE.DodecahedronGeometry(1.6, 0),
                new THREE.IcosahedronGeometry(1, 1),
                new THREE.TorusGeometry(2, 0.3, 16, 32)
            ];

            geometries.forEach((geo, i) => {
                const isWireframe = i % 2 === 0;
                const color = accentColors[i % accentColors.length];
                const material = new THREE.MeshStandardMaterial({
                    color,
                    wireframe: isWireframe,
                    transparent: !isWireframe,
                    opacity: isWireframe ? 1.0 : 0.6
                });

                const mesh = new THREE.Mesh(geo, material);
                mesh.position.set(
                    (Math.random() - 0.5) * 30,
                    (Math.random() - 0.5) * 16,
                    (Math.random() * 15) - 10
                );

                mesh.userData.rotationSpeed = {
                    x: (Math.random() - 0.5) * 0.01,
                    y: (Math.random() - 0.5) * 0.01
                };
                mesh.userData.floatOffset = Math.random() * Math.PI * 2;
                mesh.userData.originalY = mesh.position.y;

                scene.add(mesh);
                shapes.push(mesh);
            });

            // Particle starfield
            const starCount = 800;
            const starGeo = new THREE.BufferGeometry();
            const starPositions = new Float32Array(starCount * 3);
            for (let i = 0; i < starCount; i++) {
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos((Math.random() * 2) - 1);
                const r = Math.random() * 80;
                starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
                starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
                starPositions[i * 3 + 2] = r * Math.cos(phi);
            }
            starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
            const starMat = new THREE.PointsMaterial({
                color: 0xffffff,
                size: 0.15,
                transparent: true,
                opacity: 0.6
            });
            const starField = new THREE.Points(starGeo, starMat);
            scene.add(starField);

            // Lights
            scene.add(new THREE.AmbientLight(0x404060, 0.5));
            const pointLight1 = new THREE.PointLight(0x00d4ff, 1.5, 50);
            pointLight1.position.set(10, 10, 10);
            scene.add(pointLight1);
            const pointLight2 = new THREE.PointLight(0x7c3aed, 1, 40);
            pointLight2.position.set(-10, -5, 10);
            scene.add(pointLight2);

            // Animation loop
            function animateHero() {
                requestAnimationFrame(animateHero);
                const time = Date.now() * 0.001;

                shapes.forEach((mesh) => {
                    mesh.rotation.x += mesh.userData.rotationSpeed.x;
                    mesh.rotation.y += mesh.userData.rotationSpeed.y;
                    mesh.position.y = mesh.userData.originalY + Math.sin(time + mesh.userData.floatOffset) * 0.5;
                });

                starField.rotation.y += 0.0002;
                starField.rotation.x += 0.0001;

                renderer.render(scene, camera);
            }
            animateHero();

            // Handle resize
            window.addEventListener('resize', () => {
                const w = hero.clientWidth || window.innerWidth;
                const h = hero.clientHeight || window.innerHeight;
                camera.aspect = w / h;
                camera.updateProjectionMatrix();
                renderer.setSize(w, h);
            });

        } catch (err) {
            console.error('Hero scene initialization failed:', err);
        }
    }



    // =========================================================================
    // 3. CART SYSTEM
    // =========================================================================
    const cart = [];

    function initCart() {
        const cartBtn = document.getElementById('cart-btn');
        const cartDrawer = document.getElementById('cart-drawer');
        const closeCartBtn = document.getElementById('close-cart');
        const overlay = document.getElementById('overlay');
        const cartCountEl = document.getElementById('cart-count');
        const cartItemsEl = document.getElementById('cart-items');
        const cartTotalEl = document.getElementById('cart-total');
        const checkoutBtn = document.getElementById('checkout-btn');

        function updateCartCount() {
            const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
            if (cartCountEl) {
                cartCountEl.textContent = totalQty;
                cartCountEl.classList.add('bump');
                setTimeout(() => cartCountEl.classList.remove('bump'), 300);
            }
        }

        function updateCartTotal() {
            const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
            if (cartTotalEl) {
                cartTotalEl.textContent = '$' + total.toFixed(2);
            }
        }

        function renderCart() {
            if (!cartItemsEl) return;

            if (cart.length === 0) {
                cartItemsEl.innerHTML = '<p class="empty-cart">Your cart is empty</p>';
                updateCartTotal();
                return;
            }

            cartItemsEl.innerHTML = cart.map(function(item, index) {
                return '<div class="cart-item" data-index="' + index + '">' +
                    '<img src="' + item.image + '" alt="' + item.name + '">' +
                    '<div class="cart-item-info">' +
                        '<h4>' + item.name + '</h4>' +
                        '<p>$' + item.price.toFixed(2) + '</p>' +
                        '<div class="cart-item-qty">' +
                            '<button class="qty-btn qty-minus" data-index="' + index + '">−</button>' +
                            '<span class="qty-value">' + item.qty + '</span>' +
                            '<button class="qty-btn qty-plus" data-index="' + index + '">+</button>' +
                        '</div>' +
                    '</div>' +
                    '<button class="cart-item-remove" data-index="' + index + '">&times;</button>' +
                '</div>';
            }).join('');

            updateCartTotal();
        }

        function addToCart(name, price, image) {
            const existingItem = cart.find(item => item.name === name);
            if (existingItem) {
                existingItem.qty++;
            } else {
                cart.push({ name, price: parseFloat(price), image, qty: 1 });
            }
            updateCartCount();
            renderCart();
            showToast('Added to cart!');
        }

        // Add to cart from product cards and modal
        document.addEventListener('click', (e) => {
            const cartBtnEl = e.target.closest('.btn-cart');
            if (!cartBtnEl) return;

            // Prevent if already in "added" state
            if (cartBtnEl.classList.contains('added')) return;

            const card = cartBtnEl.closest('.product-card');
            if (card) {
                // Product card add-to-cart
                const name = card.getAttribute('data-name') || 'Product';
                const price = card.getAttribute('data-price') || '0';
                const imgEl = card.querySelector('.card-image-wrapper img');
                const image = imgEl ? imgEl.src : '';

                addToCart(name, price, image);
            }

            // Button feedback
            const originalText = cartBtnEl.textContent;
            cartBtnEl.textContent = '✓ Added';
            cartBtnEl.classList.add('added');
            setTimeout(() => {
                cartBtnEl.textContent = originalText;
                cartBtnEl.classList.remove('added');
            }, 2000);
        });

        // Cart item quantity and remove
        if (cartItemsEl) {
            cartItemsEl.addEventListener('click', (e) => {
                const target = e.target;
                const index = parseInt(target.getAttribute('data-index'));

                if (target.classList.contains('qty-minus') && cart[index]) {
                    cart[index].qty--;
                    if (cart[index].qty <= 0) cart.splice(index, 1);
                    updateCartCount();
                    renderCart();
                } else if (target.classList.contains('qty-plus') && cart[index]) {
                    cart[index].qty++;
                    updateCartCount();
                    renderCart();
                } else if (target.classList.contains('cart-item-remove')) {
                    cart.splice(index, 1);
                    updateCartCount();
                    renderCart();
                }
            });
        }

        // Open cart drawer
        function openCartDrawer() {
            if (cartDrawer) cartDrawer.classList.add('open');
            if (overlay) overlay.classList.add('active');
        }

        function closeCartDrawer() {
            if (cartDrawer) cartDrawer.classList.remove('open');
            if (overlay) overlay.classList.remove('active');
        }

        if (cartBtn) cartBtn.addEventListener('click', openCartDrawer);
        if (closeCartBtn) closeCartBtn.addEventListener('click', closeCartDrawer);
        if (overlay) overlay.addEventListener('click', closeCartDrawer);

        // Checkout
        if (checkoutBtn) {
            checkoutBtn.addEventListener('click', () => {
                if (cart.length > 0) {
                    showToast('Order placed successfully! 🎉');
                    cart.length = 0;
                    updateCartCount();
                    renderCart();
                } else {
                    showToast('Cart is empty', 'error');
                }
            });
        }

        // Initial render
        renderCart();
    }

    // =========================================================================
    // 4. CATEGORY FILTER
    // =========================================================================
    function initFilters() {
        const filterTabs = document.querySelectorAll('.filter-tab');
        const productCards = document.querySelectorAll('.product-card');

        if (filterTabs.length === 0) return;

        filterTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                filterTabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');

                const filter = tab.getAttribute('data-filter');
                let visibleIndex = 0;

                productCards.forEach((card) => {
                    const category = card.getAttribute('data-category');

                    if (filter === 'all' || category === filter) {
                        card.classList.remove('hidden');
                        card.style.opacity = '0';
                        card.style.transform = 'translateY(20px)';
                        const delay = visibleIndex * 80;
                        setTimeout(() => {
                            card.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
                            card.style.opacity = '1';
                            card.style.transform = 'translateY(0)';
                        }, delay);
                        visibleIndex++;
                    } else {
                        card.classList.add('hidden');
                    }
                });
            });
        });
    }

    // =========================================================================
    // 5. SCROLL REVEAL
    // =========================================================================
    function initScrollReveal() {
        const revealElements = document.querySelectorAll('.reveal');
        if (revealElements.length === 0) return;

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const el = entry.target;
                    if (el.classList.contains('product-card')) {
                        const cards = Array.from(document.querySelectorAll('.product-card.reveal'));
                        const index = cards.indexOf(el);
                        el.style.transitionDelay = (index * 0.1) + 's';
                    }
                    el.classList.add('visible');
                    observer.unobserve(el);
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        });

        revealElements.forEach(el => observer.observe(el));
    }

    // =========================================================================
    // 6. HEADER SCROLL EFFECT
    // =========================================================================
    function initHeaderScroll() {
        const header = document.getElementById('main-header');
        if (!header) return;

        window.addEventListener('scroll', () => {
            if (window.scrollY > 50) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
        }, { passive: true });
    }

    // =========================================================================
    // 7. MOBILE MENU
    // =========================================================================
    function initMobileMenu() {
        const hamburger = document.getElementById('hamburger');
        const navMenu = document.getElementById('nav-menu');

        if (!hamburger || !navMenu) return;

        hamburger.addEventListener('click', () => {
            hamburger.classList.toggle('active');
            navMenu.classList.toggle('open');
        });

        const navLinks = navMenu.querySelectorAll('a');
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                hamburger.classList.remove('active');
                navMenu.classList.remove('open');
            });
        });
    }

    // =========================================================================
    // 8. CONTACT FORM
    // =========================================================================
    function initContactForm() {
        const form = document.getElementById('contact-form');
        if (!form) return;

        form.addEventListener('submit', (e) => {
            e.preventDefault();

            const nameEl = document.getElementById('name');
            const emailEl = document.getElementById('email');
            const messageEl = document.getElementById('message');

            const nameVal = nameEl ? nameEl.value.trim() : '';
            const emailVal = emailEl ? emailEl.value.trim() : '';
            const messageVal = messageEl ? messageEl.value.trim() : '';

            if (!nameVal || !emailVal || !messageVal) {
                showToast('Please fill in all fields', 'error');
                return;
            }

            if (!emailVal.includes('@') || !emailVal.includes('.')) {
                showToast('Please enter a valid email address', 'error');
                return;
            }

            showToast('Thanks ' + nameVal + '! We\'ll be in touch soon. ✨');
            form.reset();
        });
    }

    // =========================================================================
    // 10. INITIALIZE ALL
    // =========================================================================
    initHeroScene();
    initCart();
    initFilters();
    initScrollReveal();
    initMobileMenu();
    initContactForm();
    initHeaderScroll();

});
