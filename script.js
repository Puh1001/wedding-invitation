// 1. Lấy tên từ URL (?Ten=Bạn Quyền)
const urlParams = new URLSearchParams(window.location.search);
let guestName = urlParams.get("Ten") || urlParams.get("name");

if (guestName) {
  guestName = decodeURIComponent(guestName);
  document.getElementById("guest-name").innerText = guestName;
}

// 3. Xử lý Form RSVP (Gửi Google Sheet qua Apps Script Web App)
// Dán URL Web App (Apps Script) của bạn vào đây
const RSVP_GOOGLE_SHEET_WEBAPP_URL =
  "https://script.google.com/macros/s/AKfycbwwGTo9UEgMq_2TpZBdIq6NkLn7LZbWogl0MvWAixxh-4Bg69uN24VhMcjNt26FGPU4/exec";

const rsvpForm = document.getElementById("rsvp-form");
if (rsvpForm) {
  rsvpForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const submitBtn = rsvpForm.querySelector('button[type="submit"]');
    const prevText = submitBtn ? submitBtn.textContent : "";

    try {
      // Nếu chưa cấu hình URL, giữ hành vi demo để tránh “mất dữ liệu”
      if (!RSVP_GOOGLE_SHEET_WEBAPP_URL) {
        alert(
          "Form hiện đang ở chế độ demo (chưa cấu hình Google Sheet). Hãy dán URL Web App của Apps Script vào biến RSVP_GOOGLE_SHEET_WEBAPP_URL trong script.js.",
        );
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Đang gửi...";
      }

      const formData = new FormData(rsvpForm);
      formData.append("guestName", (guestName || "").toString());
      formData.append("pageUrl", window.location.href);
      formData.append("userAgent", navigator.userAgent);
      formData.append("createdAt", new Date().toISOString());

      // no-cors giúp tránh lỗi CORS với Apps Script Web App trong một số cấu hình
      await fetch(RSVP_GOOGLE_SHEET_WEBAPP_URL, {
        method: "POST",
        body: formData,
        mode: "no-cors",
      });

      alert("Đã gửi xác nhận! Cảm ơn bạn rất nhiều.");
      rsvpForm.reset();
    } catch (err) {
      console.error(err);
      alert(
        "Gửi thất bại. Vui lòng thử lại hoặc kiểm tra cấu hình Google Sheet.",
      );
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = prevText || "Gửi Xác Nhận";
      }
    }
  });
}

// 4. Hiệu ứng mưa tim
function createHeart() {
  const heart = document.createElement("div");
  heart.classList.add("heart");
  heart.innerHTML = "❤";
  heart.style.left = Math.random() * 100 + "vw";
  heart.style.animationDuration = Math.random() * 2 + 3 + "s"; // 3s - 5s
  document.body.appendChild(heart);

  setTimeout(() => {
    heart.remove();
  }, 5000);
}

setInterval(createHeart, 300);

// 5. Xử lý hiệu ứng mở màn (Cổng chào)

const gate = document.getElementById("gate-container");
if (gate) {
  gate.addEventListener(
    "click",
    () => {
      gate.classList.add("open");
    },
    { once: true },
  );
}

// 6. Hiệu ứng cuộn cho các phần tử
const observerOptions = { threshold: 0.2 };
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("active");
      observer.unobserve(entry.target);
    }
  });
}, observerOptions);

// 6.1 Render lịch (đúng theo tháng/năm, tuần bắt đầu từ T2)
function renderCalendar(calendarBox) {
  const daysEl = calendarBox.querySelector(".calendar-days");
  if (!daysEl) return;

  const year = Number(calendarBox.getAttribute("data-year"));
  const month = Number(calendarBox.getAttribute("data-month")); // 1-12
  const activeDay = Number(calendarBox.getAttribute("data-active-day")) || 0;
  if (!year || !month) return;

  const first = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();

  // JS: 0=CN..6=T7. Đổi sang tuần bắt đầu T2: 0=T2..6=CN
  const mondayFirstIndex = (first.getDay() + 6) % 7;

  daysEl.innerHTML = "";

  for (let i = 0; i < mondayFirstIndex; i++) {
    const s = document.createElement("span");
    s.textContent = "";
    daysEl.appendChild(s);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const s = document.createElement("span");
    s.textContent = String(d);
    if (d === activeDay) s.classList.add("active-day");
    daysEl.appendChild(s);
  }
}

document.querySelectorAll(".calendar-box[data-year][data-month]").forEach(renderCalendar);

// Chọn các phần tử cần animate
const elements = document.querySelectorAll(
  ".couple-info, .section-title, .section-sub-title, .intro-text, .intro-guest, .event-cards, .gallery, .rsvp-form, footer",
);
elements.forEach((el) => observer.observe(el));

