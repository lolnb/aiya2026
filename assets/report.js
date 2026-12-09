"use strict";

const ports = [
  ["all", "全部端口"],
  ["mall", "会员商城"],
  ["pos", "门店收银"],
  ["assistant", "店长助手"],
  ["warehouse", "仓储发货"],
  ["admin", "后台管理"],
];
const portNames = new Map(ports);
const featureRows = FEATURE_ROWS.map(([port, area, module, name, description, row]) => {
  const title = name || module || area;
  const breadcrumb = [portNames.get(port), area, module, name].filter(Boolean).filter((part, index, parts) => part !== parts[index - 1]);
  return { port, area, title, breadcrumb, description, row, searchable: normalize(breadcrumb.join(" ") + " " + description) };
});

const pageSize = 10;
const filters = document.getElementById("feature-filters");
const search = document.getElementById("feature-search");
const areaField = document.getElementById("feature-area-field");
const areaFilter = document.getElementById("feature-area");
const list = document.getElementById("feature-list");
const resultCount = document.getElementById("feature-count");
const pagination = document.getElementById("feature-pagination");
const pageLabel = document.getElementById("feature-page");
const prev = document.getElementById("feature-prev");
const next = document.getElementById("feature-next");
const detailDialog = document.getElementById("report-detail");
const detailTitle = document.getElementById("detail-title");
const detailBody = document.getElementById("detail-body");
const detailBack = detailDialog.querySelector(".dialog-back");
const supportsDetails = typeof detailDialog.showModal === "function";
let selectedPort = "all";
let currentPage = 1;
let detailTrigger = null;
let previousDetail = null;

const portTotals = new Map();
for (const { port } of featureRows) {
  portTotals.set(port, (portTotals.get(port) || 0) + 1);
}
portTotals.set("all", featureRows.length);

const filterButtons = ports.map(([port, label]) => {
  const button = document.createElement("button");
  button.type = "button";
  button.append(label, Object.assign(document.createElement("span"), { textContent: String(portTotals.get(port)) }));
  button.setAttribute("aria-controls", "feature-list");
  button.addEventListener("click", () => selectPort(port));
  filters.append(button);
  return { port, button };
});

function normalize(value) {
  return value.normalize("NFKC").toLowerCase().trim();
}

function selectPort(port) {
  selectedPort = port;
  currentPage = 1;
  const areas = new Map();
  for (const feature of featureRows) {
    if (feature.area && (port === "all" || feature.port === port)) {
      areas.set(feature.area, (areas.get(feature.area) || 0) + 1);
    }
  }
  areaFilter.replaceChildren(
    new Option("全部模块", ""),
    ...Array.from(areas, ([area, count]) => new Option(area + " · " + count + " 条", area))
  );
  renderFeatures();
}

function showDetail(title, content, trigger, variant = "text") {
  if (detailDialog.open) {
    previousDetail = {
      title: detailTitle.textContent,
      content: [...detailBody.childNodes],
      variant: detailDialog.dataset.variant,
      scrollTop: detailBody.scrollTop,
      trigger,
    };
  } else {
    detailTrigger = trigger;
  }
  detailTitle.textContent = title;
  detailBody.replaceChildren(content);
  for (const link of detailBody.querySelectorAll("[data-source-range]")) {
    link.setAttribute("aria-haspopup", "dialog");
  }
  detailDialog.dataset.variant = variant;
  detailBack.hidden = !previousDetail;
  detailBody.scrollTop = 0;
  if (previousDetail) detailTitle.focus();
  else detailDialog.showModal();
}

function returnToDetail() {
  const { title, content, variant, scrollTop, trigger } = previousDetail;
  previousDetail = null;
  detailBack.hidden = true;
  detailTitle.textContent = title;
  detailDialog.dataset.variant = variant;
  detailBody.replaceChildren(...content);
  trigger.focus({ preventScroll: true });
  detailBody.scrollTop = scrollTop;
}

