/* Creatiobs Creative Academy — vanilla JavaScript */
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-agency-slider]").forEach(slider => {
    const slides = [...slider.querySelectorAll(".agency-slide")];
    const count = slider.querySelector("[data-slide-count]");
    const pause = slider.querySelector("[data-slide-pause]");
    let current = 0, paused = window.matchMedia("(prefers-reduced-motion: reduce)").matches, timer;
    const show = index => {
      current = (index + slides.length) % slides.length;
      slides.forEach((slide, i) => { slide.hidden = i !== current; });
      slider.querySelectorAll("[data-slide-tab]").forEach((tab, i) => tab.setAttribute("aria-pressed", String(i === current)));
      count.textContent = String(current + 1).padStart(2, "0") + " / " + String(slides.length).padStart(2, "0");
    };
    const start = () => {
      clearInterval(timer);
      pause.textContent = paused ? "▶" : "Ⅱ";
      pause.setAttribute("aria-label", paused ? "Play slideshow" : "Pause slideshow");
      if (!paused) timer = setInterval(() => show(current + 1), 6500);
    };
    slider.querySelector("[data-slide-prev]").onclick = () => { show(current - 1); start(); };
    slider.querySelector("[data-slide-next]").onclick = () => { show(current + 1); start(); };
    pause.onclick = () => { paused = !paused; start(); };
    slider.querySelectorAll("[data-slide-tab]").forEach(tab => { tab.onclick = () => { show(Number(tab.dataset.slideTab)); start(); }; });
    start();
  });
  document.querySelectorAll("[data-placement-carousel]").forEach(carousel => {
    const grid = carousel.querySelector(".placement-news-grid");
    const move = forward => {
      if (!grid || grid.children.length < 2) return;
      if (forward) grid.append(grid.firstElementChild);
      else grid.prepend(grid.lastElementChild);
    };
    carousel.querySelector(".placement-prev")?.addEventListener("click", () => move(false));
    carousel.querySelector(".placement-next")?.addEventListener("click", () => move(true));
  });
  const header = document.querySelector(".site-header");
  const menuToggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".main-nav");
  const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  // Studio discovery form opens a ready-to-send email (the static site has no form backend).
  const studioForm = document.getElementById("studioInquiryForm");
  studioForm?.addEventListener("submit", event => {
    event.preventDefault();
    const values = new FormData(studioForm);
    const subject = `Studio enquiry: ${values.get("service")}`;
    const body = [
      `Name: ${values.get("name")}`,
      `Business: ${values.get("company")}`,
      `Phone / WhatsApp: ${values.get("phone")}`,
      `Service: ${values.get("service")}`,
      `Project details: ${values.get("message") || "Not provided"}`
    ].join("\n");
    const mailto = `mailto:hello@cretiobsstudio.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailto;
    const status = document.getElementById("studioFormStatus");
    if (status) status.textContent = "Your email app should open with the enquiry details. Send the email there to complete your enquiry.";
  });

  // Sticky header / mobile navigation
  const updateHeader = () => header?.classList.toggle("scrolled", window.scrollY > 30);
  let headerUpdateQueued = false;
  updateHeader();
  window.addEventListener("scroll", () => {
    if (headerUpdateQueued) return;
    headerUpdateQueued = true;
    requestAnimationFrame(() => {
      updateHeader();
      headerUpdateQueued = false;
    });
  }, { passive: true });

  menuToggle?.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    menuToggle.classList.toggle("is-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
  });

  nav?.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      nav.classList.remove("is-open");
      menuToggle?.classList.remove("is-open");
      menuToggle?.setAttribute("aria-expanded", "false");
    });
  });

  // Active page indicator
  const pathParts = location.pathname.split("/");
  const current = pathParts.pop() || "index.html";
  const coursePages = [
    "graphic-design-course-dehradun.html",
    "video-editing-course-dehradun.html",
    "ui-ux-design-course-dehradun.html",
    "diploma-graphic-design-video-editing.html"
  ];
  const currentPage = pathParts.includes("blog") ? "blog" : (coursePages.includes(current) ? "courses" : (current.replace(".html", "") || "index"));
  document.querySelectorAll(".main-nav a[data-page]").forEach(link => {
    if (link.dataset.page === currentPage) link.classList.add("active");
  });

  // Footer year
  document.querySelectorAll("#year").forEach(el => el.textContent = new Date().getFullYear());

  // Scroll reveal
  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach(item => observer.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add("is-visible"));
  }

  // Hero carousel
  const carousel = document.querySelector("[data-carousel]");
  if (carousel) {
    const slides = [...carousel.querySelectorAll(".hero-slide")];
    const dots = [...carousel.querySelectorAll(".carousel-dots button")];
    const prev = carousel.querySelector(".carousel-prev");
    const next = carousel.querySelector(".carousel-next");
    let index = 0;
    let timer;
    let carouselInView = true;

    const show = nextIndex => {
      index = (nextIndex + slides.length) % slides.length;
      slides.forEach((slide, i) => slide.classList.toggle("is-active", i === index));
      dots.forEach((dot, i) => dot.classList.toggle("is-active", i === index));
    };
    const start = () => {
      clearInterval(timer);
      if (prefersReducedMotion || !carouselInView) return;
      timer = setInterval(() => show(index + 1), 5500);
    };
    const stop = () => clearInterval(timer);

    prev?.addEventListener("click", () => { show(index - 1); start(); });
    next?.addEventListener("click", () => { show(index + 1); start(); });
    dots.forEach((dot, i) => dot.addEventListener("click", () => { show(i); start(); }));
    carousel.addEventListener("mouseenter", stop);
    carousel.addEventListener("mouseleave", start);
    carousel.addEventListener("focusin", stop);
    carousel.addEventListener("focusout", start);

    // Keyboard controls when the carousel has focus.
    carousel.setAttribute("tabindex", "0");
    carousel.addEventListener("keydown", e => {
      if (e.key === "ArrowLeft") { show(index - 1); start(); }
      if (e.key === "ArrowRight") { show(index + 1); start(); }
    });

    // Basic touch/swipe support.
    let startX = 0;
    carousel.addEventListener("touchstart", e => startX = e.changedTouches[0].screenX, { passive: true });
    carousel.addEventListener("touchend", e => {
      const delta = e.changedTouches[0].screenX - startX;
      if (Math.abs(delta) > 45) { show(index + (delta < 0 ? 1 : -1)); start(); }
    }, { passive: true });
    if ("IntersectionObserver" in window) {
      const carouselObserver = new IntersectionObserver(entries => {
        carouselInView = entries[0].isIntersecting;
        if (carouselInView) start(); else stop();
      });
      carouselObserver.observe(carousel);
    } else {
      start();
    }
  }

  // Infinite-feel brand marquee: duplicate cards and animate the track vertically.
  const logoTrack = document.querySelector(".logo-track");
  if (logoTrack && !logoTrack.dataset.cloned) {
    logoTrack.dataset.cloned = "true";
    const marquee = document.querySelector("[data-logo-marquee]");
    if (prefersReducedMotion) {
      marquee?.style.setProperty("height", "auto");
      marquee?.style.setProperty("max-height", "none");
      marquee?.style.setProperty("overflow", "visible");
    } else {
      logoTrack.innerHTML += logoTrack.innerHTML;
      logoTrack.style.animation = "marquee 28s linear infinite";
      marquee?.addEventListener("mouseenter", () => logoTrack.style.animationPlayState = "paused");
      marquee?.addEventListener("mouseleave", () => logoTrack.style.animationPlayState = "running");
    }
  }

  // Portfolio filtering
  const filterButtons = document.querySelectorAll(".filter-btn");
  const portfolioItems = document.querySelectorAll(".portfolio-item");
  filterButtons.forEach(button => {
    button.addEventListener("click", () => {
      filterButtons.forEach(b => b.classList.remove("is-active"));
      button.classList.add("is-active");
      const filter = button.dataset.filter;
      portfolioItems.forEach(item => {
        item.classList.toggle("is-hidden", filter !== "all" && item.dataset.category !== filter);
      });
    });
  });

  // Portfolio modal / lightbox
  const modal = document.getElementById("projectModal");
  const modalTitle = document.getElementById("modalTitle");
  const modalCategory = document.getElementById("modalCategory");
  const closeModal = () => {
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
  };
  document.querySelectorAll(".project-open").forEach(button => {
    button.addEventListener("click", () => {
      if (!modal) return;
      modalTitle.textContent = button.dataset.title || "Project";
      modalCategory.textContent = button.dataset.category || "STUDENT WORK";
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
      modal.querySelector(".modal-close")?.focus();
    });
  });
  modal?.querySelectorAll("[data-modal-close]").forEach(el => el.addEventListener("click", closeModal));
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeModal();
  });

  // Demo form: frontend-only validation and confirmation.
  const form = document.getElementById("demoForm");
  const status = document.getElementById("formStatus");
  const trackEvent = (eventName, params = {}) => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: eventName, ...params });
  };
  form?.addEventListener("submit", e => {
    e.preventDefault();
    status.className = "form-status";
    const name = form.name.value.trim();
    const phone = form.phone.value.trim();
    const email = form.email.value.trim();
    const course = form.course.value;
    const message = form.message.value.trim();
    const phoneOk = /^[0-9+\-\s()]{7,20}$/.test(phone);
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!name || !phone || !email || !course || !message) {
      status.textContent = "Please complete all fields before submitting.";
      status.classList.add("error");
      return;
    }
    if (!phoneOk) {
      status.textContent = "Please enter a valid phone number.";
      status.classList.add("error");
      return;
    }
    if (!emailOk) {
      status.textContent = "Please enter a valid email address.";
      status.classList.add("error");
      return;
    }
    trackEvent("admission_form_submit", { course });
    status.textContent = "Thanks — your enquiry has been validated locally. Connect a backend or form service to receive submissions.";
    status.classList.add("success");
    form.reset();
  });

  document.querySelectorAll(".track-click").forEach(link => {
    link.addEventListener("click", () => {
      trackEvent(link.dataset.track || "cta_click", { label: link.textContent.trim(), href: link.href });
    });
  });

  const blogSearch = document.getElementById("blogSearch");
  const blogCards = [...document.querySelectorAll(".blog-card")];
  const blogCategoryButtons = document.querySelectorAll("[data-blog-category]");
  let activeBlogCategory = "all";
  const filterBlog = () => {
    const query = (blogSearch?.value || "").trim().toLowerCase();
    blogCards.forEach(card => {
      const categoryMatch = activeBlogCategory === "all" || card.dataset.category === activeBlogCategory;
      const textMatch = !query || `${card.textContent} ${card.dataset.search || ""}`.toLowerCase().includes(query);
      card.classList.toggle("is-hidden", !categoryMatch || !textMatch);
    });
  };
  blogSearch?.addEventListener("input", filterBlog);
  blogCategoryButtons.forEach(button => {
    button.addEventListener("click", () => {
      activeBlogCategory = button.dataset.blogCategory;
      blogCategoryButtons.forEach(b => b.classList.remove("is-active"));
      button.classList.add("is-active");
      filterBlog();
    });
  });

  // Animated mentor counters.
  const counters = document.querySelectorAll("[data-count]");
  if (counters.length && "IntersectionObserver" in window) {
    const counterObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = Number(el.dataset.count);
        if (prefersReducedMotion) {
          el.textContent = `${target}+`;
          counterObserver.unobserve(el);
          return;
        }
        const duration = 1100;
        const start = performance.now();
        const tick = now => {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          el.textContent = `${Math.round(target * eased)}+`;
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        counterObserver.unobserve(el);
      });
    }, { threshold: 0.7 });
    counters.forEach(c => counterObserver.observe(c));
  }
});
