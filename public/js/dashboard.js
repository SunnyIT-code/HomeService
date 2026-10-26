function getDashboardApi(endpoint) {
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

    loadCustomerDashboard();

});


async function loadCustomerDashboard() {

    const token = localStorage.getItem('token');

    if (!token) {

        window.location.href = 'login.html';

        return;
    }


    /*
        Get logged-in customer information
    */

    let user = null;

    try {

        user = JSON.parse(
            localStorage.getItem('user')
        );

    } catch (error) {

        user = null;

    }


    /*
        Show actual logged-in customer's name
    */

    const welcome = document.getElementById('welcome');

    if (welcome && user && user.name) {

        welcome.textContent =
            `Hello, ${user.name}`;

    }


    /*
        Load bookings
    */

    try {

        const response = await fetch(
            getDashboardApi('/api/bookings'),
            {
                headers: {
                    'Authorization':
                        `Bearer ${token}`
                }
            }
        );


        const data = await parseResponse(response);


        if (!data.success) {

            document.getElementById(
                'bookingList'
            ).innerHTML =
                '<div class="empty">Unable to load bookings.</div>';

            return;
        }


        const bookings =
            data.bookings || [];


        /*
            Statistics
        */

        const bookingCount =
            document.getElementById(
                'bookingCount'
            );

        const activeCount =
            document.getElementById(
                'activeCount'
            );

        const completedCount =
            document.getElementById(
                'completedCount'
            );


        if (bookingCount) {

            bookingCount.textContent =
                bookings.length;

        }


        const activeBookings =
            bookings.filter(
                booking =>
                    booking.status !== 'Completed' &&
                    booking.status !== 'Cancelled'
            );


        const completedBookings =
            bookings.filter(
                booking =>
                    booking.status === 'Completed'
            );


        if (activeCount) {

            activeCount.textContent =
                activeBookings.length;

        }


        if (completedCount) {

            completedCount.textContent =
                completedBookings.length;

        }


        /*
            No bookings
        */

        const list =
            document.getElementById(
                'bookingList'
            );


        if (!bookings.length) {

            list.innerHTML = `
                <div class="empty">

                    <h3>
                        No bookings yet
                    </h3>

                    <p>
                        Choose a service and create your first booking.
                    </p>

                    <a
                        href="index.html#services"
                        class="primary-btn"
                    >
                        Book a Service
                    </a>

                </div>
            `;

            return;
        }


        /*
            Display bookings
        */

        list.innerHTML =
            bookings.map(
                booking => {

                    const date =
                        new Date(
                            booking.date
                        );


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

                                    <strong>
                                        Date:
                                    </strong>

                                    ${formattedDate}

                                </p>


                                <p class="booking-meta">

                                    <strong>
                                        Phone:
                                    </strong>

                                    ${escapeHtml(
                                        booking.phone
                                    )}

                                </p>


                                <p class="booking-meta">

                                    <strong>
                                        Address:
                                    </strong>

                                    ${escapeHtml(
                                        booking.address
                                    )}

                                </p>


                                ${
                                    booking.workerName
                                        ? `
                                            <p class="booking-meta">

                                                <strong>
                                                    Worker:
                                                </strong>

                                                ${escapeHtml(
                                                    booking.workerName
                                                )}

                                            </p>
                                        `
                                        : ''
                                }


                                ${
                                    booking.workerPhone
                                        ? `
                                            <p class="booking-meta">

                                                <strong>
                                                    Worker Phone:
                                                </strong>

                                                ${escapeHtml(
                                                    booking.workerPhone
                                                )}

                                            </p>
                                        `
                                        : ''
                                }


                                <span class="status ${escapeHtml(
                                    booking.status
                                )}">

                                    ${escapeHtml(
                                        booking.status
                                    )}

                                </span>

                            </div>


                            ${
                                booking.status !== 'Completed' &&
                                booking.status !== 'Cancelled'
                                    ? `
                                        <button
                                            class="cancel-btn"
                                            data-cancel="${booking._id}"
                                        >
                                            Cancel Booking
                                        </button>
                                    `
                                    : ''
                            }

                        </article>

                    `;

                }
            ).join('');


        /*
            Cancel buttons
        */

        document
            .querySelectorAll('[data-cancel]')
            .forEach(button => {

                button.addEventListener(
                    'click',
                    () => cancelBooking(
                        button.dataset.cancel
                    )
                );

            });


    } catch (error) {

        console.error(error);

        document.getElementById(
            'bookingList'
        ).innerHTML = `
            <div class="empty">

                Unable to connect to server.

            </div>
        `;

    }

}


/*
    Cancel booking
*/

async function cancelBooking(id) {

    const confirmCancel =
        confirm(
            'Are you sure you want to cancel this booking?'
        );


    if (!confirmCancel) {

        return;

    }


    const token =
        localStorage.getItem('token');


    try {

        const response =
            await fetch(
                getDashboardApi(`/api/bookings/${id}/cancel`),
                {
                    method: 'PATCH',

                    headers: {
                        'Authorization':
                            `Bearer ${token}`
                    }
                }
            );


        const data =
            await parseResponse(response);


        alert(
            data.message ||
            'Booking updated.'
        );


        if (data.success) {

            loadCustomerDashboard();

        }

    } catch (error) {

        alert(
            'Unable to connect to server.'
        );

    }

}


/*
    HTML safety
*/

function escapeHtml(value) {

    const div =
        document.createElement('div');

    div.textContent =
        value ?? '';

    return div.innerHTML;

}