require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const User = require('./models/User');
const Booking = require('./models/Booking');
const Worker = require('./models/Worker');
const Admin = require('./models/Admin');

const app = express();

const PORT = process.env.PORT || 3000;

const MONGO_URI =
    process.env.MONGO_URI ||
    'mongodb://127.0.0.1:27017/yoursolution';

const JWT_SECRET =
    process.env.JWT_SECRET ||
    'change-this-secret-key';

const ADMIN_EMAIL =
    (process.env.ADMIN_EMAIL ||
        'admin@yoursolution.com').toLowerCase();

const ADMIN_PASSWORD =
    process.env.ADMIN_PASSWORD ||
    'admin123';

const ADMIN_SIGNUP_KEY =
    process.env.ADMIN_SIGNUP_KEY ||
    'YS_ADMIN_2026';


/* =========================
   CORS CONFIGURATION
========================= */

const allowedOriginsEnv =
    process.env.ALLOWED_ORIGIN ||
    process.env.ALLOWED_ORIGINS ||
    process.env.FRONTEND_URL ||
    '';

const configuredOrigins = allowedOriginsEnv
    .split(',')
    .map(o => o.trim())
    .filter(Boolean);

app.use((req, res, next) => {
    const origin = req.headers.origin;

    let isAllowed = false;

    if (!origin) {
        // Direct non-browser requests (curl, server-to-server, health probes)
        isAllowed = true;
    } else if (configuredOrigins.includes(origin)) {
        // Explicitly matched user-configured origin
        isAllowed = true;
    } else if (/^https:\/\/[a-zA-Z0-9_.-]+\.netlify\.app$/.test(origin)) {
        // Any Netlify deployment origin
        isAllowed = true;
    } else if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        // Local development origin
        isAllowed = true;
    }

    if (origin && isAllowed) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Credentials', 'true');
    }

    res.setHeader(
        'Access-Control-Allow-Methods',
        'GET, POST, PUT, PATCH, DELETE, OPTIONS'
    );
    res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization, X-Requested-With, Accept'
    );

    if (req.method === 'OPTIONS') {
        return res.sendStatus(204);
    }

    next();
});


/* =========================
   MIDDLEWARE
========================= */

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, 'public')));


/* =========================
   HELPERS
========================= */

function validEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validPhone(phone) {
    return /^[0-9+\-\s()]{10,15}$/.test(phone);
}

function createToken(payload) {
    return jwt.sign(payload, JWT_SECRET, {
        expiresIn: '7d'
    });
}


/* =========================
   CUSTOMER AUTH
========================= */

function auth(req, res, next) {

    const header = req.headers.authorization || '';

    const token = header.startsWith('Bearer ')
        ? header.slice(7)
        : null;

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Please login first.'
        });
    }

    try {

        const decoded = jwt.verify(token, JWT_SECRET);

        if (decoded.role !== 'user') {
            return res.status(403).json({
                success: false,
                message: 'Customer access required.'
            });
        }

        req.user = decoded;

        next();

    } catch (error) {

        return res.status(401).json({
            success: false,
            message: 'Session expired. Please login again.'
        });
    }
}


/* =========================
   ADMIN AUTH
========================= */

function adminAuth(req, res, next) {

    const header = req.headers.authorization || '';

    const token = header.startsWith('Bearer ')
        ? header.slice(7)
        : null;

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Admin login required.'
        });
    }

    try {

        const decoded = jwt.verify(token, JWT_SECRET);

        if (decoded.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Admin access required.'
            });
        }

        req.admin = decoded;

        next();

    } catch (error) {

        return res.status(401).json({
            success: false,
            message: 'Admin session expired.'
        });
    }
}


/* =========================
   WORKER AUTH
========================= */

function workerAuth(req, res, next) {

    const header = req.headers.authorization || '';

    const token = header.startsWith('Bearer ')
        ? header.slice(7)
        : null;

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Worker login required.'
        });
    }

    try {

        const decoded = jwt.verify(token, JWT_SECRET);

        if (decoded.role !== 'worker') {
            return res.status(403).json({
                success: false,
                message: 'Worker access required.'
            });
        }

        req.worker = decoded;

        next();

    } catch (error) {

        return res.status(401).json({
            success: false,
            message: 'Worker session expired.'
        });
    }
}


