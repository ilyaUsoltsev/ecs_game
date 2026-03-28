import { Application, Graphics, FederatedPointerEvent } from "pixi.js";
import { Input } from "./input";
import { World, type Entity } from "./ecs";

export class Game {
  private app: Application;
  private input: Input;
  private world: World;

  private readonly width = 800;
  private readonly height = 600;
  private readonly squareSize = 40;
  private readonly playerSpeed = 220;
  private readonly aiSpeed = 80;

  private displayObjects = new Map<Entity, Graphics>();

  constructor(app: Application) {
    this.app = app;
    this.input = new Input();
    this.world = new World();

    this.spawnSquares(10);

    this.app.ticker.add(this.update);
  }

  private spawnSquares(count: number) {
    for (let i = 0; i < count; i++) {
      const entity = this.world.createEntity();

      this.world.positions.set(entity, {
        x: Math.random() * (this.width - this.squareSize),
        y: Math.random() * (this.height - this.squareSize),
      });

      this.world.velocities.set(entity, { x: 0, y: 0 });

      this.world.sizes.set(entity, {
        width: this.squareSize,
        height: this.squareSize,
      });

      this.world.renderables.set(entity, {
        color: 0xffffff,
      });

      this.world.wanderAI.set(entity, {
        changeDirectionTimer: Math.random() * 2,
      });

      this.world.colliders.set(entity, { solid: true });
    }
  }

  private update = (ticker: { deltaMS: number }) => {
    const dt = ticker.deltaMS / 1000;

    this.selectionInputSystem();
    this.wanderAISystem(dt);
    this.controlInputSystem();
    this.movementSystem(dt);
    this.renderSystem();
  };

  /**
   * AI squares pick a random direction every so often.
   * Selected square does not wander.
   */
  private wanderAISystem(dt: number) {
    for (const [entity, ai] of this.world.wanderAI) {
      if (this.world.selectedEntity === entity) {
        continue;
      }

      const velocity = this.world.velocities.get(entity);
      if (!velocity) continue;

      ai.changeDirectionTimer -= dt;

      if (ai.changeDirectionTimer <= 0) {
        const angle = Math.random() * Math.PI * 2;

        velocity.x = Math.cos(angle) * this.aiSpeed;
        velocity.y = Math.sin(angle) * this.aiSpeed;

        ai.changeDirectionTimer = 0.5 + Math.random() * 1.5;
      }
    }
  }

  /**
   * Arrow keys control the currently selected entity.
   * If nothing is selected, nothing is controlled.
   */
  private controlInputSystem() {
    const selected = this.world.selectedEntity;
    if (selected === null) return;

    const velocity = this.world.velocities.get(selected);
    if (!velocity) return;

    let x = 0;
    let y = 0;

    if (this.input.isDown("ArrowLeft")) x -= 1;
    if (this.input.isDown("ArrowRight")) x += 1;
    if (this.input.isDown("ArrowUp")) y -= 1;
    if (this.input.isDown("ArrowDown")) y += 1;

    if (x === 0 && y === 0) {
      velocity.x = 0;
      velocity.y = 0;
      return;
    }

    const length = Math.hypot(x, y);

    velocity.x = (x / length) * this.playerSpeed;
    velocity.y = (y / length) * this.playerSpeed;
  }

  private movementSystem(dt: number) {
    for (const entity of this.world.entities) {
      const position = this.world.positions.get(entity);
      const velocity = this.world.velocities.get(entity);
      const size = this.world.sizes.get(entity);

      if (!position || !velocity || !size) continue;

      const nextX = position.x + velocity.x * dt;
      const nextY = position.y + velocity.y * dt;

      // X movement
      const clampedX = Math.max(0, Math.min(this.width - size.width, nextX));
      if (!this.collidesAt(entity, clampedX, position.y)) {
        position.x = clampedX;
      } else {
        velocity.x *= -1;
      }

      // Y movement
      const clampedY = Math.max(0, Math.min(this.height - size.height, nextY));
      if (!this.collidesAt(entity, position.x, clampedY)) {
        position.y = clampedY;
      } else {
        velocity.y *= -1;
      }
    }
  }

  /**
   * For now selection is driven by Pixi pointer events,
   * so this system is empty. It is here only to show that
   * input/selection is still its own concern.
   */
  private selectionInputSystem() {
    // no-op
  }

  private renderSystem() {
    for (const entity of this.world.entities) {
      const position = this.world.positions.get(entity);
      const size = this.world.sizes.get(entity);
      const renderable = this.world.renderables.get(entity);

      if (!position || !size || !renderable) continue;

      let graphic = this.displayObjects.get(entity);

      if (!graphic) {
        graphic = new Graphics();
        graphic.eventMode = "static";
        graphic.cursor = "pointer";

        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        graphic.on("pointerdown", (_event: FederatedPointerEvent) => {
          this.world.selectedEntity = entity;
        });

        this.displayObjects.set(entity, graphic);
        this.app.stage.addChild(graphic);
      }

      const color =
        this.world.selectedEntity === entity ? 0xff0000 : renderable.color;

      graphic.clear();
      graphic.rect(0, 0, size.width, size.height);
      graphic.fill(color);

      graphic.x = position.x;
      graphic.y = position.y;
    }
  }

  private collidesAt(entity: Entity, nextX: number, nextY: number): boolean {
    const size = this.world.sizes.get(entity);
    const collider = this.world.colliders.get(entity);

    if (!size || !collider || !collider.solid) return false;

    for (const other of this.world.entities) {
      if (other === entity) continue;

      const otherPos = this.world.positions.get(other);
      const otherSize = this.world.sizes.get(other);
      const otherCollider = this.world.colliders.get(other);

      if (!otherPos || !otherSize || !otherCollider || !otherCollider.solid) {
        continue;
      }

      if (
        this.isOverlapping(
          nextX,
          nextY,
          size.width,
          size.height,
          otherPos.x,
          otherPos.y,
          otherSize.width,
          otherSize.height,
        )
      ) {
        return true;
      }
    }

    return false;
  }

  private isOverlapping(
    ax: number,
    ay: number,
    aw: number,
    ah: number,
    bx: number,
    by: number,
    bw: number,
    bh: number,
  ): boolean {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  destroy() {
    this.app.ticker.remove(this.update);
    this.input.destroy();

    for (const graphic of this.displayObjects.values()) {
      graphic.destroy();
    }

    this.displayObjects.clear();
  }
}