function createImageZoom(viewport) {
  const zoom = document.createElement("button");
  zoom.type = "button";
  zoom.className = "detail-trigger";
  zoom.textContent = "放大";
  zoom.setAttribute("aria-pressed", "false");
  zoom.addEventListener("click", () => {
    const enlarged = viewport.classList.toggle("is-zoomed");
    zoom.setAttribute("aria-pressed", String(enlarged));
    zoom.textContent = enlarged ? "适合窗口" : "放大";
    if (!enlarged) viewport.scrollTo(0, 0);
  });
  return zoom;
}

function imageDetail(trigger) {
  const figure = trigger.closest("figure");
  const source = figure.querySelector("img");
  const caption = figure.querySelector("figcaption small");
  const originalWidth = Number(trigger.dataset.imageWidth);
  const originalHeight = Number(trigger.dataset.imageHeight);
  const content = document.createDocumentFragment();
  const toolbar = document.createElement("div");
  toolbar.className = "image-tools";
  const note = document.createElement("p");
  note.className = "fine";
  note.textContent = originalWidth && originalHeight
    ? `原图尺寸 · ${originalWidth} × ${originalHeight}`
    : caption.textContent;
  const viewport = document.createElement("div");
  viewport.className = "diagram-viewport";
  viewport.tabIndex = 0;
  viewport.setAttribute("aria-label", trigger.dataset.detailImage + "预览");
  const image = new Image();
  image.src = trigger.href;
  image.alt = source.alt;
  image.width = originalWidth || source.naturalWidth || Number(source.getAttribute("width"));
  image.height = originalHeight || source.naturalHeight || Number(source.getAttribute("height"));
  if (originalWidth) viewport.style.setProperty("--diagram-zoom-width", `${originalWidth}px`);
  viewport.append(image);
  toolbar.append(note, createImageZoom(viewport));
  content.append(toolbar, viewport);
  showDetail(trigger.dataset.detailImage, content, trigger, "image");
}

function showFeatureDetail(feature, trigger) {
  const content = document.createDocumentFragment();
  const meta = document.createElement("p");
  meta.className = "feature-meta";
  meta.textContent = feature.breadcrumb.join(" / ");
  const description = document.createElement("p");
  description.className = "feature-description";
  description.textContent = feature.description;
  const source = document.createElement("a");
  source.className = "text-link";
  source.href = "#source-features";
  source.dataset.sourceRange = String(feature.row);
  source.textContent = "爱鸭运营系统功能全景表 · 第 " + feature.row + " 行";
  content.append(meta, description, source);
  showDetail(feature.title, content, trigger);
}

function createFeatureRow(feature) {
  const row = document.createElement("li");
  row.className = "feature-row";
  const heading = document.createElement("div");
  const title = document.createElement("h3");
  if (supportsDetails) {
    const preview = document.createElement("button");
    preview.type = "button";
    preview.className = "feature-title-button";
    preview.textContent = feature.title;
    preview.setAttribute("aria-haspopup", "dialog");
    preview.addEventListener("click", () => showFeatureDetail(feature, preview));
    title.append(preview);
  } else {
    title.textContent = feature.title;
  }
  const meta = document.createElement("p");
  meta.className = "feature-meta";
  meta.textContent = [...feature.breadcrumb.slice(0, -1), "源表第 " + feature.row + " 行"].join(" / ");
  heading.append(title, meta);
  const description = document.createElement("p");
  description.className = "feature-description";
  description.textContent = feature.description;
  row.append(heading, description);
  return row;
}

function matchingFeatures() {
  const terms = normalize(search.value).split(/\s+/).filter(Boolean);
  const selectedArea = areaFilter.value;
  return featureRows.filter(feature =>
    (selectedPort === "all" || feature.port === selectedPort) &&
    (!selectedArea || feature.area === selectedArea) &&
    terms.every(term => feature.searchable.includes(term))
  );
}

function renderFeatures() {
  for (const { port, button } of filterButtons) {
    button.setAttribute("aria-pressed", String(port === selectedPort));
  }

  const matching = matchingFeatures();
  const total = matching.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  currentPage = Math.min(currentPage, totalPages);
  const start = (currentPage - 1) * pageSize;
  resultCount.textContent = total
    ? "共 " + total + " 条功能 · 当前显示 " + (start + 1) + "–" + Math.min(start + pageSize, total) + " 条"
    : "共 0 条功能";

  if (total) {
    list.replaceChildren(...matching.slice(start, start + pageSize).map(createFeatureRow));
  } else {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "没有匹配的功能，请试试其他关键词、端口或模块。";
    list.replaceChildren(empty);
  }
  pagination.hidden = totalPages < 2;
  prev.disabled = currentPage === 1;
  next.disabled = currentPage === totalPages;
  pageLabel.textContent = "第 " + currentPage + " / " + totalPages + " 页";
}

