import React, { useState } from 'react';
import { Search, Download, FileSpreadsheet, FileText, ChevronDown, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
} from "@tanstack/react-table"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"

export function DataTable({
  columns,
  data,
  searchKey, // Kept for backwards compatibility but not strictly used for single column anymore
  searchPlaceholder = "Search...",
  exportFileName = "export_data"
}) {
  const [sorting, setSorting] = useState([])
  const [columnFilters, setColumnFilters] = useState([])
  const [globalFilter, setGlobalFilter] = useState("")
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 25,
  })

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    onColumnFiltersChange: setColumnFilters,
    getFilteredRowModel: getFilteredRowModel(),
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    autoResetPageIndex: false,
    state: {
      sorting,
      columnFilters,
      globalFilter,
      pagination,
    },
  })

  const pageIndex = table.getState().pagination.pageIndex;
  const pageSize = table.getState().pagination.pageSize;
  const pageCount = table.getPageCount();
  const pageNumbers = getVisiblePageNumbers(pageIndex, pageCount);
  const filteredCount = table.getFilteredRowModel().rows.length;
  const from = filteredCount === 0 ? 0 : pageIndex * pageSize + 1;
  const to = Math.min((pageIndex + 1) * pageSize, filteredCount);

  const getExportData = () => {
    const exportableColumns = columns.filter(c => typeof c.header === 'string' && c.accessorKey);
    const headers = exportableColumns.map(c => c.header);
    const rows = table.getFilteredRowModel().rows.map(row => {
      return exportableColumns.map(c => row.original[c.accessorKey] ?? '-');
    });
    return { headers, rows };
  };

  const handleExportExcel = () => {
    const { headers, rows } = getExportData();
    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data");
    XLSX.writeFile(workbook, `${exportFileName}-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const handleExportPDF = () => {
    const { headers, rows } = getExportData();
    const doc = new jsPDF('landscape');
    
    autoTable(doc, {
      head: [headers],
      body: rows,
      theme: 'grid',
      styles: { fontSize: 8 },
      headStyles: { fillColor: [11, 15, 20] },
      margin: { top: 15 },
    });
    
    doc.save(`${exportFileName}-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  return (
    <div className="space-y-4 p-5">
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#888888]" />
          <Input
            placeholder={searchPlaceholder}
            value={(globalFilter ?? "")}
            onChange={(event) => setGlobalFilter(event.target.value)}
            className="w-full bg-[#0b0f14] border-[#1f2937] text-white pl-10 h-12 rounded-xl focus-visible:ring-[#1f2937] focus-visible:border-[#39ff14]/50"
            autoComplete="off"
            data-lpignore="true"
            data-1p-ignore="true"
            autoCorrect="off"
            spellCheck="false"
          />
        </div>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              className="h-12 px-4 bg-transparent border-[#1f2937] text-[#888888] hover:text-[#39ff14] hover:bg-[#39ff14]/10 hover:border-[#39ff14]/50 transition-all font-mono text-xs tracking-widest uppercase"
            >
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48 bg-[#0b0f14] border-[#1f2937] text-white">
            <DropdownMenuItem onClick={handleExportExcel} className="cursor-pointer hover:bg-[#1f2937] focus:bg-[#1f2937] text-white">
              <FileSpreadsheet className="w-4 h-4 mr-2 text-green-400" />
              Export ke Excel
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleExportPDF} className="cursor-pointer hover:bg-[#1f2937] focus:bg-[#1f2937] text-white">
              <FileText className="w-4 h-4 mr-2 text-red-400" />
              Export ke PDF
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="rounded-xl border border-[#1f2937]/70 bg-[#0b0f14]/60 shadow-[inset_0_0_24px_rgba(0,0,0,0.35)]">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="border-border/50 hover:bg-transparent">
                {headerGroup.headers.map((header) => {
                  const sortState = header.column.getIsSorted();
                  return (
                    <TableHead key={header.id} className="text-muted-foreground">
                      {header.isPlaceholder
                        ? null
                        : header.column.getCanSort() ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={header.column.getToggleSortingHandler()}
                              className="h-8 px-2 -ml-2 font-semibold text-muted-foreground hover:text-white hover:bg-white/5"
                            >
                              {flexRender(header.column.columnDef.header, header.getContext())}
                              {sortState === "asc" ? (
                                <ArrowUp className="w-3.5 h-3.5 text-[#39ff14]" />
                              ) : sortState === "desc" ? (
                                <ArrowDown className="w-3.5 h-3.5 text-[#ff073a]" />
                              ) : (
                                <ArrowUpDown className="w-3.5 h-3.5 text-[#888888]" />
                              )}
                            </Button>
                          ) : (
                            flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )
                          )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  className="border-border/50 hover:bg-white/5 transition-colors"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex flex-col gap-3 pt-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="text-xs font-mono text-[#888888]">
            Menampilkan <span className="text-white">{from}-{to}</span> dari <span className="text-white">{filteredCount}</span> data
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-9 border-[#1f2937] bg-transparent font-mono text-xs text-[#c2c2c2] hover:bg-white/5"
              >
                {pageSize} / halaman
                <ChevronDown className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44 bg-[#0b0f14] border-[#1f2937] text-white">
              {[5, 25, 50, 100, 500].map((size) => (
                <DropdownMenuItem
                  key={size}
                  onClick={() => table.setPageSize(size)}
                  className="cursor-pointer hover:bg-[#1f2937] focus:bg-[#1f2937]"
                >
                  Tampilkan {size} data
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <Pagination className="justify-end">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                className="border-[#1f2937] bg-transparent text-[#c2c2c2] hover:bg-white/5"
              />
            </PaginationItem>
            {pageNumbers.map((item, idx) => (
              <PaginationItem key={`${item}-${idx}`}>
                {item === "ellipsis" ? (
                  <PaginationEllipsis className="text-[#888888]" />
                ) : (
                  <PaginationLink
                    isActive={item === pageIndex + 1}
                    onClick={() => table.setPageIndex(item - 1)}
                    className={
                      item === pageIndex + 1
                        ? "border-[#2a3443] bg-[#111827] text-white shadow-[0_0_16px_rgba(17,24,39,0.65)]"
                        : "text-[#c2c2c2] hover:bg-white/5"
                    }
                  >
                    {item}
                  </PaginationLink>
                )}
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                className="border-[#1f2937] bg-transparent text-[#c2c2c2] hover:bg-white/5"
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    </div>
  )
}

function getVisiblePageNumbers(currentPageIndex, totalPages) {
  if (totalPages <= 1) return [1];
  const currentPage = currentPageIndex + 1;
  const pages = [];

  pages.push(1);

  if (currentPage > 3) {
    pages.push("ellipsis");
  }

  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  for (let i = start; i <= end; i += 1) {
    pages.push(i);
  }

  if (currentPage < totalPages - 2) {
    pages.push("ellipsis");
  }

  if (totalPages > 1) {
    pages.push(totalPages);
  }

  return pages;
}
