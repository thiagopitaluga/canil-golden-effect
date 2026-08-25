(() => {
  const header = document.querySelector("[data-header]");
  const progressBar = document.querySelector(".scroll-progress span");
  const menuToggle = document.querySelector("[data-menu-toggle]");
  const mobileMenu = document.querySelector("[data-mobile-menu]");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const heroVideo = document.querySelector(".hero__video");
  const mobileWhatsApp = document.querySelector(".mobile-whatsapp");

  if (heroVideo) {
    if (reducedMotion) {
      heroVideo.removeAttribute("autoplay");
      heroVideo.pause();
    } else {
      heroVideo.play().catch(() => undefined);
    }
  }

  const updateScrollUI = () => {
    const scrollY = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? Math.min((scrollY / maxScroll) * 100, 100) : 0;
    header?.classList.toggle("is-scrolled", scrollY > 32);
    mobileWhatsApp?.classList.toggle("is-visible", scrollY > 180);
    if (progressBar) progressBar.style.width = `${progress}%`;

    if (!reducedMotion) {
      const heroMedia = document.querySelector(".hero__media");
      if (heroMedia && scrollY < window.innerHeight * 1.2) {
        const isCompact = window.innerWidth <= 600;
        const scale = isCompact ? 1.01 : 1.035;
        const offset = isCompact ? Math.min(scrollY * 0.02, 10) : scrollY * 0.055;
        heroMedia.style.transform = `scale(${scale}) translate3d(0, ${offset}px, 0)`;
      }
    }
  };

  let ticking = false;
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          updateScrollUI();
          ticking = false;
        });
        ticking = true;
      }
    },
    { passive: true },
  );
  updateScrollUI();

  const closeMenu = () => {
    menuToggle?.classList.remove("is-active");
    menuToggle?.setAttribute("aria-expanded", "false");
    mobileMenu?.classList.remove("is-open");
    mobileMenu?.setAttribute("aria-hidden", "true");
    document.body.classList.remove("menu-open");
  };

  menuToggle?.addEventListener("click", () => {
    const willOpen = !mobileMenu?.classList.contains("is-open");
    menuToggle.classList.toggle("is-active", willOpen);
    menuToggle.setAttribute("aria-expanded", String(willOpen));
    mobileMenu?.classList.toggle("is-open", willOpen);
    mobileMenu?.setAttribute("aria-hidden", String(!willOpen));
    document.body.classList.toggle("menu-open", willOpen);
  });

  mobileMenu?.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

  const revealElements = document.querySelectorAll(".reveal:not(.is-visible)");
  if ("IntersectionObserver" in window && !reducedMotion) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px" },
    );
    revealElements.forEach((element) => revealObserver.observe(element));
  } else {
    revealElements.forEach((element) => element.classList.add("is-visible"));
  }

  document.querySelectorAll(".interactive-card").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const bounds = card.getBoundingClientRect();
      card.style.setProperty("--x", `${event.clientX - bounds.left}px`);
      card.style.setProperty("--y", `${event.clientY - bounds.top}px`);
    });
  });

  const video = document.querySelector(".story-video");
  const soundToggle = document.querySelector("[data-sound-toggle]");
  let videoLoaded = false;

  const loadVideo = () => {
    if (!video || videoLoaded) return;
    video.src = video.dataset.src || "";
    video.load();
    videoLoaded = true;
    video.play().catch(() => undefined);
  };

  if (video) {
    if ("IntersectionObserver" in window) {
      const videoObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              loadVideo();
              video.play().catch(() => undefined);
            } else if (videoLoaded) {
              video.pause();
            }
          });
        },
        { rootMargin: "250px 0px", threshold: 0.12 },
      );
      videoObserver.observe(video);
    } else {
      loadVideo();
    }
  }

  soundToggle?.addEventListener("click", () => {
    loadVideo();
    if (!video) return;
    video.muted = !video.muted;
    if (video.paused) video.play().catch(() => undefined);
    const label = soundToggle.querySelector("span");
    soundToggle.setAttribute("aria-label", video.muted ? "Ativar som do vídeo" : "Desativar som do vídeo");
    if (label) label.textContent = video.muted ? "Assistir com som" : "Som ativado";
  });

  const form = document.querySelector("#lead-quiz");
  if (form) {
    const steps = [...form.querySelectorAll(".quiz-step")];
    const backButton = form.querySelector("[data-quiz-back]");
    const nextButton = form.querySelector("[data-quiz-next]");
    const submitButton = form.querySelector(".quiz-submit");
    const stepLabel = document.querySelector("[data-step-label]");
    const stepProgress = document.querySelector("[data-quiz-progress]");
    const errorBox = form.querySelector("[data-quiz-error]");
    let currentStep = 0;

    const showError = (message) => {
      if (errorBox) errorBox.textContent = message;
    };

    const clearError = () => showError("");

    const renderStep = () => {
      steps.forEach((step, index) => step.classList.toggle("is-active", index === currentStep));
      if (stepLabel) stepLabel.textContent = `Etapa ${currentStep + 1} de ${steps.length}`;
      if (stepProgress) stepProgress.style.width = `${((currentStep + 1) / steps.length) * 100}%`;
      if (backButton) backButton.disabled = currentStep === 0;
      if (nextButton) nextButton.hidden = currentStep === steps.length - 1;
      if (submitButton) submitButton.hidden = currentStep !== steps.length - 1;
      clearError();
    };

    const validateCurrentStep = () => {
      const fields = [...steps[currentStep].querySelectorAll("input[required]")];
      const radioGroups = new Set(fields.filter((field) => field.type === "radio").map((field) => field.name));

      for (const group of radioGroups) {
        if (!form.querySelector(`input[name="${group}"]:checked`)) {
          showError("Escolha uma opção para continuar.");
          return false;
        }
      }

      for (const field of fields.filter((item) => item.type !== "radio")) {
        if (!field.checkValidity()) {
          showError(field.type === "checkbox" ? "Confirme sua autorização para abrir o WhatsApp." : "Preencha os campos indicados para continuar.");
          field.focus();
          return false;
        }
      }
      clearError();
      return true;
    };

    nextButton?.addEventListener("click", () => {
      if (!validateCurrentStep()) return;
      currentStep = Math.min(currentStep + 1, steps.length - 1);
      renderStep();
    });

    backButton?.addEventListener("click", () => {
      currentStep = Math.max(currentStep - 1, 0);
      renderStep();
    });

    form.querySelectorAll("input[type='radio']").forEach((input) => {
      input.addEventListener("change", clearError);
    });

    const phoneField = form.querySelector("input[name='telefone']");
    phoneField?.addEventListener("input", (event) => {
      const digits = event.target.value.replace(/\D/g, "").slice(0, 11);
      if (digits.length > 6) event.target.value = `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
      else if (digits.length > 2) event.target.value = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
      else event.target.value = digits;
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!validateCurrentStep()) return;

      const data = new FormData(form);
      const message = [
        `Olá! Meu nome é ${data.get("nome")}. Fiz o pré-atendimento pelo site do Canil Effect Golden.`,
        "",
        `📍 Cidade: ${data.get("cidade")}`,
        `📱 Meu WhatsApp: ${data.get("telefone")}`,
        `📅 Momento: ${data.get("momento")}`,
        `🏡 Perfil da família: ${data.get("familia")}`,
        `🐾 Convivência com animais: ${data.get("convivencia")}`,
        `💛 Minha prioridade: ${data.get("prioridade")}`,
        "",
        "Gostaria de conhecer as próximas ninhadas e entender qual perfil combina com a minha família.",
      ].join("\n");

      const url = `https://wa.me/5511998885008?text=${encodeURIComponent(message)}`;
      const toast = document.querySelector("[data-toast]");
      if (toast) {
        toast.textContent = "Perfil pronto. Abrindo uma conversa segura no WhatsApp…";
        toast.classList.add("is-visible");
        window.setTimeout(() => toast.classList.remove("is-visible"), 4000);
      }
      window.open(url, "_blank", "noopener,noreferrer");
    });

    renderStep();
  }

  const reviewsCarousel = document.querySelector("[data-reviews-carousel]");
  if (reviewsCarousel) {
    const viewport = reviewsCarousel.querySelector("[data-reviews-viewport]");
    const cards = [...reviewsCarousel.querySelectorAll(".review-card")];
    const previous = reviewsCarousel.querySelector("[data-review-prev]");
    const next = reviewsCarousel.querySelector("[data-review-next]");
    const progress = reviewsCarousel.querySelector("[data-review-progress]");

    const updateReviewsProgress = () => {
      if (!viewport || !progress) return;
      const maxScroll = viewport.scrollWidth - viewport.clientWidth;
      const ratio = maxScroll > 0 ? viewport.scrollLeft / maxScroll : 1;
      progress.style.width = `${Math.max(12.5, ratio * 100)}%`;
      previous?.toggleAttribute("disabled", viewport.scrollLeft < 4);
      next?.toggleAttribute("disabled", viewport.scrollLeft >= maxScroll - 4);
    };

    const moveReviews = (direction) => {
      if (!viewport || !cards.length) return;
      const gap = Number.parseFloat(getComputedStyle(reviewsCarousel).getPropertyValue("--review-gap")) || 18;
      viewport.scrollBy({ left: direction * (cards[0].offsetWidth + gap), behavior: reducedMotion ? "auto" : "smooth" });
    };

    previous?.addEventListener("click", () => moveReviews(-1));
    next?.addEventListener("click", () => moveReviews(1));
    viewport?.addEventListener("scroll", updateReviewsProgress, { passive: true });
    window.addEventListener("resize", updateReviewsProgress, { passive: true });
    updateReviewsProgress();
  }

  const year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());
})();
