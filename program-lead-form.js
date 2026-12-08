document.querySelectorAll(".program-lead-form").forEach((form) => {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const button = form.querySelector('button[type="submit"]');
    const status = form.querySelector(".program-form-status");
    const originalText = button.textContent;
    button.disabled = true;
    button.textContent = "Sending request...";
    status.textContent = "";

    try {
      const response = await fetch("https://formspree.io/f/mwvyanob", {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        throw new Error(`Form submission failed with status ${response.status}`);
      }

      status.textContent = "Thanks. Your request was submitted successfully.";
      form.reset();
    } catch (error) {
      console.error("Could not submit the program enquiry.", error);
      status.textContent = "We could not submit your request. Please try again or call +91 85954 62696.";
    } finally {
      button.disabled = false;
      button.textContent = originalText;
    }
  });
});
