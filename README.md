<a href="https://www.buymeacoffee.com/ArabicAI" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" style="height: 60px !important;width: 217px !important;" ></a>

# Astra 6.3 · Drone Hunt

Fly through a mountain valley on your PC and use your Android phone as a motion controller. Tilt to aim, hold **FIRE** to shoot, and steer through the gold rings. The game runs in your browser with Three.js. The phone needs no app.

![A red drone in the aircraft's sights above a river, with gold rings marking the course](docs/game.png)

## Run on your PC

Use Node.js 24 with npm, Git, and a browser with WebGL 2 support. For phone controls, connect both devices to the same trusted local network. The PC can use Ethernet.

```sh
git clone https://github.com/ArabicArtificialIntelligence/Astra_6.3_DroneHunt.git
cd Astra_6.3_DroneHunt
npm ci
npm start
```

Open [Drone Hunt](http://127.0.0.1:5173/) on the PC. Keep the terminal open while playing. Press Ctrl+C in that terminal to stop the server. For subsequent sessions, run `npm start` from the project folder.

To play immediately without a phone, select **Fly with keyboard**.

## Pair your Android phone

1. Scan the QR code on the PC and open the full link in Chrome.
2. Hold the phone in landscape with auto-rotate enabled. Either landscape orientation works.
3. Hold still in a comfortable position and tap **Start motion**. Allow motion access if prompted.
4. Tilt gently to steer. Tap **Recenter** whenever you change your grip. Keep the controller tab in the foreground.

The local server generates a self-signed HTTPS certificate for the phone, so Chrome may show a privacy warning. Check that the IP and port match the PC display. Only proceed on a trusted network where you recognize the server. The address alone cannot authenticate it.

Keep the QR code private. Anyone on the network with the link can replace the current controller. Restarting the server generates a new code, so scan again after each restart.

![Landscape phone controller with tilt indicator, throttle slider, fire button and calibration controls](docs/controller.png)

## Controls and scoring

| Action | Android | PC |
| --- | --- | --- |
| Bank left or right | Lower the corresponding side | ← / → |
| Climb or descend | Raise or lower the top edge | ↑ / ↓ |
| Adjust throttle | Drag the slider | W / S |
| Shoot | Hold **FIRE** | Hold Space or left mouse button |
| Pause or resume | Use the PC | P |
| Restart the course | Use the PC | R |

The sight turns yellow when a drone is within aiming range. Destroy each drone for **100 points** and pass through each ring for **25 points**. All 12 drones and 12 rings earn a perfect **1,500 points**. Terrain contact restarts the run.

## Troubleshooting

- **The phone cannot connect.** Check that the devices can reach each other. Guest Wi-Fi may isolate clients. The phone needs access to TCP port 8443 on the PC. The desktop page on port 5173 only accepts local connections.
- **The QR code uses the wrong network adapter.** Stop the server. In PowerShell, set `$env:LAN_IP = "192.168.1.20"` with your PC's actual LAN address, run `npm start`, and scan the new code.
- **The dot stays still.** Check Chrome's motion sensor permission or select **Touch stick** and drag the dot to steer.
- **Flight paused after a disconnect.** Return to the controller tab and tap **Start motion** after reconnection. If the server restarted, scan the new code.

## Development

`flight.js` renders the world and handles flight, combat, and scoring. `phone.html` calibrates tilt and sends controller input over WebSocket. `server.js` serves both pages and relays input locally.

With Chrome installed and the server running, use a second terminal for the browser tests.

```sh
node test-landscape.js
npm test
```

The landscape test simulates both phone orientations. The integration test takes over the controller session and checks steering, firing, scoring, disconnect behavior, and keyboard input. Run it between games. Physical sensor behavior and Wi-Fi connectivity still need a real device.
