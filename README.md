# Lumengrove Online

A block-building adventure that runs in the browser. Dig, build, fight for the light, and play with friends by sharing a code. No account needed.

## Put it online with GitHub Pages
1. Open **Settings**, then **Pages**.
2. Under **Branch**, choose `main` and `/ (root)`, then **Save**.
3. Wait a minute or two. The page then shows the game's address.

## How multiplayer works
The host's game is the real one, and friends connect straight to it. The free PeerJS meeting server is only used to find the host by code. A direct connection means players' devices can see each other's internet address, so share codes only with people you trust.

PeerJS is used under the MIT license, see `lib/PEERJS-LICENSE.txt`.
