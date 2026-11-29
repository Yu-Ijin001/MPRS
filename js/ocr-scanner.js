// =============================================================================
// Optical Character Recognition (OCR) Scanner for GCash Receipts
// Michael's Private Resort Booking & Management System (MPRBMS)
// Automatically extracts GCash Reference Numbers from uploaded payment screenshots
// =============================================================================

/**
 * Extracts a GCash reference number from OCR recognized raw text.
 * GCash receipts typically format references as:
 * - "Ref No. 1029 3847 5612"
 * - "Reference No. 102938475612"
 * - "Ref: 0012 3456 7890"
 * - Or 12-13 consecutive / 4-4-4 grouped digits
 */
function extractGCashReferenceNumber(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;

  const normalized = rawText.replace(/\r?\n/g, ' ');

  // Pattern 1: Explicit "Ref", "Ref No", "Reference Number", "Ref #" label followed by numbers
  const labeledRegex = /(?:ref(?:erence)?\s*(?:no\.?|#|num(?:ber)?|id)?\s*[:\-\.]?\s*)([0-9\s]{8,20})/i;
  const match1 = normalized.match(labeledRegex);
  if (match1 && match1[1]) {
    const digits = match1[1].replace(/\D/g, '');
    if (digits.length >= 8 && digits.length <= 16) {
      return digits;
    }
  }

  // Pattern 2: Standard GCash 4-4-4 or 4-4-5 digit grouping (e.g., "1029 3847 5612")
  const groupedRegex = /\b(\d{4}\s+\d{4}\s+\d{4,5})\b/;
  const match2 = normalized.match(groupedRegex);
  if (match2 && match2[1]) {
    const digits = match2[1].replace(/\D/g, '');
    if (digits.length >= 12 && digits.length <= 13) {
      return digits;
    }
  }

  // Pattern 3: Standalone 12 or 13 digit number sequence
  const standaloneRegex = /\b(\d{12,13})\b/g;
  let match3;
  while ((match3 = standaloneRegex.exec(normalized)) !== null) {
    // Exclude common timestamps or phone numbers if possible
    const num = match3[1];
    if (!num.startsWith('09') && !num.startsWith('639')) {
      return num;
    }
  }

  // Pattern 4: Fallback any 8 to 14 digit sequence
  const fallbackRegex = /\b(\d{10,14})\b/;
  const match4 = normalized.match(fallbackRegex);
  if (match4 && match4[1]) {
    const num = match4[1];
    if (!num.startsWith('09') && !num.startsWith('639')) {
      return num;
    }
  }

  return null;
}

/**
 * Pre-processes an image via canvas (grayscale & contrast boost) for higher OCR accuracy.
 */
async function preprocessImageForOCR(imageSrc) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(imageSrc);
          return;
        }

        // Scale down large images to max 1600px width/height for fast OCR
        let width = img.width;
        let height = img.height;
        const maxDim = 1600;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);

        // Apply grayscale and threshold contrast to enhance numbers on GCash receipts
        const imgData = ctx.getImageData(0, 0, width, height);
        const data = imgData.data;
        for (let i = 0; i < data.length; i += 4) {
          const gray = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114);
          // Slight contrast boost
          const contrast = (gray - 128) * 1.25 + 128;
          const finalVal = Math.min(255, Math.max(0, contrast));
          data[i] = finalVal;
          data[i + 1] = finalVal;
          data[i + 2] = finalVal;
        }
        ctx.putImageData(imgData, 0, 0);
        resolve(canvas.toDataURL('image/jpeg', 0.9));
      } catch (e) {
        console.warn('[OCR Preprocessing] Canvas notice:', e);
        resolve(imageSrc);
      }
    };
    img.onerror = () => resolve(imageSrc);
    img.src = imageSrc;
  });
}

/**
 * Main OCR Scanner function for GCash payment proofs.
 * Can be triggered automatically upon file upload or manually via scan button.
 */
