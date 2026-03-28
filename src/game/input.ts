export class Input {
  private pressed = new Set<string>();

  constructor() {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
  }

  private onKeyDown = (event: KeyboardEvent) => {
    this.pressed.add(event.key);
  };

  private onKeyUp = (event: KeyboardEvent) => {
    this.pressed.delete(event.key);
  };

  isDown(key: string): boolean {
    return this.pressed.has(key);
  }

  destroy() {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
  }
}
