const { truncates } = require('bcryptjs');
const { clients } = require('../services/webSocketService')


async function getDevices(clientId) {
    try {
        const list = clients.get(clientId);
  if (!Array.isArray(list)) return { esp: 0, app: 0 };

  let espCount = 0;
  let appCount = 0;

  for (const item of list) {
    let userAgent = null;

    
    if (typeof item === 'string') {
      userAgent = item;
    }

    
    else if (item && typeof item === 'object' && 'userAgent' in item) {
      userAgent = item.userAgent;
    }

    
    if (typeof userAgent === 'string') {
      const ua = userAgent.toLowerCase();
      if (ua.includes('insomnia/11.5.0')) espCount++;
      if (ua.includes('okhttp/4.12.0')) appCount++;
    }
  }
    const esp = espCount;
    const app = appCount
    console.log(esp,app)
  return { esp, app };
        
    } catch (error) { 
      console.log(error)
        
    }
    
}

module.exports = {getDevices}