/* =========================
   HEALTH CHECK
========================= */

app.get('/api/health', (req, res) => {

    const dbState = mongoose.connection.readyState;
    const dbStatus =
        dbState === 1
            ? 'connected'
            : dbState === 2
            ? 'connecting'
            : 'disconnected';

    res.json({
        success: true,
        message: 'Your Solution API is running.',
        timestamp: new Date().toISOString(),
        database: dbStatus,
        port: PORT
    });
});


/* =====================================================
   CUSTOMER
===================================================== */


/* ---------- SIGNUP ---------- */

app.post('/api/signup', async (req, res) => {

    try {

        const name = String(req.body.name || '').trim();
        const email = String(req.body.email || '')
            .trim()
            .toLowerCase();

        const password = String(req.body.password || '');

        if (!name || !email || !password) {

            return res.status(400).json({
                success: false,
                message: 'All fields are required.'
            });
        }

        if (name.length < 2) {

            return res.status(400).json({
                success: false,
                message: 'Name must contain at least 2 characters.'
            });
        }

        if (!validEmail(email)) {

            return res.status(400).json({
                success: false,
                message: 'Please enter a valid email.'
            });
        }

        if (password.length < 6) {

            return res.status(400).json({
                success: false,
                message: 'Password must be at least 6 characters.'
            });
        }

        const existingUser = await User.findOne({ email });

        if (existingUser) {

            return res.status(409).json({
                success: false,
                message: 'Email already registered. Please login.'
            });
        }

        const hashedPassword =
            await bcrypt.hash(password, 12);

        const user = await User.create({
            name,
            email,
            password: hashedPassword
        });

        res.status(201).json({

            success: true,

            message: 'Registration successful! Please login.',

            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }

        });

    } catch (error) {

        console.error('Signup Error:', error);

        res.status(500).json({
            success: false,
            message: 'Server error during signup.'
        });
    }
});


/* ---------- LOGIN ---------- */

app.post('/api/login', async (req, res) => {

    try {

        const email = String(req.body.email || '')
            .trim()
            .toLowerCase();

        const password = String(req.body.password || '');

        if (!email || !password) {

            return res.status(400).json({
                success: false,
                message: 'Email and password are required.'
            });
        }

        const user = await User.findOne({ email });

        if (
            !user ||
            !(await bcrypt.compare(password, user.password))
        ) {

            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        const token = createToken({
            id: user._id.toString(),
            role: 'user'
        });

        res.json({

            success: true,

            message: 'Login successful!',

            token,

            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }

        });

    } catch (error) {

        console.error('Login Error:', error);

        res.status(500).json({
            success: false,
            message: 'Server error during login.'
        });
    }
});


/* ---------- CURRENT USER ---------- */

app.get('/api/me', auth, async (req, res) => {

    try {

        const user = await User
            .findById(req.user.id)
            .select('-password');

        if (!user) {

            return res.status(404).json({
                success: false,
                message: 'User not found.'
            });
        }

        res.json({
            success: true,
            user
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: 'Failed to load profile.'
        });
    }
});


/* ---------- BOOK SERVICE ---------- */

app.post('/api/book-service', auth, async (req, res) => {

    try {

        const serviceName =
            String(req.body.serviceName || '').trim();

        const phone =
            String(req.body.phone || '').trim();

        const address =
            String(req.body.address || '').trim();

        const date =
            String(req.body.date || '');

        if (!serviceName || !phone || !address || !date) {

            return res.status(400).json({
                success: false,
                message: 'All booking fields are required.'
            });
        }

        if (!validPhone(phone)) {

            return res.status(400).json({
                success: false,
                message: 'Please enter a valid phone number.'
            });
        }

        /*
         * IMPORTANT:
         * Date + Time are now received from the user.
         *
         * Example:
         * 2026-10-07T10:30
         */

        const selectedDate = new Date(date);

        if (Number.isNaN(selectedDate.getTime())) {

            return res.status(400).json({
                success: false,
                message: 'Please select a valid date and time.'
            });
        }

        const now = new Date();

        if (selectedDate < now) {

            return res.status(400).json({
                success: false,
                message: 'Booking date and time cannot be in the past.'
            });
        }

        const user =
            await User.findById(req.user.id);

        if (!user) {

            return res.status(404).json({
                success: false,
                message: 'User not found.'
            });
        }

        const booking = await Booking.create({

            userId: user._id,

            userName: user.name,

            serviceName,

            phone,

            address,

            date: selectedDate,

            status: 'Pending'

        });

        res.status(201).json({

            success: true,

            message: 'Service booked successfully!',

            booking

        });

    } catch (error) {

        console.error('Booking Error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to book service.'
        });
    }
});


