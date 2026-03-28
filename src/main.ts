import { Application } from "pixi.js";
import { Game } from "./game/Game";

async function bootstrap() {
  const app = new Application();

  await app.init({
    width: 800,
    height: 600,
    background: "#1e1e1e",
    antialias: false,
  });

  document.getElementById("pixi-container")!.appendChild(app.canvas);

  new Game(app);
}

bootstrap();
