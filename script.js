
/*
 * خطوة جديدة وبسمة أمل — Main JavaScript
 *
 * Security notes:
 * - Put only the EmailJS PUBLIC key in this file.
 * - Never put an EmailJS private key or a reCAPTCHA secret key in browser code.
 * - The form sends contact/registration fields only; it does not request health details.
 * - The in-memory storage provider below stores only EmailJS throttle metadata,
 *   not registration values, and prevents the SDK from using localStorage.
 */

(() => {
  "use strict";

  const CONFIG = Object.freeze({
    EMAILJS_PUBLIC_KEY: "YOUR_EMAILJS_PUBLIC_KEY",
    EMAILJS_SERVICE_ID: "YOUR_EMAILJS_SERVICE_ID",
    EMAILJS_TEMPLATE_ID: "YOUR_EMAILJS_TEMPLATE_ID",
    RECAPTCHA_V2_SITE_KEY: "YOUR_RECAPTCHA_V2_SITE_KEY",
    MIN_AGE: 12,
    MAX_AGE: 100,
    MIN_FORM_AGE_MS: 2500,
    RATE_LIMIT_MS: 10000
  });

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  /* -----------------------------------------
     Shared helpers
  ----------------------------------------- */

  function showMessage(element, message, type) {
    if (!element) return;
    element.textContent = message;
    element.className = `form-message ${type}`;
    element.hidden = false;
  }

  function hideMessage(element) {
    if (!element) return;
    element.hidden = true;
    element.textContent = "";
    element.className = "form-message";
  }

  function formatCairoDateTime() {
    return new Intl.DateTimeFormat("ar-EG", {
      dateStyle: "full",
      timeStyle: "short",
      timeZone: "Africa/Cairo"
    }).format(new Date());
  }

  /* -----------------------------------------
     Main navigation
  ----------------------------------------- */

  function initNavigation() {
    const menuToggle = $("#menuToggle");
    const mainNav = $("#mainNav");

    if (!menuToggle || !mainNav) return;

    function closeMenu() {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "فتح القائمة");
      mainNav.classList.remove("is-open");
    }

    menuToggle.addEventListener("click", () => {
      const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isOpen));
      menuToggle.setAttribute("aria-label", isOpen ? "فتح القائمة" : "إغلاق القائمة");
      mainNav.classList.toggle("is-open", !isOpen);
    });

    $$("a", mainNav).forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });

    document.addEventListener("click", (event) => {
      if (
        mainNav.classList.contains("is-open") &&
        !mainNav.contains(event.target) &&
        !menuToggle.contains(event.target)
      ) {
        closeMenu();
      }
    });
  }

  function initCurrentYear() {
    const yearElement = $("#currentYear");
    if (yearElement) yearElement.textContent = String(new Date().getFullYear());
  }

  /* -----------------------------------------
     Partners section
  ----------------------------------------- */

  function initPartners() {
    const partnerDetails = $$(".partner-card .partner-details");
    if (partnerDetails.length < 2) return;

    partnerDetails.forEach((currentDetails) => {
      currentDetails.addEventListener("toggle", () => {
        if (!currentDetails.open) return;

        partnerDetails.forEach((otherDetails) => {
          if (otherDetails !== currentDetails && otherDetails.open) {
            otherDetails.open = false;
          }
        });
      });
    });
  }

  /* -----------------------------------------
     Gallery carousel
  ----------------------------------------- */

  function initGallery() {
    const stage = $("#galleryStage");
    if (!stage) return;

    const slides = $$('[data-gallery-slide]', stage);
    const dots = $$('[data-gallery-dot]');
    const previousButton = $('[data-gallery-prev]', stage);
    const nextButton = $('[data-gallery-next]', stage);
    const toggleButton = $('[data-gallery-toggle]');

    if (slides.length === 0) return;

    const reducedMotion = Boolean(
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );

    let activeIndex = 0;
    let timerId = null;
    let userPaused = reducedMotion;
    let pointerStartX = null;
    let isHovered = false;
    let isFocused = false;

    function showSlide(index) {
      activeIndex = (index + slides.length) % slides.length;

      slides.forEach((slide, slideIndex) => {
        const isActive = slideIndex === activeIndex;
        slide.classList.toggle("is-active", isActive);
        slide.setAttribute("aria-hidden", String(!isActive));
      });

      dots.forEach((dot, dotIndex) => {
        const isActive = dotIndex === activeIndex;
        dot.classList.toggle("is-active", isActive);
        if (isActive) {
          dot.setAttribute("aria-current", "true");
        } else {
          dot.removeAttribute("aria-current");
        }
      });
    }

    function stopAutoplay() {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    }

    function startAutoplay() {
      stopAutoplay();

      // Reduced-motion users start with autoplay paused. If they explicitly
      // press the play control, that deliberate choice may enable autoplay.
      const shouldPause =
        userPaused ||
        isHovered ||
        isFocused ||
        document.hidden ||
        slides.length < 2;

      if (shouldPause) return;

      timerId = window.setInterval(() => {
        showSlide(activeIndex + 1);
      }, 5500);
    }

    function setUserPaused(value) {
      userPaused = Boolean(value);

      if (toggleButton) {
        toggleButton.textContent = userPaused
          ? "تشغيل العرض التلقائي"
          : "إيقاف العرض التلقائي";
        toggleButton.setAttribute("aria-pressed", String(userPaused));
      }

      if (userPaused) stopAutoplay();
      else startAutoplay();
    }

    previousButton?.addEventListener("click", () => {
      showSlide(activeIndex - 1);
      startAutoplay();
    });

    nextButton?.addEventListener("click", () => {
      showSlide(activeIndex + 1);
      startAutoplay();
    });

    dots.forEach((dot) => {
      dot.addEventListener("click", () => {
        const requestedIndex = Number(dot.dataset.galleryDot);
        if (Number.isInteger(requestedIndex) && requestedIndex >= 0 && requestedIndex < slides.length) {
          showSlide(requestedIndex);
        }
        startAutoplay();
      });
    });

    toggleButton?.addEventListener("click", () => {
      setUserPaused(!userPaused);
    });

    stage.addEventListener("pointerdown", (event) => {
      if (!event.isPrimary || event.target.closest("button, a")) return;
      pointerStartX = event.clientX;
    }, { passive: true });

    stage.addEventListener("pointerup", (event) => {
      if (pointerStartX === null) return;

      const distance = event.clientX - pointerStartX;
      pointerStartX = null;
      if (Math.abs(distance) < 45) return;

      // In RTL, a left swipe advances to the next slide.
      showSlide(activeIndex + (distance < 0 ? 1 : -1));
      startAutoplay();
    }, { passive: true });

    stage.addEventListener("pointercancel", () => {
      pointerStartX = null;
    });

    stage.addEventListener("mouseenter", () => {
      isHovered = true;
      stopAutoplay();
    });

    stage.addEventListener("mouseleave", () => {
      isHovered = false;
      startAutoplay();
    });

    stage.addEventListener("focusin", () => {
      isFocused = true;
      stopAutoplay();
    });

    stage.addEventListener("focusout", (event) => {
      if (!stage.contains(event.relatedTarget)) {
        isFocused = false;
        startAutoplay();
      }
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopAutoplay();
      else startAutoplay();
    });

    showSlide(0);
    setUserPaused(reducedMotion);
  }

  /* -----------------------------------------
     Video dialog
  ----------------------------------------- */

  function initVideoGallery() {
    const dialog = $("#videoDialog");
    const frame = $("#videoFrame");
    const title = $("#videoDialogTitle");
    const watchLink = $("#watchOnYoutube");

    if (!dialog || !frame || !title || !watchLink) return;

    function stopVideo() {
      frame.src = "about:blank";
    }

    $$('[data-video-id]').forEach((button) => {
      button.addEventListener("click", () => {
        const videoId = button.dataset.videoId || "";
        if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) return;

        const videoTitle = button.dataset.videoTitle || "مشاهدة الفيديو";
        const youtubeUrl = `https://www.youtube.com/watch?v=${videoId}`;

        title.textContent = videoTitle;
        watchLink.href = youtubeUrl;
        frame.src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`;

        if (typeof dialog.showModal === "function") {
          if (!dialog.open) dialog.showModal();
        } else {
          stopVideo();
          window.open(youtubeUrl, "_blank", "noopener,noreferrer");
        }
      });
    });

    $('[data-video-close]', dialog)?.addEventListener("click", () => {
      if (dialog.open) dialog.close();
    });

    dialog.addEventListener("close", stopVideo);

    dialog.addEventListener("click", (event) => {
      if (event.target === dialog && dialog.open) dialog.close();
    });
  }

  /* -----------------------------------------
     Registration form and EmailJS
  ----------------------------------------- */

  function initRegistration() {
    const form = $("#registrationForm");
    if (!form) return;

    const submitButton = $("#submitButton");
    const submitLabel = submitButton ? $(".button-label", submitButton) : null;
    const initialSubmitLabel = submitLabel ? submitLabel.textContent : "إرسال التسجيل";
    const formMessage = $("#formMessage");
    const setupNotice = $("#setupNotice");
    const captchaWrap = $("#captchaWrap");
    const captchaContainer = $("#recaptchaContainer");
    const phoneInput = $("#phone");
    const ageInput = $("#age");
    const consentInput = $("#consent");
    const honeypot = $("#website");

    let isSubmitting = false;
    let captchaWidgetId = null;
    let captchaReady = false;
    let emailJsReady = false;
    let lastRequestStartedAt = 0;
    const pageOpenedAt = Date.now();

    const emailJsRateLimitStore = new Map();
    const emailJsStorageProvider = {
      async get(key) {
        return emailJsRateLimitStore.has(key)
          ? emailJsRateLimitStore.get(key)
          : null;
      },
      async set(key, value) {
        emailJsRateLimitStore.set(key, String(value));
      },
      async remove(key) {
        emailJsRateLimitStore.delete(key);
      }
    };

    const emailConfigReady = () => {
      return [
        CONFIG.EMAILJS_PUBLIC_KEY,
        CONFIG.EMAILJS_SERVICE_ID,
        CONFIG.EMAILJS_TEMPLATE_ID
      ].every((value) =>
        typeof value === "string" &&
        value.trim() !== "" &&
        !value.startsWith("YOUR_")
      );
    };

    const captchaConfigReady = () => {
      return typeof CONFIG.RECAPTCHA_V2_SITE_KEY === "string" &&
        CONFIG.RECAPTCHA_V2_SITE_KEY.trim() !== "" &&
        !CONFIG.RECAPTCHA_V2_SITE_KEY.startsWith("YOUR_");
    };

    function showSetupNotice() {
      if (setupNotice) setupNotice.hidden = false;
    }

    function setLoading(loading) {
      isSubmitting = Boolean(loading);

      if (submitButton) {
        submitButton.disabled = isSubmitting;
        submitButton.classList.toggle("is-loading", isSubmitting);
        submitButton.setAttribute("aria-busy", String(isSubmitting));
      }

      if (submitLabel) {
        submitLabel.textContent = isSubmitting
          ? "جارٍ إرسال التسجيل..."
          : initialSubmitLabel;
      }
    }

    function normalizePhone(value) {
      return String(value || "")
        .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
        .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
        .trim()
        .replace(/[\s().-]/g, "");
    }

    function isValidPhone(value) {
      const phone = normalizePhone(value);
      const egyptianLocal = /^01[0125]\d{8}$/.test(phone);
      const egyptianInternational = /^\+?201[0125]\d{8}$/.test(phone);
      const international = /^\+[1-9]\d{7,14}$/.test(phone);
      return egyptianLocal || egyptianInternational || international;
    }

    function validatePhone() {
      if (!phoneInput) return true;

      if (!phoneInput.value.trim()) {
        phoneInput.setCustomValidity("يرجى إدخال رقم التليفون.");
        return false;
      }

      if (!isValidPhone(phoneInput.value)) {
        phoneInput.setCustomValidity(
          "أدخل رقمًا صحيحًا؛ مثال: 01012345678 أو +201012345678."
        );
        return false;
      }

      phoneInput.setCustomValidity("");
      return true;
    }

    function validateAge() {
      if (!ageInput) return true;

      const ageText = ageInput.value.trim();
      const age = Number(ageText);
      const validAge = /^\d{1,3}$/.test(ageText) &&
        Number.isInteger(age) &&
        age >= CONFIG.MIN_AGE &&
        age <= CONFIG.MAX_AGE;

      if (!validAge) {
        ageInput.setCustomValidity(
          `يجب أن يكون السن رقمًا صحيحًا من ${CONFIG.MIN_AGE} إلى ${CONFIG.MAX_AGE} عامًا.`
        );
        return false;
      }

      ageInput.setCustomValidity("");
      return true;
    }

    function resetCaptcha() {
      captchaReady = false;

      if (window.grecaptcha && captchaWidgetId !== null) {
        try {
          window.grecaptcha.reset(captchaWidgetId);
        } catch (error) {
          console.warn("Could not reset the reCAPTCHA widget.", error);
        }
      }
    }

    function renderCaptcha() {
      if (!window.grecaptcha || !captchaContainer || captchaWidgetId !== null) return;

      try {
        captchaWidgetId = window.grecaptcha.render(captchaContainer, {
          sitekey: CONFIG.RECAPTCHA_V2_SITE_KEY,
          callback: () => {
            captchaReady = true;
          },
          "expired-callback": () => {
            captchaReady = false;
          },
          "error-callback": () => {
            captchaReady = false;
            showMessage(
              formMessage,
              "تعذر إكمال التحقق. أعد تحميل الصفحة وحاول مرة أخرى.",
              "error"
            );
          }
        });
      } catch (error) {
        console.error("reCAPTCHA rendering failed.", error);
        showMessage(
          formMessage,
          "تعذر تشغيل خدمة التحقق. راجع إعدادات reCAPTCHA والنطاق المسجل.",
          "error"
        );
      }
    }

    function loadRecaptcha() {
      if (!emailConfigReady() || !captchaConfigReady() || !captchaContainer) {
        if (captchaWrap) captchaWrap.hidden = true;
        showSetupNotice();
        return;
      }

      if (captchaWrap) captchaWrap.hidden = false;

      window.onKhotwaRecaptchaLoaded = renderCaptcha;

      const existingScript = $('script[data-khotwa-recaptcha="true"]');
      if (existingScript) return;

      const captchaScript = document.createElement("script");
      captchaScript.src =
        "https://www.google.com/recaptcha/api.js?onload=onKhotwaRecaptchaLoaded&render=explicit&hl=ar";
      captchaScript.async = true;
      captchaScript.defer = true;
      captchaScript.dataset.khotwaRecaptcha = "true";
      captchaScript.onerror = () => {
        captchaReady = false;
        showMessage(
          formMessage,
          "تعذر تحميل خدمة التحقق. تحقق من اتصال الإنترنت وإعدادات النطاق ثم أعد المحاولة.",
          "error"
        );
      };

      document.head.appendChild(captchaScript);
    }

    function initEmailJs() {
      if (!emailConfigReady() || !window.emailjs || typeof window.emailjs.init !== "function") {
        showSetupNotice();
        return;
      }

      try {
        window.emailjs.init({
          publicKey: CONFIG.EMAILJS_PUBLIC_KEY,
          blockHeadless: true,
          limitRate: {
            id: "khotwa-registration",
            throttle: CONFIG.RATE_LIMIT_MS
          },
          // Prevent the SDK from writing throttle metadata to localStorage.
          // This in-memory store contains no registration or personal data.
          storageProvider: emailJsStorageProvider
        });

        emailJsReady = true;
      } catch (error) {
        console.error("EmailJS initialization failed.", error);
        emailJsReady = false;
        showSetupNotice();
      }
    }

    function friendlyEmailError(error) {
      const status = Number(error && (error.status || error.code));

      if (status === 429) {
        return "تم إرسال طلب مؤخرًا. انتظر قليلًا ثم حاول مرة أخرى.";
      }
      if (status === 451) {
        return "تعذر قبول الطلب من بيئة المتصفح الحالية. افتح الموقع من متصفح عادي ثم أعد المحاولة.";
      }
      if (status === 403) {
        return "تم رفض الطلب بواسطة إعدادات الحماية. راجع إعدادات EmailJS والنطاق المسموح.";
      }
      if (status === 400) {
        return "تعذر إرسال البيانات بسبب إعدادات القالب. راجع أسماء المتغيرات وإعدادات CAPTCHA في EmailJS.";
      }

      return "لم نتمكن من إرسال التسجيل. تحقق من اتصال الإنترنت وحاول مرة أخرى، أو تواصل مع مسؤول الحملة.";
    }

    function buildTemplateParams(captchaToken) {
      const values = new FormData(form);

      return {
        full_name: String(values.get("full_name") || "").trim(),
        phone: normalizePhone(values.get("phone")),
        gender: String(values.get("gender") || ""),
        age: String(values.get("age") || ""),
        marital_status: String(values.get("marital_status") || ""),
        address: String(values.get("address") || "").trim(),
        job: String(values.get("job") || "").trim(),
        registered_at: formatCairoDateTime(),
        consent_text: "تمت الموافقة على سياسة الخصوصية واستخدام البيانات للتواصل بشأن أنشطة وفعاليات الحملة.",
        "g-recaptcha-response": captchaToken
      };
    }

    async function handleSubmit(event) {
      event.preventDefault();
      if (isSubmitting) return;

      hideMessage(formMessage);
      validatePhone();
      validateAge();

      // Validate all other fields first, then show a clear consent-specific message.
      const nonConsentControls = Array.from(form.elements).filter((control) =>
        control !== consentInput && control.willValidate
      );
      const hasInvalidNonConsentField = nonConsentControls.some(
        (control) => !control.validity.valid
      );

      if (hasInvalidNonConsentField) {
        form.reportValidity();
        return;
      }

      if (!consentInput || !consentInput.checked) {
        showMessage(
          formMessage,
          "يجب الموافقة على سياسة الخصوصية قبل إرسال التسجيل.",
          "error"
        );
        consentInput?.focus();
        return;
      }

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      // Honeypot: silently ignore likely automated submissions.
      if (honeypot && honeypot.value.trim() !== "") return;

      if (Date.now() - pageOpenedAt < CONFIG.MIN_FORM_AGE_MS) {
        showMessage(formMessage, "يرجى مراجعة البيانات قبل الإرسال.", "error");
        return;
      }

      if (Date.now() - lastRequestStartedAt < CONFIG.RATE_LIMIT_MS) {
        showMessage(formMessage, "انتظر عدة ثوانٍ قبل إرسال طلب آخر.", "error");
        return;
      }

      if (!emailConfigReady() || !emailJsReady || !window.emailjs || typeof window.emailjs.send !== "function") {
        showMessage(
          formMessage,
          "لم يتم تفعيل خدمة الإرسال بعد. راجع إعدادات EmailJS في ملف script.js ودليل README.md.",
          "error"
        );
        showSetupNotice();
        return;
      }

      if (!captchaConfigReady() || captchaWidgetId === null || !window.grecaptcha) {
        showMessage(
          formMessage,
          "لم يتم تفعيل reCAPTCHA v2 بعد. لا يمكن إرسال التسجيل قبل تفعيل الحماية من الرسائل الآلية.",
          "error"
        );
        showSetupNotice();
        return;
      }

      let captchaToken = "";
      try {
        captchaToken = window.grecaptcha.getResponse(captchaWidgetId);
      } catch (error) {
        console.warn("Could not read the reCAPTCHA response.", error);
      }

      if (!captchaToken || !captchaReady) {
        showMessage(formMessage, "يرجى إكمال اختبار التحقق قبل إرسال التسجيل.", "error");
        return;
      }

      setLoading(true);
      lastRequestStartedAt = Date.now();

      try {
        const templateParams = buildTemplateParams(captchaToken);

        await window.emailjs.send(
          CONFIG.EMAILJS_SERVICE_ID,
          CONFIG.EMAILJS_TEMPLATE_ID,
          templateParams
        );

        form.reset();
        resetCaptcha();
        showMessage(
          formMessage,
          "تم استلام بيانات تسجيلك بنجاح. شكرًا لثقتك، ونتمنى لك بداية جديدة مليئة بالأمل.",
          "success"
        );
      } catch (error) {
        console.error("Registration email could not be sent.", error);
        resetCaptcha();
        showMessage(formMessage, friendlyEmailError(error), "error");
      } finally {
        setLoading(false);
      }
    }

    phoneInput?.addEventListener("input", () => {
      phoneInput.setCustomValidity("");
      hideMessage(formMessage);
    });
    phoneInput?.addEventListener("blur", validatePhone);

    ageInput?.addEventListener("input", () => {
      ageInput.setCustomValidity("");
      hideMessage(formMessage);
    });
    ageInput?.addEventListener("blur", validateAge);

    form.addEventListener("input", (event) => {
      if (event.target !== phoneInput && event.target !== ageInput) {
        hideMessage(formMessage);
      }
    });

    form.addEventListener("change", () => hideMessage(formMessage));
    form.addEventListener("submit", handleSubmit);

    initEmailJs();
    loadRecaptcha();
  }

  /* -----------------------------------------
     Initialize page features
  ----------------------------------------- */

  initNavigation();
  initCurrentYear();
  initPartners();
  initGallery();
  initVideoGallery();
  initRegistration();
})();
