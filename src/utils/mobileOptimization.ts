// Mobile optimization utilities

// Check if device is mobile
export const isMobile = (): boolean => {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768;
};

// Check if device is tablet
export const isTablet = (): boolean => {
  if (typeof window === 'undefined') return false;
  return window.innerWidth >= 768 && window.innerWidth < 1024;
};

// Check if device is desktop
export const isDesktop = (): boolean => {
  if (typeof window === 'undefined') return false;
  return window.innerWidth >= 1024;
};

// Get device type
export const getDeviceType = (): 'mobile' | 'tablet' | 'desktop' => {
  if (isMobile()) return 'mobile';
  if (isTablet()) return 'tablet';
  return 'desktop';
};

// Touch event detection
export const isTouchDevice = (): boolean => {
  if (typeof window === 'undefined') return false;
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
};

// Prevent zoom on input focus (iOS)
export const preventZoomOnFocus = (): void => {
  if (typeof window === 'undefined') return;
  
  const viewport = document.querySelector('meta[name=viewport]');
  if (viewport) {
    viewport.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
  }
};

// Restore zoom capability
export const restoreZoom = (): void => {
  if (typeof window === 'undefined') return;
  
  const viewport = document.querySelector('meta[name=viewport]');
  if (viewport) {
    viewport.setAttribute('content', 'width=device-width, initial-scale=1.0');
  }
};

// Mobile-specific scroll handling
export const smoothScrollTo = (element: HTMLElement, offset: number = 0): void => {
  if (typeof window === 'undefined') return;
  
  const elementPosition = element.getBoundingClientRect().top;
  const offsetPosition = elementPosition + window.pageYOffset - offset;
  
  window.scrollTo({
    top: offsetPosition,
    behavior: 'smooth'
  });
};

// Mobile keyboard handling
export const handleMobileKeyboard = (): void => {
  if (typeof window === 'undefined') return;
  
  let initialViewportHeight = window.innerHeight;
  
  const handleResize = () => {
    const currentHeight = window.innerHeight;
    const heightDifference = initialViewportHeight - currentHeight;
    
    if (heightDifference > 150) {
      // Keyboard is likely open
      document.body.style.height = `${currentHeight}px`;
    } else {
      // Keyboard is likely closed
      document.body.style.height = '100vh';
    }
  };
  
  window.addEventListener('resize', handleResize);
  
  return () => {
    window.removeEventListener('resize', handleResize);
    document.body.style.height = '100vh';
  };
};

// Mobile gesture handling
export const createSwipeHandler = (
  onSwipeLeft?: () => void,
  onSwipeRight?: () => void,
  threshold: number = 50
) => {
  let startX = 0;
  let startY = 0;
  let endX = 0;
  let endY = 0;
  
  const handleTouchStart = (e: TouchEvent) => {
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
  };
  
  const handleTouchEnd = (e: TouchEvent) => {
    endX = e.changedTouches[0].clientX;
    endY = e.changedTouches[0].clientY;
    
    const deltaX = endX - startX;
    const deltaY = endY - startY;
    
    // Check if horizontal swipe is more significant than vertical
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > threshold) {
      if (deltaX > 0 && onSwipeRight) {
        onSwipeRight();
      } else if (deltaX < 0 && onSwipeLeft) {
        onSwipeLeft();
      }
    }
  };
  
  return {
    onTouchStart: handleTouchStart,
    onTouchEnd: handleTouchEnd
  };
};

// Mobile performance optimization
export const optimizeForMobile = (): void => {
  if (typeof window === 'undefined') return;
  
  // Reduce motion for users who prefer it
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.style.setProperty('--animation-duration', '0.1s');
  }
  
  // Optimize for mobile performance
  if (isMobile()) {
    // Reduce shadow complexity on mobile
    document.documentElement.style.setProperty('--shadow-sm', '0 1px 2px 0 rgba(0, 0, 0, 0.05)');
    document.documentElement.style.setProperty('--shadow-md', '0 4px 6px -1px rgba(0, 0, 0, 0.1)');
    document.documentElement.style.setProperty('--shadow-lg', '0 10px 15px -3px rgba(0, 0, 0, 0.1)');
  }
};

// Mobile-friendly form validation
export const validateMobileForm = (formData: any): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  // Check for required fields
  Object.entries(formData).forEach(([key, value]) => {
    if (value === '' || value === null || value === undefined) {
      errors.push(`${key} is required`);
    }
  });
  
  // Mobile-specific validations
  if (formData.phone && typeof formData.phone === 'string') {
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    if (!phoneRegex.test(formData.phone.replace(/\s/g, ''))) {
      errors.push('Please enter a valid phone number');
    }
  }
  
  if (formData.email && typeof formData.email === 'string') {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      errors.push('Please enter a valid email address');
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

// Mobile-friendly error display
export const showMobileError = (message: string): void => {
  if (typeof window === 'undefined') return;
  
  // Create a mobile-friendly error toast
  const errorToast = document.createElement('div');
  errorToast.className = `
    fixed top-4 left-4 right-4 z-50 
    bg-red-500 text-white p-4 rounded-lg shadow-lg
    transform transition-transform duration-300
    sm:left-auto sm:right-4 sm:w-96
  `;
  errorToast.textContent = message;
  
  document.body.appendChild(errorToast);
  
  // Auto-remove after 5 seconds
  setTimeout(() => {
    errorToast.style.transform = 'translateY(-100%)';
    setTimeout(() => {
      document.body.removeChild(errorToast);
    }, 300);
  }, 5000);
};

// Mobile-friendly success display
export const showMobileSuccess = (message: string): void => {
  if (typeof window === 'undefined') return;
  
  const successToast = document.createElement('div');
  successToast.className = `
    fixed top-4 left-4 right-4 z-50 
    bg-green-500 text-white p-4 rounded-lg shadow-lg
    transform transition-transform duration-300
    sm:left-auto sm:right-4 sm:w-96
  `;
  successToast.textContent = message;
  
  document.body.appendChild(successToast);
  
  setTimeout(() => {
    successToast.style.transform = 'translateY(-100%)';
    setTimeout(() => {
      document.body.removeChild(successToast);
    }, 300);
  }, 3000);
};

// Initialize mobile optimizations
export const initMobileOptimizations = (): void => {
  optimizeForMobile();
  
  // Add mobile-specific event listeners
  if (isMobile()) {
    // Prevent double-tap zoom on buttons
    const buttons = document.querySelectorAll('button, a');
    buttons.forEach(button => {
      button.addEventListener('touchend', (e) => {
        e.preventDefault();
        button.click();
      });
    });
  }
};