function createSheetRow(feature) {
  const row = document.createElement("tr");
  const heading = document.createElement("th");
  heading.scope = "row";
  const path = document.createElement("span");
  path.className = "sheet-path";
  path.textContent = feature.breadcrumb.slice(0, -1).join(" / ");
  const source = document.createElement("span");
  source.className = "sheet-row-number";
  source.textContent = "原表第 " + feature.row + " 行";
  heading.append(feature.title, path, source);
  const description = row.insertCell();
  description.textContent = feature.description;
  row.prepend(heading);
  return row;
}

function showFeatureSheet(trigger, rows, scope, page = 1) {
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const content = document.getElementById("feature-sheet-preview").content.cloneNode(true);
  const count = content.querySelector(".sheet-count");
  const controls = content.querySelector(".preview-pagination");
  const [back, forward] = controls.querySelectorAll("button");
  const table = content.querySelector("table");
  const body = table.tBodies[0];
  content.querySelector(".sheet-scope").textContent = scope;
  controls.hidden = totalPages < 2;
  table.hidden = rows.length === 0;
  content.querySelector(".sheet-empty").hidden = rows.length > 0;

  function renderPage() {
    const start = (page - 1) * pageSize;
    count.textContent = "共 " + rows.length + " 条" + (totalPages > 1 ? " · 第 " + page + " / " + totalPages + " 页" : "");
    back.disabled = page === 1;
    forward.disabled = page === totalPages;
    body.replaceChildren(...rows.slice(start, start + pageSize).map(createSheetRow));
  }

  for (const [button, otherButton, step] of [[back, forward, -1], [forward, back, 1]]) {
    button.addEventListener("click", () => {
      page += step;
      renderPage();
      if (button.disabled) otherButton.focus({ preventScroll: true });
    });
  }
  renderPage();
  showDetail("功能全景表 · Sheet1", content, trigger, "sheet");
}

function showCatalogSheet(trigger) {
  if (trigger.dataset.featurePreview === "all") {
    showFeatureSheet(trigger, featureRows, "全部端口 · 按原表顺序");
    return;
  }
  const keyword = search.value.trim();
  const filters = portNames.get(selectedPort) + " / " + (areaFilter.value || "全部模块");
  const scope = "当前筛选 · " + filters + (keyword ? " · 关键词「" + keyword + "」" : "");
  showFeatureSheet(trigger, matchingFeatures(), scope, currentPage);
}

function showDocumentPages(trigger, source, pages) {
  const content = document.getElementById("source-document-preview").content.cloneNode(true);
  const key = source.id.slice("source-".length);
  const title = source.querySelector("strong").textContent;
  const note = content.querySelector(".document-note");
  const status = content.querySelector(".document-page");
  const controls = content.querySelector(".preview-pagination");
  const [back, forward] = controls.querySelectorAll("button");
  const viewport = content.querySelector(".document-viewport");
  const image = viewport.querySelector("img");
  const error = content.querySelector(".document-error");
  let index = 0;

  if (key === "review") {
    note.textContent = "页图来自原材料。汇报正文按 2026 年度口径整理。";
    note.hidden = false;
  }
  controls.hidden = pages.length === 1;
  controls.after(createImageZoom(viewport));
  image.addEventListener("error", () => {
    viewport.hidden = true;
    error.hidden = false;
  });

  function renderPage() {
    const pageNumber = pages[index];
    status.textContent = "原文第 " + pageNumber + " 页" + (pages.length > 1 ? " · 引用 " + (index + 1) + " / " + pages.length : "");
    back.disabled = index === 0;
    forward.disabled = index === pages.length - 1;
    image.alt = title + " · 第 " + pageNumber + " 页";
    viewport.setAttribute("aria-label", image.alt + "预览");
    image.src = "./assets/sources/" + key + "/" + pageNumber + ".webp";
    viewport.hidden = false;
    viewport.scrollTo(0, 0);
    error.hidden = true;
  }

  for (const [button, otherButton, step] of [[back, forward, -1], [forward, back, 1]]) {
    button.addEventListener("click", () => {
      index += step;
      renderPage();
      if (button.disabled) otherButton.focus({ preventScroll: true });
    });
  }
  renderPage();
  showDetail(title, content, trigger, "document");
}

