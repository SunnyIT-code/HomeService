const API = {
    toString() {
        const base = (typeof window !== 'undefined' && window.API_BASE_URL)
            ? window.API_BASE_URL.replace(/\/+$/, '')
            : '';
        return base + '/api';
    }
};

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

let adminToken =
    localStorage.getItem('adminToken');

let adminUser = null;


/* =========================================
   PAGE LOAD
========================================= */

document.addEventListener(
    'DOMContentLoaded',
    () => {

        initNavigation();

        loadSavedAdmin();

    }
);



/* =========================================
   NAVIGATION
========================================= */

function initNavigation() {

    const menuToggle =
        document.getElementById('menuToggle');

    const mainNav =
        document.getElementById('mainNav');


    if (menuToggle && mainNav) {

        menuToggle.addEventListener(
            'click',
            () => {

                mainNav.classList.toggle('open');

            }
        );

    }


    const logoutButton =
        document.getElementById('adminLogout');


    if (logoutButton) {

        logoutButton.addEventListener(
            'click',
            adminLogout
        );

    }

}



/* =========================================
   LOAD SAVED ADMIN
========================================= */

function loadSavedAdmin() {

    try {

        adminUser =
            JSON.parse(
                localStorage.getItem(
                    'adminUser'
                ) || 'null'
            );

    } catch {

        adminUser = null;

    }



    if (adminToken) {

        showAdminPanel();

        loadAdminData();

    } else {

        showLoginSection();

    }

}



/* =========================================
   ADMIN SIGNUP
========================================= */

const adminSignupForm =
    document.getElementById(
        'adminSignupForm'
    );


if (adminSignupForm) {

    adminSignupForm.addEventListener(
        'submit',
        async (e) => {

            e.preventDefault();


            const name =
                document.getElementById(
                    'signupName'
                ).value.trim();


            const email =
                document.getElementById(
                    'signupEmail'
                ).value.trim();


            const password =
                document.getElementById(
                    'signupPassword'
                ).value;


            const signupKey =
                document.getElementById(
                    'signupKey'
                ).value.trim();


            const message =
                document.getElementById(
                    'adminSignupMessage'
                );


            message.textContent =
                'Creating admin account...';

            message.className =
                'form-msg success';



            try {

                const response =
                    await fetch(
                        `${API}/admin/signup`,
                        {

                            method: 'POST',

                            headers: {
                                'Content-Type':
                                    'application/json'
                            },

                            body:
                                JSON.stringify({
                                    name,
                                    email,
                                    password,
                                    signupKey
                                })

                        }
                    );



                const data =
                    await parseResponse(response);



                message.textContent =
                    data.message ||
                    'Unable to create admin.';



                if (data.success) {

                    message.className =
                        'form-msg success';


                    adminSignupForm.reset();


                    alert(
                        'Admin account created successfully!'
                    );

                } else {

                    message.className =
                        'form-msg error';

                }



            } catch (error) {

                console.error(
                    'Admin Signup Error:',
                    error
                );


                message.textContent =
                    'Server connection error.';


                message.className =
                    'form-msg error';

            }

        }
    );

}



/* =========================================
   ADMIN LOGIN
========================================= */

const adminLoginForm =
    document.getElementById(
        'adminLoginForm'
    );


if (adminLoginForm) {

    adminLoginForm.addEventListener(
        'submit',
        async (e) => {

            e.preventDefault();


            const email =
                document.getElementById(
                    'adminEmail'
                ).value.trim();


            const password =
                document.getElementById(
                    'adminPassword'
                ).value;


            const message =
                document.getElementById(
                    'adminLoginMessage'
                );


            message.textContent =
                'Logging in...';

            message.className =
                'form-msg success';



            try {

                const response =
                    await fetch(
                        `${API}/admin/login`,
                        {

                            method: 'POST',

                            headers: {
                                'Content-Type':
                                    'application/json'
                            },

                            body:
                                JSON.stringify({
                                    email,
                                    password
                                })

                        }
                    );



                const data =
                    await parseResponse(response);



                if (!data.success) {

                    message.textContent =
                        data.message ||
                        'Invalid admin login.';

                    message.className =
                        'form-msg error';

                    return;

                }



                /* ==========================
                   SAVE ADMIN TOKEN
                ========================== */

                localStorage.setItem(
                    'adminToken',
                    data.token
                );


                adminToken =
                    data.token;



                /* ==========================
                   SAVE ADMIN USER
                ========================== */

                adminUser =
                    data.admin || {
                        email
                    };


                localStorage.setItem(
                    'adminUser',
                    JSON.stringify(
                        adminUser
                    )
                );



                message.textContent =
                    'Login successful!';

                message.className =
                    'form-msg success';



                setTimeout(
                    () => {

                        showAdminPanel();

                        loadAdminData();

                    },
                    400
                );



            } catch (error) {

                console.error(
                    'Admin Login Error:',
                    error
                );


                message.textContent =
                    'Server connection error.';

                message.className =
                    'form-msg error';

            }

        }
    );

}



