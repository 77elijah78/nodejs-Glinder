const User = require("../models/userModel");

const removeDevices = async (name, clientId) => {
    try {
        await User.updateOne(
            { clientId },
            { $pull: { stats: { buttonId: name } } }
        );
    } catch (error) {
        console.error("Error removing device:", error);
    }
};

module.exports = removeDevices;