function showSourcePreview(trigger) {
  const source = document.getElementById(trigger.hash.slice(1));
  const indexes = trigger.dataset.sourceRange.split(",").flatMap(interval => {
    const [start, end = start] = interval.split("-").map(Number);
    return Array.from({ length: end - start + 1 }, (_, offset) => start + offset);
  });
  if (source.id === "source-features") {
    const rows = new Set(indexes);
    showFeatureSheet(trigger, featureRows.filter(feature => rows.has(feature.row)), "引用条目 · 按原表行号排列");
  } else {
    showDocumentPages(trigger, source, indexes);
  }
}

function resetPage() {
  currentPage = 1;
  renderFeatures();
}
search.addEventListener("input", resetPage);
areaFilter.addEventListener("change", resetPage);
for (const link of document.querySelectorAll("[data-feature-port]")) {
  link.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    search.value = "";
    selectPort(link.dataset.featurePort);
  });
}
for (const [button, step] of [[prev, -1], [next, 1]]) {
  button.addEventListener("click", () => {
    currentPage += step;
    renderFeatures();
    document.querySelector(".catalog-summary").scrollIntoView({ block: "start" });
    if (button.disabled) (step < 0 ? next : prev).focus({ preventScroll: true });
  });
}
selectPort("all");
areaField.hidden = false;

if (supportsDetails) {
  const detailSelector = "details[data-detail] > summary, [data-detail-target], [data-detail-image], [data-feature-preview]";
  for (const trigger of document.querySelectorAll(detailSelector)) {
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (trigger.dataset.featurePreview) {
        event.preventDefault();
        showCatalogSheet(trigger);
        return;
      }
      if (trigger.dataset.detailImage) {
        event.preventDefault();
        imageDetail(trigger);
        return;
      }
      const source = trigger.dataset.detailTarget
        ? document.getElementById(trigger.dataset.detailTarget)
        : trigger.parentElement;
      if (!source) return;
      const template = source instanceof HTMLTemplateElement;
      const title = template ? source.dataset.title : source.querySelector("summary")?.textContent.trim();
      const content = template ? source.content : source.querySelector(".details-content");
      if (!title || !content) return;
      event.preventDefault();
      showDetail(title, content.cloneNode(true), trigger);
    });
  }
  for (const link of document.querySelectorAll("[data-source-range]")) {
    link.setAttribute("aria-haspopup", "dialog");
  }
  document.addEventListener("click", event => {
    const sourceLink = event.target.closest("a[data-source-range]");
    if (!sourceLink || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showSourcePreview(sourceLink);
  });
  detailBack.addEventListener("click", returnToDetail);
  detailDialog.addEventListener("cancel", event => {
    if (!previousDetail) return;
    event.preventDefault();
    returnToDetail();
  });
  detailDialog.addEventListener("click", event => {
    if (event.target === detailDialog) detailDialog.close();
  });
  detailDialog.addEventListener("close", () => {
    if (detailDialog.open) return;
    detailBody.replaceChildren();
    previousDetail = null;
    detailBack.hidden = true;
    detailTrigger?.focus({ preventScroll: true });
    detailTrigger = null;
  });
}

const siteHeader = document.querySelector(".site-header");
const sectionNav = siteHeader.querySelector(".site-nav");
const titleBrush = document.querySelector(".hero-title-stroke");
const navigationSections = [...siteHeader.querySelectorAll(".site-nav a, .source-link")].map(link => ({
  link, section: document.getElementById(link.hash.slice(1)),
}));
let currentSection;
let clickedSection;
let sectionScrollTimer;

