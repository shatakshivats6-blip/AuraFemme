/* ======================== AURA FEMME - MAIN JAVASCRIPT ======================== */

document.addEventListener('DOMContentLoaded', function() {

  // ======================== NAVIGATION SCROLL EFFECT ========================
  const navbar = document.getElementById('navbar');
  let lastScroll = 0;

  function handleNavScroll() {
    const currentScroll = window.scrollY;
    if (currentScroll > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
    lastScroll = currentScroll;
  }

  window.addEventListener('scroll', handleNavScroll, { passive: true });
  handleNavScroll();

  // ======================== MOBILE NAV TOGGLE ========================
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.querySelector('.nav-links');

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function() {
      navLinks.classList.toggle('mobile-open');
    });
  }

  // ======================== HERO ENTRANCE ANIMATION ========================
  const heroContent = document.querySelector('.hero-content');
  if (heroContent) {
    gsap.to(heroContent, {
      opacity: 1,
      y: 0,
      duration: 1.2,
      ease: 'power3.out',
      delay: 0.3
    });
  }

  // ======================== LIQUID GLASS TYPOGRAPHY (Three.js) ========================
  const liquidContainer = document.getElementById('liquidContainer');

  if (liquidContainer && typeof THREE !== 'undefined') {
    const w = liquidContainer.offsetWidth || window.innerWidth;
    const h = liquidContainer.offsetHeight || window.innerHeight;

    // Scene setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, w / h, 0.1, 1000);
    camera.position.z = 5;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Clear container and append canvas
    const manifestoText = liquidContainer.querySelector('.manifesto-text');
    liquidContainer.innerHTML = '';
    if (manifestoText) {
      liquidContainer.appendChild(manifestoText);
    }
    renderer.domElement.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;z-index:1;pointer-events:none;';
    liquidContainer.insertBefore(renderer.domElement, liquidContainer.firstChild);
    manifestoText.style.cssText = 'position:relative;z-index:2;';

    // Generate procedural displacement texture
    function createDisplacementTexture() {
      const size = 512;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');

      // Fill with dark base
      ctx.fillStyle = '#333333';
      ctx.fillRect(0, 0, size, size);

      // Add cloudy noise
      for (let i = 0; i < 80; i++) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        const r = 50 + Math.random() * 150;
        const gray = Math.floor(80 + Math.random() * 120);
        const alpha = 0.3 + Math.random() * 0.4;

        const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
        gradient.addColorStop(0, `rgba(${gray}, ${gray}, ${gray}, ${alpha})`);
        gradient.addColorStop(1, `rgba(${gray}, ${gray}, ${gray}, 0)`);

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, size, size);
      }

      // Add some larger soft gradients
      for (let i = 0; i < 20; i++) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        const r = 100 + Math.random() * 200;
        const gray = Math.floor(60 + Math.random() * 100);

        const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
        gradient.addColorStop(0, `rgba(${gray}, ${gray}, ${gray}, 0.5)`);
        gradient.addColorStop(1, `rgba(${gray}, ${gray}, ${gray}, 0)`);

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, size, size);
      }

      return canvas;
    }

    const dispCanvas = createDisplacementTexture();
    const dispTexture = new THREE.CanvasTexture(dispCanvas);
    dispTexture.wrapS = THREE.RepeatWrapping;
    dispTexture.wrapT = THREE.RepeatWrapping;

    // Mouse tracking
    const normalizedMouse = { x: 0, y: 0 };

    document.addEventListener('mousemove', function(e) {
      normalizedMouse.x = -((e.clientX / window.innerWidth) - 0.5) * 0.5;
      normalizedMouse.y = ((e.clientY / window.innerHeight) - 0.5) * 0.5;
    }, { passive: true });

    // Shader uniforms
    const uniforms = {
      time: { value: 0 },
      dispMap: { value: dispTexture },
      dispScale: { value: 0.6 },
      dispSpeed: { value: 0.1 },
      mousePos: { value: new THREE.Vector2(0, 0) }
    };

    // Shader material
    const vertexShader = `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;

    const fragmentShader = `
      uniform float time;
      uniform sampler2D dispMap;
      uniform vec2 mousePos;
      uniform float dispScale;
      uniform float dispSpeed;
      varying vec2 vUv;

      float circle(vec2 uv, vec2 circlePosition, float radius) {
        float dist = distance(circlePosition, uv);
        return 1.0 - smoothstep(0.0, radius, dist);
      }

      float elevation(float radius, float intensity) {
        float disp = texture2D(dispMap, vUv).r;
        return disp * circle(vUv, (mousePos * 0.5) + 0.5, radius) * intensity;
      }

      void main() {
        float displacement = elevation(0.4, 0.7);
        vec2 newUV = vUv + sin(displacement) * dispScale;
        vec3 color = texture2D(dispMap, newUV + time * dispSpeed).rgb;
        color.r = texture2D(dispMap, newUV + vec2(time * dispSpeed / 2.0)).r;
        gl_FragColor = vec4(color, 1.0);
      }
    `;

    const material = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: vertexShader,
      fragmentShader: fragmentShader,
      transparent: true
    });

    const geometry = new THREE.PlaneGeometry(15, 15);
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    // Animation loop
    let animationId;
    function animate() {
      animationId = requestAnimationFrame(animate);

      uniforms.time.value += 0.01;

      // Lerp mouse position
      uniforms.mousePos.value.x += (normalizedMouse.x - uniforms.mousePos.value.x) * 0.1;
      uniforms.mousePos.value.y += (normalizedMouse.y - uniforms.mousePos.value.y) * 0.1;

      renderer.render(scene, camera);
    }

    // Visibility check - only animate when visible
    const manifestoSection = document.querySelector('.manifesto-section');
    let isManifestoVisible = false;

    const manifestoObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        isManifestoVisible = entry.isIntersecting;
        if (isManifestoVisible && !animationId) {
          animate();
        } else if (!isManifestoVisible && animationId) {
          cancelAnimationFrame(animationId);
          animationId = null;
        }
      });
    }, { threshold: 0.1 });

    manifestoObserver.observe(manifestoSection);
    animate();

    // Resize handler
    window.addEventListener('resize', function() {
      const newW = liquidContainer.offsetWidth;
      const newH = liquidContainer.offsetHeight;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    });
  }

  // ======================== EDITORIAL IRIS REVEAL (GSAP) ========================
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);

    const starPolygon = 'M0.5,0.00583 L0.57936,0.20081 L0.79248,0.09147 L0.70609,0.29733 L0.93378,0.29733 L0.75158,0.43014 L0.93378,0.57019 L0.70609,0.57019 L0.79248,0.77605 L0.57936,0.66671 L0.5,0.86169 L0.42064,0.66671 L0.20752,0.77605 L0.29391,0.57019 L0.06622,0.57019 L0.24842,0.43014 L0.06622,0.29733 L0.29391,0.29733 L0.20752,0.09147 L0.57936,0.20081 Z';
    const endPath = 'M0.5,0 L1,0 L1,1 L0,1 L0,0 Z';

    const irisPath = document.getElementById('iris-path');
    const irisWrapper = document.querySelector('.iris-reveal-wrapper');

    if (irisPath && irisWrapper) {
      // Set initial star polygon
      irisPath.setAttribute('d', starPolygon);
      irisPath.setAttribute('transform', 'scale(0)');

      const irisTl = gsap.timeline({
        scrollTrigger: {
          trigger: irisWrapper,
          start: 'top 80%',
          toggleActions: 'play none none none'
        }
      });

      // First: scale the path from 0 to 1
      irisTl.to(irisPath, {
        duration: 2,
        attr: { d: endPath },
        ease: 'power4.inOut'
      });

      // Simultaneously: scale the image from 1.5 to 1
      irisTl.fromTo('.iris-image',
        { scale: 1.5, transformOrigin: '50% 50%' },
        { scale: 1, duration: 2, ease: 'power4.out' },
        '<'
      );
    }

    // ======================== CINEMATIC PARALLAX ZOOM ========================
    const parallaxCards = document.querySelectorAll('.parallax-card');

    parallaxCards.forEach(function(card) {
      const wrapper = card.querySelector('.parallax-image-wrapper');
      const title = card.querySelector('.parallax-title');

      if (wrapper) {
        gsap.set([wrapper, title], { willChange: 'transform' });

        gsap.to(wrapper, {
          scale: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: card,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true
          }
        });
      }
    });

    // ======================== SECTION FADE-IN ANIMATIONS ========================
    const fadeSections = document.querySelectorAll('.categories-header, .lookbook-text');

    fadeSections.forEach(function(section) {
      gsap.fromTo(section,
        { opacity: 0, y: 40 },
        {
          opacity: 1,
          y: 0,
          duration: 1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 85%',
            toggleActions: 'play none none none'
          }
        }
      );
    });
  }

  // ======================== 3D WAVE TYPOGRAPHY ========================
  const waveTextContainer = document.getElementById('waveText');

  if (waveTextContainer) {
    const text = waveTextContainer.innerText;
    waveTextContainer.innerHTML = '';

    for (let i = 0; i < text.length; i++) {
      const span = document.createElement('span');
      span.className = 'wave-char';

      if (text[i] === ' ') {
        span.innerHTML = '&nbsp;';
        span.style.width = '0.3em';
      } else {
        span.innerText = text[i];
      }

      span.style.animationDelay = (i * 0.1) + 's';
      waveTextContainer.appendChild(span);
    }
  }

  // ======================== NEWSLETTER FORM ========================
  const newsletterForm = document.querySelector('.newsletter-form');

  if (newsletterForm) {
    newsletterForm.addEventListener('submit', function(e) {
      e.preventDefault();
      const input = newsletterForm.querySelector('.newsletter-input');
      if (input && input.value) {
        alert('Thank you for subscribing! You will receive our latest updates at ' + input.value);
        input.value = '';
      }
    });
  }

  // ======================== SMOOTH SCROLL FOR ANCHOR LINKS ========================
  document.querySelectorAll('a[href^="#"]').forEach(function(anchor) {
    anchor.addEventListener('click', function(e) {
      const href = this.getAttribute('href');
      if (href && href !== '#') {
        e.preventDefault();
        const target = document.querySelector(href);
        if (target) {
          target.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
        }
      }
    });
  });

});
