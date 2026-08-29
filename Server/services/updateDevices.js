import User from "../models/userModel";     


const updateDevices = async (name, value, clientId) => {
    try {
        await User.updateOne()(
            { clientId: [clientId] },
            { $set: { [name]: value } }
        );
    } catch (error) {
        console.error("Error updating device:", error);
    }}

    export default updateDevices;