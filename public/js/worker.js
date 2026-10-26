const WORKER_TOKEN_KEY = 'workerToken';
const WORKER_USER_KEY = 'workerUser';

function getWorkerApi(endpoint) {
    if (typeof window !== 'undefined' && typeof window.apiUrl === 'function') {
        return window.apiUrl(endpoint);
    }
    const base = (typeof window !== 'undefined' && window.API_BASE_URL)
        ? window.API_BASE_URL.replace(/\/+$/, '')
        : '';
    const clean = endpoint.startsWith('/') ? endpoint : '/' + endpoint;
    const path = clean.startsWith('/api/') || clean === '/api' ? clean : '/api' + clean;
    return base + path;
}

async function parseResponse(response) {
    if (typeof window !== 'undefined' && typeof window.safeParseJson === 'function') {
        return await window.safeParseJson(response);
    }
    const text = await response.text();
    try {
        return JSON.parse(text);
    } catch {
        if (text.trim().startsWith('<') || text.includes('<!DOCTYPE')) {
            throw new Error(`Server returned HTML (${response.status} ${response.statusText}). Check backend/tunnel connection.`);
        }
        throw new Error('Invalid JSON received from server.');
    }
}


document.addEventListener('DOMContentLoaded', () => {

    initWorkerNavigation();

    initWorkerLogin();

    checkWorkerLogin();

});



/* =========================
   NAVIGATION
========================= */

function initWorkerNavigation() {

    const toggle =
        document.getElementById('menuToggle');

    const nav =
        document.getElementById('mainNav');


    if (toggle && nav) {

        toggle.addEventListener('click', () => {

            nav.classList.toggle('open');

        });

    }


    const logout =
        document.getElementById('workerLogout');


    if (logout) {

        logout.addEventListener('click', () => {

            workerLogout();

        });

    }

}



/* =========================
   WORKER LOGIN
========================= */

function initWorkerLogin() {

    const form =
        document.getElementById('workerLoginForm');


    if (!form) {
        return;
    }


    form.addEventListener('submit', async (e) => {

        e.preventDefault();


        const email =
            document.getElementById('workerEmail').value.trim();

        const password =
            document.getElementById('workerPassword').value;


        const message =
            document.getElementById('workerLoginMessage');


        message.textContent =
            'Logging in...';

        message.className =
            'form-msg success';


        try {

            const response =
                await fetch(getWorkerApi('/api/worker/login'), {

                    method: 'POST',

                    headers: {
                        'Content-Type': 'application/json'
                    },

                    body: JSON.stringify({
                        email,
                        password
                    })

                });


            const data =
                await parseResponse(response);


            if (!data.success) {

                message.textContent =
                    data.message || 'Worker login failed.';

                message.className =
                    'form-msg error';

                return;

            }


            /*
             * Save worker token
             */

            localStorage.setItem(
                WORKER_TOKEN_KEY,
                data.token
            );


            /*
             * Save worker information
             */

            localStorage.setItem(
                WORKER_USER_KEY,
                JSON.stringify(data.worker || {})
            );


            message.textContent =
                'Login successful!';

            message.className =
                'form-msg success';


            setTimeout(() => {

                showWorkerDashboard();

                loadWorkerDashboard();

            }, 400);


        } catch (error) {

            console.error(
                'Worker login error:',
                error
            );


            message.textContent =
                'Unable to connect to server.';

            message.className =
                'form-msg error';

        }

    });

}



/* =========================
   CHECK LOGIN
========================= */

function checkWorkerLogin() {

    const token =
        localStorage.getItem(WORKER_TOKEN_KEY);


    if (!token) {

        showWorkerLogin();

        return;

    }


    showWorkerDashboard();

    loadWorkerDashboard();

}



/* =========================
   SHOW LOGIN
========================= */

function showWorkerLogin() {

    const login =
        document.getElementById('workerLoginSection');

    const dashboard =
        document.getElementById('workerDashboard');


    if (login) {

        login.style.display = 'flex';

    }


    if (dashboard) {

        dashboard.style.display = 'none';

    }

}



/* =========================
   SHOW DASHBOARD
========================= */

function showWorkerDashboard() {

    const login =
        document.getElementById('workerLoginSection');

    const dashboard =
        document.getElementById('workerDashboard');


    if (login) {

        login.style.display = 'none';

    }


    if (dashboard) {

        dashboard.style.display = 'block';

    }

}



/* =========================
   LOAD WORKER DASHBOARD
========================= */

async function loadWorkerDashboard() {

    const token =
        localStorage.getItem(WORKER_TOKEN_KEY);


    if (!token) {

        showWorkerLogin();

        return;

    }


    let worker = null;


    try {

        worker =
            JSON.parse(
                localStorage.getItem(
                    WORKER_USER_KEY
                ) || 'null'
            );

    } catch {

        worker = null;

    }


    /*
     * If worker information is missing,
     * get it from backend.
     */

    if (!worker || !worker.name) {

        try {

            const response =
                await fetch(getWorkerApi('/api/worker/me'), {

                    headers: {

                        'Authorization':
                            `Bearer ${token}`

                    }

                });


            if (response.status === 401) {

                workerLogout();

                return;

            }


            const data =
                await parseResponse(response);


            if (!data.success) {

                workerLogout();

                return;

            }


            worker =
                data.worker;


            localStorage.setItem(
                WORKER_USER_KEY,
                JSON.stringify(worker)
            );


        } catch (error) {

            console.error(
                'Worker profile error:',
                error
            );

            workerLogout();

            return;

        }

    }


    /*
     * Show actual worker name
     */

    const welcome =
        document.getElementById('workerWelcome');


    if (welcome) {

        welcome.textContent =
            `Hello, ${worker.name}`;

    }


    /*
     * Show worker service
     */

    const service =
        document.getElementById('workerService');


    if (service) {

        service.textContent =
            `Service: ${worker.service || 'All Services'}`;

    }


    /*
     * Load assigned bookings
     */

    await loadWorkerBookings(token);

}



