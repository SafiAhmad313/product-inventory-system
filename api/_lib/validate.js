const ALLOWED_STATUSES = new Set([
  'In Stock',
  'Low Stock',
  'Out of Stock',
  'Discontinued',
]);

const MAX_IMAGE_BYTES = 500 * 1024; // 500 KB

function cleanString(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

function validateImageDataUrl(imageData) {
  if (typeof imageData !== 'string' || !imageData.trim()) {
    return { valid: false, error: 'Product image is required.' };
  }

  const match = imageData.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return {
      valid: false,
      error: 'Image must be a valid JPG, PNG, or WebP file.',
    };
  }

  const declaredType = match[1];
  const base64Body = match[2];
  const buffer = Buffer.from(base64Body, 'base64');

  if (buffer.length === 0) {
    return { valid: false, error: 'Uploaded image is empty.' };
  }

  if (buffer.length > MAX_IMAGE_BYTES) {
    return {
      valid: false,
      error: 'Image exceeds the 500 KB server limit after compression.',
    };
  }

  // Verify actual binary magic bytes match declared MIME type
  let magicValid = false;
  if (declaredType === 'jpeg') {
    magicValid = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  } else if (declaredType === 'png') {
    magicValid =
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a;
  } else if (declaredType === 'webp') {
    magicValid =
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  }

  if (!magicValid) {
    return {
      valid: false,
      error: 'Image file signature does not match JPG, PNG, or WebP.',
    };
  }

  return { valid: true, value: imageData };
}

function validateProductPayload(body, { requireImage = true } = {}) {
  const errors = [];
  if (!body || typeof body !== 'object') {
    return { valid: false, errors: ['Invalid JSON request body.'] };
  }

  const sku = cleanString(body.sku).toUpperCase();
  const name = cleanString(body.name);
  const category = cleanString(body.category);
  const brand = cleanString(body.brand);
  const supplier = cleanString(body.supplier);
  const status = cleanString(body.status);

  if (!sku || sku.length < 2 || sku.length > 50 || !/^[A-Z0-9_-]+$/.test(sku)) {
    errors.push('SKU must be 2-50 characters using letters, numbers, hyphens, or underscores.');
  }
  if (!name || name.length < 2 || name.length > 150) {
    errors.push('Product name must be between 2 and 150 characters.');
  }
  if (!category || category.length < 2 || category.length > 80) {
    errors.push('Category must be between 2 and 80 characters.');
  }
  if (!brand || brand.length < 1 || brand.length > 80) {
    errors.push('Brand must be between 1 and 80 characters.');
  }
  if (!supplier || supplier.length < 2 || supplier.length > 120) {
    errors.push('Supplier must be between 2 and 120 characters.');
  }

  const unitPrice = Number(body.unit_price);
  if (!Number.isFinite(unitPrice) || unitPrice < 0 || unitPrice > 99999999.99) {
    errors.push('Unit price must be a number between 0 and 99,999,999.99.');
  }

  const costPrice = Number(body.cost_price);
  if (!Number.isFinite(costPrice) || costPrice < 0 || costPrice > 99999999.99) {
    errors.push('Cost price must be a number between 0 and 99,999,999.99.');
  }

  const quantity = Number(body.quantity);
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 10000000) {
    errors.push('Quantity must be a whole number between 0 and 10,000,000.');
  }

  const reorderLevel = Number(body.reorder_level);
  if (!Number.isInteger(reorderLevel) || reorderLevel < 0 || reorderLevel > 10000000) {
    errors.push('Reorder level must be a whole number between 0 and 10,000,000.');
  }

  if (!ALLOWED_STATUSES.has(status)) {
    errors.push('Status must be one of: In Stock, Low Stock, Out of Stock, Discontinued.');
  }

  let imageValue = null;
  if (body.image_data !== undefined && body.image_data !== null && body.image_data !== '') {
    const imgCheck = validateImageDataUrl(body.image_data);
    if (!imgCheck.valid) {
      errors.push(imgCheck.error);
    } else {
      imageValue = imgCheck.value;
    }
  } else if (requireImage) {
    errors.push('Product image is required (JPG, PNG, or WebP under 500 KB).');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      sku,
      name,
      category,
      brand,
      supplier,
      unit_price: Math.round(unitPrice * 100) / 100,
      cost_price: Math.round(costPrice * 100) / 100,
      quantity,
      reorder_level: reorderLevel,
      status,
      image_data: imageValue,
    },
  };
}

module.exports = {
  ALLOWED_STATUSES,
  MAX_IMAGE_BYTES,
  cleanString,
  validateImageDataUrl,
  validateProductPayload,
};
