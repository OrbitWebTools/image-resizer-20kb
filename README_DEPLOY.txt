ORBITWEBTOOLS IMAGE RESIZER 20KB — V2 DEPLOYMENT & GSC CHECKLIST
================================================================

1. UPLOAD TO GITHUB PAGES (keep your existing icon-512.png!)
   Extract this ZIP directly into the root of your GitHub repo:
   OrbitWebTools/image-resizer-20kb
   Make sure you DO NOT delete your existing icon-512.png.

   Wait ~1-2 minutes for GitHub Pages to finish deploying.

2. LIVE SMOKE TEST
   - Open https://orbitwebtools.github.io/image-resizer-20kb/ (hard refresh Ctrl+Shift+R)
   - Verify Single Image mode: live KB slider, DPI dropdown, Crop modal, Rotate, Signature Paper Cleaner
   - Verify Both Files (Photo + Sign) tab: upload photo + signature and test Download Both JPGs
   - Check https://orbitwebtools.github.io/image-resizer-20kb/og-image.png returns 1200x630 PNG
   - Check https://orbitwebtools.github.io/image-resizer-20kb/sitemap.xml & robots.txt

3. GOOGLE SEARCH CONSOLE (GSC) STEPS
   - Sitemaps -> Re-submit: https://orbitwebtools.github.io/image-resizer-20kb/sitemap.xml
   - URL Inspection -> Test Live URL & Request Indexing for all 8 URLs (once each):
       1. /
       2. /photo-size-10kb-to-20kb/
       3. /ssc-photo-resize-20kb/
       4. /upsc-photo-resize-20kb/
       5. /ibps-sbi-photo-signature-resize/
       6. /signature-resize-10kb-20kb-jpg/
       7. /photo-signature-size-kaise-kare/
       8. /about-privacy/
   - Run Google Rich Results Test on `/` and `/ssc-photo-resize-20kb/`.

4. REALISTIC MONITORING
   Track Impressions, CTR, Average Position (Mobile vs Desktop), and Indexed URLs over 14-28 days.