/* ---------- CUSTOMER BOOKINGS ---------- */

app.get('/api/bookings', auth, async (req, res) => {

    try {

        const bookings = await Booking
            .find({ userId: req.user.id })
            .populate(
                'workerId',
                'name phone service status'
            )
            .sort({
                date: -1,
                createdAt: -1
            });

        res.json({
            success: true,
            bookings
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: 'Failed to fetch bookings.'
        });
    }
});


/* ---------- CUSTOMER CANCEL ---------- */

app.patch('/api/bookings/:id/cancel', auth, async (req, res) => {

    try {

        const booking = await Booking.findOne({
            _id: req.params.id,
            userId: req.user.id
        });

        if (!booking) {

            return res.status(404).json({
                success: false,
                message: 'Booking not found.'
            });
        }

        if (
            booking.status === 'Completed' ||
            booking.status === 'Cancelled'
        ) {

            return res.status(400).json({
                success: false,
                message: 'This booking cannot be cancelled.'
            });
        }

        if (booking.workerId) {

            await Worker.findByIdAndUpdate(
                booking.workerId,
                {
                    status: 'Available'
                }
            );
        }

        booking.status = 'Cancelled';
        booking.updatedAt = new Date();

        await booking.save();

        res.json({

            success: true,

            message: 'Booking cancelled successfully.',

            booking

        });

    } catch (error) {

        console.error('Cancel Error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to cancel booking.'
        });
    }
});


/* =====================================================
   ADMIN
===================================================== */


/* ---------- ADMIN SIGNUP ---------- */

app.post('/api/admin/signup', async (req, res) => {

    try {

        const name =
            String(req.body.name || '').trim();

        const email =
            String(req.body.email || '')
                .trim()
                .toLowerCase();

        const password =
            String(req.body.password || '');

        const signupKey =
            String(req.body.signupKey || '');

        if (!name || !email || !password || !signupKey) {

            return res.status(400).json({
                success: false,
                message: 'All fields are required.'
            });
        }

        if (signupKey !== ADMIN_SIGNUP_KEY) {

            return res.status(403).json({
                success: false,
                message: 'Invalid admin registration key.'
            });
        }

        if (!validEmail(email)) {

            return res.status(400).json({
                success: false,
                message: 'Please enter a valid email.'
            });
        }

        if (password.length < 6) {

            return res.status(400).json({
                success: false,
                message: 'Password must be at least 6 characters.'
            });
        }

        const existingAdmin =
            await Admin.findOne({ email });

        if (existingAdmin) {

            return res.status(409).json({
                success: false,
                message: 'Admin account already exists.'
            });
        }

        const hashedPassword =
            await bcrypt.hash(password, 12);

        const admin = await Admin.create({

            name,

            email,

            password: hashedPassword

        });

        res.status(201).json({

            success: true,

            message: 'Admin account created successfully.',

            admin: {
                id: admin._id,
                name: admin.name,
                email: admin.email
            }

        });

    } catch (error) {

        console.error('Admin Signup Error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to create admin account.'
        });
    }
});


/* ---------- ADMIN LOGIN ---------- */

