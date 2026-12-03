// Catalog with available counts (contract F-02 section 5). F-04 (4.4, F04-D5): each item type name
// links to its detail, and a Borrower's Request opens the new request form with that item type.
// F-12 (3.1, 4.2): a filter bar (search, category, available only) kept in the URL; with a filter the
// page shows GET /api/item-types grouped by category, without one the Sprint 1 view.
import { useCallback, useEffect, useId, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { fetchCategories, fetchItemTypes, type CatalogItemType, type ItemTypeFilters } from "../api/catalog";
import { useLoad } from "../api/useLoad";
import { useAuth } from "../auth/AuthProvider";
import { AsyncState } from "../components/AsyncState";
import { PageHeader } from "../components/PageHeader";

/** F12-D6: the search box waits this long after the last key press. */
const SEARCH_DELAY_MS = 300;

/** The filters in the URL; a value the API would reject is ignored (F12-D8). */
function filtersFrom(params: URLSearchParams): ItemTypeFilters {
  const q = params.get("q")?.trim() ?? "";
  const category = params.get("category") ?? "";
  return {
    search: q.length >= 1 && q.length <= 100 ? q : undefined,
    categoryId: /^[1-9]\d{0,9}$/.test(category) && Number(category) <= 2_147_483_647 ? Number(category) : undefined,
    available: params.get("available") === "1" ? true : undefined,
  };
}

/** `q`, `category`, `available=1` in that order (4.2). */
function paramsFrom(filters: ItemTypeFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.search) params.set("q", filters.search);
  if (filters.categoryId !== undefined) params.set("category", String(filters.categoryId));
  if (filters.available) params.set("available", "1");
  return params;
}

const isFiltered = (f: ItemTypeFilters) => f.search !== undefined || f.categoryId !== undefined || f.available !== undefined;

export function CatalogPage() {
  const { user } = useAuth();
  const isBorrower = user?.role === "BORROWER";
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const filters = filtersFrom(params);
  const filtered = isFiltered(filters);
  const { search, categoryId, available } = filters;

  // The Sprint 1 view, and the category names of the select.
  const catalog = useLoad(fetchCategories);
  const loadFiltered = useCallback(
    () => (filtered ? fetchItemTypes({ search, categoryId, available }) : Promise.resolve(undefined)),
    [filtered, search, categoryId, available],
  );
  const results = useLoad(loadFiltered);

  // The search box shows what is typed; the URL (and the call) follows 300 ms later.
  const [text, setText] = useState(search ?? "");
  useEffect(() => {
    const wanted = text.trim() || undefined;
    if (wanted === search) return;
    const timer = setTimeout(() => setParams(paramsFrom({ ...filters, search: wanted }), { replace: true }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
    // A category or "Available only" change restarts the effect, so a pending timer never writes
    // the filters of an older render back into the URL. update() writes the typed text at once, so
    // after such a change `wanted === search` and no timer is left.
  }, [text, search, categoryId, available]);
  // The URL changed from outside (back button, nav link): the box follows it.
  useEffect(() => {
    setText((current) => (current.trim() === (search ?? "") ? current : (search ?? "")));
  }, [search]);

  const update = (change: ItemTypeFilters) => setParams(paramsFrom({ ...filters, search: text.trim() || undefined, ...change }));
  const clear = () => {
    setText("");
    setParams(new URLSearchParams());
  };

  const searchId = useId();
  const categoryIdField = useId();
  const availableId = useId();
  const categories = catalog.data ?? [];

  const row = (itemType: CatalogItemType) => {
    const none = itemType.availableCount === 0;
    return (
      <li key={itemType.id} className="kh-row kh-catalog-row">
        <span className="kh-item-name">
          <Link to={`/catalog/item-types/${itemType.id}`}>{itemType.name}</Link>
          {itemType.isKit && <span className="badge kh-kit ms-2">Kit</span>}
        </span>
        <span className={`kh-available${none ? " text-body-secondary" : ""}`}>
          {none ? "None available" : `${itemType.availableCount} available`}
        </span>
        {isBorrower && (
          <button
            type="button"
            className="btn btn-primary btn-sm px-3"
            aria-label={`Request ${itemType.name}`}
            disabled={none}
            onClick={() => navigate(`/requests/new?itemTypeId=${itemType.id}`)}
          >
            Request
          </button>
        )}
      </li>
    );
  };

  const section = (id: number, name: string, body: ReactNode) => (
    <section key={id} className="kh-category" aria-labelledby={`category-${id}`}>
      <h2 id={`category-${id}`} className="kh-section-title">
        {name}
      </h2>
      {body}
    </section>
  );

  // Filtered results grouped by category, in the API order (F12-D4).
  const groups: { id: number; name: string; items: CatalogItemType[] }[] = [];
  for (const t of results.data ?? []) {
    const last = groups.at(-1);
    if (last && last.id === t.category.id) last.items.push(t);
    else groups.push({ id: t.category.id, name: t.category.name, items: [t] });
  }

  const clearButton = (
    <button type="button" className="btn btn-outline-secondary btn-sm" onClick={clear}>
      Clear filters
    </button>
  );

  return (
    <main className="container kh-main">
      <PageHeader>Catalog</PageHeader>
      <form role="search" className="kh-filters" onSubmit={(e) => e.preventDefault()}>
        <div className="kh-filter-search">
          <label htmlFor={searchId} className="form-label">
            Search item types
          </label>
          <input
            id={searchId}
            type="search"
            className="form-control"
            placeholder="Name, for example Arduino"
            maxLength={100}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor={categoryIdField} className="form-label">
            Category
          </label>
          <select
            id={categoryIdField}
            className="form-select"
            value={categoryId === undefined ? "" : String(categoryId)}
            onChange={(e) => update({ categoryId: e.target.value ? Number(e.target.value) : undefined })}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            {/* A category from the URL that is not in the list (for example a deleted one) stays selectable. */}
            {categoryId !== undefined && catalog.data && !categories.some((c) => c.id === categoryId) && (
              <option value={categoryId}>Category {categoryId}</option>
            )}
          </select>
        </div>
        <div className="form-check kh-filter-available">
          <input
            id={availableId}
            type="checkbox"
            className="form-check-input"
            checked={available === true}
            onChange={(e) => update({ available: e.target.checked || undefined })}
          />
          <label htmlFor={availableId} className="form-check-label">
            Available only
          </label>
        </div>
      </form>

      {filtered ? (
        <>
          <AsyncState
            // Also while new filters load, so the previous result is never shown under them.
            loading={results.loading}
            error={results.error}
            onRetry={results.reload}
            isEmpty={groups.length === 0}
            empty={
              <div className="d-flex flex-wrap align-items-center gap-3">
                No item types match these filters. {clearButton}
              </div>
            }
          >
            {groups.map((g) => section(g.id, g.name, <ul className="kh-panel kh-rows">{g.items.map(row)}</ul>))}
          </AsyncState>
          {results.error && <div className="mb-3">{clearButton}</div>}
        </>
      ) : (
        <AsyncState
          loading={catalog.loading && !catalog.data}
          error={catalog.error}
          onRetry={catalog.reload}
          isEmpty={categories.length === 0}
          empty="The catalog is empty."
        >
          {categories.map((category) =>
            section(
              category.id,
              category.name,
              category.itemTypes.length === 0 ? (
                <p className="kh-panel kh-empty text-body-secondary mb-0">No item types in this category yet.</p>
              ) : (
                <ul className="kh-panel kh-rows">{category.itemTypes.map(row)}</ul>
              ),
            ),
          )}
        </AsyncState>
      )}
    </main>
  );
}