/* =========================================
   SHOW LOGIN
========================================= */

function showLoginSection() {

    const loginSection =
        document.getElementById(
            'adminLoginSection'
        );


    const adminPanel =
        document.getElementById(
            'adminPanel'
        );


    const logoutButton =
        document.getElementById(
            'adminLogout'
        );


    if (loginSection) {

        loginSection.style.display =
            'block';

    }


    if (adminPanel) {

        adminPanel.style.display =
            'none';

    }


    if (logoutButton) {

        logoutButton.style.display =
            'none';

    }

}



/* =========================================
   SHOW ADMIN PANEL
========================================= */

function showAdminPanel() {

    const loginSection =
        document.getElementById(
            'adminLoginSection'
        );


    const adminPanel =
        document.getElementById(
            'adminPanel'
        );


    const logoutButton =
        document.getElementById(
            'adminLogout'
        );


    if (loginSection) {

        loginSection.style.display =
            'none';

    }


    if (adminPanel) {

        adminPanel.style.display =
            'block';

    }


    if (logoutButton) {

        logoutButton.style.display =
            'inline-block';

    }



    /* ==========================
       ADMIN NAME
    ========================== */

    const welcome =
        document.getElementById(
            'adminWelcome'
        );


    if (welcome) {

        if (
            adminUser &&
            adminUser.name
        ) {

            welcome.textContent =
                `Hello, ${adminUser.name}`;

        } else {

            welcome.textContent =
                'Hello, Admin';

        }

    }

}



/* =========================================
   ADMIN LOGOUT
========================================= */

function adminLogout() {

    localStorage.removeItem(
        'adminToken'
    );


    localStorage.removeItem(
        'adminUser'
    );


    adminToken = null;

    adminUser = null;


    showLoginSection();


    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });

}



/* =========================================
   LOAD ALL ADMIN DATA
========================================= */

async function loadAdminData() {

    if (!adminToken) {

        showLoginSection();

        return;

    }


    await loadStats();

    await loadWorkers();

    await loadUsers();

    await loadBookings();

}



/* =========================================
   LOAD STATS
========================================= */

async function loadStats() {

    try {

        const response =
            await fetch(
                `${API}/admin/stats`,
                {

                    headers: {

                        Authorization:
                            `Bearer ${adminToken}`

                    }

                }
            );



        if (response.status === 401) {

            adminLogout();

            return;

        }



        const data =
            await parseResponse(response);



        if (!data.success) {

            return;

        }



        const stats =
            data.stats || {};



        document.getElementById(
            'totalUsers'
        ).textContent =
            stats.totalUsers ??
            stats.users ??
            0;



        document.getElementById(
            'totalWorkers'
        ).textContent =
            stats.totalWorkers ??
            stats.workers ??
            0;



        document.getElementById(
            'totalBookings'
        ).textContent =
            stats.totalBookings ??
            stats.bookings ??
            0;



        document.getElementById(
            'pendingBookings'
        ).textContent =
            stats.pending ??
            0;



    } catch (error) {

        console.error(
            'Stats Error:',
            error
        );

    }

}



/* =========================================
   ADD WORKER
========================================= */

const workerForm =
    document.getElementById(
        'workerForm'
    );


