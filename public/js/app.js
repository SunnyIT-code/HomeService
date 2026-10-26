const TOKEN_KEY = 'token';
const USER_KEY = 'user';

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function escapeHtml(value) {
  const d = document.createElement('div');
  d.textContent = value ?? '';
  return d.innerHTML;
}

function resolveApiUrl(url) {
  if (typeof window !== 'undefined' && typeof window.apiUrl === 'function') {
    return window.apiUrl(url);
  }
  const base = (typeof window !== 'undefined' && window.API_BASE_URL)
    ? window.API_BASE_URL.replace(/\/+$/, '')
    : '';
  const clean = url.startsWith('/') ? url : '/' + url;
  const path = clean.startsWith('/api/') || clean === '/api' ? clean : '/api' + clean;
  return base + path;
}

async function api(url, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  const token = getToken();

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const targetUrl = resolveApiUrl(url);

  const response = await fetch(targetUrl, {
    ...options,
    headers
  });

  let data;
  if (typeof window !== 'undefined' && typeof window.safeParseJson === 'function') {
    try {
      data = await window.safeParseJson(response);
    } catch (parseErr) {
      data = {
        success: false,
        message: parseErr.message || 'Invalid server response.'
      };
    }
  } else {
    data = await response.json().catch(() => ({
      success: false,
      message: 'Invalid server response.'
    }));
  }

  if (response.status === 401) {
    clearSession();

    if (!location.pathname.endsWith('login.html')) {
      location.href = 'login.html';
    }
  }

  return data;
}

function setMessage(el, message, success = false) {
  if (!el) return;

  el.textContent = message;
  el.className = `form-msg ${success ? 'success' : 'error'}`;
}

function initNav() {
  const toggle = document.getElementById('menuToggle');
  const nav = document.getElementById('mainNav');

  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      nav.classList.toggle('open');
    });
  }

  document.querySelectorAll('[data-logout]').forEach(btn => {
    btn.addEventListener('click', () => {
      clearSession();
      location.href = 'index.html';
    });
  });

  const auth = document.getElementById('authLinks');
  const user = document.getElementById('userLinks');

  if (auth && user) {
    const logged = !!getToken();

    auth.classList.toggle('hidden', logged);
    user.classList.toggle('hidden', !logged);
  }
}

function initSignup() {
  const form = document.getElementById('signupForm');

  if (!form) return;

  form.addEventListener('submit', async e => {
    e.preventDefault();

    const msg = document.getElementById('formMsg');
    const body = Object.fromEntries(new FormData(form));

    setMessage(msg, 'Creating your account...', true);

    try {
      const data = await api('/api/signup', {
        method: 'POST',
        body: JSON.stringify(body)
      });

      setMessage(msg, data.message, !!data.success);

      if (data.success) {
        setTimeout(() => {
          location.href = 'login.html';
        }, 900);
      }
    } catch {
      setMessage(msg, 'Unable to connect to server.');
    }
  });
}

function initLogin() {
  const form = document.getElementById('loginForm');

  if (!form) return;

  form.addEventListener('submit', async e => {
    e.preventDefault();

    const msg = document.getElementById('formMsg');
    const body = Object.fromEntries(new FormData(form));

    setMessage(msg, 'Signing you in...', true);

    try {
      const data = await api('/api/login', {
        method: 'POST',
        body: JSON.stringify(body)
      });

      if (data.success) {

        // Save login token and user information
        saveSession(data.token, data.user);

        setMessage(msg, 'Login successful!', true);

        setTimeout(() => {
          location.href = 'dashboard.html';
        }, 500);

      } else {
        setMessage(msg, data.message || 'Login failed.');
      }

    } catch {
      setMessage(msg, 'Unable to connect to server.');
    }
  });
}


/* =========================================
   BOOKING
========================================= */

