import User from "../models/userModel"


const addDevices = async (buttonId,clientId) => {
    let zero = 0
    try {
        await User.updateOne(
            { clientId: [clientId] },
            { $push: { stats:{buttonId,zero} } }
        );
    } catch (error) {
        console.error("Error adding device:", error);
    }
}


export default addDevices;