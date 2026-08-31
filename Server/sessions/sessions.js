const session = require('express-session');
const MongoStore = require('connect-mongo')(session);
const { SECRET_KEY, DB_URL } = require('../config/keys');


const sessionMiddleware = session({
    secret: SECRET_KEY,
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false },// Set false for local testing
    store: new MongoStore({
      url: DB_URL,
      collection: 'sessions'
    })})

  module.exports = sessionMiddleware;
  