if (workerForm) {

    workerForm.addEventListener(
        'submit',
        async (e) => {

            e.preventDefault();


            if (!adminToken) {

                alert(
                    'Please login as admin first.'
                );

                return;

            }



            const worker = {

                name:
                    document.getElementById(
                        'workerName'
                    ).value.trim(),

                email:
                    document.getElementById(
                        'workerEmail'
                    ).value.trim(),

                phone:
                    document.getElementById(
                        'workerPhone'
                    ).value.trim(),

                password:
                    document.getElementById(
                        'workerPassword'
                    ).value,

                service:
                    document.getElementById(
                        'workerService'
                    ).value.trim()

            };



            const message =
                document.getElementById(
                    'workerMessage'
                );


            message.textContent =
                'Adding worker...';

            message.className =
                'form-msg success';



            try {

                const response =
                    await fetch(
                        `${API}/admin/workers`,
                        {

                            method: 'POST',

                            headers: {

                                'Content-Type':
                                    'application/json',

                                Authorization:
                                    `Bearer ${adminToken}`

                            },

                            body:
                                JSON.stringify(
                                    worker
                                )

                        }
                    );



                if (response.status === 401) {

                    adminLogout();

                    return;

                }



                const data =
                    await parseResponse(response);



                message.textContent =
                    data.message ||
                    'Unable to add worker.';



                if (data.success) {

                    message.className =
                        'form-msg success';


                    workerForm.reset();


                    await loadWorkers();

                    await loadStats();

                } else {

                    message.className =
                        'form-msg error';

                }



            } catch (error) {

                console.error(
                    'Add Worker Error:',
                    error
                );


                message.textContent =
                    'Server connection error.';

                message.className =
                    'form-msg error';

            }

        }
    );

}



/* =========================================
   LOAD WORKERS
========================================= */

async function loadWorkers() {

    const container =
        document.getElementById(
            'workersList'
        );


    if (!container) {

        return;

    }



    try {

        const response =
            await fetch(
                `${API}/admin/workers`,
                {

                    headers: {

                        Authorization:
                            `Bearer ${adminToken}`

                    }

                }
            );



        if (response.status === 401) {

            adminLogout();

            return;

        }



        const data =
            await parseResponse(response);



        if (!data.success) {

            container.innerHTML =
                '<div class="empty">Unable to load workers.</div>';

            return;

        }



        const workers =
            data.workers || [];



        if (!workers.length) {

            container.innerHTML =
                '<div class="empty">No workers added yet.</div>';

            return;

        }



        container.innerHTML =
            workers.map(
                worker => `

                    <article class="booking-card">

                        <div>

                            <h3>
                                ${escapeHtml(
                                    worker.name
                                )}
                            </h3>


                            <p class="booking-meta">
                                Email:
                                ${escapeHtml(
                                    worker.email
                                )}
                            </p>


                            <p class="booking-meta">
                                Phone:
                                ${escapeHtml(
                                    worker.phone
                                )}
                            </p>


                            <p class="booking-meta">
                                Service:
                                ${escapeHtml(
                                    worker.service
                                )}
                            </p>


                            <p class="booking-meta">
                                Status:
                                ${escapeHtml(
                                    worker.status
                                )}
                            </p>


                            <button
                                class="cancel-btn"
                                type="button"
                                onclick="deleteWorker('${worker._id}')"
                            >
                                Delete Worker
                            </button>

                        </div>

                    </article>

                `
            ).join('');



    } catch (error) {

        console.error(
            'Load Workers Error:',
            error
        );


        container.innerHTML =
            '<div class="empty">Unable to connect to server.</div>';

    }

}



/* =========================================
   DELETE WORKER
========================================= */

async function deleteWorker(id) {

    if (
        !confirm(
            'Are you sure you want to delete this worker?'
        )
    ) {

        return;

    }



    try {

        const response =
            await fetch(
                `${API}/admin/workers/${id}`,
                {

                    method: 'DELETE',

                    headers: {

                        Authorization:
                            `Bearer ${adminToken}`

                    }

                }
            );



        if (response.status === 401) {

            adminLogout();

            return;

        }



        const data =
            await parseResponse(response);



        alert(
            data.message
        );



        if (data.success) {

            await loadWorkers();

            await loadStats();

        }



    } catch (error) {

        console.error(
            'Delete Worker Error:',
            error
        );

        alert(
            'Unable to connect to server.'
        );

    }

}



/* =========================================
   LOAD USERS
========================================= */

