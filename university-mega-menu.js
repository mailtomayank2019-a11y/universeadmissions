(function () {
  const universities = window.universityDirectory;
  if (!Array.isArray(universities)) {
    throw new Error("The university directory data did not load.");
  }

  const navItem = document.getElementById("universityNavItem");
  const trigger = document.getElementById("universitiesTrigger");
  const menu = document.getElementById("universityMegaMenu");
  const grid = document.getElementById("universityMenuGrid");
  const count = document.getElementById("universityPartnerCount");
  const results = document.getElementById("universityMenuResults");
  const search = document.getElementById("universitySearch");
  const modeFilters = Array.from(menu.querySelectorAll(".university-mode-chip"));
  const coverageFilters = Array.from(menu.querySelectorAll(".university-coverage-chip"));
  const desktopQuery = window.matchMedia("(min-width: 1101px)");
  let activeMode = "All";
  let activeCoverage = "All";
  let pointerPressed = false;
  let suppressFocusOpen = false;
  let openedByHover = false;

  function render() {
    const query = search.value.trim().toLocaleLowerCase();
    const visibleUniversities = universities.filter((university) => {
      const matchesMode = activeMode === "All" || university.mode === activeMode;
      const matchesCoverage = activeCoverage === "All" || university.category === activeCoverage;
      const matchesSearch = `${university.name} ${university.shortName} ${university.approvals.join(" ")}`
        .toLocaleLowerCase()
        .includes(query);
      return matchesMode && matchesCoverage && matchesSearch;
    });

    grid.replaceChildren();
    if (visibleUniversities.length === 0) {
      const empty = document.createElement("p");
      empty.className = "university-menu-empty";
      empty.textContent = "No directory entries match that search. Try another name or study mode.";
      grid.append(empty);
    } else {
      visibleUniversities.forEach((university) => {
        const card = document.createElement("article");
        card.className = "university-menu-card";
        card.dataset.universityId = university.id;

        const link = document.createElement("a");
        link.className = "university-card-link";
        link.href = university.pageUrl;
        link.setAttribute("aria-label", `${university.name} — view program details`);

        const heading = document.createElement("span");
        heading.className = "university-card-heading";
        const logo = document.createElement("span");
        logo.className = "university-logo";
        logo.setAttribute("aria-hidden", "true");

        if (university.logoUrl) {
          const image = document.createElement("img");
          image.src = university.logoUrl;
          image.alt = "";
          image.addEventListener("error", () => image.remove(), { once: true });
          logo.append(image);
        }

        const name = document.createElement("span");
        name.className = "university-name";
        name.textContent = university.name;
        heading.append(logo);

        const status = document.createElement("span");
        status.className = `university-status${university.admissionStatus === "Closing Soon" ? " is-closing" : ""}${university.admissionStatus ? "" : " is-unverified"}`;
        status.textContent = university.admissionStatus === "Open"
          ? "Admissions Open"
          : university.admissionStatus || "Status unverified";

        const coverage = document.createElement("span");
        coverage.className = "university-coverage-badge";
        coverage.textContent = university.category;

        const programCount = document.createElement("span");
        programCount.className = "university-program-count";
        programCount.textContent = Number.isInteger(university.programCount)
          ? `${university.programCount} Programs`
          : "Program total not published";

        link.append(heading, name, status, coverage, programCount);

        const brochure = document.createElement("button");
        brochure.type = "button";
        brochure.className = "university-card-brochure";
        brochure.textContent = "Brochure";
        brochure.setAttribute("aria-label", `Request ${university.name} brochure`);
        brochure.addEventListener("click", () => {
          window.openBrochureModal(`${university.shortName} Brochure`, university.name);
        });

        card.append(link, brochure);
        grid.append(card);
      });
    }

    results.textContent = `Showing ${visibleUniversities.length} of ${universities.length} directory options`;
  }

  function openMenu() {
    menu.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    document.body.classList.add("university-menu-open");
  }

  function closeMenu(returnFocus) {
    menu.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    openedByHover = false;
    document.body.classList.remove("university-menu-open");
    if (returnFocus) {
      suppressFocusOpen = true;
      trigger.focus();
      suppressFocusOpen = false;
    }
  }

  count.textContent = `${universities.length} listed options`;
  render();

  trigger.addEventListener("click", () => {
    if (menu.hidden) openMenu();
    else if (openedByHover) openedByHover = false;
    else closeMenu(false);
  });

  const mobileMenuToggle = document.querySelector(".menu-toggle");
  mobileMenuToggle.addEventListener("click", () => {
    if (!desktopQuery.matches && mobileMenuToggle.getAttribute("aria-expanded") === "false") {
      closeMenu(false);
    }
  });

  trigger.addEventListener("pointerdown", () => {
    pointerPressed = true;
    window.setTimeout(() => {
      pointerPressed = false;
    }, 0);
  });
  navItem.addEventListener("focusin", () => {
    if (!pointerPressed && !suppressFocusOpen) openMenu();
  });
  navItem.addEventListener("focusout", (event) => {
    if (!navItem.contains(event.relatedTarget) && desktopQuery.matches) closeMenu(false);
  });

  navItem.addEventListener("pointerenter", () => {
    if (desktopQuery.matches && menu.hidden) {
      openedByHover = true;
      openMenu();
    }
  });
  navItem.addEventListener("pointerleave", () => {
    if (desktopQuery.matches && openedByHover && !navItem.matches(":focus-within")) closeMenu(false);
  });

  document.addEventListener("click", (event) => {
    if (!navItem.contains(event.target) && !menu.hidden) closeMenu(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !menu.hidden) {
      event.preventDefault();
      closeMenu(true);
      return;
    }

    if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
    if (!(event.target instanceof Element)) return;
    const focusedCard = event.target.closest(".university-menu-card");
    if (!focusedCard) return;

    const cards = Array.from(grid.querySelectorAll(".university-menu-card"));
    const controls = cards.map((card) => card.querySelector("a, button"));
    const cardIndex = cards.indexOf(focusedCard);
    const columns = Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(" ").length);
    const offsets = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: columns,
      ArrowUp: -columns
    };
    const next = controls[cardIndex + offsets[event.key]];
    if (next) {
      event.preventDefault();
      next.focus();
    }
  });

  search.addEventListener("input", render);
  modeFilters.forEach((filter) => {
    filter.addEventListener("click", () => {
      activeMode = filter.dataset.mode;
      modeFilters.forEach((button) => {
        button.setAttribute("aria-pressed", String(button === filter));
      });
      render();
    });
  });
  coverageFilters.forEach((filter) => {
    filter.addEventListener("click", () => {
      activeCoverage = filter.dataset.coverage;
      coverageFilters.forEach((button) => {
        button.setAttribute("aria-pressed", String(button === filter));
      });
      render();
    });
  });
})();
