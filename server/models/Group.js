const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Group name is required'],
            trim: true
        },
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        members: {
            type: [String],
            required: [true, 'Group members are required'],
            validate: {
                validator: function (arr) {
                    return Array.isArray(arr) && arr.length >= 2 && arr.length <= 6;
                },
                message: 'A group must have between 2 and 6 members'
            }
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model('Group', groupSchema);