/* =========================
   LOAD BOOKINGS
========================= */

async function loadWorkerBookings(token) {

    const list =
        document.getElementById('workerBookingList');


    try {

        const response =
            await fetch(getWorkerApi('/api/worker/bookings'), {

                headers: {

                    'Authorization':
                        `Bearer ${token}`

                }

            });


        if (response.status === 401) {

            workerLogout();

            return;

        }


        const data =
            await parseResponse(response);


        if (!data.success) {

            list.innerHTML =
                '<div class="empty">Unable to load bookings.</div>';

            return;

        }


        const bookings =
            data.bookings || [];


        updateWorkerStats(bookings);


        if (!bookings.length) {

            list.innerHTML =
                '<div class="empty">No bookings assigned to you yet.</div>';

            return;

        }


        list.innerHTML =
            bookings.map(booking => {

                const date =
                    new Date(booking.date);


                const formattedDate =
                    date.toLocaleString(
                        'en-IN',
                        {
                            dateStyle: 'medium',
                            timeStyle: 'short'
                        }
                    );


                return `

                    <article class="booking-card">

                        <div class="booking-info">

                            <h3>
                                ${escapeHtml(
                                    booking.serviceName
                                )}
                            </h3>


                            <p class="booking-meta">
                                <strong>Customer:</strong>
                                ${escapeHtml(
                                    booking.userName
                                )}
                            </p>


                            <p class="booking-meta">
                                <strong>Phone:</strong>
                                ${escapeHtml(
                                    booking.phone
                                )}
                            </p>


                            <p class="booking-meta">
                                <strong>Address:</strong>
                                ${escapeHtml(
                                    booking.address
                                )}
                            </p>


                            <p class="booking-meta">
                                <strong>Date & Time:</strong>
                                ${formattedDate}
                            </p>


                            <span class="status">
                                ${escapeHtml(
                                    booking.status
                                )}
                            </span>


                            <div class="worker-actions">

                                ${
                                    booking.status !== 'Completed' &&
                                    booking.status !== 'Cancelled'
                                    ? `

                                        <button
                                            class="primary-btn"
                                            type="button"
                                            onclick="updateWorkerStatus('${booking._id}', 'On the Way')"
                                        >
                                            On the Way
                                        </button>


                                        <button
                                            class="primary-btn"
                                            type="button"
                                            onclick="updateWorkerStatus('${booking._id}', 'Completed')"
                                        >
                                            Completed
                                        </button>

                                    `
                                    : ''
                                }

                            </div>

                        </div>

                    </article>

                `;

            }).join('');


    } catch (error) {

        console.error(
            'Worker bookings error:',
            error
        );


        list.innerHTML =
            '<div class="empty">Unable to connect to server.</div>';

    }

}



/* =========================
   WORKER STATS
========================= */

function updateWorkerStats(bookings) {

    const bookingCount =
        document.getElementById(
            'workerBookingCount'
        );


    const onWayCount =
        document.getElementById(
            'onWayCount'
        );


    const completedCount =
        document.getElementById(
            'workerCompletedCount'
        );


    const onWay =
        bookings.filter(
            booking =>
                booking.status === 'On the Way'
        ).length;


    const completed =
        bookings.filter(
            booking =>
                booking.status === 'Completed'
        ).length;


    if (bookingCount) {

        bookingCount.textContent =
            bookings.length;

    }


    if (onWayCount) {

        onWayCount.textContent =
            onWay;

    }


    if (completedCount) {

        completedCount.textContent =
            completed;

    }

}



/* =========================
   UPDATE BOOKING STATUS
========================= */

async function updateWorkerStatus(
    bookingId,
    status
) {

    const token =
        localStorage.getItem(
            WORKER_TOKEN_KEY
        );


    if (!token) {

        showWorkerLogin();

        return;

    }


    try {

        const response =
            await fetch(
                getWorkerApi(`/api/worker/bookings/${bookingId}/status`),
                {

                    method: 'PATCH',

                    headers: {

                        'Content-Type':
                            'application/json',

                        'Authorization':
                            `Bearer ${token}`

                    },

                    body: JSON.stringify({
                        status
                    })

                }
            );


        if (response.status === 401) {

            workerLogout();

            return;

        }


        const data =
            await parseResponse(response);


        alert(
            data.message ||
            'Booking status updated.'
        );


        if (data.success) {

            await loadWorkerBookings(token);

        }


    } catch (error) {

        console.error(error);

        alert(
            'Unable to update booking status.'
        );

    }

}



/* =========================
   LOGOUT
========================= */

function workerLogout() {

    localStorage.removeItem(
        WORKER_TOKEN_KEY
    );

    localStorage.removeItem(
        WORKER_USER_KEY
    );


    showWorkerLogin();

}



/* =========================
   HTML SAFETY
========================= */

function escapeHtml(value) {

    const div =
        document.createElement('div');


    div.textContent =
        value ?? '';


    return div.innerHTML;

}