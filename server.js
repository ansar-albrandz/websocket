// const express = require('express');
// const http = require('http');
// const WebSocket = require('ws');

// const app = express();
// const server = http.createServer(app);
// const wss = new WebSocket.Server({ server });

// const PORT = 3000;

// // Store connected clients
// const clients = {
//   drivers: new Map(),         // driverId -> WebSocket
//   users: new Map(),           // userId -> WebSocket
//   subscriptions: new Map(),   // userId -> driverId
// };

// wss.on('connection', (ws) => {
//   console.log('Client connected');

//   // Listen for messages from clients
//   ws.on('message', (data) => {
//     try {
//       const msg = JSON.parse(data);

//       switch (msg.type) {

//         // Register Driver
//         case 'register_driver':
//           ws.role = 'driver';
//           ws.driverId = msg.driverId;
//           clients.drivers.set(msg.driverId, ws);
//           console.log(`Driver registered: ${msg.driverId}`);
//           break;

//         // Register User
//         case 'register_user':
//           ws.role = 'user';
//           ws.userId = msg.userId;
//           clients.users.set(msg.userId, ws);
//           console.log(`User registered: ${msg.userId}`);
//           break;

//         // User subscribes to driver
//         case 'subscribe':
//           clients.subscriptions.set(msg.userId, msg.driverId);
//           console.log(`User ${msg.userId} subscribed to driver ${msg.driverId}`);
//           break;

//         // Driver sends location updates
//         case 'location_update':
//           const { driverId, lat, lng } = msg;
//           console.log(`Location from driver ${driverId}: ${lat}, ${lng}`);

//           // Broadcast to all users subscribed to this driver
//           for (let [userId, subscribedDriverId] of clients.subscriptions.entries()) {
//             if (subscribedDriverId === driverId) {
//               const userSocket = clients.users.get(userId);
//               if (userSocket && userSocket.readyState === WebSocket.OPEN) {
//                 userSocket.send(JSON.stringify({
//                   type: 'location_update',
//                   driverId,
//                   lat,
//                   lng
//                 }));
//               }
//             }
//           }

//           break;

//         default:
//           console.log('Unknown message type:', msg.type);
//       }

//     } catch (err) {
//       console.error('Invalid message:', err);
//     }
//   });

//   // Clean up on disconnect
//   ws.on('close', () => {
//     console.log('Client disconnected');

//     if (ws.role === 'driver') {
//       clients.drivers.delete(ws.driverId);
//     } else if (ws.role === 'user') {
//       clients.users.delete(ws.userId);
//       clients.subscriptions.delete(ws.userId);
//     }
//   });
// });

// // HTTP route just for sanity check
// app.get('/', (req, res) => {
//   res.send('WebSocket server is running!');
// });

// server.listen(PORT, () => {
//   console.log(`✅ WebSocket server running on ws://localhost:${PORT}`);
// });

///------------------ wesocket without registration ------------


// const express = require('express');
// const http = require('http');
// const WebSocket = require('ws');

// const app = express();
// const server = http.createServer(app);
// const wss = new WebSocket.Server({ server });

// const PORT = 5001;

// // Map of user WebSocket connections and the driverId they're listening to
// const subscriptions = new Map(); // userSocket -> driverId

// wss.on('connection', (ws) => {
//     console.log('🔌 Client connected');

//     ws.on('message', (message) => {
//         try {
//             const data = JSON.parse(message);

//             switch (data.type) {
//                 // 👤 User subscribes to a driver's location
//                 case 'subscribe':
//                     subscriptions.set(ws, data.driverId);
//                     console.log(`👤 User subscribed to driver ${data.driverId}`);
//                     break;

//                 // 🚗 Driver sends location update
//                 case 'location_update':
//                     const { driverId, lat, lng } = data;
//                     console.log(`📍 Location from driver ${driverId}: ${lat}, ${lng}`);

//                     // Send update to all users subscribed to this driver
//                     for (const [userSocket, subscribedDriverId] of subscriptions.entries()) {
//                         if (
//                             subscribedDriverId === driverId &&
//                             userSocket.readyState === WebSocket.OPEN
//                         ) {
//                             userSocket.send(
//                                 JSON.stringify({
//                                     type: 'location_update',
//                                     driverId,
//                                     lat,
//                                     lng,
//                                 })
//                             );
//                         }
//                     }
//                     break;

//                 default:
//                     console.warn(`⚠️ Unknown message type: ${data.type}`);
//             }
//         } catch (err) {
//             console.error('❌ Error parsing message:', err);
//         }
//     });

//     ws.on('close', () => {
//         subscriptions.delete(ws); // Remove from subscriptions if it's a user
//         console.log('🔌 Client disconnected');
//     });
// });

// // Optional HTTP route for testing
// app.get('/', (req, res) => {
//     res.send('✅ WebSocket server is running.');
// });

// server.listen(PORT, () => {
//     console.log(`🚀 WebSocket server is live on ws://localhost:${PORT}`);
// });

/// ---------------------- socket.io --------------------

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*', // Allow cross-origin (you can restrict this)
  },
});

const PORT = 4000;

// Store subscriptions: socket.id -> driverId
const subscriptions = new Map();

io.on('connection', (socket) => {
  console.log('🔌 Client connected:', socket.id);

  // 👤 User subscribes to a driver
  socket.on('subscribe', (driverId) => {
    subscriptions.set(socket.id, driverId);
    console.log(`👤 User (${socket.id}) subscribed to driver ${driverId}`);
  });

  // 🚗 Driver sends location
  socket.on('location_update', ({ driverId, lat, lng }) => {
    console.log(`📍 Location from driver ${driverId}: ${lat}, ${lng}`);

    // Send update to all sockets subscribed to this driverId
    for (const [socketId, subscribedDriverId] of subscriptions.entries()) {
      if (subscribedDriverId === driverId) {
        const targetSocket = io.sockets.sockets.get(socketId);
        if (targetSocket) {
          targetSocket.emit('location_update', {
            driverId,
            lat,
            lng,
          });
        }
      }
    }
  });

  // Clean up on disconnect
  socket.on('disconnect', () => {
    subscriptions.delete(socket.id);
    console.log('🔌 Client disconnected:', socket.id);
  });
});

// Optional: HTTP test route
app.get('/', (req, res) => {
  res.send('✅ Socket.IO location server running');
});

server.listen(PORT, () => {
  console.log(`🚀 Socket.IO server running on http://localhost:${PORT}`);
});
