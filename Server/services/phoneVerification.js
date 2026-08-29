const axios = require('axios');

async function verifyUser (firstName,lastName,phoneNumber,password){
try {

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const data = JSON.stringify({
        
            "mobile": phoneNumber,
            "templateId": 123456,
            "parameters": [
              {
                "name": "Code",
                "value": code
              }
            ]
        })          
    

    const config = {
        method: 'post',
        url: 'https://api.sms.ir/v1/send/verify',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/plain',
          'x-api-key': 'dYhw06ibuNrelKbf5GvlFxUXnZHqgpvEsjoTe7EZrRyW58CO'
        },
        data : data
      
    };

    

    const response = await axios(config);
      
    if (response.data.message === "موفق"){
        console.log(response.data)
            return code;
            
    } else {
        console.log(code)
        throw Error ("Verification code is incorect")
    }
        
    
} catch (error) {
    console.error("Verification failed:", error.message);
    throw error;
}
}

module.exports = {verifyUser};