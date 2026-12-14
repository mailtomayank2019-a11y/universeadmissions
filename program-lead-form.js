const pendingProgramRequests = new Set();

document.querySelectorAll(".program-lead-form").forEach((form) => {
  const phone = form.querySelector('input[type="tel"]');
  const email = form.querySelector('input[type="email"]');
  if (phone) {
    phone.addEventListener("blur", () => {
      const digits = phone.value.replace(/\D/g, "");
      const normalized = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
      if (/^[6-9]\d{9}$/.test(normalized)) phone.value = normalized;
    });
  }
  if (email) {
    email.addEventListener("blur", () => {
      email.value = email.value.trim();
    });
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (phone) {
      const digits = phone.value.replace(/\D/g, "");
      const normalized = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
      if (/^[6-9]\d{9}$/.test(normalized)) phone.value = normalized;
    }
    if (email) email.value = email.value.trim();
    if (!form.reportValidity()) return;

    const button = form.querySelector('button[type="submit"]');
    const status = form.querySelector(".program-form-status");
    const originalText = button.textContent;
    const controller = new AbortController();
    pendingProgramRequests.add(controller);
    button.disabled = true;
    button.textContent = "Sending request...";
    status.textContent = "Submitting your request...";
    form.setAttribute("aria-busy", "true");

    try {
      const response = await fetch("https://formspree.io/f/mwvyanob", {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Form submission failed with status ${response.status}`);
      }

      form.reset();
      status.textContent = "Thanks. Your request was submitted successfully.";
    } catch (error) {
      if (error.name === "AbortError") return;
      console.error("Could not submit the program enquiry.", error);
      status.textContent = "We could not submit your request. Please try again or call +91 85954 62696.";
    } finally {
      pendingProgramRequests.delete(controller);
      form.removeAttribute("aria-busy");
      button.disabled = false;
      button.textContent = originalText;
    }
  });
});

window.addEventListener("pagehide", () => {
  pendingProgramRequests.forEach((controller) => controller.abort());
  pendingProgramRequests.clear();
});
