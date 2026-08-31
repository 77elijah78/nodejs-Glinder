const User = require("../models/userModel");

const addDevices = async (buttonId, clientId) => {
    try {
        await User.updateOne(
            { clientId },
            { $push: { stats: { buttonId, state: 0 } } }
        );
    } catch (error) {
        console.error("Error adding device:", error);
    }
};

module.exports = addDevices;
