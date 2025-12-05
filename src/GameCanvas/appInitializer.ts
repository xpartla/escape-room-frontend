import {Application, Container} from "pixi.js";

export async function initApp(container: HTMLDivElement): Promise<{ app: Application, scene: Container }> {
    const app = new Application();
    
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    
    await app.init({ 
        background: '#E4EAF0',
        width, 
        height,
        resizeTo: container,
        antialias: true,
        resolution: Math.min(window.devicePixelRatio || 1, 2)
    });
    
    container.appendChild(app.canvas);
    app.canvas.style.width = '100%';
    app.canvas.style.height = '100%';
    app.canvas.style.display = 'block';

    const scene = new Container();
    app.stage.addChild(scene);

    return { app, scene };
}