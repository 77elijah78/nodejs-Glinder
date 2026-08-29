const session = require('express-session');
const MongoStore = require('connect-mongo')(session);


const sessionMiddleware = session({
    secret: 'your_secret_key',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false },// Set false for local testing
    store: new MongoStore({
      url: "mongodb://localhost:27017/websocketDB",
      collection: 'sessions'
    })})

  module.exports = sessionMiddleware;
  