function initBooking() {

  const form =
    document.getElementById('bookingForm');

  if (!form) return;


  if (!getToken()) {

    location.href = 'login.html';

    return;
  }


  /* =========================================
     SERVICE SELECTION
  ========================================= */

  const params =
    new URLSearchParams(location.search);

  const selectedService =
    params.get('service');

  const serviceInput =
    document.getElementById('serviceName');


  /*
     If user comes from a service
     Book Now button, automatically
     select that service.
  */

  if (
    serviceInput &&
    selectedService
  ) {

    const optionExists =
      [...serviceInput.options].some(
        option =>
          option.value ===
          selectedService
      );

    if (optionExists) {

      serviceInput.value =
        selectedService;
    }
  }


  /* =========================================
     DATE + TIME MINIMUM SETTING
  ========================================= */

  const date =
    document.getElementById('date');

  if (date) {

    const now =
      new Date();

    const localNow =
      new Date(
        now.getTime() -
        now.getTimezoneOffset() * 60000
      )
        .toISOString()
        .slice(0, 16);

    date.min =
      localNow;
  }


  /* =========================================
     BOOKING SUBMIT
  ========================================= */

  form.addEventListener(
    'submit',
    async e => {

      e.preventDefault();


      const msg =
        document.getElementById(
          'formMsg'
        );


      const body = {

        serviceName:
          serviceInput.value,

        phone:
          document.getElementById(
            'phone'
          ).value,

        address:
          document.getElementById(
            'address'
          ).value,

        // Selected Date + Time
        date:
          date.value
      };


      /* =========================================
         SERVICE VALIDATION
      ========================================= */

      if (!body.serviceName) {

        setMessage(
          msg,
          'Please select a service.'
        );

        return;
      }


      setMessage(
        msg,
        'Confirming booking...',
        true
      );


      try {

        const data =
          await api(
            '/api/book-service',
            {
              method: 'POST',

              body:
                JSON.stringify(
                  body
                )
            }
          );


        setMessage(
          msg,
          data.message,
          !!data.success
        );


        if (data.success) {

          setTimeout(() => {

            location.href =
              'dashboard.html';

          }, 900);
        }


      } catch {

        setMessage(
          msg,
          'Unable to connect to server.'
        );
      }

    }
  );
}


async function initDashboard() {

  const list =
    document.getElementById(
      'bookingList'
    );

  if (!list) return;


  // Check login token
  const token =
    getToken();


  if (!token) {

    alert(
      'Please login first.'
    );

    location.href =
      'login.html';

    return;
  }


  const user =
    getUser();


  const welcome =
    document.getElementById(
      'welcome'
    );


  if (user && welcome) {

    welcome.textContent =
      `Hello, ${user.name}`;
  }


  try {

    const data =
      await api(
        '/api/bookings'
      );


    if (!data.success) {

      list.innerHTML =
        '<div class="empty">Could not load bookings.</div>';

      return;
    }


    if (
      !data.bookings ||
      !data.bookings.length
    ) {

      list.innerHTML =
        '<div class="empty">No bookings yet. Choose a service to get started.</div>';

      return;
    }


    list.innerHTML =
      data.bookings
        .map(
          b => {

            // ==============================
            // FORMAT BOOKING DATE + TIME
            // ==============================

            const bookingDate =
              new Date(b.date);


            const formattedDate =
              bookingDate.toLocaleDateString(
                'en-IN',
                {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric'
                }
              );


            const formattedTime =
              bookingDate.toLocaleTimeString(
                'en-IN',
                {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: true
                }
              );


            return `
        <article class="booking-card">

          <div>

            <h3>
              ${escapeHtml(
                b.serviceName
              )}
            </h3>

            <p class="booking-meta">
              Date: ${formattedDate}
              · Time: ${formattedTime}
              · Phone: ${escapeHtml(
                b.phone
              )}
            </p>

            <p class="booking-meta">
              ${escapeHtml(
                b.address
              )}
            </p>

            <span class="status ${escapeHtml(
              b.status
            )}">
              ${escapeHtml(
                b.status
              )}
            </span>

          </div>

          ${
            b.status !== 'Cancelled' &&
            b.status !== 'Completed'
              ? `
                <button
                  class="cancel-btn"
                  data-cancel="${b._id}"
                >
                  Cancel
                </button>
              `
              : ''
          }

        </article>
      `;
          }
        )
        .join('');


    list
      .querySelectorAll(
        '[data-cancel]'
      )
      .forEach(btn => {

        btn.addEventListener(
          'click',
          async () => {

            if (
              !confirm(
                'Cancel this booking?'
              )
            ) {
              return;
            }


            const data =
              await api(
                `/api/bookings/${btn.dataset.cancel}/cancel`,
                {
                  method: 'PATCH'
                }
              );


            alert(
              data.message
            );


            if (data.success) {

              initDashboard();
            }

          }
        );

      });


  } catch {

    list.innerHTML =
      '<div class="empty">Unable to connect to server.</div>';
  }
}


document.addEventListener(
  'DOMContentLoaded',
  () => {

    initNav();

    initSignup();

    initLogin();

    initBooking();

    initDashboard();

  }
);