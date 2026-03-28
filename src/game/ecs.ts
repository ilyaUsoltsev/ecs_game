export type Entity = number;

export type Position = {
  x: number;
  y: number;
};

export type Velocity = {
  x: number;
  y: number;
};

export type Size = {
  width: number;
  height: number;
};

export type Renderable = {
  color: number;
};

export type WanderAI = {
  changeDirectionTimer: number;
};

export type Collider = {
  solid: boolean;
};

export class World {
  private nextEntityId = 1;

  entities = new Set<Entity>();

  positions = new Map<Entity, Position>();
  velocities = new Map<Entity, Velocity>();
  sizes = new Map<Entity, Size>();
  renderables = new Map<Entity, Renderable>();
  wanderAI = new Map<Entity, WanderAI>();
  colliders = new Map<Entity, Collider>();

  selectedEntity: Entity | null = null;

  createEntity(): Entity {
    const id = this.nextEntityId++;
    this.entities.add(id);
    return id;
  }

  removeEntity(entity: Entity) {
    this.entities.delete(entity);
    this.positions.delete(entity);
    this.velocities.delete(entity);
    this.sizes.delete(entity);
    this.renderables.delete(entity);
    this.wanderAI.delete(entity);

    if (this.selectedEntity === entity) {
      this.selectedEntity = null;
    }
  }
}