// 7. Xử lý Popup Mừng cưới
const giftButton = document.querySelector(".btn-gift");
const giftPopup = document.getElementById("gift-popup");
const closePopupButton = document.querySelector(".close-popup");

if (giftButton && giftPopup && closePopupButton) {
  giftButton.addEventListener("click", () => {
    giftPopup.classList.add("active");
  });

  const closePopup = () => {
    giftPopup.classList.remove("active");
  };

  closePopupButton.addEventListener("click", closePopup);
  // Đóng khi nhấn vào nền mờ
  giftPopup.addEventListener("click", (e) => {
    if (e.target === giftPopup) {
      closePopup();
    }
  });
}

// 8. Album lightbox (xem ảnh full size)
const lightbox = document.getElementById("image-lightbox");
const lightboxImg = document.getElementById("lightbox-image");
const lightboxClose = document.querySelector(".lightbox-close");
const galleryImages = document.querySelectorAll(".gallery img");

let currentGalleryIndex = -1;

function getGalleryFullSrc(imgEl) {
  return (
    imgEl?.getAttribute("data-full") || imgEl?.currentSrc || imgEl?.src || ""
  );
}

function showGalleryImageByIndex(index) {
  if (!galleryImages.length || !lightbox || !lightboxImg) return;
  const total = galleryImages.length;
  const nextIndex = ((index % total) + total) % total; // safe modulo
  const img = galleryImages[nextIndex];
  const fullSrc = getGalleryFullSrc(img);
  if (!fullSrc) return;

  currentGalleryIndex = nextIndex;
  lightboxImg.src = fullSrc;
  lightboxImg.alt = img.getAttribute("alt") || "Ảnh cưới";
}

function openLightbox(src, alt) {
  if (!lightbox || !lightboxImg) return;
  lightboxImg.src = src;
  lightboxImg.alt = alt || "";
  lightbox.classList.add("active");
  lightbox.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  if (!lightbox || !lightboxImg) return;
  lightbox.classList.remove("active");
  lightbox.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  // clear src a bit later to avoid flicker on close animation (if any)
  setTimeout(() => {
    if (!lightbox.classList.contains("active")) {
      lightboxImg.src = "";
      lightboxImg.alt = "";
    }
  }, 50);
}

if (galleryImages.length && lightbox) {
  galleryImages.forEach((img, idx) => {
    img.addEventListener("click", () => {
      currentGalleryIndex = idx;
      openLightbox(
        getGalleryFullSrc(img),
        img.getAttribute("alt") || "Ảnh cưới",
      );
    });
  });
}

if (lightboxClose) {
  lightboxClose.addEventListener("click", closeLightbox);
}

if (lightbox) {
  lightbox.addEventListener("click", (e) => {
    // click outside image closes (do not close when clicking the image - to allow swipe)
    if (e.target === lightbox) closeLightbox();
  });
}

document.addEventListener("keydown", (e) => {
  if (!lightbox || !lightbox.classList.contains("active")) return;
  if (e.key === "Escape") closeLightbox();
  if (e.key === "ArrowRight") showGalleryImageByIndex(currentGalleryIndex + 1);
  if (e.key === "ArrowLeft") showGalleryImageByIndex(currentGalleryIndex - 1);
});

// Swipe support for mobile (left/right to next/prev)
if (lightbox) {
  let touchStartX = 0;
  let touchStartY = 0;
  let touchActive = false;

  const SWIPE_THRESHOLD_PX = 50;
  const SWIPE_RESTRAINT_Y_PX = 100;

  lightbox.addEventListener(
    "touchstart",
    (e) => {
      if (!lightbox.classList.contains("active")) return;
      const t = e.touches && e.touches[0];
      if (!t) return;
      touchStartX = t.clientX;
      touchStartY = t.clientY;
      touchActive = true;
    },
    { passive: true },
  );

  lightbox.addEventListener(
    "touchend",
    (e) => {
      if (!touchActive || !lightbox.classList.contains("active")) return;
      touchActive = false;
      const t = e.changedTouches && e.changedTouches[0];
      if (!t) return;

      const dx = t.clientX - touchStartX;
      const dy = t.clientY - touchStartY;

      if (Math.abs(dx) < SWIPE_THRESHOLD_PX) return;
      if (Math.abs(dy) > SWIPE_RESTRAINT_Y_PX) return;

      // dx < 0 => swipe left => next image
      if (dx < 0) showGalleryImageByIndex(currentGalleryIndex + 1);
      else showGalleryImageByIndex(currentGalleryIndex - 1);
    },
    { passive: true },
  );
}
