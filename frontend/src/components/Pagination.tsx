import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import '../styles/components/Pagination.css';

export interface PaginationProps {
  currentPage: number;
  totalItems: number;
  itemsPerPage?: number;
  onPageChange: (newPage: number) => void;
  siblingCount?: number;
  showInfo?: boolean;
  itemLabel?: string;
  className?: string;
}

const DOTS = '...';

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalItems,
  itemsPerPage = 5,
  onPageChange,
  siblingCount = 1,
  showInfo = true,
  itemLabel = 'registros',
  className = '',
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));

  // Generar rango de páginas con elipsis
  const paginationRange = useMemo(() => {
    const totalPageNumbers = siblingCount * 2 + 5; // 1 + dots + siblings + current + siblings + dots + last

    // Si el número de páginas es menor que los números que queremos mostrar
    if (totalPages <= totalPageNumbers) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const leftSiblingIndex = Math.max(currentPage - siblingCount, 1);
    const rightSiblingIndex = Math.min(currentPage + siblingCount, totalPages);

    const shouldShowLeftDots = leftSiblingIndex > 2;
    const shouldShowRightDots = rightSiblingIndex < totalPages - 1;

    const firstPageIndex = 1;
    const lastPageIndex = totalPages;

    // Caso 1: Solo puntos a la derecha
    if (!shouldShowLeftDots && shouldShowRightDots) {
      const leftItemCount = 3 + 2 * siblingCount;
      const leftRange = Array.from({ length: leftItemCount }, (_, i) => i + 1);
      return [...leftRange, DOTS, totalPages];
    }

    // Caso 2: Solo puntos a la izquierda
    if (shouldShowLeftDots && !shouldShowRightDots) {
      const rightItemCount = 3 + 2 * siblingCount;
      const rightRange = Array.from(
        { length: rightItemCount },
        (_, i) => totalPages - rightItemCount + i + 1
      );
      return [firstPageIndex, DOTS, ...rightRange];
    }

    // Caso 3: Puntos a ambos lados
    if (shouldShowLeftDots && shouldShowRightDots) {
      const middleRange = Array.from(
        { length: rightSiblingIndex - leftSiblingIndex + 1 },
        (_, i) => leftSiblingIndex + i
      );
      return [firstPageIndex, DOTS, ...middleRange, DOTS, lastPageIndex];
    }

    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }, [totalPages, siblingCount, currentPage]);

  if (totalItems === 0) return null;

  const from = (currentPage - 1) * itemsPerPage + 1;
  const to = Math.min(currentPage * itemsPerPage, totalItems);

  const handlePrevious = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
    }
  };

  return (
    <div className={`custom-pagination-container ${className}`}>
      {showInfo && (
        <div className="custom-pagination-info">
          Mostrando <span className="custom-pagination-highlight">{from}</span> -{' '}
          <span className="custom-pagination-highlight">{to}</span> de{' '}
          <span className="custom-pagination-highlight">{totalItems}</span> {itemLabel}
        </div>
      )}

      {totalPages > 1 && (
        <div className="custom-pagination-nav">
          <button
            type="button"
            className="custom-pagination-arrow"
            onClick={handlePrevious}
            disabled={currentPage === 1}
            title="Página anterior"
            aria-label="Página anterior"
          >
            <ChevronLeft size={20} />
          </button>

          <div className="custom-pagination-pages">
            {paginationRange.map((pageNumber, idx) => {
              if (pageNumber === DOTS) {
                return (
                  <span key={`dots-${idx}`} className="custom-pagination-dots">
                    &#8230;
                  </span>
                );
              }

              const isCurrent = pageNumber === currentPage;

              return (
                <button
                  key={`page-${pageNumber}`}
                  type="button"
                  className={`custom-pagination-page-btn ${isCurrent ? 'is-active' : ''}`}
                  onClick={() => onPageChange(pageNumber as number)}
                  title={`Página ${pageNumber}`}
                >
                  {pageNumber}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="custom-pagination-arrow"
            onClick={handleNext}
            disabled={currentPage === totalPages}
            title="Página siguiente"
            aria-label="Página siguiente"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      )}
    </div>
  );
};
