# Realistic Web Snake Game (Flask + JS + MySQL + Docker)

## Quick start (local)
1. Clone project
2. `cd snake-game-web`
3. `docker compose up --build`
4. Open `http://localhost` in your browser.

Default credentials: none — create an account in the UI.

## Notes
- Replace `JWT_SECRET_KEY` and DB passwords for production.
- To see Flask logs: `docker compose logs -f flask_app`
- To reset DB, delete DB container and re-run (or change init scripts).

## Enhancements
- WebSocket multiplayer, nicer graphics, mobile controls, CI/CD deployment.
