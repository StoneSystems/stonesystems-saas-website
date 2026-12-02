'use client';

import { usePathname } from 'next/navigation';
import { pageBookingUrl, type BookingSpot } from './site';

/**
 * The booking URL for a shared button (header, footer, sticky bar) on whatever page is showing.
 * usePathname is right during server rendering too, so the HTML already carries the page's tags.
 */
export function useBookingUrl(spot: BookingSpot): string {
  const pathname = usePathname();
  return pageBookingUrl(pathname ?? '/', spot);
}