app.post('/api/admin/login', async (req, res) => {

    try {

        const email =
            String(req.body.email || '')
                .trim()
                .toLowerCase();

        const password =
            String(req.body.password || '');

        if (!email || !password) {

            return res.status(400).json({
                success: false,
                message: 'Email and password are required.'
            });
        }

        const admin =
            await Admin.findOne({ email });

        if (admin) {

            const passwordMatch =
                await bcrypt.compare(
                    password,
                    admin.password
                );

            if (!passwordMatch) {

                return res.status(401).json({
                    success: false,
                    message: 'Invalid admin email or password.'
                });
            }

            const token = createToken({

                id: admin._id.toString(),

                role: 'admin',

                email: admin.email

            });

            return res.json({

                success: true,

                message: 'Admin login successful.',

                token,

                admin: {

                    id: admin._id,

                    name: admin.name,

                    email: admin.email

                }

            });
        }

        if (
            email === ADMIN_EMAIL &&
            password === ADMIN_PASSWORD
        ) {

            const token = createToken({

                id: 'admin',

                role: 'admin',

                email: ADMIN_EMAIL

            });

            return res.json({

                success: true,

                message: 'Admin login successful.',

                token,

                admin: {

                    email: ADMIN_EMAIL

                }

            });
        }

        return res.status(401).json({

            success: false,

            message: 'Invalid admin email or password.'

        });

    } catch (error) {

        console.error('Admin Login Error:', error);

        res.status(500).json({

            success: false,

            message: 'Admin login failed.'

        });
    }
});


/* ---------- ADMIN STATS ---------- */

app.get('/api/admin/stats', adminAuth, async (req, res) => {

    try {

        const [
            totalUsers,
            totalWorkers,
            totalBookings,
            pending,
            confirmed,
            assigned,
            onTheWay,
            completed,
            cancelled
        ] = await Promise.all([

            User.countDocuments(),

            Worker.countDocuments(),

            Booking.countDocuments(),

            Booking.countDocuments({
                status: 'Pending'
            }),

            Booking.countDocuments({
                status: 'Confirmed'
            }),

            Booking.countDocuments({
                status: 'Assigned'
            }),

            Booking.countDocuments({
                status: 'On the Way'
            }),

            Booking.countDocuments({
                status: 'Completed'
            }),

            Booking.countDocuments({
                status: 'Cancelled'
            })

        ]);

        res.json({

            success: true,

            stats: {

                totalUsers,

                totalWorkers,

                totalBookings,

                pending,

                confirmed,

                assigned,

                onTheWay,

                completed,

                cancelled

            }

        });

    } catch (error) {

        console.error('Stats Error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to load statistics.'
        });
    }
});


/* ---------- ADMIN USERS ---------- */

app.get('/api/admin/users', adminAuth, async (req, res) => {

    try {

        const users = await User
            .find({}, '-password')
            .sort({
                createdAt: -1
            });

        res.json({
            success: true,
            users
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: 'Failed to fetch users.'
        });
    }
});


/* ---------- ADMIN WORKERS ---------- */

app.get('/api/admin/workers', adminAuth, async (req, res) => {

    try {

        const workers = await Worker
            .find({}, '-password')
            .sort({
                createdAt: -1
            });

        res.json({
            success: true,
            workers
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: 'Failed to fetch workers.'
        });
    }
});


/* ---------- ADD WORKER ---------- */

app.post('/api/admin/workers', adminAuth, async (req, res) => {

    try {

        const name =
            String(req.body.name || '').trim();

        const email =
            String(req.body.email || '')
                .trim()
                .toLowerCase();

        const phone =
            String(req.body.phone || '').trim();

        const password =
            String(req.body.password || '');

        const service =
            String(req.body.service || '').trim();

        if (
            !name ||
            !email ||
            !phone ||
            !password ||
            !service
        ) {

            return res.status(400).json({
                success: false,
                message: 'All worker fields are required.'
            });
        }

        if (!validEmail(email)) {

            return res.status(400).json({
                success: false,
                message: 'Please enter a valid worker email.'
            });
        }

        if (!validPhone(phone)) {

            return res.status(400).json({
                success: false,
                message: 'Please enter a valid phone number.'
            });
        }

        if (password.length < 6) {

            return res.status(400).json({
                success: false,
                message: 'Worker password must be at least 6 characters.'
            });
        }

        const existingWorker =
            await Worker.findOne({ email });

        if (existingWorker) {

            return res.status(409).json({
                success: false,
                message: 'Worker email already exists.'
            });
        }

        const hashedPassword =
            await bcrypt.hash(password, 12);

        const worker = await Worker.create({

            name,

            email,

            phone,

            password: hashedPassword,

            service,

            status: 'Available'

        });

        res.status(201).json({

            success: true,

            message: 'Worker added successfully.',

            worker: {

                id: worker._id,

                name: worker.name,

                email: worker.email,

                phone: worker.phone,

                service: worker.service,

                status: worker.status

            }

        });

    } catch (error) {

        console.error('Add Worker Error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to add worker.'
        });
    }
});


