import User from "../models/userModel";
const express = require('express');


const router = express.Router();
const user = User


router.post('/syncDB', async(req,res)=>{
    try {
        const user = await User.findOne(
    { clientId: req.params.clientId },
    { stats: 1, _id: 0 } 
  );

  if (!user) return res.status(404).json({ error: "User not found" });

  res.json(user.stats || []);
    } catch (error) {
        
    }
})