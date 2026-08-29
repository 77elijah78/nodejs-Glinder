const express = require('express');
const { registerUser, loginUser } = require('../services/authService');
const { verify } = require('jsonwebtoken');
const {verifyUser}= require('../services/phoneVerification')
const User = require('../models/userModel');
const { stringify } = require('uuid');
const { getDevices } = require('../services/countDevices')

const router1 = express.Router();

const verificationStore = {}

router1.post('/signup', async (req, res) => {
    try {
      const { firstName, lastName, phoneNumber, password } = req.body;
        const existingUser = await User.findOne({phoneNumber});
        if(existingUser){
          throw new Error('User already exists')
        } 
        const code = await verifyUser(firstName, lastName, phoneNumber, password);
        
        verificationStore[phoneNumber] = {firstName,lastName,password,code};
        res.json({verification: "set"})
        console.log("Verification code sent");
        console.log(code)
    } catch (error) {
        res.status(400).json({ error: error.message });
        console.log(`phoneNumber: ${req.body.phoneNumber} is failed to Register`  );
    }
});

router1.post('/login', async (req, res) => {
  try {
    const userAgent = req.headers['user-agent'];
    console.log(userAgent)
    const { user, token } = await loginUser(req.body.phoneNumber, req.body.password);

    res.setHeader('x-auth-token', token);
    res.setHeader('Access-Control-Expose-Headers', 'x-auth-token');

    res.status(200).json({ token , user }); 
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router1.post('/verification',async (req,res)=>{
  try {
    
    const {phoneNumber,code} = req.body;
    const storeCode = verificationStore[phoneNumber]?.code;
    const{firstName,lastName,password} = verificationStore[phoneNumber];
    
    if(storeCode == code){
      const user = await registerUser(firstName, lastName, phoneNumber, password);
      delete verificationStore[phoneNumber];
      return res.json({message: "موفق"})
    }
    throw Error ("Verification code is incorect")
    
  }
  catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router1.post('/getcondevices',async (req,res)=>{
try {

  const { esp , app } = await getDevices(req.body.clientId)
  res.json(esp)
} catch (error) {
}
}) 

module.exports = router1;
