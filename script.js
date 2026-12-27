/* Le site fonctionne sans ce script : il ajoute le menu en ligne, la carte
   à la demande et l'envoi du formulaire. */

const header = document.querySelector(".site-header");
const inner = header.querySelector(".header-inner");
const menu = document.getElementById("site-menu");

// Menu en ligne seulement si toute la rangée tient dans l'en-tête.
let lastWidth = 0;
function layoutHeader() {
  const width = inner.clientWidth;
  const wasWide = header.classList.contains("is-wide");
  if (!wasWide && width <= lastWidth) return;
  lastWidth = width;
  const wasOpen = !wasWide && menu.matches(":popover-open");
  header.classList.add("is-wide");
  menu.removeAttribute("popover");
  if (inner.scrollWidth > inner.clientWidth) {
    header.classList.remove("is-wide");
    menu.setAttribute("popover", "auto");
    if (wasOpen) menu.showPopover();
  }
}
const headerObserver = new ResizeObserver(layoutHeader);
headerObserver.observe(header);
headerObserver.observe(menu);

menu.addEventListener("click", (event) => {
  if (event.target.closest("a") && menu.matches(":popover-open")) menu.hidePopover();
});

// La carte Google n'est chargée qu'à la demande (vie privée, vitesse).
const map = document.querySelector(".map");
if (map) {
  const button = map.querySelector("button");
  button.hidden = false;
  button.addEventListener("click", () => {
    const frame = document.createElement("iframe");
    frame.src = map.dataset.map;
    frame.title = "Carte : Serrurier du Globe, avenue Brugmann 591, Uccle";
    frame.allowFullscreen = true;
    button.replaceWith(frame);
    frame.focus();
  });
}

const form = document.querySelector(".contact-form");
if (form) setUpForm(form);

function setUpForm(form) {
  const status = form.querySelector(".form-status");
  const submit = form.querySelector("[type=submit]");
  const fields = form.querySelectorAll("[data-error]");

  const service = new URLSearchParams(location.search).get("service");
  if (service && [...form.elements.service.options].some((o) => o.value === service)) {
    form.elements.service.value = service;
  }

  // Garde l'état ARIA synchronisé avec :user-invalid.
  const sync = (field) => {
    const invalid = field.matches(":user-invalid");
    field.setAttribute("aria-invalid", String(invalid));
    if (invalid) field.setAttribute("aria-describedby", field.dataset.error);
    else field.removeAttribute("aria-describedby");
  };
  const syncSoon = (event) => {
    if (event.target.dataset?.error) requestAnimationFrame(() => sync(event.target));
  };
  for (const type of ["blur", "input", "change", "invalid"]) form.addEventListener(type, syncSoon, true);

  // Nos messages remplacent les bulles du navigateur.
  form.noValidate = true;

  let emailjsReady;
  const loadEmailJS = () => (emailjsReady ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "assets/vendor/emailjs.min.js";
    script.onload = () => {
      window.emailjs.init({ publicKey: "6QFbz2cUgLdrutuU7" });
      resolve();
    };
    script.onerror = () => { emailjsReady = undefined; reject(new Error("EmailJS indisponible")); };
    document.head.append(script);
  }));

  const say = (text, isError = false) => {
    status.classList.toggle("is-error", isError);
    status.textContent = text;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submit.getAttribute("aria-disabled") === "true") return;
    if (document.getElementById("website").value) return; // robot
    if (!form.checkValidity()) {
      fields.forEach(sync);
      form.querySelector("[data-error]:invalid").focus();
      return;
    }
    submit.setAttribute("aria-disabled", "true");
    say("Envoi en cours…");
    try {
      await loadEmailJS();
      await window.emailjs.sendForm("service_dt8a1c7", "template_cyq449f", form);
      form.reset();
      fields.forEach(sync);
      say("Votre demande est envoyée. Nous vous répondons sous 24 h.");
    } catch (error) {
      console.error(error);
      say("L’envoi a échoué. Réessayez ou appelez-nous au 0475 76 08 30.", true);
    } finally {
      submit.removeAttribute("aria-disabled");
    }
  });
}