async function loadUsers() {

    const container =
        document.getElementById(
            'usersList'
        );


    if (!container) {

        return;

    }



    try {

        const response =
            await fetch(
                `${API}/admin/users`,
                {

                    headers: {

                        Authorization:
                            `Bearer ${adminToken}`

                    }

                }
            );



        if (response.status === 401) {

            adminLogout();

            return;

        }



        const data =
            await parseResponse(response);



        if (!data.success) {

            container.innerHTML =
                '<div class="empty">Unable to load customers.</div>';

            return;

        }



        const users =
            data.users || [];



        if (!users.length) {

            container.innerHTML =
                '<div class="empty">No customers found.</div>';

            return;

        }



        container.innerHTML =
            users.map(
                user => `

                    <article class="booking-card">

                        <div>

                            <h3>
                                ${escapeHtml(
                                    user.name
                                )}
                            </h3>


                            <p class="booking-meta">
                                Email:
                                ${escapeHtml(
                                    user.email
                                )}
                            </p>


                            <p class="booking-meta">
                                Joined:
                                ${
                                    user.createdAt
                                        ? new Date(
                                            user.createdAt
                                        ).toLocaleDateString(
                                            'en-IN'
                                        )
                                        : 'N/A'
                                }
                            </p>

                        </div>

                    </article>

                `
            ).join('');



    } catch (error) {

        console.error(
            'Load Users Error:',
            error
        );


        container.innerHTML =
            '<div class="empty">Unable to connect to server.</div>';

    }

}



/* =========================================
   LOAD BOOKINGS
========================================= */

async function loadBookings() {

    const container =
        document.getElementById(
            'bookingsList'
        );


    if (!container) {

        return;

    }



    try {

        const response =
            await fetch(
                `${API}/admin/bookings`,
                {

                    headers: {

                        Authorization:
                            `Bearer ${adminToken}`

                    }

                }
            );



        if (response.status === 401) {

            adminLogout();

            return;

        }



        const data =
            await parseResponse(response);



        if (!data.success) {

            container.innerHTML =
                '<div class="empty">Unable to load bookings.</div>';

            return;

        }



        const bookings =
            data.bookings || [];



        if (!bookings.length) {

            container.innerHTML =
                '<div class="empty">No bookings found.</div>';

            return;

        }



        container.innerHTML =
            bookings.map(
                booking => {

                    const bookingDate =
                        booking.date
                            ? new Date(
                                booking.date
                            ).toLocaleString(
                                'en-IN',
                                {
                                    dateStyle:
                                        'medium',
                                    timeStyle:
                                        'short'
                                }
                            )
                            : 'N/A';



                    return `

                        <article class="booking-card">

                            <div>


                                <h3>
                                    ${escapeHtml(
                                        booking.serviceName
                                    )}
                                </h3>


                                <p class="booking-meta">
                                    <strong>
                                        Customer:
                                    </strong>
                                    ${escapeHtml(
                                        booking.userName
                                    )}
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


                                <p class="booking-meta">
                                    <strong>
                                        Date & Time:
                                    </strong>
                                    ${bookingDate}
                                </p>


                                <p class="booking-meta">
                                    <strong>
                                        Worker:
                                    </strong>
                                    ${
                                        booking.workerName
                                            ? escapeHtml(
                                                booking.workerName
                                            )
                                            : 'Not Assigned'
                                    }
                                </p>



                                <!-- STATUS -->

                                <label>
                                    <strong>
                                        Booking Status:
                                    </strong>
                                </label>


                                <select
                                    onchange="
                                        changeBookingStatus(
                                            '${booking._id}',
                                            this.value
                                        )
                                    "
                                >

                                    <option
                                        value="Pending"
                                        ${
                                            booking.status ===
                                            'Pending'
                                                ? 'selected'
                                                : ''
                                        }
                                    >
                                        Pending
                                    </option>


                                    <option
                                        value="Confirmed"
                                        ${
                                            booking.status ===
                                            'Confirmed'
                                                ? 'selected'
                                                : ''
                                        }
                                    >
                                        Confirmed
                                    </option>


                                    <option
                                        value="Assigned"
                                        ${
                                            booking.status ===
                                            'Assigned'
                                                ? 'selected'
                                                : ''
                                        }
                                    >
                                        Assigned
                                    </option>


                                    <option
                                        value="On the Way"
                                        ${
                                            booking.status ===
                                            'On the Way'
                                                ? 'selected'
                                                : ''
                                        }
                                    >
                                        On the Way
                                    </option>


                                    <option
                                        value="Completed"
                                        ${
                                            booking.status ===
                                            'Completed'
                                                ? 'selected'
                                                : ''
                                        }
                                    >
                                        Completed
                                    </option>


                                    <option
                                        value="Cancelled"
                                        ${
                                            booking.status ===
                                            'Cancelled'
                                                ? 'selected'
                                                : ''
                                        }
                                    >
                                        Cancelled
                                    </option>

                                </select>



                                <br>
                                <br>



                                <!-- ASSIGN WORKER -->

                                <label>
                                    <strong>
                                        Assign Worker:
                                    </strong>
                                </label>


                                <select
                                    onchange="
                                        assignWorker(
                                            '${booking._id}',
                                            this.value
                                        )
                                    "
                                >

                                    <option value="">
                                        Select Worker
                                    </option>

                                </select>


                            </div>

                        </article>

                    `;

                }
            ).join('');



        /* Load worker options */

        const bookingCards =
            container.querySelectorAll(
                '.booking-card'
            );


        for (
            let i = 0;
            i < bookingCards.length;
            i++
        ) {

            const selects =
                bookingCards[i]
                    .querySelectorAll(
                        'select'
                    );


            const workerSelect =
                selects[1];


            if (workerSelect) {

                await loadWorkersForBooking(
                    workerSelect
                );

            }

        }



    } catch (error) {

        console.error(
            'Load Bookings Error:',
            error
        );


        container.innerHTML =
            '<div class="empty">Unable to connect to server.</div>';

    }

}



