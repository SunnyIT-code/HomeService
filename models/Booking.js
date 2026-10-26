const mongoose = require('mongoose');

const BookingSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    userName: {
        type: String,
        required: true
    },

    serviceName: {
        type: String,
        required: true
    },

    phone: {
        type: String,
        required: true
    },

    address: {
        type: String,
        required: true
    },

    date: {
        type: Date,
        required: true
    },

    workerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Worker',
        default: null
    },

    workerName: {
        type: String,
        default: ''
    },

    workerPhone: {
        type: String,
        default: ''
    },

    status: {
        type: String,
        enum: [
            'Pending',
            'Confirmed',
            'Assigned',
            'On the Way',
            'Completed',
            'Cancelled'
        ],
        default: 'Pending'
    },

    createdAt: {
        type: Date,
        default: Date.now
    },

    updatedAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Booking', BookingSchema);