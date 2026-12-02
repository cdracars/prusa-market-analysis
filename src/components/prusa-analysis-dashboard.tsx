"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownUp,
  ArrowUpRight,
  Box,
  Boxes,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  Database,
  Download,
  Filter,
  Layers3,
  PackageOpen,
  Printer,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Upload,
  X,
} from "lucide-react";
import {
  comparableGroups,
  dateLabel,
  kindNames,
  money,
  priceNames,
  readSnapshot,
  type MarketItem,
  type Snapshot,
} from "@/lib/market";
import {
  families,
  familyOf,
  familyName,
  componentOf,
  componentGroups,
  type Family,
} from "@/lib/taxonomy";
import { PrinterSketch } from "./printer-sketch";
import { Grid2X2, List, ArrowRight, Tag } from "lucide-react";
import { ListingDialog } from "./listing-dialog";

const PAGE_SIZE = 10;
const scopes = [
  { id: "printers", name: "Printers & kits", icon: Printer },
  { id: "parts", name: "Parts & upgrades", icon: Boxes },
  { id: "all", name: "All observations", icon: Layers3 },
];
export function PrusaAnalysisDashboard() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null),
    [source, setSource] = useState("Published feed");
  const [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [family, setFamily] = useState<Family | "all">("all");
  const [component, setComponent] = useState("All components");
  const [view, setView] = useState<"cards" | "table">("cards");
  const [scope, setScope] = useState("printers"),
    [query, setQuery] = useState("");
  const [model, setModel] = useState("all"),
    [kind, setKind] = useState("all"),
    [condition, setCondition] = useState("all");
  const [currency, setCurrency] = useState("USD"),
    [format, setFormat] = useState("asking"),
    [sort, setSort] = useState("price-low");
  const [page, setPage] = useState(1),
    [selected, setSelected] = useState<MarketItem | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const fileRef = useRef<HTMLInputElement>(null),
    sequence = useRef(0),
    controller = useRef<AbortController | null>(null);
  function resetFilters() {
    setFamily("all");
    setComponent("All components");
    setQuery("");
    setModel("all");
    setKind("all");
    setCondition("all");
    setCurrency(
      snapshot?.items.some((item) => item.currency === "USD")
        ? "USD"
        : (snapshot?.items[0]?.currency ?? "USD"),
    );
    setFormat("asking");
    setPage(1);
  }
  function changeFilter(setValue: (value: string) => void) {
    return (value: string) => {
      setValue(value);
      setPage(1);
    };
  }
  function accept(input: unknown, label: string) {
    const parsed = readSnapshot(input);
    setSnapshot(parsed);
    setSource(label);
    setSelected(null);
    resetFilters();
    setCurrency(
      parsed.items.some((item) => item.currency === "USD")
        ? "USD"
        : (parsed.items[0]?.currency ?? "USD"),
    );
  }
  async function reload() {
    const operation = ++sequence.current;
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    setLoading(true);
    setError("");
    const timer = setTimeout(() => abort.abort(), 20000);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/data/current/listings.json`,
        { cache: "no-store", signal: abort.signal },
      );
      if (!response.ok)
        throw new Error(
          "The published snapshot could not be loaded. Retry or open a local snapshot.",
        );
      const value: unknown = await response.json();
      if (operation === sequence.current) accept(value, "Published feed");
    } catch (err) {
      if (operation === sequence.current)
        setError(
          err instanceof Error && err.name !== "AbortError"
            ? err.message
            : "The request timed out. Retry or open a local snapshot.",
        );
    } finally {
      clearTimeout(timer);
      if (operation === sequence.current) setLoading(false);
    }
  }
  function invalidateRequest() {
    sequence.current++;
    controller.current?.abort();
  }
  useEffect(() => {
    void reload();
    return invalidateRequest;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- initial load; cleanup invalidates all in-flight requests
  async function openFile(file: File | undefined) {
    if (!file) return;
    const operation = ++sequence.current;
    controller.current?.abort();
    setLoading(true);
    setError("");
    try {
      if (file.size > 25 * 1024 * 1024)
        throw new Error("Choose a snapshot smaller than 25 MB.");
      const value: unknown = JSON.parse(await file.text());
      if (operation === sequence.current) accept(value, file.name);
    } catch (err) {
      if (operation === sequence.current)
        setError(
          err instanceof Error
            ? err.message
            : "This snapshot could not be read.",
        );
    } finally {
      if (operation === sequence.current) setLoading(false);
    }
  }
  const items = useMemo(() => snapshot?.items ?? [], [snapshot]);
  const scopeItems = items.filter(
    (item) =>
      scope === "all" ||
      (scope === "parts"
        ? item.category === "parts_or_upgrade"
        : ["printer", "printer_kit", "printer_bundle"].includes(item.category)),
  );
  const familyItems = scopeItems.filter(
    (item) => family === "all" || familyOf(item) === family,
  );
  const models = [...new Set(familyItems.map((i) => i.model))].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  );
  const conditions = [...new Set(items.map((i) => i.condition))].sort(),
    currencies = [...new Set(items.map((i) => i.currency))].sort();
  const filtered = useMemo(
    () =>
      items
        .filter((item) => {
          const inScope =
            scope === "all" ||
            (scope === "parts"
              ? item.category === "parts_or_upgrade"
              : ["printer", "printer_kit", "printer_bundle"].includes(
                  item.category,
                ));
          return (
            inScope &&
            (family === "all" || familyOf(item) === family) &&
            (component === "All components" ||
              (item.category === "parts_or_upgrade" &&
                componentOf(item.title) === component)) &&
            (model === "all" || model === item.model) &&
            (kind === "all" || kind === item.category) &&
            (condition === "all" || condition === item.condition) &&
            currency === item.currency &&
            format === item.priceKind &&
            `${item.title} ${item.model} ${item.id}`
              .toLowerCase()
              .includes(query.toLowerCase())
          );
        })
        .sort((a, b) =>
          sort === "price-high"
            ? b.price - a.price
            : sort === "newest"
              ? (b.observedAt ?? "").localeCompare(a.observedAt ?? "")
              : a.price - b.price,
        ),
    [
      items,
      scope,
      model,
      kind,
      condition,
      currency,
      format,
      query,
      sort,
      family,
      component,
    ],
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)),
    currentPage = Math.min(page, pages),
    visible = filtered.slice(
      (currentPage - 1) * PAGE_SIZE,
      currentPage * PAGE_SIZE,
    );
  const groups = comparableGroups(filtered),
    primaryCount = items.filter((i) =>
      ["printer", "printer_kit", "printer_bundle"].includes(i.category),
    ).length;
  const stale =
    !snapshot?.timestamp ||
    Date.now() - Date.parse(snapshot.timestamp) > 48 * 3600 * 1000;
  const knownShipping = filtered.filter((i) => i.shipping !== null).length,
    groupMaximum = Math.max(1, ...groups.map((g) => g.high));
  function download() {
    const headers = [
      "item_id",
      "title",
      "model",
      "family",
      "component_group",
      "category",
      "price",
      "shipping_cost",
      "currency",
      "condition",
      "price_kind",
      "observed_at",
      "link",
    ];
    const cell = (value: unknown) => {
      const str = value === null ? "" : String(value);
      return `"${(/^[\s=+@-]/.test(str) ? "'" + str : str).replaceAll('"', '""')}"`;
    };
    const rows = filtered.map((i) => [
      i.id,
      i.title,
      i.model,
      familyName(i),
      i.category === "parts_or_upgrade" ? componentOf(i.title) : "",
      i.category,
      i.price,
      i.shipping,
      i.currency,
      i.condition,
      i.priceKind,
      i.observedAt,
      i.link,
    ]);
    const url = URL.createObjectURL(
      new Blob(
        [[headers, ...rows].map((r) => r.map(cell).join(",")).join("\r\n")],
        { type: "text/csv;charset=utf-8" },
      ),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "prusa-observations.csv";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="workspace">
      <a className="skip-link" href="#listings">
        Skip to listings
      </a>
      <aside className="sidebar">
        <a href="#" className="brand" aria-label="Prusa Index home">
          <span className="brand-mark">
            <Box size={23} />
          </span>
          <span>
            prusa<span className="brand-light">index</span>
            <small>THE PRINTER AFTERMARKET</small>
          </span>
        </a>
        <div className="nav-label">WORKSPACE</div>
        <nav aria-label="Market views">
          {scopes.map(({ id, name, icon: Icon }) => (
            <button
              key={id}
              className={`nav-item ${scope === id ? "active" : ""}`}
              aria-current={scope === id ? "page" : undefined}
              onClick={() => {
                setScope(id);
                setFamily("all");
                setComponent("All components");
                setModel("all");
                setKind("all");
                setPage(1);
              }}
            >
              <Icon size={18} />
              {name}
              {id === "printers" && (
                <span className="nav-count">{primaryCount}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-note">
          <div className="nav-label">THE FIELD GUIDE</div>
          <details className="taxonomy-guide">
            <summary>
              <Tag size={17} /> Know your categories
            </summary>
            <dl>
              <dt>Family → model</dt>
              <dd>MK / i3 ? MK4S. A lineage, then a specific machine.</dd>
              <dt>Assembled printer</dt>
              <dd>
                A built machine. Working condition is recorded separately.
              </dd>
              <dt>Assembly kit</dt>
              <dd>
                A candidate complete printer kit. Contents still need checking.
              </dd>
              <dt>Printer bundle</dt>
              <dd>A printer offered with extras, tools or accessories.</dd>
              <dt>Parts & upgrades</dt>
              <dd>Components and conversions for an existing printer.</dd>
            </dl>
          </details>
          <p>
            Good hardware deserves
            <br />
            another great project.
          </p>
          <span>REBUILD / REPRINT / REPEAT</span>
        </div>
        <div className="source-mini">
          <span className="status-dot" />
          Snapshot observations<small>eBay · US marketplace</small>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> Market explorer
          </div>
          <div className="topbar-right">
            <span>
              <span className="status-dot" /> LOCAL-FIRST ANALYSIS
            </span>
            <span className="avatar">CD</span>
          </div>
        </header>
        <main>
          <section className="page-heading">
            <div>
              <div className="eyebrow">
                <span className="hero-live-dot" /> THE PRUSA AFTERMARKET / VOL.
                01
              </div>
              <h1>
                Find your <em>next build.</em>
              </h1>
              <p>
                Great machines. New chapters. Explore the Prusa ecosystem, from
                your first MINI to your next big project.
              </p>
            </div>
            <div className="hero-machine">
              <PrinterSketch />
              <span>ANOTHER LIFE. ANOTHER BUILD.</span>
            </div>
            <div className="heading-actions">
              <a className="button hero-cta" href="#listings">
                Explore the inventory <ArrowRight size={17} />
              </a>
              <button
                className="button secondary"
                onClick={() => fileRef.current?.click()}
              >
                <Upload size={16} />
                Open snapshot
              </button>
              <button
                className="button primary"
                disabled={loading}
                onClick={() => void reload()}
              >
                <RefreshCw size={16} className={loading ? "spinning" : ""} />
                Reload feed
              </button>
            </div>
          </section>
          <input
            className="visually-hidden"
            aria-label="Open JSON snapshot"
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={(event) => {
              void openFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          {error && (
            <div className="error-banner" role="alert">
              <CircleHelp size={18} />
              <div>
                <strong>Snapshot couldn’t be loaded</strong>
                <p>
                  {error} {snapshot && "Your current snapshot is still shown."}
                </p>
              </div>
              <button
                className="icon-button"
                aria-label="Dismiss error"
                onClick={() => setError("")}
              >
                <X size={17} />
              </button>
            </div>
          )}
          <section
            className={`capture-strip ${stale ? "old-capture" : ""}`}
            aria-label="Snapshot status"
          >
            <Clock3 size={17} />
            <div>
              <strong>
                {loading
                  ? "Reading snapshot…"
                  : snapshot
                    ? `${dateLabel(snapshot.timestamp)} capture`
                    : "No snapshot loaded"}
              </strong>
              <span>
                {snapshot
                  ? stale
                    ? "Historical or undated data · availability unverified"
                    : "Asking prices and bids · availability unverified"
                  : "Load the published feed or a local collection file to begin."}
              </span>
            </div>
            <span className="capture-source">{source}</span>
          </section>
          <section
            className="family-section"
            aria-label="Browse printer families"
          >
            <div className="family-section-heading">
              <div>
                <span className="eyebrow">START WITH A LINEAGE</span>
                <h2>Find your family.</h2>
              </div>
              <span>Family → model → listing kind</span>
            </div>
            <div className="family-rail">
              <button
                aria-pressed={family === "all"}
                className={`family-button ${family === "all" ? "chosen" : ""}`}
                onClick={() => {
                  setFamily("all");
                  setModel("all");
                  setPage(1);
                }}
              >
                <Layers3 size={23} />
                <strong>All families</strong>
                <small>The whole ecosystem</small>
              </button>
              {families
                .filter(
                  (f) =>
                    !["multi", "other"].includes(f.id) ||
                    scopeItems.some((item) => familyOf(item) === f.id),
                )
                .map((f) => (
                  <button
                    key={f.id}
                    aria-pressed={family === f.id}
                    className={`family-button ${family === f.id ? "chosen" : ""}`}
                    onClick={() => {
                      setFamily(f.id);
                      setModel("all");
                      setPage(1);
                    }}
                  >
                    <span className="family-code">{f.code}</span>
                    <strong>{f.name}</strong>
                    <small>{f.detail}</small>
                  </button>
                ))}
            </div>
          </section>
          <section className="metric-grid" aria-label="Filtered sample summary">
            <Metric
              title="Matching observations"
              value={loading && !snapshot ? "—" : String(filtered.length)}
              detail={`${items.length} distinct items in this snapshot`}
              icon={<Printer size={18} />}
            />
            <Metric
              title="Prusa models"
              value={String(new Set(filtered.map((i) => i.model)).size)}
              detail="Across the selected sample"
              icon={<Layers3 size={18} />}
            />
            <Metric
              title="Comparable groups"
              value={String(groups.length)}
              detail="Matched model, type & condition"
              icon={<SlidersHorizontal size={18} />}
            />
            <Metric
              title="Shipping recorded"
              value={
                filtered.length
                  ? `${Math.round((knownShipping / filtered.length) * 100)}%`
                  : "—"
              }
              detail={`${knownShipping} of ${filtered.length} have known shipping`}
              icon={<PackageOpen size={18} />}
            />
          </section>
          <section className="panel explorer" id="listings">
            <div className="section-heading">
              <div>
                <h2>
                  Explore the market{" "}
                  <span className="pill">{filtered.length}</span>
                </h2>
                <p>Browse by what it is. Compare by what matters.</p>
              </div>
              <button
                className="button text-button"
                disabled={!filtered.length}
                onClick={download}
              >
                <Download size={15} />
                Export CSV
              </button>
            </div>
            <div className="browse-controls">
              <div className="kind-tabs" aria-label="Quick listing kinds">
                <button
                  aria-pressed={kind === "all"}
                  onClick={() => {
                    setKind("all");
                    setComponent("All components");
                    setPage(1);
                  }}
                >
                  All kinds
                </button>
                {Object.entries(kindNames)
                  .filter(
                    ([key]) =>
                      scope === "all" ||
                      (scope === "parts"
                        ? key === "parts_or_upgrade"
                        : ["printer", "printer_kit", "printer_bundle"].includes(
                            key,
                          )),
                  )
                  .map(([key, name]) => (
                    <button
                      key={key}
                      aria-pressed={kind === key}
                      onClick={() => {
                        setKind(key);
                        setComponent("All components");
                        setPage(1);
                      }}
                    >
                      {name}
                    </button>
                  ))}
              </div>
              <div
                className="view-switch"
                role="group"
                aria-label="Listing view"
              >
                <button
                  aria-label="Card view"
                  aria-pressed={view === "cards"}
                  onClick={() => setView("cards")}
                >
                  <Grid2X2 size={18} />
                </button>
                <button
                  aria-label="Table view"
                  aria-pressed={view === "table"}
                  onClick={() => setView("table")}
                >
                  <List size={19} />
                </button>
              </div>
            </div>
            <div className="search-toolbar">
              <label className="search-input">
                <Search size={18} />
                <span className="visually-hidden">Search listings</span>
                <input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search a model, listing or item ID…"
                />
                {query && (
                  <button
                    className="icon-button"
                    aria-label="Clear search"
                    onClick={() => setQuery("")}
                  >
                    <X size={15} />
                  </button>
                )}
              </label>
              <label className="sort-control">
                <ArrowDownUp size={15} />
                <span className="visually-hidden">Sort listings</span>
                <select
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                  <option value="newest">Most recently observed</option>
                </select>
              </label>
            </div>
            <div className="filters">
              {(scope === "parts" || kind === "parts_or_upgrade") && (
                <Select
                  label="Component group"
                  value={component}
                  onChange={changeFilter(setComponent)}
                  options={componentGroups.map((name) => [name, name])}
                />
              )}

              <Filter size={16} className="filter-symbol" />
              <Select
                label="Model"
                value={model}
                onChange={changeFilter(setModel)}
                options={models.map((v) => [v, v])}
                all="All models"
              />
              <Select
                label="Condition"
                value={condition}
                onChange={changeFilter(setCondition)}
                options={conditions.map((v) => [v, v])}
                all="All conditions"
              />
              <Select
                label="Currency"
                value={currency}
                onChange={changeFilter(setCurrency)}
                options={currencies.map((v) => [v, v])}
              />
              <Select
                label="Price format"
                value={format}
                onChange={changeFilter(setFormat)}
                options={Object.entries(priceNames)}
              />
              <button className="reset-button" onClick={resetFilters}>
                Reset filters
              </button>
            </div>
            <div className="active-taxonomy">
              <span>
                {scope === "parts"
                  ? "Parts & upgrades"
                  : scope === "all"
                    ? "All observations"
                    : "Printers & kits"}
              </span>
              <ChevronRight size={13} />
              <strong>
                {family === "all"
                  ? "All families"
                  : families.find((f) => f.id === family)?.name}
              </strong>
              {model !== "all" && (
                <>
                  <ChevronRight size={13} />
                  <span>{model}</span>
                </>
              )}
              {family !== "all" && (
                <button
                  aria-label="Clear family filter"
                  onClick={() => {
                    setFamily("all");
                    setPage(1);
                  }}
                >
                  <X size={13} />
                </button>
              )}
            </div>
            <div aria-live="polite" className="result-caption">
              {priceNames[format as keyof typeof priceNames]} · {currency} ·{" "}
              {scope === "printers"
                ? "Printers, kits and bundles"
                : scope === "parts"
                  ? "Parts and upgrades only"
                  : "All listing kinds"}
            </div>
            {loading && !snapshot ? (
              <div className="empty-state" role="status">
                <RefreshCw className="spinning" />
                <h3>Opening the market snapshot</h3>
                <p>Preparing listings and comparable price groups.</p>
              </div>
            ) : !visible.length ? (
              <div className="empty-state">
                <Search size={30} />
                <h3>
                  {snapshot
                    ? "No listings match this view"
                    : "Your market workspace is ready"}
                </h3>
                <p>
                  {snapshot
                    ? "Try another model, price format or condition. Parts stay separate from printers."
                    : "Open a local listings.json file or reload the published feed."}
                </p>
                <button
                  className="button secondary"
                  onClick={
                    snapshot ? resetFilters : () => fileRef.current?.click()
                  }
                >
                  {snapshot ? "Reset filters" : "Open snapshot"}
                </button>
              </div>
            ) : view === "cards" ? (
              <div className="listing-grid">
                {visible.map((item) => (
                  <article key={item.id} className="listing-card">
                    <div className="card-classification">
                      <span>
                        {item.category === "parts_or_upgrade"
                          ? componentOf(item.title)
                          : kindNames[item.category]}
                      </span>
                      <span className="condition-tag">{item.condition}</span>
                    </div>
                    <div className="card-machine">
                      <div>
                        <span className="eyebrow">
                          {familyName(item)} / FAMILY
                        </span>
                        <strong>{item.model}</strong>
                        <span className="card-diagram-note">
                          FAMILY ILLUSTRATION
                        </span>
                      </div>
                      <PrinterSketch compact />
                    </div>
                    <div className="card-body">
                      <button
                        className="listing-title"
                        onClick={(event) => {
                          returnFocus.current = event.currentTarget;
                          setSelected(item);
                        }}
                      >
                        {item.title}
                      </button>
                      <div className="card-price">
                        <strong>{money(item.price, item.currency)}</strong>
                        <span>{priceNames[item.priceKind]}</span>
                      </div>
                      <div className="card-shipping">
                        {item.shipping === null
                          ? "Shipping not recorded"
                          : item.shipping === 0
                            ? "Free shipping recorded"
                            : `${money(item.shipping, item.currency)} shipping`}
                      </div>
                      <footer>
                        <span>
                          <Clock3 size={13} />
                          {dateLabel(item.observedAt)}
                        </span>
                        <button
                          className="card-detail"
                          aria-label={`View details: ${item.title}`}
                          onClick={(event) => {
                            returnFocus.current = event.currentTarget;
                            setSelected(item);
                          }}
                        >
                          Details <ArrowUpRight size={17} />
                        </button>
                      </footer>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="table-scroll">
                <table className="listings-table">
                  <thead>
                    <tr>
                      <th>LISTING</th>
                      <th>OBSERVED PRICE</th>
                      <th>CONDITION</th>
                      <th>SHIPPING</th>
                      <th>OBSERVED</th>
                      <th>
                        <span className="visually-hidden">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <button
                            className="listing-title"
                            onClick={(event) => {
                              returnFocus.current = event.currentTarget;
                              setSelected(item);
                            }}
                          >
                            {item.title}
                          </button>
                          <div className="listing-tags">
                            <span>{item.model}</span>
                            <span className={`kind-dot ${item.category}`} />
                            {kindNames[item.category]}
                          </div>
                        </td>
                        <td>
                          <strong className="price">
                            {money(item.price, item.currency)}
                          </strong>
                          <small>{priceNames[item.priceKind]}</small>
                        </td>
                        <td>
                          <span className="condition-tag">
                            {item.condition}
                          </span>
                        </td>
                        <td>
                          {item.shipping === null ? (
                            <span className="unknown">Not recorded</span>
                          ) : item.shipping === 0 ? (
                            <span className="free-shipping">
                              <Check size={13} />
                              Free shipping
                            </span>
                          ) : (
                            money(item.shipping, item.currency)
                          )}
                        </td>
                        <td className="observation-date">
                          {dateLabel(item.observedAt)}
                        </td>
                        <td>
                          <button
                            className="icon-button"
                            aria-label={`View details: ${item.title}`}
                            onClick={(event) => {
                              returnFocus.current = event.currentTarget;
                              setSelected(item);
                            }}
                          >
                            <ArrowUpRight size={19} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <footer className="table-footer">
              <span>
                {filtered.length
                  ? `${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(currentPage * PAGE_SIZE, filtered.length)} of ${filtered.length} observations`
                  : "0 observations"}
              </span>
              <div>
                <button
                  className="icon-button"
                  aria-label="Previous page"
                  disabled={currentPage === 1}
                  onClick={() => setPage(currentPage - 1)}
                >
                  <ChevronLeft size={17} />
                </button>
                <span>
                  Page {currentPage} of {pages}
                </span>
                <button
                  className="icon-button"
                  aria-label="Next page"
                  disabled={currentPage === pages}
                  onClick={() => setPage(currentPage + 1)}
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </footer>
          </section>
          <div className="insight-grid">
            <section className="panel comparison-panel">
              <div className="section-heading">
                <div>
                  <div className="eyebrow">COMPARE LIKE WITH LIKE</div>
                  <h2>Price landscape</h2>
                  <p>Recency-weighted median and full observed range.</p>
                </div>
                <span className="pill">{currency}</span>
              </div>
              {groups.length ? (
                <div className="price-landscape">
                  {groups.slice(0, 6).map((g) => (
                    <div key={g.key} className="landscape-row">
                      <div className="landscape-label">
                        <strong>{g.model}</strong>
                        <span>
                          {g.component ?? kindNames[g.category]} · {g.condition}{" "}
                          · {g.count} {g.count === 1 ? "item" : "items"}
                          {g.historicalOnly &&
                            " · Old or uncertain evidence only"}
                        </span>
                      </div>
                      <div
                        className="range-track"
                        role="img"
                        aria-label={`${g.model}: recency-weighted median ${money(g.median, g.currency)}, range ${money(g.low, g.currency)} to ${money(g.high, g.currency)}, ${priceNames[g.priceKind]}`}
                      >
                        <div
                          className="range-line"
                          style={{
                            left: `${(g.low / groupMaximum) * 90}%`,
                            width: `${((g.high - g.low) / groupMaximum) * 90}%`,
                          }}
                        />
                        <span
                          className="range-point"
                          style={{ left: `${(g.median / groupMaximum) * 90}%` }}
                        />
                      </div>
                      <div className="landscape-price">
                        <strong>{money(g.median, g.currency)}</strong>
                        <small>{priceNames[g.priceKind]} weighted median</small>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="no-groups">
                  Matching observations will appear here.
                </div>
              )}
              <p className="chart-note">
                <span className="legend-line" />
                Observed range <span className="legend-dot" />
                Weighted median{" "}
                <span>
                  Top six groups by recency-weighted sample size. Weight halves
                  every 7 days, down to 0.1%; undated or future observations
                  also receive 0.1%. Groups with no reliable observations within
                  28 days are marked old or uncertain. Ranges retain all
                  observations. Small or old samples are not current market
                  valuations.
                </span>
              </p>
            </section>
            <section className="panel provenance-panel">
              <Database size={25} />
              <h2>Know what you’re looking at.</h2>
              <p>
                Saved listing observations, not confirmed sales or live
                inventory.
              </p>
              <dl>
                <div>
                  <dt>Source</dt>
                  <dd>{snapshot?.route ?? "No capture"}</dd>
                </div>
                <div>
                  <dt>Search coverage</dt>
                  <dd>
                    {snapshot?.pages != null
                      ? `${snapshot.pages} result pages`
                      : "Not recorded"}
                  </dd>
                </div>
                <div>
                  <dt>Import quality</dt>
                  <dd>
                    {snapshot
                      ? `${snapshot.rejected} rejected · ${snapshot.duplicates} duplicates`
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt>Capture exclusions</dt>
                  <dd>{snapshot?.issues.length ?? "—"}</dd>
                </div>
              </dl>
              <details>
                <summary>
                  About this sample <CircleHelp size={14} />
                </summary>
                <p>
                  {snapshot?.queries.length
                    ? `Queries: ${snapshot.queries.join(", ")}. `
                    : "Search queries were not recorded. "}
                  Coverage is bounded. Shipping excludes tax and fees. Kit
                  completeness and title classifications are unverified.
                  {snapshot?.legacy &&
                    " This is a legacy snapshot; some capture dates or conditions may be unknown."}
                </p>
                {!!snapshot?.issues.length && (
                  <ul>
                    {snapshot.issues.map((issue, index) => (
                      <li key={index}>{issue}</li>
                    ))}
                  </ul>
                )}
              </details>
            </section>
          </div>
          <footer className="page-footer">
            <span>
              <Box size={14} />
              prusaindex <span>Independent market research</span>
            </span>
            <span>Built for the next build.</span>
          </footer>
        </main>
      </div>
      <ListingDialog
        listing={selected}
        onReturnFocus={() => returnFocus.current?.focus()}
        isOpen={!!selected}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
function Metric({
  title,
  value,
  detail,
  icon,
}: {
  title: string;
  value: string;
  detail: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="metric">
      <div>
        {title}
        <span>{icon}</span>
      </div>
      <strong>{value}</strong>
      <p>{detail}</p>
    </div>
  );
}
function Select({
  label,
  value,
  onChange,
  options,
  all,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[][];
  all?: string;
}) {
  return (
    <label className="filter-select">
      <span className="visually-hidden">{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {all && <option value="all">{all}</option>}
        {options.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