/* ---------- UPDATE WORKER ---------- */

app.patch('/api/admin/workers/:id', adminAuth, async (req, res) => {

    try {

        const worker =
            await Worker.findById(req.params.id);

        if (!worker) {

            return res.status(404).json({
                success: false,
                message: 'Worker not found.'
            });
        }

        if (req.body.name !== undefined) {

            worker.name =
                String(req.body.name).trim();
        }

        if (req.body.phone !== undefined) {

            worker.phone =
                String(req.body.phone).trim();
        }

        if (req.body.service !== undefined) {

            worker.service =
                String(req.body.service).trim();
        }

        if (
            req.body.status &&
            ['Available', 'Busy', 'Inactive']
                .includes(req.body.status)
        ) {

            worker.status =
                req.body.status;
        }

        if (
            req.body.password &&
            String(req.body.password).length >= 6
        ) {

            worker.password =
                await bcrypt.hash(
                    String(req.body.password),
                    12
                );
        }

        await worker.save();

        res.json({

            success: true,

            message: 'Worker updated successfully.',

            worker: {

                id: worker._id,

                name: worker.name,

                email: worker.email,

                phone: worker.phone,

                service: worker.service,

                status: worker.status

            }

        });

    } catch (error) {

        console.error('Update Worker Error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to update worker.'
        });
    }
});


/* ---------- DELETE WORKER ---------- */

app.delete('/api/admin/workers/:id', adminAuth, async (req, res) => {

    try {

        const worker =
            await Worker.findById(req.params.id);

        if (!worker) {

            return res.status(404).json({
                success: false,
                message: 'Worker not found.'
            });
        }

        const activeBookings =
            await Booking.countDocuments({

                workerId: worker._id,

                status: {
                    $in: [
                        'Assigned',
                        'On the Way'
                    ]
                }

            });

        if (activeBookings > 0) {

            return res.status(400).json({
                success: false,
                message:
                    'Worker has active bookings. Complete them before deleting.'
            });
        }

        await Booking.updateMany(

            {
                workerId: worker._id
            },

            {
                $set: {

                    workerId: null,

                    workerName: '',

                    workerPhone: '',

                    updatedAt: new Date()

                }
            }

        );

        await Worker.findByIdAndDelete(
            worker._id
        );

        res.json({

            success: true,

            message: 'Worker deleted successfully.'

        });

    } catch (error) {

        console.error('Delete Worker Error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to delete worker.'
        });
    }
});


/* ---------- ADMIN ALL BOOKINGS ---------- */

app.get('/api/admin/bookings', adminAuth, async (req, res) => {

    try {

        const bookings = await Booking

            .find()

            .populate(
                'userId',
                'name email'
            )

            .populate(
                'workerId',
                'name email phone service status'
            )

            .sort({
                date: -1,
                createdAt: -1
            });

        res.json({

            success: true,

            bookings

        });

    } catch (error) {

        console.error(
            'Admin Bookings Error:',
            error
        );

        res.status(500).json({

            success: false,

            message: 'Failed to fetch bookings.'

        });
    }
});


/* ---------- ADMIN CHANGE STATUS ---------- */

