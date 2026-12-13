import { useEffect } from 'react';

let activeLockCount = 0;
let savedHtmlOverflow = '';
let savedHtmlOverscroll = '';
let savedBodyOverflow = '';
let savedBodyOverscroll = '';

export function acquireBodyScrollLock(): () => void {
  if (typeof document === 'undefined') return () => undefined;

  if (activeLockCount === 0) {
    savedHtmlOverflow = document.documentElement.style.overflow;
    savedHtmlOverscroll = document.documentElement.style.overscrollBehavior;
    savedBodyOverflow = document.body.style.overflow;
    savedBodyOverscroll = document.body.style.overscrollBehavior;

    document.documentElement.style.overflow = 'hidden';
    document.documentElement.style.overscrollBehavior = 'none';
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';
  }
  activeLockCount += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeLockCount = Math.max(0, activeLockCount - 1);
    if (activeLockCount === 0) {
      document.documentElement.style.overflow = savedHtmlOverflow;
      document.documentElement.style.overscrollBehavior = savedHtmlOverscroll;
      document.body.style.overflow = savedBodyOverflow;
      document.body.style.overscrollBehavior = savedBodyOverscroll;
    }
  };
}

export function useBodyScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;
    return acquireBodyScrollLock();
  }, [locked]);
}