async function scanGcashReceiptOCR(imageSrc) {
  const badge = document.getElementById('ocr-status-badge');
  const refInput = document.getElementById('bw-gcash-ref');
  const previewBox = document.getElementById('bw-proof-preview');

  if (!imageSrc) return;

  // 1. Show Visual Scanning Status
  if (badge) {
    badge.style.display = 'inline-flex';
    badge.style.alignItems = 'center';
    badge.style.color = '#0284c7';
    badge.innerHTML = `
      <span class="ocr-spinner" style="display:inline-block; width:10px; height:10px; border:2px solid #0284c7; border-top-color:transparent; border-radius:50%; animation:spin 0.8s linear infinite; margin-right:4px;"></span>
      <span>Scanning receipt...</span>
    `;
  }

  // Add scanning beam class to preview if present
  if (previewBox) {
    previewBox.classList.add('ocr-scanning');
  }

  try {
    // 2. Check if Tesseract.js is loaded
    if (typeof window.Tesseract === 'undefined') {
      console.info('[OCR] Loading Tesseract.js library on demand...');
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
        script.async = true;
        script.onload = resolve;
        script.onerror = () => reject(new Error('Could not load OCR engine'));
        document.head.appendChild(script);
      });
    }

    if (typeof window.Tesseract === 'undefined') {
      throw new Error('OCR engine unavailable');
    }

    // 3. Preprocess image for maximum numerical contrast
    const processedSrc = await preprocessImageForOCR(imageSrc);

    // 4. Run Tesseract OCR with timeout protection (15 seconds max)
    const ocrPromise = window.Tesseract.recognize(processedSrc, 'eng', {
      logger: (m) => {
        if (m.status === 'recognizing text' && badge) {
          const progress = Math.round((m.progress || 0) * 100);
          badge.innerHTML = `
            <span class="ocr-spinner" style="display:inline-block; width:10px; height:10px; border:2px solid #0284c7; border-top-color:transparent; border-radius:50%; animation:spin 0.8s linear infinite; margin-right:4px;"></span>
            <span>Reading ${progress}%</span>
          `;
        }
      }
    });

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('OCR recognition timed out')), 15000)
    );

    const result = await Promise.race([ocrPromise, timeoutPromise]);
    const extractedText = (result && result.data && result.data.text) ? result.data.text : '';

    console.log('✅ [GCash OCR Extracted Text]:\n', extractedText);

    // 5. Extract GCash Reference Number
    const detectedRef = extractGCashReferenceNumber(extractedText);

    if (detectedRef) {
      if (refInput) {
        refInput.value = detectedRef;
        refInput.classList.remove('is-invalid');
        refInput.classList.add('is-valid');
      }
      if (window.AppState && window.AppState.bookingWizard) {
        window.AppState.bookingWizard.gcashRefNumber = detectedRef;
      }
      if (badge) {
        badge.style.display = 'inline-flex';
        badge.style.color = '#10b981';
        badge.style.fontWeight = '600';
        badge.innerHTML = `✓ OCR Found: <strong>${detectedRef}</strong>`;
      }
      if (typeof showToast === 'function') {
        showToast(`GCash Reference Number (${detectedRef}) detected via OCR!`, '🔍');
      }
    } else {
      if (badge) {
        badge.style.display = 'inline-flex';
        badge.style.color = 'var(--text-muted, #64748b)';
        badge.style.fontWeight = 'normal';
        badge.innerHTML = `<span>OCR completed. Please verify reference number.</span>`;
      }
    }
  } catch (error) {
    console.warn('[GCash OCR Notice]:', error.message);
    if (badge) {
      badge.style.display = 'inline-flex';
      badge.style.color = 'var(--text-muted, #64748b)';
      badge.innerHTML = `<span>Manual entry available.</span>`;
    }
  } finally {
    if (previewBox) {
      previewBox.classList.remove('ocr-scanning');
    }
  }
}

/**
 * Manual trigger for OCR scan from button
 */
function triggerManualOCR() {
  const currentProof = window.AppState && window.AppState.bookingWizard ? window.AppState.bookingWizard.proofOfPaymentUrl : null;
  if (!currentProof) {
    if (typeof showToast === 'function') {
      showToast('Please upload your GCash payment screenshot first.', 'ℹ️');
    }
    const fileInput = document.getElementById('bw-proof-file');
    if (fileInput) fileInput.click();
    return;
  }
  scanGcashReceiptOCR(currentProof);
}

window.extractGCashReferenceNumber = extractGCashReferenceNumber;
window.scanGcashReceiptOCR = scanGcashReceiptOCR;
window.triggerManualOCR = triggerManualOCR;
