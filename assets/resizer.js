/* OrbitWebTools Image Resizer 20KB — Client-Side Engine v2
 * Zero external dependencies. Works completely offline inside the browser.
 */
(function () {
  'use strict';

  const rootEl = document.getElementById('owt-tool');
  if (!rootEl) return;

  const CFG = {
    base: rootEl.dataset.base || './',
    defaultMode: rootEl.dataset.mode || 'single',
    lang: rootEl.dataset.lang || 'en',
    target: parseFloat(rootEl.dataset.target) || 20,
    min: parseFloat(rootEl.dataset.min) || 5,
    max: parseFloat(rootEl.dataset.max) || 20,
    dim: rootEl.dataset.dim || 'auto',
    dpi: parseInt(rootEl.dataset.dpi, 10) || 200,
    clean: rootEl.dataset.clean === 'true',
    cleanStrength: parseInt(rootEl.dataset.cleanStrength, 10) || 55,
    prefix: rootEl.dataset.prefix || 'orbitwebtools',
    dualPreset: rootEl.dataset.dualPreset || 'both-10-20',
  };

  const HI = CFG.lang === 'hi';
  const T = {
    badType: HI ? 'Kripya JPG, PNG, ya WebP image chunein.' : 'Please select a valid JPG, PNG, or WebP image.',
    tooBig: HI ? 'File 25 MB se badi hai. Chhoti file chunein.' : 'File exceeds 25 MB. Please choose a smaller image.',
    readErr: HI ? 'Yeh image file open nahi ho pa rahi.' : 'Could not read this image file.',
    loaded: HI ? 'Image load ho gayi! Neeche live preview aur KB size dekhein.' : 'Image loaded! Adjust the slider or presets for live preview.',
    compErr: HI ? 'Compression mein dikkat aayi. Doosri image try karein.' : 'Compression failed. Please try another image.',
    cropDone: HI ? 'Crop apply ho gaya!' : 'Crop applied!',
    resetDone: HI ? 'Original image restore ho gayi.' : 'Original image restored.',
    dlBoth: HI ? 'Dono JPG download start ho gaye.' : 'Downloading both JPG files…',
  };

  const DUAL_BUNDLES = {
    'both-10-20': {
      label: HI ? 'Dono 10–20 KB JPG' : 'Both 10–20 KB JPG',
      photo: { label: '10–20 KB JPG', target: 19, min: 10.2, max: 20, dim: '200x230', clean: false },
      sign: { label: '10–20 KB JPG', target: 18, min: 10.2, max: 20, dim: '200x80', clean: true },
    },
    'both-5-20': {
      label: HI ? 'Dono 5–20 KB JPG' : 'Both 5–20 KB JPG',
      photo: { label: '5–20 KB JPG', target: 18, min: 5.1, max: 20, dim: '200x230', clean: false },
      sign: { label: '5–20 KB JPG', target: 16, min: 5.1, max: 20, dim: '200x80', clean: true },
    },
    'ssc': {
      label: 'SSC (20–50 + 10–20 KB)',
      photo: { label: '20–50 KB · 3.5×4.5 cm', target: 44, min: 20.5, max: 50, dim: 'cm:3.5x4.5', clean: false },
      sign: { label: '10–20 KB · 4×2 cm', target: 18, min: 10.2, max: 20, dim: 'cm:4x2', clean: true },
    },
    'ibps': {
      label: 'IBPS/SBI (20–50 + 10–20 KB)',
      photo: { label: '20–50 KB · 200×230 px', target: 44, min: 20.5, max: 50, dim: '200x230', clean: false },
      sign: { label: '10–20 KB · 140×60 px', target: 17, min: 10.2, max: 20, dim: '140x60', clean: true },
    },
    'upsc': {
      label: 'UPSC (Both 20–300 KB)',
      photo: { label: '20–300 KB · 350×350 px', target: 65, min: 20.5, max: 300, dim: '350x350', clean: false },
      sign: { label: '20–300 KB · 350×350 px', target: 42, min: 20.5, max: 300, dim: '350x350', clean: true },
    },
  };

  // ---------------- Toast ----------------
  function showToast(msg, type = 'success') {
    const el = document.getElementById('toastMsg');
    if (!el) return;
    el.textContent = msg;
    el.className = `toast show ${type}`;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => { el.classList.remove('show'); }, 3000);
  }

  // ---------------- Image / Canvas Helpers ----------------
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  function fileToCanvas(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      loadImage(url)
        .then((img) => {
          const c = document.createElement('canvas');
          c.width = img.naturalWidth;
          c.height = img.naturalHeight;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0);
          URL.revokeObjectURL(url);
          resolve(c);
        })
        .catch((err) => {
          URL.revokeObjectURL(url);
          reject(err);
        });
    });
  }

  function cloneCanvas(src) {
    const c = document.createElement('canvas');
    c.width = src.width;
    c.height = src.height;
    c.getContext('2d').drawImage(src, 0, 0);
    return c;
  }

  function rotateCanvas90(src, dir) {
    const c = document.createElement('canvas');
    c.width = src.height;
    c.height = src.width;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.save();
    if (dir > 0) {
      ctx.translate(c.width, 0);
      ctx.rotate(Math.PI / 2);
    } else {
      ctx.translate(0, c.height);
      ctx.rotate(-Math.PI / 2);
    }
    ctx.drawImage(src, 0, 0);
    ctx.restore();
    return c;
  }

  function canvasToBlob(canvas, mime, q) {
    return new Promise((resolve) => {
      if (mime === 'image/png') {
        canvas.toBlob((b) => resolve(b), 'image/png');
      } else {
        canvas.toBlob((b) => resolve(b), mime, q);
      }
    });
  }

  // Inject real JFIF APP0 DPI density bytes (unit=1 dots/inch) into JPEG Blob
  async function setJpegDpi(blob, dpi) {
    if (!blob || blob.type !== 'image/jpeg') return blob;
    const clampedDpi = Math.max(72, Math.min(600, Math.round(dpi)));
    const buf = await blob.arrayBuffer();
    const bytes = new Uint8Array(buf);
    if (bytes.length < 20 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return blob;

    // Check existing JFIF APP0 header at offset 2
    if (
      bytes[2] === 0xff &&
      bytes[3] === 0xe0 &&
      bytes[6] === 0x4a && // 'J'
      bytes[7] === 0x46 && // 'F'
      bytes[8] === 0x49 && // 'I'
      bytes[9] === 0x46 && // 'F'
      bytes[10] === 0x00
    ) {
      bytes[13] = 1; // dots per inch
      bytes[14] = (clampedDpi >> 8) & 0xff;
      bytes[15] = clampedDpi & 0xff;
      bytes[16] = (clampedDpi >> 8) & 0xff;
      bytes[17] = clampedDpi & 0xff;
      return new Blob([bytes], { type: 'image/jpeg' });
    }

    // Otherwise insert a clean 18-byte JFIF APP0 header right after SOI
    const app0 = new Uint8Array([
      0xff, 0xe0, 0x00, 0x10,
      0x4a, 0x46, 0x49, 0x46, 0x00,
      0x01, 0x01, 0x01,
      (clampedDpi >> 8) & 0xff, clampedDpi & 0xff,
      (clampedDpi >> 8) & 0xff, clampedDpi & 0xff,
      0x00, 0x00,
    ]);
    const out = new Uint8Array(bytes.length + app0.length);
    out.set(bytes.subarray(0, 2), 0);
    out.set(app0, 2);
    out.set(bytes.subarray(2), 2 + app0.length);
    return new Blob([out], { type: 'image/jpeg' });
  }

  // Whiten dim paper background + boost ink stroke contrast
  function applyPaperCleaner(ctx, w, h, strength) {
    const s = Math.max(0, Math.min(100, strength));
    if (s === 0) return;
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const whiteCut = 248 - s * 1.05; // 55% -> ~190 luminance turns pure white
    const feather = 26;
    const inkBoost = 1 - s * 0.0042; // darken ink slightly (~0.77 at 55%)

    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (lum >= whiteCut) {
        d[i] = 255; d[i + 1] = 255; d[i + 2] = 255;
      } else if (lum >= whiteCut - feather) {
        const t = (lum - (whiteCut - feather)) / feather;
        d[i] = Math.round(r * (1 - t) + 255 * t);
        d[i + 1] = Math.round(g * (1 - t) + 255 * t);
        d[i + 2] = Math.round(b * (1 - t) + 255 * t);
      } else {
        d[i] = Math.max(0, Math.round(r * inkBoost));
        d[i + 1] = Math.max(0, Math.round(g * inkBoost));
        d[i + 2] = Math.max(0, Math.round(b * inkBoost));
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  function unitToPx(val, unit, dpi) {
    if (unit === 'cm') return Math.round((val / 2.54) * dpi);
    if (unit === 'mm') return Math.round((val / 25.4) * dpi);
    if (unit === 'in') return Math.round(val * dpi);
    return Math.round(val);
  }

  function resolveDimensions(srcW, srcH, preset, customW, customH, customUnit, dpi) {
    if (!preset || preset === 'auto') {
      const maxDim = 1920;
      if (srcW > maxDim || srcH > maxDim) {
        const r = maxDim / Math.max(srcW, srcH);
        return { w: Math.round(srcW * r), h: Math.round(srcH * r), locked: false };
      }
      return { w: srcW, h: srcH, locked: false };
    }
    if (preset === 'custom') {
      const w = Math.max(20, Math.min(4000, unitToPx(parseFloat(customW) || 200, customUnit, dpi)));
      const h = Math.max(20, Math.min(4000, unitToPx(parseFloat(customH) || 230, customUnit, dpi)));
      return { w, h, locked: true };
    }
    if (preset.startsWith('cm:')) {
      const [cw, ch] = preset.slice(3).split('x').map(Number);
      return {
        w: Math.max(20, Math.min(4000, unitToPx(cw, 'cm', dpi))),
        h: Math.max(20, Math.min(4000, unitToPx(ch, 'cm', dpi))),
        locked: true,
      };
    }
    if (preset.startsWith('mm:')) {
      const [mw, mh] = preset.slice(3).split('x').map(Number);
      return {
        w: Math.max(20, Math.min(4000, unitToPx(mw, 'mm', dpi))),
        h: Math.max(20, Math.min(4000, unitToPx(mh, 'mm', dpi))),
        locked: true,
      };
    }
    const [pw, ph] = preset.split('x').map(Number);
    return { w: pw || srcW, h: ph || srcH, locked: true };
  }

  function drawFitted(ctx, srcCanvas, dstW, dstH, fitMode) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, dstW, dstH);
    const sw = srcCanvas.width, sh = srcCanvas.height;
    if (fitMode === 'stretch') {
      ctx.drawImage(srcCanvas, 0, 0, dstW, dstH);
      return;
    }
    const srcRatio = sw / sh;
    const dstRatio = dstW / dstH;
    if (fitMode === 'cover') {
      let sx = 0, sy = 0, cw = sw, ch = sh;
      if (srcRatio > dstRatio) {
        cw = Math.round(sh * dstRatio);
        sx = Math.round((sw - cw) / 2);
      } else {
        ch = Math.round(sw / dstRatio);
        sy = Math.round((sh - ch) / 2);
      }
      ctx.drawImage(srcCanvas, sx, sy, cw, ch, 0, 0, dstW, dstH);
    } else {
      // contain with clean white background — never cuts off ears or signature edges
      let dw = dstW, dh = dstH, dx = 0, dy = 0;
      if (srcRatio > dstRatio) {
        dh = Math.round(dstW / srcRatio);
        dy = Math.round((dstH - dh) / 2);
      } else {
        dw = Math.round(dstH * srcRatio);
        dx = Math.round((dstW - dw) / 2);
      }
      ctx.drawImage(srcCanvas, 0, 0, sw, sh, dx, dy, dw, dh);
    }
  }

  async function compressCanvas(srcCanvas, opts) {
    const targetKB = Math.max(5, Math.min(2000, parseFloat(opts.targetKB) || 20));
    const minKB = parseFloat(opts.minKB) || 0;
    const maxKB = parseFloat(opts.maxKB) || targetKB;
    const targetBytes = targetKB * 1024;
    const mime = opts.mime || 'image/jpeg';
    const dpi = parseInt(opts.dpi, 10) || 200;
    const fitMode = opts.fitMode || 'contain';

    const { w: baseW, h: baseH, locked } = resolveDimensions(
      srcCanvas.width, srcCanvas.height, opts.dimPreset,
      opts.customW, opts.customH, opts.customUnit || 'px', dpi
    );

    const workCanvas = document.createElement('canvas');
    const ctx = workCanvas.getContext('2d', { willReadFrequently: !!opts.clean });

    let scale = 1.0;
    let bestBlob = null, bestDims = { w: baseW, h: baseH }, bestQ = 0.9;
    let smallBlob = null, smallDims = { w: baseW, h: baseH }, smallQ = 0.08;
    const maxScaleSteps = mime === 'image/png' ? (locked ? 3 : 8) : (locked ? 3 : 9);

    for (let step = 0; step < maxScaleSteps; step++) {
      const w = Math.max(40, Math.round(baseW * scale));
      const h = Math.max(24, Math.round(baseH * scale));
      workCanvas.width = w;
      workCanvas.height = h;
      drawFitted(ctx, srcCanvas, w, h, fitMode);
      if (opts.clean) applyPaperCleaner(ctx, w, h, opts.cleanStrength ?? 55);

      if (mime === 'image/png') {
        const blob = await canvasToBlob(workCanvas, 'image/png', 1);
        if (!blob) continue;
        if (!smallBlob || blob.size < smallBlob.size) { smallBlob = blob; smallDims = { w, h }; smallQ = 1; }
        if (blob.size <= targetBytes) { bestBlob = blob; bestDims = { w, h }; bestQ = 1; break; }
        scale *= 0.80;
        continue;
      }

      let low = 0.06, high = 0.99, foundUnder = false;
      for (let i = 0; i < 11; i++) {
        const mid = (low + high) / 2;
        const blob = await canvasToBlob(workCanvas, mime, mid);
        if (!blob) continue;
        if (!smallBlob || blob.size < smallBlob.size) { smallBlob = blob; smallDims = { w, h }; smallQ = mid; }
        if (blob.size <= targetBytes) {
          foundUnder = true;
          if (!bestBlob || blob.size > bestBlob.size) { bestBlob = blob; bestDims = { w, h }; bestQ = mid; }
          low = mid;
        } else {
          high = mid;
        }
      }
      if (foundUnder) break;
      scale *= 0.82;
    }

    let finalBlob = bestBlob || smallBlob;
    const finalDims = bestBlob ? bestDims : smallDims;
    const finalQ = bestBlob ? bestQ : smallQ;
    if (!finalBlob) throw new Error('Compression returned empty blob');

    if (mime === 'image/jpeg') {
      finalBlob = await setJpegDpi(finalBlob, dpi);
    }

    const kbNum = finalBlob.size / 1024;
    const cmW = ((finalDims.w / dpi) * 2.54).toFixed(2);
    const cmH = ((finalDims.h / dpi) * 2.54).toFixed(2);

    let status = 'pass';
    if (kbNum > Math.max(targetKB, maxKB) + 0.35) status = 'over';
    else if (minKB > 0 && kbNum < minKB) status = 'under';

    return {
      blob: finalBlob,
      kb: kbNum,
      kbText: kbNum.toFixed(2),
      w: finalDims.w,
      h: finalDims.h,
      cmW, cmH, dpi,
      qualityPct: Math.round(finalQ * 100),
      mime,
      ext: mime === 'image/webp' ? 'webp' : (mime === 'image/png' ? 'png' : 'jpg'),
      status,
    };
  }

  // ---------------- Interactive Crop Modal ----------------
  const cropOverlay = document.getElementById('cropOverlay');
  const cropCanvas = document.getElementById('cropCanvas');
  let cropCtx = cropCanvas ? cropCanvas.getContext('2d') : null;
  let cropState = {
    source: null,
    onApply: null,
    scale: 1,
    box: { x: 0, y: 0, w: 100, h: 100 },
    aspect: 0, // 0 = free
    dragMode: null, // 'move' | 'tl' | 'tr' | 'bl' | 'br'
    startPt: { x: 0, y: 0 },
    startBox: null,
  };

  function drawCropView() {
    if (!cropCanvas || !cropState.source) return;
    const cw = cropCanvas.width, ch = cropCanvas.height;
    const b = cropState.box;
    cropCtx.clearRect(0, 0, cw, ch);
    cropCtx.drawImage(cropState.source, 0, 0, cw, ch);

    // Darken outside crop box
    cropCtx.fillStyle = 'rgba(15, 23, 42, 0.56)';
    cropCtx.fillRect(0, 0, cw, b.y);
    cropCtx.fillRect(0, b.y + b.h, cw, ch - (b.y + b.h));
    cropCtx.fillRect(0, b.y, b.x, b.h);
    cropCtx.fillRect(b.x + b.w, b.y, cw - (b.x + b.w), b.h);

    // Border & rule-of-thirds
    cropCtx.strokeStyle = '#38bdf8';
    cropCtx.lineWidth = 2;
    cropCtx.strokeRect(b.x, b.y, b.w, b.h);

    cropCtx.strokeStyle = 'rgba(255,255,255,0.35)';
    cropCtx.lineWidth = 1;
    for (let i = 1; i <= 2; i++) {
      cropCtx.beginPath();
      cropCtx.moveTo(b.x + (b.w * i) / 3, b.y);
      cropCtx.lineTo(b.x + (b.w * i) / 3, b.y + b.h);
      cropCtx.stroke();
      cropCtx.beginPath();
      cropCtx.moveTo(b.x, b.y + (b.h * i) / 3);
      cropCtx.lineTo(b.x + b.w, b.y + (b.h * i) / 3);
      cropCtx.stroke();
    }

    // Corner handles
    const hs = 12;
    const corners = [
      [b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h],
    ];
    cropCtx.fillStyle = '#ffffff';
    cropCtx.strokeStyle = '#0284c7';
    cropCtx.lineWidth = 2;
    corners.forEach(([cx, cy]) => {
      cropCtx.fillRect(cx - hs / 2, cy - hs / 2, hs, hs);
      cropCtx.strokeRect(cx - hs / 2, cy - hs / 2, hs, hs);
    });
  }

  function clampBox(b, cw, ch) {
    b.w = Math.max(24, Math.min(cw, b.w));
    b.h = Math.max(24, Math.min(ch, b.h));
    b.x = Math.max(0, Math.min(cw - b.w, b.x));
    b.y = Math.max(0, Math.min(ch - b.h, b.y));
    return b;
  }

  function openCropModal(srcCanvas, onApply) {
    if (!cropOverlay || !cropCanvas) return;
    cropState.source = srcCanvas;
    cropState.onApply = onApply;
    cropState.aspect = 0;

    const maxW = Math.min(640, window.innerWidth - 64);
    const maxH = Math.min(420, Math.round(window.innerHeight * 0.54));
    const scale = Math.min(maxW / srcCanvas.width, maxH / srcCanvas.height, 1);
    cropState.scale = scale;
    cropCanvas.width = Math.max(60, Math.round(srcCanvas.width * scale));
    cropCanvas.height = Math.max(60, Math.round(srcCanvas.height * scale));
    cropState.box = {
      x: Math.round(cropCanvas.width * 0.08),
      y: Math.round(cropCanvas.height * 0.08),
      w: Math.round(cropCanvas.width * 0.84),
      h: Math.round(cropCanvas.height * 0.84),
    };
    document.querySelectorAll('.crop-ratio-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.ratio === '0');
    });
    cropOverlay.classList.add('open');
    drawCropView();
  }

  function getCanvasPt(e) {
    const r = cropCanvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * cropCanvas.width,
      y: ((e.clientY - r.top) / r.height) * cropCanvas.height,
    };
  }

  if (cropCanvas) {
    cropCanvas.addEventListener('pointerdown', (e) => {
      const p = getCanvasPt(e);
      const b = cropState.box;
      const tol = 18;
      if (Math.hypot(p.x - b.x, p.y - b.y) <= tol) cropState.dragMode = 'tl';
      else if (Math.hypot(p.x - (b.x + b.w), p.y - b.y) <= tol) cropState.dragMode = 'tr';
      else if (Math.hypot(p.x - b.x, p.y - (b.y + b.h)) <= tol) cropState.dragMode = 'bl';
      else if (Math.hypot(p.x - (b.x + b.w), p.y - (b.y + b.h)) <= tol) cropState.dragMode = 'br';
      else if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) cropState.dragMode = 'move';
      else cropState.dragMode = null;

      if (cropState.dragMode) {
        cropState.startPt = p;
        cropState.startBox = { ...b };
        cropCanvas.setPointerCapture(e.pointerId);
      }
    });

    cropCanvas.addEventListener('pointermove', (e) => {
      if (!cropState.dragMode || !cropState.startBox) return;
      const p = getCanvasPt(e);
      const dx = p.x - cropState.startPt.x;
      const dy = p.y - cropState.startPt.y;
      const s = cropState.startBox;
      const cw = cropCanvas.width, ch = cropCanvas.height;
      let nb = { ...s };

      if (cropState.dragMode === 'move') {
        nb.x = s.x + dx;
        nb.y = s.y + dy;
      } else {
        if (cropState.dragMode === 'br') { nb.w = s.w + dx; nb.h = s.h + dy; }
        else if (cropState.dragMode === 'bl') { nb.x = s.x + dx; nb.w = s.w - dx; nb.h = s.h + dy; }
        else if (cropState.dragMode === 'tr') { nb.y = s.y + dy; nb.w = s.w + dx; nb.h = s.h - dy; }
        else if (cropState.dragMode === 'tl') { nb.x = s.x + dx; nb.y = s.y + dy; nb.w = s.w - dx; nb.h = s.h - dy; }

        if (cropState.aspect > 0) {
          nb.w = Math.max(24, nb.w);
          nb.h = nb.w / cropState.aspect;
          if (nb.y + nb.h > ch) { nb.h = ch - nb.y; nb.w = nb.h * cropState.aspect; }
        }
      }
      cropState.box = clampBox(nb, cw, ch);
      drawCropView();
    });

    const endDrag = () => { cropState.dragMode = null; };
    cropCanvas.addEventListener('pointerup', endDrag);
    cropCanvas.addEventListener('pointercancel', endDrag);

    document.querySelectorAll('.crop-ratio-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.crop-ratio-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        cropState.aspect = parseFloat(btn.dataset.ratio) || 0;
        if (cropState.aspect > 0) {
          const cw = cropCanvas.width, ch = cropCanvas.height;
          let nw = cw * 0.8, nh = nw / cropState.aspect;
          if (nh > ch * 0.85) { nh = ch * 0.85; nw = nh * cropState.aspect; }
          cropState.box = {
            x: Math.round((cw - nw) / 2),
            y: Math.round((ch - nh) / 2),
            w: Math.round(nw),
            h: Math.round(nh),
          };
          drawCropView();
        }
      });
    });

    document.getElementById('cropApplyBtn')?.addEventListener('click', () => {
      if (!cropState.source || !cropState.onApply) return;
      const b = cropState.box;
      const sx = Math.max(0, Math.round(b.x / cropState.scale));
      const sy = Math.max(0, Math.round(b.y / cropState.scale));
      const sw = Math.max(20, Math.min(cropState.source.width - sx, Math.round(b.w / cropState.scale)));
      const sh = Math.max(20, Math.min(cropState.source.height - sy, Math.round(b.h / cropState.scale)));
      const out = document.createElement('canvas');
      out.width = sw; out.height = sh;
      out.getContext('2d').drawImage(cropState.source, sx, sy, sw, sh, 0, 0, sw, sh);
      cropOverlay.classList.remove('open');
      cropState.onApply(out);
      showToast(T.cropDone);
    });

    document.getElementById('cropCancelBtn')?.addEventListener('click', () => {
      cropOverlay.classList.remove('open');
    });
  }

  // ---------------- Mode Tabs ----------------
  const modeTabs = document.querySelectorAll('.mode-tab');
  const singlePane = document.getElementById('singlePane');
  const dualPane = document.getElementById('dualPane');

  function setMode(mode) {
    modeTabs.forEach((t) => t.classList.toggle('active', t.dataset.mode === mode));
    singlePane?.classList.toggle('hidden', mode !== 'single');
    dualPane?.classList.toggle('hidden', mode !== 'dual');
  }
  modeTabs.forEach((t) => t.addEventListener('click', () => setMode(t.dataset.mode)));
  setMode(CFG.defaultMode);

  // ---------------- SINGLE FILE ENGINE ----------------
  const sUpload = document.getElementById('singleUploadZone');
  const sInput = document.getElementById('singleFileInput');
  const sWork = document.getElementById('singleWorkspace');
  const sThumb = document.getElementById('singleThumb');
  const sName = document.getElementById('singleFileName');
  const sMeta = document.getElementById('singleFileMeta');
  const sSlider = document.getElementById('kbSlider');
  const sKbInput = document.getElementById('customSizeInput');
  const sFormat = document.getElementById('outputFormatSelect');
  const sDpi = document.getElementById('dpiSelect');
  const sDim = document.getElementById('dimPresetSelect');
  const sFit = document.getElementById('fitModeSelect');
  const sCustomWrap = document.getElementById('dimCustomFields');
  const sCustomW = document.getElementById('customW');
  const sCustomH = document.getElementById('customH');
  const sCustomUnit = document.getElementById('dimUnit');
  const sCleanChk = document.getElementById('cleanBgToggle');
  const sCleanRange = document.getElementById('cleanStrength');
  const sCleanVal = document.getElementById('cleanStrengthVal');
  const sBanner = document.getElementById('singleStatusBanner');
  const sOrigImg = document.getElementById('origPreviewImg');
  const sOutImg = document.getElementById('outPreviewImg');
  const sOrigKb = document.getElementById('origSizeTxt');
  const sOutKb = document.getElementById('outSizeTxt');
  const sOrigDim = document.getElementById('origDimTxt');
  const sOutDim = document.getElementById('outDimTxt');
  const sDownload = document.getElementById('singleDownloadBtn');

  let single = {
    origFile: null,
    origCanvas: null,
    workCanvas: null,
    origUrl: null,
    outUrl: null,
    minKB: CFG.min,
    maxKB: CFG.max,
    timer: null,
    seq: 0,
  };

  // Apply defaults from data attributes
  if (sSlider) sSlider.value = Math.min(500, Math.max(5, Math.round(CFG.target)));
  if (sKbInput) sKbInput.value = CFG.target;
  if (sDpi) sDpi.value = String(CFG.dpi);
  if (sDim && [...sDim.options].some((o) => o.value === CFG.dim)) sDim.value = CFG.dim;
  if (sCleanChk) sCleanChk.checked = CFG.clean;
  if (sCleanRange) sCleanRange.value = CFG.cleanStrength;
  if (sCleanVal) sCleanVal.textContent = `${CFG.cleanStrength}%`;

  function bindDrop(zone, input, onFile) {
    if (!zone || !input) return;
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('dragover');
      if (e.dataTransfer.files.length) onFile(e.dataTransfer.files[0]);
    });
    input.addEventListener('change', (e) => {
      if (e.target.files.length) onFile(e.target.files[0]);
      e.target.value = '';
    });
  }

  function validateFile(file) {
    if (!file || !file.type.match(/image\/(jpeg|jpg|png|webp)/)) {
      showToast(T.badType, 'error');
      return false;
    }
    if (file.size > 25 * 1024 * 1024) {
      showToast(T.tooBig, 'error');
      return false;
    }
    return true;
  }

  async function handleSingleUpload(file) {
    if (!validateFile(file)) return;
    try {
      const c = await fileToCanvas(file);
      single.origFile = file;
      single.origCanvas = c;
      single.workCanvas = cloneCanvas(c);
      if (single.origUrl) URL.revokeObjectURL(single.origUrl);
      single.origUrl = URL.createObjectURL(file);

      sThumb.src = single.origUrl;
      sOrigImg.src = single.origUrl;
      sName.textContent = file.name;
      sMeta.textContent = `${(file.size / 1024).toFixed(1)} KB · ${c.width} × ${c.height} px`;
      sOrigKb.textContent = `${(file.size / 1024).toFixed(2)} KB`;
      sOrigDim.textContent = `${c.width} × ${c.height} px`;

      sUpload.classList.add('hidden');
      sWork.classList.remove('hidden');
      showToast(T.loaded, 'success');
      runSinglePreview(0);
    } catch (err) {
      showToast(T.readErr, 'error');
    }
  }

  bindDrop(sUpload, sInput, handleSingleUpload);

  function updateSingleThumb() {
    if (!single.workCanvas) return;
    const dataUrl = single.workCanvas.toDataURL('image/jpeg', 0.8);
    sThumb.src = dataUrl;
    sOrigImg.src = dataUrl;
    sOrigDim.textContent = `${single.workCanvas.width} × ${single.workCanvas.height} px (edited)`;
  }

  function runSinglePreview(delay = 110) {
    if (!single.workCanvas) return;
    clearTimeout(single.timer);
    single.timer = setTimeout(async () => {
      const mySeq = ++single.seq;
      if (sBanner) {
        sBanner.className = 'status-banner warn';
        sBanner.textContent = HI ? 'Preview update ho raha hai…' : 'Calculating exact file size…';
      }
      try {
        const res = await compressCanvas(single.workCanvas, {
          targetKB: sKbInput.value,
          minKB: single.minKB,
          maxKB: Math.max(parseFloat(sKbInput.value) || 20, single.maxKB),
          mime: sFormat.value,
          dpi: sDpi.value,
          dimPreset: sDim.value,
          customW: sCustomW?.value,
          customH: sCustomH?.value,
          customUnit: sCustomUnit?.value,
          fitMode: sFit?.value || 'contain',
          clean: sCleanChk?.checked || false,
          cleanStrength: parseInt(sCleanRange?.value, 10) || 55,
        });
        if (mySeq !== single.seq) return;

        if (single.outUrl) URL.revokeObjectURL(single.outUrl);
        single.outUrl = URL.createObjectURL(res.blob);
        sOutImg.src = single.outUrl;
        sOutKb.textContent = `${res.kbText} KB`;
        sOutKb.className = res.status === 'pass' ? 'kb-pill kb-new' : 'kb-pill kb-warn';
        sOutDim.textContent = `${res.w} × ${res.h} px (~${res.cmW} × ${res.cmH} cm @ ${res.dpi} DPI) · Q${res.qualityPct}%`;

        const fname = `${CFG.prefix}_${Math.round(parseFloat(sKbInput.value) || 20)}kb_${res.w}x${res.h}.${res.ext}`;
        sDownload.href = single.outUrl;
        sDownload.download = fname;
        sDownload.textContent = HI
          ? `⬇️ ${res.ext.toUpperCase()} Download Karein (${res.kbText} KB)`
          : `⬇️ Download Resized ${res.ext.toUpperCase()} (${res.kbText} KB)`;

        if (sBanner) {
          sBanner.innerHTML = '';
          const span = document.createElement('span');
          if (res.status === 'pass') {
            sBanner.className = 'status-banner pass';
            const rangeNote = single.minKB > 5 ? ` (≥ ${single.minKB.toFixed(1).replace('.0', '')} KB min cleared)` : '';
            span.textContent = `✅ Ready: ${res.kbText} KB · ${res.w}×${res.h} px · ${res.dpi} DPI ${res.ext.toUpperCase()}${rangeNote}`;
            sBanner.appendChild(span);
          } else if (res.status === 'under') {
            sBanner.className = 'status-banner warn';
            span.textContent = `⚠️ ${res.kbText} KB is below ${Math.ceil(single.minKB)} KB min. Increase pixel dimensions to clear portal check.`;
            sBanner.appendChild(span);
            const suggestDim = (sDim.value.includes('x') && parseInt(sDim.value.split('x')[1], 10) <= 100) ? '256x64' : (single.minKB >= 20 ? '500x500' : 'cm:3.5x4.5');
            const suggestLabel = suggestDim === '256x64' ? 'Try 256×64 px' : (suggestDim === '500x500' ? 'Try 500×500 px' : 'Try 3.5×4.5 cm');
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'fix-chip-btn';
            btn.textContent = suggestLabel;
            btn.onclick = () => {
              sDim.value = suggestDim;
              sCustomWrap?.classList.remove('show');
              runSinglePreview(0);
            };
            sBanner.appendChild(btn);
          } else {
            sBanner.className = 'status-banner err';
            span.textContent = `⚠️ Smallest reached: ${res.kbText} KB (target ${sKbInput.value} KB). Try smaller dimensions or JPG format.`;
            sBanner.appendChild(span);
            if (sDim.value === 'auto') {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'fix-chip-btn';
              btn.textContent = 'Switch to 200×230 px';
              btn.onclick = () => { sDim.value = '200x230'; runSinglePreview(0); };
              sBanner.appendChild(btn);
            }
          }
        }
      } catch (err) {
        if (sBanner) {
          sBanner.className = 'status-banner err';
          sBanner.textContent = T.compErr;
        }
      }
    }, delay);
  }

  // Preset chips
  document.querySelectorAll('.single-preset-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.single-preset-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      const target = parseFloat(chip.dataset.target) || 20;
      single.minKB = parseFloat(chip.dataset.min) || 5;
      single.maxKB = parseFloat(chip.dataset.max) || target;
      sKbInput.value = target;
      sSlider.value = Math.min(500, Math.max(5, Math.round(target)));
      if (chip.dataset.dim && [...sDim.options].some((o) => o.value === chip.dataset.dim)) {
        sDim.value = chip.dataset.dim;
        sCustomWrap?.classList.remove('show');
      }
      if (chip.dataset.clean !== undefined && sCleanChk) {
        sCleanChk.checked = chip.dataset.clean === 'true';
      }
      runSinglePreview(0);
    });
  });

  // Slider <-> Input sync
  sSlider?.addEventListener('input', () => {
    sKbInput.value = sSlider.value;
    document.querySelectorAll('.single-preset-chip').forEach((c) => c.classList.remove('active'));
    single.minKB = 0;
    single.maxKB = parseFloat(sSlider.value);
    runSinglePreview(90);
  });
  sKbInput?.addEventListener('input', () => {
    const v = parseFloat(sKbInput.value);
    if (!isNaN(v)) sSlider.value = Math.min(500, Math.max(5, Math.round(v)));
    document.querySelectorAll('.single-preset-chip').forEach((c) => c.classList.remove('active'));
    single.minKB = 0;
    single.maxKB = isNaN(v) ? 20 : v;
    runSinglePreview(160);
  });

  [sFormat, sDpi, sFit, sCustomW, sCustomH, sCustomUnit].forEach((el) => {
    el?.addEventListener('change', () => runSinglePreview(60));
    el?.addEventListener('input', () => runSinglePreview(160));
  });
  sDim?.addEventListener('change', () => {
    sCustomWrap?.classList.toggle('show', sDim.value === 'custom');
    runSinglePreview(40);
  });
  sCleanChk?.addEventListener('change', () => runSinglePreview(40));
  sCleanRange?.addEventListener('input', () => {
    if (sCleanVal) sCleanVal.textContent = `${sCleanRange.value}%`;
    if (sCleanChk && !sCleanChk.checked) sCleanChk.checked = true;
    runSinglePreview(120);
  });

  // Edit toolbar buttons
  document.getElementById('rotLeftBtn')?.addEventListener('click', () => {
    if (!single.workCanvas) return;
    single.workCanvas = rotateCanvas90(single.workCanvas, -1);
    updateSingleThumb();
    runSinglePreview(0);
  });
  document.getElementById('rotRightBtn')?.addEventListener('click', () => {
    if (!single.workCanvas) return;
    single.workCanvas = rotateCanvas90(single.workCanvas, 1);
    updateSingleThumb();
    runSinglePreview(0);
  });
  document.getElementById('cropOpenBtn')?.addEventListener('click', () => {
    if (!single.workCanvas) return;
    openCropModal(single.workCanvas, (cropped) => {
      single.workCanvas = cropped;
      updateSingleThumb();
      runSinglePreview(0);
    });
  });
  document.getElementById('resetEditBtn')?.addEventListener('click', () => {
    if (!single.origCanvas) return;
    single.workCanvas = cloneCanvas(single.origCanvas);
    if (sCleanChk) sCleanChk.checked = CFG.clean;
    updateSingleThumb();
    runSinglePreview(0);
    showToast(T.resetDone);
  });
  document.getElementById('changeImgBtn')?.addEventListener('click', () => {
    single.origFile = null; single.origCanvas = null; single.workCanvas = null;
    if (single.origUrl) { URL.revokeObjectURL(single.origUrl); single.origUrl = null; }
    if (single.outUrl) { URL.revokeObjectURL(single.outUrl); single.outUrl = null; }
    sWork.classList.add('hidden');
    sUpload.classList.remove('hidden');
  });

  // ---------------- DUAL FILE ("BOTH FILES 10–20 KB") ENGINE ----------------
  const dBundleBtns = document.querySelectorAll('.dual-bundle-chip');
  const dDlBoth = document.getElementById('dualDownloadBothBtn');
  let activeDualKey = DUAL_BUNDLES[CFG.dualPreset] ? CFG.dualPreset : 'both-10-20';

  const dualSlots = {
    photo: {
      canvas: null, outUrl: null, name: 'photo',
      drop: document.getElementById('dualPhotoDrop'),
      input: document.getElementById('dualPhotoInput'),
      img: document.getElementById('dualPhotoImg'),
      box: document.getElementById('dualPhotoPreview'),
      tag: document.getElementById('dualPhotoTag'),
      meta: document.getElementById('dualPhotoMeta'),
      dl: document.getElementById('dualPhotoDl'),
      rot: document.getElementById('dualPhotoRot'),
      clean: document.getElementById('dualPhotoClean'),
    },
    sign: {
      canvas: null, outUrl: null, name: 'signature',
      drop: document.getElementById('dualSignDrop'),
      input: document.getElementById('dualSignInput'),
      img: document.getElementById('dualSignImg'),
      box: document.getElementById('dualSignPreview'),
      tag: document.getElementById('dualSignTag'),
      meta: document.getElementById('dualSignMeta'),
      dl: document.getElementById('dualSignDl'),
      rot: document.getElementById('dualSignRot'),
      clean: document.getElementById('dualSignClean'),
    },
  };

  function updateDualTags() {
    const b = DUAL_BUNDLES[activeDualKey];
    if (dualSlots.photo.tag) dualSlots.photo.tag.textContent = b.photo.label;
    if (dualSlots.sign.tag) dualSlots.sign.tag.textContent = b.sign.label;
    if (dualSlots.sign.clean) dualSlots.sign.clean.checked = !!b.sign.clean;
    if (dualSlots.photo.clean) dualSlots.photo.clean.checked = !!b.photo.clean;
  }

  function updateDualBothBtn() {
    if (!dDlBoth) return;
    const readyCount = (dualSlots.photo.outUrl ? 1 : 0) + (dualSlots.sign.outUrl ? 1 : 0);
    dDlBoth.disabled = readyCount < 2;
    dDlBoth.textContent = readyCount === 2
      ? (HI ? '⬇️ Dono JPG Ek Saath Download Karein' : '⬇️ Download Both JPG Files')
      : (HI ? `⬇️ Dono Files Upload Karein (${readyCount}/2 Ready)` : `⬇️ Upload Both Files to Enable (${readyCount}/2 Ready)`);
  }

  async function processDualSlot(key) {
    const slot = dualSlots[key];
    if (!slot.canvas) return;
    const spec = DUAL_BUNDLES[activeDualKey][key];
    slot.meta.textContent = 'Compressing…';
    try {
      const res = await compressCanvas(slot.canvas, {
        targetKB: spec.target,
        minKB: spec.min,
        maxKB: spec.max,
        mime: 'image/jpeg',
        dpi: 200,
        dimPreset: spec.dim,
        fitMode: 'contain',
        clean: slot.clean?.checked || false,
        cleanStrength: 55,
      });
      if (slot.outUrl) URL.revokeObjectURL(slot.outUrl);
      slot.outUrl = URL.createObjectURL(res.blob);
      slot.img.src = slot.outUrl;
      slot.box.classList.remove('hidden');
      const ok = res.status === 'pass';
      slot.meta.textContent = ok
        ? `✅ PASS · ${res.kbText} KB · ${res.w}×${res.h} px JPG`
        : (res.status === 'under'
          ? `⚠️ ${res.kbText} KB (under ${Math.ceil(spec.min)} KB min) · ${res.w}×${res.h} px`
          : `⚠️ ${res.kbText} KB (over target) · ${res.w}×${res.h} px`);
      slot.meta.style.color = ok ? '#059669' : '#b45309';
      slot.dl.href = slot.outUrl;
      slot.dl.download = `${activeDualKey}_${slot.name}_${res.w}x${res.h}.jpg`;
      slot.dl.textContent = `⬇️ Download ${key === 'photo' ? 'Photo' : 'Signature'} (${res.kbText} KB)`;
      slot.dl.classList.remove('hidden');
      updateDualBothBtn();
    } catch (err) {
      slot.meta.textContent = T.compErr;
    }
  }

  ['photo', 'sign'].forEach((key) => {
    const slot = dualSlots[key];
    bindDrop(slot.drop, slot.input, async (file) => {
      if (!validateFile(file)) return;
      try {
        slot.canvas = await fileToCanvas(file);
        processDualSlot(key);
      } catch (err) {
        showToast(T.readErr, 'error');
      }
    });
    slot.rot?.addEventListener('click', () => {
      if (!slot.canvas) return;
      slot.canvas = rotateCanvas90(slot.canvas, 1);
      processDualSlot(key);
    });
    slot.clean?.addEventListener('change', () => processDualSlot(key));
  });

  dBundleBtns.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.bundle === activeDualKey);
    btn.addEventListener('click', () => {
      dBundleBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeDualKey = btn.dataset.bundle;
      updateDualTags();
      processDualSlot('photo');
      processDualSlot('sign');
    });
  });

  dDlBoth?.addEventListener('click', () => {
    if (!dualSlots.photo.outUrl || !dualSlots.sign.outUrl) return;
    showToast(T.dlBoth, 'success');
    const a1 = document.createElement('a');
    a1.href = dualSlots.photo.dl.href;
    a1.download = dualSlots.photo.dl.download;
    document.body.appendChild(a1); a1.click(); a1.remove();
    setTimeout(() => {
      const a2 = document.createElement('a');
      a2.href = dualSlots.sign.dl.href;
      a2.download = dualSlots.sign.dl.download;
      document.body.appendChild(a2); a2.click(); a2.remove();
    }, 350);
  });

  updateDualTags();
  updateDualBothBtn();

  // ---------------- FAQ Accordion ----------------
  document.querySelectorAll('.faq-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const wasOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item').forEach((i) => i.classList.remove('open'));
      if (!wasOpen) item.classList.add('open');
    });
  });

  // ---------------- Service Worker ----------------
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(`${CFG.base}sw.js`).catch(() => {});
    });
  }
})();