/* =========================================
   LOAD WORKERS FOR BOOKING
========================================= */

async function loadWorkersForBooking(
    select
) {

    try {

        const response =
            await fetch(
                `${API}/admin/workers`,
                {

                    headers: {

                        Authorization:
                            `Bearer ${adminToken}`

                    }

                }
            );



        const data =
            await parseResponse(response);



        if (!data.success) {

            return;

        }



        data.workers.forEach(
            worker => {

                const option =
                    document.createElement(
                        'option'
                    );


                option.value =
                    worker._id;


                option.textContent =
                    `${worker.name} - ${worker.service}`;


                select.appendChild(
                    option
                );

            }
        );



    } catch (error) {

        console.error(
            'Worker Select Error:',
            error
        );

    }

}



/* =========================================
   CHANGE BOOKING STATUS
========================================= */

async function changeBookingStatus(
    bookingId,
    status
) {

    try {

        const response =
            await fetch(
                `${API}/admin/bookings/${bookingId}/status`,
                {

                    method: 'PATCH',

                    headers: {

                        'Content-Type':
                            'application/json',

                        Authorization:
                            `Bearer ${adminToken}`

                    },

                    body:
                        JSON.stringify({
                            status
                        })

                }
            );



        if (response.status === 401) {

            adminLogout();

            return;

        }



        const data =
            await parseResponse(response);



        if (data.success) {

            await loadBookings();

            await loadStats();

        } else {

            alert(
                data.message ||
                'Unable to update status.'
            );

        }



    } catch (error) {

        console.error(
            'Status Error:',
            error
        );


        alert(
            'Unable to connect to server.'
        );

    }

}



/* =========================================
   ASSIGN WORKER
========================================= */

async function assignWorker(
    bookingId,
    workerId
) {

    if (!workerId) {

        return;

    }



    try {

        const response =
            await fetch(
                `${API}/admin/bookings/${bookingId}/assign`,
                {

                    method: 'PATCH',

                    headers: {

                        'Content-Type':
                            'application/json',

                        Authorization:
                            `Bearer ${adminToken}`

                    },

                    body:
                        JSON.stringify({
                            workerId
                        })

                }
            );



        if (response.status === 401) {

            adminLogout();

            return;

        }



        const data =
            await parseResponse(response);



        if (data.success) {

            alert(
                'Worker assigned successfully!'
            );


            await loadBookings();

            await loadStats();

        } else {

            alert(
                data.message ||
                'Unable to assign worker.'
            );

        }



    } catch (error) {

        console.error(
            'Assign Worker Error:',
            error
        );


        alert(
            'Unable to connect to server.'
        );

    }

}



/* =========================================
   ESCAPE HTML
========================================= */

function escapeHtml(value) {

    const div =
        document.createElement(
            'div'
        );


    div.textContent =
        value ?? '';


    return div.innerHTML;

}