import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Loader2,
  Database,
  Table2,
} from 'lucide-react';
import datasetService from '../../services/datasetService';
import Badge from '../common/Badge';

const ROWS_PER_PAGE = 25;
const rowsResponseCache = new Map();
const MAX_CACHED_ROW_QUERIES = 40;

const setCachedRowsResponse = (key, payload) => {
  if (rowsResponseCache.has(key)) rowsResponseCache.delete(key);
  rowsResponseCache.set(key, payload);
  if (rowsResponseCache.size > MAX_CACHED_ROW_QUERIES) {
    const oldest = rowsResponseCache.keys().next().value;
    rowsResponseCache.delete(oldest);
  }
};

const getPageNumbers = (currentPage, totalPages) => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) pages.push('ellipsis-start');
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < totalPages - 1) pages.push('ellipsis-end');
  pages.push(totalPages);
  return pages;
};

export const FullDatasetTable = ({
  datasetId,
  datasetName,
  totalRowsHint = 0,
  targetColumn = '',
  columnsMeta = [],
  fallbackRows = [],
}) => {
  const [query, setQuery] = useState({
    datasetId,
    page: 1,
    maxRows: 100,
    showAll: false,
    search: '',
    sortBy: '',
    sortOrder: 'asc',
  });
  const [customRowInput, setCustomRowInput] = useState('100');
  const [searchInput, setSearchInput] = useState('');
  const [jumpPage, setJumpPage] = useState('');
  const [retryToken, setRetryToken] = useState(0);

  const [rows, setRows] = useState([]);
  const [headers, setHeaders] = useState([]);
  const [totalRows, setTotalRows] = useState(totalRowsHint);
  const [totalFiltered, setTotalFiltered] = useState(totalRowsHint);
  const [totalLoaded, setTotalLoaded] = useState(Math.min(100, totalRowsHint || 100));
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isFallbackMode, setIsFallbackMode] = useState(false);

  const page = query.datasetId === datasetId ? query.page : 1;
  const maxRows = query.datasetId === datasetId ? query.maxRows : 100;
  const showAll = query.datasetId === datasetId ? query.showAll : false;
  const debouncedSearch = query.datasetId === datasetId ? query.search : '';
  const sortBy = query.datasetId === datasetId ? query.sortBy : '';
  const sortOrder = query.datasetId === datasetId ? query.sortOrder : 'asc';

  // Reset pagination & stale counts atomically when switching datasets
  useEffect(() => {
    setQuery({
      datasetId,
      page: 1,
      maxRows: 100,
      showAll: false,
      search: '',
      sortBy: '',
      sortOrder: 'asc',
    });
    setCustomRowInput('100');
    setSearchInput('');
    setJumpPage('');
    setRows([]);
    setHeaders(columnsMeta.map((c) => c.name));
    setTotalRows(totalRowsHint);
    setTotalFiltered(totalRowsHint);
    setTotalLoaded(Math.min(100, totalRowsHint || 100));
    setTotalPages(Math.max(1, Math.ceil(Math.min(100, totalRowsHint || 100) / ROWS_PER_PAGE)));
    setIsFallbackMode(false);
  }, [datasetId, totalRowsHint]);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery((prev) =>
        prev.datasetId === datasetId && prev.search === searchInput
          ? prev
          : { ...prev, datasetId, search: searchInput, page: 1 }
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, datasetId]);

  // Fetch paginated rows from backend with client cache & AbortController
  useEffect(() => {
    if (!datasetId) return;
    const cacheKey = `${datasetId}|${page}|${maxRows}|${showAll}|${debouncedSearch}|${sortBy}|${sortOrder}`;
    const cached = rowsResponseCache.get(cacheKey);
    if (cached) {
      setRows(Array.isArray(cached.rows) ? cached.rows : []);
      setHeaders(Array.isArray(cached.headers) ? cached.headers : []);
      setTotalRows(cached.total_rows ?? totalRowsHint);
      setTotalFiltered(cached.total_filtered ?? 0);
      setTotalLoaded(cached.total_loaded ?? cached.total_filtered ?? 0);
      setTotalPages(cached.total_pages ?? 1);
      setIsFallbackMode(false);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    const loadRows = async () => {
      setIsLoading(true);
      try {
        const res = await datasetService.getDatasetRows(datasetId, {
          page,
          pageSize: ROWS_PER_PAGE,
          maxRows,
          showAll,
          search: debouncedSearch,
          sortBy,
          sortOrder,
          signal: controller.signal,
        });
        if (cancelled) return;
        setCachedRowsResponse(cacheKey, res);
        setRows(Array.isArray(res.rows) ? res.rows : []);
        setHeaders(Array.isArray(res.headers) ? res.headers : []);
        setTotalRows(res.total_rows ?? totalRowsHint);
        setTotalFiltered(res.total_filtered ?? 0);
        setTotalLoaded(res.total_loaded ?? res.total_filtered ?? 0);
        setTotalPages(res.total_pages ?? 1);
        setIsFallbackMode(false);
      } catch (err) {
        if (cancelled || err?.name === 'CanceledError' || controller.signal.aborted) return;
        // Fallback to preview rows if backend /rows endpoint is unavailable
        const safeFallback = Array.isArray(fallbackRows) ? fallbackRows : [];
        const fallbackCols =
          columnsMeta.length > 0
            ? columnsMeta.map((c) => c.name)
            : safeFallback[0]
              ? Object.keys(safeFallback[0])
              : [];
        setRows(safeFallback.map((r, i) => ({ ...r, __row_index: i + 1 })));
        setHeaders(fallbackCols);
        setTotalRows(totalRowsHint || safeFallback.length);
        setTotalFiltered(totalRowsHint || safeFallback.length);
        setTotalLoaded(safeFallback.length);
        setTotalPages(1);
        setIsFallbackMode(true);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadRows();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [datasetId, page, maxRows, showAll, debouncedSearch, sortBy, sortOrder, retryToken]);

  const colTypeMap = useMemo(() => {
    const map = new Map();
    columnsMeta.forEach((c) => {
      map.set(c.name, (c.type || '').toLowerCase());
    });
    return map;
  }, [columnsMeta]);

  const displayHeaders = useMemo(() => {
    if (headers.length > 0) return headers;
    return columnsMeta.map((c) => c.name);
  }, [headers, columnsMeta]);

  const setPage = (next) => {
    setQuery((prev) => {
      const nextVal = typeof next === 'function' ? next(prev.page) : next;
      return { ...prev, datasetId, page: nextVal };
    });
  };

  const handleSort = (colName) => {
    if (isFallbackMode) return;
    setQuery((prev) => {
      if (prev.sortBy === colName) {
        if (prev.sortOrder === 'asc') {
          return { ...prev, datasetId, page: 1, sortOrder: 'desc' };
        }
        return { ...prev, datasetId, page: 1, sortBy: '', sortOrder: 'asc' };
      }
      return { ...prev, datasetId, page: 1, sortBy: colName, sortOrder: 'asc' };
    });
  };

  const handleJumpSubmit = (e) => {
    e.preventDefault();
    const target = Number(jumpPage);
    if (!Number.isNaN(target) && target >= 1) {
      setPage(Math.min(Math.max(1, Math.floor(target)), totalPages));
    }
    setJumpPage('');
  };

  const handleApplyCustomRows = (e) => {
    e.preventDefault();
    const parsed = Number(customRowInput);
    if (Number.isNaN(parsed) || parsed < 1) return;
    const clamped = Math.min(Math.floor(parsed), 50000);
    setQuery((prev) => ({ ...prev, datasetId, showAll: false, page: 1, maxRows: clamped }));
    setCustomRowInput(String(clamped));
  };

  const handleToggleShowAll = () => {
    if (showAll) {
      setQuery((prev) => ({ ...prev, datasetId, showAll: false, page: 1, maxRows: 100 }));
      setCustomRowInput('100');
    } else {
      setQuery((prev) => ({ ...prev, datasetId, showAll: true, page: 1 }));
      setCustomRowInput(String(totalFiltered || totalRows || totalRowsHint));
    }
  };

  const startRow = totalLoaded === 0 ? 0 : (page - 1) * ROWS_PER_PAGE + 1;
  const endRow = Math.min(page * ROWS_PER_PAGE, totalLoaded);
  const pageNumbers = getPageNumbers(page, totalPages);

  return (
    <div className="neu-card flex flex-col overflow-hidden">
      {/* Top Toolbar */}
      <div className="p-4 border-b border-[#2E3F66] bg-[#10172A]/60 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={`Search across all ${(totalRows || totalRowsHint).toLocaleString()} rows...`}
              className="neu-input w-full pl-9 pr-8 py-2 text-xs"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {isLoading && (
            <div className="inline-flex items-center gap-1.5 text-xs text-purple-400 font-medium shrink-0">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span className="hidden sm:inline">Loading rows...</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5 shrink-0 text-xs">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#10172A] border border-[#334670] text-slate-300">
            <Table2 className="w-3.5 h-3.5 text-purple-400" />
            <span>
              Rows <strong className="text-white font-mono">{startRow.toLocaleString()}–{endRow.toLocaleString()}</strong> of{' '}
              <strong className="text-purple-300 font-mono">{totalLoaded.toLocaleString()}</strong> loaded
              {totalLoaded < totalFiltered && (
                <span className="text-slate-400"> ({totalFiltered.toLocaleString()} total)</span>
              )}
            </span>
          </div>

          <form onSubmit={handleApplyCustomRows} className="flex items-center gap-1.5">
            <span className="text-slate-400 hidden sm:inline">Load rows:</span>
            <input
              type="number"
              min={1}
              max={50000}
              value={customRowInput}
              onChange={(e) => setCustomRowInput(e.target.value)}
              placeholder="100"
              className="neu-input w-20 py-1.5 px-2 text-xs font-mono text-center"
              title="Enter how many rows to load (25 rows shown per page)"
            />
            <button
              type="submit"
              disabled={isLoading || isFallbackMode}
              className="px-2.5 py-1.5 rounded-lg bg-[#10172A] hover:bg-[#18223B] border border-[#374B75] hover:border-purple-500/50 text-slate-200 font-semibold transition-colors disabled:opacity-50"
            >
              Load
            </button>
          </form>

          <button
            type="button"
            disabled={isLoading || isFallbackMode}
            onClick={handleToggleShowAll}
            className={`px-3 py-1.5 rounded-lg border font-semibold transition-all disabled:opacity-50 ${
              showAll
                ? 'bg-purple-600 border-purple-400/60 text-white shadow-sm'
                : 'bg-purple-600/15 hover:bg-purple-600/30 border-purple-500/45 hover:border-purple-400 text-purple-300'
            }`}
            title={showAll ? 'Return to 100 rows per page' : 'Load and display all rows'}
          >
            {showAll
              ? 'Back to 100'
              : `Show All (${(totalFiltered || totalRows || totalRowsHint).toLocaleString()})`}
          </button>
        </div>
      </div>

      {isFallbackMode && (
        <div className="px-4 py-2 bg-amber-500/10 border-b border-amber-500/25 text-[11px] text-amber-300 flex items-center justify-between gap-2">
          <span>
            Backend row query timed out or failed for <strong>{datasetName}</strong>.
          </span>
          <button
            type="button"
            onClick={() => setRetryToken((t) => t + 1)}
            className="px-2.5 py-1 rounded-md bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 font-semibold transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* Scrollable Data Grid with Sticky Header */}
      <div className="overflow-auto max-h-[560px] w-full">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-[#10172A] border-b border-[#2E3F66] text-slate-400 sticky top-0 z-20">
            <tr>
              <th className="py-3 px-3.5 font-mono text-[10px] uppercase tracking-wider text-slate-500 bg-[#10172A] border-r border-[#2E3F66] sticky left-0 z-30 w-14 text-center">
                #
              </th>
              {displayHeaders.map((colName) => {
                const colType = colTypeMap.get(colName) || '';
                const isNum = colType === 'numeric' || colType === 'integer' || colType === 'float';
                const isTarget = targetColumn && colName === targetColumn;
                const isSorted = sortBy === colName;

                return (
                  <th
                    key={colName}
                    onClick={() => handleSort(colName)}
                    className={`py-3 px-4 select-none whitespace-nowrap transition-colors ${
                      !isFallbackMode ? 'cursor-pointer hover:text-white' : ''
                    } ${isTarget ? 'bg-purple-600/10 text-purple-300' : ''}`}
                    title={!isFallbackMode ? `Sort by ${colName}` : colName}
                  >
                    <div className="inline-flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded bg-[#10172A] border border-[#334670] text-[9px] font-mono text-slate-400">
                        {isNum ? '123' : 'Aa'}
                      </span>
                      <span className="font-semibold text-xs">{colName}</span>
                      {isTarget && (
                        <Badge variant="amber" size="xs">
                          Target
                        </Badge>
                      )}
                      {!isFallbackMode && (
                        <span className="text-slate-500 ml-0.5">
                          {isSorted ? (
                            sortOrder === 'asc' ? (
                              <ArrowUp className="w-3.5 h-3.5 text-purple-400" />
                            ) : (
                              <ArrowDown className="w-3.5 h-3.5 text-purple-400" />
                            )
                          ) : (
                            <ArrowUpDown className="w-3 h-3 opacity-40" />
                          )}
                        </span>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#283758] text-slate-200">
            {rows.length > 0 ? (
              rows.map((row, rIdx) => {
                const rowNumber = row.__row_index ?? startRow + rIdx;
                return (
                  <tr
                    key={rowNumber}
                    className="hover:bg-[#18223B]/60 transition-colors"
                  >
                    <td className="py-2.5 px-3.5 font-mono text-[11px] text-slate-500 bg-[#10172A]/80 border-r border-[#2E3F66] sticky left-0 z-10 text-center tabular-nums">
                      {rowNumber.toLocaleString()}
                    </td>
                    {displayHeaders.map((colName) => {
                      const val = row[colName];
                      const isMissing = val === null || val === undefined || val === '';
                      const isTarget = targetColumn && colName === targetColumn;
                      const isNum = typeof val === 'number';

                      return (
                        <td
                          key={colName}
                          className={`py-2.5 px-4 whitespace-nowrap max-w-[240px] truncate ${
                            isTarget ? 'font-bold text-purple-300 bg-purple-500/5' : ''
                          } ${isNum ? 'font-mono tabular-nums' : ''}`}
                          title={isMissing ? 'Missing value' : String(val)}
                        >
                          {isMissing ? (
                            <span className="inline-block px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/25 text-[10px] font-mono text-amber-400">
                              NULL
                            </span>
                          ) : (
                            String(val)
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={displayHeaders.length + 1} className="py-14 px-4 text-center text-slate-400">
                  <div className="flex flex-col items-center gap-2">
                    <Database className="w-8 h-8 text-slate-500" />
                    <p className="font-semibold text-slate-300">
                      {isLoading ? 'Loading dataset rows...' : 'No matching rows found'}
                    </p>
                    {debouncedSearch && !isLoading && (
                      <button
                        type="button"
                        onClick={() => setSearchInput('')}
                        className="text-xs text-purple-400 hover:underline"
                      >
                        Clear search filter
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="p-3.5 border-t border-[#2E3F66] bg-[#10172A]/60 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
        <div>
          Page <strong className="text-white font-mono">{page.toLocaleString()}</strong> of{' '}
          <strong className="text-white font-mono">{totalPages.toLocaleString()}</strong>{' '}
          <span className="text-slate-500">({ROWS_PER_PAGE} rows/page)</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPage(1)}
            disabled={page <= 1 || isLoading}
            className="p-1.5 rounded-lg border border-[#334670] hover:border-purple-500/50 bg-[#10172A] hover:bg-[#18223B] text-slate-300 disabled:opacity-40 transition-colors"
            title="First Page"
          >
            <ChevronsLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1 || isLoading}
            className="p-1.5 rounded-lg border border-[#334670] hover:border-purple-500/50 bg-[#10172A] hover:bg-[#18223B] text-slate-300 disabled:opacity-40 transition-colors"
            title="Previous Page"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          {pageNumbers.map((item, idx) =>
            typeof item === 'string' ? (
              <span key={`${item}-${idx}`} className="px-1.5 text-slate-500">
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                disabled={isLoading}
                onClick={() => setPage(item)}
                className={`min-w-[28px] h-7 px-2 rounded-lg border font-mono text-[11px] font-semibold transition-all ${
                  page === item
                    ? 'bg-purple-600 border-purple-400/60 text-white shadow-sm'
                    : 'bg-[#10172A] border-[#334670] text-slate-300 hover:bg-[#18223B] hover:border-purple-500/50'
                }`}
              >
                {item}
              </button>
            )
          )}

          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages || isLoading}
            className="p-1.5 rounded-lg border border-[#334670] hover:border-purple-500/50 bg-[#10172A] hover:bg-[#18223B] text-slate-300 disabled:opacity-40 transition-colors"
            title="Next Page"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPage(totalPages)}
            disabled={page >= totalPages || isLoading}
            className="p-1.5 rounded-lg border border-[#334670] hover:border-purple-500/50 bg-[#10172A] hover:bg-[#18223B] text-slate-300 disabled:opacity-40 transition-colors"
            title="Last Page"
          >
            <ChevronsRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {totalPages > 1 && (
          <form onSubmit={handleJumpSubmit} className="flex items-center gap-1.5">
            <span>Go to:</span>
            <input
              type="number"
              min={1}
              max={totalPages}
              value={jumpPage}
              onChange={(e) => setJumpPage(e.target.value)}
              placeholder="#"
              className="neu-input w-16 py-1 px-2 text-xs font-mono text-center"
            />
          </form>
        )}
      </div>
    </div>
  );
};

export default FullDatasetTable;