function selectNavigationSection(active, redraw = false) {
  if (active === currentSection && !redraw) return;
  currentSection?.link.removeAttribute("aria-current");
  currentSection?.link.querySelector(".site-nav-brush")?.remove();
  active?.link.setAttribute("aria-current", "location");
  currentSection = active;
  if (active && sectionNav.contains(active.link)) {
    const brush = titleBrush.cloneNode(true);
    brush.setAttribute("class", "site-nav-brush");
    active.link.prepend(brush);
  }
}

function finishSectionScroll() {
  if (!clickedSection) return;
  clearTimeout(sectionScrollTimer);
  clickedSection = undefined;
  markCurrentSection();
}

function markCurrentSection() {
  if (clickedSection) {
    // Keep the clicked item selected while native smooth scrolling passes other sections.
    clearTimeout(sectionScrollTimer);
    sectionScrollTimer = setTimeout(finishSectionScroll, 180);
    return;
  }

  const readingLine = siteHeader.offsetHeight + 17;
  // The final section can be too short for its heading to reach the reading line.
  const atPageEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
  const active = atPageEnd ? navigationSections.at(-1) : navigationSections.find(({ section }) => {
    const { top, bottom } = section.getBoundingClientRect();
    return top <= readingLine && bottom > readingLine;
  });
  selectNavigationSection(active);
}

for (const entry of navigationSections) {
  entry.link.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    clickedSection = entry;
    selectNavigationSection(entry, true);
    markCurrentSection();
  });
}

window.addEventListener("hashchange", () => {
  if (clickedSection && location.hash !== clickedSection.link.hash) finishSectionScroll();
});
window.addEventListener("wheel", finishSectionScroll, { passive: true });
window.addEventListener("touchmove", finishSectionScroll, { passive: true });
const scrollKeys = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);
window.addEventListener("keydown", event => {
  if (!event.defaultPrevented && scrollKeys.has(event.key)) finishSectionScroll();
});

function syncNavigationHeight() {
  document.documentElement.style.setProperty("--header-height", siteHeader.offsetHeight + "px");
  markCurrentSection();
}
const navigationResize = new ResizeObserver(syncNavigationHeight);
navigationResize.observe(siteHeader);
window.addEventListener("scroll", markCurrentSection, { passive: true });
syncNavigationHeight();

const heroIllustration = document.querySelector(".hero-illustration");
const illustrationMotion = window.matchMedia("(prefers-reduced-motion: no-preference)");

function resetIllustrationTilt() {
  heroIllustration.classList.remove("is-tilting");
  heroIllustration.style.removeProperty("--illustration-tilt-x");
  heroIllustration.style.removeProperty("--illustration-tilt-y");
}

heroIllustration.addEventListener("pointermove", event => {
  if (event.pointerType !== "mouse" || !illustrationMotion.matches) return;

  const bounds = heroIllustration.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
  const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
  heroIllustration.style.setProperty("--illustration-tilt-x", `${(0.5 - y) * 18}deg`);
  heroIllustration.style.setProperty("--illustration-tilt-y", `${(x - 0.5) * 18}deg`);
  heroIllustration.classList.add("is-tilting");
});
heroIllustration.addEventListener("pointerleave", resetIllustrationTilt);
heroIllustration.addEventListener("pointercancel", resetIllustrationTilt);
illustrationMotion.addEventListener("change", resetIllustrationTilt);
window.addEventListener("blur", resetIllustrationTilt);

const heroWordStage = heroIllustration.parentElement;
const heroWordToggle = document.querySelector(".hero-word-toggle");

for (const words of heroWordStage.querySelectorAll(".hero-word-list")) {
  const repeat = words.cloneNode(true);
  repeat.setAttribute("aria-hidden", "true");
  words.after(repeat);
}

function syncWordMotion() {
  heroWordStage.classList.toggle("is-word-looping", illustrationMotion.matches);
  heroWordToggle.hidden = !illustrationMotion.matches;
}

heroWordToggle.addEventListener("click", () => {
  const paused = heroWordStage.classList.toggle("is-word-paused");
  heroWordToggle.textContent = paused ? "继续词语滚动" : "暂停词语滚动";
});
illustrationMotion.addEventListener("change", syncWordMotion);
syncWordMotion();
