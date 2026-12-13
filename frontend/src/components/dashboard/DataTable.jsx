import { memo, useCallback, useState } from "react";
import Pagination from "../ui/Pagination";
import { useSortableData } from "../../hooks/useSortableData";

/*
 * Sortable, paginated table.
 *   columns: [{ key, label, render?(row), sortValue?(row), sortable?, align?, defaultDirection? }]
 * Click a header to sort by it; click again to reverse. aria-sort tells
 * screen readers which column is sorted and in which direction.
 */
function DataTable({ columns, rows, rowKey = "id", pageSize = 8, initialSort = null, caption, emptyText = "Nothing to show." }) {
  const getValue = useCallback((row, key) => {
    const column = columns.find(c => c.key === key);
    return column && column.sortValue ? column.sortValue(row) : row[key];
  }, [columns]);

  const { sorted, sort, requestSort } = useSortableData(rows, initialSort, getValue);
  // Derived state: a new `rows` array (a filter changed) means "back to page 1",
  // without an extra render from a useEffect.
  const [paging, setPaging] = useState({ rows, page: 1 });
  const page = paging.rows === rows ? paging.page : 1;
  const setPage = p => setPaging({ rows, page: p });

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);            // e.g. a filter left fewer pages
  const visible = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  function ariaSort(column) {
    if (!sort || sort.key !== column.key) return "none";
    return sort.direction === "asc" ? "ascending" : "descending";
  }

  return (
    <div className="table-card">
      <div className="table-scroll">
        <table className="data-table">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr>
              {columns.map(column => (
                <th key={column.key} scope="col" aria-sort={column.sortable === false ? undefined : ariaSort(column)}
                    className={column.align === "right" ? "num" : undefined}>
                  {column.sortable === false ? column.label : (
                    <button type="button" className="sort-btn"
                            onClick={() => { requestSort(column.key, column.defaultDirection); setPage(1); }}>
                      {column.label}
                      <span className="sort-arrow" aria-hidden="true">
                        {sort && sort.key === column.key ? (sort.direction === "asc" ? "▲" : "▼") : "↕"}
                      </span>
                    </button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr><td colSpan={columns.length} className="table-empty">{emptyText}</td></tr>
            )}
            {visible.map(row => (
              <tr key={row[rowKey]}>
                {columns.map(column => (
                  <td key={column.key} className={column.align === "right" ? "num" : undefined}>
                    {column.render ? column.render(row) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="table-foot">
        <span className="result-meta">
          {sorted.length === 0 ? "0 rows" : `Rows ${(safePage - 1) * pageSize + 1}–${Math.min(safePage * pageSize, sorted.length)} of ${sorted.length}`}
        </span>
        <Pagination page={safePage} totalPages={totalPages} onChange={setPage} />
      </div>
    </div>
  );
}

export default memo(DataTable);
