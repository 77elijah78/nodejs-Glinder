const User = require("../models/userModel");

const updateDevices = async (name, value, clientId) => {
    try {
        await User.updateOne(
            { clientId, "stats.buttonId": name },
            { $set: { "stats.$.state": value } }
        );
    } catch (error) {
        console.error("Error updating device:", error);
    }
};

module.exports = updateDevices;
