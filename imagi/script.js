/* ============================================
   PixelForge — Main Application Logic
   ============================================ */

(function () {
    'use strict';

    // ─── DOM Elements ───────────────────────────
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => document.querySelectorAll(sel);

    const navbar = $('#navbar');
    const themeToggle = $('#theme-toggle');

    // Image Generator
    const promptInput = $('#prompt-input');
    const styleGrid = $('#style-grid');
    const widthInput = $('#width-input');
    const heightInput = $('#height-input');
    const countSlider = $('#count-slider');
    const countValue = $('#count-value');
    const generateBtn = $('#generate-btn');
    const resultsGrid = $('#results-grid');
    const resultsActions = $('#results-actions');
    const emptyState = $('#empty-state');
    const clearResultsBtn = $('#clear-results-btn');
    const downloadAllBtn = $('#download-all-btn');

    // QR Converter
    const qrTabs = $('#qr-tabs');
    const qrUrlInput = $('#qr-url-input');
    const qrTextInput = $('#qr-text-input');
    const fileInput = $('#file-input');
    const uploadZone = $('#upload-zone');
    const uploadPreview = $('#upload-preview');
    const previewImg = $('#preview-img');
    const removePreview = $('#remove-preview');
    const qrFgColor = $('#qr-fg-color');
    const qrBgColor = $('#qr-bg-color');
    const fgColorValue = $('#fg-color-value');
    const bgColorValue = $('#bg-color-value');
    const qrSizeSlider = $('#qr-size-slider');
    const qrSizeValue = $('#qr-size-value');
    const generateQrBtn = $('#generate-qr-btn');
    const qrCanvas = $('#qr-canvas');
    const qrEmptyState = $('#qr-empty-state');
    const qrResult = $('#qr-result');
    const downloadQrPng = $('#download-qr-png');
    const downloadQrSvg = $('#download-qr-svg');

    // Lightbox
    const lightbox = $('#lightbox');
    const lightboxImg = $('#lightbox-img');
    const lightboxClose = $('#lightbox-close');
    const lightboxDownload = $('#lightbox-download');
    const lightboxQr = $('#lightbox-qr');

    const toastContainer = $('#toast-container');

    // ─── State ──────────────────────────────────
    let currentStyle = 'realistic';
    let currentQrTab = 'url';
    let generatedImages = [];
    let currentLightboxSrc = '';
    let uploadedFileDataUrl = null;

    // ─── Theme ──────────────────────────────────
    function initTheme() {
        const saved = localStorage.getItem('pixelforge-theme');
        if (saved) {
            document.documentElement.setAttribute('data-theme', saved);
        } else {
            // Default to dark
            document.documentElement.setAttribute('data-theme', 'dark');
        }
    }

    themeToggle.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('pixelforge-theme', next);
    });

    initTheme();

    // ─── Navbar Scroll ──────────────────────────
    let lastScroll = 0;
    window.addEventListener('scroll', () => {
        const scrollY = window.scrollY;
        navbar.classList.toggle('scrolled', scrollY > 50);
        lastScroll = scrollY;
    });

    // ─── Nav Links ──────────────────────────────
    $$('.nav-link').forEach((link) => {
        link.addEventListener('click', () => {
            $$('.nav-link').forEach((l) => l.classList.remove('active'));
            link.classList.add('active');
        });
    });

    // ─── Style Selection ────────────────────────
    styleGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('.style-btn');
        if (!btn) return;
        $$('.style-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        currentStyle = btn.dataset.style;
    });

    // ─── Number Inputs ──────────────────────────
    $$('.num-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const input = $(`#${btn.dataset.target}`);
            const step = parseInt(input.step) || 64;
            const min = parseInt(input.min) || 256;
            const max = parseInt(input.max) || 1024;
            let val = parseInt(input.value) || 512;

            if (btn.classList.contains('num-inc')) {
                val = Math.min(val + step, max);
            } else {
                val = Math.max(val - step, min);
            }
            input.value = val;
        });
    });

    // ─── Count Slider ───────────────────────────
    countSlider.addEventListener('input', () => {
        countValue.textContent = countSlider.value;
    });

    // ─── Image Generation ───────────────────────
    // Using Picsum for realistic image generation based on seed/dimensions
    function generateImageUrl(prompt, style, width, height, index) {
        // Create a unique seed from the prompt + style + index
        const seed = hashString(prompt + style + index);
        
        // Use Picsum's seeded random images
        // Adding style-based grayscale or blur for variety
        let url = `https://picsum.photos/seed/${seed}/${width}/${height}`;

        // Apply style modifications
        if (style === 'anime' || style === 'painting') {
            url += '?blur=1';
        } else if (style === 'cyberpunk') {
            url += '?grayscale';
        }

        return url;
    }

    function hashString(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32bit int
        }
        return Math.abs(hash).toString(36);
    }

    generateBtn.addEventListener('click', async () => {
        const prompt = promptInput.value.trim();
        if (!prompt) {
            showToast('Please enter a prompt to generate images', 'error');
            promptInput.focus();
            return;
        }

        const count = parseInt(countSlider.value);
        const width = parseInt(widthInput.value);
        const height = parseInt(heightInput.value);

        // Show loading state
        generateBtn.classList.add('loading');
        const spinnerEl = document.createElement('div');
        spinnerEl.className = 'spinner';
        generateBtn.appendChild(spinnerEl);

        // Clear previous results
        if (emptyState) emptyState.style.display = 'none';
        
        // Remove old cards
        resultsGrid.querySelectorAll('.image-card, .skeleton-card').forEach(el => el.remove());
        generatedImages = [];

        // Show skeletons
        for (let i = 0; i < count; i++) {
            const skeleton = document.createElement('div');
            skeleton.className = 'skeleton-card';
            resultsGrid.appendChild(skeleton);
        }

        resultsActions.style.display = 'flex';

        // Simulate loading delay for premium feel
        await delay(800);

        // Remove skeletons
        resultsGrid.querySelectorAll('.skeleton-card').forEach(el => el.remove());

        // Generate images with staggered animation
        for (let i = 0; i < count; i++) {
            const imgUrl = generateImageUrl(prompt, currentStyle, width, height, i + Date.now());
            generatedImages.push(imgUrl);

            const card = createImageCard(imgUrl, i);
            resultsGrid.appendChild(card);
            card.style.animationDelay = `${i * 0.1}s`;
        }

        // Remove loading state
        generateBtn.classList.remove('loading');
        const sp = generateBtn.querySelector('.spinner');
        if (sp) sp.remove();

        showToast(`${count} images generated successfully!`, 'success');
    });

    function createImageCard(src, index) {
        const card = document.createElement('div');
        card.className = 'image-card';

        card.innerHTML = `
            <img src="${src}" alt="Generated image ${index + 1}" loading="lazy">
            <div class="image-card-overlay">
                <div class="image-card-actions">
                    <button class="icon-btn card-view-btn" title="View full size">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>
                        </svg>
                    </button>
                    <button class="icon-btn card-download-btn" title="Download">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
                        </svg>
                    </button>
                    <button class="icon-btn card-qr-btn" title="Convert to QR">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
                        </svg>
                    </button>
                </div>
            </div>
        `;

        // View full size
        card.querySelector('.card-view-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            openLightbox(src);
        });

        // Download
        card.querySelector('.card-download-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            downloadImage(src, `pixelforge-${index + 1}.jpg`);
        });

        // Convert to QR
        card.querySelector('.card-qr-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            scrollToSection('qr-converter');
            // Switch to URL tab and fill in
            switchQrTab('url');
            qrUrlInput.value = src;
            showToast('Image URL copied to QR converter', 'info');
        });

        // Click to open lightbox
        card.addEventListener('click', () => {
            openLightbox(src);
        });

        return card;
    }

    // ─── Clear & Download All ───────────────────
    clearResultsBtn.addEventListener('click', () => {
        resultsGrid.querySelectorAll('.image-card').forEach(el => el.remove());
        generatedImages = [];
        resultsActions.style.display = 'none';
        if (emptyState) emptyState.style.display = '';
        showToast('Results cleared', 'info');
    });

    downloadAllBtn.addEventListener('click', () => {
        if (generatedImages.length === 0) return;
        generatedImages.forEach((url, i) => {
            setTimeout(() => downloadImage(url, `pixelforge-${i + 1}.jpg`), i * 300);
        });
        showToast(`Downloading ${generatedImages.length} images...`, 'success');
    });

    // ─── Lightbox ───────────────────────────────
    function openLightbox(src) {
        currentLightboxSrc = src;
        lightboxImg.src = src;
        lightbox.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeLightbox() {
        lightbox.classList.remove('active');
        document.body.style.overflow = '';
    }

    lightboxClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeLightbox();
    });

    lightboxDownload.addEventListener('click', () => {
        downloadImage(currentLightboxSrc, 'pixelforge-image.jpg');
    });

    lightboxQr.addEventListener('click', () => {
        closeLightbox();
        scrollToSection('qr-converter');
        switchQrTab('url');
        qrUrlInput.value = currentLightboxSrc;
        showToast('Image URL copied to QR converter', 'info');
    });

    // ─── QR Code Tabs ───────────────────────────
    qrTabs.addEventListener('click', (e) => {
        const tab = e.target.closest('.qr-tab');
        if (!tab) return;
        switchQrTab(tab.dataset.tab);
    });

    function switchQrTab(tabName) {
        currentQrTab = tabName;
        $$('.qr-tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === tabName));
        $$('.qr-tab-content').forEach((c) => c.classList.remove('active'));
        $(`#tab-${tabName}`).classList.add('active');
    }

    // ─── File Upload ────────────────────────────
    uploadZone.addEventListener('click', () => fileInput.click());

    uploadZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadZone.classList.add('drag-over');
    });

    uploadZone.addEventListener('dragleave', () => {
        uploadZone.classList.remove('drag-over');
    });

    uploadZone.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadZone.classList.remove('drag-over');
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            handleFileUpload(file);
        }
    });

    fileInput.addEventListener('change', () => {
        if (fileInput.files[0]) {
            handleFileUpload(fileInput.files[0]);
        }
    });

    function handleFileUpload(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            uploadedFileDataUrl = e.target.result;
            previewImg.src = uploadedFileDataUrl;
            uploadPreview.style.display = 'block';
            showToast('Image uploaded successfully', 'success');
        };
        reader.readAsDataURL(file);
    }

    removePreview.addEventListener('click', (e) => {
        e.stopPropagation();
        uploadedFileDataUrl = null;
        uploadPreview.style.display = 'none';
        fileInput.value = '';
    });

    // ─── QR Color Pickers ───────────────────────
    qrFgColor.addEventListener('input', () => {
        fgColorValue.textContent = qrFgColor.value.toUpperCase();
    });

    qrBgColor.addEventListener('input', () => {
        bgColorValue.textContent = qrBgColor.value.toUpperCase();
    });

    qrSizeSlider.addEventListener('input', () => {
        qrSizeValue.textContent = qrSizeSlider.value + 'px';
    });

    // ─── QR Code Generation ─────────────────────
    generateQrBtn.addEventListener('click', () => {
        let data = '';

        switch (currentQrTab) {
            case 'url':
                data = qrUrlInput.value.trim();
                if (!data) {
                    showToast('Please enter an image URL', 'error');
                    qrUrlInput.focus();
                    return;
                }
                break;
            case 'upload':
                if (!uploadedFileDataUrl) {
                    showToast('Please upload an image first', 'error');
                    return;
                }
                // For uploaded images, we encode the data URL
                // Note: QR codes have size limits, so for large images we'll use a truncated URL
                data = uploadedFileDataUrl;
                if (data.length > 2953) {
                    // QR codes can't handle very large data, show a warning
                    showToast('Image is too large for QR. Using a preview URL instead.', 'info');
                    // Create a canvas thumbnail
                    data = createThumbnailDataUrl(previewImg);
                }
                break;
            case 'text':
                data = qrTextInput.value.trim();
                if (!data) {
                    showToast('Please enter text to encode', 'error');
                    qrTextInput.focus();
                    return;
                }
                break;
        }

        const size = parseInt(qrSizeSlider.value);
        const fgColor = qrFgColor.value;
        const bgColor = qrBgColor.value;

        generateQRCode(data, size, fgColor, bgColor);
    });

    function createThumbnailDataUrl(imgEl) {
        const canvas = document.createElement('canvas');
        const maxDim = 64;
        let w = imgEl.naturalWidth || 64;
        let h = imgEl.naturalHeight || 64;
        
        if (w > h) {
            h = Math.round((maxDim * h) / w);
            w = maxDim;
        } else {
            w = Math.round((maxDim * w) / h);
            h = maxDim;
        }

        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(imgEl, 0, 0, w, h);
        return canvas.toDataURL('image/jpeg', 0.5);
    }

    function generateQRCode(data, size, fgColor, bgColor) {
        // Use qrcode library
        if (typeof QRCode === 'undefined') {
            showToast('QR library not loaded. Please check your connection.', 'error');
            return;
        }

        QRCode.toCanvas(qrCanvas, data, {
            width: size,
            margin: 2,
            color: {
                dark: fgColor,
                light: bgColor
            },
            errorCorrectionLevel: 'M'
        }, (error) => {
            if (error) {
                console.error(error);
                showToast('Failed to generate QR code. Data may be too large.', 'error');
                return;
            }

            qrEmptyState.style.display = 'none';
            qrResult.style.display = 'flex';
            showToast('QR code generated successfully!', 'success');
        });
    }

    // ─── QR Downloads ───────────────────────────
    downloadQrPng.addEventListener('click', () => {
        const link = document.createElement('a');
        link.download = 'pixelforge-qrcode.png';
        link.href = qrCanvas.toDataURL('image/png');
        link.click();
        showToast('QR code downloaded as PNG', 'success');
    });

    downloadQrSvg.addEventListener('click', () => {
        const data = getCurrentQrData();
        if (!data) return;

        const size = parseInt(qrSizeSlider.value);
        const fgColor = qrFgColor.value;
        const bgColor = qrBgColor.value;

        QRCode.toString(data, {
            type: 'svg',
            width: size,
            margin: 2,
            color: {
                dark: fgColor,
                light: bgColor
            },
            errorCorrectionLevel: 'M'
        }, (err, svgString) => {
            if (err) {
                showToast('Failed to generate SVG', 'error');
                return;
            }
            const blob = new Blob([svgString], { type: 'image/svg+xml' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.download = 'pixelforge-qrcode.svg';
            link.href = url;
            link.click();
            URL.revokeObjectURL(url);
            showToast('QR code downloaded as SVG', 'success');
        });
    });

    function getCurrentQrData() {
        switch (currentQrTab) {
            case 'url': return qrUrlInput.value.trim();
            case 'upload': return uploadedFileDataUrl || '';
            case 'text': return qrTextInput.value.trim();
            default: return '';
        }
    }

    // ─── Image Download Helper ──────────────────
    function downloadImage(url, filename) {
        // For cross-origin images, we need to use fetch
        fetch(url)
            .then(res => res.blob())
            .then(blob => {
                const blobUrl = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = blobUrl;
                link.download = filename;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(blobUrl);
            })
            .catch(() => {
                // Fallback: open in new tab
                window.open(url, '_blank');
            });
    }

    // ─── Toast Notifications ────────────────────
    function showToast(message, type = 'info') {
        const icons = {
            success: '✅',
            error: '❌',
            info: 'ℹ️'
        };

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <span class="toast-icon">${icons[type]}</span>
            <span>${message}</span>
        `;

        toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('removing');
            setTimeout(() => toast.remove(), 300);
        }, 3500);
    }

    // ─── Utilities ──────────────────────────────
    function delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function scrollToSection(id) {
        const el = document.getElementById(id);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    // ─── Scroll Animations ──────────────────────
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    // Observe section headers
    $$('.section-header').forEach(el => {
        el.classList.add('animate-on-scroll');
        observer.observe(el);
    });

    // ─── Active Nav Link on Scroll ──────────────
    const sections = $$('section[id]');
    const navLinks = $$('.nav-link[data-section]');

    window.addEventListener('scroll', () => {
        let current = '';
        sections.forEach(section => {
            const sectionTop = section.offsetTop - 200;
            if (window.scrollY >= sectionTop) {
                current = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.toggle('active', link.dataset.section === current);
        });
    });

    // ─── Prompt Suggestions (Easter Egg) ────────
    const suggestions = [
        'A mystical forest with glowing mushrooms and fireflies at twilight',
        'A futuristic cityscape with flying cars and neon lights',
        'An underwater kingdom with crystal palaces and bioluminescent fish',
        'A cozy cabin in the mountains during a snowfall',
        'A magical garden with giant flowers and tiny fairies',
        'A cyberpunk street market with holographic signs',
        'A majestic dragon flying over medieval castles',
        'A serene Japanese zen garden in autumn'
    ];

    // Show a random suggestion as placeholder on each focus
    promptInput.addEventListener('focus', () => {
        const suggestion = suggestions[Math.floor(Math.random() * suggestions.length)];
        promptInput.setAttribute('placeholder', suggestion);
    });

    // ─── Keyboard Shortcuts ─────────────────────
    document.addEventListener('keydown', (e) => {
        // Ctrl/Cmd + Enter to generate
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            if (document.activeElement === promptInput || document.activeElement === document.body) {
                e.preventDefault();
                generateBtn.click();
            }
        }
    });

    console.log('%c🎨 PixelForge', 'font-size: 24px; font-weight: bold; color: #7c3aed;');
    console.log('%cAI Image Generator & QR Converter', 'font-size: 14px; color: #a78bfa;');

})();
