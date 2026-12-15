/**
 * ==============================================================================
 * PORTFOLIO CLIENT ARCHITECTURE
 * Author: Sudhanshu Kumar Agasti
 * Stack: Locomotive Scroll + GSAP ScrollTrigger + High-DPI HTML5 Canvas Sequencer
 * ==============================================================================
 */

'use strict';

(function () {
  // Global State & Configuration
  const CONFIG = {
    frameCount: 300,
    framePathPrefix: './male',
    frameExtension: '.webp',
    canvasId: '#hero-canvas',
    scrollerId: '#main',
    isMobile: window.innerWidth <= 768,
    // Senior Performance Strategy:
    // 1. Initial critical batch: Only wait for first 15 frames to achieve Instant First-Paint (<1s)
    // 2. High-priority keyframes: Next load every 5th frame for fast scrubbing
    // 3. Background stream with concurrency control (max 6 active requests) to prevent network choke
    criticalThreshold: 15,
    concurrencyLimit: 6,
  };

  /**
   * Helper: Pad frame indices (0 -> male0001.png)
   */
  const getFramePath = (index) => {
    const padded = String(index + 1).padStart(4, '0');
    return `${CONFIG.framePathPrefix}${padded}${CONFIG.frameExtension}`;
  };

  /**
   * 1. Initialize Icons (Lucide)
   */
  const initIcons = () => {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  };

  /**
   * 2. Smooth Scrolling Architecture (Modern Studio Freight Lenis)
   */
  let lenis = null;

  const initScrollEngine = () => {
    gsap.registerPlugin(ScrollTrigger);

    lenis = new Lenis({
      lerp: 0.075,
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.1,
    });

    // Connect Lenis to GSAP ScrollTrigger
    lenis.on('scroll', ScrollTrigger.update);

    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });

    gsap.ticker.lagSmoothing(0);
  };

  /**
   * 3. Canvas Frame Sequence Engine
   */
  const canvas = document.querySelector(CONFIG.canvasId);
  const context = canvas ? canvas.getContext('2d', { alpha: false }) : null;

  const imageSeq = { frame: 0 };
  const images = [];
  let loadedCount = 0;

  // DOM Elements for Preloader
  const loaderEl = document.getElementById('loader');
  const progressBar = document.getElementById('loader-progress');
  const percentText = document.getElementById('loader-percent');
  const loaderStatus = document.getElementById('loader-status');
  const loaderRunner = document.getElementById('loader-runner');

  /**
   * Resize Canvas with Device Pixel Ratio (Retina Display Sharpness)
   */
  const resizeCanvas = () => {
    if (!canvas || !context) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2); // Cap at 2 for GPU efficiency
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    render();
  };

  /**
   * Helper: Find best rendered frame (nearest loaded neighbor)
   * Prevents black frames or flickering while background assets stream in.
   */
  const getNearestLoadedImage = (targetIndex) => {
    if (images[targetIndex] && images[targetIndex].complete && images[targetIndex].naturalWidth > 0) {
      return images[targetIndex];
    }
    // Search backward
    for (let i = targetIndex - 1; i >= 0; i--) {
      if (images[i] && images[i].complete && images[i].naturalWidth > 0) {
        return images[i];
      }
    }
    // Search forward
    for (let i = targetIndex + 1; i < CONFIG.frameCount; i++) {
      if (images[i] && images[i].complete && images[i].naturalWidth > 0) {
        return images[i];
      }
    }
    return null;
  };

  /**
   * Draw Scaled Frame onto Canvas without Aggressive Zoom/Cropping
   */
  const render = () => {
    if (!canvas || !context) return;
    const currentImg = getNearestLoadedImage(imageSeq.frame);
    if (!currentImg) return;

    const cw = canvas.width;
    const ch = canvas.height;
    const iw = currentImg.naturalWidth || currentImg.width;
    const ih = currentImg.naturalHeight || currentImg.height;

    if (!iw || !ih) return;

    const hRatio = cw / iw;
    const vRatio = ch / ih;
    
    // On desktop, clamp the scale so 1920x1080 3D character isn't blown up/zoomed excessively
    const isDesktop = window.innerWidth > 768;
    const ratio = isDesktop 
      ? Math.max(hRatio, vRatio * 0.95) 
      : Math.max(hRatio, vRatio);

    const shiftX = (cw - iw * ratio) / 2;
    const isMobilePortrait = window.innerWidth <= 768 && window.innerHeight > window.innerWidth;
    const shiftY = isMobilePortrait 
      ? (ch - ih * ratio) / 2 + (ch * 0.08) 
      : (ch - ih * ratio) / 2;

    context.fillStyle = '#06070a';
    context.fillRect(0, 0, cw, ch);
    context.drawImage(currentImg, 0, 0, iw, ih, shiftX, shiftY, iw * ratio, ih * ratio);
  };

  /**
   * Dismiss Preloader & Reveal Canvas Smoothly (with minimum showcase duration)
   */
  let hasRevealedUI = false;
  let minLoaderElapsed = false;
  const MIN_LOADER_DURATION = 1200;
  const loaderStartTime = performance.now();

  const tryRevealSite = () => {
    if (hasRevealedUI || !minLoaderElapsed || loadedCount < CONFIG.criticalThreshold) return;
    revealSite();
  };

  const revealSite = () => {
    if (hasRevealedUI) return;
    hasRevealedUI = true;

    if (loaderStatus) loaderStatus.textContent = 'SYSTEM READY.';
    if (progressBar) progressBar.style.width = '100%';
    if (percentText) percentText.textContent = '100%';

    setTimeout(() => {
      if (loaderEl) {
        loaderEl.classList.add('is-loaded');
      }
      render();
      ScrollTrigger.refresh();
    }, 300);
  };

  // Smooth deterministic preloader animation over MIN_LOADER_DURATION
  const animateLoaderProgress = () => {
    if (hasRevealedUI) return;
    const elapsed = performance.now() - loaderStartTime;
    const timeRatio = Math.min(1, elapsed / MIN_LOADER_DURATION);
    const assetRatio = Math.min(1, loadedCount / CONFIG.criticalThreshold);
    const combinedProgress = Math.floor(Math.min(timeRatio, assetRatio) * 100);

    if (progressBar) progressBar.style.width = `${combinedProgress}%`;
    if (loaderRunner) loaderRunner.style.left = `${combinedProgress}%`;
    if (percentText) percentText.textContent = `${String(combinedProgress).padStart(2, '0')}%`;

    if (loaderStatus) {
      if (timeRatio < 0.35) {
        loaderStatus.textContent = 'INITIALIZING 3D ENGINE...';
      } else if (timeRatio < 0.72) {
        loaderStatus.textContent = 'STREAMING CANVAS FRAMES...';
      } else if (timeRatio < 0.98) {
        loaderStatus.textContent = 'CALIBRATING SHADERS...';
      }
    }

    if (timeRatio >= 1) {
      minLoaderElapsed = true;
      tryRevealSite();
    } else {
      requestAnimationFrame(animateLoaderProgress);
    }
  };
  requestAnimationFrame(animateLoaderProgress);

  /**
   * Preloader progress handler with Fast First-Paint Strategy
   */
  const onImageLoad = () => {
    loadedCount++;
    if (!hasRevealedUI && loadedCount >= CONFIG.criticalThreshold) {
      tryRevealSite();
    }
  };

  /**
   * Preload Image Sequence Asset Pipeline with Concurrency Pool & Keyframing
   * Engineered for instant TTI (Time to Interactive) & 0 network throttling.
   */
  const initAssetPipeline = () => {
    // 1. Initialize image objects slots
    for (let i = 0; i < CONFIG.frameCount; i++) {
      images[i] = new Image();
    }

    // 2. Prioritized loading order queue:
    // Priority 1: Critical initial batch (0 to 14) for instant hero paint
    // Priority 2: Keyframes spaced every 4 frames (scrubbing anchors across the entire page)
    // Priority 3: Remaining intermediate frames (fills in 60fps micro-steps)
    const priorityQueue = [];
    const queuedSet = new Set();

    // Priority 1: First 15 frames
    for (let i = 0; i < Math.min(CONFIG.criticalThreshold, CONFIG.frameCount); i++) {
      priorityQueue.push(i);
      queuedSet.add(i);
    }

    // Priority 2: Keyframes (every 4th frame)
    for (let i = 0; i < CONFIG.frameCount; i += 4) {
      if (!queuedSet.has(i)) {
        priorityQueue.push(i);
        queuedSet.add(i);
      }
    }

    // Priority 3: All remaining frames
    for (let i = 0; i < CONFIG.frameCount; i++) {
      if (!queuedSet.has(i)) {
        priorityQueue.push(i);
        queuedSet.add(i);
      }
    }

    // 3. Worker Pool with bounded concurrency (avoids HTTP/2 stream exhaustion)
    let activeWorkers = 0;
    let queueIndex = 0;

    const pumpQueue = () => {
      while (activeWorkers < CONFIG.concurrencyLimit && queueIndex < priorityQueue.length) {
        const frameIndex = priorityQueue[queueIndex++];
        activeWorkers++;

        const img = images[frameIndex];
        img.onload = () => {
          onImageLoad();
          activeWorkers--;
          pumpQueue();
        };
        img.onerror = () => {
          onImageLoad();
          activeWorkers--;
          pumpQueue();
        };
        img.src = getFramePath(frameIndex);
      }
    };

    // Kickstart worker pool
    pumpQueue();

    // Safety fallback: Never keep user stuck behind loader
    setTimeout(() => {
      revealSite();
    }, MIN_LOADER_DURATION + 1500);

    // Smooth Parallax Fade-Out for Hero Text as user scrolls down
    gsap.to('.hero-content-layer', {
      y: -120,
      opacity: 0,
      ease: 'none',
      scrollTrigger: {
        trigger: '#hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      },
    });

    // Scroll scrubbing animation across the entire document scroll (60fps coalesced)
    let lastRenderedFrame = -1;
    let renderPending = false;
    const scheduleRender = () => {
      const targetFrame = Math.round(imageSeq.frame);
      if (targetFrame === lastRenderedFrame || renderPending) return;
      renderPending = true;
      requestAnimationFrame(() => {
        renderPending = false;
        lastRenderedFrame = Math.round(imageSeq.frame);
        imageSeq.frame = lastRenderedFrame;
        render();
      });
    };

    gsap.to(imageSeq, {
      frame: CONFIG.frameCount - 1,
      ease: 'none',
      scrollTrigger: {
        trigger: document.body,
        start: 'top top',
        end: () => ScrollTrigger.maxScroll(window),
        scrub: 1.4,
        invalidateOnRefresh: true,
      },
      onUpdate: scheduleRender,
    });
  };

  /**
   * 4. Interactive Custom Cursor (Hardware Accelerated)
   */
  const initCustomCursor = () => {
    if (window.matchMedia('(hover: none)').matches) return;

    const cursorDot = document.querySelector('.cursor-dot');
    const cursorAura = document.querySelector('.cursor-aura');
    if (!cursorDot || !cursorAura) return;

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let auraX = mouseX;
    let auraY = mouseY;

    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      cursorDot.style.transform = `translate(${mouseX}px, ${mouseY}px)`;
    }, { passive: true });

    // Smooth RAF trailing ambient aura
    const renderCursor = () => {
      auraX += (mouseX - auraX) * 0.14;
      auraY += (mouseY - auraY) * 0.14;
      cursorAura.style.transform = `translate(${auraX}px, ${auraY}px)`;
      requestAnimationFrame(renderCursor);
    };
    requestAnimationFrame(renderCursor);

    // Hover state on links & interactive elements
    const interactives = document.querySelectorAll('a, button, .icon-btn, .tag-cloud li');
    interactives.forEach((el) => {
      el.addEventListener('mouseenter', () => document.body.classList.add('is-hovering'));
      el.addEventListener('mouseleave', () => document.body.classList.remove('is-hovering'));
    });
  };

  /**
   * 5. Mobile Navigation & Drawer Handling
   */
  const initNavigation = () => {
    const toggle = document.getElementById('mobile-toggle');
    const drawer = document.getElementById('mobile-drawer');
    const mobileLinks = document.querySelectorAll('.mobile-nav-link');

    if (!toggle || !drawer) return;

    const toggleDrawer = (open) => {
      const isOpen = open !== undefined ? open : !drawer.classList.contains('is-open');
      drawer.classList.toggle('is-open', isOpen);
      toggle.classList.toggle('is-active', isOpen);
      toggle.setAttribute('aria-expanded', String(isOpen));

      if (isOpen) {
        drawer.removeAttribute('inert');
      } else {
        // Blur any focused element inside drawer before setting inert to avoid W3C accessibility warning
        if (drawer.contains(document.activeElement)) {
          document.activeElement.blur();
        }
        drawer.setAttribute('inert', '');
      }

      document.body.style.overflow = isOpen ? 'hidden' : '';
    };

    toggle.addEventListener('click', () => toggleDrawer());

    const scrollToSection = (targetId, offset = -70) => {
      if (!targetId || !targetId.startsWith('#')) return;
      const targetEl = document.querySelector(targetId);
      if (!targetEl) return;

      if (lenis) {
        lenis.scrollTo(targetEl, { offset: offset, duration: 1.2 });
        return;
      }

      // Fallback
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    // Auto-close drawer on link click and trigger smooth scroll
    mobileLinks.forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = link.getAttribute('href');
        toggleDrawer(false);
        setTimeout(() => scrollToSection(targetId, -60), 200);
      });
    });

    // Desktop nav smooth jump + immediate active color state on click
    const navItems = Array.from(document.querySelectorAll('.nav-links .nav-item'));
    const desktopLinks = document.querySelectorAll('.nav-links a, .brand-link');
    const logoAudio = document.getElementById('logo-audio');
    let isProgrammaticScroll = false;
    let programmaticTimer = null;

    desktopLinks.forEach((link) => {
      link.addEventListener('click', (e) => {
        if (link.classList.contains('brand-link') && logoAudio) {
          logoAudio.currentTime = 0;
          logoAudio.play().catch(() => {});
        }
        const targetId = link.getAttribute('href');
        if (targetId && targetId.startsWith('#')) {
          e.preventDefault();
          if (link.classList.contains('nav-item')) {
            navItems.forEach((item) => item.classList.remove('is-active'));
            link.classList.add('is-active');
            isProgrammaticScroll = true;
            clearTimeout(programmaticTimer);
            programmaticTimer = setTimeout(() => {
              isProgrammaticScroll = false;
            }, 1300);
          }
          scrollToSection(targetId, -70);
        }
      });
    });

    // Navbar scrolled state & Scroll-Spy active pill highlighting
    const navbar = document.getElementById('nav');
    const sections = navItems
      .map((item) => document.querySelector(item.getAttribute('href')))
      .filter(Boolean);

    // Vertical Progress Spine Sync
    const spineFill = document.getElementById('spine-fill');
    const spineDots = Array.from(document.querySelectorAll('.progress-spine .spine-dot'));
    const spineSections = spineDots
      .map((dot) => document.querySelector(dot.getAttribute('href')))
      .filter(Boolean);

    spineDots.forEach((dot) => {
      dot.addEventListener('click', (e) => {
        e.preventDefault();
        scrollToSection(dot.getAttribute('href'), -70);
      });
    });

    const updateNavState = () => {
      if (navbar) {
        navbar.classList.toggle('is-scrolled', window.scrollY > 30);
      }
      if (spineFill) {
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const pct = Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100));
        spineFill.style.height = `${pct.toFixed(1)}%`;
      }

      let spineActiveId = '#hero';
      spineSections.forEach((sec) => {
        if (sec.getBoundingClientRect().top <= 200) {
          spineActiveId = `#${sec.id}`;
        }
      });
      spineDots.forEach((dot) => {
        dot.classList.toggle('is-active', dot.getAttribute('href') === spineActiveId);
      });

      if (isProgrammaticScroll) return;

      let activeId = null;
      sections.forEach((sec) => {
        if (sec.getBoundingClientRect().top <= 160) {
          activeId = `#${sec.id}`;
        }
      });
      navItems.forEach((item) => {
        item.classList.toggle('is-active', item.getAttribute('href') === activeId);
      });
    };

    window.addEventListener('scroll', updateNavState, { passive: true });
    updateNavState();
  };

  /**
   * 6. ScrollTrigger Sequential Card Unfold & Stacking Deck Architecture
   */
  const initScrollReveals = () => {
    // 0. Hero Headline Per-Letter Wave Effect (Desktop Hover + Mobile Touch)
    const heroLines = document.querySelectorAll('.hero-headline .line-reveal');
    if (heroLines.length) {
      heroLines.forEach((line) => {
        const text = line.textContent;
        line.textContent = '';
        const chars = [];

        for (const ch of text) {
          const span = document.createElement('span');
          span.className = 'wave-char';
          span.innerHTML = ch === ' ' ? '&nbsp;' : ch;
          line.appendChild(span);
          chars.push(span);
        }

        const triggerWaveAt = (idx) => {
          chars.forEach((target, tIdx) => {
            const dist = Math.abs(tIdx - idx);
            let lift = 0;
            if (dist === 0) lift = -18;
            else if (dist === 1) lift = -11;
            else if (dist === 2) lift = -5;

            gsap.to(target, {
              y: lift,
              duration: 0.28,
              ease: 'power2.out',
              overwrite: 'auto',
            });
          });
        };

        const resetWave = () => {
          gsap.to(chars, {
            y: 0,
            duration: 0.55,
            ease: 'elastic.out(1, 0.5)',
            overwrite: 'auto',
          });
        };

        chars.forEach((charEl, idx) => {
          charEl.addEventListener('mouseenter', () => triggerWaveAt(idx));
        });

        line.addEventListener('mouseleave', resetWave);

        // Mobile & Tablet Touch Support
        const handleTouch = (e) => {
          const touch = e.touches[0];
          if (!touch) return;
          const el = document.elementFromPoint(touch.clientX, touch.clientY);
          const idx = chars.indexOf(el);
          if (idx !== -1) {
            triggerWaveAt(idx);
          }
        };

        line.addEventListener('touchstart', handleTouch, { passive: true });
        line.addEventListener('touchmove', handleTouch, { passive: true });
        line.addEventListener('touchend', resetWave, { passive: true });
        line.addEventListener('touchcancel', resetWave, { passive: true });
      });
    }

    // 1. Section Header Reveals
    const headers = document.querySelectorAll('.section-header');
    headers.forEach((header) => {
      gsap.from(header, {
        opacity: 0,
        y: 40,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: header,
          start: 'top 88%',
          toggleActions: 'play none none reverse',
        },
      });
    });

    // 2. Sequential Stacking Containers (Projects, Skills, About, Experience)
    // Projects Stack: As each card scrolls up, the one below reveals and stacks over it
    const projectCards = document.querySelectorAll('.projects-showcase .project-card');
    projectCards.forEach((card) => {
      // Cursor-tracking spotlight + 3D magnetic perspective tilt on project cards (desktop/hover devices)
      if (!window.matchMedia('(hover: none)').matches) {
        card.addEventListener('mousemove', (e) => {
          const rect = card.getBoundingClientRect();
          const relX = (e.clientX - rect.left) / rect.width;
          const relY = (e.clientY - rect.top) / rect.height;
          card.style.setProperty('--mouse-x', `${(relX * 100).toFixed(1)}%`);
          card.style.setProperty('--mouse-y', `${(relY * 100).toFixed(1)}%`);

          const rotateY = (relX - 0.5) * 6; // ±3 deg
          const rotateX = (0.5 - relY) * 5; // ±2.5 deg
          gsap.to(card, {
            rotateX,
            rotateY,
            transformPerspective: 1000,
            duration: 0.35,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        }, { passive: true });

        card.addEventListener('mouseleave', () => {
          gsap.to(card, {
            rotateX: 0,
            rotateY: 0,
            duration: 0.5,
            ease: 'power3.out',
            overwrite: 'auto',
          });
        });
      }

      gsap.fromTo(
        card,
        {
          opacity: 0.8,
          y: 60,
        },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: card,
            start: 'top 85%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    });

    // 3. Technical Arsenal: Horizontal Right-to-Left Wavy Scroll-Linked Track
    const skillsSection = document.getElementById('skills');
    const skillsTrack = document.getElementById('skills-track');
    if (skillsSection && skillsTrack) {
      const skillCards = Array.from(skillsTrack.querySelectorAll('.skill-group'));
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (!prefersReducedMotion && skillCards.length) {
        const getScrollDistance = () => {
          const parentWidth = skillsTrack.parentElement
            ? skillsTrack.parentElement.clientWidth
            : window.innerWidth;
          return Math.max(0, skillsTrack.scrollWidth - parentWidth + 40);
        };

        gsap.fromTo(
          skillsTrack,
          { x: () => Math.min(window.innerWidth * 0.22, 220) },
          {
            x: () => -getScrollDistance(),
            ease: 'none',
            scrollTrigger: {
              trigger: skillsSection,
              start: 'top top',
              end: () => `+=${Math.max(getScrollDistance(), window.innerHeight * 1.1)}`,
              pin: true,
              scrub: 1,
              anticipatePin: 1,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                const isMobile = window.innerWidth <= 768;
                const amplitude = isMobile ? 16 : 28;
                const tilt = isMobile ? 1.5 : 2.5;
                const progress = self.progress;

                skillCards.forEach((card, idx) => {
                  const phase = progress * Math.PI * 3.5 + idx * 0.95;
                  gsap.set(card, {
                    y: Math.sin(phase) * amplitude,
                    rotation: Math.cos(phase) * tilt,
                  });
                });
              },
            },
          }
        );
      }
    }

    const otherContainers = [
      '.about-grid',
      '.timeline-wrapper',
      '.edu-grid',
      '.contact-cta'
    ];

    otherContainers.forEach((containerSelector) => {
      const container = document.querySelector(containerSelector);
      if (!container) return;

      const cards = container.querySelectorAll('.glass-panel');
      if (!cards.length) return;

      // Sequential stagger entrance when user enters the section (Clean Y-axis translate only, no zoom/scale)
      gsap.fromTo(
        cards,
        {
          opacity: 0,
          y: 60,
        },
        {
          opacity: 1,
          y: 0,
          duration: 0.85,
          stagger: 0.16,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: container,
            start: 'top 82%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    });
  };

  /**
   * 7. Command Palette (Ctrl + K) & Toast Notifications
   */
  const initCommandPalette = () => {
    const backdrop = document.getElementById('cmd-palette');
    const trigger = document.getElementById('cmd-trigger');
    const input = document.getElementById('cmd-input');
    const list = document.getElementById('cmd-list');
    const toast = document.getElementById('toast-banner');
    if (!backdrop || !input || !list) return;

    const items = Array.from(list.querySelectorAll('.cmd-item'));
    let selectedIdx = 0;
    let toastTimer = null;

    const showToast = (msg) => {
      if (!toast) return;
      toast.textContent = msg;
      toast.classList.add('is-visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2400);
    };

    const getVisibleItems = () => items.filter((el) => !el.hidden);

    const updateSelection = (newIdx) => {
      const visible = getVisibleItems();
      if (!visible.length) return;
      selectedIdx = (newIdx + visible.length) % visible.length;
      items.forEach((el) => el.classList.remove('is-selected'));
      visible[selectedIdx].classList.add('is-selected');
      visible[selectedIdx].scrollIntoView({ block: 'nearest' });
    };

    const openPalette = () => {
      backdrop.hidden = false;
      input.value = '';
      items.forEach((el) => { el.hidden = false; });
      updateSelection(0);
      setTimeout(() => input.focus(), 20);
    };

    const closePalette = () => {
      backdrop.hidden = true;
    };

    const executeItem = (el) => {
      if (!el) return;
      const action = el.dataset.action;
      const target = el.dataset.target;
      closePalette();

      if (action === 'scroll' && target) {
        const targetEl = document.querySelector(target);
        if (targetEl && lenis) lenis.scrollTo(targetEl, { offset: -70, duration: 1.1 });
        else if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth' });
      } else if (action === 'resume') {
        const a = document.createElement('a');
        a.href = 'Sudhanshu_Agasti_Resume.pdf';
        a.download = 'Sudhanshu_Agasti_Resume.pdf';
        a.click();
        showToast('Downloading Sudhanshu_Agasti_Resume.pdf...');
      } else if (action === 'copy-email') {
        navigator.clipboard?.writeText('sudhanshuagasti588@gmail.com');
        showToast('Email copied: sudhanshuagasti588@gmail.com');
      } else if (action === 'link' && target) {
        window.open(target, '_blank', 'noopener,noreferrer');
      }
    };

    trigger?.addEventListener('click', openPalette);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closePalette();
    });

    items.forEach((el) => {
      el.addEventListener('click', () => executeItem(el));
    });

    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      items.forEach((el) => {
        const text = (el.textContent + ' ' + (el.dataset.keywords || '')).toLowerCase();
        el.hidden = q.length > 0 && !text.includes(q);
      });
      updateSelection(0);
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        backdrop.hidden ? openPalette() : closePalette();
        return;
      }
      if (backdrop.hidden) return;
      if (e.key === 'Escape') {
        closePalette();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        updateSelection(selectedIdx + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        updateSelection(selectedIdx - 1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        executeItem(getVisibleItems()[selectedIdx]);
      }
    });
  };

  /**
   * Bootstrap Application Lifecycle
   */
  const bootstrap = () => {
    initIcons();
    initScrollEngine();
    resizeCanvas();
    initAssetPipeline();
    initCustomCursor();
    initNavigation();
    initScrollReveals();
    initCommandPalette();

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resizeCanvas();
        ScrollTrigger.refresh();
      }, 150);
    }, { passive: true });

    // Fallback safety: If preloader hangs for any reason, auto dismiss after 5s
    setTimeout(() => {
      if (loaderEl && !loaderEl.classList.contains('is-loaded')) {
        loaderEl.classList.add('is-loaded');
        render();
        ScrollTrigger.refresh();
      }
    }, 5000);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