app.patch(
    '/api/admin/bookings/:id/status',
    adminAuth,
    async (req, res) => {

        try {

            const newStatus =
                String(req.body.status || '').trim();

            const allowedStatuses = [

                'Pending',

                'Confirmed',

                'Assigned',

                'On the Way',

                'Completed',

                'Cancelled'

            ];

            if (!allowedStatuses.includes(newStatus)) {

                return res.status(400).json({

                    success: false,

                    message: 'Invalid booking status.'

                });
            }

            const booking =
                await Booking.findById(req.params.id);

            if (!booking) {

                return res.status(404).json({

                    success: false,

                    message: 'Booking not found.'

                });
            }

            booking.status = newStatus;

            booking.updatedAt = new Date();

            await booking.save();

            if (
                booking.workerId &&
                (
                    newStatus === 'Completed' ||
                    newStatus === 'Cancelled'
                )
            ) {

                await Worker.findByIdAndUpdate(

                    booking.workerId,

                    {
                        status: 'Available'
                    }

                );
            }

            res.json({

                success: true,

                message:
                    `Booking status changed to ${newStatus}.`,

                booking

            });

        } catch (error) {

            console.error(
                'Status Error:',
                error
            );

            res.status(500).json({

                success: false,

                message: 'Failed to change booking status.'

            });
        }
    }
);


/* ---------- ADMIN ASSIGN WORKER ---------- */

app.patch(
    '/api/admin/bookings/:id/assign',
    adminAuth,
    async (req, res) => {

        try {

            const workerId =
                String(req.body.workerId || '').trim();

            if (!workerId) {

                return res.status(400).json({

                    success: false,

                    message: 'Worker ID is required.'

                });
            }

            const booking =
                await Booking.findById(req.params.id);

            if (!booking) {

                return res.status(404).json({

                    success: false,

                    message: 'Booking not found.'

                });
            }

            if (booking.status === 'Cancelled') {

                return res.status(400).json({

                    success: false,

                    message:
                        'Cancelled booking cannot be assigned.'

                });
            }

            const worker =
                await Worker.findById(workerId);

            if (!worker) {

                return res.status(404).json({

                    success: false,

                    message: 'Worker not found.'

                });
            }

            if (worker.status === 'Inactive') {

                return res.status(400).json({

                    success: false,

                    message:
                        'Inactive worker cannot be assigned.'

                });
            }

            const serviceMatches =
                worker.service === booking.serviceName ||
                worker.service.toLowerCase() ===
                'all services';

            if (!serviceMatches) {

                return res.status(400).json({

                    success: false,

                    message:
                        `This worker is assigned to ${worker.service}, not ${booking.serviceName}.`

                });
            }

            if (
                booking.workerId &&
                booking.workerId.toString() !==
                worker._id.toString()
            ) {

                await Worker.findByIdAndUpdate(

                    booking.workerId,

                    {
                        status: 'Available'
                    }

                );
            }

            booking.workerId =
                worker._id;

            booking.workerName =
                worker.name;

            booking.workerPhone =
                worker.phone;

            booking.status =
                'Assigned';

            booking.updatedAt =
                new Date();

            await booking.save();

            worker.status =
                'Busy';

            await worker.save();

            res.json({

                success: true,

                message:
                    `${worker.name} assigned successfully.`,

                booking

            });

        } catch (error) {

            console.error(
                'Assign Worker Error:',
                error
            );

            res.status(500).json({

                success: false,

                message: 'Failed to assign worker.'

            });
        }
    }
);


/* =====================================================
   WORKER
===================================================== */


/* ---------- WORKER LOGIN ---------- */

app.post('/api/worker/login', async (req, res) => {

    try {

        const email =
            String(req.body.email || '')
                .trim()
                .toLowerCase();

        const password =
            String(req.body.password || '');

        if (!email || !password) {

            return res.status(400).json({

                success: false,

                message:
                    'Email and password are required.'

            });
        }

        const worker =
            await Worker.findOne({ email });

        if (!worker) {

            return res.status(401).json({

                success: false,

                message:
                    'Invalid worker email or password.'

            });
        }

        if (worker.status === 'Inactive') {

            return res.status(403).json({

                success: false,

                message:
                    'Your worker account is inactive.'

            });
        }

        const passwordMatch =
            await bcrypt.compare(
                password,
                worker.password
            );

        if (!passwordMatch) {

            return res.status(401).json({

                success: false,

                message:
                    'Invalid worker email or password.'

            });
        }

        const token = createToken({

            id: worker._id.toString(),

            role: 'worker'

        });

        res.json({

            success: true,

            message:
                'Worker login successful.',

            token,

            worker: {

                id: worker._id,

                name: worker.name,

                email: worker.email,

                phone: worker.phone,

                service: worker.service,

                status: worker.status

            }

        });

    } catch (error) {

        console.error(
            'Worker Login Error:',
            error
        );

        res.status(500).json({

            success: false,

            message: 'Worker login failed.'

        });
    }
});


