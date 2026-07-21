// Prints this computer's LAN IP address(es) so you can open the site
// from another device (tablet/phone) on the same network.
import os from 'os';

const port = process.env.PORT || 3000;
const nets = os.networkInterfaces();
const addrs = [];
for (const name of Object.keys(nets)) {
  for (const net of nets[name] || []) {
    if (net.family === 'IPv4' && !net.internal) {
      addrs.push({ name, address: net.address });
    }
  }
}

console.log('\n  LM Confections — open on another device on your network:\n');
if (!addrs.length) {
  console.log('  Could not find a LAN IP. Are you connected to Wi-Fi/Ethernet?');
} else {
  for (const a of addrs) {
    console.log(`    http://${a.address}:${port}      (interface: ${a.name})`);
  }
  console.log('\n  Type one of those URLs into your tablet\'s browser.');
  console.log('  The admin login is at the same address + /admin\n');
}
