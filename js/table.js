import { createIcon } from './icons.js';
import { createEmptyState } from './ui.js';
import { clamp, debounce, h, normalizeText } from './utils.js';

function getPageItems(current, total) {
  if (total <= 5) return Array.from({ length: total }, (_, index) => index + 1);
  const wanted = [...new Set([1, total, current - 1, current, current + 1])]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);
  const items = [];
  let previous = 0;
  for (const page of wanted) {
    if (page - previous > 1) items.push('gap');
    items.push(page);
    previous = page;
  }
  return items;
}

function compareValues(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a ?? '').localeCompare(String(b ?? ''), 'en', {
    numeric: true,
    sensitivity: 'base',
  });
}

/**
 * Sortable, filterable and paginated table.
 *
 * columns: [{ key, label, render?, sortValue?, sortable?, initialDirection?, align?, cellClass?, hideLabel? }]
 * filters: [{ key, label, options: [{ value, label }], match? }]
 */
export function createDataTable({
  rows = [],
  columns = [],
  pageSize = 6,
  pageSizeOptions = [6, 10, 15],
  searchable = true,
  searchPlaceholder = 'Search…',
  searchKeys = [],
  searchText = null,
  initialQuery = '',
  filters = [],
  initialSort = null,
  labels = { one: 'result', other: 'results' },
  stackOnMobile = true,
  empty = {},
  toolbarExtra = null,
  onRowClick = null,
  caption = 'Data table',
  id,
} = {}) {
  const cols = columns.map((column) => ({
    align: 'start',
    sortable: false,
    ...column,
    getValue: column.sortValue ?? ((row) => row[column.key]),
    render: column.render ?? ((row) => row[column.key] ?? '—'),
  }));
  const sortableCols = cols.filter((column) => column.sortable);

  const state = {
    rows: [...rows],
    query: String(initialQuery ?? ''),
    filters: Object.fromEntries(filters.map((filter) => [filter.key, filter.options[0]?.value ?? ''])),
    sort: initialSort?.key
      ? { key: initialSort.key, direction: initialSort.direction === 'desc' ? 'desc' : 'asc' }
      : { key: null, direction: 'asc' },
    page: 1,
    pageSize: Math.min(pageSize, pageSizeOptions.at(-1) ?? pageSize),
  };

  /* ---- Toolbar ---- */
  const searchInput = h('input', {
    type: 'text',
    class: 'search-field__input',
    id: id ? `${id}-search` : null,
    value: state.query || null,
    placeholder: searchPlaceholder,
    'aria-label': searchPlaceholder.replace(/…$/, ''),
    autocomplete: 'off',
    spellcheck: 'false',
    enterkeyhint: 'search',
  });
  const clearSearchButton = h(
    'button',
    {
      type: 'button',
      class: 'search-field__clear',
      'aria-label': 'Clear search',
      hidden: true,
      onclick: () => {
        searchInput.value = '';
        state.query = '';
        state.page = 1;
        syncSearchControls();
        render();
        searchInput.focus();
      },
    },
    createIcon('close', 'icon icon--xs'),
  );
  const searchField = searchable
    ? h(
        'div',
        { class: 'search-field search-field--sm' },
        createIcon('search', 'icon search-field__icon'),
        searchInput,
        clearSearchButton,
      )
    : null;

  const filterSelects = filters.map((filter) => {
    const select = h(
      'select',
      {
        class: 'select select--sm',
        'aria-label': filter.label,
        onchange: () => {
          state.filters[filter.key] = select.value;
          state.page = 1;
          render();
        },
      },
      ...filter.options.map((option) => h('option', { value: option.value }, option.label)),
    );
    return select;
  });

  /* ---- Mobile sort control (header is hidden in stacked mode) ---- */
  const mobileSortSelect = h(
    'select',
    {
      class: 'select select--sm',
      'aria-label': 'Sort by',
      onchange: () => {
        const column = cols.find((item) => item.key === mobileSortSelect.value);
        if (!column) return;
        state.sort = { key: column.key, direction: column.initialDirection ?? 'asc' };
        state.page = 1;
        render();
      },
    },
    ...sortableCols.map((column) => h('option', { value: column.key }, column.label)),
  );
  const mobileSortToggle = h(
    'button',
    {
      type: 'button',
      class: 'btn btn--secondary btn--icon btn--sm',
      'aria-label': 'Toggle sort direction',
      onclick: () => {
        state.sort.direction = state.sort.direction === 'asc' ? 'desc' : 'asc';
        state.page = 1;
        render();
      },
    },
    createIcon('arrow-up', 'icon'),
  );
  const mobileSort = stackOnMobile && sortableCols.length
    ? h('div', { class: 'table__mobile-sort' }, mobileSortSelect, mobileSortToggle)
    : null;

  const toolbar =
    searchable || filterSelects.length || mobileSort || toolbarExtra
      ? h(
          'div',
          { class: 'table__toolbar' },
          searchField,
          filterSelects.length || toolbarExtra
            ? h('div', { class: 'table__controls' }, ...filterSelects, toolbarExtra)
            : null,
          mobileSort,
        )
      : null;

  /* ---- Table skeleton ---- */
  const headRow = h('tr');
  const sortButtons = new Map();
  for (const column of cols) {
    const th = h('th', {
      scope: 'col',
      class: `table__th${column.align === 'right' ? ' is-right' : ''}${
        column.align === 'center' ? ' is-center' : ''
      }`,
      dataset: { column: column.key },
    });
    if (column.sortable) {
      th.setAttribute('aria-sort', 'none');
      const button = h(
        'button',
        {
          type: 'button',
          class: 'table__sort',
          onclick: () => {
            if (state.sort.key === column.key) {
              state.sort.direction = state.sort.direction === 'asc' ? 'desc' : 'asc';
            } else {
              state.sort = { key: column.key, direction: column.initialDirection ?? 'asc' };
            }
            state.page = 1;
            render();
          },
        },
        h('span', null, column.label),
        createIcon('sort', 'icon table__sort-icon'),
      );
      sortButtons.set(column.key, button);
      th.append(button);
    } else {
      th.textContent = column.label;
    }
    headRow.append(th);
  }
  const thead = h('thead', { class: 'table__head' }, headRow);
  const tbody = h('tbody');
  const table = h(
    'table',
    { class: `table${stackOnMobile ? ' table--stack' : ''}`, id },
    h('caption', { class: 'sr-only' }, caption),
    thead,
    tbody,
  );
  const scroll = h('div', { class: 'table__scroll' }, table);
  const emptyHost = h('div', { class: 'table__empty', hidden: true });

  /* ---- Footer ---- */
  const summary = h('p', { class: 'table__summary', role: 'status' });
  const pageSizeSelect = h(
    'select',
    {
      class: 'select select--sm table__page-size',
      'aria-label': 'Rows per page',
      onchange: () => {
        state.pageSize = Number(pageSizeSelect.value) || state.pageSize;
        state.page = 1;
        render();
      },
    },
    ...pageSizeOptions.map((size) => h('option', { value: String(size) }, `${size} / page`)),
  );
  if (pageSizeOptions.includes(state.pageSize)) pageSizeSelect.value = String(state.pageSize);

  const prevButton = h(
    'button',
    {
      type: 'button',
      class: 'table__page-btn',
      'aria-label': 'Previous page',
      onclick: () => goToPage(state.page - 1),
    },
    createIcon('chevron-left', 'icon'),
  );
  const nextButton = h(
    'button',
    {
      type: 'button',
      class: 'table__page-btn',
      'aria-label': 'Next page',
      onclick: () => goToPage(state.page + 1),
    },
    createIcon('chevron-right', 'icon'),
  );
  const pagesHost = h('div', { class: 'table__pages' });
  const footer = h(
    'div',
    { class: 'table__footer' },
    summary,
    h('div', { class: 'table__pager' }, pageSizeSelect, prevButton, pagesHost, nextButton),
  );

  const element = h('div', { class: 'data-table' }, toolbar, scroll, emptyHost, footer);

  /* ---- Behaviour ---- */
  function syncSearchControls() {
    clearSearchButton.hidden = state.query.length === 0;
  }

  function hasActiveFilters() {
    return state.query.trim() !== '' || Object.values(state.filters).some((value) => value !== '');
  }

  function clearAllFilters() {
    state.query = '';
    searchInput.value = '';
    for (const filter of filters) {
      state.filters[filter.key] = filter.options[0]?.value ?? '';
    }
    filterSelects.forEach((select) => {
      select.value = select.options[0]?.value ?? '';
    });
    state.page = 1;
    syncSearchControls();
    render();
  }

  function rowMatches(row) {
    const query = normalizeText(state.query);
    if (query) {
      const haystack = normalizeText(
        searchText ? searchText(row) : searchKeys.map((key) => row[key] ?? '').join(' '),
      );
      if (!haystack.includes(query)) return false;
    }
    for (const filter of filters) {
      const value = state.filters[filter.key];
      if (value === '' || value === undefined) continue;
      const matches = filter.match
        ? filter.match(row, value)
        : String(row[filter.key] ?? '') === value;
      if (!matches) return false;
    }
    return true;
  }

  function getVisibleRows() {
    const filtered = state.rows.filter(rowMatches);
    const { key, direction } = state.sort;
    if (!key) return filtered;
    const column = cols.find((item) => item.key === key);
    if (!column) return filtered;
    const factor = direction === 'desc' ? -1 : 1;
    return filtered
      .map((row, index) => ({ row, index, value: column.getValue(row) }))
      .sort((a, b) => compareValues(a.value, b.value) * factor || a.index - b.index)
      .map((item) => item.row);
  }

  function renderRow(row) {
    const tr = h('tr', { class: 'table__row', dataset: { id: row.id ?? '' } });
    for (const column of cols) {
      const td = h('td', {
        class: `table__cell${column.align === 'right' ? ' is-right' : ''}${
          column.align === 'center' ? ' is-center' : ''
        }${column.cellClass ? ` ${column.cellClass}` : ''}`,
        dataset: { label: column.hideLabel ? '' : column.label },
      });
      const content = column.render(row);
      if (content instanceof Node) td.append(content);
      else td.textContent = content ?? '—';
      tr.append(td);
    }
    if (onRowClick) {
      tr.classList.add('is-clickable');
      tr.addEventListener('click', (event) => {
        if (event.target.closest('button, a, input, select, label')) return;
        onRowClick(row);
      });
    }
    return tr;
  }

  function renderSortState() {
    for (const [key, button] of sortButtons) {
      const th = button.closest('th');
      const active = state.sort.key === key;
      th.setAttribute('aria-sort', active ? (state.sort.direction === 'desc' ? 'descending' : 'ascending') : 'none');
      button.dataset.direction = active ? state.sort.direction : 'none';
      button
        .querySelector('use')
        ?.setAttribute(
          'href',
          active
            ? state.sort.direction === 'asc'
              ? '#icon-arrow-up'
              : '#icon-arrow-down'
            : '#icon-sort',
        );
    }
    if (mobileSort) {
      if (state.sort.key) mobileSortSelect.value = state.sort.key;
      const icon = mobileSortToggle.querySelector('use');
      icon?.setAttribute('href', state.sort.direction === 'asc' ? '#icon-arrow-up' : '#icon-arrow-down');
      mobileSortToggle.setAttribute(
        'aria-label',
        `Sort direction: ${state.sort.direction === 'asc' ? 'ascending' : 'descending'}. Toggle sort direction`,
      );
    }
  }

  function renderPager(total, totalPages) {
    prevButton.disabled = state.page <= 1;
    nextButton.disabled = state.page >= totalPages;

    const items = getPageItems(state.page, totalPages);
    pagesHost.replaceChildren(
      ...items.map((item) => {
        if (item === 'gap') {
          return h('span', { class: 'table__page-gap', 'aria-hidden': 'true' }, '…');
        }
        const isCurrent = item === state.page;
        return h(
          'button',
          {
            type: 'button',
            class: 'table__page-btn',
            'aria-label': `Page ${item}`,
            'aria-current': isCurrent ? 'page' : null,
            onclick: () => goToPage(item),
          },
          String(item),
        );
      }),
    );

    return { total, totalPages };
  }

  function render() {
    const visible = getVisibleRows();
    const total = visible.length;
    const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
    state.page = clamp(state.page, 1, totalPages);
    const start = (state.page - 1) * state.pageSize;
    const pageRows = visible.slice(start, start + state.pageSize);

    tbody.replaceChildren(...pageRows.map(renderRow));
    renderSortState();

    const isEmpty = total === 0;
    scroll.hidden = isEmpty;
    footer.hidden = isEmpty;
    emptyHost.hidden = !isEmpty;
    if (isEmpty) {
      emptyHost.replaceChildren(
        createEmptyState({
          icon: empty.icon ?? 'search',
          title: hasActiveFilters() ? empty.title ?? 'No matches found' : empty.title ?? 'Nothing here yet',
          message: hasActiveFilters()
            ? empty.message ?? 'Try a different search term or clear the active filters.'
            : empty.message,
          action: hasActiveFilters()
            ? h(
                'button',
                { type: 'button', class: 'btn btn--secondary btn--sm', onclick: clearAllFilters },
                createIcon('reset', 'icon'),
                'Clear search and filters',
              )
            : null,
        }),
      );
    } else {
      const from = start + 1;
      const to = start + pageRows.length;
      const label = total === 1 ? labels.one : labels.other;
      summary.textContent = `Showing ${from}–${to} of ${total} ${label}`;
      renderPager(total, totalPages);
    }
  }

  function goToPage(page) {
    const visibleCount = getVisibleRows().length;
    const totalPages = Math.max(1, Math.ceil(visibleCount / state.pageSize));
    const next = clamp(page, 1, totalPages);
    if (next === state.page) return;
    state.page = next;
    render();
    const top = element.getBoundingClientRect().top;
    if (top < 0) scroll.scrollIntoView({ block: 'nearest' });
  }

  const applySearch = debounce(() => {
    state.query = searchInput.value;
    state.page = 1;
    syncSearchControls();
    render();
  }, 110);

  if (searchable) {
    searchInput.addEventListener('input', applySearch);
    searchInput.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && searchInput.value) {
        event.stopPropagation();
        searchInput.value = '';
        state.query = '';
        state.page = 1;
        syncSearchControls();
        render();
      }
    });
  }

  syncSearchControls();
  render();

  return {
    element,
    setRows(nextRows) {
      state.rows = [...nextRows];
      state.page = 1;
      render();
    },
    clearFilters: clearAllFilters,
    getVisibleRows,
    destroy() {
      // Pending debounced searches only touch detached nodes, so nothing to release.
    },
  };
}