/* ---------- WORKER PROFILE ---------- */

app.get(
    '/api/worker/me',
    workerAuth,
    async (req, res) => {

        try {

            const worker =
                await Worker

                    .findById(req.worker.id)

                    .select('-password');

            if (!worker) {

                return res.status(404).json({

                    success: false,

                    message:
                        'Worker not found.'

                });
            }

            res.json({

                success: true,

                worker

            });

        } catch (error) {

            res.status(500).json({

                success: false,

                message:
                    'Failed to load worker profile.'

            });
        }
    }
);


/* ---------- WORKER BOOKINGS ---------- */

app.get(
    '/api/worker/bookings',
    workerAuth,
    async (req, res) => {

        try {

            const bookings =
                await Booking

                    .find({
                        workerId: req.worker.id
                    })

                    .populate(
                        'userId',
                        'name email'
                    )

                    .sort({
                        date: 1,
                        createdAt: -1
                    });

            res.json({

                success: true,

                bookings

            });

        } catch (error) {

            console.error(
                'Worker Bookings Error:',
                error
            );

            res.status(500).json({

                success: false,

                message:
                    'Failed to fetch worker bookings.'

            });
        }
    }
);


/* ---------- WORKER CHANGE STATUS ---------- */

app.patch(
    '/api/worker/bookings/:id/status',
    workerAuth,
    async (req, res) => {

        try {

            const newStatus =
                String(req.body.status || '').trim();

            const allowedStatuses = [

                'Confirmed',

                'Assigned',

                'On the Way',

                'Completed',

                'Cancelled'

            ];

            if (!allowedStatuses.includes(newStatus)) {

                return res.status(400).json({

                    success: false,

                    message: 'Invalid status.'

                });
            }

            const booking =
                await Booking.findOne({

                    _id: req.params.id,

                    workerId: req.worker.id

                });

            if (!booking) {

                return res.status(404).json({

                    success: false,

                    message:
                        'Assigned booking not found.'

                });
            }

            booking.status =
                newStatus;

            booking.updatedAt =
                new Date();

            await booking.save();

            if (
                newStatus === 'Completed' ||
                newStatus === 'Cancelled'
            ) {

                await Worker.findByIdAndUpdate(

                    req.worker.id,

                    {
                        status: 'Available'
                    }

                );

            } else {

                await Worker.findByIdAndUpdate(

                    req.worker.id,

                    {
                        status: 'Busy'
                    }

                );
            }

            res.json({

                success: true,

                message:
                    `Booking status changed to ${newStatus}.`,

                booking

            });

        } catch (error) {

            console.error(
                'Worker Status Error:',
                error
            );

            res.status(500).json({

                success: false,

                message:
                    'Failed to update booking status.'

            });
        }
    }
);


/* =====================================================
   API 404
===================================================== */

app.use((req, res, next) => {

    if (req.path.startsWith('/api/')) {

        return res.status(404).json({

            success: false,

            message: 'API route not found.'

        });
    }

    next();
});


/* =====================================================
   START SERVER
===================================================== */

async function startServer() {

    try {

        await mongoose.connect(MONGO_URI);

        console.log(
            'MongoDB Connected Successfully'
        );

        app.listen(PORT, () => {

            console.log(
                `Your Solution running at http://localhost:${PORT}`
            );

        });

    } catch (error) {

        console.error(
            'Database Connection Error:',
            error.message
        );

        process.exit(1);
    }
}

startServer();