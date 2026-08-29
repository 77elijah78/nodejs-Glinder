import User from "../models/userModel";


const removeDevices = async (name,clientId) => {
    try {
        await User.updateOne(
            { clientId: [clientId] },
            { $pop: { [name]: 1 } }
        );
    } catch (error) {
        console.error("Error removing device:", error);
    }   }


    export default removeDevices;