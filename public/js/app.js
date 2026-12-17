$(function () {
  var THEME_KEY = 'pis_theme';
  var MAX_IMAGE_BYTES = 500 * 1024;
  var productsCache = [];
  var dataTable = null;
  var pendingImageDataUrl = null;
  var pendingDeleteId = null;

  var formModal = new bootstrap.Modal(document.getElementById('productFormModal'));
  var viewModal = new bootstrap.Modal(document.getElementById('viewProductModal'));
  var zoomModal = new bootstrap.Modal(document.getElementById('imageZoomModal'));
  var deleteModal = new bootstrap.Modal(document.getElementById('deleteConfirmModal'));

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatMoney(val) {
    var num = Number(val || 0);
    return '$' + num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function statusBadge(status) {
    var map = {
      'In Stock': 'text-bg-success',
      'Low Stock': 'text-bg-warning',
      'Out of Stock': 'text-bg-danger',
      Discontinued: 'text-bg-secondary',
    };
    var cls = map[status] || 'text-bg-secondary';
    return '<span class="badge ' + cls + '">' + escapeHtml(status) + '</span>';
  }

  function showAlert(message, type) {
    var $alert = $('#pageAlert');
    $alert
      .removeClass('d-none alert-success alert-danger alert-warning alert-info')
      .addClass('alert-' + (type || 'info'));
    $('#pageAlertText').text(message);
  }

  $('#pageAlertClose').on('click', function () {
    $('#pageAlert').addClass('d-none');
  });

  // Dark mode
  function applyTheme(theme) {
    var next = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-bs-theme', next);
    $('#themeToggleBtn').text(next === 'dark' ? 'Light Mode' : 'Dark Mode');
  }

  applyTheme(localStorage.getItem(THEME_KEY) || 'light');

  $('#themeToggleBtn').on('click', function () {
    var current = document.documentElement.getAttribute('data-bs-theme');
    var next = current === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  });

  // Logout
  $('#logoutBtn').on('click', function () {
    $.ajax({ url: '/api/auth/logout', method: 'POST' }).always(function () {
      window.location.replace('/login.html');
    });
  });

  // Verify session on load
  function initSessionAndData() {
    $.getJSON('/api/auth/me')
      .done(function (res) {
        if (res && res.user) {
          $('#currentUserBadge')
            .text(res.user.fullName + ' (' + res.user.username + ')')
            .removeClass('d-none');
          loadProducts();
        } else {
          window.location.replace('/login.html');
        }
      })
      .fail(function () {
        window.location.replace('/login.html');
      });
  }

  function updateSummaryCards(products) {
    var totalProducts = products.length;
    var totalUnits = 0;
    var totalValue = 0;
    var lowOrOut = 0;

    for (var i = 0; i < products.length; i++) {
      var p = products[i];
      var qty = Number(p.quantity || 0);
      var price = Number(p.unit_price || 0);
      totalUnits += qty;
      totalValue += qty * price;
      if (p.status === 'Low Stock' || p.status === 'Out of Stock') {
        lowOrOut++;
      }
    }

    $('#cardTotalProducts').text(totalProducts.toLocaleString());
    $('#cardTotalUnits').text(totalUnits.toLocaleString());
    $('#cardTotalValue').text(formatMoney(totalValue));
    $('#cardLowStock').text(lowOrOut.toLocaleString());
  }

  function renderTable(products) {
    productsCache = products;
    updateSummaryCards(products);

    if (dataTable) {
      dataTable.clear();
      dataTable.rows.add(products);
      dataTable.draw();
      return;
    }

    dataTable = $('#productsTable').DataTable({
      data: products,
      pageLength: 10,
      lengthMenu: [5, 10, 25, 50],
      order: [[1, 'asc']],
      dom: "<'row mb-3'<'col-sm-12 col-md-6'l><'col-sm-12 col-md-6'f>>rt<'row mt-3'<'col-sm-12 col-md-5'i><'col-sm-12 col-md-7'p>>",
      buttons: [
        {
          extend: 'csvHtml5',
          text: 'Export CSV',
          className: 'btn btn-outline-success btn-sm',
          title: 'product-inventory',
          exportOptions: {
            columns: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          },
        },
        {
          extend: 'print',
          text: 'Print',
          className: 'btn btn-outline-secondary btn-sm',
          title: 'Product Inventory System',
          exportOptions: {
            columns: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          },
        },
      ],
      columns: [
        {
          data: 'image_data',
          orderable: false,
          searchable: false,
          render: function (data, type, row) {
            if (!data) return '';
            return (
              '<img src="' +
              escapeHtml(data) +
              '" alt="' +
              escapeHtml(row.name) +
              '" width="48" height="48" class="rounded border object-fit-cover js-zoom-img" role="button" data-id="' +
              escapeHtml(row.id) +
              '">'
            );
          },
        },
        {
          data: 'sku',
          render: function (data) {
            return '<span class="fw-semibold">' + escapeHtml(data) + '</span>';
          },
        },
        {
          data: 'name',
          render: function (data) {
            return escapeHtml(data);
          },
        },
        {
          data: 'category',
          render: function (data) {
            return escapeHtml(data);
          },
        },
        {
          data: 'brand',
          render: function (data) {
            return escapeHtml(data);
          },
        },
        {
          data: 'supplier',
          render: function (data) {
            return escapeHtml(data);
          },
        },
        {
          data: 'unit_price',
          render: function (data) {
            return formatMoney(data);
          },
        },
        {
          data: 'cost_price',
          render: function (data) {
            return formatMoney(data);
          },
        },
        {
          data: 'quantity',
          render: function (data) {
            return Number(data || 0).toLocaleString();
          },
        },
        {
          data: 'reorder_level',
          render: function (data) {
            return Number(data || 0).toLocaleString();
          },
        },
        {
          data: 'status',
          render: function (data, type) {
            if (type === 'filter' || type === 'sort' || type === 'export') {
              return data;
            }
            return statusBadge(data);
          },
        },
        {
          data: 'id',
          orderable: false,
          searchable: false,
          render: function (id) {
            return (
              '<div class="btn-group btn-group-sm" role="group">' +
              '<button type="button" class="btn btn-outline-info js-view-btn" data-id="' +
              escapeHtml(id) +
              '">View</button>' +
              '<button type="button" class="btn btn-outline-primary js-edit-btn" data-id="' +
              escapeHtml(id) +
              '">Edit</button>' +
              '<button type="button" class="btn btn-outline-danger js-delete-btn" data-id="' +
              escapeHtml(id) +
              '">Delete</button>' +
              '</div>'
            );
          },
        },
      ],
    });

    dataTable.buttons().container().appendTo('#tableButtonsContainer');
  }

  function loadProducts() {
    $.getJSON('/api/products')
      .done(function (res) {
        renderTable(res.products || []);
      })
      .fail(function (xhr) {
        if (xhr.status === 401) {
          window.location.replace('/login.html');
          return;
        }
        showAlert('Failed to load products from the server.', 'danger');
      });
  }

  // Status filter
  $('#statusFilter').on('change', function () {
    if (!dataTable) return;
    var val = $(this).val();
    if (!val) {
      dataTable.column(10).search('').draw();
    } else {
      dataTable.column(10).search('^' + $.fn.dataTable.util.escapeRegex(val) + '$', true, false).draw();
    }
  });

  function findProduct(id) {
    var numId = Number(id);
    for (var i = 0; i < productsCache.length; i++) {
      if (Number(productsCache[i].id) === numId) return productsCache[i];
    }
    return null;
  }

  // Image zoom popup
  $('#productsTable').on('click', '.js-zoom-img', function () {
    var product = findProduct($(this).data('id'));
    if (!product) return;
    $('#imageZoomModalLabel').text(product.name + ' (' + product.sku + ')');
    $('#zoomImage').attr('src', product.image_data);
    zoomModal.show();
  });

  // View modal
  $('#productsTable').on('click', '.js-view-btn', function () {
    var product = findProduct($(this).data('id'));
    if (!product) return;
    $('#viewImage').attr('src', product.image_data);
    $('#viewSku').text(product.sku);
    $('#viewName').text(product.name);
    $('#viewCategory').text(product.category);
    $('#viewBrand').text(product.brand);
    $('#viewSupplier').text(product.supplier);
    $('#viewUnitPrice').text(formatMoney(product.unit_price));
    $('#viewCostPrice').text(formatMoney(product.cost_price));
    $('#viewQuantity').text(Number(product.quantity).toLocaleString());
    $('#viewReorderLevel').text(Number(product.reorder_level).toLocaleString());
    $('#viewStatus').html(statusBadge(product.status));
    viewModal.show();
  });

  // Client-side image resize to under 500 KB
  function resizeImageToUnder500KB(file) {
    return new Promise(function (resolve, reject) {
      var allowed = ['image/jpeg', 'image/png', 'image/webp'];
      if (allowed.indexOf(file.type) === -1) {
        reject(new Error('Only JPG, PNG, or WebP images are allowed.'));
        return;
      }

      var reader = new FileReader();
      reader.onerror = function () {
        reject(new Error('Failed to read selected image file.'));
      };
      reader.onload = function (ev) {
        var img = new Image();
        img.onerror = function () {
          reject(new Error('Invalid or corrupted image file.'));
        };
        img.onload = function () {
          var maxDim = 1024;
          var width = img.width;
          var height = img.height;

          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          var outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          if (file.type === 'image/webp') outputType = 'image/webp';

          var canvas = document.createElement('canvas');
          var ctx = canvas.getContext('2d');

          function attemptEncode(w, h, mime, quality) {
            canvas.width = w;
            canvas.height = h;
            ctx.clearRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            return canvas.toDataURL(mime, quality);
          }

          function dataUrlByteSize(dataUrl) {
            var base64 = dataUrl.split(',')[1] || '';
            var padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
            return Math.floor((base64.length * 3) / 4) - padding;
          }

          var quality = 0.85;
          var dataUrl = attemptEncode(width, height, outputType, quality);
          var byteSize = dataUrlByteSize(dataUrl);

          // If PNG is still over 500 KB, convert to WebP/JPEG for efficient compression
          if (byteSize > MAX_IMAGE_BYTES && outputType === 'image/png') {
            outputType = 'image/webp';
            dataUrl = attemptEncode(width, height, outputType, quality);
            byteSize = dataUrlByteSize(dataUrl);
          }

          while (byteSize > MAX_IMAGE_BYTES && quality > 0.3) {
            quality -= 0.1;
            dataUrl = attemptEncode(width, height, outputType, quality);
            byteSize = dataUrlByteSize(dataUrl);
          }

          while (byteSize > MAX_IMAGE_BYTES && width > 240 && height > 240) {
            width = Math.round(width * 0.75);
            height = Math.round(height * 0.75);
            dataUrl = attemptEncode(width, height, outputType, 0.75);
            byteSize = dataUrlByteSize(dataUrl);
          }

          if (byteSize > MAX_IMAGE_BYTES) {
            reject(new Error('Could not compress image under 500 KB. Please choose a smaller image.'));
            return;
          }

          resolve({ dataUrl: dataUrl, byteSize: byteSize });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  $('#imageInput').on('change', function () {
    var file = this.files && this.files[0];
    if (!file) {
      pendingImageDataUrl = null;
      return;
    }

    $('#formError').addClass('d-none').text('');
    $('#imageInfo').text('Resizing image...');

    resizeImageToUnder500KB(file)
      .then(function (result) {
        pendingImageDataUrl = result.dataUrl;
        var kb = (result.byteSize / 1024).toFixed(1);
        $('#imagePreview').attr('src', result.dataUrl);
        $('#imagePreviewWrapper').removeClass('d-none');
        $('#imageInfo').text('Ready (' + kb + ' KB, under 500 KB limit).');
      })
      .catch(function (err) {
        pendingImageDataUrl = null;
        $('#imageInput').val('');
        $('#imagePreviewWrapper').addClass('d-none');
        $('#imageInfo').text('Select a JPG, PNG, or WebP image.');
        $('#formError').removeClass('d-none').text(err.message);
      });
  });

  // Open Add modal
  $('#addProductBtn').on('click', function () {
    $('#productForm')[0].reset();
    $('#productId').val('');
    pendingImageDataUrl = null;
    $('#productFormModalLabel').text('Add Product');
    $('#formError').addClass('d-none').text('');
    $('#imagePreviewWrapper').addClass('d-none');
    $('#imagePreview').attr('src', '');
    $('#imageInfo').text('Required for new products. Auto-resized under 500 KB.');
    formModal.show();
  });

  // Open Edit modal
  $('#productsTable').on('click', '.js-edit-btn', function () {
    var product = findProduct($(this).data('id'));
    if (!product) return;

    $('#productForm')[0].reset();
    $('#productId').val(product.id);
    $('#sku').val(product.sku);
    $('#name').val(product.name);
    $('#category').val(product.category);
    $('#brand').val(product.brand);
    $('#supplier').val(product.supplier);
    $('#unit_price').val(product.unit_price);
    $('#cost_price').val(product.cost_price);
    $('#quantity').val(product.quantity);
    $('#reorder_level').val(product.reorder_level);
    $('#status').val(product.status);

    pendingImageDataUrl = null;
    $('#productFormModalLabel').text('Edit Product: ' + product.sku);
    $('#formError').addClass('d-none').text('');
    $('#imagePreview').attr('src', product.image_data);
    $('#imagePreviewWrapper').removeClass('d-none');
    $('#imageInfo').text('Leave file input empty to keep existing image.');
    formModal.show();
  });

  // Submit Add / Edit
  $('#productForm').on('submit', function (e) {
    e.preventDefault();
    var id = $('#productId').val();
    var isEdit = Boolean(id);

    var payload = {
      sku: $('#sku').val().trim(),
      name: $('#name').val().trim(),
      category: $('#category').val().trim(),
      brand: $('#brand').val().trim(),
      supplier: $('#supplier').val().trim(),
      unit_price: Number($('#unit_price').val()),
      cost_price: Number($('#cost_price').val()),
      quantity: Number($('#quantity').val()),
      reorder_level: Number($('#reorder_level').val()),
      status: $('#status').val(),
    };

    if (pendingImageDataUrl) {
      payload.image_data = pendingImageDataUrl;
    }

    if (!isEdit && !payload.image_data) {
      $('#formError').removeClass('d-none').text('Please select a product image (JPG, PNG, or WebP).');
      return;
    }

    var $btn = $('#saveProductBtn');
    $btn.prop('disabled', true).text('Saving...');
    $('#formError').addClass('d-none').text('');

    $.ajax({
      url: isEdit ? '/api/products/' + encodeURIComponent(id) : '/api/products',
      method: isEdit ? 'PUT' : 'POST',
      contentType: 'application/json',
      data: JSON.stringify(payload),
    })
      .done(function () {
        formModal.hide();
        showAlert(isEdit ? 'Product updated successfully.' : 'Product added successfully.', 'success');
        loadProducts();
      })
      .fail(function (xhr) {
        if (xhr.status === 401) {
          window.location.replace('/login.html');
          return;
        }
        var msg = 'Failed to save product.';
        if (xhr.responseJSON && xhr.responseJSON.error) {
          msg = xhr.responseJSON.error;
        }
        $('#formError').removeClass('d-none').text(msg);
      })
      .always(function () {
        $btn.prop('disabled', false).text('Save Product');
      });
  });

  // Delete confirmation
  $('#productsTable').on('click', '.js-delete-btn', function () {
    var product = findProduct($(this).data('id'));
    if (!product) return;
    pendingDeleteId = product.id;
    $('#deleteProductName').text(product.name + ' (' + product.sku + ')');
    deleteModal.show();
  });

  $('#confirmDeleteBtn').on('click', function () {
    if (!pendingDeleteId) return;
    var $btn = $(this);
    $btn.prop('disabled', true).text('Deleting...');

    $.ajax({
      url: '/api/products/' + encodeURIComponent(pendingDeleteId),
      method: 'DELETE',
    })
      .done(function () {
        deleteModal.hide();
        showAlert('Product deleted successfully.', 'success');
        loadProducts();
      })
      .fail(function (xhr) {
        if (xhr.status === 401) {
          window.location.replace('/login.html');
          return;
        }
        deleteModal.hide();
        var msg = 'Failed to delete product.';
        if (xhr.responseJSON && xhr.responseJSON.error) {
          msg = xhr.responseJSON.error;
        }
        showAlert(msg, 'danger');
      })
      .always(function () {
        pendingDeleteId = null;
        $btn.prop('disabled', false).text('Delete');
      });
  });

  initSessionAndData();
});
