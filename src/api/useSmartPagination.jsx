import React, {useMemo} from 'react';

export const useSmartPagination = (totalItems, itemsPerPage, currentPage, maxPagesToShow) => {
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  const pageNumbers = useMemo(() => {
    if (totalPages <= 1) return [];

    const pages = [];
    const half = Math.floor(maxPagesToShow / 2);

    // 1. Calculate ideal window start/end based on current page
    let startPage = currentPage - half;
    let endPage = currentPage + half;

    // 2. Define the bounds for middle pages (2 to totalPages - 1)
    const boundaryStart = 2;
    const boundaryEnd = totalPages - 1;

    // 3. Shift the window if it hits a boundary
    if (startPage < boundaryStart) {
        // Shift range right if it overflows left
        endPage += (boundaryStart - startPage);
        startPage = boundaryStart;
    }
    if (endPage > boundaryEnd) {
        // Shift range left if it overflows right
        startPage -= (endPage - boundaryEnd);
        endPage = boundaryEnd;
    }
    
    // Final clamping to ensure we don't go past 2 or totalPages - 1
    startPage = Math.max(boundaryStart, startPage);
    endPage = Math.min(boundaryEnd, endPage);


    // 4. Start building the initial array (which may contain duplicates/excess ellipses)
    pages.push(1); // Always include the first page

    // Add leading ellipsis
    if (startPage > boundaryStart) {
        pages.push('...');
    }

    // Add the core page numbers
    for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
    }

    // Add trailing ellipsis
    if (endPage < boundaryEnd) {
        pages.push('..'); 
    }

    // Always include the last page
    if (totalPages > 1) {
        pages.push(totalPages);
    }
    
    // 5. Final de-duplication and ellipsis cleanup (The fix)
    const uniquePages = [];
    const seenNumbers = new Set();
    let lastWasEllipsis = false;

    pages.forEach(p => {
        if (typeof p === 'number') {
            if (!seenNumbers.has(p)) {
                // Only push the number if we haven't seen it (prevents duplicates like [1, 1])
                uniquePages.push(p);
                seenNumbers.add(p);
                lastWasEllipsis = false;
            }
        } else if (typeof p === 'string' && !lastWasEllipsis) {
            // Only push an ellipsis if the last element was NOT already an ellipsis
            uniquePages.push('...');
            lastWasEllipsis = true;
        }
    });

    return uniquePages;

  }, [totalItems, itemsPerPage, currentPage, maxPagesToShow]);

  return { totalPages, pageNumbers };
};