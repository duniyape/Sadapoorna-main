import React from 'react';
const Pagination = ({ totalItems, itemsPerPage, currentPage, totalPages, pageNumbers, onPageChange }) => {
  // Enhanced common classes for better visual polish
  const commonClasses = "min-w-[40px] px-3 py-2 text-sm font-medium transition-all duration-300 border border-gray-200 focus:outline-none focus:ring-4 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed";

  const renderPageButton = (page, index) => {
    // Handle ellipsis cases
    if (typeof page === 'string') {
      return (
        <span key={page + index} className="px-4 py-2 text-sm text-gray-400 font-medium select-none">
          {page}
        </span>
      );
    }

    const isActive = page === currentPage;
    // Enhanced active/inactive styles
    const buttonClasses = isActive
      ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-500/30 hover:bg-indigo-700 focus:ring-indigo-500"
      : "bg-white text-gray-700 hover:bg-gray-50 border-gray-300 focus:ring-indigo-200";

    // Adjust the border style for elements in the middle of the segmented control
    const borderClass = (index > 0 && typeof pageNumbers[index - 1] === 'number') ? 'border-l-0' : '';


    return (
      <button
        key={page}
        onClick={() => onPageChange(page)}
        className={`${commonClasses} ${buttonClasses} ${index === 0 ? 'rounded-l-xl' : borderClass} ${index === pageNumbers.length - 1 ? 'rounded-r-xl' : ''}`}
        aria-current={isActive ? 'page' : undefined}
        aria-label={`Go to page ${page}`}
      >
        {page}
      </button>
    );
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between mt-12 p-6 bg-white rounded-2xl shadow-xl border border-gray-100">
      <div className="text-sm text-gray-600 mb-4 sm:mb-0">
        Showing{' '}
        <span className="font-bold text-gray-900">
          {(currentPage - 1) * itemsPerPage + 1}
        </span>{' '}
        to{' '}
        <span className="font-bold text-gray-900">
          {Math.min(currentPage * itemsPerPage, totalItems)}
        </span>{' '}
        of{' '}
        <span className="font-bold text-indigo-600">{totalItems}</span> results
      </div>
      <nav className="relative z-0 inline-flex rounded-xl shadow-lg" aria-label="Pagination">
        {/* Previous Button */}
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className={`${commonClasses} rounded-l-xl bg-white text-gray-500 hover:bg-indigo-50 hover:text-indigo-600 border-r focus:ring-indigo-200`}
          aria-label="Previous Page"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
        </button>

        {/* Page Number Buttons */}
        <div className="flex">
            {pageNumbers.map((page, index) => renderPageButton(page, index))}
        </div>

        {/* Next Button */}
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className={`${commonClasses} rounded-r-xl bg-white text-gray-500 hover:bg-indigo-50 hover:text-indigo-600 border-l focus:ring-indigo-200`}
          aria-label="Next Page"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
        </button>
      </nav>
    </div>
  );
};

export default Pagination;