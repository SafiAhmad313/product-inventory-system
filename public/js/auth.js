$(function () {
  var THEME_KEY = 'pis_theme';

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

  // Redirect to dashboard if already authenticated
  $.getJSON('/api/auth/me').done(function () {
    window.location.replace('/index.html');
  });

  $('#loginForm').on('submit', function (e) {
    e.preventDefault();
    var username = $('#username').val().trim();
    var password = $('#password').val();
    var $err = $('#loginError');
    var $btn = $('#loginSubmitBtn');

    $err.addClass('d-none').text('');

    if (!username || !password) {
      $err.removeClass('d-none').text('Please enter both username and password.');
      return;
    }

    $btn.prop('disabled', true).text('Signing in...');

    $.ajax({
      url: '/api/auth/login',
      method: 'POST',
      contentType: 'application/json',
      data: JSON.stringify({ username: username, password: password }),
    })
      .done(function () {
        window.location.replace('/index.html');
      })
      .fail(function (xhr) {
        var msg = 'Invalid username or password.';
        if (xhr.responseJSON && xhr.responseJSON.error) {
          msg = xhr.responseJSON.error;
        }
        $err.removeClass('d-none').text(msg);
      })
      .always(function () {
        $btn.prop('disabled', false).text('Sign In');
      });
  });
});
